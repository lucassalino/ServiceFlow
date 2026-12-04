import type { Metadata } from 'next';
import { A, EntityLines, LEGAL_ENTITY, LegalHeader, S, Toc } from '../legal-ui';

export const metadata: Metadata = {
  title: 'Política de Privacidade · WIS - Services',
  description: 'Como o WIS - Services trata os teus dados pessoais e que cookies usa.',
};

/**
 * Política de privacidade (RGPD, art. 13.º/14.º) e de cookies (Lei 41/2004).
 * Descreve o tratamento tal como a aplicação o faz hoje. Não substitui
 * aconselhamento jurídico — rever antes de uso comercial alargado.
 * Se forem adicionadas ferramentas de análise/publicidade, a secção de
 * cookies TEM de mudar e passa a ser preciso um banner de consentimento.
 */
const SECTIONS = [
  { id: 'responsavel', title: 'Quem é responsável' },
  { id: 'papeis', title: 'Igreja e WIS: quem decide o quê' },
  { id: 'dados', title: 'Que dados tratamos' },
  { id: 'finalidades', title: 'Para que usamos e com que base legal' },
  { id: 'visibilidade', title: 'Quem vê os teus dados' },
  { id: 'subcontratantes', title: 'Subcontratantes' },
  { id: 'transferencias', title: 'Transferências para fora da UE' },
  { id: 'conservacao', title: 'Durante quanto tempo guardamos' },
  { id: 'menores', title: 'Menores' },
  { id: 'seguranca', title: 'Segurança' },
  { id: 'direitos', title: 'Os teus direitos' },
  { id: 'cookies', title: 'Cookies e armazenamento local' },
  { id: 'alteracoes', title: 'Alterações a esta política' },
];

export default function PrivacidadePage() {
  const c = LEGAL_ENTITY.contactEmail;
  return (
    <>
      <LegalHeader
        eyebrow="Privacidade"
        title="Política de Privacidade"
        intro="Explicamos, em linguagem simples, que dados pessoais o WIS trata, porquê, durante quanto tempo e como podes exercer os teus direitos."
      />
      <Toc items={SECTIONS} />

      <S id="responsavel" title="Quem é responsável">
        O <strong>{LEGAL_ENTITY.name}</strong> é uma aplicação de gestão de escalas, eventos e repertório
        para equipas de igrejas. O responsável pelo serviço é:
        <p className="lg-card"><EntityLines /></p>
        Não nomeámos um Encarregado de Proteção de Dados (DPO), por não ser obrigatório para a nossa
        atividade. Qualquer questão sobre dados pessoais pode ser enviada para <A href={`mailto:${c}`}>{c}</A>.
      </S>

      <S id="papeis" title="Igreja e WIS: quem decide o quê">
        <ul>
          <li>
            <strong>A tua igreja (organização) é a responsável</strong> pelos dados dos seus membros
            dentro do WIS — é ela que decide quem convida, que escalas monta e que informação regista.
            Nessa parte, o WIS atua como <strong>subcontratante</strong> (art. 28.º do RGPD) e trata os
            dados apenas para prestar o serviço à igreja.
          </li>
          <li>
            O <strong>WIS é responsável</strong> pelos dados da tua conta (nome, e-mail, palavra-passe),
            pela segurança da plataforma e pela faturação dos planos pagos.
          </li>
          <li>
            Pertencer a uma igreja pode revelar convicções religiosas, que o RGPD considera
            <strong> dados de categoria especial</strong> (art. 9.º). Só os tratamos para o funcionamento
            da organização a que pertences, nunca os partilhamos com terceiros para outros fins e nunca os
            usamos para publicidade.
          </li>
        </ul>
      </S>

      <S id="dados" title="Que dados tratamos">
        <ul>
          <li><strong>Conta:</strong> nome, e-mail e palavra-passe (guardada cifrada pelo serviço de autenticação; nunca a vemos).</li>
          <li><strong>Perfil (opcional):</strong> telemóvel, data de nascimento e fotografia.</li>
          <li><strong>Participação:</strong> organizações, ministérios, funções, escalas, confirmações de presença, check-in e indisponibilidades (incluindo o motivo, se o indicares).</li>
          <li><strong>Notificações:</strong> a assinatura de notificações push do teu dispositivo, se as ativares, e o registo de e-mails enviados.</li>
          <li><strong>Faturação (planos pagos):</strong> dados da assinatura. Os dados de pagamento (cartão) são tratados diretamente pelo Stripe — não os guardamos.</li>
          <li><strong>Técnicos:</strong> registos de acesso e de erros (endereço IP, browser, data/hora), para segurança e diagnóstico.</li>
        </ul>
      </S>

      <S id="finalidades" title="Para que usamos e com que base legal">
        <table className="lg-table">
          <thead><tr><th>Finalidade</th><th>Base legal (RGPD, art. 6.º)</th></tr></thead>
          <tbody>
            <tr><td>Criar e gerir a tua conta; prestar o serviço (escalas, eventos, repertório)</td><td>Execução do contrato</td></tr>
            <tr><td>Avisar-te quando és escalado (sino, push, e-mail)</td><td>Execução do contrato; podes desligar e-mails e push a qualquer momento</td></tr>
            <tr><td>Dados de perfil opcionais (telemóvel, aniversário, foto)</td><td>Consentimento — podes apagá-los quando quiseres</td></tr>
            <tr><td>Faturação e obrigações fiscais dos planos pagos</td><td>Obrigação legal</td></tr>
            <tr><td>Segurança, prevenção de abuso e correção de erros</td><td>Interesse legítimo</td></tr>
          </tbody>
        </table>
        <p><strong>Não vendemos dados, não fazemos publicidade e não tomamos decisões automatizadas</strong> com efeitos jurídicos sobre ti.</p>
      </S>

      <S id="visibilidade" title="Quem vê os teus dados">
        <ul>
          <li>Os membros da tua organização veem o teu nome, foto, ministérios, funções e escalas.</li>
          <li>O <strong>motivo</strong> de uma indisponibilidade e o teu histórico de participação só são visíveis para ti e para administradores e líderes.</li>
          <li>Organizações diferentes nunca veem os dados umas das outras.</li>
          <li>A equipa do WIS só acede aos dados quando é necessário para suporte técnico ou segurança.</li>
        </ul>
      </S>

      <S id="subcontratantes" title="Subcontratantes">
        Usamos fornecedores que tratam dados em nosso nome, com contratos de tratamento de dados:
        <ul>
          <li><strong>Supabase</strong> — base de dados, autenticação e armazenamento de ficheiros.</li>
          <li><strong>Cloudflare</strong> — alojamento, entrega da aplicação e encaminhamento de e-mail.</li>
          <li><strong>Resend</strong> — envio dos e-mails de notificação.</li>
          <li><strong>Stripe</strong> — pagamentos e faturação dos planos pagos.</li>
          <li><strong>Serviços de push do teu browser</strong> (Apple, Google ou Mozilla) — entrega das notificações push, apenas se as ativares.</li>
          <li><strong>Google (Gmail)</strong> — caixa de correio onde recebemos as mensagens enviadas para os nossos endereços de contacto.</li>
        </ul>
      </S>

      <S id="transferencias" title="Transferências para fora da UE">
        Alguns destes fornecedores podem tratar dados fora do Espaço Económico Europeu (nomeadamente nos
        EUA). Nesses casos, as transferências estão protegidas pelo Quadro de Privacidade de Dados UE-EUA
        ou pelas Cláusulas Contratuais-Tipo aprovadas pela Comissão Europeia.
      </S>

      <S id="conservacao" title="Durante quanto tempo guardamos">
        <ul>
          <li><strong>Conta e participação:</strong> enquanto a conta existir. Se saíres de uma organização, o teu histórico de participação nessa organização é removido.</li>
          <li><strong>Conta apagada:</strong> os dados pessoais são eliminados até 30 dias depois; as cópias de segurança são substituídas nos ciclos seguintes.</li>
          <li><strong>Faturação:</strong> 10 anos, como exige a lei fiscal portuguesa.</li>
          <li><strong>Registos técnicos e de e-mails:</strong> até 12 meses.</li>
        </ul>
      </S>

      <S id="menores" title="Menores">
        Menores de 13 anos só podem usar o WIS com o consentimento de quem exerce as responsabilidades
        parentais (Lei n.º 58/2019, art. 16.º). Cabe à igreja garantir esse consentimento quando convida
        menores para as suas equipas.
      </S>

      <S id="seguranca" title="Segurança">
        Ligações sempre cifradas (HTTPS), palavras-passe guardadas com hash, isolamento entre organizações
        ao nível da base de dados e acesso restrito à infraestrutura. Em caso de violação de dados que
        represente risco para ti, notificamos a CNPD e, quando exigido, as pessoas afetadas.
      </S>

      <S id="direitos" title="Os teus direitos">
        Tens direito a <strong>aceder, corrigir, apagar e exportar</strong> os teus dados, a
        <strong> limitar</strong> ou <strong>opor-te</strong> ao tratamento e a <strong>retirar o
        consentimento</strong> a qualquer momento. Muitas destas ações estão nas Definições da
        aplicação; para as restantes, escreve para <A href={`mailto:${c}`}>{c}</A> — respondemos no
        prazo de um mês.
        <p>
          Se os dados disserem respeito à tua participação numa igreja, também podes dirigir o pedido à
          própria igreja. Tens ainda o direito de apresentar reclamação à{' '}
          <A href="https://www.cnpd.pt">Comissão Nacional de Proteção de Dados (CNPD)</A>.
        </p>
      </S>

      <S id="cookies" title="Cookies e armazenamento local">
        O WIS <strong>só usa cookies e armazenamento estritamente necessários</strong> ao funcionamento
        da aplicação. Não usamos cookies de análise, de publicidade nem de terceiros para seguir a tua
        navegação — por isso não te pedimos consentimento através de um banner (Lei n.º 41/2004, art. 5.º).
        <table className="lg-table">
          <thead><tr><th>Nome</th><th>Para que serve</th><th>Duração</th></tr></thead>
          <tbody>
            <tr><td><code>sb-…-auth-token</code></td><td>Manter a tua sessão iniciada</td><td>Até terminares a sessão</td></tr>
            <tr><td><code>sf_last_org</code></td><td>Abrir a última igreja que usaste</td><td>1 ano</td></tr>
            <tr><td><code>wis_alive</code></td><td>"Manter conectado" desligado: terminar a sessão ao fechar o browser</td><td>Até fechares o browser</td></tr>
            <tr><td><code>theme</code> (armazenamento local)</td><td>Lembrar o tema claro/escuro</td><td>Até o apagares</td></tr>
            <tr><td><code>wis_*</code> (armazenamento local)</td><td>Preferências de interface (ex.: menu recolhido)</td><td>Até o apagares</td></tr>
            <tr><td>Cache da aplicação (service worker)</td><td>Abrir a app mais depressa e mostrar a página offline</td><td>Até à próxima atualização da app</td></tr>
          </tbody>
        </table>
        Podes apagar cookies e dados do site nas definições do teu browser; nesse caso terás de voltar a
        iniciar sessão.
      </S>

      <S id="alteracoes" title="Alterações a esta política">
        Se mudarmos esta política de forma relevante, avisamos por e-mail ou dentro da aplicação antes
        de as alterações entrarem em vigor.
      </S>
    </>
  );
}
