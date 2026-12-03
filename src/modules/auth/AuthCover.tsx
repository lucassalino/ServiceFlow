'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

type Mode = 'login' | 'register';

/**
 * Entrar / Criar conta: captura do "Culto Dominical" ao fundo, a cor da
 * marca a entrar em degradê diagonal, e um painel escuro de cima a baixo na
 * metade direita com o formulário. As abas trocam de modo sem recarregar
 * (/login ↔ /register, com o "voltar" do browser).
 * A variante anterior (painel diagonal animado) está em AuthShell.tsx.
 */
export function AuthCover({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const loginRef = useRef<HTMLDivElement>(null);
  const registerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loginRef.current?.toggleAttribute('inert', mode !== 'login');
    registerRef.current?.toggleAttribute('inert', mode !== 'register');
  }, [mode]);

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
    <div className="ac" data-mode={mode}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ac-bg" src="/screenshots/tour-4-culto-dominical.webp" alt="" />
      <div className="ac-shade" aria-hidden />
      <div className="ac-color" aria-hidden />
      <div className="ac-quote" aria-hidden>
        <p>Chega de fechar a escala no sábado.</p>
        <p className="ac-quote-sub">Gerencie equipes, repertório e eventos em um só lugar — sem mensagens perdidas nem dúvidas de última hora.</p>
      </div>

      <div className="ac-panel">
        <header className="ac-top">
          <Link href="/planos" className="ac-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/wis-symbol-white.svg" alt="" />
            WIS — Services
          </Link>
          <div className="ac-tabs" role="tablist" aria-label="Entrar ou criar conta">
            <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => go('login')}>Entrar</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => go('register')}>Criar conta</button>
          </div>
        </header>

        <div className="ac-body">
          <section ref={loginRef} className="ac-pane" data-on={mode === 'login' || undefined} aria-hidden={mode !== 'login'}>
            <h1 className="ac-title">Entrar</h1>
            <LoginForm forgotPasswordHref="/forgot-password" />
            <p className="ac-switch">
              Ainda não tem conta? <button type="button" onClick={() => go('register')}>Criar conta</button>
            </p>
            <Legal />
          </section>

          <section ref={registerRef} className="ac-pane" data-on={mode === 'register' || undefined} aria-hidden={mode !== 'register'}>
            <h1 className="ac-title">Criar conta</h1>
            <RegisterForm />
            <p className="ac-switch">
              Já tem conta? <button type="button" onClick={() => go('login')}>Entrar</button>
            </p>
            <Legal />
          </section>
        </div>
      </div>
    </div>
  );
}

function Legal() {
  return (
    <p className="ac-legal">
      <a href="mailto:support@wis-services.com">Ajuda</a>
      <span aria-hidden>·</span>
      <Link href="/privacidade">Privacidade</Link>
      <span aria-hidden>·</span>
      <Link href="/termos">Termos</Link>
    </p>
  );
}
