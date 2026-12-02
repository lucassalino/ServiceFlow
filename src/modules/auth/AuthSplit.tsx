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
          <div className="auth-side-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/screenshots/app-mobile-evento.webp" alt="" />

            {/* Momentos reais da app, a flutuar sobre a captura */}
            <div className="auth-chip auth-chip-top">
              <span className="auth-chip-icon" style={{ background: '#5b8cff' }}>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
              </span>
              <span>
                <b>Nova escala</b>
                <small>Culto Dominical · Dom 10:00</small>
              </span>
            </div>
            <div className="auth-chip auth-chip-bottom">
              <span className="auth-chip-icon" style={{ background: '#22c55e' }}>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
              </span>
              <span>
                <b>Ana Ribeiro confirmou</b>
                <small>Louvor · Ministro (Vocal)</small>
              </span>
            </div>
          </div>
        </div>

        <div className="auth-side-copy">
          <p className="auth-side-quote">Chega de fechar a escala no sábado.</p>
          <p className="auth-side-sub">Gerencie equipes, repertório e eventos em um só lugar — sem mensagens perdidas nem dúvidas de última hora.</p>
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
