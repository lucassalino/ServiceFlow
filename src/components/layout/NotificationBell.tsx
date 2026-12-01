'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  useNotifications,
  useUnreadNotificationCount,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useNotificationSync,
} from '@/hooks/useNotifications';
import { PushOptIn } from '@/components/layout/PushOptIn';
import { formatDate } from '@/lib/utils';
import type { AppNotification } from '@/types/models';

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  return `há ${days}d`;
}

export function NotificationBell({ orgId }: { orgId: string }) {
  const { data: notifications = [], isLoading } = useNotifications();
  const unreadCount = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [open, setOpen] = useState(false);
  useNotificationSync();

  function handleOpenNotification(n: AppNotification) {
    if (!n.is_read) markRead.mutate(n.id);
    if (n.event_id) setOpen(false);
  }

  const unread = notifications.filter((n) => !n.is_read);
  const read = notifications.filter((n) => n.is_read);

  function renderItem(n: AppNotification) {
    const content = (
      <div className="group flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[color:var(--wis-surface-2)]">
        <span
          className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
            n.is_read ? 'bg-[color:var(--wis-surface-3)] text-[color:var(--wis-text-3)]' : 'bg-[color:var(--wis-blue)]/15 text-[color:var(--wis-blue)]'
          }`}
        >
          <CalendarDays className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`line-clamp-2 text-[13px] leading-snug ${n.is_read ? 'text-[color:var(--wis-text-2)]' : 'font-medium text-[color:var(--wis-text)]'}`}>
            {n.message}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[color:var(--wis-text-3)]">
            {n.event && <span>{formatDate(n.event.date)}</span>}
            {n.event && <span aria-hidden>·</span>}
            <span>{timeAgo(n.sent_at)}</span>
          </p>
        </div>
        {!n.is_read && <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-[color:var(--wis-blue)]" aria-label="Por ler" />}
      </div>
    );
    return n.event_id ? (
      <Link key={n.id} href={`/${orgId}/schedule?event=${n.event_id}`} onClick={() => handleOpenNotification(n)} className="block">
        {content}
      </Link>
    ) : (
      <button key={n.id} onClick={() => handleOpenNotification(n)} className="block w-full text-left">
        {content}
      </button>
    );
  }

  const section = (label: string, items: AppNotification[]) => items.length > 0 && (
    <div className="px-1.5 pb-1">
      <p className="px-2.5 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--wis-text-3)]">{label}</p>
      {items.map(renderItem)}
    </div>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-7 w-7" aria-label={unreadCount > 0 ? `Notificações (${unreadCount} por ler)` : 'Notificações'}>
          <Bell className="h-3.5 w-3.5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-destructive px-0.5 text-[9px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        className="w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border-[color:var(--wis-border)] bg-[color:var(--wis-surface)] p-0 text-[color:var(--wis-text)] shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
          <div className="flex items-center gap-2">
            <p className="text-[15px] font-semibold">Notificações</p>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[color:var(--wis-blue)]/15 px-2 py-0.5 text-[11px] font-semibold text-[color:var(--wis-blue)]">
                {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              title="Marcar todas como lidas"
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[color:var(--wis-blue)] transition-colors hover:bg-[color:var(--wis-blue)]/10"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Ler todas
            </button>
          )}
        </div>
        <ScrollArea className="max-h-[min(26rem,60vh)]">
          {isLoading ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">A carregar…</p>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Bell className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium">Tudo em dia</p>
              <p className="text-xs text-muted-foreground">Quando fores escalado(a), aparece aqui.</p>
            </div>
          ) : (
            <div className="pb-1.5">
              {section('Novas', unread)}
              {section('Anteriores', read)}
            </div>
          )}
        </ScrollArea>
        <PushOptIn />
      </PopoverContent>
    </Popover>
  );
}
