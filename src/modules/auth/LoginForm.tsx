'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Escreve a tua password'),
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
          ? 'Email ou password errados. Tenta de novo ou recupera a password.'
          : /email not confirmed/i.test(error.message)
            ? 'Ainda não confirmaste o email. Procura a mensagem de confirmação na tua caixa de correio.'
            : /rate limit|too many/i.test(error.message)
              ? 'Demasiadas tentativas. Espera um minuto e tenta de novo.'
              : 'Não foi possível entrar. Verifica os dados e tenta novamente.';
        setAuthError(msg);
        return;
      }
      router.push('/');
    } catch {
      setAuthError('Sem ligação ao servidor. Verifica a internet e tenta de novo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn('flex flex-col gap-3.5', className)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="nome@exemplo.com"
          autoComplete="email"
          {...register('email')}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="A tua password"
            autoComplete="current-password"
            className="pr-11"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ocultar password' : 'Ver password'}
            className="auth-eye"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        )}
        {forgotPasswordHref && (
          <Link href={forgotPasswordHref} className="auth-link self-end">
            Esqueci a password
          </Link>
        )}
      </div>

      {authError && <p role="alert" className="auth-error">{authError}</p>}

      <Button type="submit" disabled={loading} className="w-full mt-1">
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Entrar
      </Button>
    </form>
  );
}
