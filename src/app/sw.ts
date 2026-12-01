import { defaultCache } from '@serwist/next/worker';
import { NetworkOnly, Serwist } from 'serwist';
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from 'serwist';

// Declara o tipo de `self.__SW_MANIFEST` para o TypeScript.
// `injectionPoint` é a string substituída pelo manifesto real de precache.
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

// O `defaultCache` do Serwist tem uma regra "apanha tudo" para pedidos
// cross-origin (NetworkFirst, cache até 1h) — isso inclui as chamadas
// REST/Auth ao Supabase. Se a rede demorar/oscilar (ex.: ao reabrir a app
// em 4G), o Service Worker serve dados antigos em cache — como o estado de
// "confirmado" de antes da última alteração. Esta regra intercepta os
// pedidos ao Supabase ANTES da regra genérica (a ordem do array importa) e
// força sempre ida à rede, nunca cache.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const noCacheApiRuntimeCaching: RuntimeCaching[] = supabaseHost
  ? [{
      matcher: ({ url }) => url.hostname === supabaseHost,
      handler: new NetworkOnly(),
    }]
  : [];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
  },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [...noCacheApiRuntimeCaching, ...defaultCache],
  fallbacks: {
    entries: [
      {
        url: '/offline',
        matcher({ request }) {
          return request.destination === 'document';
        },
      },
    ],
  },
});

serwist.addEventListeners();

// ── Web Push ────────────────────────────────────────────────────────────
// O servidor (src/lib/web-push.ts) envia { title, body, url, tag }.
self.addEventListener('push', (event) => {
  let data: { title?: string; body?: string; url?: string; tag?: string } = {};
  try { data = event.data?.json() ?? {}; } catch { data = { body: event.data?.text() }; }
  event.waitUntil((async () => {
    await self.registration.showNotification(data.title || 'WIS — Services', {
      body: data.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/maskable-192.png',
      tag: data.tag,
      data: { url: data.url || '/' },
    });
    // Avisa as janelas abertas para atualizarem o sino na hora.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    windows.forEach((c) => c.postMessage({ type: 'push-received' }));
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data as { url?: string })?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = windows.find((c) => new URL(c.url).origin === self.location.origin) as WindowClient | undefined;
    if (open) {
      await open.focus();
      await open.navigate(url).catch(() => undefined);
      return;
    }
    await self.clients.openWindow(url);
  })());
});
