import type {
  ParentChildSchoolView,
  SchoolAiChatReason,
  SchoolFamilyActivityView,
  SchoolFamilyChildView,
  SchoolFamilyEnrollmentView,
  SchoolMessageView,
} from '@sistemazero/core/institutions'

/**
 * As frases da escola do filho no Família (lote F, telas F1 a F7 do canvas). Puro: roda no servidor,
 * no navegador e nos testes. Estado sempre com texto; nenhuma frase diz o que o sistema não sabe.
 */

/** Os recados de uma atividade da escola, como a família lê (só leitura). */
export interface ChildSchoolThread {
  institutionName: string
  className: string
  activityId: string
  activityTitle: string
  messages: SchoolMessageView[]
}

/** O primeiro nome ("Theo Almeida Costa" vira "Theo"). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

/** A matrícula que aparece no selo e no cabeçalho (a primeira; quase sempre a única). */
export function mainEnrollment(
  school: SchoolFamilyChildView | null | undefined,
): SchoolFamilyEnrollmentView | null {
  return school?.enrollments[0] ?? null
}

/** "Escola Ipê Amarelo · 5º ano B". */
export function schoolBadgeText(enrollment: SchoolFamilyEnrollmentView): string {
  return `${enrollment.institutionName} · ${enrollment.className}`
}

/** "professora Paula", "professoras Paula e Ana" (os primeiros nomes de quem dá aula). */
export function teacherLine(names: readonly string[]): string | null {
  const first = [...new Set(names.map(firstName).filter(Boolean))]
  if (first.length === 0) return null
  if (first.length === 1) return `professora ${first[0]}`
  return `professoras ${first.slice(0, -1).join(', ')} e ${first.at(-1)}`
}

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** O dia civil de São Paulo de um instante ("2027-02-02"). */
function saoPauloDay(iso: string): { year: number; month: number; day: number } | null {
  const at = new Date(iso)
  if (!Number.isFinite(at.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day') }
}

/** "matrícula ativa desde 2 de fevereiro" (o ano só quando não é o de agora). */
export function activeSinceLine(iso: string | null, now = new Date()): string | null {
  if (!iso) return null
  const day = saoPauloDay(iso)
  const today = saoPauloDay(now.toISOString())
  if (!day || !today) return null
  const year = day.year === today.year ? '' : ` de ${day.year}`
  return `matrícula ativa desde ${day.day} de ${MONTHS[day.month - 1]}${year}`
}

/** "16/03" de um dia `AAAA-MM-DD`. */
function shortDay(day: string): string {
  const [, month, date] = day.split('-')
  return `${date}/${month}`
}

/** "16/03" de um instante (o dia de São Paulo). */
function shortInstant(iso: string): string | null {
  const day = saoPauloDay(iso)
  if (!day) return null
  return `${String(day.day).padStart(2, '0')}/${String(day.month).padStart(2, '0')}`
}

/** O cabeçalho da aba Escola: escola, turma, quem dá aula e desde quando. */
export function enrollmentLine(enrollment: SchoolFamilyEnrollmentView, now = new Date()): string {
  return [
    enrollment.institutionName,
    enrollment.className,
    teacherLine(enrollment.teacherNames),
    activeSinceLine(enrollment.activeSince, now),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** "A Chave do Farol · aula 3: A luz do farol" ou "Biblioteca Escolar · Pizzaria das frações". */
export function activityTitle(activity: SchoolFamilyActivityView): string {
  if (activity.kind === 'jornada_aula')
    return activity.number
      ? `${activity.parentTitle} · aula ${activity.number}: ${activity.title}`
      : `${activity.parentTitle} · ${activity.title}`
  return `${activity.parentTitle} · ${activity.title}`
}

/** A situação da atividade da escola, sempre em texto. Não diz o que o filho fez (a escola mostra). */
export function activityState(activity: SchoolFamilyActivityView): {
  label: string
  tone: 'run' | 'done'
  detail: string
} {
  if (activity.status === 'encerrada') {
    const ended = activity.endedAt ? shortInstant(activity.endedAt) : null
    return {
      label: 'Encerrada',
      tone: 'done',
      detail: ended ? `Encerrada em ${ended}` : 'Encerrada pela professora',
    }
  }
  const detail = [
    activity.dueOn ? `Até ${shortDay(activity.dueOn)}` : 'Sem prazo',
    activity.mayContinueAtHome ? 'pode continuar em casa' : 'feita na escola',
  ].join(' · ')
  return { label: 'Aberta', tone: 'run', detail }
}

/**
 * Por que a escola desligou a conversa com o Zappy, dito aos pais. São os mesmos motivos de
 * `SCHOOL_AI_CHAT_REASON_LABELS` (core), que falam com a criança; aqui a frase fala com o adulto.
 */
export function schoolZappyParentLine(reason: SchoolAiChatReason | null, name: string): string {
  switch (reason) {
    case 'faixa':
      return `Na faixa de ${name}, a regra da escola deixa a conversa com o Zappy desligada, também em casa.`
    case 'aula':
      return `A escola liga a conversa com o Zappy só durante a aula, quando a professora abre. Fora dela, fica desligada, também em casa.`
    case 'turma':
      return `A turma de ${name} está com a conversa com o Zappy desligada pela escola, também em casa.`
    case 'indisponivel':
      return 'Não deu para conferir a regra da escola agora. Até conferir, a conversa com o Zappy fica desligada.'
    default:
      return `A escola deixa a conversa com o Zappy como vocês escolherem.`
  }
}

/** A escola desligou a conversa com o Zappy agora? */
export function schoolTurnsZappyOff(school: ParentChildSchoolView | null | undefined): boolean {
  return school?.aiChat === false
}

/**
 * Revisão do lote F: a regra da escola não deu para conferir agora (a regra da turma ou a própria
 * vaga, `seatUnavailable`). A conversa fica desligada até conferir, mas a tela não diz que foi a
 * escola que desligou nem que a escola não desliga.
 */
export function schoolZappyUnconfirmed(school: ParentChildSchoolView | null | undefined): boolean {
  return school?.reason === 'indisponivel'
}
