import Link from 'next/link';

/** Layout das páginas públicas (ajuda, privacidade, termos) — fora do dashboard. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg">
      <header className="lg-top">
        <Link href="/" className="lg-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wis-symbol-white.svg" alt="" />
          WIS — Services
        </Link>
        <nav className="lg-nav" aria-label="Páginas de informação">
          <Link href="/suporte">Ajuda</Link>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos</Link>
        </nav>
      </header>

      <main className="lg-main">{children}</main>

      <footer className="lg-foot">
        <span>© {new Date().getFullYear()} WIS — Services</span>
        <span className="lg-foot-links">
          <Link href="/suporte">Ajuda</Link>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/privacidade#cookies">Cookies</Link>
          <Link href="/termos">Termos</Link>
          <Link href="/login">Entrar</Link>
        </span>
      </footer>
    </div>
  );
}
