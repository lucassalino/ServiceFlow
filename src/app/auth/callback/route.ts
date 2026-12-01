import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

/**
 * Callback de autenticação do Supabase.
 * Trata o link de confirmação de email, de convite e de recuperação de password:
 * troca o token/código por uma sessão e encaminha para dentro da app.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  // Só caminhos internos: "/algo". Recusa "//dominio", "/\\dominio" e
  // "@dominio" (que com `${origin}${next}` viraria https://app@dominio).
  const rawNext = searchParams.get('next') ?? '/';
  const next = /^\/(?![\/\\])/.test(rawNext) ? rawNext : '/';

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback`);
}
