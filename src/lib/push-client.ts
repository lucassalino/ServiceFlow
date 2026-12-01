'use client';
import { VAPID_PUBLIC_KEY } from '@/lib/vapid';

export type PushState =
  | 'loading'
  | 'unsupported'      // browser sem Web Push (ex.: in-app browser)
  | 'ios-install'      // iPhone/iPad no Safari: tem de instalar no ecrã principal
  | 'ios-update'       // iPhone instalado mas iOS < 16.4
  | 'denied'           // o utilizador bloqueou
  | 'off'              // pode ativar
  | 'on';              // ativo neste dispositivo

export function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function hasPushSupport() {
  return typeof window !== 'undefined'
    && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function getPushState(): Promise<PushState> {
  if (!hasPushSupport()) {
    if (isIOS()) return isStandalone() ? 'ios-update' : 'ios-install';
    return 'unsupported';
  }
  // No iPhone, o PushManager só funciona com a app aberta pelo ícone.
  if (isIOS() && !isStandalone()) return 'ios-install';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, VAPID_PUBLIC_KEY)) {
    // Inscrição feita com uma chave VAPID antiga: o serviço de push recusa
    // tudo o que enviarmos. Desfaz para o utilizador reativar.
    await sub.unsubscribe().catch(() => undefined);
    return 'off';
  }
  return sub && Notification.permission === 'granted' ? 'on' : 'off';
}

function keyToBytes(base64url: string) {
  const b = atob(base64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64url.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

function sameKey(a: ArrayBuffer | null, b64: string) {
  if (!a) return true; // browser não expõe a chave: assume que está certa
  const x = new Uint8Array(a), y = keyToBytes(b64);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** Tem de ser chamado a partir de um clique (exigência do iOS e do Chrome). */
export async function subscribeToPush(): Promise<PushSubscriptionJSON> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Permissão de notificações recusada.');
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  const sub = existing ?? await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY),
  });
  return sub.toJSON();
}

export async function unsubscribeFromPush(): Promise<string | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return null;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  return endpoint;
}
