import type { Metadata } from 'next';
import { A, LEGAL_ENTITY } from '../legal-ui';

export const metadata: Metadata = {
  title: 'Ajuda · WIS - Services',
  description: 'Perguntas frequentes e contacto do WIS - Services.',
};

const GROUPS: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: 'Conta e acesso',
    items: [
      { q: 'Não recebi o e-mail de convite. O que faço?',
        a: 'Verifica a pasta de spam ou promoções. Se não estiver lá, pede ao administrador da tua igreja para reenviar o convite.' },
      { q: 'Esqueci a palavra-passe.',
        a: <>No ecrã de entrada, toca em <strong>Esqueci a senha</strong> e segue o link que te enviamos por e-mail.</> },
      { q: 'O que faz "Manter conectado"?',
        a: 'Marcado, continuas com a sessão iniciada até saíres. Desmarcado, a sessão termina quando fechas o browser — útil em computadores partilhados.' },
      { q: 'Posso pertencer a mais do que uma igreja?',
        a: 'Sim. Podes entrar em várias organizações e trocar entre elas no menu da aplicação.' },
      { q: 'Como apago a minha conta?',
        a: <>Nas Definições, ou escrevendo para <A href={`mailto:${LEGAL_ENTITY.contactEmail}`}>{LEGAL_ENTITY.contactEmail}</A>. Os teus dados pessoais são eliminados até 30 dias depois.</> },
    ],
  },
  {
    title: 'Escalas e eventos',
    items: [
      { q: 'Como confirmo a minha presença numa escala?',
        a: 'Abre o evento na aplicação e toca em Confirmar. A equipa passa a ver que contas com essa data.' },
      { q: 'Marquei indisponibilidade e mesmo assim fui escalado.',
        a: 'A indisponibilidade é um aviso para quem monta a escala, não um bloqueio. Fala com o teu líder — ele vê o aviso ao escalar.' },
      { q: 'Quem pode criar eventos e montar escalas?',
        a: 'Administradores e líderes. Os membros veem os eventos publicados e as escalas em que estão.' },
    ],
  },
  {
    title: 'Notificações e aplicação',
    items: [
      { q: 'Como instalo a aplicação no telemóvel?',
        a: <><strong>iPhone:</strong> no Safari, toca em Partilhar → Adicionar ao ecrã principal. <strong>Android:</strong> no Chrome, toca no menu ⋮ → Instalar aplicação.</> },
      { q: 'Não recebo as notificações no telemóvel.',
        a: <>Ativa-as no sino da aplicação. No iPhone é preciso o iOS 16.4 ou mais recente e a aplicação instalada no ecrã principal; confirma também em Definições → Notificações → WIS que as <strong>Pré-visualizações</strong> estão em <strong>Sempre</strong>.</> },
      { q: 'Como deixo de receber e-mails de escala?',
        a: 'Nas Definições, secção "Notificações por email", ou pelo link no rodapé de cada e-mail. Os e-mails de conta (recuperar palavra-passe) continuam a ser enviados.' },
    ],
  },
  {
    title: 'Planos e pagamento',
    items: [
      { q: 'Como mudo de plano ou cancelo?',
        a: <>O administrador da organização faz isso nas Definições → Plano ("Ver planos e fazer upgrade" ou "Gerir assinatura"). Ao cancelar, o plano pago mantém-se até ao fim do período e nada é apagado. Vê os <A href="/termos#cancelamento">termos de cancelamento</A>.</> },
      { q: 'Onde vejo as minhas faturas?',
        a: 'Nas Definições → Plano, em "Gerir assinatura", que abre o portal seguro do Stripe com o histórico de faturas.' },
    ],
  },
];

export default function SuportePage() {
  const s = LEGAL_ENTITY.supportEmail;
  const c = LEGAL_ENTITY.contactEmail;
  return (
    <>
      <header className="lg-head">
        <p className="lg-eyebrow">Ajuda</p>
        <h1>Como podemos ajudar?</h1>
        <p className="lg-intro">Respostas às dúvidas mais comuns. Não encontras o que procuras? Escreve-nos.</p>
      </header>

      <div className="lg-contacts">
        <a className="lg-contact" href={`mailto:${s}`}>
          <span>Dúvidas e problemas</span>
          <strong>{s}</strong>
          <small>Respondemos normalmente em até 2 dias úteis.</small>
        </a>
        <a className="lg-contact" href={`mailto:${c}`}>
          <span>Dados pessoais e privacidade</span>
          <strong>{c}</strong>
          <small>Pedidos ao abrigo do RGPD — resposta até um mês.</small>
        </a>
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="lg-section">
          <h2>{g.title}</h2>
          <div className="lg-faq">
            {g.items.map(({ q, a }) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
