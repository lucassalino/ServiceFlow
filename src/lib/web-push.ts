import { VAPID_PUBLIC_KEY } from '@/lib/vapid';
import { createClient as createAdminClient } from '@supabase/supabase-js';

/**
 * Web Push (RFC 8030 + VAPID RFC 8292 + encriptação aes128gcm RFC 8291)
 * implementado só com WebCrypto — corre no Cloudflare Workers sem
 * dependências novas (a lib `web-push` depende de módulos Node).
 */

export interface PushPayload {
  title: string;
  body: string;
  /** Caminho a abrir ao tocar na notificação. */
  url?: string;
  /** Notificações com a mesma tag substituem-se em vez de se acumularem. */
  tag?: string;
}

const enc = new TextEncoder();

function b64u(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64u(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

async function vapidAuthorization(endpoint: string, publicKey: string, privateKey: string) {
  const pub = fromB64u(publicKey);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: privateKey, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'],
  );
  const header = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(enc.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: 'mailto:support@wis-services.com',
  })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${header}.${claims}`));
  return `vapid t=${header}.${claims}.${b64u(sig)}, k=${publicKey}`;
}

/** Exportado para teste: encripta o payload para uma assinatura (aes128gcm). */
export async function encryptPayload(plaintext: Uint8Array, p256dh: string, authSecret: string) {
  const uaPub = fromB64u(p256dh);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const localPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));

  const ikm = await hkdf(fromB64u(authSecret), shared, concat(enc.encode('WebPush: info\0'), uaPub, localPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce }, aesKey, concat(plaintext, new Uint8Array([2])),
  ));
  const rs = new Uint8Array([0, 0, 0x10, 0]); // record size 4096
  return concat(salt, rs, new Uint8Array([localPub.length]), localPub, cipher);
}

interface SubscriptionRow { id: string; endpoint: string; p256dh: string; auth: string }

/**
 * Envia um push a todos os dispositivos destes utilizadores. Nunca lança:
 * falha de push não pode impedir a ação que o originou. Assinaturas que o
 * serviço de push dá como expiradas (404/410) são apagadas.
 */
export interface PushResult {
  /** Dispositivos inscritos dos destinatários. */
  devices: number;
  sent: number;
  /** Primeiro motivo de falha, para mostrar a quem notificou. */
  error?: string;
}

export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<PushResult> {
  const publicKey = VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (userIds.length === 0) return { devices: 0, sent: 0 };

  // Tabela das migrações 057/058 — ainda não está nos tipos gerados.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let admin: any;
  let subs: SubscriptionRow[] = [];
  try {
    admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data } = await admin.from('push_subscriptions')
      .select('id, endpoint, p256dh, auth').in('user_id', userIds);
    subs = (data ?? []) as SubscriptionRow[];
  } catch (e) {
    console.error('[push] erro a ler inscrições', e);
    return { devices: 0, sent: 0, error: e instanceof Error ? e.message : String(e) };
  }
  if (subs.length === 0) return { devices: 0, sent: 0 };

  // O motivo da falha fica gravado na inscrição para diagnóstico.
  const recordError = (ids: string[], error: string) =>
    admin.from('push_subscriptions')
      .update({ last_error: error.slice(0, 500), last_error_at: new Date().toISOString() })
      .in('id', ids).then(() => undefined, () => undefined);

  if (!privateKey) {
    const error = 'VAPID_PRIVATE_KEY não configurada no servidor';
    await recordError(subs.map((s) => s.id), error);
    return { devices: subs.length, sent: 0, error };
  }

  const body = enc.encode(JSON.stringify(payload));
  const results = await Promise.all(subs.map(async (s): Promise<string | null> => {
    try {
      const res = await fetch(s.endpoint, {
        method: 'POST',
        // Um serviço de push que não responde não pode prender a ação de notificar.
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: await vapidAuthorization(s.endpoint, publicKey, privateKey),
          'Content-Encoding': 'aes128gcm',
          'Content-Type': 'application/octet-stream',
          TTL: '86400',
          Urgency: 'high',
        },
        body: await encryptPayload(body, s.p256dh, s.auth),
      });
      if (res.status === 404 || res.status === 410) {
        await admin.from('push_subscriptions').delete().eq('id', s.id);
        return 'inscrição expirada — ativa de novo no dispositivo';
      }
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        return `${new URL(s.endpoint).host} respondeu ${res.status} ${text.slice(0, 200)}`.trim();
      }
      await admin.from('push_subscriptions')
        .update({ last_used_at: new Date().toISOString(), last_error: null }).eq('id', s.id);
      return null;
    } catch (e) {
      return `erro no servidor: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`;
    }
  }));

  const failed = subs.filter((_, i) => results[i]);
  await Promise.all(failed.map((s) => recordError([s.id], results[subs.indexOf(s)]!)));
  if (failed.length) console.error('[push] falhas', results.filter(Boolean));
  return {
    devices: subs.length,
    sent: subs.length - failed.length,
    error: results.find(Boolean) ?? undefined,
  };
}
