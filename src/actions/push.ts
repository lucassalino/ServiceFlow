'use server';

import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
}

// Tabela da migração 057 — ainda não está nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getAdmin(): any {
  return createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

/**
 * Guarda a assinatura deste dispositivo. Com service-role porque o mesmo
 * endpoint (o mesmo telemóvel) pode ter pertencido a outro utilizador —
 * nesse caso passa a ser deste.
 */
export async function savePushSubscriptionAction(sub: PushSubscriptionInput): Promise<{ ok: boolean; message?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sessão expirada — entra novamente.' };
  if (!/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { ok: false, message: 'Assinatura de notificações inválida.' };
  }
  const { error } = await getAdmin().from('push_subscriptions').upsert({
    user_id: user.id,
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    user_agent: sub.userAgent?.slice(0, 300) ?? null,
  }, { onConflict: 'endpoint' });
  if (error) return { ok: false, message: 'Não foi possível ativar as notificações.' };
  return { ok: true };
}

export async function deletePushSubscriptionAction(endpoint: string): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', user.id);
}
