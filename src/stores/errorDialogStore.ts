import { create } from 'zustand';
import { diagnoseError, type DiagnosedError } from '@/lib/error-diagnosis';

interface ErrorDialogState {
  current: DiagnosedError | null;
  show: (d: DiagnosedError) => void;
  close: () => void;
}

export const useErrorDialog = create<ErrorDialogState>((set) => ({
  current: null,
  show: (current) => set({ current }),
  close: () => set({ current: null }),
}));

/**
 * Mostra o popup de erro com a causa provável. Use nos `catch` em vez de
 * `toast.error(e.message)`. `fallback` descreve o que falhou neste sítio.
 */
export function reportError(err: unknown, fallback?: string) {
  if (process.env.NODE_ENV !== 'production') console.error(err);
  useErrorDialog.getState().show(diagnoseError(err, fallback));
}
