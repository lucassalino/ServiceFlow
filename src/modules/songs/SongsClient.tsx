'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Plus, Trash2, Pencil, Search, Music, Youtube, Guitar, FileText, Trophy, ListMusic, FileUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useSongs, useSongsRanking, useDeleteSong } from '@/hooks/useSongs';
import { useMinistries } from '@/hooks/useMinistries';
import { useOrgStore } from '@/stores/orgStore';
import { formatDate, youtubeThumbnail } from '@/lib/utils';
import type { Song } from '@/types/models';
import type { SongRankingEntry } from '@/actions/songs';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { reportError } from '@/stores/errorDialogStore';

const PanelLoading = () => (
  <div className="flex items-center justify-center p-16">
    <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--wis-text-3)' }} />
  </div>
);
const SongFormPanel = dynamic(() => import('./SongFormPanel').then((m) => m.SongFormPanel), { loading: PanelLoading, ssr: false });
const SongDetailPanel = dynamic(() => import('./SongDetailPanel').then((m) => m.SongDetailPanel), { loading: PanelLoading, ssr: false });
const SongCsvImportDialog = dynamic(() => import('./SongCsvImportDialog').then((m) => m.SongCsvImportDialog), { ssr: false });

function Chip({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span title={title} style={{
      fontSize: '0.7rem', fontWeight: 600, padding: '0.15rem 0.55rem',
      borderRadius: '9999px', letterSpacing: '0.04em',
      background: 'var(--wis-surface-3)',
      color: 'var(--wis-text-2)',
      border: '1px solid var(--wis-border-strong)',
      whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  );
}

export function SongsClient() {
  const { data: songs = [], isLoading } = useSongs();
  const { data: ranking = [], isLoading: rankingLoading } = useSongsRanking();
  const { data: ministries = [] } = useMinistries();
  const deleteSong = useDeleteSong();
  const { activeOrg, activeMembership } = useOrgStore();
  const role = activeMembership?.role;
  const isAdmin = role === 'admin';
  const canManage = role === 'admin' || role === 'leader'; // criar/editar

  const [formSong, setFormSong] = useState<Song | null | 'new'>(null);
  const [deleteTarget, setDeleteTarget] = useState<Song | null>(null);
  const [detailSong, setDetailSong] = useState<Song | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'list' | 'ranking'>('list');
  const [importOpen, setImportOpen] = useState(false);

  const ministryMap = useMemo(() => {
    const map = new Map<string, { name: string; icon: string }>();
    ministries.forEach((m) => map.set(m.id, { name: m.name, icon: m.icon }));
    return map;
  }, [ministries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return songs.filter((s) => {
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || (s.artist?.toLowerCase().includes(q) ?? false);
    });
  }, [songs, search]);

  function handleNew() { setFormSong('new'); }
  function handleEdit(song: Song) { setFormSong(song); }

  function handleDeleteRequest(song: Song) {
    setDetailSong(null);
    setDeleteTarget(song);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteSong.mutateAsync(deleteTarget.id);
      toast.success('Música removida');
      setDeleteTarget(null);
    } catch (e: unknown) {
      reportError(e, 'Erro');
    }
  }

  /* ── Form panel ───────────────────────────────────────────── */
  if (formSong !== null) {
    return (
      <SongFormPanel
        song={formSong === 'new' ? null : formSong}
        onBack={() => setFormSong(null)}
        onSaved={(saved) => {
          if (formSong !== 'new' && detailSong && saved) setDetailSong(saved);
        }}
      />
    );
  }

  /* ── Detail panel ─────────────────────────────────────────── */
  if (detailSong) {
    const ministry = detailSong.ministry_id ? ministryMap.get(detailSong.ministry_id) : undefined;
    return (
      <>
        <SongDetailPanel
          song={detailSong}
          ministryName={ministry?.name}
          ministryIcon={ministry?.icon}
          onBack={() => setDetailSong(null)}
          isAdmin={isAdmin}
          canManage={canManage}
          onEdit={() => handleEdit(detailSong)}
          onDelete={() => handleDeleteRequest(detailSong)}
        />
        <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover música?</AlertDialogTitle>
              <AlertDialogDescription>
                Tens a certeza que queres remover <strong>{deleteTarget?.name}</strong>?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={confirmDelete}
                disabled={deleteSong.isPending}
              >
                {deleteSong.isPending ? 'A remover…' : 'Remover'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  /* ── List ──────────────────────────────────────────────────── */
  return (
    <div className="dash-purple-bg">
      <div className="p-5 md:p-8 space-y-6">

        {/* ── Header ──────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 pt-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--wis-text-3)' }}>
              Organização
            </p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[color:var(--wis-text)] mt-1">
              Repertório
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--wis-text-3)' }}>
              {songs.length > 0
                ? `${songs.length} música${songs.length !== 1 ? 's' : ''} no repertório`
                : 'Músicas da organização'}
            </p>
          </div>
          {canManage && (
            <div className="flex gap-2 items-center w-full sm:w-auto flex-shrink-0">
              <button
                onClick={() => { if (!activeOrg?.id) { toast.error('Organização não encontrada'); return; } setImportOpen(true); }}
                title="Importar músicas de um ficheiro CSV"
                className="flex-1 sm:flex-none whitespace-nowrap"
                style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                  padding: '0.55rem 0.95rem', borderRadius: '0.6rem', fontSize: '0.85rem', fontWeight: 600,
                  background: 'var(--wis-blue-soft)', border: '1px solid var(--wis-blue-border)',
                  color: 'var(--wis-blue)', cursor: 'pointer',
                }}
              >
                <FileUp className="h-4 w-4 flex-shrink-0" />
                Importar CSV
              </button>
              <button onClick={handleNew} className="dark-primary-btn flex-1 sm:flex-none justify-center whitespace-nowrap">
                <Plus className="h-4 w-4 flex-shrink-0" />
                Nova Música
              </button>
            </div>
          )}
        </div>

        {/* ── View toggle ─────────────────────────────────── */}
        <div className="wis-segmented" role="tablist" aria-label="Vista do repertório">
          <span
            className="wis-segmented-thumb"
            style={{ width: 'calc(50% - 3px)', transform: view === 'ranking' ? 'translateX(100%)' : 'translateX(0)' }}
            aria-hidden
          />
          {([
            { key: 'list', label: 'Lista', icon: ListMusic },
            { key: 'ranking', label: 'Ranking', icon: Trophy },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              role="tab"
              aria-selected={view === key}
              onClick={() => setView(key)}
            >
              <Icon style={{ width: '0.85rem', height: '0.85rem' }} />
              {label}
            </button>
          ))}
        </div>

        {view === 'list' ? (
          <>
            {/* ── Filters ───────────────────────────────────── */}
            <div className="dark-inputs">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--wis-text-3)' }} />
                <Input
                  placeholder="Pesquisar por nome ou artista…"
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* ── List ──────────────────────────────────────── */}
            {isLoading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-[4.5rem] animate-pulse rounded-xl"
                    style={{ background: 'var(--wis-surface-2)' }} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="events-dark-empty">
                <Music className="h-10 w-10 mb-3" style={{ color: 'var(--wis-text-4)' }} />
                <p className="text-sm" style={{ color: 'var(--wis-text-3)' }}>
                  {search ? 'Nenhuma música encontrada.' : 'Nenhuma música adicionada.'}
                </p>
                {canManage && !search && (
                  <button onClick={handleNew} className="dark-primary-btn mt-4">
                    <Plus className="h-4 w-4" /> Adicionar primeira música
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map((song) => {
                  const ministry = song.ministry_id ? ministryMap.get(song.ministry_id) : undefined;
                  return (
                    <SongRow
                      key={song.id}
                      song={song}
                      ministryName={ministry?.name}
                      onClick={() => setDetailSong(song)}
                      onEdit={() => handleEdit(song)}
                      onDelete={() => setDeleteTarget(song)}
                      canManage={canManage}
                    />
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* ── Ranking ───────────────────────────────────── */
          rankingLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-[4.5rem] animate-pulse rounded-xl"
                  style={{ background: 'var(--wis-surface-2)' }} />
              ))}
            </div>
          ) : ranking.length === 0 ? (
            <div className="events-dark-empty">
              <Trophy className="h-10 w-10 mb-3" style={{ color: 'var(--wis-text-4)' }} />
              <p className="text-sm" style={{ color: 'var(--wis-text-3)' }}>
                Ainda nenhuma música foi tocada em eventos.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {ranking.map((entry, idx) => {
                const ministry = entry.ministryId ? ministryMap.get(entry.ministryId) : undefined;
                const fullSong = songs.find((s) => s.id === entry.songId);
                return (
                  <RankingRow
                    key={entry.songId}
                    rank={idx + 1}
                    entry={entry}
                    ministryName={ministry?.name}
                    onClick={() => fullSong && setDetailSong(fullSong)}
                  />
                );
              })}
            </div>
          )
        )}

      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover música?</AlertDialogTitle>
            <AlertDialogDescription>
              Tens a certeza que queres remover <strong>{deleteTarget?.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
              disabled={deleteSong.isPending}
            >
              {deleteSong.isPending ? 'A remover…' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {activeOrg?.id && (
        <SongCsvImportDialog
          orgId={activeOrg.id}
          open={importOpen}
          onOpenChange={setImportOpen}
        />
      )}
    </div>
  );
}

// ── Ranking row ──────────────────────────────────────────────────────────────

function RankingRow({
  rank, entry, ministryName, onClick,
}: {
  rank: number;
  entry: SongRankingEntry;
  ministryName?: string;
  onClick: () => void;
}) {
  return (
    <div className={`wis-rank${rank <= 3 ? ' is-podium' : ''}`} data-rank={rank} onClick={onClick}>
      <span className={rank <= 3 ? 'wis-rank-n' : 'wis-rank-n'}>{rank}</span>

      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{
          display: 'block', fontSize: '0.95rem', fontWeight: 600, color: 'var(--wis-text)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {entry.name}
        </span>
        <span style={{
          display: 'block', fontSize: '0.8rem', color: 'var(--wis-text-3)', marginTop: '0.1rem',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {entry.artist ?? '—'}
          {entry.lastPlayedDate && ` · última vez ${formatDate(entry.lastPlayedDate)}`}
        </span>
      </span>

      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        {ministryName && <span className="hidden md:inline-flex wis-pill">{ministryName}</span>}
        <span className="wis-pill wis-pill-accent">Tocada {entry.timesPlayed}×</span>
      </span>
    </div>
  );
}

// ── Song row ─────────────────────────────────────────────────────────────────

function SongRow({
  song, ministryName, onClick, onEdit, onDelete, canManage,
}: {
  song: Song;
  ministryName?: string;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canManage: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const linkIcons = [
    song.youtube_url && <Youtube key="yt" style={{ width: '0.8rem', height: '0.8rem', color: 'var(--wis-danger)' }} />,
    song.spotify_url && <Music key="sp" style={{ width: '0.8rem', height: '0.8rem', color: '#1db954' }} />,
    song.chords     && <Guitar key="ch" style={{ width: '0.8rem', height: '0.8rem', color: 'var(--wis-warning)' }} />,
    song.lyrics     && <FileText key="ly" style={{ width: '0.8rem', height: '0.8rem', color: 'var(--wis-blue)' }} />,
  ].filter(Boolean);

  const coverUrl = youtubeThumbnail(song.youtube_url);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '1rem',
        padding: '0.875rem 1rem',
        background: hovered ? 'var(--wis-surface-2)' : 'var(--wis-surface)',
        border: `1px solid ${hovered ? 'var(--wis-border-strong)' : 'var(--wis-border)'}`,
        borderRadius: '0.875rem',
        cursor: 'pointer',
        transition: 'background 0.15s, border-color 0.15s, transform 0.12s',
        transform: hovered ? 'translateY(-1px)' : 'none',
        boxShadow: 'var(--wis-shadow-md)',
      }}
    >
      {/* Icon / capa */}
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt={song.name}
          style={{
            width: '2.5rem', height: '2.5rem', borderRadius: '0.625rem', flexShrink: 0,
            objectFit: 'cover', background: 'var(--wis-surface-3)',
          }}
        />
      ) : (
        <div style={{
          width: '2.5rem', height: '2.5rem', borderRadius: '0.625rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          background: 'var(--wis-surface-3)',
        }}>
          <Music style={{ width: '1.1rem', height: '1.1rem', color: 'var(--wis-text-3)' }} />
        </div>
      )}

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          fontSize: '0.875rem', fontWeight: 600, color: 'var(--wis-text)',
          overflow: 'hidden', display: '-webkit-box',
          WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.3,
        }}>
          {song.name}
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--wis-text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '0.1rem' }}>
          {song.artist ?? '—'}{song.duration && ` · ${song.duration}`}
        </p>
      </div>

      {/* Chips + link icons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0, maxWidth: '45%', flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
        {song.musical_key && <Chip>{song.musical_key}</Chip>}
        {song.bpm && <span className="hidden sm:inline-flex"><Chip>{song.bpm} BPM</Chip></span>}
        {song.bible_reference && (
          <span className="hidden lg:inline-flex" style={{ maxWidth: '9rem' }}>
            <Chip title={song.bible_reference}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', maxWidth: '8.5rem' }}>
                {song.bible_reference}
              </span>
            </Chip>
          </span>
        )}
        {ministryName && (
          <span className="hidden md:inline-flex">
            <Chip>{ministryName}</Chip>
          </span>
        )}
        {linkIcons.length > 0 && (
          <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', opacity: 0.7 }}>
            {linkIcons}
          </div>
        )}
      </div>

      {/* Actions — gestor (admin/líder), só no desktop (hover) — no mobile já
          há editar/remover dentro do detalhe da música, ao tocar na linha. */}
      {canManage && (
        <div
          className="hidden sm:flex"
          style={{ gap: '0.25rem', flexShrink: 0, opacity: hovered ? 1 : 0, transition: 'opacity 0.15s' }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="dark-icon-btn" onClick={onEdit} title="Editar">
            <Pencil style={{ width: '0.75rem', height: '0.75rem' }} />
          </button>
          {canManage && (
            <button className="dark-icon-btn danger" onClick={onDelete} title="Remover">
              <Trash2 style={{ width: '0.75rem', height: '0.75rem' }} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
