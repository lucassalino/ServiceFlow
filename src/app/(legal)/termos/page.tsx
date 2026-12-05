import type { Metadata } from 'next';
import { A, EntityLines, LEGAL_ENTITY, LegalHeader, S, Toc } from '../legal-ui';

export const metadata: Metadata = {
  title: 'Termos de Uso · WIS - Services',
  description: 'Termos e condições de utilização do WIS - Services.',
};

/**
 * Termos de uso. Não substituem aconselhamento jurídico — rever antes da
 * submissão às lojas e de uso comercial alargado. Linkados no rodapé,
 * no registo, no checkout do Stripe e nas fichas das lojas.
 */
const SECTIONS = [
  { id: 'prestador', title: 'Quem presta o serviço' },
  { id: 'aceitacao', title: 'Aceitação' },
  { id: 'servico', title: 'O serviço' },
  { id: 'contas', title: 'Contas e organizações' },
  { id: 'responsabilidades-igreja', title: 'Responsabilidades da igreja' },
  { id: 'planos', title: 'Planos, preços e pagamento' },
  { id: 'cancelamento', title: 'Cancelamento e reembolsos' },
  { id: 'uso', title: 'Uso aceitável' },
  { id: 'conteudo', title: 'Os teus conteúdos' },
  { id: 'disponibilidade', title: 'Disponibilidade e alterações' },
  { id: 'responsabilidade', title: 'Responsabilidade' },
  { id: 'fim', title: 'Suspensão e fim da conta' },
  { id: 'alteracoes', title: 'Alterações aos termos' },
  { id: 'lei', title: 'Lei aplicável e litígios' },
];

export default function TermosPage() {
  const c = LEGAL_ENTITY.contactEmail;
  const s = LEGAL_ENTITY.supportEmail;
  return (
    <>
      <LegalHeader
        eyebrow="Termos"
        title="Termos de Uso"
        intro="As regras de utilização do WIS — o que oferecemos, o que esperamos de quem usa e como funcionam os planos."
      />
      <Toc items={SECTIONS} />

      <S id="prestador" title="Quem presta o serviço">
        <p className="lg-card"><EntityLines /></p>
        Ajuda e problemas técnicos: <A href={`mailto:${s}`}>{s}</A>
      </S>

      <S id="aceitacao" title="Aceitação">
        Ao criar uma conta ou usar o <strong>{LEGAL_ENTITY.name}</strong> ("WIS") aceitas estes termos e a
        nossa <A href="/privacidade">Política de Privacidade</A>. Se não concordares, não deves usar o serviço.
      </S>

      <S id="servico" title="O serviço">
        O WIS é uma aplicação de gestão de ministérios de igreja — escalas, eventos, repertório, roteiros e
        notificações — disponível no browser e instalável no ecrã inicial do dispositivo (PWA).
      </S>

      <S id="contas" title="Contas e organizações">
        <ul>
          <li>Os dados de registo devem ser verdadeiros, e és responsável por manter a tua palavra-passe segura.</li>
          <li>Cada organização (igreja ou campus) tem os seus próprios membros, dados e plano.</li>
          <li>Quem cria a organização torna-se o seu administrador e pode convidar líderes e membros.</li>
          <li>Menores de 13 anos só podem usar o WIS com autorização de quem exerce as responsabilidades parentais.</li>
        </ul>
      </S>

      <S id="responsabilidades-igreja" title="Responsabilidades da igreja">
        Ao registar dados de membros, a organização atua como responsável pelo tratamento desses dados e
        compromete-se a: ter legitimidade para os tratar, informar os membros de que usa o WIS, recolher
        as autorizações necessárias (nomeadamente de menores) e manter atualizados os acessos de quem já
        não faz parte da equipa. O WIS trata esses dados apenas por conta da organização, nos termos da{' '}
        <A href="/privacidade#papeis">Política de Privacidade</A>.
      </S>

      <S id="planos" title="Planos, preços e pagamento">
        <ul>
          <li>O plano <strong>Semente</strong> é gratuito, com limites de pessoas, ministérios e funcionalidades.</li>
          <li>Os planos pagos (<strong>Plus</strong> e <strong>Pro</strong>) são cobrados de forma recorrente, mensal ou anual, através do Stripe. Os preços em vigor estão na <A href="/planos">página de planos</A> e incluem IVA à taxa legal, quando aplicável.</li>
          <li>A assinatura renova automaticamente no fim de cada período, até ser cancelada.</li>
          <li>Se alterarmos o preço de um plano, avisamos com pelo menos 30 dias de antecedência; o novo preço só se aplica a partir da renovação seguinte.</li>
        </ul>
      </S>

      <S id="cancelamento" title="Cancelamento e reembolsos">
        <ul>
          <li>Podes cancelar a qualquer momento nas Definições da organização. O plano pago mantém-se até ao fim do período já pago e depois a organização volta ao Semente — <strong>sem perda de dados</strong>.</li>
          <li>Se a organização tiver mais pessoas ou ministérios do que o Semente permite, pedimos para escolheres o que fica ativo; o resto fica guardado, só em leitura.</li>
          <li>Não há reembolso de períodos parcialmente usados, salvo quando a lei o exija.</li>
          <li>Se contratares como <strong>consumidor</strong>, tens 14 dias para exercer o direito de livre resolução (Decreto-Lei n.º 24/2014). Ao pedires que o serviço comece de imediato, aceitas que, se resolveres o contrato, pagues apenas o período já usado.</li>
        </ul>
      </S>

      <S id="uso" title="Uso aceitável">
        Não podes usar o WIS para fins ilegais, para enviar conteúdo ofensivo ou spam, para assediar
        terceiros, para tentar aceder a dados de outra organização ou para interferir com o funcionamento
        do serviço.
      </S>

      <S id="conteudo" title="Os teus conteúdos">
        Os dados que introduzes (escalas, repertório, letras, informação de membros) continuam a ser teus
        ou da tua organização. Dás-nos apenas a autorização necessária para os guardar e mostrar a quem
        tens permitido. És responsável por teres os direitos sobre o que carregas (por exemplo, letras e
        cifras protegidas por direitos de autor). O software, a marca e o design do WIS são nossos.
      </S>

      <S id="disponibilidade" title="Disponibilidade e alterações">
        Trabalhamos para manter o serviço disponível, mas não garantimos funcionamento ininterrupto —
        podem existir manutenções ou falhas pontuais. Podemos melhorar ou alterar funcionalidades; se uma
        alteração retirar algo essencial de um plano pago, avisamos com antecedência.
      </S>

      <S id="responsabilidade" title="Responsabilidade">
        O WIS é fornecido "tal como está". Na medida permitida por lei, não respondemos por danos
        indiretos (como perda de oportunidade) resultantes do uso ou da indisponibilidade do serviço.
        Nada nestes termos limita a responsabilidade por dolo, culpa grave ou outros casos em que a lei
        não permite limitação, nem os teus direitos enquanto consumidor.
      </S>

      <S id="fim" title="Suspensão e fim da conta">
        Podes apagar a tua conta a qualquer momento. Podemos suspender ou encerrar contas que violem
        estes termos, avisando sempre que possível. Antes de encerrares uma organização, podes pedir a
        exportação dos dados para <A href={`mailto:${c}`}>{c}</A>.
      </S>

      <S id="alteracoes" title="Alterações aos termos">
        Podemos atualizar estes termos. Alterações relevantes são comunicadas por e-mail ou dentro da
        aplicação com pelo menos 30 dias de antecedência. Se não concordares, podes cancelar antes de
        entrarem em vigor.
      </S>

      <S id="lei" title="Lei aplicável e litígios">
        Estes termos regem-se pela lei portuguesa. Sem prejuízo das regras imperativas de proteção do
        consumidor, os litígios são resolvidos nos tribunais portugueses competentes.
        <p>
          Se fores consumidor, podes recorrer a uma entidade de resolução alternativa de litígios — a
          lista está no <A href="https://www.consumidor.gov.pt">Portal do Consumidor</A> — e apresentar
          reclamação no <A href="https://www.livroreclamacoes.pt">Livro de Reclamações Eletrónico</A>.
        </p>
      </S>
    </>
  );
}
