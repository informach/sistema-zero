import {
  type ResolvedTeamOwner,
  resolveTeamOwner,
  TEAM_QUEUE_LABELS,
  type TeamAbsenceView,
  type TeamAssignmentView,
  type TeamDeadlineState,
  type TeamQueueKey,
  type TeamQueueView,
  teamDeadlineState,
  teamItemDeadline,
} from '@sistemazero/core/team-operations'
import { saoPauloDayKey } from '@sistemazero/core/time'

/**
 * A Caixa única da equipe (proposta de melhoria do admin, 03/12/2026): as filas que já existem
 * (projetos, recados, Atendimento, comunidade e casos protegidos) numa lista só, com dono,
 * substituto e prazo por fila. Regras puras: o BFF busca as fontes e chama `buildCaixa`; a tela
 * só filtra e mostra.
 */

export type CaixaAudience = 'kids' | 'adult'

/** De onde o item veio (a fonte que continua sendo o lugar de agir). */
export type CaixaOrigin =
  | 'estudio'
  | 'maestria'
  | 'lenda'
  | 'recado'
  | 'duvida'
  | 'atendimento'
  | 'aprovacao'
  | 'recurso'
  | 'protegido'

export const CAIXA_ORIGIN_LABELS: Record<CaixaOrigin, string> = {
  estudio: 'Projeto',
  maestria: 'Maestria',
  lenda: 'Projeto da Lenda',
  recado: 'Recado',
  duvida: 'Dúvidas da aula',
  atendimento: 'Atendimento',
  aprovacao: 'Para aprovar',
  recurso: 'Pedido de revisão',
  protegido: 'Caso protegido',
}

/** Um item cru, como cada fonte o descreve, antes de dono e prazo. */
export interface CaixaSourceItem {
  key: string
  queue: TeamQueueKey
  origin: CaixaOrigin
  title: string
  /** Quem enviou (nome da criança ou do adulto), quando a fonte sabe. */
  who: string | null
  audience: CaixaAudience | null
  /** Quando o item passou a esperar a equipe (a última mensagem de quem aprende, o envio…). */
  openedAt: string
  /** O prazo da própria fonte, quando ela tem um (o Atendimento tem SLA por prioridade). */
  sourceDeadline?: string | null
  /** Onde agir. `external` abre em outra aba (o app de atendimento). */
  href: string
  external?: boolean
  /** A conta responsável, para "Abrir a família". */
  accountId?: string | null
  /** O e-mail de quem pediu (chamado do Atendimento), para achar a família. */
  email?: string | null
}

export type CaixaSourceState = 'ok' | 'error'

export interface CaixaSourceResult {
  id: string
  label: string
  queue: TeamQueueKey
  state: CaixaSourceState
  items: CaixaSourceItem[]
  /** O total da fonte quando ela informa (a lista pode trazer só os primeiros). */
  total: number | null
  /**
   * A fonte devolveu o máximo da página e não informou o total: pode haver mais. A fila mostra
   * o número com "+" em vez de fingir que é exato.
   */
  capped?: boolean
}

export interface CaixaItem extends CaixaSourceItem {
  originLabel: string
  queueLabel: string
  deadline: string
  deadlineState: TeamDeadlineState
  owner: ResolvedTeamOwner
}

export interface CaixaQueueSummary {
  key: TeamQueueKey
  label: string
  count: number
  /** Alguma fonte desta fila não respondeu ou veio cheia sem total: o número pode estar baixo. */
  partial: boolean
  owner: TeamQueueView['owner']
  substitute: TeamQueueView['substitute']
}

export interface CaixaView {
  items: CaixaItem[]
  queues: CaixaQueueSummary[]
  sources: { id: string; label: string; queue: TeamQueueKey; state: CaixaSourceState }[]
  /** O total da Caixa (soma das filas, contando além dos itens listados quando a fonte informa). */
  total: number
  /** Alguma fila tem número que pode estar baixo (fonte fora ou lista cheia sem total). */
  totalPartial: boolean
  generatedAt: string
}

/** O que o BFF devolve à tela (a Caixa mais o resumo da ajuda e o aviso da configuração). */
export interface CaixaResponse extends CaixaView {
  /**
   * Pedidos de ajuda das crianças aguardando a equipe: só contagem e idade (P1-14, sem texto
   * nem família). Eles já estão na fila de Recados; a linha só diz quantos são ajuda.
   */
  help: { awaitingTeam: number; oldestAt: string | null } | null
  /** A configuração das filas, as ausências ou as passagens não responderam por inteiro. */
  teamConfigPartial: boolean
}

const ORDER: Record<TeamDeadlineState, number> = {
  vencido: 0,
  hoje: 1,
  amanha: 2,
  semana: 3,
  depois: 4,
}

/**
 * Monta a Caixa: aplica a cada item o prazo (o da fonte ou o da fila) e quem cuida dele hoje
 * (passagem, dono, cobertura, substituto), conta por fila e ordena pelo prazo, os vencidos
 * primeiro. Filas que o papel não vê (casos protegidos para a equipe comum) simplesmente não
 * vêm nas fontes.
 */
export function buildCaixa(input: {
  sources: readonly CaixaSourceResult[]
  queues: readonly TeamQueueView[]
  absences: readonly TeamAbsenceView[]
  assignments: readonly TeamAssignmentView[]
  now: Date
  /** Quem saiu do cadastro da equipe: não recebe item (cai no próximo da régua). */
  inactive?: ReadonlySet<string>
  /** Obrigatório no BFF produtivo; falha nunca cai na resolução local sem autoridade. */
  qualifiedOwners?: ReadonlyMap<string, ResolvedTeamOwner>
  requireQualifiedOwners?: boolean
  hiddenItems?: ReadonlySet<string>
}): CaixaView {
  const { now } = input
  const day = saoPauloDayKey(now)
  const queueOf = new Map(input.queues.map((queue) => [queue.key, queue]))
  const assignmentOf = new Map(input.assignments.map((entry) => [entry.itemKey, entry]))
  const items: CaixaItem[] = []
  const seen = new Set<string>()
  for (const source of input.sources) {
    for (const raw of source.items) {
      if (input.hiddenItems?.has(raw.key)) continue
      if (seen.has(raw.key)) continue
      seen.add(raw.key)
      const queue = queueOf.get(raw.queue)
      const openedAt = new Date(raw.openedAt)
      const deadline = raw.sourceDeadline
        ? new Date(raw.sourceDeadline)
        : teamItemDeadline(openedAt, queue?.deadlineHours ?? 24)
      items.push({
        ...raw,
        originLabel: CAIXA_ORIGIN_LABELS[raw.origin],
        queueLabel: TEAM_QUEUE_LABELS[raw.queue],
        deadline: deadline.toISOString(),
        deadlineState: teamDeadlineState(deadline, now),
        owner:
          input.qualifiedOwners?.get(raw.key) ??
          (input.requireQualifiedOwners
            ? { person: null, reason: 'unavailable', absent: null }
            : resolveTeamOwner({
                queue: { owner: queue?.owner ?? null, substitute: queue?.substitute ?? null },
                absences: input.absences,
                day,
                assignment: assignmentOf.get(raw.key) ?? null,
                openedAt,
                inactive: input.inactive,
              })),
      })
    }
  }
  items.sort(
    (a, b) =>
      ORDER[a.deadlineState] - ORDER[b.deadlineState] || a.deadline.localeCompare(b.deadline),
  )
  const queueKeys = [...new Set(input.sources.map((source) => source.queue))]
  const queues: CaixaQueueSummary[] = queueKeys.map((key) => {
    const own = input.sources.filter((source) => source.queue === key)
    const config = queueOf.get(key)
    return {
      key,
      label: TEAM_QUEUE_LABELS[key],
      count: own.reduce((sum, source) => sum + Math.max(source.total ?? 0, source.items.length), 0),
      partial: own.some((source) => source.state === 'error' || source.capped === true),
      owner: config?.owner ?? null,
      substitute: config?.substitute ?? null,
    }
  })
  return {
    items,
    queues,
    sources: input.sources.map(({ id, label, queue, state }) => ({ id, label, queue, state })),
    total: queues.reduce((sum, queue) => sum + queue.count, 0),
    totalPartial: queues.some((queue) => queue.partial),
    generatedAt: now.toISOString(),
  }
}

export type CaixaOwnerFilter = 'todos' | 'meus' | 'sem_dono'
export type CaixaAudienceFilter = 'tudo' | CaixaAudience
export type CaixaDeadlineFilter = 'todos' | 'vencido' | 'hoje' | 'amanha' | 'semana'

export interface CaixaFilters {
  queue: TeamQueueKey | 'tudo'
  owner: CaixaOwnerFilter
  audience: CaixaAudienceFilter
  deadline: CaixaDeadlineFilter
}

/**
 * Filtra os itens. O público só esconde itens de outra comunidade: itens sem comunidade (um
 * chamado do Atendimento) aparecem nos dois. "Nesta semana" inclui o que vence hoje e amanhã.
 */
export function filterCaixa(
  items: readonly CaixaItem[],
  filters: CaixaFilters,
  currentUserId: string,
): CaixaItem[] {
  return items.filter((item) => {
    if (filters.queue !== 'tudo' && item.queue !== filters.queue) return false
    if (filters.owner === 'meus' && item.owner.person?.userId !== currentUserId) return false
    if (filters.owner === 'sem_dono' && item.owner.reason !== 'sem_dono') return false
    if (filters.audience !== 'tudo' && item.audience && item.audience !== filters.audience)
      return false
    if (filters.deadline === 'todos') return true
    if (filters.deadline === 'semana')
      return ['vencido', 'hoje', 'amanha', 'semana'].includes(item.deadlineState)
    return item.deadlineState === filters.deadline
  })
}

/** Como a tela diz quem cuida do item. */
export function ownerLabel(owner: ResolvedTeamOwner): string {
  if (owner.reason === 'unavailable') return 'Responsável não conferido'
  if (!owner.person) return owner.absent ? `Sem dono (${owner.absent.name} fora)` : 'Sem dono'
  if (owner.reason === 'cobertura' && owner.absent)
    return `${owner.person.name}, cobrindo ${owner.absent.name}`
  if (owner.reason === 'substituto')
    return owner.absent
      ? `${owner.person.name}, substituindo ${owner.absent.name}`
      : `${owner.person.name} (substituto)`
  if (owner.reason === 'passado') return `${owner.person.name} (passado)`
  return owner.person.name
}
