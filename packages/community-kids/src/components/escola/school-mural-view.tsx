'use client'

import {
  institutionPhrase,
  parseSchoolWallListView,
  SCHOOL_WALL_TEXTS,
  SCHOOL_WALL_VIEWS,
  type SchoolWallListView,
  type SchoolWallPostView,
  type SchoolWallView,
} from '@sistemazero/core/institutions'
import { EsperaSimples } from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import { EsqueletoDeCriacoes } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  type SchoolWallRuntimeSend,
  schoolWallRuntimeFailureText,
} from '@sistemazero/member-shell/lib/school-wall-runtime-host'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { schoolWallListText, schoolWallTile } from '@/lib/school-wall'
import { useSchoolActivity, useSchoolApi } from './school-session'

// D2: o mesmo player do mural do Escola (Clássico, Python e Pro, no quadro isolado da aula).
const SchoolWallPlayer = dynamic(
  () =>
    import('@sistemazero/member-shell/components/studio/school-wall-player').then(
      (module) => module.SchoolWallPlayer,
    ),
  { ssr: false, loading: () => <EsperaSimples frase="Preparando o jogo" /> },
)
const FINGERPRINT = /^v[12]:[a-f0-9]{64}$/

/** A versão do envio que o BFF devolve com o jogo (a decisão do Python repete as duas). */
function playVersion(raw: unknown): { revision: number; contentFingerprint: string } | null {
  const value = raw as { revision?: unknown; contentFingerprint?: unknown } | null
  return value &&
    typeof value.revision === 'number' &&
    Number.isSafeInteger(value.revision) &&
    value.revision > 0 &&
    typeof value.contentFingerprint === 'string' &&
    FINGERPRINT.test(value.contentFingerprint)
    ? { revision: value.revision, contentFingerprint: value.contentFingerprint }
    : null
}

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm'
const BUTTON =
  'kids-marca inline-flex min-h-12 items-center justify-center rounded-2xl px-5 font-bold text-lg disabled:opacity-60'
const SECONDARY =
  'inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-border bg-card px-5 font-bold disabled:opacity-60'
/** Jogar no tablet: o iframe do jogo não conta como toque; até 30 minutos de jogo contam. */
const PLAY_ACTIVITY_MS = 60_000
const PLAY_ACTIVITY_LIMIT = 30

type ListState =
  | { kind: 'loading' }
  | { kind: 'ready'; list: SchoolWallListView; more: 'idle' | 'loading' | 'error' }
  | { kind: 'error'; text: string }

type Playing =
  | { kind: 'loading'; post: SchoolWallPostView }
  | {
      kind: 'ready'
      post: SchoolWallPostView
      project: unknown
      version: { revision: number; contentFingerprint: string } | null
    }
  | { kind: 'error'; post: SchoolWallPostView; text: string }

/**
 * C4 (Sistema Zero Escola, S03): o Mural da escola no tablet (K5). Os jogos aprovados pela
 * professora do segmento da escola ("Todos"), da turma ("Minha turma") e os envios do próprio aluno
 * ("Meus", com a situação). O nome nunca aparece: só o apelido do crachá. Jogar lê a versão aprovada
 * pelo BFF (os bytes conferidos no servidor). Publicar começa na aula do jogo ("Mandar para o mural
 * da escola"); a professora olha antes. Sem comentários, reações, anexos ou notificações.
 *
 * Revisão do C4:
 * - "Ver mais" traz a próxima página com o cursor do hub; a página que veio vazia com cursor mostra
 *   "Ver mais", nunca "Ainda não há jogos" (o serviço já seguiu lendo até o teto dele);
 * - cada pedido leva um número: a resposta de uma aba trocada, de um "Ver mais" antigo ou de um
 *   "Jogar" depois de "Voltar ao mural" (ou de outro "Jogar") não entra na tela;
 * - o próprio envio que mudou depois do envio também pode sair ("Tirar meu envio").
 *
 * D2: o jogo de Python roda no ambiente que o BFF do mural pede ao Members para esta sessão do
 * crachá (`/ambiente`), e o do Pro no artefato que o BFF compila da versão do envio (`/pro`). A
 * página manda só o envio; o player confere a decisão contra a sessão e a versão.
 */
export function SchoolMuralView({ institutionName }: { institutionName: string | null }) {
  const { call, sessionId } = useSchoolApi()
  const { markActivity } = useSchoolActivity()
  const [view, setView] = useState<SchoolWallView>('todos')
  const [state, setState] = useState<ListState>({ kind: 'loading' })
  const [steps, setSteps] = useState(false)
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // A aba de agora (tirar o envio de uma aba já trocada não relê a aba velha).
  const current = useRef(view)
  current.current = view
  // O número do pedido de agora: a resposta de um pedido mais velho não entra na tela.
  const listRequest = useRef(0)
  const playRequest = useRef(0)

  const load = useCallback(
    async (wanted: SchoolWallView) => {
      const ticket = ++listRequest.current
      setState({ kind: 'loading' })
      const result = await call(`/api/escola/mural?visao=${wanted}`)
      // A resposta de uma aba já trocada (ou de uma leitura mais velha) não entra na tela.
      if (ticket !== listRequest.current) return
      const list = result.status === 200 ? parseSchoolWallListView(result.body) : null
      setState(
        list
          ? { kind: 'ready', list, more: 'idle' }
          : { kind: 'error', text: schoolWallListText(result.status, result.code) },
      )
    },
    [call],
  )

  useEffect(() => {
    void load(view)
  }, [load, view])

  // A tela fechada não recebe resposta nenhuma.
  useEffect(
    () => () => {
      listRequest.current += 1
      playRequest.current += 1
    },
    [],
  )

  /** "Ver mais": a próxima página com o cursor do hub, somada à lista que está na tela. */
  async function loadMore(list: SchoolWallListView) {
    if (!list.nextCursor) return
    const ticket = ++listRequest.current
    setState({ kind: 'ready', list, more: 'loading' })
    const result = await call(
      `/api/escola/mural?visao=${list.view}&cursor=${encodeURIComponent(list.nextCursor)}`,
    )
    if (ticket !== listRequest.current) return
    const page = result.status === 200 ? parseSchoolWallListView(result.body) : null
    if (!page || page.view !== list.view) {
      setState({ kind: 'ready', list, more: 'error' })
      return
    }
    const seen = new Set(list.items.map((post) => post.id))
    setState({
      kind: 'ready',
      list: {
        ...page,
        items: [...list.items, ...page.items.filter((post) => !seen.has(post.id))],
      },
      more: 'idle',
    })
  }

  // O jogo roda num iframe: a janela não vê o toque. Enquanto o jogo está aberto, a sessão conta
  // como em uso (no máximo 30 minutos por jogo aberto).
  useEffect(() => {
    if (playing?.kind !== 'ready') return
    let ticks = 0
    const timer = setInterval(() => {
      ticks += 1
      if (ticks > PLAY_ACTIVITY_LIMIT) {
        clearInterval(timer)
        return
      }
      markActivity()
    }, PLAY_ACTIVITY_MS)
    return () => clearInterval(timer)
  }, [playing, markActivity])

  async function play(post: SchoolWallPostView) {
    const ticket = ++playRequest.current
    setPlaying({ kind: 'loading', post })
    const result = await call<{ post?: unknown; project?: unknown; version?: unknown }>(
      `/api/escola/mural/${post.id}/jogar`,
      { method: 'POST', body: {} },
    )
    // Depois de "Voltar ao mural", de outro "Jogar" ou da tela fechada, a resposta não entra.
    if (ticket !== playRequest.current) return
    // O documento que a régua do host recusa não roda: o player diz em texto (`onError`).
    const project = result.status === 200 ? result.body?.project : undefined
    setPlaying(
      project && typeof project === 'object'
        ? { kind: 'ready', post, project, version: playVersion(result.body?.version) }
        : { kind: 'error', post, text: SCHOOL_WALL_TEXTS.playUnavailable },
    )
  }

  // D2: o pedido do ambiente (Python) e do jogo do Pro, sempre do envio aberto.
  const playingId = playing?.post.id ?? null
  const send = useCallback<SchoolWallRuntimeSend>(
    async (operation, signal) => {
      const result = await call(`/api/escola/mural/${playingId}/${operation}`, {
        method: 'POST',
        body: {},
        signal,
      })
      return { status: result.status, body: result.body }
    },
    [call, playingId],
  )
  const playingPostId = playing?.kind === 'ready' ? playing.post.id : null
  // Revisão do D2: o jogo que demorou demais pede para tentar de novo, e a extensão em construção
  // diz a regra; o resto fica com a frase do mural.
  const onGameError = useCallback(
    (cause?: Error) => {
      const text = schoolWallRuntimeFailureText(cause) ?? SCHOOL_WALL_TEXTS.playUnavailable
      setPlaying((now) =>
        now?.kind === 'ready' && now.post.id === playingPostId
          ? { kind: 'error', post: now.post, text }
          : now,
      )
    },
    [playingPostId],
  )

  function closeGame() {
    playRequest.current += 1
    setPlaying(null)
  }

  async function withdraw(post: SchoolWallPostView) {
    const result = await call(`/api/escola/mural/${post.id}/cancelar`, { method: 'POST', body: {} })
    if (current.current !== view) return
    setNotice(
      result.status === 200
        ? 'Seu envio saiu do mural. O jogo continua guardado na aula.'
        : schoolWallListText(result.status, result.code),
    )
    void load(view)
  }

  const list = state.kind === 'ready' ? state.list : null
  const school = list?.schoolName ?? institutionName
  const title = school ? `Mural ${institutionPhrase(school, 'de')}` : 'Mural da escola'

  if (playing)
    return (
      <section className="flex flex-col gap-4" aria-labelledby="k5-jogo">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 id="k5-jogo" className="sz-display text-[clamp(1.75rem,3.5vw,2.5rem)]">
              {playing.post.title}
            </h1>
            <p className="text-muted-foreground">
              {playing.post.authorNickname} · {playing.post.className}
            </p>
          </div>
          <button type="button" className={SECONDARY} onClick={closeGame}>
            {SCHOOL_WALL_TEXTS.close}
          </button>
        </div>
        {playing.kind === 'loading' ? <EsperaSimples frase="Preparando o jogo" /> : null}
        {playing.kind === 'error' ? (
          <p role="alert" className="font-bold">
            {playing.text}
          </p>
        ) : null}
        {playing.kind === 'ready' ? (
          <div className="aspect-video w-full overflow-hidden rounded-3xl border border-border bg-black">
            <SchoolWallPlayer
              project={playing.project}
              title={playing.post.title}
              className="h-full w-full"
              onError={onGameError}
              runtime={
                playing.version && sessionId
                  ? {
                      postId: playing.post.id,
                      userId: sessionId,
                      version: playing.version,
                      send,
                    }
                  : undefined
              }
            />
          </div>
        ) : null}
      </section>
    )

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">{title}</h1>
          <p className="text-muted-foreground text-xl">{SCHOOL_WALL_TEXTS.subtitle}</p>
        </div>
        {list?.canPublish ? (
          <button
            type="button"
            className={BUTTON}
            aria-expanded={steps}
            onClick={() => setSteps((open) => !open)}
          >
            {SCHOOL_WALL_TEXTS.publish}
          </button>
        ) : null}
      </div>
      {steps ? (
        <section className={CARD} aria-label={SCHOOL_WALL_TEXTS.publish}>
          <p>{SCHOOL_WALL_TEXTS.publishSteps}</p>
          <Link
            href="/escola/atividades"
            prefetch={false}
            className="self-start font-bold underline"
          >
            Ir para Atividades
          </Link>
        </section>
      ) : null}
      {list?.paused ? (
        <p role="status" className="rounded-2xl bg-(--band-amarelo) px-4 py-3 font-bold">
          {SCHOOL_WALL_TEXTS.paused}
        </p>
      ) : null}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Que jogos ver</legend>
        {SCHOOL_WALL_VIEWS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={view === item}
            className={cn(
              'min-h-11 rounded-full border-2 px-5 font-bold',
              view === item ? 'kids-marca border-transparent' : 'border-border bg-card',
            )}
            onClick={() => {
              setNotice(null)
              setView(item)
            }}
          >
            {SCHOOL_WALL_TEXTS.views[item]}
          </button>
        ))}
      </fieldset>
      {notice ? (
        <p role="status" className="font-bold">
          {notice}
        </p>
      ) : null}
      {state.kind === 'loading' ? <EsqueletoDeCriacoes frase="Abrindo o mural" /> : null}
      {state.kind === 'error' ? (
        <p role="alert" className="font-bold">
          {state.text}
        </p>
      ) : null}
      {list && list.items.length === 0 && list.nextCursor === null ? (
        <p className="text-muted-foreground text-lg">
          {view === 'meus' ? SCHOOL_WALL_TEXTS.emptyMine : SCHOOL_WALL_TEXTS.empty}
        </p>
      ) : null}
      {list && list.items.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.items.map((post, index) => (
            <li key={post.id} className={CARD}>
              <div
                className="flex h-36 items-center justify-center rounded-2xl px-4 text-center font-bold text-(--sz-kids-navy) text-xl"
                style={{ background: schoolWallTile(index) }}
              >
                {post.title}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <p className="font-bold">{post.authorNickname}</p>
                  <p className="text-muted-foreground text-sm">{post.className}</p>
                </div>
                {post.state === 'no_mural' || (post.mine && post.state === 'esperando') ? (
                  <button type="button" className={BUTTON} onClick={() => void play(post)}>
                    {SCHOOL_WALL_TEXTS.play}
                  </button>
                ) : null}
              </div>
              {post.mine && view === 'meus' ? (
                <div className="flex flex-col gap-2">
                  <p className="self-start rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
                    {SCHOOL_WALL_TEXTS.states[post.state]}
                  </p>
                  {post.reason ? <p className="text-sm">{post.reason}</p> : null}
                  {post.state === 'esperando' ||
                  post.state === 'no_mural' ||
                  post.state === 'mudou' ? (
                    <button
                      type="button"
                      className="self-start font-bold underline"
                      onClick={() => void withdraw(post)}
                    >
                      {SCHOOL_WALL_TEXTS.cancel}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {state.kind === 'ready' && state.list.nextCursor ? (
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            className={SECONDARY}
            disabled={state.more === 'loading'}
            onClick={() => void loadMore(state.list)}
          >
            {state.more === 'loading' ? SCHOOL_WALL_TEXTS.loadingMore : SCHOOL_WALL_TEXTS.more}
          </button>
          {state.more === 'error' ? (
            <p role="alert" className="font-bold">
              {SCHOOL_WALL_TEXTS.moreUnavailable}
            </p>
          ) : null}
        </div>
      ) : null}
      <section className={CARD} aria-labelledby="k5-como">
        <h2 id="k5-como" className="font-bold text-lg">
          {SCHOOL_WALL_TEXTS.howTitle}
        </h2>
        <p className="text-muted-foreground">{SCHOOL_WALL_TEXTS.howText}</p>
      </section>
    </>
  )
}
