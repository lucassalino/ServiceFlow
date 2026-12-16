'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { AuthField } from './AuthField';
import { createClient } from '@/lib/supabase/client';
import { CURRENT_TERMS_VERSION } from '@/lib/legal';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'O nome precisa ter pelo menos 2 caracteres'),
    email: z.string().email('E-mail inválido'),
    password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirme a senha'),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'Você precisa aceitar os Termos e a Política de Privacidade',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm({ className }: { className?: string }) {
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.full_name, terms_version: CURRENT_TERMS_VERSION },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        // Mensagens do Supabase vêm em inglês: traduzimos os casos comuns.
        toast.error(/already registered|already exists/i.test(error.message)
          ? 'Este e-mail já tem conta. Entre ou recupere a senha.'
          : /rate limit|too many/i.test(error.message)
            ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
            : 'Não foi possível criar a conta. Tente novamente mais tarde.');
        return;
      }
      // Se a confirmação de email estiver ativa, não há sessão até confirmar.
      if (!data.session) {
        setSentTo(values.email);
      } else {
        window.location.href = '/';
      }
    } catch {
      toast.error('Ocorreu um erro inesperado');
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <div className={cn('flex flex-col items-center text-center gap-3 py-4', className)}>
        <div className="flex h-12 w-12 items-center justify-center rounded-full"
          style={{ background: 'var(--wis-success-bg)', border: '1px solid var(--wis-success-border)' }}>
          <MailCheck className="h-6 w-6" style={{ color: 'var(--wis-success)' }} />
        </div>
        <h3 className="text-base font-semibold text-[color:var(--wis-text)]">Confirme seu e-mail</h3>
        <p className="text-[13px] text-[color:var(--wis-text-2)] leading-relaxed">
          Enviamos um link de confirmação para<br />
          <span className="text-[color:var(--wis-text)] font-medium">{sentTo}</span>.<br />
          Abra o link para ativar sua conta e entrar.
        </p>
        <p className="text-[12px] text-[color:var(--wis-text-3)] mt-1">
          Não recebeu? Confira o spam ou tente se cadastrar novamente.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn('flex flex-col gap-4', className)}
    >
      <AuthField label="Nome completo" icon="user" type="text" placeholder="João Silva"
        autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
      <AuthField label="E-mail" icon="mail" type="email" placeholder="seunome@exemplo.com"
        autoComplete="email" error={errors.email?.message} {...register('email')} />
      <AuthField label="Senha" icon="lock" toggle placeholder="Mínimo 8 caracteres"
        autoComplete="new-password" error={errors.password?.message} {...register('password')} />
      <AuthField label="Confirmar senha" icon="lock" toggle placeholder="Repita a senha"
        autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />

      <div className="flex items-start gap-2">
        <input
          id="acceptTerms"
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--wis-border-strong)] bg-transparent accent-current"
          {...register('acceptTerms')}
        />
        <Label htmlFor="acceptTerms" className="text-[13px] font-normal leading-snug text-[color:var(--wis-text-2)]">
          Li e aceito os{' '}
          <a href="/termos" target="_blank" rel="noopener noreferrer" className="underline hover:text-[color:var(--wis-text)]">
            Termos de Uso
          </a>{' '}
          e a{' '}
          <a href="/privacidade" target="_blank" rel="noopener noreferrer" className="underline hover:text-[color:var(--wis-text)]">
            Política de Privacidade
          </a>
        </Label>
      </div>
      {errors.acceptTerms && (
        <p className="text-sm text-destructive -mt-2">{errors.acceptTerms.message}</p>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Criar conta
      </Button>
    </form>
  );
}
