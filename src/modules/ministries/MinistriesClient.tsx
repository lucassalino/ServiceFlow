'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { LayoutGrid, Plus, Lock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useOrgStore } from '@/stores/orgStore';
import {
  useMinistries, useDeleteMinistry,
  useToggleMinistryActive,
} from '@/hooks/useMinistries';
import { useDowngradeLock } from '@/hooks/useDowngradeLock';
import { DOWNGRADE_LOCK_MESSAGE } from '@/lib/downgrade-lock';
import type { Ministry } from '@/types/models';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { reportError } from '@/stores/errorDialogStore';

const PanelLoading = () => (
  <div className="flex items-center justify-center p-16">
    <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--wis-text-3)' }} />
  </div>
);
const MinistryMembersPanel = dynamic(() => import('./MinistryMembersPanel').then((m) => m.MinistryMembersPanel), { loading: PanelLoading, ssr: false });
const MinistryDetailPanel = dynamic(() => import('./MinistryDetailPanel').then((m) => m.MinistryDetailPanel), { loading: PanelLoading, ssr: false });
const MinistryFormPanel = dynamic(() => import('./MinistryFormPanel').then((m) => m.MinistryFormPanel), { loading: PanelLoading, ssr: false });

type Tab = 'active' | 'inactive' | 'all';

const TABS: { value: Tab; label: string }[] = [
  { value: 'active',   label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
  { value: 'all',      label: 'Todos' },
];

export function MinistriesClient() {
  const { activeMembership } = useOrgStore();
  const role = activeMembership?.role;
  const isAdmin = role === 'admin';
  const canManage = role === 'admin' || role === 'leader'; // criar/editar
  const { data: ministries = [], isLoading } = useMinistries();
  const { data: lock } = useDowngradeLock();
  const deleteMinistry = useDeleteMinistry();
  const toggleActive = useToggleMinistryActive();

  function isLocked(m: Ministry): boolean {
    return !!lock?.locked && !lock.ministryIds.includes(m.id);
  }

  const [tab, setTab] = useState<Tab>('active');
  const [detailMinistry, setDetailMinistry] = useState<Ministry | null>(null);
  const [membersMinistry, setMembersMinistry] = useState<Ministry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Ministry | null>(null);
  const [formMode, setFormMode] = useState<'create' | Ministry | null>(null);

  // Os painéis guardam o ministério que foi aberto; mostramos sempre a versão
  // mais recente da lista, para que funções criadas ou apagadas apareçam logo,
  // sem ter de sair e voltar a entrar.
  const latest = (m: Ministry) => ministries.find((x) => x.id === m.id) ?? m;

  async function handleToggle(m: Ministry) {
    try {
      await toggleActive.mutateAsync({ id: m.id, isActive: !m.is_active });
      toast.success(m.is_active ? `"${m.name}" desactivado` : `"${m.name}" activado`);
      if (detailMinistry?.id === m.id) setDetailMinistry({ ...m, is_active: !m.is_active });
    } catch (e: unknown) {
      reportError(e, 'Erro ao actualizar');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMinistry.mutateAsync(deleteTarget.id);
      toast.success('Ministério removido');
      setDeleteTarget(null);
      if (detailMinistry?.id === deleteTarget.id) setDetailMinistry(null);
    } catch (e: unknown) {
      reportError(e, 'Erro ao remover');
    }
  }

  const filtered = ministries.filter((m) => {
    if (tab === 'active') return m.is_active;
    if (tab === 'inactive') return !m.is_active;
    return true;
  });

  const activeCount   = ministries.filter((m) =>  m.is_active).length;
  const inactiveCount = ministries.filter((m) => !m.is_active).length;

  /* ── Create / Edit form panel ─────────────────────────────────────────── */
  if (formMode) {
    return (
      <MinistryFormPanel
        ministry={formMode === 'create' ? null : formMode}
        onBack={() => setFormMode(null)}
      />
    );
  }

  /* ── Members panel ────────────────────────────────────────────────────── */
  if (membersMinistry) {
    return (
      <MinistryMembersPanel
        ministry={latest(membersMinistry)}
        onBack={() => setMembersMinistry(null)}
      />
    );
  }

  /* ── Detail panel ─────────────────────────────────────────────────────── */
  if (detailMinistry) {
    return (
      <>
        <MinistryDetailPanel
          ministry={latest(detailMinistry)}
          isAdmin={isAdmin}
          canManage={canManage}
          onBack={() => setDetailMinistry(null)}
          onEdit={() => setMembersMinistry(detailMinistry)}
          onEditProperties={() => setFormMode(latest(detailMinistry))}
          onToggle={() => handleToggle(detailMinistry)}
          onDelete={() => setDeleteTarget(detailMinistry)}
          togglePending={toggleActive.isPending && toggleActive.variables?.id === detailMinistry.id}
        />
        <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover ministério?</AlertDialogTitle>
              <AlertDialogDescription>
                Tens a certeza que queres remover <strong>{deleteTarget?.name}</strong>? Esta acção não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={confirmDelete}
                disabled={deleteMinistry.isPending}
              >
                {deleteMinistry.isPending ? 'A remover…' : 'Remover'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return (
    <div className="dash-purple-bg">
      <div className="p-5 md:p-8 space-y-6">

        {/* ── Header ──────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 pt-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--wis-text-3)' }}>
              Organização
            </p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[color:var(--wis-text)] mt-1">
              Ministérios
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--wis-text-3)' }}>
              {ministries.length > 0
                ? `${activeCount} activo${activeCount !== 1 ? 's' : ''} · ${inactiveCount} inactivo${inactiveCount !== 1 ? 's' : ''}`
                : 'Grupos e equipas da organização'}
            </p>
          </div>
          {canManage && (
            <button onClick={() => setFormMode('create')} className="dark-primary-btn">
              <Plus className="h-4 w-4" />
              Novo Ministério
            </button>
          )}
        </div>

        {/* ── Tab filter ──────────────────────────────── */}
        <div style={{
          display: 'inline-flex', gap: '0.25rem', padding: '0.25rem',
          borderRadius: '0.625rem',
          background: 'var(--wis-surface-2)',
          border: '1px solid var(--wis-border)',
        }}>
          {TABS.map(({ value, label }) => {
            const isActive = tab === value;
            const count = value === 'active' ? activeCount : value === 'inactive' ? inactiveCount : ministries.length;
            return (
              <button
                key={value}
                onClick={() => setTab(value)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
                  padding: '0.375rem 0.875rem',
                  borderRadius: '0.375rem', border: 'none', cursor: 'pointer',
                  fontSize: '0.8rem', fontWeight: isActive ? 600 : 500,
                  background: isActive ? 'var(--wis-surface-4)' : 'transparent',
                  color: isActive ? 'var(--wis-text)' : 'var(--wis-text-3)',
                  transition: 'background 0.12s, color 0.12s',
                }}
                onMouseEnter={(e) => { if (!isActive) (e.currentTarget.style.color = 'var(--wis-text-2)'); }}
                onMouseLeave={(e) => { if (!isActive) (e.currentTarget.style.color = 'var(--wis-text-2)'); }}
              >
                {label}
                {count > 0 && (
                  <span style={{
                    fontSize: '0.65rem', fontWeight: 700,
                    padding: '0.1rem 0.4rem', borderRadius: '9999px',
                    background: isActive ? 'var(--wis-surface-4)' : 'var(--wis-surface-3)',
                    color: isActive ? 'var(--wis-text)' : 'var(--wis-text-3)',
                  }}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Grid ────────────────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-xl"
                style={{ background: 'var(--wis-surface-2)' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="events-dark-empty">
            <LayoutGrid className="h-10 w-10 mb-3" style={{ color: 'var(--wis-text-4)' }} />
            <p className="text-sm" style={{ color: 'var(--wis-text-3)' }}>
              {tab === 'inactive' ? 'Nenhum ministério inactivo.' :
               tab === 'active'   ? 'Nenhum ministério activo.' :
               'Nenhum ministério carregado.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((ministry) => (
              <MinistryCard
                key={ministry.id}
                ministry={ministry}
                locked={isLocked(ministry)}
                onClick={() => {
                  if (isLocked(ministry)) { toast.error(DOWNGRADE_LOCK_MESSAGE); return; }
                  setDetailMinistry(ministry);
                }}
              />
            ))}
          </div>
        )}

      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover ministério?</AlertDialogTitle>
            <AlertDialogDescription>
              Tens a certeza que queres remover <strong>{deleteTarget?.name}</strong>? Esta acção não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
              disabled={deleteMinistry.isPending}
            >
              {deleteMinistry.isPending ? 'A remover…' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}

// ── Ministry Card ─────────────────────────────────────────────────────────────

function MinistryCard({
  ministry, locked, onClick,
}: {
  ministry: Ministry;
  locked?: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const color = ministry.color ?? 'var(--wis-blue)';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={locked ? DOWNGRADE_LOCK_MESSAGE : undefined}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '1.25rem 1rem',
        borderRadius: '0.875rem',
        background: hovered ? 'var(--wis-surface-2)' : 'var(--wis-surface)',
        border: `1px solid ${hovered ? 'var(--wis-border-strong)' : 'var(--wis-border)'}`,
        boxShadow: 'var(--wis-shadow-md)',
        transition: 'background 0.15s, border-color 0.15s, transform 0.15s',
        transform: hovered ? 'translateY(-2px)' : 'none',
        opacity: ministry.is_active ? (locked ? 0.55 : 1) : 0.5,
        overflow: 'hidden',
        cursor: 'pointer',
      }}
    >
      {locked && (
        <div style={{
          position: 'absolute', top: '0.5rem', right: '0.5rem',
          width: '1.25rem', height: '1.25rem', borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.5)', border: '1px solid var(--wis-border-strong)',
        }}>
          <Lock style={{ width: '0.65rem', height: '0.65rem', color: 'var(--wis-text-2)' }} />
        </div>
      )}
      {/* Top colour accent bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: '3px',
        background: `linear-gradient(90deg, color-mix(in srgb, ${color} 60%, transparent), color-mix(in srgb, ${color} 20%, transparent))`,
        borderRadius: '0.875rem 0.875rem 0 0',
      }} />

      {/* Status dot */}
      {!locked && (
        <div style={{
          position: 'absolute', top: '0.625rem', right: '0.625rem',
          width: '0.5rem', height: '0.5rem',
          borderRadius: '50%',
          background: ministry.is_active ? color : 'var(--wis-text-4)',
          boxShadow: ministry.is_active ? `0 0 6px color-mix(in srgb, ${color} 53%, transparent)` : 'none',
        }} />
      )}

      {/* Inactive badge */}
      {!ministry.is_active && (
        <span style={{
          position: 'absolute', top: '0.5rem', left: '0.5rem',
          fontSize: '0.6rem', fontWeight: 700, padding: '0.1rem 0.4rem',
          borderRadius: '9999px', letterSpacing: '0.04em',
          background: 'var(--wis-danger-bg)', color: 'var(--wis-danger)',
          border: '1px solid var(--wis-danger-border)',
        }}>
          INACTIVO
        </span>
      )}

      {/* Initial avatar */}
      <div style={{
        width: '2.75rem', height: '2.75rem', borderRadius: '0.75rem',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginTop: '0.5rem',
        background: `color-mix(in srgb, ${color} 9%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 19%, transparent)`,
        fontSize: '1.1rem', fontWeight: 800, color,
        flexShrink: 0,
      }}>
        {ministry.name.charAt(0).toUpperCase()}
      </div>

      {/* Name */}
      <span style={{
        fontSize: '0.8rem', fontWeight: 600, color: 'var(--wis-text)',
        textAlign: 'center', lineHeight: 1.3,
      }}>
        {ministry.name}
      </span>

      {/* Function count */}
      {ministry.functions.length > 0 && (
        <span style={{
          fontSize: '0.65rem', color: 'var(--wis-text-3)',
          fontWeight: 500,
        }}>
          {ministry.functions.length} {ministry.functions.length !== 1 ? 'funções' : 'função'}
        </span>
      )}

    </div>
  );
}
