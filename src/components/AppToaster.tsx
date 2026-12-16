'use client';

import { Toaster } from 'sonner';
import { useTheme } from 'next-themes';

/**
 * Toasts com o visual WIS. Em baixo à direita no computador; no telemóvel,
 * em largura total logo acima da navegação inferior (não tapam o cabeçalho).
 * Regras de uso (ver AGENTS.md):
 *  - não mostrar toast quando o ecrã já mostra o resultado;
 *  - remoções → toast com "Desfazer" (lib/undo-toast);
 *  - erros → reportError (popup), validação → mensagem junto ao campo.
 */
export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === 'light' ? 'light' : 'dark'}
      position="bottom-right"
      offset={{ bottom: '1.25rem', right: '1.25rem' }}
      mobileOffset={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))', left: '0.75rem', right: '0.75rem' }}
      visibleToasts={3}
      duration={3500}
      gap={8}
      toastOptions={{ className: 'wis-toast' }}
    />
  );
}
