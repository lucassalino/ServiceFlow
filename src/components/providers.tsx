'use client';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { AuthInitializer } from '@/components/auth/AuthInitializer';
import { ErrorDialog } from '@/components/ErrorDialog';
import { AppToaster } from '@/components/AppToaster';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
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
