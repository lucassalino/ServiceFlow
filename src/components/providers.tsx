'use client';
import { useState } from 'react';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { reportError } from '@/stores/errorDialogStore';
import { ThemeProvider } from 'next-themes';
import { AuthInitializer } from '@/components/auth/AuthInitializer';
import { ErrorDialog } from '@/components/ErrorDialog';
import { AppToaster } from '@/components/AppToaster';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    // Uma lista que falha a carregar sem dados para mostrar ficava vazia ou a
    // rodar para sempre. Agora o popup explica a causa (sem rede, sessão…).
    // Falhas de atualização em segundo plano, com dados já no ecrã, ficam silenciosas.
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.state.data === undefined) reportError(error, 'Não foi possível carregar os dados. Tenta de novo.');
      },
    }),
    defaultOptions: {
      queries: { staleTime: 30 * 1000, retry: 1, refetchOnWindowFocus: true },
    },
  }));
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <AuthInitializer>
          {children}
          <AppToaster />
          <ErrorDialog />
        </AuthInitializer>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
