import type {
  AdminCapacity,
  AdminReport,
  AdminRoom,
  AdminRoomParticipant,
  AdminRoomState,
  CapacityLevel,
  CapacityRefusalCause,
  CostComponent,
} from '@sistemazero/core/multiplayer/admin-rooms'

/**
 * As frases do Admin › Conteúdo › Multiplayer (MP-48, pranchas Admin-Salas, Admin-Denuncias e
 * Admin-Uso). Puro: sem rede nem React. Os nomes reais vêm do BFF (`people`), por id.
 */

export interface MultiplayerPerson {
  name: string | null
  family: string | null
  team: boolean
}
export type MultiplayerPeople = Readonly<Record<string, MultiplayerPerson>>

export const ENGINE_LABELS: Readonly<Record<AdminRoom['engineId'], string>> = {
  'game-2d': 'Jogo 2D',
  'game-2d-advanced': 'Jogo 2D Avançado',
  'game-3d': 'Jogo 3D',
  'game-3d-advanced': 'Jogo 3D Avançado',
  'world-3d': 'Mundo 3D',
  'python-turtle': 'Python · Turtle',
  'python-pgzero': 'Python · Pygame Zero',
  'python-pygame': 'Python · pygame',
  'python-raylib-2d': 'Python · Raylib 2D',
  'python-raylib-3d': 'Python · Raylib 3D',
}

export const STATE_LABELS: Readonly<Record<AdminRoomState, string>> = {
  waiting: 'Esperando',
  playing: 'Jogando',
  recovering: 'Voltando',
}

/** Os motivos que a criança escolhe (prancha Kids-Denunciar), com o mesmo texto. */
export const REPORT_REASON_LABELS: Readonly<Record<AdminReport['reason'], string>> = {
  'unsafe-content': 'Apareceu algo que me deixou desconfortável',
  'unexpected-player': 'Tem alguém aqui que eu não conheço',
  other: 'Outra coisa',
}

const FUSO = 'America/Sao_Paulo'
const diaCivil = (value: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(value)

/** "14h32", no fuso de São Paulo. */
export function horaCurta(iso: string): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '00'
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00'
  return `${hour}h${minute}`
}

/** "há 12 min", "há 1 h", "há 3 dias" (o "agora" para menos de um minuto). */
export function haQuanto(iso: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000))
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'há 1 dia' : `há ${days} dias`
}

/** "Denúncia de hoje, 15h31" ou "Denúncia de 22/12, 15h31". */
export function quandoFoiDenunciada(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const day =
    diaCivil(date) === diaCivil(now)
      ? 'hoje'
      : new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' })
          .format(date)
          .replace(/\s/g, '')
  return `Denúncia de ${day}, ${horaCurta(iso)}`
}

/** O nome que a equipe lê; sem o Auth, um rótulo neutro. */
function nameOf(people: MultiplayerPeople, id: string, fallback: string): string {
  return people[id]?.name ?? fallback
}

/** "Ana · Família Souza", ou "Equipe · Julio Lima" na sala da equipe. */
export function quemAbriu(room: Pick<AdminRoom, 'author'>, people: MultiplayerPeople): string {
  const account = people[room.author.accountId]
  if (account?.team && room.author.profileId === room.author.accountId)
    return `Equipe · ${account.name ?? 'sem nome'}`
  const name = nameOf(people, room.author.profileId, 'Quem abriu')
  const family = people[room.author.profileId]?.family ?? account?.family
  return family ? `${name} · ${family}` : name
}

/**
 * O "jogo" da sala: o nome que a sala guardou ao abrir (o do projeto conferido). Sem nome (salas de
 * antes da MP-48, publicação), o autor diz de quem é.
 */
export function jogoDaSala(
  room: Pick<AdminRoom, 'author' | 'title'>,
  people: MultiplayerPeople,
): string {
  if (room.title) return room.title
  const name = people[room.author.profileId]?.name
  return name ? `Jogo de ${name}` : 'Jogo salvo'
}

/** "Leo · Família Souza (jogador 2)". */
export function quemDenunciou(report: AdminReport, people: MultiplayerPeople): string {
  if (!report.reporter) return 'Conta removida'
  const id = report.reporter.profileId
  const name = nameOf(people, id, 'Quem denunciou')
  const family = people[id]?.family
  const who = family ? `${name} · ${family}` : name
  return report.reporter.slot ? `${who} (jogador ${report.reporter.slot})` : who
}

/**
 * Uma pessoa na sala, como a prancha: "1 Ana (Família Souza)" ou "3 Coruja Verde 7 (criança da
 * Família Prado, entrada aprovada por Marta Prado, responsável)".
 */
export function pessoaNaSala(
  person: AdminRoomParticipant,
  authorAccountId: string,
  people: MultiplayerPeople,
): string {
  const real = people[person.profileId]
  const shown = person.label ?? real?.name ?? 'sem nome'
  const family =
    real?.family ?? (person.accountId ? (people[person.accountId]?.family ?? null) : null)
  const sameFamily = person.accountId === authorAccountId || person.entry.via === 'host'
  let detail: string | null
  if (sameFamily || person.entry.via === 'same_family') detail = family
  else if (person.audience === 'guest')
    detail = family ? `convidado da ${family}` : 'convidado de outra família'
  else {
    const whose = family ? `criança da ${family}` : 'criança de outra família'
    const guardian = person.entry.guardianAccountId
      ? people[person.entry.guardianAccountId]?.name
      : null
    detail =
      person.entry.via === 'guardian'
        ? `${whose}, entrada aprovada por ${guardian ?? 'quem é responsável'}${guardian ? ', responsável' : ''}`
        : person.entry.via === 'trusted_link'
          ? `${whose}, amiga de jogo`
          : whose
  }
  // Na prancha, a criança de outra família aparece pelo apelido e o nome real fica de fora; a
  // equipe pode precisar dele, então entra no detalhe quando difere do apelido.
  const realName = person.label && real?.name && real.name !== person.label ? real.name : null
  const parts = [realName, detail].filter(Boolean)
  return `${person.slot} ${shown}${parts.length ? ` (${parts.join(', ')})` : ''}`
}

/** "Jogando, aberta há 21 min" ou "Encerrada". */
export function estadoDaSala(room: NonNullable<AdminReport['room']>, now = new Date()): string {
  if (!room.open || !room.state) return 'Encerrada'
  return `${STATE_LABELS[room.state]}, aberta ${haQuanto(room.openedAt, now)}`
}

/** As horas com uma casa, à brasileira: "46 h", "4,5 h". */
export function horas(value: number): string {
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`
}

/**
 * MP-54: a capacidade e o custo. O aviso de cada nível diz o que fazer; nenhum fecha sala aberta.
 */
export const CAPACITY_LEVEL_TEXT: Readonly<Record<Exclude<CapacityLevel, 'normal'>, string>> = {
  investigate:
    'Passou de 70%. Confira as salas abertas, os servidores e a memória antes de chegar ao limite.',
  limit:
    'Passou de 85%. Segure a abertura de salas novas: baixe o teto ou adie a entrada de grupos.',
  expand:
    'Passou de 95%. Salas novas podem ser recusadas. Amplie a capacidade aprovada (servidor ou medição de carga nova).',
}

export const BUDGET_LEVEL_TEXT: Readonly<Record<Exclude<CapacityLevel, 'normal'>, string>> = {
  investigate: 'O mês já usou 70% do orçamento. Confira o que mais custa abaixo.',
  limit: 'O mês já usou 85% do orçamento. Segure a abertura de salas novas até rever o orçamento.',
  expand: 'O mês já usou 95% do orçamento. Aprove um orçamento maior ou reduza a capacidade.',
}

export const CAPACITY_CAUSE_LABELS: Readonly<Record<CapacityRefusalCause, string>> = {
  'global-rooms': 'Capacidade total ocupada',
  'node-rooms': 'Servidor sem lugar livre',
  'node-memory': 'Servidor sem memória livre',
  'node-draining': 'Servidor saindo do ar',
}

export const COST_COMPONENT_LABELS: Readonly<Record<CostComponent, string>> = {
  cpu: 'Processamento',
  memory: 'Memória',
  egress: 'Envio às telas',
  journal: 'Gravação das partidas',
  logs: 'Registros do serviço',
}

/** "R$ 12,34". */
export function reais(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** "45%". */
export function porcento(fraction: number): string {
  return `${Math.round(fraction * 100).toLocaleString('pt-BR')}%`
}

/** De onde vem a capacidade ativa. */
export function baseDaCapacidade(
  capacity: Pick<AdminCapacity, 'basis' | 'certifiedRooms'>,
): string {
  return capacity.basis === 'certified' && capacity.certifiedRooms
    ? `70% das ${capacity.certifiedRooms} salas da medição de carga certificada`
    : 'Teto provisório, até a medição de carga certificada'
}
