'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AuthField } from './AuthField';
import { rememberSession } from '@/lib/remember-me';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(1, 'Digite sua senha'),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
  className?: string;
  forgotPasswordHref?: string;
}

export function LoginForm({ className, forgotPasswordHref }: LoginFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setLoading(true);
    setAuthError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        // Mensagem junto ao formulário, em português, em vez de um toast em inglês.
        const msg = /invalid login credentials/i.test(error.message)
          ? 'E-mail ou senha incorretos. Tente de novo ou recupere sua senha.'
          : /email not confirmed/i.test(error.message)
            ? 'Você ainda não confirmou seu e-mail. Procure a mensagem de confirmação na sua caixa de entrada.'
            : /rate limit|too many/i.test(error.message)
              ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
              : 'Não foi possível entrar. Confira os dados e tente novamente.';
        setAuthError(msg);
        return;
      }
      rememberSession(remember);
      router.push('/');
    } catch {
      setAuthError('Sem conexão com o servidor. Verifique sua internet e tente de novo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn('ac-form', className)} noValidate>
      <AuthField label="E-mail" icon="mail" type="email" placeholder="seunome@exemplo.com"
        autoComplete="email" error={errors.email?.message} {...register('email')} />

      <AuthField label="Senha" icon="lock" toggle placeholder="Sua senha"
        autoComplete="current-password" error={errors.password?.message} {...register('password')}
        aside={forgotPasswordHref && <Link href={forgotPasswordHref} className="ac-forgot">Esqueci a senha</Link>} />

      <div className="ac-row">
        <label className="ac-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Manter conectado
        </label>
      </div>

      {authError && <p role="alert" className="auth-error">{authError}</p>}

      <button type="submit" className="ac-submit" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Continuar
      </button>
    </form>
  );
}
