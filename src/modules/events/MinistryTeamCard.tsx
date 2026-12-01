'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarOff, Check, ChevronDown, Plus, Search, Trash2, Users } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { resolveFunction } from '@/lib/constants';
import { getInitials } from '@/lib/utils';

export interface RosterMember { userId: string; name: string; avatarUrl: string | null; functions: string[] }
export interface SelectedMember { userId: string; functions: string[] }

interface Props {
  ministry: { id: string; name: string; color?: string | null };
  roster: RosterMember[];
  selected: SelectedMember[];
  onToggleMember: (userId: string) => void;
  onToggleFunction: (userId: string, fn: string) => void;
  /** Avisos por pessoa: outros ministérios neste evento e indisponibilidade. */
  warningsFor: (userId: string) => { otherMinistries: string[]; unavailable: string | null };
}

/**
 * Equipa de um ministério no evento: lista quem está escalado (foto, nome e
 * função) e um "+" que abre a lista de membros do ministério para escolher.
 */
export function MinistryTeamCard({ ministry, roster, selected, onToggleMember, onToggleFunction, warningsFor }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const color = ministry.color ?? 'var(--wis-blue)';
  const byId = useMemo(() => new Map(roster.map((r) => [r.userId, r])), [roster]);
  const chosen = selected.map((s) => ({ ...s, person: byId.get(s.userId) })).filter((s) => s.person);

  return (
    <div className="mtc-card">
      <div className="mtc-head">
        <span className="mtc-dot" style={{ background: color }} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="mtc-title">{ministry.name}</p>
          <p className="mtc-sub">
            {chosen.length === 0 ? 'Ninguém escalado ainda' : `${chosen.length} ${chosen.length === 1 ? 'pessoa escalada' : 'pessoas escaladas'}`}
          </p>
        </div>
        <button type="button" className="mtc-add" onClick={() => setPickerOpen(true)}
          aria-label={`Escolher integrantes de ${ministry.name}`} title="Escolher integrantes">
          <Plus style={{ width: '1.1rem', height: '1.1rem' }} />
        </button>
      </div>

      {chosen.length === 0 ? (
        <button type="button" className="mtc-empty" onClick={() => setPickerOpen(true)}>
          <Users style={{ width: '1rem', height: '1rem' }} />
          Toca em + para escolher quem serve
        </button>
      ) : (
        <ul className="mtc-list">
          {chosen.map(({ userId, functions, person }) => {
            const p = person!;
            const options = p.functions.map(resolveFunction);
            const { otherMinistries, unavailable } = warningsFor(userId);
            const label = functions.length === 0
              ? 'Escolher função'
              : functions.length === 1
                ? resolveFunction(functions[0]).label
                : `${functions.length} funções`;
            return (
              <li key={userId} className="mtc-row">
                <Avatar className="h-10 w-10 flex-shrink-0">
                  {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
                  <AvatarFallback style={{ fontSize: '0.75rem', background: 'var(--wis-surface-4)', color: 'var(--wis-text)' }}>
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p className="mtc-name">{p.name}</p>
                  {(otherMinistries.length > 0 || unavailable) && (
                    <p className="mtc-warn">
                      {otherMinistries.length > 0 && (
                        <span style={{ color: 'var(--wis-warning)' }}>
                          <AlertTriangle /> Também em {otherMinistries.join(', ')}
                        </span>
                      )}
                      {unavailable && (
                        <span style={{ color: 'var(--wis-danger)' }}>
                          <CalendarOff /> {unavailable}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <Popover>
                  <PopoverTrigger asChild disabled={options.length === 0}>
                    <button type="button" className="mtc-select" data-empty={functions.length === 0 || undefined}>
                      <span>{options.length === 0 ? 'Sem funções' : label}</span>
                      {options.length > 0 && <ChevronDown style={{ width: '0.9rem', height: '0.9rem', flexShrink: 0 }} />}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-56 p-1.5" collisionPadding={12}>
                    {options.map((f) => {
                      const on = functions.includes(f.key);
                      return (
                        <button key={f.key} type="button" className="mtc-option" data-on={on || undefined}
                          onClick={() => onToggleFunction(userId, f.key)}>
                          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {f.emoji} {f.label}
                          </span>
                          {on && <Check style={{ width: '0.9rem', height: '0.9rem', color: 'var(--wis-blue)' }} />}
                        </button>
                      );
                    })}
                  </PopoverContent>
                </Popover>

                <button type="button" className="mtc-remove" onClick={() => onToggleMember(userId)}
                  aria-label={`Tirar ${p.name} da escala`} title="Tirar da escala">
                  <Trash2 style={{ width: '1rem', height: '1rem' }} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <MemberPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        ministryName={ministry.name}
        roster={roster}
        selectedIds={new Set(selected.map((s) => s.userId))}
        onToggle={onToggleMember}
        warningsFor={warningsFor}
      />
    </div>
  );
}

function MemberPicker({ open, onOpenChange, ministryName, roster, selectedIds, onToggle, warningsFor }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ministryName: string;
  roster: RosterMember[];
  selectedIds: Set<string>;
  onToggle: (userId: string) => void;
  warningsFor: Props['warningsFor'];
}) {
  const [q, setQ] = useState('');
  const list = roster.filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setQ(''); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Integrantes · {ministryName}</DialogTitle>
        </DialogHeader>

        {roster.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Este ministério ainda não tem membros. Adiciona pessoas em Ministérios.
          </p>
        ) : (
          <>
            {roster.length > 6 && (
              <div className="mtc-search">
                <Search style={{ width: '0.95rem', height: '0.95rem' }} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar pessoa" />
              </div>
            )}
            <div className="mtc-picker">
              {list.map((r) => {
                const on = selectedIds.has(r.userId);
                const { unavailable } = warningsFor(r.userId);
                return (
                  <label key={r.userId} className="mtc-pick" data-on={on || undefined}>
                    <Checkbox checked={on} onCheckedChange={() => onToggle(r.userId)} />
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      {r.avatarUrl && <AvatarImage src={r.avatarUrl} alt="" />}
                      <AvatarFallback style={{ fontSize: '0.65rem', background: 'var(--wis-surface-4)', color: 'var(--wis-text)' }}>
                        {getInitials(r.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span className="mtc-name" style={{ display: 'block' }}>{r.name}</span>
                      {unavailable && <span style={{ fontSize: '0.72rem', color: 'var(--wis-danger)' }}>{unavailable}</span>}
                    </span>
                  </label>
                );
              })}
              {list.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Ninguém com esse nome.</p>}
            </div>
          </>
        )}

        <DialogFooter>
          <button type="button" className="dark-primary-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={() => onOpenChange(false)}>
            Pronto{selectedIds.size > 0 ? ` · ${selectedIds.size} selecionado${selectedIds.size !== 1 ? 's' : ''}` : ''}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
