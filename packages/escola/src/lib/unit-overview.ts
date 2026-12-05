import type {
  InstitutionStatus,
  SchoolActivityView,
  SchoolChargeSpaceView,
  SchoolDeviceView,
  SchoolImplantationStepView,
  SchoolSeatsView,
  SchoolStaffRole,
} from '@sistemazero/core/institutions'
import {
  daysSince,
  formatChargeMonth,
  formatDay,
  formatMeeting,
  joinNames,
  plural,
  saoPauloDay,
} from './escola-format'
import { sectionAllowed } from './escola-menu'

/**
 * As regras da Visão da unidade (G2, G3 e G4). Puro: a página lê os dados e decide aqui o que
 * mostrar; os testes provam cada regra sem a borda.
 */

export type UnitScreen = 'passos' | 'so-professores' | 'unidade'

/**
 * A tela da unidade: em implantação (a escola está "preparando"), os primeiros passos (G2, nota do
 * canvas: "Enquanto a unidade está em implantação, esta é a Visão da unidade"); em uso sem nenhum
 * aluno nas turmas, a unidade só com professores (G4); com alunos, a visão da unidade (G3). Sem a
 * contagem dos alunos (o serviço não respondeu), a visão da unidade, com os cartões de erro.
 */
export function unitScreenOf(status: InstitutionStatus, studentsOpen: number | null): UnitScreen {
  if (status === 'preparando') return 'passos'
  if (studentsOpen === 0) return 'so-professores'
  return 'unidade'
}

export type StepState = 'done' | 'now' | 'next'

export interface ChecklistItem {
  key: string
  title: string
  detail: string
  state: StepState
  /** O selo da direita (sempre com texto). */
  status: string
  /** O caminho da área, quando a pessoa pode abrir e o passo ainda falta. */
  href: string | null
}

export interface ChecklistInput {
  role: SchoolStaffRole
  seats: SchoolSeatsView | null
  yearLabel: string | null
  teachers: { active: number; invited: number; max: number } | null
  /** As turmas ativas do ano, com quantos professores cada uma tem. */
  classes: { name: string; teachers: number }[] | null
  studentsOpen: number | null
  devices: { total: number; ready: number } | null
  teamSteps: readonly SchoolImplantationStepView[]
}

/**
 * A lista da implantação (G2): cinco passos que leem o que já foi feito (contrato, equipe, turmas,
 * alunos e tablets, nota do canvas) e, depois, os passos e os encontros que a equipe do Sistema
 * Zero registra. O primeiro passo que falta, entre os cinco, é o de agora.
 */
export function implantationChecklist(input: ChecklistInput): {
  items: ChecklistItem[]
  done: number
  total: number
} {
  const area = (path: string, section: Parameters<typeof sectionAllowed>[1]) =>
    sectionAllowed(input.role, section) ? path : null
  const auto: Omit<ChecklistItem, 'state' | 'status'>[] = []
  const doneAuto: boolean[] = []

  const seats = input.seats
  doneAuto.push(Boolean(seats))
  auto.push({
    key: 'contrato',
    title: 'Contrato aceito',
    detail: seats
      ? `${plural(seats.contracted, 'vaga', 'vagas')}${input.yearLabel ? ` para o ano letivo de ${input.yearLabel}` : ''}.`
      : 'A equipe do Sistema Zero prepara o contrato com você.',
    href: null,
  })

  const t = input.teachers
  const teachersFree = t ? Math.max(0, t.max - t.active - t.invited) : 0
  doneAuto.push(Boolean(t && t.active > 0))
  auto.push({
    key: 'equipe',
    title: 'Convidar a equipe',
    detail: t
      ? `${t.active === 1 ? '1 professor aceitou' : `${t.active} professores aceitaram`}.${t.invited ? ` ${plural(t.invited, 'convite espera', 'convites esperam')} resposta.` : ''} ${teachersFree === 0 ? 'O plano está completo.' : `Ainda ${teachersFree === 1 ? 'cabe mais 1' : `cabem mais ${teachersFree}`}.`}`
      : 'Convide a coordenação e até 4 professores.',
    href: area('/equipe', 'equipe'),
  })

  const classes = input.classes ?? []
  doneAuto.push(classes.length > 0)
  const allWithTeacher = classes.length > 0 && classes.every((c) => c.teachers > 0)
  auto.push({
    key: 'turmas',
    title: 'Criar as turmas',
    detail: classes.length
      ? `${joinNames(classes.map((c) => c.name))}${allWithTeacher ? (classes.length === 1 ? ', com professor' : ', cada uma com professor') : ''}.`
      : 'Crie as turmas do ano e escolha o professor de cada uma.',
    href: area('/turmas', 'turmas'),
  })

  const students = input.studentsOpen ?? 0
  doneAuto.push(students > 0)
  auto.push({
    key: 'alunos',
    title: 'Importar os alunos',
    detail:
      students > 0
        ? `${plural(students, 'aluno', 'alunos')} ${classes.length ? `em ${plural(classes.length, 'turma', 'turmas')}` : 'nas turmas'}, pela planilha da secretaria.`
        : 'Mande a planilha da secretaria com nome, turma, nascimento e e-mail do responsável.',
    href: area('/alunos/importar', 'alunos'),
  })

  const devices = input.devices
  doneAuto.push(Boolean(devices && devices.ready > 0))
  auto.push({
    key: 'tablets',
    title: 'Preparar os tablets da escola',
    detail: `${devices ? `${devices.ready} de ${plural(devices.total, 'tablet pronto', 'tablets prontos')}. ` : ''}Cada um leva 2 minutos, com o tablet na mão.`,
    href: area('/tablets', 'tablets'),
  })

  const firstPending = doneAuto.indexOf(false)
  const items: ChecklistItem[] = auto.map((item, index) => {
    const done = doneAuto[index] === true
    return {
      ...item,
      state: done ? 'done' : index === firstPending ? 'now' : 'next',
      status: done ? 'Feito' : index === firstPending ? 'Agora' : 'Falta',
      href: done ? null : item.href,
    }
  })

  const team = [...input.teamSteps].sort((a, b) => a.sort - b.sort)
  for (const step of team) {
    const done = step.doneAt !== null
    items.push({
      key: step.id,
      title: step.title,
      detail:
        step.detail ?? (step.kind === 'encontro' ? 'Encontro com a equipe do Sistema Zero.' : ''),
      state: done ? 'done' : 'next',
      status: done
        ? 'Feito'
        : step.scheduledAt
          ? step.kind === 'encontro'
            ? `Marcado para ${formatMeeting(step.scheduledAt)}`
            : `Até ${formatDay(step.scheduledAt)}`
          : 'A combinar',
      href: null,
    })
  }
  const done = items.filter((item) => item.state === 'done').length
  return { items, done, total: items.length }
}

/** As datas da implantação para o cartão Calendário (as que ainda não passaram primeiro). */
export function implantationCalendar(
  steps: readonly SchoolImplantationStepView[],
): { title: string; when: string }[] {
  return [...steps]
    .filter((step) => step.scheduledAt)
    .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))
    .map((step) => ({
      title: step.title,
      when:
        step.kind === 'encontro'
          ? formatMeeting(step.scheduledAt as string)
          : formatDay(step.scheduledAt as string),
    }))
}

/** O próximo encontro marcado (G4), ou `null`. */
export function nextMeeting(
  steps: readonly SchoolImplantationStepView[],
  now: Date,
): SchoolImplantationStepView | null {
  const at = now.toISOString()
  return (
    [...steps]
      .filter((s) => s.kind === 'encontro' && !s.doneAt && s.scheduledAt && s.scheduledAt >= at)
      .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))[0] ?? null
  )
}

export interface AttentionItem {
  key: string
  tag: string
  tone: 'wait' | 'run' | 'bad'
  title: string
  detail: string
  href: string
  action: string
}

/**
 * "Pede sua atenção" (G3), por regras simples (nota do canvas): o tablet parado ou vencido, os
 * alunos que esperam o acesso e, para a gestão, a cobrança vencida. Os bilhetes vencidos e o aluno
 * que saiu pedem leituras que o serviço ainda não tem (limite da A2).
 */
export function attentionItems(input: {
  role: SchoolStaffRole
  devices: readonly SchoolDeviceView[] | null
  waiting: number | null
  charges: readonly SchoolChargeSpaceView[] | null
  now: Date
}): AttentionItem[] {
  const out: AttentionItem[] = []
  const today = saoPauloDay(input.now)
  for (const charge of input.charges ?? []) {
    if (charge.status !== 'aberta' || charge.dueOn >= today) continue
    out.push({
      key: `cobranca-${charge.id}`,
      tag: 'Cobrança',
      tone: 'bad',
      title:
        charge.kind === 'implantacao'
          ? `Implantação vencida em ${formatDay(charge.dueOn)}`
          : `Cobrança de ${formatChargeMonth(charge.month, Number(today.slice(0, 4))).toLowerCase()} vencida em ${formatDay(charge.dueOn)}`,
      detail: 'Pague pelo Pix em Contrato e vagas. Dúvidas: equipe do Sistema Zero.',
      href: '/contrato',
      action: 'Ver cobrança',
    })
  }
  if (input.waiting && input.waiting > 0)
    out.push({
      key: 'alunos-esperando',
      tag: 'Alunos',
      tone: 'run',
      title:
        input.waiting === 1
          ? '1 aluno esperando o acesso'
          : `${input.waiting} alunos esperando o acesso`,
      detail: 'Já estão na turma. Abra o acesso para eles entrarem nos tablets com o crachá.',
      href: '/alunos?situacao=solicitada',
      action: 'Abrir o acesso',
    })
  for (const device of input.devices ?? []) {
    if (device.status === 'sem_uso') {
      const days = daysSince(device.lastEntryAt ?? device.createdAt, input.now)
      out.push({
        key: `tablet-${device.id}`,
        tag: 'Tablet',
        tone: 'wait',
        title: `${device.label} sem uso há ${plural(days, 'dia', 'dias')}`,
        detail: `${device.location ? `${device.location}. ` : ''}Confira se está carregado e conectado.`,
        href: '/tablets',
        action: 'Ver tablet',
      })
    } else if (device.status === 'vencido') {
      out.push({
        key: `tablet-${device.id}`,
        tag: 'Tablet',
        tone: 'wait',
        title: `${device.label} precisa ser preparado de novo`,
        detail: 'O prazo do tablet acabou. Gere um código novo em Tablets e prepare de novo.',
        href: '/tablets',
        action: 'Ver tablet',
      })
    }
  }
  return input.role === 'gestao' ? out : out.filter((item) => !item.key.startsWith('cobranca-'))
}

/** O nome da atividade em andamento na tabela das turmas ("Jornada · A Chave do Farol · aula 1"). */
export function activityLabel(activity: Pick<SchoolActivityView, 'content'>): string {
  const { content } = activity
  if (content.kind === 'jornada_aula')
    return `Jornada · ${content.parentTitle}${content.number ? ` · aula ${content.number}` : ` · ${content.title}`}`
  return content.title
}
