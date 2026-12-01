'use client';

import { useEffect, useState } from 'react';
import { BellRing, BellOff, Share, PlusSquare, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  getPushState, subscribeToPush, unsubscribeFromPush, isIOS, type PushState,
} from '@/lib/push-client';
import { savePushSubscriptionAction, deletePushSubscriptionAction } from '@/actions/push';
import { reportError } from '@/stores/errorDialogStore';

/**
 * Ativar notificações no telemóvel. No iPhone só funciona com a app
 * instalada no ecrã principal (iOS 16.4+), por isso ensinamos a instalar
 * ANTES de pedir a permissão.
 */
export function PushOptIn() {
  const [state, setState] = useState<PushState>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => { getPushState().then(setState).catch(() => setState('unsupported')); }, []);

  async function enable() {
    setBusy(true);
    try {
      const sub = await subscribeToPush();
      const res = await savePushSubscriptionAction({
        endpoint: sub.endpoint!,
        keys: { p256dh: sub.keys!.p256dh, auth: sub.keys!.auth },
        userAgent: navigator.userAgent,
      });
      if (!res.ok) throw new Error(res.message);
      setState('on');
      toast.success('Notificações ativadas neste dispositivo.');
    } catch (e) {
      setState(await getPushState());
      if (Notification.permission !== 'denied') reportError(e, 'Não foi possível ativar as notificações.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const endpoint = await unsubscribeFromPush();
      if (endpoint) await deletePushSubscriptionAction(endpoint);
      setState('off');
    } catch (e) {
      reportError(e, 'Não foi possível desativar as notificações.');
    } finally {
      setBusy(false);
    }
  }

  if (state === 'loading' || state === 'unsupported') return null;

  return (
    <div className="border-t border-[color:var(--wis-border)] bg-[color:var(--wis-surface-2)] px-4 py-3 text-xs">
      {state === 'on' && (
        <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <BellRing className="h-3.5 w-3.5 text-[color:var(--wis-blue)]" /> Notificações no telemóvel ativas
          </span>
          <button onClick={disable} disabled={busy} className="text-muted-foreground underline-offset-2 hover:underline">
            Desativar
          </button>
        </div>
          {isIOS() && (
            <p className="text-[11px] leading-snug text-[color:var(--wis-text-3)]">
              Não aparecem no iPhone? Em Definições → Notificações → a app, põe
              <b> Pré-visualizações</b> em <b>Sempre</b>.
            </p>
          )}
        </div>
      )}

      {state === 'off' && (
        <div className="space-y-2">
          <p className="text-muted-foreground">Recebe as escalas no telemóvel, mesmo com a app fechada.</p>
          <Button size="sm" className="h-8 w-full rounded-xl bg-[color:var(--wis-blue)] text-white hover:bg-[color:var(--wis-blue-hover)]" onClick={enable} disabled={busy}>
            <BellRing className="mr-1.5 h-3.5 w-3.5" /> Ativar notificações
          </Button>
        </div>
      )}

      {state === 'denied' && (
        <p className="flex items-start gap-1.5 text-muted-foreground">
          <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          As notificações estão bloqueadas. Ativa-as nas definições do browser para este site.
        </p>
      )}

      {state === 'ios-update' && (
        <p className="flex items-start gap-1.5 text-muted-foreground">
          <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Para receber notificações no iPhone, atualiza para o iOS 16.4 ou mais recente.
        </p>
      )}

      {state === 'ios-install' && (
        <div className="space-y-1.5">
          <p className="font-medium">Receber notificações no iPhone</p>
          <p className="text-muted-foreground">Primeiro instala a app no ecrã principal:</p>
          <ol className="space-y-1 text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground">1.</span> Toca em <Share className="h-3.5 w-3.5" /> <b>Partilhar</b> no Safari
            </li>
            <li className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground">2.</span> Escolhe <PlusSquare className="h-3.5 w-3.5" /> <b>Adicionar ao ecrã principal</b>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground">3.</span> Abre a app pelo ícone e ativa aqui
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
