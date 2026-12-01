'use client';
import { useState } from 'react';
import { AlertTriangle, Copy, Check, ChevronDown } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useErrorDialog } from '@/stores/errorDialogStore';

export function ErrorDialog() {
  const { current, close } = useErrorDialog();
  const [showDetails, setShowDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  const onOpenChange = (open: boolean) => {
    if (!open) { close(); setShowDetails(false); setCopied(false); }
  };

  const copy = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(`${current.title}\n${current.technical}\n${location.pathname}`);
      setCopied(true);
    } catch { /* clipboard indisponível */ }
  };

  const action = current?.kind === 'stale' || current?.kind === 'offline'
    ? { label: 'Recarregar página', run: () => location.reload() }
    : current?.kind === 'session'
      ? { label: 'Entrar novamente', run: () => { location.href = `/login?next=${encodeURIComponent(location.pathname)}`; } }
      : null;

  return (
    <Dialog open={!!current} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {current && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <DialogTitle>{current.title}</DialogTitle>
              </div>
              <DialogDescription className="pt-2 text-left">{current.message}</DialogDescription>
            </DialogHeader>

            {current.hint && (
              <p className="rounded-md bg-muted px-3 py-2 text-sm">{current.hint}</p>
            )}

            {current.digest && (
              <p className="text-xs text-muted-foreground">Código: <code>{current.digest}</code></p>
            )}

            <div>
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ChevronDown className={`h-3 w-3 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
                Detalhes técnicos
              </button>
              {showDetails && (
                <div className="mt-2 flex items-start gap-2 rounded-md border bg-muted/50 p-2">
                  <code className="flex-1 break-all text-xs">{current.technical}</code>
                  <button type="button" onClick={copy} aria-label="Copiar detalhes" className="text-muted-foreground hover:text-foreground">
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
              {action && <Button onClick={action.run}>{action.label}</Button>}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
