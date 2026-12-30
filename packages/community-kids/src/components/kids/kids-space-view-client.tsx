'use client'

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { PaginaChegando } from '@/components/kids/moldura/pagina-chegando'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { type RemixLock, type RemixTier, remixLockOf } from '@/lib/remix-lock'
import type {
  HubChannelView,
  HubCommentView,
  HubMyThreadView,
  HubPage,
  HubSpaceView,
  HubThreadView,
} from '@/lib/types'
import { Espaco } from './convivio/espaco'
import type { ConvivioComum, ConvivioDoMural, EstadoDoEspaco } from './convivio/tipos'
import { useCrianca, useFaixa } from './moldura/faixa'
import { canaisVisiveis, pickInitialChannel } from './space-channel'
import { useKidsSpaceReport } from './use-kids-space-report'
import { useKidsStudioRemix } from './use-kids-studio-remix'
import { useSpaceReactions } from './use-space-reactions'
import { useMuralFilters, useThreadPages } from './use-thread-pages'

/** Modo de apresentação: fórum (Clube — conversa) ou vitrine (Mural — cards de projeto). */
export type SpaceViewMode = 'forum' | 'wall'

/**
 * Capacidade de remix do VIEWER (posse do Estúdio + rank já resolvidos no servidor):
 * `pro` = pode abrir projeto do modo Código (Lenda/equipe); `allowedExtensions` = a
 * allowlist acumulada do degrau. `null` na prop = sem remix (sem posse, Faísca ou
 * rank indisponível) — o botão nem renderiza.
 */
export type { RemixTier } from '@/lib/remix-lock'

// Slugs/ids vêm do servidor (slug/UUID), mas codificamos por consistência/segurança.
const enc = encodeURIComponent

export function KidsSpaceViewClient({
  slug,
  viewerId,
  mode = 'forum',
  isStaff = false,
  podeVerFotos = false,
  lockedView,
  remixTier = null,
  challenge = null,
  turma = false,
  parentOffView,
  convivio,
}: {
  slug: string
  viewerId: string
  mode?: SpaceViewMode
  /** Viewer é da EQUIPE (superadmin/admin/staff) → pode escrever nos canais `staff_only`. */
  isStaff?: boolean
  podeVerFotos?: boolean
  /**
   * O que a pessoa pode copiar para o Estúdio dela ("Fazer a minha versão"). `null` = sem o Estúdio:
   * o botão nem aparece. Quando o jogo usa o que ela ainda não tem, o botão fica com o cadeado (a
   * checagem de verdade roda sobre o jogo baixado).
   */
  remixTier?: RemixTier | null
  /** O tema do mês: os jogos dele ganham uma parte própria no alto do Mural. */
  challenge?: { key: string; title: string } | null
  turma?: boolean // Arquiteto com turma da oficina: o Mural começa em "Minha turma".
  /**
   * A tela de "sem acesso" (`MuralFechado`, `ClubeFechado`), quando o servidor vem BLOQUEADO (teaser
   * do hub). O ACESSO é decidido SÓ pelo "Quem vê" do hub: isto é só a apresentação.
   */
  lockedView: ReactNode
  /** A tela do Clube desligado pela família (`lockReason: 'parent'`). Vence o `lockedView`. */
  parentOffView?: ReactNode
  /** O que a página leu no servidor para o Mural ou para o Clube. */
  convivio: ConvivioComum | ConvivioDoMural
}) {
  const isWall = mode === 'wall'
  const faixa = useFaixa()
  const crianca = useCrianca()
  const [space, setSpace] = useState<HubSpaceView | null>(null)
  const [channels, setChannels] = useState<HubChannelView[]>([])
  const [channel, setChannel] = useState<HubChannelView | null>(null)
  // Prateleira do Desafio do mês: busca DEDICADA (`?challenge=<key>`) → TODAS as
  // entradas do mês, independente da paginação da grade. Best-effort (falha/vazio →
  // cai no filtro client-side das threads já carregadas).
  const [challengeThreads, setChallengeThreads] = useState<HubThreadView[]>([])
  const [thread, setThread] = useState<HubThreadView | null>(null)
  const [comments, setComments] = useState<HubCommentView[]>([])
  const [loading, setLoading] = useState(true)
  const [feedState, setFeedState] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [unavailable, setUnavailable] = useState(false)
  // Sem acesso (403): servidor sem teaser → o hub 403a em vez de devolver o teaser
  // `locked`. Tratamos como bloqueado (tela "ainda não liberado"), não como erro.
  const [forbidden, setForbidden] = useState(false)
  // Bump p/ re-rodar a carga do espaço (retry da tela de indisponível).
  const [reloadNonce, setReloadNonce] = useState(0)

  // Os jogos de quem lê que estão no Mural, para ir junto numa conversa: só quando a tela pede.
  const [myGames, setMyGames] = useState<HubMyThreadView[] | null>(null)

  const filters = useMuralFilters(turma, crianca ? 'recent' : 'activity')
  const { sort, origin } = filters
  // A lista de tópicos: cada recarga (canal, filtro) é uma VEZ nova (ver `useThreadPages`).
  const audienceChanged = useCallback(() => {
    setThread(null)
    setComments([])
    setChallengeThreads([])
    setMyGames(null)
    setChannel(null)
    setSpace(null)
    setLoading(true)
    setReloadNonce((value) => value + 1)
  }, [])
  // O cartão do Construtor e do Inventor traz o primeiro comentário.
  const primeiroComentario = isWall && (faixa === 'construtor' || faixa === 'inventor')
  const threadPages = useThreadPages(
    channel?.id ?? null,
    sort,
    audienceChanged,
    primeiroComentario,
    origin,
  )
  const {
    threads,
    restart: restartThreads,
    isTurn,
    showFirstPage,
    firstPageQuery,
    patch: patchThread,
  } = threadPages
  const [commentsCursor, setCommentsCursor] = useState<string | null>(null)
  const [commentsHasMore, setCommentsHasMore] = useState(false)
  const [loadingMoreComments, setLoadingMoreComments] = useState(false)

  const { onReport, report } = useKidsSpaceReport()

  const commentRequestRef = useRef(0)

  // Limpa a conversa junto da escolha do canal: um efeito passivo pode rodar depois do clique.
  const selectChannel = useCallback((next: HubChannelView | null) => {
    setThread(null)
    setChannel(next)
  }, [])

  const canRemix =
    remixTier !== null &&
    space?.canInteract === true &&
    !space.locked &&
    !forbidden &&
    !unavailable &&
    !loading

  // Selo do card: o `studioMeta` do post (snapshot no publish) diz as ferramentas do jogo,
  // e as ferramentas vêm dos CURSOS concluídos (não de um nível), então o selo só diz que
  // falta ferramenta. É só APRESENTAÇÃO: a checagem do clique roda sobre o snapshot baixado.
  const remixLockFor = useCallback(
    (t: HubThreadView): RemixLock | null =>
      canRemix && remixTier !== null && t.studioMeta ? remixLockOf(remixTier, t.studioMeta) : null,
    [remixTier, canRemix],
  )

  // Remix ("Fazer a minha versão"): importa a versão preparada para o perfil atual
  // como novo projeto no Estúdio, sem alterar a publicação de origem.
  const handleRemix = useKidsStudioRemix({ viewerId, slug, remixTier, canRemix })

  // biome-ignore lint/correctness/useExhaustiveDependencies: `reloadNonce` é só o gatilho do retry — bump força a re-carga sem ser lido no corpo.
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        setUnavailable(false)
        setForbidden(false)
        const sp = await apiGet<HubSpaceView>(`/api/hub/spaces/${enc(slug)}`)
        if (!alive) return
        setSpace(sp)
        // Bloqueado (sem acesso): mostra o recado e NÃO carrega os canais (o backend
        // recusa /channels em 403 — backstop à prova de vazamento).
        if (sp.locked) return
        const ch = await apiGet<{ items: HubChannelView[] }>(
          `/api/hub/spaces/${enc(slug)}/channels`,
        )
        if (!alive) return
        const visiveis = canaisVisiveis(ch.items, slug, podeVerFotos)
        setChannels(visiveis)
        selectChannel(pickInitialChannel(visiveis, mode))
      } catch (err) {
        if (!alive) return
        const e = err as ApiError
        if (e.code === 'ACCESS_UNAVAILABLE' || e.status === 503) {
          setUnavailable(true)
          return
        }
        // SEM ACESSO (403): o servidor existe mas a criança não tem o produto. Mostra a
        // tela "ainda não liberado" (lockedView), NÃO um toast de erro. Acontece quando o
        // servidor está SEM teaser (o hub 403a em vez de devolver o teaser `locked`) — ex.:
        // servidor criado pelo admin (teaserWhenLocked nasce false). Os servidores kids são
        // itens FIXOS do menu, então não há existência a esconder.
        if (e.code === 'ACCESS_DENIED' || e.status === 403) {
          setForbidden(true)
          return
        }
        // A página de erro já traz a explicação e as duas saídas.
        setUnavailable(true)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [slug, mode, reloadNonce, selectChannel, podeVerFotos])

  // Retry da tela de indisponível: re-roda a carga (volta ao skeleton e refaz o
  // fetch). `router.refresh()` não serviria — preserva o estado deste client.
  const retryLoad = useCallback(() => {
    setUnavailable(false)
    setLoading(true)
    setReloadNonce((n) => n + 1)
  }, [])

  // A lista do Hub traz as novidades da faixa ativa. Uma nova leitura dessa lista
  // ganha objetos próprios, mesmo se o canal reaparecer com o mesmo id.
  const leituras = useRef(new WeakSet<HubChannelView>())
  const marcarLido = useCallback(async (canal: HubChannelView) => {
    if (!canal.hasUnread || leituras.current.has(canal)) return
    leituras.current.add(canal)
    try {
      await apiSend(`/api/hub/channels/${enc(canal.id)}/seen`, 'POST', {})
      setChannels((lista) =>
        lista.map((item) =>
          item === canal ? { ...item, hasUnread: false, unreadCount: 0 } : item,
        ),
      )
    } catch {
      // Manter o aviso. Uma nova abertura pode confirmar, sem repetir a escrita em segundo plano.
      leituras.current.delete(canal)
    }
  }, [])

  // `isCurrent` evita a corrida de troca de canal: clicar A→B deixa os dois fetches
  // em voo; sem a guarda, se A resolve por último, as threads de A renderizam sob B.
  const loadThreads = useCallback(
    async (canal: HubChannelView, isCurrent?: () => boolean) => {
      const turn = restartThreads()
      setFeedState('loading')
      const stale = () => (isCurrent ? !isCurrent() : false) || !isTurn(turn)
      try {
        const page = await apiGet<HubPage<HubThreadView>>(
          `/api/hub/channels/${enc(canal.id)}/threads${firstPageQuery}`,
        )
        if (stale()) return
        if (page.audienceBand !== space?.audienceBand) {
          audienceChanged()
          return
        }
        showFirstPage(page)
        setFeedState('ready')
        void marcarLido(canal)
      } catch (_err) {
        if (stale()) return
        setFeedState('unavailable')
      }
    },
    [
      firstPageQuery,
      restartThreads,
      isTurn,
      showFirstPage,
      space?.audienceBand,
      audienceChanged,
      marcarLido,
    ],
  )

  // Busca DEDICADA da prateleira do Desafio: `?challenge=<key>` faz o hub devolver SÓ
  // os posts do mês (independente da paginação da grade). Best-effort — sem toast: se
  // falhar, o render cai no filtro client-side das threads carregadas.
  const challengeKey = challenge?.key ?? null
  const loadChallengeShelf = useCallback(
    async (channelId: string, isCurrent?: () => boolean) => {
      if (!isWall || !challengeKey) return
      try {
        const page = await apiGet<HubPage<HubThreadView>>(
          `/api/hub/channels/${enc(channelId)}/threads?challenge=${enc(challengeKey)}${origin === 'all' ? '' : `&origin=${origin}`}`,
        )
        if (isCurrent && !isCurrent()) return
        if (page.audienceBand !== space?.audienceBand) {
          audienceChanged()
          return
        }
        setChallengeThreads(page.items)
      } catch {
        if (isCurrent && !isCurrent()) return
        setChallengeThreads([])
      }
    },
    [isWall, challengeKey, origin, space?.audienceBand, audienceChanged],
  )

  useEffect(() => {
    if (!channel) return
    setChallengeThreads([])
    let alive = true
    void loadThreads(channel, () => alive)
    void loadChallengeShelf(channel.id, () => alive)
    return () => {
      alive = false
    }
  }, [channel, loadThreads, loadChallengeShelf])

  const loadComments = useCallback(async (threadId: string, isCurrent?: () => boolean) => {
    try {
      const page = await apiGet<HubPage<HubCommentView>>(
        `/api/hub/threads/${enc(threadId)}/comments`,
      )
      if (isCurrent && !isCurrent()) return
      setComments(page.items)
      setCommentsCursor(page.nextCursor)
      setCommentsHasMore(page.hasMore)
    } catch (err) {
      if (isCurrent && !isCurrent()) return
      if ([403, 404, 409].includes((err as ApiError).status)) {
        setThread(null)
        setComments([])
        setCommentsHasMore(false)
      }
      toast.error((err as ApiError).message ?? 'Falha ao carregar as respostas.')
    }
  }, [])

  async function openThread(t: HubThreadView) {
    const requestId = commentRequestRef.current + 1
    commentRequestRef.current = requestId
    setThread(t)
    setComments([])
    setCommentsCursor(null)
    setCommentsHasMore(false)
    // O jogo que só se joga não tem conversa para buscar.
    if (t.gameOnly) return
    await loadComments(t.id, () => commentRequestRef.current === requestId)
  }

  // Abrir uma conversa a partir do SINO (`ClubeActivityBell`): busca o tópico
  // completo por id (pode ser de outro canal) e reusa o fluxo de `openThread`.
  async function openThreadById(id: string) {
    try {
      const t = await apiGet<HubThreadView>(`/api/hub/threads/${enc(id)}`)
      if (slug === 'clube-dos-criadores' && !channels.some((item) => item.id === t.channelId))
        return
      await openThread(t)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não consegui abrir a conversa.')
    }
  }

  // Canal `staff_only` (ex.: Recados da equipe): só a EQUIPE compõe tópico; `geral`
  // e demais canais `members` seguem livres (no Mural o composer nem aparece).
  const canComposeInChannel =
    space?.canInteract === true && (channel?.postingPolicy !== 'staff_only' || isStaff)
  // Ids dos canais DESTE servidor → o sino só mostra conversas daqui (não do Mural).
  const spaceChannelIds = useMemo(() => channels.map((c) => c.id), [channels])

  async function loadMoreComments() {
    if (!thread || !commentsCursor || loadingMoreComments) return
    setLoadingMoreComments(true)
    try {
      const page = await apiGet<HubPage<HubCommentView>>(
        `/api/hub/threads/${enc(thread.id)}/comments?after=${enc(commentsCursor)}`,
      )
      setComments((prev) => [...prev, ...page.items])
      setCommentsCursor(page.nextCursor)
      setCommentsHasMore(page.hasMore)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Falha ao carregar mais respostas.')
    } finally {
      setLoadingMoreComments(false)
    }
  }

  // Carrega os jogos da PRÓPRIA criança (publicados no Mural) p/ "Mostrar meu jogo no
  // Clube" — só quando ela abre o picker (best-effort; sem jogos → lista vazia).
  async function loadMyGames() {
    if (myGames) return
    try {
      const res = await apiGet<{ items: HubMyThreadView[] }>('/api/hub/my-threads')
      setMyGames(res.items.filter((t) => t.playId))
    } catch {
      setMyGames([])
    }
  }

  const react = useSpaceReactions({
    thread,
    listed: useMemo(() => [...threads, ...challengeThreads], [threads, challengeThreads]),
    comments,
    setThread,
    setShelf: setChallengeThreads,
    patchThread,
    setComments,
  })

  if (loading) return <PaginaChegando />
  const naoVeio = (
    <PaginaNaoVeio
      titulo={`O ${isWall ? 'Mural' : 'Clube'} não veio agora`}
      frase="Seus jogos continuam guardados."
      saida="jogos"
      tentarDeNovo={retryLoad}
    />
  )
  if (unavailable) return naoVeio
  // Desligado pela família (o Clube): vence o "ainda não abre", que fala em ver com um adulto.
  if (space?.lockReason === 'parent' && parentOffView) return <>{parentOffView}</>
  // Sem acesso (403 sem teaser) ou teaser do hub (`locked`): a mesma tela. Vem antes do "não veio"
  // porque no 403 o `space` é null.
  if (forbidden || space?.locked) return <>{lockedView}</>
  if (!space) return naoVeio

  const estado: EstadoDoEspaco = {
    context: {
      isWall,
      isStaff,
      space,
      viewerId,
      spaceChannelIds,
      onOpenThreadById: openThreadById,
    },
    navigation: { channels, channel, onSelectChannel: selectChannel },
    discussion: {
      thread,
      comments,
      commentsHasMore,
      loadingMoreComments,
      onLoadMoreComments: loadMoreComments,
      onBackFromThread: () => setThread(null),
      onReact: space.canInteract ? react : null,
      onReport,
      onRemix: canRemix ? handleRemix : null,
      remixLockFor,
      canReply: Boolean(
        thread &&
          space.canInteract &&
          (isStaff ||
            thread.isShowcase ||
            channels.find((item) => item.id === thread.channelId)?.postingPolicy !== 'staff_only'),
      ),
    },
    composer: { canComposeInChannel, myGames, onLoadMyGames: loadMyGames },
    feed: {
      state: feedState,
      onRetry: () => {
        if (channel) void loadThreads(channel)
      },
      threads,
      challengeThreads,
      challenge,
      ...filters,
      turma,
      onOpenThread: openThread,
      threadsHasMore: threadPages.hasMore,
      loadingMoreThreads: threadPages.loadingMore,
      onLoadMoreThreads: threadPages.loadMore,
    },
    report,
  }

  return <Espaco estado={estado} convivio={convivio} onRecarregarRespostas={loadComments} />
}
