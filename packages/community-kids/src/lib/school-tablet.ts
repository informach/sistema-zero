/**
 * Lote K (Sistema Zero Escola, 05/12/2026): as réguas puras do tablet da escola no Kids. Rodam no
 * navegador e no servidor, sem nada de rede.
 */
import type {
  SchoolActivityContentView,
  SchoolStudentActivityView,
} from '@sistemazero/core/institutions'
import { SCHOOL_SESSION_IDLE_MINUTES } from '@sistemazero/core/institutions'

/** Parado 10 minutos, o tablet sai sozinho (a sessão também vence no servidor). */
export const SCHOOL_TABLET_IDLE_MS = SCHOOL_SESSION_IDLE_MINUTES * 60_000
/** Aos 8 minutos parado, o tablet pergunta se a criança ainda está aí. */
export const SCHOOL_TABLET_WARN_MS = SCHOOL_TABLET_IDLE_MS - 2 * 60_000
/** Com atividade, a sessão é renovada no máximo a cada 2 minutos (cada renovação dá mais 10). */
export const SCHOOL_TABLET_RENEW_EVERY_MS = 2 * 60_000

export type SchoolIdleStep = 'exit' | 'warn' | 'renew' | 'wait'

/**
 * O que o tablet faz agora, pelo relógio: sair sozinho (10 minutos parado), avisar (8 minutos),
 * renovar a sessão (houve atividade depois da última renovação, que já tem 2 minutos) ou esperar.
 */
export function schoolIdleStep(input: {
  now: number
  lastActivity: number
  lastRenew: number
}): SchoolIdleStep {
  const idle = input.now - input.lastActivity
  if (idle >= SCHOOL_TABLET_IDLE_MS) return 'exit'
  if (idle >= SCHOOL_TABLET_WARN_MS) return 'warn'
  if (
    input.lastActivity > input.lastRenew &&
    input.now - input.lastRenew >= SCHOOL_TABLET_RENEW_EVERY_MS
  )
    return 'renew'
  return 'wait'
}

/** O nome da atividade como o aluno lê: "A Chave do Farol · aula 3: A luz do farol". */
export function schoolActivityTitle(content: SchoolActivityContentView): string {
  if (content.kind === 'biblioteca_atividade') return `${content.parentTitle} · ${content.title}`
  const aula = content.number ? `aula ${content.number}: ` : ''
  return `${content.parentTitle} · ${aula}${content.title}`
}

const SAO_PAULO = 'America/Sao_Paulo'

/** "terça, 16 de março" do dia da entrega (`AAAA-MM-DD`), no fuso de São Paulo. */
export function schoolDueDay(dueOn: string | null): string | null {
  if (!dueOn || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) return null
  const at = new Date(`${dueOn}T15:00:00.000Z`)
  if (Number.isNaN(at.getTime())) return null
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
    .format(at)
    .replace('-feira', '')
}

/** A linha de baixo do cartão: quem pediu e até quando. */
export function schoolActivityMeta(activity: SchoolStudentActivityView): string {
  const parts = [activity.teacherName ? `Professora ${activity.teacherName}` : 'Da sua professora']
  const due = schoolDueDay(activity.dueOn)
  if (due) parts.push(`até ${due}`)
  return parts.join(' · ')
}

/** A primeira letra do apelido, para o círculo (o tablet não mostra foto). */
export function nicknameInitial(nickname: string): string {
  return [...nickname.trim()][0]?.toLocaleUpperCase('pt-BR') ?? '?'
}

/** O recado de cada resposta da borda e do Auth, sempre em texto para a criança. */
/**
 * Revisão do C2: a aula da Jornada trancada pela sequência no tablet (423). O Members tira a trava
 * só quando a professora mandou esta aula ao aluno; a tela nunca diz "tente de novo".
 */
export const SCHOOL_LESSON_LOCKED_TEXT =
  'Esta aula abre depois das anteriores. Fale com a professora.'

export function schoolTabletErrorText(status: number, code?: string | null): string {
  if (code === 'SCHOOL_BADGE_INVALID')
    return 'Não achamos esse crachá neste tablet. Confira o código ou chame a professora.'
  if (code === 'SCHOOL_DEVICE_CODE_INVALID')
    return 'Esse código não vale mais. Peça um código novo para a escola.'
  if (code === 'SCHOOL_DEVICE_REQUIRED')
    return 'Este tablet precisa ser preparado de novo por um adulto da escola.'
  if (code === 'SCHOOL_SESSION_REQUIRED' || code === 'SCHOOL_SESSION_ENDED' || status === 401)
    return 'Sua vez no tablet acabou. Entre de novo com o crachá.'
  if (code === 'SESSION_CHANGED') return 'Outra pessoa entrou neste tablet. Abra a página de novo.'
  if (status === 429)
    return 'Muitas tentativas neste tablet. Espere alguns minutos e tente de novo.'
  if (status === 400) return 'Confira o que você digitou e tente de novo.'
  if (status === 404) return 'Não encontramos isso para você agora.'
  return 'Não deu certo agora. Tente de novo daqui a pouco.'
}

/** Quando o recado foi escrito: "hoje, 10:38", "ontem, 15:02" ou "20/02" (fuso de São Paulo). */
export function schoolMessageWhen(iso: string, now: Date): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const day = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: SAO_PAULO }).format(date)
  const hour = new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    hour: '2-digit',
    minute: '2-digit',
  }).format(at)
  if (day(at) === day(now)) return `hoje, ${hour}`
  if (day(at) === day(new Date(now.getTime() - 86_400_000))) return `ontem, ${hour}`
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SAO_PAULO,
    day: '2-digit',
    month: '2-digit',
  }).format(at)
}
