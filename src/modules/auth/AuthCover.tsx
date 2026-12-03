'use client';

import { useEffect, useRef, useState } from 'react';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

type Mode = 'login' | 'register';

/**
 * Variante em teste: a captura do "Culto Dominical" ocupa o ecrã inteiro e
 * a metade direita fica coberta com a cor da marca, onde está o formulário.
 * (A variante anterior, com painel diagonal, continua em AuthShell.tsx.)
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
    <div className="auth-split auth-cover" data-mode={mode}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="auth-cover-bg" src="/screenshots/tour-4-culto-dominical.webp" alt="" />

      <div className="auth-cover-left" aria-hidden>
        <p className="auth-cover-quote">Chega de fechar a escala no sábado.</p>
      </div>

      {/* Passagem imagem → cor: brilho espalhado + filete de luz na diagonal */}
      <div className="auth-cover-glow" aria-hidden />
      <div className="auth-cover-seam" aria-hidden />

      <div className="auth-cover-panel">
        <section ref={loginRef} className="auth-cover-pane" data-on={mode === 'login' || undefined} aria-hidden={mode !== 'login'}>
          <div className="auth-form-wrap">
            <MobileBrand />
            <h1 className="auth-title">Entrar</h1>
            <LoginForm forgotPasswordHref="/forgot-password" />
            <p className="auth-switch">
              Ainda não tem conta? <button type="button" onClick={() => go('register')}>Criar conta</button>
            </p>
          </div>
        </section>

        <section ref={registerRef} className="auth-cover-pane" data-on={mode === 'register' || undefined} aria-hidden={mode !== 'register'}>
          <div className="auth-form-wrap">
            <MobileBrand />
            <h1 className="auth-title">Criar conta</h1>
            <RegisterForm />
            <p className="auth-switch">
              Já tem conta? <button type="button" onClick={() => go('login')}>Entrar</button>
            </p>
          </div>
        </section>
      </div>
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
