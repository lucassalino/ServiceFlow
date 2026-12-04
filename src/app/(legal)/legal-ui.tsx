import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Dados do responsável pelo WIS — EXIGIDOS pelo RGPD (art. 13.º) e pela lei
 * do comércio eletrónico (DL 7/2004, art. 10.º). Preencher antes de publicar
 * em produção. Os campos `null` não aparecem nas páginas.
 */
export const LEGAL_ENTITY = {
  name: 'WIS - Services',
  /** Nome legal completo (empresa ou empresário em nome individual). */
  legalName: null as string | null,
  /** NIF / NIPC. */
  taxId: null as string | null,
  /** Morada (sede). */
  address: null as string | null,
  country: 'Portugal',
  contactEmail: 'contact@wis-services.com',
  supportEmail: 'support@wis-services.com',
};

export const LAST_UPDATED = '4 de dezembro de 2026';

export function LegalHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: ReactNode }) {
  return (
    <header className="lg-head">
      <p className="lg-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {intro && <p className="lg-intro">{intro}</p>}
      <p className="lg-updated">Última atualização: {LAST_UPDATED}</p>
    </header>
  );
}

/** Índice com âncoras para as secções. */
export function Toc({ items }: { items: { id: string; title: string }[] }) {
  return (
    <nav className="lg-toc" aria-label="Nesta página">
      <p>Nesta página</p>
      <ol>
        {items.map((i) => <li key={i.id}><a href={`#${i.id}`}>{i.title}</a></li>)}
      </ol>
    </nav>
  );
}

export function S({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="lg-section">
      <h2>{title}</h2>
      <div className="lg-body">{children}</div>
    </section>
  );
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith('http');
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : href.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>;
}

/** Linhas de identificação do responsável (só as preenchidas). */
export function EntityLines() {
  const e = LEGAL_ENTITY;
  return (
    <>
      {e.legalName && <>{e.legalName}<br /></>}
      {e.taxId && <>NIF/NIPC: {e.taxId}<br /></>}
      {e.address && <>{e.address}<br /></>}
      E-mail: <A href={`mailto:${e.contactEmail}`}>{e.contactEmail}</A>
    </>
  );
}
