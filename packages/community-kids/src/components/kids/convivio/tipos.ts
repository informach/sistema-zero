import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import type { MuralOrigin } from '@sistemazero/member-shell/components/mural-origin'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import type { CriacaoParaMostrar } from '@/lib/mural-criacoes'
import type { RemixLock } from '@/lib/remix-lock'
import type {
  HubChannelView,
  HubCommentView,
  HubMyThreadView,
  HubSpaceView,
  HubThreadView,
} from '@/lib/types'
import type { MuralSort } from '../mural-sort'

/** O que a página entrega ao Mural e ao Clube, nas sete faixas. */
export interface ConvivioComum {
  /** A família ligou o falar em vez de escrever. */
  voz: boolean
  /** O que o endereço pede para abrir: um jogo (`?jogo=`) ou uma publicação (`?thread=`). */
  abrir: Readonly<{ jogo?: string; thread?: string }>
}

/** O que só o Mural lê: as criações, os pedidos ao adulto e o caminho para o Clube. */
export interface ConvivioDoMural extends ConvivioComum {
  /**
   * Os jogos do Estúdio guardados na conta (nome e miniatura). `null` = esta pessoa não escolhe por
   * aqui: ela põe no Mural direto do Estúdio, sem pedir a um adulto.
   */
  criacoes: readonly CriacaoParaMostrar[] | null
  /** Os pedidos recentes; `null` = não deu para ler agora. */
  pedidos: readonly PedidoMural[] | null
  /** Os pedidos já enviados que a equipe ainda confere (o jogo não aparece no Mural). */
  comAEquipe: readonly string[]
  /** Onde as criações moram (o "Pôr no Mural" baixa o jogo de lá). */
  fonte: CreationSource
  /** O apelido público da criança. */
  autor: string | null
  /** A conta tem o Clube (o caminho para ele aparece no Mural). */
  clube: boolean
}

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

/** Só ids de verdade saem do endereço. */
export function abrirDoEndereco(params: {
  jogo?: string | string[]
  thread?: string | string[]
}): ConvivioDoMural['abrir'] {
  const id = (valor: string | string[] | undefined) =>
    typeof valor === 'string' && UUID.test(valor) ? valor : undefined
  const jogo = id(params.jogo)
  const thread = id(params.thread)
  return { ...(jogo ? { jogo } : {}), ...(thread ? { thread } : {}) }
}

export type AlvoNoHub = 'threads' | 'comments'
/** Tocar numa reação, de novo tira. `null` = quem lê não pode reagir. */
export type Reagir = ((alvo: AlvoNoHub, id: string, emoji: string, minha: boolean) => void) | null

/** O estado do espaço no hub (`KidsSpaceViewClient`), que as telas do Mural e do Clube dividem. */
export interface EstadoDoEspaco {
  context: {
    isWall: boolean
    /** Quem lê é da equipe: escolhe a faixa de cada publicação e escreve em todos os assuntos. */
    isStaff: boolean
    space: HubSpaceView
    viewerId: string
    spaceChannelIds: string[]
    onOpenThreadById: (id: string) => void
  }
  navigation: {
    channels: HubChannelView[]
    channel: HubChannelView | null
    onSelectChannel: (channel: HubChannelView) => void
  }
  discussion: {
    thread: HubThreadView | null
    comments: HubCommentView[]
    commentsHasMore: boolean
    loadingMoreComments: boolean
    onLoadMoreComments: () => void
    onBackFromThread: () => void
    onReact: Reagir
    onReport: (alvo: AlvoNoHub, id: string) => void
    /** "Fazer a minha versão"; `null` = sem o Estúdio. */
    onRemix: ((thread: HubThreadView) => void | Promise<void>) | null
    /** O jogo usa o que a pessoa ainda não tem? (`null` = pode fazer a versão dela.) */
    remixLockFor: (thread: HubThreadView) => RemixLock | null
    canReply: boolean
  }
  composer: {
    canComposeInChannel: boolean
    /** Os jogos de quem lê que estão no Mural; `null` = ainda não buscou. */
    myGames: HubMyThreadView[] | null
    onLoadMyGames: () => void
  }
  feed: {
    state: 'loading' | 'ready' | 'unavailable'
    onRetry: () => void
    threads: HubThreadView[]
    challengeThreads: HubThreadView[]
    /** O tema do mês. */
    challenge: { key: string; title: string } | null
    origin: MuralOrigin
    onOriginChange: (origin: MuralOrigin) => void
    sort: MuralSort
    onSortChange: (sort: MuralSort) => void
    /** O Arquiteto com turma da oficina ao vivo. */
    turma: boolean
    onOpenThread: (thread: HubThreadView) => void
    threadsHasMore: boolean
    loadingMoreThreads: boolean
    onLoadMoreThreads: () => void
  }
  report: {
    aberto: boolean
    /** Depois da primeira tentativa o motivo não muda mais. */
    travado: boolean
    ocupado: boolean
    foi: boolean
    falhou: boolean
    onFechar: () => void
    onEnviar: (motivo: string) => void
  }
}

/** O que uma pessoa escreveu, com o que veio junto. */
export interface MensagemNova {
  texto: string
  /** Um jogo dela no Mural. */
  playId?: string | null
  /** Os arquivos já enviados. */
  anexos?: readonly string[]
}

export interface ConversaNova extends MensagemNova {
  canal: HubChannelView
  titulo: string
  /** A equipe escolhe para qual faixa publica. */
  faixa?: AgeBand
}

/** O fim de um envio: por que não foi ou, se foi, se a equipe ainda olha antes de aparecer. */
export type Enviado = { erro: string } | { erro: null; conferindo: boolean }

/** A figura de um recado: a capa do jogo do Mural ou do curso, e o jogo para abrir, se houver. */
export interface FiguraDoRecado {
  capa: string | null
  jogar: string | null
}
