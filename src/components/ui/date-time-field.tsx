'use client';

import * as React from 'react';
import { CalendarDays, Clock, X } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/**
 * Campos de data e hora com o visual da app, no lugar dos seletores nativos
 * (que no Chrome/Android aparecem cinzentos e fora do design). Valores em
 * texto, como os inputs nativos: "YYYY-MM-DD" e "HH:MM" — trocam-se 1:1.
 */

function parseDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : undefined;
}

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const triggerClass =
  'wis-field flex w-full min-w-0 items-center gap-2 rounded-md border px-3 text-left text-base sm:text-sm transition-colors';

interface DateFieldProps {
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  id?: string;
  /** Datas antigas (ex.: aniversário): mostra seletor de mês e ano. */
  pastYears?: number;
  /** Primeiro dia permitido (YYYY-MM-DD); os dias anteriores ficam desativados. */
  minDate?: string;
}

export function DateField({ value, onChange, placeholder = 'Escolhe a data', invalid, disabled, clearable, className, id, pastYears, minDate }: DateFieldProps) {
  const [open, setOpen] = React.useState(false);
  const selected = parseDate(value);
  const label = selected?.toLocaleDateString('pt-PT', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        <button type="button" id={id} aria-invalid={invalid || undefined} className={cn(triggerClass, className)}>
          <CalendarDays className="h-4 w-4 shrink-0 opacity-60" />
          <span className={cn('flex-1 truncate capitalize', !selected && 'normal-case text-[color:var(--wis-text-4)]')}>
            {label ?? placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" collisionPadding={12}>
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          {...(minDate ? { disabled: { before: parseDate(minDate)! }, startMonth: parseDate(minDate) } : {})}
          {...(pastYears ? {
            captionLayout: 'dropdown' as const,
            startMonth: new Date(new Date().getFullYear() - pastYears, 0),
            endMonth: new Date(),
          } : {})}
          onSelect={(d) => { if (d) { onChange(toDateStr(d)); setOpen(false); } }}
        />
        <div className="flex items-center justify-between border-t border-[color:var(--wis-border)] px-3 py-2">
          {clearable ? (
            <button type="button" className="text-xs font-medium text-[color:var(--wis-text-3)] hover:text-[color:var(--wis-text)]"
              onClick={() => { onChange(''); setOpen(false); }}>
              Limpar
            </button>
          ) : <span />}
          <button type="button" className="text-xs font-semibold text-[color:var(--wis-blue)]"
            onClick={() => { onChange(toDateStr(new Date())); setOpen(false); }}>
            Hoje
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

interface TimeFieldProps {
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  id?: string;
}

export function TimeField({ value, onChange, placeholder = '--:--', invalid, disabled, clearable, className, id }: TimeFieldProps) {
  const [open, setOpen] = React.useState(false);
  const current = value ? value.slice(0, 5) : '';
  const [h, m] = current ? current.split(':') : ['', ''];
  const hourRef = React.useRef<HTMLDivElement>(null);
  const minRef = React.useRef<HTMLDivElement>(null);

  // Ao abrir, centra a hora/minuto escolhidos nas colunas.
  React.useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => {
      hourRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'center' });
      minRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'center' });
    });
  }, [open]);

  const pick = (hour: string, minute: string) => onChange(`${hour}:${minute}`);

  const cell = (active: boolean) => cn(
    'w-full rounded-lg py-2 text-sm tabular-nums transition-colors',
    active ? 'bg-[color:var(--wis-blue)] font-semibold text-white' : 'text-[color:var(--wis-text)] hover:bg-[color:var(--wis-surface-3)]',
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        <button type="button" id={id} aria-invalid={invalid || undefined} className={cn(triggerClass, className)}>
          <Clock className="h-4 w-4 shrink-0 opacity-60" />
          <span className={cn('flex-1 tabular-nums', !current && 'text-[color:var(--wis-text-4)]')}>
            {current || placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-0" align="start" collisionPadding={12}>
        <div className="grid grid-cols-2 gap-1 border-b border-[color:var(--wis-border)] px-2 pb-1 pt-2 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--wis-text-3)]">
          <span>Hora</span><span>Min.</span>
        </div>
        <div className="grid grid-cols-2 gap-1 p-2">
          <div ref={hourRef} className="scrollbar-none flex max-h-56 flex-col gap-0.5 overflow-y-auto">
            {HOURS.map((hour) => (
              <button key={hour} type="button" data-active={hour === h} className={cell(hour === h)}
                onClick={() => pick(hour, m || '00')}>
                {hour}
              </button>
            ))}
          </div>
          <div ref={minRef} className="scrollbar-none flex max-h-56 flex-col gap-0.5 overflow-y-auto">
            {MINUTES.map((minute) => (
              <button key={minute} type="button" data-active={minute === m} className={cell(minute === m)}
                onClick={() => { pick(h || '19', minute); setOpen(false); }}>
                {minute}
              </button>
            ))}
            {m && !MINUTES.includes(m) && (
              <button type="button" data-active className={cell(true)}>{m}</button>
            )}
          </div>
        </div>
        {clearable && current && (
          <div className="flex justify-start border-t border-[color:var(--wis-border)] px-3 py-2">
            <button type="button" className="flex items-center gap-1 text-xs font-medium text-[color:var(--wis-text-3)] hover:text-[color:var(--wis-text)]"
              onClick={() => { onChange(''); setOpen(false); }}>
              <X className="h-3 w-3" /> Limpar
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
