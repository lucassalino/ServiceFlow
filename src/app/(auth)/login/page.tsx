import Link from 'next/link';
import { LoginForm } from '@/modules/auth/LoginForm';
import { AuthSplit } from '@/modules/auth/AuthSplit';

export default function LoginPage() {
  return (
    <AuthSplit>
      <h1 className="auth-title">Bom ver-te de novo</h1>
      <p className="auth-lead">Entra com o email com que foste convidado para a tua igreja.</p>

      <LoginForm forgotPasswordHref="/forgot-password" />

      <p className="auth-switch">
        Ainda não tens conta? <Link href="/register">Criar conta</Link>
      </p>
    </AuthSplit>
  );
}
