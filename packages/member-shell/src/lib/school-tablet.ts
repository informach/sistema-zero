/**
 * Lote K (Sistema Zero Escola, 05/12/2026): o tablet da escola no Kids. Réguas puras, sem nada de
 * servidor (rodam no navegador e no BFF).
 *
 * O tablet tem cookies próprios, fora da sessão do Kids (`<base>_access`/`<base>_refresh`):
 * - `<base>_tablet`: o token do aparelho, que o Auth devolve quando um adulto da escola prepara o
 *   tablet com o código de 10 minutos (G11). Fica um ano e sobrevive ao "Sair".
 * - `<base>_escola`: o access token da sessão do crachá (claim `kids.kind = 'school'`, sem conta e
 *   sem refresh). Vence com 10 minutos parado; o tablet renova com o token do aparelho enquanto há
 *   atividade, até 4 horas. "Sair" encerra no Auth e apaga.
 * - `<base>_escola_apelido`: só para a tela, o apelido do crachá preso ao id da sessão (o token não
 *   leva nome). Sai junto com a sessão.
 *
 * Todos são HttpOnly, `SameSite=Lax` e `__Host-` em produção, como os da sessão.
 */
import { prefixedCookieName } from './cookies'

export function schoolTabletCookieNames(
  base: string,
  prod: boolean,
): { deviceCookie: string; accessCookie: string; nicknameCookie: string } {
  return {
    deviceCookie: prefixedCookieName(`${base}_tablet`, prod),
    accessCookie: prefixedCookieName(`${base}_escola`, prod),
    nicknameCookie: prefixedCookieName(`${base}_escola_apelido`, prod),
  }
}

/** O apelido do crachá no cookie da tela, preso à sessão (`<sessão>.<apelido em base64url>`). */
export function encodeSchoolNickname(sessionId: string, nickname: string): string {
  const bytes = new TextEncoder().encode(nickname.slice(0, 40))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${sessionId}.${encoded}`
}

/** O apelido, só quando o cookie é desta sessão; senão `null`. */
export function decodeSchoolNickname(raw: string | undefined, sessionId: string): string | null {
  if (!raw) return null
  const dot = raw.indexOf('.')
  if (dot < 0 || raw.slice(0, dot) !== sessionId) return null
  try {
    const base64 = raw
      .slice(dot + 1)
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
    const text = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
    return text.trim() ? text.trim().slice(0, 40) : null
  } catch {
    return null
  }
}

/** O token do aparelho como o Auth emite (43 caracteres base64url). */
export const SCHOOL_DEVICE_TOKEN = /^[A-Za-z0-9_-]{43}$/

/** O tablet como o Auth mostra (sem o id): o nome dado pela escola, o lugar e a escola. */
export interface SchoolTabletDeviceView {
  label: string
  location: string | null
  institutionName: string
}

/** O "É você?" do crachá: só o apelido, a turma e a escola. */
export interface SchoolBadgePreviewView {
  nickname: string
  className: string
  institutionName: string
}

/** Os prazos da sessão do crachá (ISO): parada e no máximo. */
export interface SchoolTabletSessionTimes {
  idleExpiresAt: string
  expiresAt: string
}

/** O que a página do tablet sabe da sessão (o perfil e os ids nunca saem do servidor). */
export interface SchoolTabletSessionView {
  sessionId: string
  /** O fim do token de agora (parado 10 minutos). */
  idleExpiresAt: string
}
