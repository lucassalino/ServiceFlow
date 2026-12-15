'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, MapPin, Check, X, Minus, Music2, Youtube, ExternalLink, Users, ListMusic, Timer, Printer, CalendarPlus, GripVertical, ChevronDown, ClipboardList, FileText, History, Pencil, Copy } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  useEventMinistries,
  useEventSchedules,
  useEventSchedulesByEvent,
  useEventSetlist,
  useEventTimeline,
  useConfirmSchedule,
  useReorderEventSetlist,
} from '@/hooks/useSchedule';
import { useEventActivity } from '@/hooks/useActivity';
import { getFunctionLabel } from '@/lib/constants';
import { formatDate, formatTime, formatDateTime, getInitials, eventPeriod } from '@/lib/utils';
import { downloadEventICS } from '@/lib/ics';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useOrgStore } from '@/stores/orgStore';
import { isOrgFeatureEnabled } from '@/lib/org-features';
import type { Event, EventMinistry, Ministry, EventSchedule, Song } from '@/types/models';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useLiturgies } from '@/hooks/useLiturgies';
import { SongInfoDialog } from '@/modules/songs/SongInfoDialog';
import { ConfirmAttendanceDialog } from '@/components/ConfirmAttendanceDialog';
import { NotifyScheduleButton } from './NotifyScheduleButton';
import { reportError } from '@/stores/errorDialogStore';

interface Props {
  event: Event;
  onBack: () => void;
  isAdmin: boolean;
  canManage?: boolean;
  onEdit: () => void;
  /** Abre o assistente de criação com os dados deste evento (data e hora em branco). */
  onDuplicate?: () => void;
}

export function EventDetailPanel({ event, onBack, isAdmin, canManage = isAdmin, onEdit, onDuplicate }: Props) {
  const { activeMembership, activeOrg } = useOrgStore();
  const currentUserId = activeMembership?.user_id;
  const [tab, setTab] = useState<'team' | 'setlist' | 'roteiro' | 'historico'>('team');
  const [selectedSong, setSelectedSong] = useState<(Song & { event_key?: string | null; event_note?: string | null }) | null>(null);

  const { data: eventMinistries = [], isLoading: ministriesLoading } = useEventMinistries(event.id);
  // Escalas de todos os ministérios num só pedido (em vez de um por ministério).
  const { data: schedulesByEm, isLoading: schedulesBulkLoading } = useEventSchedulesByEvent(event.id);
  const { data: setlist = [], isLoading: setlistLoading } = useEventSetlist(event.id);
  const { data: timeline = [], isLoading: timelineLoading } = useEventTimeline(event.id);
  const reorderSetlist = useReorderEventSetlist();

  const setlistSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
  );

  function handleSetlistDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = (setlist as (Song & { order_index: number })[]).map((s) => s.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    reorderSetlist.mutate({ eventId: event.id, orderedSongIds: arrayMove(ids, oldIndex, newIndex) });
  }

  const color = event.color ?? 'var(--wis-blue)';

  return (
    <div className="dash-purple-bg" style={{ minHeight: '100%' }}>
      <div className="panel-pad">

        {/* ── Top bar ────────────────────────────────── */}
        <div className="ev-topbar">
          <button
            onClick={onBack}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
              fontSize: '0.8rem', fontWeight: 500, color: 'var(--wis-text-2)',
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              transition: 'color 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--wis-text)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--wis-text-2)')}
          >
            <ArrowLeft style={{ width: '0.875rem', height: '0.875rem' }} />
            Eventos
          </button>

          {canManage && (
            <div className="ev-actions">
              {activeOrg?.id && <ExportMenu orgId={activeOrg.id} eventId={event.id} />}
              <NotifyScheduleButton event={event} orgName={activeOrg?.name ?? 'a tua igreja'} />
              <button onClick={onEdit} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                padding: '0.375rem 0.875rem',
                fontSize: '0.775rem', fontWeight: 500,
                background: 'var(--wis-surface-3)',
                border: '1px solid var(--wis-border-strong)',
                borderRadius: '0.5rem',
                color: 'var(--wis-text)', cursor: 'pointer',
                transition: 'background 0.12s',
              }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--wis-surface-4)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--wis-surface-3)')}
              >
                <Pencil style={{ width: '0.875rem', height: '0.875rem' }} />
                Editar evento
              </button>
              {onDuplicate && (
                <button onClick={onDuplicate} title="Criar um evento igual a este noutra data" style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                  padding: '0.375rem 0.875rem',
                  fontSize: '0.775rem', fontWeight: 500,
                  background: 'var(--wis-surface-3)',
                  border: '1px solid var(--wis-border-strong)',
                  borderRadius: '0.5rem',
                  color: 'var(--wis-text)', cursor: 'pointer',
                  transition: 'background 0.12s',
                }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--wis-surface-4)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--wis-surface-3)')}
                >
                  <Copy style={{ width: '0.875rem', height: '0.875rem' }} />
                  Duplicar
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Hero ────────────────────────────────────── */}
        <div style={{
          borderRadius: '1rem', overflow: 'hidden',
          marginBottom: '1.75rem',
          border: '1px solid var(--wis-border)',
          position: 'relative',
        }}>
          {event.cover_image_url ? (
            <>
              <div style={{ height: '16rem', overflow: 'hidden' }}>
                <img src={event.cover_image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 40%, var(--wis-surface) 100%)',
              }} />
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.5rem' }}>
                <HeroContent event={event} />
              </div>
            </>
          ) : (
            <div style={{
              padding: '1.75rem 1.5rem',
              background: `linear-gradient(135deg, color-mix(in srgb, ${color} 13%, transparent) 0%, var(--wis-surface) 60%)`,
              borderLeft: `4px solid ${color}`,
            }}>
              <HeroContent event={event} />
            </div>
          )}
        </div>

        {/* ── Description / Observations ─────────────── */}
        {(event.description || event.observations) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.75rem' }}>
            {event.description && (
              <Section label="Descrição">
                <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-2)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                  {event.description}
                </p>
              </Section>
            )}
            {event.observations && (
              <Section label="Observações">
                <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-2)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                  {event.observations}
                </p>
              </Section>
            )}
          </div>
        )}

        {/* ── Tabs ───────────────────────────────────── */}
        <div>
          {/* Tab bar — desliza no telemóvel em vez de cortar os separadores de fora */}
          <div style={{
            display: 'flex', gap: '0.25rem',
            borderBottom: '1px solid var(--wis-border)',
            marginBottom: '1.25rem',
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
          }} className="scrollbar-none">
            {([
              { key: 'team', label: 'Ministérios & Equipa', icon: <Users style={{ width: '0.875rem', height: '0.875rem' }} />, count: eventMinistries.length },
              { key: 'setlist', label: 'Setlist', icon: <ListMusic style={{ width: '0.875rem', height: '0.875rem' }} />, count: setlist.length },
              { key: 'roteiro', label: 'Roteiro', icon: <Clock style={{ width: '0.875rem', height: '0.875rem' }} />, count: timeline.length },
              { key: 'historico', label: 'Histórico', icon: <History style={{ width: '0.875rem', height: '0.875rem' }} />, count: 0 },
            ] as const).filter(({ key }) => key !== 'historico' || canManage).map(({ key, label, icon, count }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.5rem 0.875rem',
                  fontSize: '0.8rem', fontWeight: tab === key ? 600 : 400,
                  color: tab === key ? 'var(--wis-text)' : 'var(--wis-text-3)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  borderBottom: `2px solid ${tab === key ? 'var(--wis-border)' : 'transparent'}`,
                  marginBottom: '-1px',
                  transition: 'color 0.12s',
                  whiteSpace: 'nowrap',
                }}
              >
                {icon}
                {label}
                {count > 0 && (
                  <span style={{
                    fontSize: '0.65rem', fontWeight: 700,
                    padding: '0.1rem 0.4rem',
                    borderRadius: '9999px',
                    background: tab === key ? 'var(--wis-surface-4)' : 'var(--wis-surface-3)',
                    color: tab === key ? 'var(--wis-text)' : 'var(--wis-text-3)',
                  }}>
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab: Ministérios & Equipa */}
          {tab === 'team' && (
            ministriesLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} style={{ height: '5rem', borderRadius: '0.875rem', background: 'var(--wis-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
                ))}
              </div>
            ) : eventMinistries.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)' }}>
                <Users style={{ width: '2rem', height: '2rem', color: 'var(--wis-text-4)', margin: '0 auto 0.75rem' }} />
                <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-3)' }}>
                  Nenhum ministério atribuído a este evento.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {(eventMinistries as (EventMinistry & { ministry: Ministry })[]).map((em) => (
                  <MinistrySection key={em.id} em={em} currentUserId={currentUserId} event={event}
                    bulk={{ data: schedulesByEm?.[em.id], waiting: schedulesBulkLoading }} />
                ))}
              </div>
            )
          )}

          {/* Tab: Setlist */}
          {tab === 'setlist' && (
            setlistLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} style={{ height: '3rem', borderRadius: '0.625rem', background: 'var(--wis-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
                ))}
              </div>
            ) : setlist.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)' }}>
                <ListMusic style={{ width: '2rem', height: '2rem', color: 'var(--wis-text-4)', margin: '0 auto 0.75rem' }} />
                <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-3)' }}>
                  Nenhuma música no setlist.
                </p>
                {canManage && (
                  <button onClick={onEdit} style={{
                    marginTop: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                    padding: '0.4rem 0.875rem', fontSize: '0.8rem', fontWeight: 500,
                    background: 'var(--wis-surface-3)', border: '1px solid var(--wis-border-strong)',
                    borderRadius: '0.5rem', color: 'var(--wis-text)', cursor: 'pointer',
                  }}>
                    Editar evento para adicionar músicas
                  </button>
                )}
              </div>
            ) : (
              <>
                {canManage ? (
                  <DndContext sensors={setlistSensors} collisionDetection={closestCenter} onDragEnd={handleSetlistDragEnd}>
                    <SortableContext
                      items={(setlist as (Song & { order_index: number })[]).map((s) => s.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                        {(setlist as (Song & { order_index: number; event_key: string | null; event_note: string | null })[]).map((song, idx) => (
                          <SortableSetlistRow key={song.id} id={song.id} song={song} index={idx + 1} onClick={() => setSelectedSong(song)} />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    {(setlist as (Song & { order_index: number; event_key: string | null; event_note: string | null })[]).map((song, idx) => (
                      <SetlistRow key={song.id} song={song} index={idx + 1} onClick={() => setSelectedSong(song)} />
                    ))}
                  </div>
                )}
                <YoutubePlaylistButton songs={setlist as Song[]} />
              </>
            )
          )}

          {/* Tab: Roteiro */}
          {tab === 'roteiro' && (
            timelineLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} style={{ height: '3rem', borderRadius: '0.625rem', background: 'var(--wis-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
                ))}
              </div>
            ) : timeline.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)' }}>
                <Clock style={{ width: '2rem', height: '2rem', color: 'var(--wis-text-4)', margin: '0 auto 0.75rem' }} />
                <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-3)' }}>
                  Nenhum momento definido para este evento.
                </p>
                {canManage && (
                  <button onClick={onEdit} style={{
                    marginTop: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                    padding: '0.4rem 0.875rem', fontSize: '0.8rem', fontWeight: 500,
                    background: 'var(--wis-surface-3)', border: '1px solid var(--wis-border-strong)',
                    borderRadius: '0.5rem', color: 'var(--wis-text)', cursor: 'pointer',
                  }}>
                    Editar evento para adicionar o roteiro
                  </button>
                )}
              </div>
            ) : (
              <div style={{ borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)', overflow: 'hidden' }}>
                {timeline.map((item, idx) => (
                  <div key={idx} style={{
                    display: 'flex', alignItems: 'center', gap: '0.875rem',
                    padding: '0.75rem 1.125rem',
                    borderBottom: idx < timeline.length - 1 ? '1px solid var(--wis-border)' : 'none',
                  }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--wis-text)', width: '3.25rem', flexShrink: 0 }}>
                      {formatTime(item.time)}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--wis-text)' }}>{item.title}</span>
                  </div>
                ))}
              </div>
            )
          )}

          {/* Tab: Histórico */}
          {tab === 'historico' && canManage && (
            <EventActivityTab eventId={event.id} />
          )}
        </div>

      </div>

      <SongInfoDialog song={selectedSong} onOpenChange={(open) => { if (!open) setSelectedSong(null); }} />
    </div>
  );
}

// ── Histórico de alterações ────────────────────────────────────────────────

export function EventActivityTab({ eventId }: { eventId: string }) {
  const { data: activity = [], isLoading } = useEventActivity(eventId, true);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ height: '2.75rem', borderRadius: '0.625rem', background: 'var(--wis-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
        ))}
      </div>
    );
  }

  if (activity.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)' }}>
        <History style={{ width: '2rem', height: '2rem', color: 'var(--wis-text-4)', margin: '0 auto 0.75rem' }} />
        <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-3)' }}>
          Ainda não há alterações registadas para este evento.
        </p>
      </div>
    );
  }

  return (
    <div style={{ borderRadius: '0.875rem', background: 'var(--wis-surface-2)', border: '1px solid var(--wis-border)', overflow: 'hidden' }}>
      {activity.map((a, idx) => (
        <div key={a.id} style={{
          display: 'flex', gap: '0.75rem', padding: '0.7rem 1.125rem',
          borderBottom: idx < activity.length - 1 ? '1px solid var(--wis-border)' : 'none',
        }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--wis-text-3)', flexShrink: 0, width: '6.5rem', fontVariantNumeric: 'tabular-nums' }}>
            {formatDateTime(a.created_at)}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--wis-text-2)', lineHeight: 1.5 }}>
            <span style={{ fontWeight: 600, color: 'var(--wis-text)' }}>{a.actor_name}</span> {a.message}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Hero content ─────────────────────────────────────────────────────────────

function HeroContent({ event }: { event: Event }) {
  return (
    <>
      <div style={{ marginBottom: '0.5rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.6rem',
          borderRadius: '9999px', letterSpacing: '0.1em', textTransform: 'uppercase',
          background: event.is_published ? 'var(--wis-success-bg)' : 'var(--wis-surface-3)',
          color: event.is_published ? 'var(--wis-success)' : 'var(--wis-text-3)',
          border: `1px solid ${event.is_published ? 'var(--wis-success-border)' : 'var(--wis-border-strong)'}`,
        }}>
          {event.is_published ? 'Publicado' : 'Rascunho'}
        </span>
        {(() => {
          const p = eventPeriod(event.time);
          if (!p) return null;
          return (
            <span style={{
              fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.6rem',
              borderRadius: '9999px', letterSpacing: '0.06em', textTransform: 'uppercase',
              background: 'var(--wis-blue-soft)', color: 'var(--wis-blue)',
              border: '1px solid var(--wis-blue-border)',
            }}>
              {p.emoji} {p.label}
            </span>
          );
        })()}
      </div>
      <h1 style={{
        fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em',
        color: 'var(--wis-text)', lineHeight: 1.1, marginBottom: '0.75rem',
      }}>
        {event.name}
      </h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        <MetaItem icon={<Calendar style={{ width: '0.8rem', height: '0.8rem' }} />}>
          {formatDate(event.date)}
        </MetaItem>
        {event.time && (
          <MetaItem icon={<Clock style={{ width: '0.8rem', height: '0.8rem' }} />}>
            {formatTime(event.time)}
          </MetaItem>
        )}
        {event.arrival_time && (
          <MetaItem icon={<Timer style={{ width: '0.8rem', height: '0.8rem' }} />}>
            Chegada {formatTime(event.arrival_time)}
          </MetaItem>
        )}
        {event.location && (
          <MetaItem icon={<MapPin style={{ width: '0.8rem', height: '0.8rem' }} />}>
            {event.location}
          </MetaItem>
        )}
      </div>
    </>
  );
}

// ── Ministry section ──────────────────────────────────────────────────────────

function MinistrySection({
  em, currentUserId, event, bulk,
}: {
  em: EventMinistry & { ministry: Ministry };
  currentUserId: string | undefined;
  event: Event;
  bulk?: { data?: EventSchedule[]; waiting?: boolean };
}) {
  const { data: schedules = [], isLoading: ownLoading } = useEventSchedules(em.id, bulk);
  const isLoading = ownLoading || (!!bulk?.waiting && !bulk?.data);
  const confirmSchedule = useConfirmSchedule();
  const color = em.ministry.color ?? 'var(--wis-blue)';
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [attendanceTarget, setAttendanceTarget] = useState<EventSchedule | null>(null);

  const confirmedCount = schedules.filter((s) => s.confirmed === true).length;

  async function handleAnswer(schedule: EventSchedule, confirmed: boolean) {
    if (schedule.user_id !== currentUserId) return;
    try {
      await confirmSchedule.mutateAsync({ id: schedule.id, eventMinistryId: em.id, confirmed });
      setAttendanceTarget(null);
      if (confirmed) setSaveDialogOpen(true);
    } catch (e: unknown) {
      reportError(e, 'Erro');
    }
  }

  return (
    <>
    <div style={{
      background: 'var(--wis-surface)',
      border: '1px solid var(--wis-border)',
      borderRadius: '0.875rem', overflow: 'hidden',
    }}>
      {/* Ministry header */}
      <div style={{
        display: 'flex', alignItems: 'center',
        padding: '0.75rem 1.125rem',
        borderBottom: schedules.length > 0 ? '1px solid var(--wis-border)' : 'none',
        borderLeft: `3px solid ${color}`,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--wis-text)' }}>{em.ministry.name}</p>
          {!isLoading && (
            <p style={{ fontSize: '0.72rem', color: 'var(--wis-text-3)', marginTop: '0.1rem' }}>
              {schedules.length} pessoa{schedules.length !== 1 ? 's' : ''}
              {schedules.length > 0 && ` · ${confirmedCount} confirmad${confirmedCount !== 1 ? 'os' : 'o'}`}
            </p>
          )}
        </div>
      </div>

      {/* People */}
      {isLoading ? (
        <div style={{ padding: '0.875rem 1.125rem', fontSize: '0.8rem', color: 'var(--wis-text-3)' }}>
          A carregar…
        </div>
      ) : schedules.length === 0 ? (
        <div style={{ padding: '0.875rem 1.125rem', fontSize: '0.8rem', color: 'var(--wis-text-3)' }}>
          Nenhuma pessoa escalada
        </div>
      ) : (
        schedules.map((schedule, idx) => {
          const name = schedule.profile?.full_name ?? schedule.user_id;
          const isMe = schedule.user_id === currentUserId;
          const isLast = idx === schedules.length - 1;
          return (
            <div key={schedule.id} style={{
              display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem 0.875rem',
              padding: '0.75rem 1.125rem',
              borderBottom: isLast ? 'none' : '1px solid var(--wis-border)',
            }}>
              <Avatar style={{ width: '2.25rem', height: '2.25rem', flexShrink: 0 }}>
                <AvatarFallback style={{ fontSize: '0.75rem', background: 'var(--wis-surface-4)', color: 'var(--wis-text)' }}>
                  {getInitials(name)}
                </AvatarFallback>
              </Avatar>

              <div style={{ flex: '1 1 8rem', minWidth: 0 }}>
                <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--wis-text)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  {name}
                  {isMe && (
                    <span style={{ fontSize: '0.65rem', color: 'var(--wis-text-3)', fontWeight: 400 }}>(tu)</span>
                  )}
                </p>
                {schedule.functions.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.25rem' }}>
                    {schedule.functions.map((fn) => (
                      <span key={fn} style={{
                        fontSize: '0.68rem', color: 'var(--wis-text-2)',
                        background: 'var(--wis-surface-3)', borderRadius: '0.3rem',
                        padding: '0.1rem 0.4rem',
                      }}>
                        {getFunctionLabel(fn)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Confirmação de presença */}
              <ConfirmControl
                schedule={schedule}
                isMe={isMe}
                event={event}
                onOpen={() => setAttendanceTarget(schedule)}
              />
            </div>
          );
        })
      )}
    </div>

    <ConfirmAttendanceDialog
      open={attendanceTarget !== null}
      onOpenChange={(o) => { if (!o) setAttendanceTarget(null); }}
      eventName={event.name}
      eventSubtitle={`${formatDate(event.date)} · ${formatTime(event.time)}`}
      currentStatus={attendanceTarget?.confirmed ?? null}
      isPending={confirmSchedule.isPending}
      onConfirm={() => attendanceTarget && handleAnswer(attendanceTarget, true)}
      onDecline={() => attendanceTarget && handleAnswer(attendanceTarget, false)}
    />

    <AlertDialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Guardar evento no calendário?</AlertDialogTitle>
          <AlertDialogDescription>
            Presença confirmada em &quot;{event.name}&quot;. Quer adicionar este evento ao calendário do seu celular (Google Calendar, Calendário da Apple, etc.)?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Agora não</AlertDialogCancel>
          <AlertDialogAction onClick={() => downloadEventICS(event)}>
            Guardar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

// ── Confirmação de presença ────────────────────────────────────────────────────

function ConfirmControl({
  schedule, isMe, onOpen, event,
}: {
  schedule: EventSchedule;
  isMe: boolean;
  onOpen: () => void;
  event: Event;
}) {
  const confirmed = schedule.confirmed;

  // Quem NÃO é a pessoa escalada: só vê o estado, sem poder alterar.
  if (!isMe) {
    const label = confirmed === true ? 'Confirmado' : confirmed === false ? 'Recusou' : 'Por confirmar';
    const variant = confirmed === true ? 'wis-badge-success' : confirmed === false ? 'wis-badge-danger' : 'wis-badge-neutral';
    return (
      <span className={`wis-badge ${variant}`} style={{ flexShrink: 0 }}>
        {confirmed === true ? <Check style={{ width: '0.75rem', height: '0.75rem' }} />
          : confirmed === false ? <X style={{ width: '0.75rem', height: '0.75rem' }} />
          : <Minus style={{ width: '0.75rem', height: '0.75rem' }} />}
        {label}
      </span>
    );
  }

  // A própria pessoa: botão interativo com texto claro, que abre o popup confirmar/declinar.
  const isConfirmed = confirmed === true;
  const isDeclined = confirmed === false;
  const label = isConfirmed ? 'Confirmado' : isDeclined ? 'Declinado' : 'Confirmar';
  const variant = isConfirmed ? 'wis-badge-success' : isDeclined ? 'wis-badge-danger' : '';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end',
      gap: '0.5rem', flexShrink: 0, marginLeft: 'auto',
    }}>
      {isConfirmed && (
        <button
          onClick={() => downloadEventICS(event)}
          title="Baixar arquivo .ics para adicionar ao Google Calendar, Apple Calendar ou Outlook"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
            padding: '0.45rem 0.7rem', borderRadius: '9999px',
            fontSize: '0.75rem', fontWeight: 600,
            color: 'var(--wis-text)', background: 'var(--wis-surface-3)',
            border: '1px solid var(--wis-border-strong)',
            cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background 0.12s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--wis-surface-4)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--wis-surface-3)'; }}
        >
          <CalendarPlus style={{ width: '0.85rem', height: '0.85rem' }} />
          Adicionar ao calendário
        </button>
      )}
      <button
        onClick={onOpen}
        title="Clique para confirmar ou declinar sua presença"
        className={variant ? `wis-badge ${variant}` : undefined}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0,
          padding: '0.45rem 0.9rem', borderRadius: '9999px',
          fontSize: '0.75rem', fontWeight: 600,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'background 0.12s, opacity 0.12s, transform 0.1s',
          ...(variant ? {} : {
            color: '#fff', background: 'var(--wis-blue)', border: '1px solid transparent',
          }),
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
      >
        {isConfirmed ? <Check style={{ width: '0.85rem', height: '0.85rem' }} /> : isDeclined ? <X style={{ width: '0.85rem', height: '0.85rem' }} /> : null}
        {label}
      </button>
    </div>
  );
}

// ── Setlist row ───────────────────────────────────────────────────────────────

function SortableSetlistRow({ id, song, index, onClick }: {
  id: string; song: Song & { order_index: number; event_key?: string | null; event_note?: string | null };
  index: number; onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform), transition,
        opacity: isDragging ? 0.6 : 1, position: 'relative', zIndex: isDragging ? 1 : 'auto',
      }}
    >
      <SetlistRow
        song={song}
        index={index}
        onClick={onClick}
        dragHandle={
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Arrastar para reordenar"
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex', alignItems: 'center', flexShrink: 0, color: 'var(--wis-text-3)',
              background: 'none', border: 'none', padding: '0.25rem 0', cursor: 'grab', touchAction: 'none',
            }}
          >
            <GripVertical style={{ width: '0.9rem', height: '0.9rem' }} />
          </button>
        }
      />
    </div>
  );
}

function SetlistRow({ song, index, onClick, dragHandle }: {
  song: Song & { order_index: number; event_key?: string | null; event_note?: string | null };
  index: number; onClick: () => void; dragHandle?: React.ReactNode;
}) {
  const key = song.event_key ?? song.musical_key;
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.875rem',
        padding: '0.75rem 1rem',
        background: 'var(--wis-surface)',
        border: '1px solid var(--wis-border)',
        borderRadius: '0.75rem',
        cursor: 'pointer',
        transition: 'background 0.12s, border-color 0.12s',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'var(--wis-surface-2)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--wis-border-strong)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'var(--wis-surface)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--wis-border)';
      }}
    >
      {dragHandle && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.1rem', flexShrink: 0 }}>
          {dragHandle}
          <span style={{
            width: '1.5rem', textAlign: 'right', flexShrink: 0,
            fontSize: '0.8rem', fontWeight: 700, color: 'var(--wis-text-4)',
          }}>
            {index}
          </span>
        </div>
      )}
      {!dragHandle && (
        <span style={{
          width: '1.75rem', textAlign: 'right', flexShrink: 0,
          fontSize: '0.8rem', fontWeight: 700, color: 'var(--wis-text-4)',
        }}>
          {index}
        </span>
      )}
      <div style={{
        width: '2.25rem', height: '2.25rem', borderRadius: '0.5rem', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--wis-warning-bg)',
      }}>
        <Music2 style={{ width: '1rem', height: '1rem', color: 'var(--wis-warning)' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--wis-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {song.name}
        </p>
        {song.artist && (
          <p style={{ fontSize: '0.75rem', color: 'var(--wis-text-3)', marginTop: '0.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {song.artist}
          </p>
        )}
        {song.event_note && (
          <p style={{
            fontSize: '0.72rem', color: 'var(--wis-warning)', marginTop: '0.2rem', lineHeight: 1.4,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {song.event_note}
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
        {key && <Chip>{key}</Chip>}
        {song.bpm && <Chip>{song.bpm} BPM</Chip>}
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{
        fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em',
        textTransform: 'uppercase', color: 'var(--wis-text-3)',
        marginBottom: '0.75rem',
      }}>
        {label}
      </p>
      {children}
    </div>
  );
}

function MetaItem({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.825rem', color: 'var(--wis-text-2)' }}>
      {icon}
      {children}
    </span>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      fontSize: '0.65rem', fontWeight: 600, padding: '0.15rem 0.5rem',
      borderRadius: '9999px', background: 'var(--wis-surface-3)',
      color: 'var(--wis-text-2)', border: '1px solid var(--wis-border-strong)',
      whiteSpace: 'nowrap',
    }}>{children}</span>
  );
}

// ── YouTube playlist button ───────────────────────────────────────────────────

function extractYoutubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1).split('?')[0];
    return u.searchParams.get('v');
  } catch {
    return null;
  }
}

function YoutubePlaylistButton({ songs }: { songs: Song[] }) {
  const ids = songs
    .filter((s) => !!s.youtube_url)
    .map((s) => extractYoutubeId(s.youtube_url!))
    .filter((id): id is string => !!id);

  if (ids.length === 0) return null;

  const playlistUrl =
    ids.length === 1
      ? `https://www.youtube.com/watch?v=${ids[0]}`
      : `https://www.youtube.com/watch_videos?video_ids=${ids.join(',')}`;

  return (
    <div style={{ marginTop: '0.875rem' }}>
      <a
        href={playlistUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.625rem 1.125rem',
          background: 'var(--wis-surface-2)',
          border: '1px solid var(--wis-border-strong)',
          borderRadius: '0.625rem',
          color: 'var(--wis-text)',
          fontSize: '0.825rem', fontWeight: 600,
          textDecoration: 'none',
          transition: 'background 0.15s, transform 0.12s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--wis-surface-4)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--wis-surface-2)'; e.currentTarget.style.transform = 'none'; }}
      >
        <Youtube style={{ width: '1rem', height: '1rem', color: 'var(--wis-danger)' }} />
        Abrir playlist no YouTube
        <span style={{ fontSize: '0.72rem', opacity: 0.5 }}>({ids.length} música{ids.length !== 1 ? 's' : ''})</span>
        <ExternalLink style={{ width: '0.75rem', height: '0.75rem', opacity: 0.5 }} />
      </a>
    </div>
  );
}

// ── Menu de exportação ──────────────────────────────────────────────────────

/**
 * Substitui o antigo botão único "Exportar": além da escala/setlist do evento,
 * permite gerar o PDF do roteiro de culto associado a este evento.
 */
function ExportMenu({ orgId, eventId }: { orgId: string; eventId: string }) {
  const [open, setOpen] = useState(false);
  const { activeOrg } = useOrgStore();
  const liturgiesEnabled = isOrgFeatureEnabled(activeOrg?.disabled_features, 'liturgies');
  const { data: liturgies = [] } = useLiturgies();
  const liturgy = liturgiesEnabled ? (liturgies.find((l) => l.event_id === eventId) ?? null) : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
          padding: '0.375rem 0.875rem',
          fontSize: '0.775rem', fontWeight: 500,
          background: 'var(--wis-surface-3)',
          border: '1px solid var(--wis-border-strong)',
          borderRadius: '0.5rem',
          color: 'var(--wis-text)', cursor: 'pointer',
          transition: 'background 0.12s',
        }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--wis-surface-4)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--wis-surface-3)')}
        >
          <Printer style={{ width: '0.8rem', height: '0.8rem' }} />
          Exportar
          <ChevronDown style={{ width: '0.7rem', height: '0.7rem', opacity: 0.6 }} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64" style={{
        background: 'var(--wis-surface)', border: '1px solid var(--wis-border-strong)',
        borderRadius: '0.75rem', overflow: 'hidden', padding: '0.3rem',
      }}>
        <ExportMenuItem
          href={`/${orgId}/events/${eventId}/print`}
          icon={<Users style={{ width: '0.9rem', height: '0.9rem' }} />}
          title="Escala e setlist"
          subtitle="Quem está escalado, roteiro e músicas"
          onNavigate={() => setOpen(false)}
        />
        {liturgy ? (
          <ExportMenuItem
            href={`/${orgId}/liturgies/${liturgy.id}/print?print=1`}
            icon={<ClipboardList style={{ width: '0.9rem', height: '0.9rem' }} />}
            title="Roteiro do culto"
            subtitle={`${liturgy.moments.length} momento${liturgy.moments.length !== 1 ? 's' : ''} · PDF`}
            onNavigate={() => setOpen(false)}
          />
        ) : liturgiesEnabled ? (
          <div style={{ display: 'flex', gap: '0.6rem', padding: '0.6rem 0.7rem' }}>
            <FileText style={{ width: '0.9rem', height: '0.9rem', color: 'var(--wis-text-4)', flexShrink: 0, marginTop: '0.1rem' }} />
            <div>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--wis-text-3)' }}>
                Roteiro do culto
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--wis-text-4)', marginTop: '0.1rem' }}>
                Nenhum roteiro associado. Cria um em Roteiros e escolhe este evento.
              </p>
            </div>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function ExportMenuItem({ href, icon, title, subtitle, onNavigate }: {
  href: string; icon: React.ReactNode; title: string; subtitle: string; onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onNavigate}
      style={{
        display: 'flex', gap: '0.6rem', padding: '0.6rem 0.7rem',
        borderRadius: '0.5rem', textDecoration: 'none',
        color: 'var(--wis-text)', transition: 'background 0.12s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--wis-surface-3)')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <span style={{ flexShrink: 0, marginTop: '0.1rem', color: 'var(--wis-text-2)' }}>{icon}</span>
      <span>
        <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--wis-text)' }}>{title}</span>
        <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--wis-text-3)', marginTop: '0.1rem' }}>
          {subtitle}
        </span>
      </span>
    </Link>
  );
}
