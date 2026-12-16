/** Mensagem de validação por baixo de um campo (em vez de um toast). */
export function FieldError({ message, id }: { message?: string | null; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="field-error">{message}</p>
  );
}
