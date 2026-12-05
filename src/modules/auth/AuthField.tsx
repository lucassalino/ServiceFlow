'use client';

import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';

const ICONS = { mail: Mail, lock: Lock, user: User };

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: keyof typeof ICONS;
  error?: string;
  /** Mostra o olho para ver/ocultar (só em campos de senha). */
  toggle?: boolean;
  /** Elemento por baixo do campo, à direita (ex.: "Esqueci a senha"). */
  aside?: React.ReactNode;
}

/**
 * Campo dos ecrãs de entrada: rótulo por cima, borda fina, ícone de traço
 * fino à esquerda e, nas senhas, o olho / olho cortado à direita.
 */
export const AuthField = forwardRef<HTMLInputElement, Props>(function AuthField(
  { label, icon, error, toggle, aside, type, id, ...input },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const [shown, setShown] = useState(false);
  const Icon = ICONS[icon];

  return (
    <div className="ac-fieldset">
      <label htmlFor={fieldId} className="ac-label">{label}</label>
      <div className="ac-input" data-invalid={error ? true : undefined}>
        <Icon className="ac-input-icon" strokeWidth={1.5} aria-hidden />
        <input
          ref={ref}
          id={fieldId}
          type={toggle ? (shown ? 'text' : 'password') : type}
          aria-invalid={error ? true : undefined}
          {...input}
        />
        {toggle && (
          <button type="button" className="ac-eye" onClick={() => setShown((v) => !v)}
            aria-label={shown ? 'Ocultar senha' : 'Mostrar senha'}>
            {shown ? <EyeOff strokeWidth={1.5} /> : <Eye strokeWidth={1.5} />}
          </button>
        )}
      </div>
      {error && <p className="ac-field-error">{error}</p>}
      {aside && <div className="ac-aside">{aside}</div>}
    </div>
  );
});
