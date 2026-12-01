import type { ReactNode } from 'react';
import Link from 'next/link';

/**
 * Layout dos ecrãs de entrada: à esquerda o produto (cor da marca + uma
 * captura real da app), à direita o formulário sobre fundo liso.
 * No telemóvel fica só o formulário, com o símbolo WIS em cima.
 */
export function AuthSplit({ children }: { children: ReactNode }) {
  return (
    <div className="auth-split">
      <aside className="auth-side" aria-hidden>
        <Link href="/planos" className="auth-side-brand" tabIndex={-1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wis-symbol-white.svg" alt="" />
          <span>WIS — Services</span>
        </Link>

        <div className="auth-side-phone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/screenshots/app-mobile-evento.webp" alt="" />
        </div>

        <div className="auth-side-copy">
          <p className="auth-side-quote">A escala de domingo,<br />resolvida até quinta.</p>
          <p className="auth-side-sub">Eventos, equipas e repertório da tua igreja num só sítio — e cada pessoa sabe quando serve.</p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/wis-symbol-white.svg" alt="WIS" />
          </div>
          {children}
        </div>
        <footer className="auth-legal">
          <a href="mailto:support@wis-services.com">Ajuda</a>
          <span aria-hidden>·</span>
          <Link href="/privacidade">Privacidade</Link>
          <span aria-hidden>·</span>
          <Link href="/termos">Termos</Link>
        </footer>
      </main>
    </div>
  );
}
