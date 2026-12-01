'use client';
import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import type { AppNotification } from '@/types/models';
import {
  fetchNotificationsAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
  notifyEventSchedulesAction,
} from '@/actions/notifications';

export function useNotifications() {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user?.id,
    queryFn: () => fetchNotificationsAction(),
    // Atualiza sozinho enquanto a app está aberta (o push força na hora).
    refetchInterval: 60_000,
  });
}

/**
 * Efeitos globais do sino: atualiza quando chega um push (mensagem do
 * Service Worker) e mostra o número de não lidas no ícone da app instalada.
 */
export function useNotificationSync() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const unread = useUnreadNotificationCount();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'push-received') qc.invalidateQueries({ queryKey: ['notifications', user?.id] });
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [qc, user?.id]);

  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (unread > 0) nav.setAppBadge?.(unread).catch(() => undefined);
    else nav.clearAppBadge?.().catch(() => undefined);
  }, [unread]);
}

/** Marca como lida no ecrã logo, antes da resposta do servidor. */
function optimisticRead(qc: ReturnType<typeof useQueryClient>, key: unknown[], match: (n: AppNotification) => boolean) {
  qc.cancelQueries({ queryKey: key });
  const prev = qc.getQueryData<AppNotification[]>(key);
  qc.setQueryData<AppNotification[]>(key, (old) => old?.map((n) => (match(n) ? { ...n, is_read: true } : n)));
  return { prev };
}

export function useUnreadNotificationCount() {
  const { data: notifications = [] } = useNotifications();
  return notifications.filter((n) => !n.is_read).length;
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: (id: string) => markNotificationReadAction(id),
    onMutate: (id: string) => optimisticRead(qc, ['notifications', user?.id], (n) => n.id === id),
    onError: (_e, _v, ctx) => qc.setQueryData(['notifications', user?.id], ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  return useMutation({
    mutationFn: () => markAllNotificationsReadAction(),
    onMutate: () => optimisticRead(qc, ['notifications', user?.id], () => true),
    onError: (_e, _v, ctx) => qc.setQueryData(['notifications', user?.id], ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });
}

export function useNotifyEventSchedules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, eventName }: { eventId: string; eventName: string }) =>
      notifyEventSchedulesAction(eventId, eventName),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export type { AppNotification };
