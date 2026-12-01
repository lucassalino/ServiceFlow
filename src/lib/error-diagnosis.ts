import { PlanLimitError } from '@/lib/plan-limits';

export type ErrorKind =
  | 'offline' | 'stale' | 'too_large' | 'session' | 'forbidden' | 'plan_limit'
  | 'duplicate' | 'linked' | 'timeout' | 'server' | 'known';

export interface DiagnosedError {
  kind: ErrorKind;
  title: string;
  message: string;
  hint?: string;
  /** Texto técnico original, para copiar e enviar ao suporte. */
  technical: string;
  /** Código que o Next anexa aos erros de servidor em produção. */
  digest?: string;
}

const RESOURCE_LABEL: Record<string, string> = {
  people: 'pessoas', ministry: 'ministérios', admin: 'administradores', leader: 'líderes',
};

function has(text: string, ...needles: string[]) {
  const t = text.toLowerCase();
  return needles.some((n) => t.includes(n.toLowerCase()));
}

/**
 * Traduz um erro qualquer (Server Action, fetch, Supabase, browser) numa
 * mensagem para o utilizador, com a causa provável e o que fazer a seguir.
 * `fallback` é a mensagem do sítio onde o erro aconteceu, usada quando não há
 * nada mais específico a dizer.
 */
export function diagnoseError(err: unknown, fallback = 'Não foi possível concluir a ação.'): DiagnosedError {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const digest = (err as { digest?: string } | null)?.digest;
  const technical = [err instanceof Error ? err.name : null, raw, digest ? `digest: ${digest}` : null]
    .filter(Boolean).join(' — ') || String(err);

  if (err instanceof PlanLimitError) {
    const what = RESOURCE_LABEL[err.resource] ?? err.resource;
    return {
      kind: 'plan_limit', technical,
      title: 'Limite do plano atingido',
      message: `O plano ${err.planName} permite até ${err.limit ?? '∞'} ${what}, e já estão em uso ${err.used}.`,
      hint: 'Um administrador pode mudar de plano em Definições → Organização → Plano.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false || has(raw, 'failed to fetch', 'networkerror', 'load failed', 'network request failed')) {
    return {
      kind: 'offline', technical,
      title: 'Sem ligação à internet',
      message: 'Não conseguimos falar com o servidor. A tua alteração não foi guardada.',
      hint: 'Verifica a ligação (Wi-Fi ou dados móveis) e tenta de novo.',
    };
  }

  if (has(raw, 'failed to find server action', 'server action', 'unrecognizedactionerror') && has(raw, 'find', 'unrecognized')) {
    return {
      kind: 'stale', technical,
      title: 'A app foi atualizada',
      message: 'Publicámos uma nova versão enquanto tinhas esta página aberta.',
      hint: 'Recarrega a página e repete a ação.',
    };
  }

  if (has(raw, 'body exceeded', 'body size', '413', 'payload too large', 'request entity too large', 'maximum allowed size', 'demasiado grande')) {
    return {
      kind: 'too_large', technical,
      title: 'Ficheiro demasiado grande',
      message: 'O ficheiro que enviaste passa do tamanho permitido.',
      hint: 'Usa uma imagem mais pequena (até 5 MB), em JPG, PNG ou WebP.',
    };
  }

  if (has(raw, 'sessão expirada', 'jwt expired', 'invalid jwt', 'refresh_token', 'not authenticated', 'não autenticado', 'auth session missing')) {
    return {
      kind: 'session', technical,
      title: 'A tua sessão terminou',
      message: 'Por segurança, a sessão expirou e precisas de entrar novamente.',
      hint: 'Entra outra vez; depois repete a ação.',
    };
  }

  if (has(raw, 'permission denied', 'row-level security', '42501', 'sem permissão', 'apenas administradores', 'só admins', 'só o administrador')) {
    return {
      kind: 'forbidden', technical,
      title: 'Sem permissão',
      message: 'O teu papel nesta organização não permite esta ação.',
      hint: 'Pede a um administrador ou líder da organização para a fazer.',
    };
  }

  if (has(raw, 'duplicate key', '23505', 'already exists', 'já existe', 'já é membro')) {
    return {
      kind: 'duplicate', technical,
      title: 'Já existe',
      message: raw && !has(raw, 'duplicate key', '23505') ? raw : 'Já existe um registo igual a este.',
      hint: 'Procura o registo existente em vez de criar outro.',
    };
  }

  if (has(raw, 'foreign key', '23503')) {
    return {
      kind: 'linked', technical,
      title: 'Ligado a outros dados',
      message: 'Este registo está ligado a outros (por exemplo, eventos ou escalas) e não pode ser alterado assim.',
      hint: 'Remove primeiro as ligações e tenta de novo.',
    };
  }

  if (has(raw, 'timeout', 'timed out', 'aborterror', '504', 'tempo esgotado')) {
    return {
      kind: 'timeout', technical,
      title: 'O servidor demorou demasiado',
      message: 'A operação não terminou a tempo.',
      hint: 'Espera uns segundos e tenta de novo.',
    };
  }

  // Erro de servidor em produção: o Next esconde a mensagem real.
  if (digest || has(raw, 'server components render', 'an error occurred in the server', 'omitted in production')) {
    return {
      kind: 'server', technical, digest,
      title: 'Erro no servidor',
      message: fallback,
      hint: digest
        ? 'Tenta de novo. Se continuar, envia o código abaixo ao suporte.'
        : 'Tenta de novo. Se continuar, contacta o suporte.',
    };
  }

  // Mensagem já escrita para o utilizador pelo nosso código (pt).
  const readable = raw && raw.length < 220 && !/^[A-Z_]+$/.test(raw) ? raw : '';
  return {
    kind: 'known', technical,
    title: 'Não foi possível concluir',
    message: readable || fallback,
  };
}
