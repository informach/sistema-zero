import type {
  AdminReport,
  AdminRoom,
  AdminRoomParticipant,
  AdminRoomState,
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

/** O "jogo" da sala: o nome do projeto não viaja até o Admin; o autor diz de quem é. */
export function jogoDaSala(room: Pick<AdminRoom, 'author'>, people: MultiplayerPeople): string {
  const name = people[room.author.profileId]?.name
  return name ? `Jogo de ${name}` : 'Jogo salvo'
}

/** Busca da lista: código, motor, nome e família de quem abriu (sem acento, sem caixa). */
export function salaCombina(room: AdminRoom, people: MultiplayerPeople, busca: string): boolean {
  const termo = normalize(busca)
  if (!termo) return true
  const campos = [
    room.code,
    ENGINE_LABELS[room.engineId],
    quemAbriu(room, people),
    jogoDaSala(room, people),
  ]
  return campos.some((campo) => normalize(campo).includes(termo))
}

export function denunciaCombina(
  report: AdminReport,
  people: MultiplayerPeople,
  busca: string,
): boolean {
  const termo = normalize(busca)
  if (!termo) return true
  const campos = [report.room?.code ?? '', report.room ? quemAbriu(report.room, people) : '']
  for (const person of report.room?.participants ?? []) {
    campos.push(nameOf(people, person.profileId, ''), people[person.profileId]?.family ?? '')
    if (person.label) campos.push(person.label)
  }
  return campos.some((campo) => normalize(campo).includes(termo))
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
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
