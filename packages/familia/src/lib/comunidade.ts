import {
  ADULT_FORUM_REACTION_LABELS,
  type AdultForumReaction,
  isAdultForumReaction,
} from '@sistemazero/core/creations'
import { comunidadeCanalHref, conversaHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import type {
  HubChannelView,
  HubCommentView,
  HubPage,
  HubReaction,
  HubThreadPage,
  HubThreadView,
} from '@/lib/types'
import { lerConvite } from './convite-comunidade'

/**
 * A Comunidade da Mesa da família (lote 5, 16/12/2026; pranchas Comunidade e Conversa): os tipos
 * que o servidor (`server/comunidade.ts`) entrega às telas e as regras puras delas. Só tipos e
 * funções: o Client Component importa daqui sem levar nada de `server/*`.
 */

// ── As leituras ────────────────────────────────────────────────────────────────────────────

/** Os filtros da lista de conversas: Recentes (a ordem do Hub), Sem resposta e Minhas. */
export type ConversaFiltro = 'recentes' | 'sem-resposta' | 'minhas'
export const CONVERSA_FILTROS: readonly ConversaFiltro[] = ['recentes', 'sem-resposta', 'minhas']

export function filtroDaConversa(value: string | null | undefined): ConversaFiltro {
  return value === 'sem-resposta' || value === 'minhas' ? value : 'recentes'
}

/** O que o filtro pede ao Hub: `semResposta=1` e `mine=1` ("as que eu abri"). */
export function consultaDoFiltro(filtro: ConversaFiltro): Record<string, string> {
  if (filtro === 'sem-resposta') return { semResposta: '1' }
  if (filtro === 'minhas') return { mine: '1' }
  return {}
}

// A conversa leva só o filtro e a origem do convite. O canal vem da resposta do servidor.
export function abrirConversaHref(id: string, filtro: ConversaFiltro, origem?: string | null) {
  const q = new URLSearchParams()
  if (filtro !== 'recentes') q.set('filtro', filtro)
  if (origem && lerConvite(origem)) q.set('de', origem)
  return q.size ? `${conversaHref(id)}?${q}` : conversaHref(id)
}

/** O endereço da lista num canal, com o filtro e o formulário da conversa nova (`?nova=1`). */
export function conversasHref({
  canal,
  filtro = 'recentes',
  nova = false,
  origem,
}: {
  canal?: string | null
  filtro?: ConversaFiltro
  nova?: boolean
  origem?: string | null
}): string {
  const params = new URLSearchParams()
  if (canal) params.set('canal', canal)
  if (filtro !== 'recentes') params.set('filtro', filtro)
  if (nova) params.set('nova', '1')
  if (origem) params.set('de', origem)
  const query = params.toString()
  return query ? `${FAMILIA_ROUTES.comunidade}?${query}` : FAMILIA_ROUTES.comunidade
}

export { comunidadeCanalHref }

/** Respeita os atalhos do Início e prefere a conversa entre adultos aos avisos da equipe. */
export function canalInicial(canais: HubChannelView[], slug: string | null) {
  return (
    canais.find((c) => c.slug === slug) ??
    canais.find((c) => c.slug === 'dia-a-dia-em-casa' && c.postingPolicy === 'members') ??
    canais.find((c) => c.postingPolicy === 'members') ??
    canais[0] ??
    null
  )
}

/** A lista de conversas lida no servidor (`readConversas`). */
export type ConversasLeitura =
  /** O Hub negou o espaço (`space.locked`): a Comunidade faz parte da assinatura. */
  | { estado: 'fechado' }
  /** O espaço ou os canais não vieram: a página inteira diz "Não deu para ler agora". */
  | { estado: 'falhou' }
  | {
      estado: 'ok'
      /** `false` é o visitante: lê e denuncia, não publica nem reage. */
      podeInteragir: boolean
      canais: HubChannelView[]
      /** O canal aberto (o de `?canal=` ou o primeiro); `null` sem nenhum canal. */
      canal: HubChannelView | null
      filtro: ConversaFiltro
      /** A primeira página do canal; `null` sem canal. */
      conversas: Read<HubThreadPage> | null
    }

/** Uma conversa lida no servidor (`readConversa`). */
export type ConversaLeitura =
  | { estado: 'nao-existe' }
  | { estado: 'fechado' }
  | { estado: 'falhou' }
  | {
      estado: 'ok'
      conversa: HubThreadView
      /** O canal da conversa (para a migalha); `null` quando os canais não vieram. */
      canal: Pick<HubChannelView, 'slug' | 'name'> | null
      /** A primeira página das respostas, das mais antigas para as mais novas. */
      respostas: Read<HubPage<HubCommentView>>
      podeInteragir: boolean
    }

// ── Os canais ──────────────────────────────────────────────────────────────────────────────

/**
 * O que o canal mostra de novidade: o número (`unreadCount`, até 99, "99+" acima) ou, com o Hub de
 * antes (sem o número), o ponto de novidade de sempre.
 */
export function novidadesDoCanal(
  canal: Pick<HubChannelView, 'hasUnread' | 'unreadCount'>,
): { tipo: 'numero'; texto: string; total: number } | { tipo: 'ponto' } | null {
  if (typeof canal.unreadCount === 'number') {
    if (canal.unreadCount <= 0) return null
    return {
      tipo: 'numero',
      texto: canal.unreadCount >= 99 ? '99+' : String(canal.unreadCount),
      total: canal.unreadCount,
    }
  }
  return canal.hasUnread ? { tipo: 'ponto' } : null
}

/** "4 conversas novas" (o nome inteiro do número, para o leitor de tela). */
export function novidadesFaladas(total: number): string {
  if (total >= 99) return 'mais de 99 conversas novas'
  return `${total} ${total === 1 ? 'conversa nova' : 'conversas novas'}`
}

// ── A lista ────────────────────────────────────────────────────────────────────────────────

/** "Novo": a conversa aberta nas últimas 48 horas. */
export const CONVERSA_NOVA_MS = 48 * 60 * 60 * 1000

export function conversaNova(createdAt: string, now: Date = new Date()): boolean {
  const at = Date.parse(createdAt)
  if (!Number.isFinite(at)) return false
  const idade = now.getTime() - at
  return idade >= -60_000 && idade < CONVERSA_NOVA_MS
}

/** Quem escreveu, pelo apelido; a própria pessoa ganha o "você" (o `authorId` só vem dela). */
export function autoria(
  item: { authorId: string | null; authorDisplayName?: string | null },
  viewerId: string,
): { nome: string; voce: boolean } {
  const voce = Boolean(viewerId) && item.authorId === viewerId
  const apelido = item.authorDisplayName?.trim()
  return { nome: apelido || (voce ? 'Você' : 'Alguém da comunidade'), voce }
}

/** A inicial da bolinha de quem escreveu. */
export function inicial(nome: string): string {
  return nome.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?'
}

/**
 * A cor neutra da bolinha de um adulto (a nota da prancha Conversa: os adultos em cores neutras,
 * para não se confundirem com as cores das crianças). Estável pelo nome.
 */
export const TONS_DE_ADULTO = ['--parte-conta', '--pen-tinta-suave', '--pen-tinta'] as const
export function tomDoAdulto(nome: string): (typeof TONS_DE_ADULTO)[number] {
  let soma = 0
  for (const letra of nome) soma = (soma + letra.charCodeAt(0)) % 997
  return TONS_DE_ADULTO[soma % TONS_DE_ADULTO.length] as (typeof TONS_DE_ADULTO)[number]
}

export function respostasTexto(total: number): string {
  return `${total} ${total === 1 ? 'resposta' : 'respostas'}`
}

const FUSO = 'America/Sao_Paulo'
const diaCivil = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
const horaCivil = (d: Date) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: 'numeric', minute: '2-digit' }).format(d)

/** Quantos dias civis (São Paulo) separam `antes` de `agora`. */
function diasEntre(antes: Date, agora: Date): number {
  const a = Date.parse(`${diaCivil(antes)}T00:00:00Z`)
  const b = Date.parse(`${diaCivil(agora)}T00:00:00Z`)
  return Math.round((b - a) / 86_400_000)
}

/**
 * Quando foi, como a prancha escreve: "agora", "há 20 min", "há 1 hora", "hoje, 9:40", "ontem",
 * o dia da semana até seis dias atrás ("sábado") e, depois, "9 de dez." (com o ano só fora do
 * ano corrente). Dia civil de São Paulo.
 */
export function quandoFoi(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const at = date.getTime()
  if (!Number.isFinite(at)) return ''
  const minutos = Math.floor((now.getTime() - at) / 60_000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`
  if (minutos < 120) return 'há 1 hora'
  const dias = diasEntre(date, now)
  if (dias <= 0) return `hoje, ${horaCivil(date)}`
  if (dias === 1) return 'ontem'
  if (dias < 7)
    return new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'long' })
      .format(date)
      .replace('-feira', '')
  const ano = (d: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, year: 'numeric' }).format(d)
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO,
    day: 'numeric',
    month: 'short',
    ...(ano(date) === ano(now) ? {} : { year: 'numeric' }),
  }).format(date)
}

/** Junta a página nova à lista, sem repetir o que já está nela (o cursor pode devolver de novo). */
export function juntarPagina<T extends { id: string }>(
  atuais: readonly T[],
  novos: readonly T[],
): T[] {
  const vistos = new Set(atuais.map((item) => item.id))
  return [...atuais, ...novos.filter((item) => !vistos.has(item.id))]
}

// ── As reações curadas ─────────────────────────────────────────────────────────────────────

/** As do post, na ordem da prancha; nas respostas, só "Ajudou". */
export const REACOES_DO_POST: readonly AdultForumReaction[] = ['tambem-passo', 'ajudou', 'obrigado']
export const REACOES_DA_RESPOSTA: readonly AdultForumReaction[] = ['ajudou']

export function rotuloDaReacao(chave: AdultForumReaction): string {
  return ADULT_FORUM_REACTION_LABELS[chave]
}

/** A contagem e o estado de uma reação curada (a leitura do Hub só devolve as curadas). */
export function estadoDaReacao(
  reactions: readonly HubReaction[],
  chave: AdultForumReaction,
): { total: number; minha: boolean } {
  const achada = reactions.find((r) => r.emoji === chave && isAdultForumReaction(r.emoji))
  return { total: Math.max(0, achada?.count ?? 0), minha: achada?.reactedByMe ?? false }
}

/**
 * Liga ou desliga a reação NA TELA (otimista): a API devolve só `{ok}`, e reler a conversa
 * perderia as respostas já trazidas por "Ver mais".
 */
export function alternarReacao(
  reactions: readonly HubReaction[],
  emoji: string,
  eraMinha: boolean,
): HubReaction[] {
  const existente = reactions.find((r) => r.emoji === emoji)
  if (eraMinha) {
    if (!existente) return [...reactions]
    const count = existente.count - 1
    return count <= 0
      ? reactions.filter((r) => r.emoji !== emoji)
      : reactions.map((r) => (r.emoji === emoji ? { ...r, count, reactedByMe: false } : r))
  }
  return existente
    ? reactions.map((r) =>
        r.emoji === emoji ? { ...r, count: r.count + 1, reactedByMe: true } : r,
      )
    : [...reactions, { emoji, count: 1, reactedByMe: true }]
}

// ── As respostas ───────────────────────────────────────────────────────────────────────────

export type OrdemDasRespostas = 'antigas' | 'recentes'

/** A consulta da página seguinte: `after` nas mais antigas, `order=desc&before` nas recentes. */
export function consultaDasRespostas(
  ordem: OrdemDasRespostas,
  cursor: string | null,
): URLSearchParams {
  const params = new URLSearchParams({ apagadas: '1' })
  if (ordem === 'recentes') {
    params.set('order', 'desc')
    if (cursor) params.set('before', cursor)
  } else if (cursor) params.set('after', cursor)
  return params
}

/**
 * O que a tela mostra de uma resposta apagada pelo autor: só aparece ("Resposta apagada") quando
 * alguma resposta visível na lista ainda responde a ela; sem isso, some.
 */
export function respostasParaMostrar(respostas: readonly HubCommentView[]): HubCommentView[] {
  const respondidas = new Set(
    respostas.filter((r) => !r.deleted && r.replyToId).map((r) => r.replyToId as string),
  )
  return respostas.filter((r) => !r.deleted || respondidas.has(r.id))
}

/** Quantas respostas ainda faltam trazer ("Ver mais 9 respostas"); `null` quando não dá para saber. */
export function respostasQueFaltam(total: number, carregadas: number): number | null {
  const faltam = total - carregadas
  return faltam > 0 ? faltam : null
}
