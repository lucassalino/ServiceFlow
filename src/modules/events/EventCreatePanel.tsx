'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { DateField, TimeField } from '@/components/ui/date-time-field';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, ImagePlus, X, ZoomIn, Search,
  Check, Users, LayoutGrid, ListMusic,
  CalendarDays, Music2, Clock, Plus, CalendarOff, FileUp, AlertTriangle, Shuffle,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useOrgStore } from '@/stores/orgStore';
import { useCreateEvent } from '@/hooks/useEvents';
import { useMinistries } from '@/hooks/useMinistries';
import { useSongs } from '@/hooks/useSongs';
import { useOrgUnavailability } from '@/hooks/useAvailability';
import { useOrgFamilies } from '@/hooks/useFamily';
import { FamilySchedulingHints } from './FamilySchedulingHints';
import { uploadEventImageAction } from '@/actions/events';
import { compressImage } from '@/lib/image-compress';
import { setupEventScheduleAction, setupEventSetlistAction, setupEventTimelineAction } from '@/actions/schedule';
import { pickRandomSetlistAction } from '@/actions/songs';
import { unwrapLockGuarded } from '@/lib/downgrade-lock';
import { resolveFunction, SONG_KEYS } from '@/lib/constants';
import { findConflictingUnavailability, describeUnavailability } from '@/lib/availability';
import { fetchMinistryMembersAction } from '@/actions/members';
import type { Ministry, Song } from '@/types/models';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { getInitials } from '@/lib/utils';
import { SongCsvImportDialog } from '@/modules/songs/SongCsvImportDialog';
import type { ImportedSong } from '@/actions/setlist-import';
import { reportError } from '@/stores/errorDialogStore';

// ── Schema ────────────────────────────────────────────────────────────────────

const schema = z.object({
  name:         z.string().min(1, 'Nome é obrigatório'),
  date:         z.string().min(1, 'Data é obrigatória'),
  time:         z.string().min(1, 'Horário é obrigatório'),
  arrival_time: z.string().nullable().optional(),
  location:     z.string().nullable().optional(),
  description:  z.string().nullable().optional(),
  observations: z.string().nullable().optional(),
  is_published: z.boolean().default(false),
});
type FormValues = z.infer<typeof schema>;

const STEPS: { label: string; description: string; icon: React.ReactNode }[] = [
  { label: 'Informações',  description: 'Nome, data, horário e local', icon: <CalendarDays style={{ width: '0.9rem', height: '0.9rem' }} /> },
  { label: 'Ministérios',  description: 'Quais equipas participam',    icon: <LayoutGrid   style={{ width: '0.9rem', height: '0.9rem' }} /> },
  { label: 'Integrantes',  description: 'Escala de membros',           icon: <Users        style={{ width: '0.9rem', height: '0.9rem' }} /> },
  { label: 'Setlist',      description: 'Músicas do evento',           icon: <Music2       style={{ width: '0.9rem', height: '0.9rem' }} /> },
  { label: 'Roteiro',      description: 'Horários do evento',          icon: <Clock        style={{ width: '0.9rem', height: '0.9rem' }} /> },
];

// ── Shared button styles ──────────────────────────────────────────────────────

const ghostBtn: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
  padding: '0.55rem 1rem', borderRadius: '0.5rem',
  background: 'var(--wis-surface-3)',
  border: '1px solid var(--wis-border-strong)',
  color: 'var(--wis-text-2)', fontSize: '0.875rem', fontWeight: 500,
  cursor: 'pointer', transition: 'background 0.12s',
};

const card: React.CSSProperties = {
  background: 'var(--wis-surface-2)',
  border: '1px solid var(--wis-border)',
  borderRadius: '0.875rem', overflow: 'hidden',
};

const rowBase: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '0.875rem',
  padding: '0.75rem 1rem', cursor: 'pointer', transition: 'background 0.1s',
};

// ── Sidebar step list ─────────────────────────────────────────────────────────

function Sidebar({ current, onBack, onStepClick, maxStepReached }: {
  current: number; onBack: () => void;
  onStepClick: (step: number) => void;
  maxStepReached: number;
}) {
  return (
    <div className="ep-sidebar" style={{
      width: '260px', flexShrink: 0,
      flexDirection: 'column',
      padding: '2rem 1.5rem',
      borderRight: '1px solid var(--wis-border)',
      background: 'rgba(0,0,0,0.15)',
    }}>
      <button
        onClick={onBack}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
          fontSize: '0.8rem', fontWeight: 500, color: 'var(--wis-text-2)',
          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
          marginBottom: '2.25rem', transition: 'color 0.12s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--wis-text)')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--wis-text-2)')}
      >
        <ArrowLeft style={{ width: '0.875rem', height: '0.875rem' }} />
        Eventos
      </button>

      <h1 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--wis-text)', marginBottom: '0.25rem' }}>
        Novo Evento
      </h1>
      <p style={{ fontSize: '0.8rem', color: 'var(--wis-text-3)', marginBottom: '2rem' }}>
        Passo {current} de {STEPS.length}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {STEPS.map((s, i) => {
          const num = i + 1;
          const done = current > num;
          const active = current === num;
          const enabled = num <= maxStepReached;
          return (
            <button
              key={i}
              onClick={() => enabled && onStepClick(num)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                padding: '0.625rem 0.75rem', borderRadius: '0.625rem',
                background: active ? 'var(--wis-surface-3)' : 'transparent',
                border: 'none', cursor: enabled ? 'pointer' : 'default',
                textAlign: 'left', transition: 'background 0.12s',
                opacity: enabled ? 1 : 0.45,
              }}
              onMouseEnter={(e) => { if (!active && enabled) e.currentTarget.style.background = 'var(--wis-surface-2)'; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = active ? 'var(--wis-surface-3)' : 'transparent'; }}
            >
              <div style={{
                width: '1.625rem', height: '1.625rem', borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.65rem', fontWeight: 800,
                border: `2px solid ${active ? 'var(--wis-border)' : done ? 'var(--wis-border-strong)' : 'var(--wis-border-strong)'}`,
                background: active ? 'var(--wis-blue)' : 'transparent',
                color: active ? '#fff' : done ? 'var(--wis-text-2)' : 'var(--wis-text-4)',
                transition: 'all 0.2s',
              }}>
                {done ? <Check style={{ width: '0.7rem', height: '0.7rem' }} /> : num}
              </div>
              <div style={{ paddingTop: '0.05rem' }}>
                <p style={{ fontSize: '0.8rem', fontWeight: active ? 700 : 500, color: active ? '#fff' : done ? 'var(--wis-text-2)' : 'var(--wis-text-4)', lineHeight: 1.3 }}>
                  {s.label}
                </p>
                <p style={{ fontSize: '0.7rem', color: active ? 'var(--wis-text-2)' : 'var(--wis-text-4)', marginTop: '0.1rem' }}>
                  {s.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Save bar (grava todas as tabs de uma vez) ──────────────────────────────────

function SaveBar({ step, totalSteps, onCancel, onPrev, onNext, saving }: {
  step: number; totalSteps: number;
  onCancel: () => void; onPrev: () => void; onNext: () => void; saving: boolean;
}) {
  const isLast = step === totalSteps;
  const current = STEPS[step - 1];
  return (
    <div className="ep-savebar">
      <div className="ep-dock">
        <div className="ep-dock-progress">
          <span className="ep-dock-step">Passo {step} de {totalSteps}{current ? ` · ${current.label}` : ''}</span>
          <span className="ep-dock-track"><span style={{ width: `${(step / totalSteps) * 100}%` }} /></span>
        </div>
        <div className="ep-dock-actions">
          {step === 1 ? (
            <button type="button" className="ep-dock-btn ghost" onClick={onCancel} disabled={saving}>
              Cancelar
            </button>
          ) : (
            <>
              <button type="button" className="ep-dock-btn ghost ep-dock-cancel" onClick={onCancel} disabled={saving} aria-label="Cancelar">
                <X className="ep-dock-cancel-icon" style={{ width: '1rem', height: '1rem' }} />
                <span>Cancelar</span>
              </button>
              <button type="button" className="ep-dock-btn ghost" onClick={onPrev} disabled={saving} aria-label="Voltar">
                <ArrowLeft style={{ width: '0.95rem', height: '0.95rem' }} />
                <span>Voltar</span>
              </button>
            </>
          )}
          <button type="button" className="ep-dock-btn primary" onClick={onNext} disabled={saving}>
            {isLast ? (
              <>
                <Check style={{ width: '0.95rem', height: '0.95rem' }} />
                {saving ? 'A criar…' : 'Criar evento'}
              </>
            ) : (
              <>
                Próximo
                <ArrowRight style={{ width: '0.95rem', height: '0.95rem' }} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props { onBack: () => void }

export function EventCreatePanel({ onBack }: Props) {
  const { activeOrg } = useOrgStore();
  const qc = useQueryClient();
  const { data: familyLinks } = useOrgFamilies(activeOrg?.id);
  const createEvent = useCreateEvent();
  const { data: ministries = [] } = useMinistries();
  const { data: songs = [] } = useSongs();
  const { data: unavailabilityByUser } = useOrgUnavailability();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  // Até onde o utilizador já avançou com "Próximo" — trava saltar passos
  // pelo menu/abas sem antes passar pelos anteriores (recuar é sempre livre).
  const [maxStepReached, setMaxStepReached] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [saving, setSaving] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [selectedMinistryIds, setSelectedMinistryIds] = useState<string[]>([]);
  const [membersByMinistry, setMembersByMinistry] = useState<Record<string, { userId: string; functions: string[] }[]>>({});
  // Membros associados a cada ministério (com as suas funções nesse ministério)
  const [ministryRoster, setMinistryRoster] = useState<Record<string, { userId: string; name: string; avatarUrl: string | null; functions: string[] }[]>>({});
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const [songKeys, setSongKeys] = useState<Record<string, string>>({});
  const [songNotes, setSongNotes] = useState<Record<string, string>>({});
  const [songSearch, setSongSearch] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [timelineItems, setTimelineItems] = useState<{ time: string; title: string }[]>([]);

  // Junta as músicas importadas do CSV à setlist (mantém ordem, sem duplicar).
  function handleImported(imported: ImportedSong[]) {
    setSelectedSongIds((prev) => {
      const next = [...prev];
      for (const s of imported) if (!next.includes(s.songId)) next.push(s.songId);
      return next;
    });
    setSongKeys((prev) => {
      const next = { ...prev };
      for (const s of imported) if (s.musical_key && !next[s.songId]) next[s.songId] = s.musical_key;
      return next;
    });
  }
  const [newTimelineTime, setNewTimelineTime] = useState('');
  const [newTimelineTitle, setNewTimelineTitle] = useState('');

  const { register, handleSubmit, setValue, watch, trigger, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: { name: '', date: '', time: '', arrival_time: '', location: '', description: '', observations: '', is_published: false },
  });
  const isPublished = watch('is_published');
  const watchedDate = watch('date');
  const watchedTime = watch('time');

  useEffect(() => {
    if (step !== 3 || selectedMinistryIds.length === 0) return;
    let cancelled = false;
    type RM = { user_id: string; functions: string[]; profile: { full_name: string; email: string; avatar_url: string | null } | null };
    Promise.all(selectedMinistryIds.map(async (mid) => {
      const members = await fetchMinistryMembersAction(mid);
      return [mid, members as unknown as RM[]] as const;
    }))
      .then((results) => {
        if (cancelled) return;
        const map: Record<string, { userId: string; name: string; avatarUrl: string | null; functions: string[] }[]> = {};
        for (const [mid, members] of results) {
          map[mid] = members.map((m) => ({
            userId: m.user_id,
            name: m.profile?.full_name || 'Sem nome',
            avatarUrl: m.profile?.avatar_url ?? null,
            functions: m.functions ?? [],
          }));
        }
        setMinistryRoster(map);
      })
      .catch(() => { if (!cancelled) setMinistryRoster({}); });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selectedMinistryIds]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function toggleMinistry(id: string) {
    setSelectedMinistryIds((prev) => prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]);
    setMembersByMinistry((prev) => { if (!prev[id]) return prev; const { [id]: _, ...rest } = prev; return rest; });
  }

  function isMemberSelected(ministryId: string, userId: string) {
    return (membersByMinistry[ministryId] ?? []).some((m) => m.userId === userId);
  }

  function getMemberFunctions(ministryId: string, userId: string) {
    return (membersByMinistry[ministryId] ?? []).find((m) => m.userId === userId)?.functions ?? [];
  }

  // Nomes dos outros ministérios (deste evento) onde a pessoa já está selecionada.
  function otherMinistriesFor(currentMinistryId: string, userId: string): string[] {
    return Object.entries(membersByMinistry)
      .filter(([mid, members]) => mid !== currentMinistryId && members.some((m) => m.userId === userId))
      .map(([mid]) => (ministries as unknown as Ministry[]).find((m) => m.id === mid)?.name)
      .filter((name): name is string => !!name);
  }

  function toggleMember(ministryId: string, userId: string) {
    setMembersByMinistry((prev) => {
      const cur = prev[ministryId] ?? [];
      const has = cur.some((m) => m.userId === userId);
      return { ...prev, [ministryId]: has ? cur.filter((m) => m.userId !== userId) : [...cur, { userId, functions: [] }] };
    });
  }

  function toggleMemberFunction(ministryId: string, userId: string, fn: string) {
    setMembersByMinistry((prev) => {
      const cur = prev[ministryId] ?? [];
      return { ...prev, [ministryId]: cur.map((m) => m.userId !== userId ? m : { ...m, functions: m.functions.includes(fn) ? m.functions.filter((f) => f !== fn) : [...m.functions, fn] }) };
    });
  }

  function toggleSong(songId: string) {
    setSelectedSongIds((prev) => {
      if (prev.includes(songId)) return prev.filter((id) => id !== songId);
      // Ao adicionar, sugere o Tom habitual da música (se tiver).
      const song = (songs as unknown as Song[]).find((s) => s.id === songId);
      if (song?.musical_key) setSongKeys((k) => ({ ...k, [songId]: song.musical_key! }));
      return [...prev, songId];
    });
  }

  const [autoCount, setAutoCount] = useState(4);
  const [autoPicking, setAutoPicking] = useState(false);
  async function handleAutoPick() {
    if (autoCount <= 0 || !activeOrg) return;
    setAutoPicking(true);
    try {
      const picked = await pickRandomSetlistAction(activeOrg.id, autoCount);
      setSelectedSongIds(picked.map((s) => s.id));
      const keys: Record<string, string> = {};
      for (const s of picked) if (s.musical_key) keys[s.id] = s.musical_key;
      setSongKeys((k) => ({ ...k, ...keys }));
      toast.success(`${picked.length} música(s) selecionada(s)`);
    } catch (e) {
      reportError(e, 'Erro ao selecionar músicas');
    } finally {
      setAutoPicking(false);
    }
  }

  function setSongKey(songId: string, key: string) {
    setSongKeys((prev) => {
      if (!key) { const next = { ...prev }; delete next[songId]; return next; }
      return { ...prev, [songId]: key };
    });
  }

  function setSongNote(songId: string, note: string) {
    setSongNotes((prev) => {
      if (!note) { const next = { ...prev }; delete next[songId]; return next; }
      return { ...prev, [songId]: note };
    });
  }

  function addTimelineItem() {
    if (!newTimelineTime || !newTimelineTitle.trim()) {
      toast.error('Preenche a hora e o título do momento');
      return;
    }
    setTimelineItems((prev) =>
      [...prev, { time: newTimelineTime, title: newTimelineTitle.trim() }]
        .sort((a, b) => a.time.localeCompare(b.time)),
    );
    setNewTimelineTime('');
    setNewTimelineTitle('');
  }

  function removeTimelineItem(index: number) {
    setTimelineItems((prev) => prev.filter((_, i) => i !== index));
  }

  // Cria o evento e grava TUDO de uma vez: informações + imagem + ministérios/integrantes + setlist.
  const doSaveAll = handleSubmit(
    async (values) => {
      if (!activeOrg?.id) { toast.error('Organização não encontrada'); return; }
      setSaving(true);
      try {
        let coverImageUrl: string | null = null;
        if (imageFile) {
          const fd = new FormData();
          fd.append('file', await compressImage(imageFile));
          fd.append('orgId', activeOrg.id);
          const up = await uploadEventImageAction(fd);
          if (!up.ok) throw new Error(up.message);
          coverImageUrl = up.url;
        }
        const ev = await createEvent.mutateAsync({
          ...values, color: null, cover_image_url: coverImageUrl,
          arrival_time: values.arrival_time || null,
          location: values.location || null, description: values.description || null,
          observations: values.observations || null,
        });
        const setup = selectedMinistryIds.map((mid) => ({ ministryId: mid, members: membersByMinistry[mid] ?? [] }));
        if (setup.length > 0) unwrapLockGuarded(await setupEventScheduleAction(ev.id, setup));
        if (selectedSongIds.length > 0) await setupEventSetlistAction(ev.id, selectedSongIds, songKeys, songNotes);
        if (timelineItems.length > 0) await setupEventTimelineAction(ev.id, timelineItems);
        qc.invalidateQueries({ queryKey: ['events'] });
        toast.success('Evento criado com sucesso');
        onBack();
      } catch (e: unknown) {
        reportError(e, 'Erro ao guardar');
      } finally {
        setSaving(false);
      }
    },
    () => { setStep(1); toast.error('Preenche o nome, a data e a hora'); },
  );

  async function handleNext() {
    if (step === 1) {
      const valid = await trigger();
      if (!valid) { toast.error('Preenche o nome, a data e a hora'); return; }
      setStep(2);
      setMaxStepReached((m) => Math.max(m, 2) as typeof m);
      return;
    }
    if (step < STEPS.length) {
      const next = (step + 1) as typeof step;
      setStep(next);
      setMaxStepReached((m) => Math.max(m, next) as typeof m);
      return;
    }
    await doSaveAll();
  }

  function goToStep(num: number) {
    if (num > maxStepReached) return; // só recuar ou ir até onde já se chegou
    setStep(num as typeof step);
  }

  const activeMinistries = (ministries as unknown as { id: string; name: string; icon: string; color: string; is_active: boolean }[]).filter((m) => m.is_active);
  const filteredSongs = useMemo(() => {
    const q = songSearch.trim().toLowerCase();
    if (!q) return songs as unknown as Song[];
    return (songs as unknown as Song[]).filter((s) => s.name.toLowerCase().includes(q) || (s.artist?.toLowerCase().includes(q) ?? false));
  }, [songs, songSearch]);

  const totalSelectedMembers = Object.values(membersByMinistry).reduce((acc, m) => acc + m.length, 0);
  const isPending = createEvent.isPending || isSubmitting;

  return (
    <>
      <style>{`
        .ep-layout { display: flex; min-height: 100%; max-width: 100%; }
        .ep-sidebar { display: flex; }
        .ep-steptabs { display: none; }
        .ep-content { padding: 2.5rem 3rem 4rem; min-width: 0; }
        .ep-member-grid > *, .ep-ministry-grid > *, .ep-date-grid > * { min-width: 0; }
        .ep-two-col { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; }
        .ep-date-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.875rem; }
        /* Inputs nativos de data/hora têm uma largura mínima própria do
           browser que "width: 100%" nem sempre consegue encolher — e um
           font-size abaixo de 16px faz o Safari do iOS dar zoom ao focar,
           empurrando o campo para fora do ecrã. */
        .ep-content input[type="date"],
        .ep-content input[type="time"] { width: 100%; min-width: 0; max-width: 100%; font-size: 1rem; }
        .ep-ministry-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
        .ep-member-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem; }
        .ep-setlist-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; align-items: start; }
        .ep-setlist-grid > * { min-width: 0; }
        @media (max-width: 767px) {
          .ep-sidebar { display: none !important; }
          .ep-steptabs { display: flex; gap: 0.375rem; overflow-x: auto; margin-bottom: 1.25rem; }
          .ep-content { padding: 1.25rem 1.1rem 2rem; overflow-x: hidden; }
          .ep-two-col { grid-template-columns: minmax(0, 1fr); }
          .ep-date-grid { grid-template-columns: minmax(0, 1fr); }
          .ep-ministry-grid { grid-template-columns: minmax(0, 1fr); }
          .ep-member-grid { grid-template-columns: minmax(0, 1fr); }
          .ep-setlist-grid { grid-template-columns: minmax(0, 1fr); }
        }
      `}</style>

      <div className="dash-purple-bg ep-layout">

        {/* ── Sidebar ──────────────────────────────────────────────────── */}
        <Sidebar current={step} onBack={onBack} onStepClick={goToStep} maxStepReached={maxStepReached} />

        {/* ── Content ──────────────────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto' }} className="ep-content">

          {/* Abas de passos (só mobile) */}
          <div className="ep-steptabs scrollbar-none">
            {STEPS.map((s, i) => {
              const num = (i + 1) as 1 | 2 | 3 | 4 | 5;
              const active = step === num;
              const enabled = num <= maxStepReached;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => goToStep(num)}
                  disabled={!enabled}
                  style={{
                    flexShrink: 0, padding: '0.4rem 0.8rem', borderRadius: '9999px',
                    fontSize: '0.78rem', fontWeight: active ? 600 : 500, cursor: enabled ? 'pointer' : 'default',
                    background: active ? 'var(--wis-blue)' : 'var(--wis-surface-3)',
                    color: active ? '#fff' : 'var(--wis-text-2)',
                    border: `1px solid ${active ? 'var(--wis-border)' : 'var(--wis-border-strong)'}`,
                    whiteSpace: 'nowrap',
                    opacity: enabled ? 1 : 0.45,
                  }}
                >
                  {i + 1}. {s.label}
                </button>
              );
            })}
          </div>

          {/* Step title */}
          <div style={{ marginBottom: '1.75rem' }}>
            <p style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--wis-text-3)', marginBottom: '0.375rem' }}>
              {STEPS[step - 1].description}
            </p>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--wis-text)', letterSpacing: '-0.02em' }}>
              {STEPS[step - 1].label}
            </h2>
          </div>

          {/* ─── Step 1: Informações ──────────────────────────────────── */}
          {step === 1 && (
            <form ref={formRef} onSubmit={(e) => { e.preventDefault(); handleNext(); }} className="dark-inputs">
              <div className="ep-two-col">

                {/* Left column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>

                  {/* Name */}
                  <div className="space-y-1.5">
                    <Label>Nome <span style={{ color: 'var(--wis-danger)' }}>*</span></Label>
                    <Input id="name" placeholder="Nome do evento" {...register('name')} />
                    {errors.name && <p style={{ fontSize: '0.75rem', color: 'var(--wis-danger)' }}>{errors.name.message}</p>}
                  </div>

                  {/* Date + Time */}
                  <div className="ep-date-grid">
                    <div className="space-y-1.5">
                      <Label>Data <span style={{ color: 'var(--wis-danger)' }}>*</span></Label>
                      <DateField value={watch('date') ?? ''} onChange={(v) => setValue('date', v, { shouldValidate: true, shouldDirty: true })} invalid={!!errors.date} />
                      {errors.date && <p style={{ fontSize: '0.75rem', color: 'var(--wis-danger)' }}>{errors.date.message}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label>Horário <span style={{ color: 'var(--wis-danger)' }}>*</span></Label>
                      <TimeField value={watch('time') ?? ''} onChange={(v) => setValue('time', v, { shouldValidate: true, shouldDirty: true })} invalid={!!errors.time} />
                      {errors.time && <p style={{ fontSize: '0.75rem', color: 'var(--wis-danger)' }}>{errors.time.message}</p>}
                    </div>
                  </div>

                  {/* Hora de chegada */}
                  <div className="space-y-1.5">
                    <Label>Hora de chegada da equipa</Label>
                    <TimeField value={watch('arrival_time') ?? ''} onChange={(v) => setValue('arrival_time', v, { shouldValidate: true, shouldDirty: true })} invalid={!!errors.arrival_time} clearable />
                    <p style={{ fontSize: '0.72rem', color: 'var(--wis-text-3)' }}>
                      Opcional — a que horas a equipa deve chegar (ensaio/passagem de som).
                    </p>
                  </div>

                  {/* Location */}
                  <div className="space-y-1.5">
                    <Label>Local</Label>
                    <Input placeholder="Local do evento" {...register('location')} />
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5">
                    <Label>Descrição</Label>
                    <Textarea placeholder="Descrição do evento" rows={3} {...register('description')} />
                  </div>

                  {/* Observations */}
                  <div className="space-y-1.5">
                    <Label>Observações</Label>
                    <Textarea placeholder="Observações internas" rows={2} {...register('observations')} />
                  </div>

                  {/* Published */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <Checkbox
                      id="is_published"
                      checked={isPublished}
                      onCheckedChange={(v) => setValue('is_published', v === true)}
                      style={{ borderColor: 'var(--wis-border-strong)' }}
                    />
                    <Label htmlFor="is_published" style={{ cursor: 'pointer', color: 'var(--wis-text)', fontSize: '0.875rem' }}>
                      Publicar evento
                    </Label>
                  </div>
                </div>

                {/* Right column — cover image */}
                <div className="space-y-1.5">
                  <Label style={{ color: 'var(--wis-text-2)', fontSize: '0.8rem' }}>Imagem de capa</Label>
                  {imagePreview ? (
                    <div className="relative rounded-xl overflow-hidden group" style={{ height: '16rem' }}>
                      <img src={imagePreview} alt="Capa" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                      <button type="button" onClick={() => setLightboxOpen(true)}
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="h-8 w-8 text-[color:var(--wis-text)] drop-shadow-lg" />
                      </button>
                      <button type="button" onClick={clearImage}
                        className="absolute top-2 right-2 z-10 bg-black/60 text-[color:var(--wis-text)] rounded-full p-1 hover:bg-black/80 transition-colors">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => fileInputRef.current?.click()}
                      style={{
                        width: '100%', height: '16rem',
                        border: '2px dashed var(--wis-border-strong)', borderRadius: '0.75rem',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                        background: 'var(--wis-surface-2)', cursor: 'pointer', color: 'var(--wis-text-3)',
                        transition: 'border-color 0.15s, background 0.15s',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--wis-border-strong)'; e.currentTarget.style.background = 'var(--wis-surface-3)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--wis-border-strong)'; e.currentTarget.style.background = 'var(--wis-surface-2)'; }}
                    >
                      <ImagePlus style={{ width: '2rem', height: '2rem' }} />
                      <span style={{ fontSize: '0.85rem' }}>Clica para adicionar imagem</span>
                    </button>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </div>
              </div>
            </form>
          )}

          {/* ─── Step 2: Ministérios ──────────────────────────────────── */}
          {step === 2 && (
            <div>
              {activeMinistries.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', ...card }}>
                  <LayoutGrid style={{ width: '2.5rem', height: '2.5rem', color: 'var(--wis-text-4)', margin: '0 auto 1rem' }} />
                  <p style={{ fontSize: '0.9rem', color: 'var(--wis-text-3)' }}>Nenhum ministério activo.</p>
                </div>
              ) : (
                <div className="ep-ministry-grid" style={{ ...card }}>
                  {activeMinistries.map((m, idx) => {
                    const checked = selectedMinistryIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '0.875rem',
                          padding: '1rem 1.125rem', cursor: 'pointer',
                          background: checked ? 'var(--wis-surface-3)' : 'transparent',
                          borderBottom: idx < activeMinistries.length - 1 ? '1px solid var(--wis-border)' : 'none',
                          transition: 'background 0.1s',
                        }}
                        onMouseEnter={(e) => { if (!checked) (e.currentTarget as HTMLElement).style.background = 'var(--wis-surface-2)'; }}
                        onMouseLeave={(e) => { if (!checked) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                      >
                        <Checkbox checked={checked} onCheckedChange={() => toggleMinistry(m.id)} />
                        <div style={{
                          width: '2.25rem', height: '2.25rem', borderRadius: '0.625rem', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: `color-mix(in srgb, ${m.color} 9%, transparent)`, border: `1px solid color-mix(in srgb, ${m.color} 19%, transparent)`,
                          fontSize: '0.9rem', fontWeight: 800, color: m.color,
                        }}>
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--wis-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</p>
                        </div>
                        {checked && <Check style={{ width: '0.875rem', height: '0.875rem', color: 'var(--wis-success)', flexShrink: 0 }} />}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── Step 3: Integrantes ──────────────────────────────────── */}
          {step === 3 && (
            <div>
              {selectedMinistryIds.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', ...card }}>
                  <Users style={{ width: '2.5rem', height: '2.5rem', color: 'var(--wis-text-4)', margin: '0 auto 1rem' }} />
                  <p style={{ fontSize: '0.9rem', color: 'var(--wis-text-3)', marginBottom: '1rem' }}>Nenhum ministério selecionado.</p>
                  <button style={ghostBtn} onClick={() => setStep(2)}>← Seleccionar ministérios</button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {totalSelectedMembers > 0 && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--wis-text-2)' }}>
                      <span style={{ color: 'var(--wis-text)', fontWeight: 600 }}>{totalSelectedMembers}</span> membro{totalSelectedMembers !== 1 ? 's' : ''} selecionado{totalSelectedMembers !== 1 ? 's' : ''}
                    </p>
                  )}
                  <FamilySchedulingHints
                    familyLinks={familyLinks}
                    membersByMinistry={membersByMinistry}
                    ministryRoster={ministryRoster}
                    ministries={(ministries as unknown as Ministry[]).map((m) => ({ id: m.id, name: m.name }))}
                    onAdd={(ministryId, userId) => toggleMember(ministryId, userId)}
                  />
                  <div className="ep-member-grid">
                    {selectedMinistryIds.map((ministryId) => {
                      const ministry = (ministries as unknown as Ministry[]).find((m) => m.id === ministryId);
                      if (!ministry) return null;
                      const selectedIds = membersByMinistry[ministryId] ?? [];
                      const roster = ministryRoster[ministryId] ?? [];
                      return (
                        <div key={ministryId} style={card}>
                          <div style={{
                            display: 'flex', alignItems: 'center', gap: '0.75rem',
                            padding: '0.75rem 1rem', background: 'var(--wis-surface-2)',
                            borderBottom: '1px solid var(--wis-border)',
                          }}>
                            <div style={{
                              width: '1.625rem', height: '1.625rem', borderRadius: '0.4rem',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              background: `${ministry.color ?? 'var(--wis-blue)'}18`,
                              fontSize: '0.65rem', fontWeight: 800, color: ministry.color ?? 'var(--wis-blue)',
                            }}>
                              {ministry.name.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--wis-text)', flex: 1 }}>{ministry.name}</span>
                            {selectedIds.length > 0 && (
                              <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '0.1rem 0.45rem', borderRadius: '9999px', background: 'var(--wis-surface-4)', color: 'var(--wis-text)' }}>
                                {selectedIds.length}
                              </span>
                            )}
                          </div>
                          {roster.length === 0 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--wis-text-3)', padding: '0.75rem 1rem' }}>
                              Nenhum membro neste ministério. Adiciona pessoas ao ministério primeiro.
                            </p>
                          ) : (
                            roster.map((rm) => {
                              const name = rm.name;
                              const checked = isMemberSelected(ministryId, rm.userId);
                              const fns = getMemberFunctions(ministryId, rm.userId);
                              const personFunctions = rm.functions.map(resolveFunction);
                              const conflict = watchedDate
                                ? findConflictingUnavailability(unavailabilityByUser?.[rm.userId], watchedDate, watchedTime)
                                : null;
                              const otherMinistries = checked ? otherMinistriesFor(ministryId, rm.userId) : [];
                              return (
                                <div key={rm.userId} style={{ borderBottom: '1px solid var(--wis-border)' }}>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.625rem 1rem', cursor: 'pointer', background: checked ? 'var(--wis-surface-2)' : 'transparent', transition: 'background 0.1s' }}>
                                    <Checkbox checked={checked} onCheckedChange={() => toggleMember(ministryId, rm.userId)} />
                                    <Avatar className="h-6 w-6 flex-shrink-0">
                                      <AvatarFallback style={{ fontSize: '0.6rem', background: 'var(--wis-surface-4)', color: 'var(--wis-text)' }}>{getInitials(name)}</AvatarFallback>
                                    </Avatar>
                                    <span style={{ flex: 1, fontSize: '0.82rem', color: 'var(--wis-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                                    {otherMinistries.length > 0 && (
                                      <span title={`Também escalado em: ${otherMinistries.join(', ')}`} style={{ display: 'inline-flex', flexShrink: 0 }}>
                                        <AlertTriangle style={{ width: '0.75rem', height: '0.75rem', color: 'var(--wis-warning)' }} />
                                      </span>
                                    )}
                                    {conflict && (
                                      <span title={describeUnavailability(conflict)} style={{ display: 'inline-flex', flexShrink: 0 }}>
                                        <CalendarOff style={{ width: '0.75rem', height: '0.75rem', color: 'var(--wis-danger)' }} />
                                      </span>
                                    )}
                                    {checked && fns.length > 0 && (
                                      <span style={{ fontSize: '0.7rem', color: 'var(--wis-text-3)', flexShrink: 0 }}>{fns.length} fn</span>
                                    )}
                                  </label>
                                  {checked && (
                                    <div style={{ margin: '0 1rem 0.625rem', padding: '0.625rem', background: 'var(--wis-surface-2)', borderRadius: '0.5rem' }}>
                                      {personFunctions.length === 0 ? (
                                        <p style={{ fontSize: '0.75rem', color: 'var(--wis-text-3)' }}>Esta pessoa não tem funções neste ministério.</p>
                                      ) : (
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                                          {personFunctions.map((f) => (
                                            <label key={f.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.5rem', borderRadius: '0.375rem', cursor: 'pointer', fontSize: '0.78rem', color: 'var(--wis-text-2)' }}>
                                              <Checkbox checked={fns.includes(f.key)} onCheckedChange={() => toggleMemberFunction(ministryId, rm.userId, f.key)} />
                                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.emoji} {f.label}</span>
                                            </label>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── Step 4: Setlist ──────────────────────────────────────── */}
          {step === 4 && (
            <div>
              <div className="ep-setlist-grid">
                {/* Songs list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }} className="dark-inputs">
                      <Search style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--wis-text-3)', pointerEvents: 'none' }} />
                      <Input placeholder="Pesquisar músicas…" className="pl-9" value={songSearch} onChange={(e) => setSongSearch(e.target.value)} />
                    </div>
                    <button
                      type="button"
                      onClick={() => { if (!activeOrg?.id) { toast.error('Organização não encontrada'); return; } setImportOpen(true); }}
                      title="Importar setlist de um ficheiro CSV"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0,
                        padding: '0.5rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: 600,
                        background: 'var(--wis-blue-soft)', border: '1px solid var(--wis-blue-border)',
                        color: 'var(--wis-blue)', cursor: 'pointer',
                      }}
                    >
                      <FileUp style={{ width: '0.9rem', height: '0.9rem' }} /> Importar CSV
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }} className="dark-inputs">
                    <Input
                      type="number" min={1} max={30} value={autoCount}
                      onChange={(e) => setAutoCount(Number(e.target.value))}
                      style={{ width: '4.5rem', flexShrink: 0 }}
                    />
                    <button
                      type="button"
                      onClick={handleAutoPick}
                      disabled={autoPicking}
                      title="Escolhe músicas priorizando as menos tocadas recentemente"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0,
                        padding: '0.5rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: 600,
                        background: 'var(--wis-surface-3)', border: '1px solid var(--wis-border-strong)',
                        color: 'var(--wis-text-2)', cursor: autoPicking ? 'default' : 'pointer',
                      }}
                    >
                      <Shuffle style={{ width: '0.9rem', height: '0.9rem' }} />
                      {autoPicking ? 'A selecionar…' : 'Selecionar automaticamente'}
                    </button>
                  </div>

                  <div style={{ ...card, maxHeight: '22rem', overflowY: 'auto' }}>
                    {filteredSongs.length === 0 ? (
                      <div style={{ padding: '2.5rem', textAlign: 'center' }}>
                        <ListMusic style={{ width: '2rem', height: '2rem', color: 'var(--wis-text-4)', margin: '0 auto 0.75rem' }} />
                        <p style={{ fontSize: '0.875rem', color: 'var(--wis-text-3)' }}>
                          {songSearch ? 'Nenhuma música encontrada.' : 'Nenhuma música criada ainda.'}
                        </p>
                      </div>
                    ) : (
                      filteredSongs.map((song, idx) => {
                        const checked = selectedSongIds.includes(song.id);
                        return (
                          <label
                            key={song.id}
                            style={{
                              ...rowBase,
                              borderBottom: idx < filteredSongs.length - 1 ? '1px solid var(--wis-border)' : 'none',
                              background: checked ? 'var(--wis-surface-3)' : 'transparent',
                            }}
                            onMouseEnter={(e) => { if (!checked) (e.currentTarget as HTMLElement).style.background = 'var(--wis-surface-2)'; }}
                            onMouseLeave={(e) => { if (!checked) (e.currentTarget as HTMLElement).style.background = checked ? 'var(--wis-surface-3)' : 'transparent'; }}
                          >
                            <Checkbox checked={checked} onCheckedChange={() => toggleSong(song.id)} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--wis-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.name}</p>
                              {song.artist && <p style={{ fontSize: '0.75rem', color: 'var(--wis-text-3)', marginTop: '0.1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.artist}</p>}
                            </div>
                            {song.musical_key && (
                              <span style={{ fontSize: '0.7rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '9999px', background: 'var(--wis-surface-3)', color: 'var(--wis-text-2)', border: '1px solid var(--wis-border-strong)', flexShrink: 0 }}>
                                {song.musical_key}
                              </span>
                            )}
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Selected setlist */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <p style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--wis-text-3)' }}>
                    Setlist seleccionado ({selectedSongIds.length})
                  </p>
                  {selectedSongIds.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', ...card }}>
                      <p style={{ fontSize: '0.82rem', color: 'var(--wis-text-4)' }}>Nenhuma música seleccionada</p>
                    </div>
                  ) : (
                    <div style={card}>
                      {selectedSongIds.map((id, idx) => {
                        const song = (songs as unknown as Song[]).find((s) => s.id === id);
                        if (!song) return null;
                        return (
                          <div key={id} style={{
                            display: 'flex', flexDirection: 'column', gap: '0.3rem',
                            padding: '0.625rem 1rem', minWidth: 0,
                            borderBottom: idx < selectedSongIds.length - 1 ? '1px solid var(--wis-border)' : 'none',
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--wis-text-4)', width: '1.25rem', textAlign: 'right', flexShrink: 0 }}>
                                {idx + 1}
                              </span>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--wis-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.name}</p>
                                {song.artist && <p style={{ fontSize: '0.7rem', color: 'var(--wis-text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.artist}</p>}
                              </div>
                              <select
                                value={songKeys[id] ?? ''}
                                onChange={(e) => setSongKey(id, e.target.value)}
                                title="Tom para este evento"
                                style={{
                                  flexShrink: 0, fontSize: '0.72rem', fontWeight: 600,
                                  padding: '0.2rem 0.4rem', borderRadius: '0.4rem',
                                  background: 'var(--wis-surface-3)', color: 'var(--wis-text)',
                                  border: '1px solid var(--wis-border-strong)', cursor: 'pointer',
                                }}
                              >
                                <option value="" style={{ background: 'var(--wis-surface-2)' }}>Tom</option>
                                {SONG_KEYS.map((k) => (
                                  <option key={k} value={k} style={{ background: 'var(--wis-surface-2)' }}>{k}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => toggleSong(id)}
                                style={{ color: 'var(--wis-text-3)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', borderRadius: '0.375rem', flexShrink: 0 }}
                                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--wis-danger)')}
                                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--wis-text-2)')}
                              >
                                <X style={{ width: '0.75rem', height: '0.75rem' }} />
                              </button>
                            </div>
                            <input
                              value={songNotes[id] ?? ''}
                              onChange={(e) => setSongNote(id, e.target.value)}
                              placeholder="Observação para este evento (ex.: começa no pré-refrão)"
                              style={{
                                width: '100%', minWidth: 0, fontSize: '0.72rem',
                                padding: '0.25rem 0.45rem', borderRadius: '0.375rem',
                                background: 'var(--wis-surface-2)', color: 'var(--wis-text)',
                                border: '1px solid var(--wis-border)', boxSizing: 'border-box',
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* ─── Step 5: Roteiro ──────────────────────────────────────── */}
          {step === 5 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} className="dark-inputs">
              <p style={{ fontSize: '0.8rem', color: 'var(--wis-text-3)' }}>
                Opcional — os momentos do evento (chegada, ensaio, devocional, início do culto…), por ordem de hora.
              </p>
              <div className="ep-date-grid" style={{ alignItems: 'end' }}>
                <div className="space-y-1.5">
                  <Label>Hora</Label>
                  <TimeField value={newTimelineTime} onChange={setNewTimelineTime} />
                </div>
                <div className="space-y-1.5">
                  <Label>Momento</Label>
                  <Input
                    placeholder="Ex: Início do ensaio"
                    value={newTimelineTitle}
                    onChange={(e) => setNewTimelineTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTimelineItem(); } }}
                  />
                </div>
              </div>
              <button type="button" onClick={addTimelineItem} style={{ ...ghostBtn, alignSelf: 'flex-start' }}>
                <Plus style={{ width: '0.875rem', height: '0.875rem' }} />
                Adicionar momento
              </button>

              {timelineItems.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', ...card }}>
                  <p style={{ fontSize: '0.82rem', color: 'var(--wis-text-4)' }}>Nenhum momento adicionado</p>
                </div>
              ) : (
                <div style={card}>
                  {timelineItems.map((item, idx) => (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.625rem 1rem',
                      borderBottom: idx < timelineItems.length - 1 ? '1px solid var(--wis-border)' : 'none',
                    }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--wis-text)', width: '3rem', flexShrink: 0 }}>
                        {item.time}
                      </span>
                      <span style={{ flex: 1, fontSize: '0.85rem', color: 'var(--wis-text)' }}>{item.title}</span>
                      <button
                        type="button"
                        onClick={() => removeTimelineItem(idx)}
                        style={{ color: 'var(--wis-text-3)', background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', borderRadius: '0.375rem', flexShrink: 0 }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--wis-danger)')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--wis-text-2)')}
                      >
                        <X style={{ width: '0.75rem', height: '0.75rem' }} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Barra de gravação única — cria o evento com todas as tabs (desktop) */}
          <SaveBar
            step={step} totalSteps={STEPS.length}
            onCancel={onBack}
            onPrev={() => setStep((s) => (s - 1) as typeof step)}
            onNext={handleNext}
            saving={saving || isPending}
          />

        </div>
      </div>

      {/* Lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black border-0 shadow-2xl [&>button]:hidden">
          {imagePreview && <img src={imagePreview} alt="Imagem de capa" className="w-full h-auto max-h-[85vh] object-contain" />}
        </DialogContent>
      </Dialog>

      {activeOrg?.id && (
        <SongCsvImportDialog
          orgId={activeOrg.id}
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={handleImported}
          title="Importar setlist de CSV"
        />
      )}
    </>
  );
}
