'use client';

import { FieldError } from '@/components/FieldError';
import { reportError } from '@/stores/errorDialogStore';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errs, setErrs] = useState<{ pw?: string; pw2?: string }>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: { pw?: string; pw2?: string } = {};
    if (password.length < 8) errs.pw = 'A palavra-passe deve ter pelo menos 8 caracteres';
    else if (password !== confirm) errs.pw2 = 'As palavras-passe não coincidem';
    setErrs(errs);
    if (errs.pw || errs.pw2) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) { reportError(error, 'Não foi possível definir a palavra-passe.'); return; }
      window.location.href = '/';
    } catch (e) {
      reportError(e, 'Não foi possível definir a palavra-passe.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-bg">
      <div className="w-full max-w-[380px]">
        <div className="auth-glass">
          <div className="text-center mb-6">
            <div className="inline-flex h-12 w-12 rounded-xl items-center justify-center mb-3"
              style={{ background: 'linear-gradient(135deg, #0D3B66 0%, #0F5C6E 100%)', border: '1px solid rgba(255,255,255,0.12)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/wis-symbol-white.svg" alt="WIS" style={{ width: '1.9rem', height: 'auto' }} />
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">Define a tua password</h1>
            <p className="text-[13px] text-white/40 mt-1">
              Cria uma password para acederes à app.
            </p>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pw">Palavra-passe</Label>
              <Input id="pw" type="password" placeholder="••••••••" autoComplete="new-password"
                value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errs.pw || undefined} />
              <FieldError message={errs.pw} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pw2">Confirmar palavra-passe</Label>
              <Input id="pw2" type="password" placeholder="••••••••" autoComplete="new-password"
                value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!errs.pw2 || undefined} />
              <FieldError message={errs.pw2} />
            </div>
            <Button type="submit" disabled={loading} className="w-full mt-1">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Definir password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
