import {
  formatSchoolTicketCode,
  isSchoolBirthDate,
  normalizeSchoolTicketCode,
} from '@sistemazero/core/institutions'

/**
 * As réguas do bilhete da escola no navegador (lote F, F1 a F3). Puro.
 *
 * O QR do bilhete leva o código depois de `#` (`/bilhete#codigo=K7QM-4P2X`): o navegador nunca o
 * manda ao servidor. Sem a sessão, a página guarda o código só nesta aba (`sessionStorage`) até a
 * pessoa entrar; a data de nascimento nunca é guardada. Quem guarda passa o armazenamento.
 */

export const TICKET_STORAGE_KEY = 'sz:familia:bilhete'

/** O código que veio no endereço (`#codigo=`), já no formato do papel, ou `null`. */
export function ticketCodeFromHash(hash: string): string | null {
  const raw = new URLSearchParams(hash.replace(/^#/, '')).get('codigo')
  const code = normalizeSchoolTicketCode(raw)
  return code ? formatSchoolTicketCode(code) : null
}

/**
 * Revisão do lote F: guarda o código digitado (ou o do QR) só nesta aba, no formato do papel, antes
 * de a página sair para o login ou ler os filhos de novo. Nunca vai no endereço. Código fora da
 * régua ou sem armazenamento: não guarda (a pessoa digita de novo).
 */
export function keepTicketCode(storage: Pick<Storage, 'setItem'>, code: string): boolean {
  const normalized = normalizeSchoolTicketCode(code)
  if (!normalized) return false
  try {
    storage.setItem(TICKET_STORAGE_KEY, formatSchoolTicketCode(normalized))
    return true
  } catch {
    return false
  }
}

/** "14032016" ou "14/03/2016" vira "14/03/2016" enquanto a pessoa digita. */
export function maskBirthDate(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

/** "14/03/2016" vira "2016-03-14" (um dia que existe), ou `null`. */
export function birthDateIso(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim())
  if (!match) return null
  const iso = `${match[3]}-${match[2]}-${match[1]}`
  return isSchoolBirthDate(iso) ? iso : null
}

/** O que a tela diz para cada recusa do resgate ou da conferência. */
export const TICKET_ERRORS: Record<string, string> = {
  SCHOOL_TICKET_INVALID: 'O código e a data de nascimento não conferem. Confira o bilhete.',
  SCHOOL_TICKET_LOCKED:
    'Este bilhete foi travado depois de muitas tentativas. Peça um novo bilhete à secretaria da escola.',
  SCHOOL_TICKET_USED: 'Este bilhete já foi usado. Fale com a secretaria da escola.',
  SCHOOL_LINK_CONFLICT: 'Este perfil já está nesta escola com outro bilhete. Escolha outro perfil.',
  SCHOOL_LINK_PROFILE_UNAVAILABLE:
    'Não foi possível usar este perfil. Escolha outro perfil da sua família.',
  SCHOOL_PROVISIONAL_HAS_WORK:
    'O perfil da escola já tem atividades feitas na escola. Para não perder nada, use o perfil da escola.',
  // Lote M (a junção ligada): o perfil da família não pode receber o da escola (o nascimento
  // diferente vem com a frase do Auth, que diz o que corrigir) ou já há uma junção em andamento.
  PROFILE_MERGE_NOT_ALLOWED:
    'Não foi possível juntar o perfil da escola com este perfil. Confira se é o perfil da mesma criança.',
  PROFILE_MERGE_CONFLICT:
    'Já existe uma junção em andamento para um destes perfis. Espere ela terminar e tente de novo.',
  SCHOOL_ACCESS_UNAVAILABLE: 'Não foi possível conferir o acesso agora. Tente novamente.',
  TOO_MANY_REQUESTS: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  FORBIDDEN: 'Use o bilhete na sua conta do Família.',
  IMPERSONATION_FORBIDDEN:
    'O bilhete é usado na própria conta do responsável, sem sessão de suporte.',
  PARENT_SESSION_REQUIRED: 'Use o bilhete na sua conta do Família.',
  SESSION_CHANGED: 'Você entrou com outra conta em outra aba. Abra esta página de novo.',
  INVALID_INPUT: 'Confira o código e a data de nascimento.',
}

/**
 * Lote M: as recusas da junção trazem a frase do Auth, escrita para a tela (o nascimento diferente
 * diz o que corrigir). Só para estes códigos a frase do servidor vence a da tabela.
 */
const SERVER_MESSAGE_CODES = new Set(['PROFILE_MERGE_NOT_ALLOWED', 'PROFILE_MERGE_CONFLICT'])

export function ticketErrorText(code: string, message?: string | null): string {
  const fromServer = message?.trim()
  if (SERVER_MESSAGE_CODES.has(code) && fromServer) return fromServer
  return TICKET_ERRORS[code] ?? 'Não deu para continuar agora. Tente de novo em instantes.'
}

/** Um perfil da família que a escola pode usar (o adulto organiza as atividades dele). */
export interface TicketProfileOption {
  id: string
  /** O nome que a família deu ao perfil. */
  name: string
  /** O apelido público, quando há ("Raio Azul"). */
  nickname: string | null
  /** A idade de hoje, quando a família informou o nascimento. */
  age: number | null
  /** O nascimento (`AAAA-MM-DD`) que a família informou, ou `null`. */
  birthDate: string | null
}

/**
 * Os perfis com o mesmo nascimento do bilhete primeiro (o sinal mais forte de ser a mesma criança),
 * depois os outros, na ordem da família. Nada se junta sozinho: a família escolhe.
 */
export function orderProfileOptions(
  options: readonly TicketProfileOption[],
  birthDate: string,
): (TicketProfileOption & { sameBirthDate: boolean })[] {
  return options
    .map((option) => ({ ...option, sameBirthDate: option.birthDate === birthDate }))
    .sort((a, b) => Number(b.sameBirthDate) - Number(a.sameBirthDate))
}
