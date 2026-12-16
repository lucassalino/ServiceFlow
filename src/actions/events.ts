'use server';

import { createClient } from '@/lib/supabase/server';
import { logEventActivity } from '@/lib/activity-log';
import { formatDate, formatTime } from '@/lib/utils';
import { sendPushToUsers } from '@/lib/web-push';
import type { Event } from '@/types/models';

/** IDs dos eventos onde o utilizador está escalado (usado nas regras de visibilidade). */
async function scheduledEventIdSet(
  client: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<Set<string>> {
  const { data: schedules } = await client
    .from('event_schedules').select('event_ministry_id').eq('user_id', userId);
  const emIds = (schedules ?? []).map((s: { event_ministry_id: string }) => s.event_ministry_id);
  if (emIds.length === 0) return new Set();
  const { data: eventMins } = await client
    .from('event_ministries').select('event_id').in('id', emIds);
  return new Set((eventMins ?? []).map((em: { event_id: string }) => em.event_id));
}

export interface EventPayload {
  name: string; date: string; time: string; arrival_time?: string | null;
  location: string | null; color: string | null; cover_image_url?: string | null;
  description: string | null; observations: string | null;
  is_published?: boolean;
}

export async function fetchEventsAction(orgId: string): Promise<Event[]> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sessão expirada');

  // Papel do utilizador nesta organização
  const { data: membership } = await supabase
    .from('organization_members').select('role')
    .eq('org_id', orgId).eq('user_id', user.id).maybeSingle();
  const role = (membership as { role?: string } | null)?.role;
  const canManage = role === 'admin' || role === 'leader';

  // RLS ("events: org members can read") já restringe às organizações do
  // utilizador — o filtro de orgId abaixo é só para a query, não é ele que
  // impede ver eventos de outras organizações.
  const { data, error } = await supabase.from('events')
    .select('*').eq('org_id', orgId)
    .order('date', { ascending: true }).order('time', { ascending: true });
  if (error) throw new Error(error.message);
  const all = (data ?? []) as Event[];

  // Admin e líder veem tudo (incluindo rascunhos)
  if (canManage) return all;

  // Não-admin: apenas eventos publicados + eventos onde está escalado
  const scheduledIds = await scheduledEventIdSet(supabase, user.id);
  return all.filter((e) => e.is_published || scheduledIds.has(e.id));
}

export async function createEventAction(orgId: string, payload: EventPayload): Promise<Event> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sessão expirada');
  // Não se criam eventos no passado. Folga de 1 dia em relação a UTC para os
  // fusos a oeste (ex.: Brasil à noite já é "amanhã" em UTC); a validação
  // exata, com o fuso do utilizador, é feita no formulário.
  const minDate = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (!payload.date || payload.date < minDate) throw new Error('Não é possível criar eventos com data passada.');
  // RLS ("events: admins/leaders can write") rejeita quem não for admin/líder
  // desta organização — não há checagem de papel a fazer aqui em cima.
  const { data, error } = await supabase.from('events')
    .insert({ ...payload, org_id: orgId, created_by: user.id }).select().single();
  if (error) throw new Error(error.message);
  const created = data as Event;
  await logEventActivity(supabase, orgId, created.id, user.id, ['criou o evento']);
  if (created.is_published) await notifyNewEvent(supabase, orgId, created, user.id);
  return created;
}

/**
 * Evento criado já publicado: avisa todos os membros da organização no sino
 * e por push. Nunca lança — falhar o aviso não pode desfazer a criação.
 */
async function notifyNewEvent(
  client: Awaited<ReturnType<typeof createClient>>,
  orgId: string, event: Event, creatorId: string,
) {
  try {
    const { data: members } = await client
      .from('organization_members').select('user_id').eq('org_id', orgId);
    const userIds = [...new Set((members ?? []).map((m: { user_id: string }) => m.user_id))]
      .filter((id) => id !== creatorId);
    if (userIds.length === 0) return;
    const when = `${formatDate(event.date)}${event.time ? ` às ${formatTime(event.time)}` : ''}`;
    const message = `Novo evento: "${event.name}" — ${when}.`;
    const { error } = await client.from('notifications')
      .insert(userIds.map((user_id) => ({ user_id, event_id: event.id, message })));
    if (error) { console.error('[notify] novo evento', error.message); return; }
    await sendPushToUsers(userIds, {
      title: 'Novo evento',
      body: message,
      url: `/${orgId}/events?event=${event.id}`,
      tag: `event-${event.id}`,
    });
  } catch (e) {
    console.error('[notify] novo evento', e);
  }
}

export async function updateEventAction(id: string, payload: EventPayload): Promise<void> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sessão expirada');
  const { data: prev } = await supabase.from('events')
    .select('org_id, name, date, time, location').eq('id', id).maybeSingle();
  // RLS ("events: admins/leaders can update") impede editar eventos de
  // organizações onde não se é admin/líder.
  // `recurrence_reviewed`: ao editar um evento gerado por recorrência,
  // consideramos que já foi revisto — o badge "por rever" desaparece.
  const { error } = await supabase.from('events')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .update({ ...payload, recurrence_reviewed: true, updated_at: new Date().toISOString() } as any).eq('id', id);
  if (error) throw new Error(error.message);

  const prevRow = prev as { org_id: string; name: string; date: string; time: string; location: string | null } | null;
  if (prevRow) {
    const messages: string[] = [];
    if (prevRow.name !== payload.name) messages.push(`alterou o nome do evento de "${prevRow.name}" para "${payload.name}"`);
    if (prevRow.date !== payload.date || prevRow.time !== payload.time) {
      messages.push(`alterou a data do evento para ${formatDate(payload.date)} às ${formatTime(payload.time)}`);
    }
    if ((prevRow.location ?? '') !== (payload.location ?? '')) {
      messages.push(payload.location ? `alterou o local para ${payload.location}` : 'removeu o local do evento');
    }
    await logEventActivity(supabase, prevRow.org_id, id, user.id, messages);
  }
}

export async function deleteEventAction(id: string): Promise<void> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sessão expirada');
  // RLS ("events: admins can delete") impede eliminar eventos de
  // organizações onde não se é admin.
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export type UploadImageResult = { ok: true; url: string } | { ok: false; message: string };

/**
 * Devolve o erro em vez de o lançar: em produção o Next esconde a mensagem de
 * um Error lançado numa Server Action, e o utilizador só via um erro genérico.
 */
export async function uploadEventImageAction(formData: FormData): Promise<UploadImageResult> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, message: 'Sessão expirada — entra novamente.' };

  // Sem `instanceof File`: no Cloudflare Workers o ficheiro do FormData pode
  // vir de outra implementação de File e o instanceof falhar.
  const file = formData.get('file') as (Blob & { name?: string }) | string | null;
  const orgId = String(formData.get('orgId') ?? '');
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return { ok: false, message: 'Ficheiro de imagem inválido.' };
  }
  if (!/^[0-9a-f-]{36}$/i.test(orgId)) return { ok: false, message: 'Organização inválida.' };

  const EXT_BY_TYPE: Record<string, string> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const ext = EXT_BY_TYPE[(file.type || '').toLowerCase()];
  if (!ext) return { ok: false, message: 'Formato de imagem não suportado — usa JPG, PNG ou WebP.' };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: 'Imagem demasiado grande (máximo 5 MB).' };

  const path = `${orgId.toLowerCase()}/${crypto.randomUUID()}.${ext}`;
  const buffer = new Uint8Array(await file.arrayBuffer());
  const { error } = await supabase.storage.from('events').upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return { ok: false, message: `Não foi possível enviar a imagem: ${error.message}` };
  const { data } = supabase.storage.from('events').getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function publishEventAction(id: string, publish: boolean): Promise<void> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error('Sessão expirada');
  const { data: prev } = await supabase.from('events').select('org_id').eq('id', id).maybeSingle();
  // RLS ("events: admins/leaders can update") cobre também o toggle de publicação.
  const { error } = await supabase.from('events')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .update({ is_published: publish, recurrence_reviewed: true, updated_at: new Date().toISOString() } as any).eq('id', id);
  if (error) throw new Error(error.message);
  const orgId = (prev as { org_id?: string } | null)?.org_id;
  if (orgId) {
    await logEventActivity(supabase, orgId, id, user.id, [publish ? 'publicou o evento' : 'despublicou o evento']);
  }
}
