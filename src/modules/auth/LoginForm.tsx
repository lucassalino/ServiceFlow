'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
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
      {/* Rótulo dentro do campo, como na prévia aprovada */}
      <label className="ac-field" data-invalid={errors.email ? true : undefined}>
        <span>E-mail</span>
        <input type="email" placeholder="seunome@exemplo.com" autoComplete="email" {...register('email')} />
      </label>
      {errors.email && <p className="ac-field-error">{errors.email.message}</p>}

      <label className="ac-field" data-invalid={errors.password ? true : undefined}>
        <span>Senha</span>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Sua senha"
          autoComplete="current-password"
          {...register('password')}
        />
        <button type="button" className="ac-show" onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
          {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </label>
      {errors.password && <p className="ac-field-error">{errors.password.message}</p>}

      <div className="ac-row">
        <label className="ac-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Manter conectado
        </label>
        {forgotPasswordHref && <Link href={forgotPasswordHref}>Esqueci a senha</Link>}
      </div>

      {authError && <p role="alert" className="auth-error">{authError}</p>}

      <button type="submit" className="ac-submit" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Continuar
      </button>
    </form>
  );
}
