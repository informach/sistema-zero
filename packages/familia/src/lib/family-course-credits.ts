import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'

type Course = FamilyAccountCourseCreditsView['courses'][number]

const dayPt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

/** O que a linha de um curso avulso diz e qual ação ela oferece. */
export type CourseCreditLine = Readonly<{
  status: string
  note: string | null
  action: 'authorize' | 'revoke' | null
  tone: 'ok' | 'neutro'
}>

export function courseCreditLine(course: Course, otherAdult: boolean): CourseCreditLine {
  const until = course.accessEndsAt ? new Date(course.accessEndsAt) : null
  const note =
    until && !Number.isNaN(until.getTime()) ? `Acesso ao curso até ${dayPt.format(until)}.` : null
  if (course.authorized)
    return { status: 'Autorizado para o outro adulto', note, action: 'revoke', tone: 'ok' }
  return {
    status: 'Sem autorização para novos pedidos',
    note,
    action: otherAdult ? 'authorize' : null,
    tone: 'neutro',
  }
}

/** Frase da recusa ao autorizar ou deixar de autorizar, pelo código do BFF. */
export function courseCreditErrorMessage(code: string | null, message: string | null): string {
  if (
    code === 'PARENT_REAUTH_REQUIRED' ||
    code === 'FAMILY_ORDER_CONFLICT' ||
    code === 'NOT_ALLOWED' ||
    code === 'COURSE_NOT_FOUND'
  )
    return message ?? 'Não foi possível mudar a autorização agora.'
  if (code === 'SESSION_CHANGED') return 'A sessão mudou em outra aba. Abra esta página de novo.'
  return 'Não foi possível mudar a autorização agora. Tente de novo em alguns minutos.'
}
