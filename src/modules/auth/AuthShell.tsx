'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

type Mode = 'login' | 'register';

const COPY: Record<Mode, { title: string; sub: string }> = {
  login: {
    title: 'Chega de fechar a escala no sábado.',
    sub: 'Gerencie equipes, repertório e eventos em um só lugar — sem mensagens perdidas nem dúvidas de última hora.',
  },
  register: {
    title: 'Sua igreja organizada a partir de hoje.',
    sub: 'Crie a conta, convide a equipe e publique a primeira escala em poucos minutos.',
  },
};

/**
 * Entrar / Criar conta num só ecrã. O painel da marca (cortado na diagonal)
 * atravessa o ecrã ao trocar de modo e tapa a troca dos formulários.
 * O endereço acompanha (/login ↔ /register) sem recarregar a página.
 */
export function AuthShell({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const loginRef = useRef<HTMLDivElement>(null);
  const registerRef = useRef<HTMLDivElement>(null);

  // `inert` tira do teclado/leitores de ecrã o formulário escondido.
  useEffect(() => {
    loginRef.current?.toggleAttribute('inert', mode !== 'login');
    registerRef.current?.toggleAttribute('inert', mode !== 'register');
  }, [mode]);

  // Botão "voltar" do browser entre /login e /register.
  useEffect(() => {
    const onPop = () => setMode(window.location.pathname.startsWith('/register') ? 'register' : 'login');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function go(next: Mode) {
    if (next === mode) return;
    setMode(next);
    const path = next === 'login' ? '/login' : '/register';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  }

  return (
    <div className="auth-split auth-shell" data-mode={mode}>
      {/* ── Entrar (lado direito) ──────────────────────── */}
      <section ref={loginRef} className="auth-pane auth-pane-login" aria-hidden={mode !== 'login'}>
        <div className="auth-form-wrap">
          <MobileBrand />
          <h1 className="auth-title">Que bom ver você de novo</h1>
          <p className="auth-lead">Entre com o e-mail que você usou no convite da sua igreja.</p>
          <LoginForm forgotPasswordHref="/forgot-password" />
          <p className="auth-switch">
            Ainda não tem conta? <button type="button" onClick={() => go('register')}>Criar conta</button>
          </p>
        </div>
        <Legal />
      </section>

      {/* ── Criar conta (lado esquerdo) ───────────────── */}
      <section ref={registerRef} className="auth-pane auth-pane-register" aria-hidden={mode !== 'register'}>
        <div className="auth-form-wrap">
          <MobileBrand />
          <h1 className="auth-title">Criar conta</h1>
          <p className="auth-lead">Comece grátis. Você convida sua equipe logo depois.</p>
          <RegisterForm />
          <p className="auth-switch">
            Já tem conta? <button type="button" onClick={() => go('login')}>Entrar</button>
          </p>
        </div>
        <Legal />
      </section>

      {/* ── Painel da marca que atravessa o ecrã ───────── */}
      <aside className="auth-blade" aria-hidden>
        <div className="auth-blade-inner">
          <Link href="/planos" className="auth-side-brand" tabIndex={-1}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/wis-symbol-white.svg" alt="" />
            <span>WIS — Services</span>
          </Link>

          <div className="auth-side-phone">
            <div className="auth-side-stage">
              <div className="auth-device">
                <span className="auth-device-island" />
                <div className="auth-device-screen">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/screenshots/app-mobile-evento.webp" alt="" />
                </div>
              </div>
              <div className="auth-chip auth-chip-top">
                <span className="auth-chip-icon" style={{ background: '#5b8cff' }}>
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                </span>
                <span><b>Nova escala</b><small>Culto Dominical · Dom 10:00</small></span>
              </div>
              <div className="auth-chip auth-chip-bottom">
                <span className="auth-chip-icon" style={{ background: '#22c55e' }}>
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span><b>Ana Ribeiro confirmou</b><small>Louvor · Ministro (Vocal)</small></span>
              </div>
            </div>
          </div>

          <div className="auth-side-copy">
            {(['login', 'register'] as Mode[]).map((m) => (
              <div key={m} className="auth-blade-copy" data-on={m === mode || undefined}>
                <p className="auth-side-quote">{COPY[m].title}</p>
                <p className="auth-side-sub">{COPY[m].sub}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

function MobileBrand() {
  return (
    <div className="auth-mobile-brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wis-symbol-white.svg" alt="WIS" />
    </div>
  );
}

function Legal() {
  return (
    <footer className="auth-legal">
      <a href="mailto:support@wis-services.com">Ajuda</a>
      <span aria-hidden>·</span>
      <Link href="/privacidade">Privacidade</Link>
      <span aria-hidden>·</span>
      <Link href="/termos">Termos</Link>
    </footer>
  );
}
