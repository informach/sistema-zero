import {
  type GuardianHostedRoom,
  type GuardianPlayingRoom,
  type GuardianRooms,
  GuardianRoomsSchema,
} from '@sistemazero/core/multiplayer/guardian-rooms'
import {
  type HostingRights,
  type HostingRightsSource,
  isInviterFirstName,
} from '@sistemazero/core/multiplayer/hosting-rights'
import { GuardianStudioGamesSchema } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { diaPorExtenso, horaCurta } from './multiplayer-responsavel'

/**
 * "Salas de jogo de <nome>" na aba Limites e aparelhos (MP-47, pranchas Família-Salas e
 * Família-Encerrar): os endereços do BFF e as frases da tela. A tela só monta com o Multiplayer
 * aberto para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`).
 */

const BASE = '/api/multiplayer/responsavel/criancas'

export const SALAS_DE_JOGO_ROTAS = {
  salas: (profileId: string) => `${BASE}/${encodeURIComponent(profileId)}/salas`,
  encerrar: (profileId: string, roomId: string) =>
    `${BASE}/${encodeURIComponent(profileId)}/salas/${encodeURIComponent(roomId)}/encerrar`,
  tirar: (profileId: string, roomId: string) =>
    `${BASE}/${encodeURIComponent(profileId)}/salas/${encodeURIComponent(roomId)}/tirar`,
  /** Os jogos do Estúdio da criança, para o nome do jogo de cada sala. */
  jogos: (profileId: string) =>
    `/api/familia/children/${encodeURIComponent(profileId)}/studio-games`,
} as const

const FUSO = 'America/Sao_Paulo'
const diaCivil = (value: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(value)

/** "hoje às 14h10" ou "em 22 de dezembro às 14h10". */
function quando(iso: string, agora: Date): string {
  const hora = horaCurta(iso)
  return diaCivil(new Date(iso)) === diaCivil(agora)
    ? `hoje às ${hora}`
    : `em ${diaPorExtenso(iso)} às ${hora}`
}

/** As salas da criança; fora do contrato (ou de outra criança), `null`. */
export function lerSalasDeJogo(profileId: string, body: unknown): GuardianRooms | null {
  const parsed = GuardianRoomsSchema.safeParse(body)
  if (!parsed.success) return null
  return parsed.data.profileId.toLowerCase() === profileId.toLowerCase() ? parsed.data : null
}

/** O nome de cada jogo do Estúdio da criança, pelo id do projeto; fora do contrato, nada. */
export function lerNomesDosJogos(profileId: string, body: unknown): ReadonlyMap<string, string> {
  const parsed = GuardianStudioGamesSchema.safeParse(body)
  if (!parsed.success || parsed.data.profileId.toLowerCase() !== profileId.toLowerCase())
    return new Map()
  return new Map(parsed.data.items.map((item) => [item.id, item.name]))
}

/**
 * O nome do jogo da sala aberta: o de agora, da lista de jogos do Estúdio (o responsável pode ter
 * dado outro nome); sem ele, o que a sala guardou ao abrir; sem os dois, um rótulo neutro.
 */
export function nomeDaSala(
  sala: GuardianHostedRoom,
  nomes: ReadonlyMap<string, string>,
  crianca: string,
): string {
  return (
    (sala.projectId ? nomes.get(sala.projectId) : undefined) ??
    sala.title ??
    `Um jogo de ${crianca}`
  )
}

/** Os irmãos pelo perfil (em minúsculas). */
export type IrmaosPorPerfil = ReadonlyMap<string, string>
export function irmaosPorPerfil(
  irmaos: readonly { id: string; name: string }[] | undefined,
): IrmaosPorPerfil {
  return new Map((irmaos ?? []).map((irmao) => [irmao.id.toLowerCase(), irmao.name]))
}

/** "Aberta hoje às 14h10 · 3 pessoas jogando" ou "… · esperando pessoas". */
export function detalheDaSalaAberta(sala: GuardianHostedRoom, agora: Date = new Date()): string {
  const gente = sala.players >= 2 ? `${sala.players} pessoas jogando` : 'esperando pessoas'
  return `Aberta ${quando(sala.openedAt, agora)} · ${gente}`
}

/** "Abertas por Ana (2 de 3)". */
export function tituloDasAbertas(salas: GuardianRooms, crianca: string): string {
  return `Abertas por ${crianca} (${salas.hosting.rooms.length} de ${salas.hosting.limit})`
}

/**
 * Quem abriu a sala em que a criança joga: da família, o nome do irmão; de outra família, o apelido
 * público (nunca o nome).
 */
export function quemAbriu(sala: GuardianPlayingRoom, irmaos: IrmaosPorPerfil = new Map()): string {
  const irmao = sala.host.sameFamilyProfileId
    ? irmaos.get(sala.host.sameFamilyProfileId.toLowerCase())
    : undefined
  if (irmao) return irmao
  if (sala.host.label) return sala.host.label
  return sala.host.sameFamilyProfileId ? 'alguém da família' : 'outra criança'
}

/** "Na sala de Tigre Azul 12". */
export function tituloDaSalaEmQueJoga(
  sala: GuardianPlayingRoom,
  irmaos: IrmaosPorPerfil = new Map(),
): string {
  return `Na sala de ${quemAbriu(sala, irmaos)}`
}

/** "Entrou hoje às 15h20 · você aprovou o pedido". */
export function detalheDaSalaEmQueJoga(
  sala: GuardianPlayingRoom,
  agora: Date = new Date(),
): string {
  const entrou = `Entrou ${quando(sala.joinedAt, agora)}`
  const como =
    sala.entry.via === 'guardian'
      ? sala.entry.byYou
        ? 'você aprovou o pedido'
        : 'outro responsável aprovou o pedido'
      : sala.entry.via === 'trusted_link'
        ? 'amigo de jogo'
        : sala.entry.via === 'same_family'
          ? 'sala da família'
          : null
  return como ? `${entrou} · ${como}` : entrou
}

/** A frase da janela "Encerrar a sala": quantas pessoas saem e o jogo que fica guardado. */
export function fraseDoEncerrar(sala: GuardianHostedRoom, crianca: string): string {
  const saem =
    sala.players >= 2
      ? `As ${sala.players} pessoas saem da partida agora.`
      : sala.players === 1
        ? 'Quem está na sala sai da partida agora.'
        : 'A sala fecha agora.'
  return `${saem} O jogo de ${crianca} continua guardado e ${crianca} pode abrir outra sala depois.`
}

/** "31/03/2027", no fuso de São Paulo. */
function dataCompleta(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

/** "10/01", no fuso de São Paulo. */
function diaEMes(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' })
    .format(new Date(iso))
    .replace(/\s/g, '')
}

/** De onde vem o direito da criança, como o Members diz (nunca a compra nem quem pagou). */
export const ORIGEM_DO_DIREITO: Readonly<Record<HostingRightsSource, string>> = {
  'family-plan': 'pelo plano da família',
  school: 'pela escola',
  invite: 'por um convite',
  scholarship: 'pela bolsa do Sistema Zero',
  team: 'por uma liberação da equipe do Sistema Zero',
}

/**
 * "pelo plano da família", "pelo plano da família e pela escola"; sem fonte, `null`. Com o primeiro
 * nome de quem convidou (MP-47, 29/12/2026), o convite vira "pelo convite de Pedro": a forma com
 * "de" não adivinha o gênero pelo nome. Sem nome, ou com um nome fora da régua do Core (vazio, só
 * espaços, caractere de controle), fica "por um convite".
 */
export function origemDoDireito(
  sources: readonly HostingRightsSource[],
  inviterFirstName?: string | null,
): string | null {
  const nome = isInviterFirstName(inviterFirstName) ? inviterFirstName : null
  const partes = sources.map((source) =>
    source === 'invite' && nome ? `pelo convite de ${nome}` : ORIGEM_DO_DIREITO[source],
  )
  if (!partes.length) return null
  if (partes.length === 1) return partes[0] ?? null
  return `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
}

/**
 * MP-47 (28/12/2026): as frases do prazo de abrir salas, com as datas que o Members decidiu (a
 * regra da MP-11; a tela só formata, nunca calcula prazo).
 *
 * - Com o direito: "Pode abrir salas até 31/03/2027, pelo plano da família." Sem prazo, só a
 *   origem: "Pode abrir salas pelo plano da família."
 * - Depois do fim: "Salas encerradas em 10/01. Os jogos ficam guardados até 10/04." e, enquanto
 *   der, "Até 09/02, Ana ainda pode salvar mudanças nos jogos." (as carências T + 30 e T + 90).
 * - Sem fonte nenhuma, ou o Members fora do ar: nada.
 */
export function frasesDoDireito(
  rights: HostingRights | null | undefined,
  crianca: string,
  agora: Date = new Date(),
): string[] {
  if (!rights || rights.state === 'none') return []
  const origem = origemDoDireito(rights.sources, rights.inviterFirstName)
  if (rights.state === 'covered') {
    const prazo = rights.accessEnd ? `até ${dataCompleta(rights.accessEnd)}` : null
    const partes = [prazo, origem].filter((parte): parte is string => parte !== null)
    if (!partes.length) return []
    return [`Pode abrir salas ${partes.join(', ')}.`]
  }
  const agoraMs = agora.getTime()
  const guardados =
    agoraMs < Date.parse(rights.openUntil)
      ? `Os jogos ficam guardados até ${diaEMes(rights.openUntil)}.`
      : `Os jogos ficaram guardados até ${diaEMes(rights.openUntil)}.`
  const frases = [`Salas encerradas em ${diaEMes(rights.endedAt)}. ${guardados}`]
  if (agoraMs < Date.parse(rights.saveUntil))
    frases.push(
      `Até ${diaEMes(rights.saveUntil)}, ${crianca} ainda pode salvar mudanças nos jogos.`,
    )
  else if (agoraMs < Date.parse(rights.openUntil))
    frases.push(`Desde ${diaEMes(rights.saveUntil)}, os jogos abrem só para ver e baixar.`)
  if (origem) frases.push(`O direito vinha ${origem}.`)
  return frases
}
