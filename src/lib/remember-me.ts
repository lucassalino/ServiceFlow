/**
 * "Manter conectado". Desmarcado: a sessão só vale até fechar o browser.
 *
 * O Supabase guarda a sessão em cookies persistentes. Para a terminar ao
 * fechar o browser, marcamos a sessão como "temporária" (localStorage) e
 * criamos um cookie de sessão (sem data de expiração), que o browser apaga
 * ao fechar. Se ao abrir a app a sessão é temporária e o cookie já não
 * existe, o browser foi fechado → terminamos a sessão.
 * (sessionStorage não serve: é por separador e terminaria a sessão ao abrir
 * a app num separador novo.)
 */
const FLAG = 'wis_session_only';
const ALIVE = 'wis_alive';

export function rememberSession(remember: boolean) {
  try {
    if (remember) {
      localStorage.removeItem(FLAG);
    } else {
      localStorage.setItem(FLAG, '1');
      document.cookie = `${ALIVE}=1; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    }
  } catch { /* storage bloqueado: fica o comportamento normal (sessão mantida) */ }
}

/** true quando a sessão era só para esta abertura do browser e ele já foi fechado. */
export function sessionExpiredByBrowserClose(): boolean {
  try {
    if (localStorage.getItem(FLAG) !== '1') return false;
    return !document.cookie.split('; ').some((c) => c.startsWith(`${ALIVE}=`));
  } catch {
    return false;
  }
}

export function clearSessionOnlyFlag() {
  try { localStorage.removeItem(FLAG); } catch { /* ignorar */ }
}
