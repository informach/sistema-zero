'use client'

import { awaitWithSignal } from '@sistemazero/core/http'
import type {
  LessonObjectiveView,
  ProjectObjectiveResult,
  SectionProgressView,
  SectionProjectLiveContext,
} from '@sistemazero/core/learning'
import type { StudioHandle } from '@sistemazero/studio'
import { Button } from '@sistemazero/ui/button'
import { Botao, type ObjetivoDoProjeto, ObjetivosDoProjeto } from '@sistemazero/ui/kids'
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react'
import { type RefObject, useEffect, useId, useRef, useState } from 'react'
import { apiSend } from '../../lib/api'
import { falasDosObjetivos } from '../../lib/falas-dos-objetivos'
import { codigoDoErro } from '../../lib/lesson-copy'
import type { GamificationDelta } from '../../lib/types'
import { useFaixaDaAtividade } from '../atividade/faixa'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import { useLessonCopy } from '../lesson-copy-context'
import { useLessonPlayer } from '../lesson-player-context'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { FigurasDoObjetivo } from './figuras-do-objetivo'

/** O que o bloco avisa quando o projeto muda (o `onChange` do Estúdio, que traz o `updatedAt`). */
export type ProjectChangeSubscriber = (
  listener: (project: { updatedAt?: number }) => void,
) => () => void

/**
 * Os OBJETIVOS da parte, embaixo do Estúdio. A faixa mantém o progresso e a verificação visíveis;
 * os detalhes recolhíveis separam obrigatórios e extras. Quem confere é o servidor: a criança manda
 * o projeto e recebe o resultado de cada objetivo, que fica guardado e volta ao reabrir a aula.
 */
export function SectionProjectCheck({
  blockId,
  handleRef,
  subscribeProjectChanges,
  live,
  cheia = false,
}: {
  blockId: string
  handleRef: RefObject<StudioHandle | null>
  subscribeProjectChanges?: ProjectChangeSubscriber
  live?: { key: string; prepare(signal: AbortSignal): Promise<SectionProjectLiveContext> }
  /** O Estúdio está na tela toda: no Kids, os objetivos viram a barra do pé. */
  cheia?: boolean
}) {
  const player = useLessonPlayer()
  const check = player?.sectionProjectCheck
  if (!player || !check || check.blockId !== blockId || !check.objectives?.length) return null
  return (
    <ObjectivesCard
      key={`${player.viewerId}:${player.lessonId}:${check.sectionId}:${check.revision}:${live?.key ?? ''}`}
      handleRef={handleRef}
      subscribeProjectChanges={subscribeProjectChanges}
      live={live}
      cheia={cheia}
    />
  )
}

type CheckResponse = {
  sectionProgress?: SectionProgressView
  passed: boolean
  results: ProjectObjectiveResult[]
  gamification?: GamificationDelta | null
}

type Estado = 'passed' | 'failed' | 'unchecked'

const NO_KIDS = {
  passed: { estado: 'feito', lido: 'estadoCumprido' },
  failed: { estado: 'quase', lido: 'estadoFalta' },
  unchecked: { estado: 'falta', lido: 'estadoNaoVerificado' },
} as const

/** O contêiner da verificação dorme depois de 5 min parado; reaquecer a cada 3 min o mantém. */
const AQUECER_A_CADA_MS = 3 * 60_000

function ObjectivesCard({
  handleRef,
  subscribeProjectChanges,
  live,
  cheia,
}: {
  handleRef: RefObject<StudioHandle | null>
  subscribeProjectChanges?: ProjectChangeSubscriber
  live?: { key: string; prepare(signal: AbortSignal): Promise<SectionProjectLiveContext> }
  cheia: boolean
}) {
  const player = useLessonPlayer()
  const { kids, primeiras: ouvir } = useFaixaDaAtividade()
  const { verificacao, erroDoServidor } = useLessonCopy()
  const titleId = useId()
  const detailsId = useId()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'falta' | 'erro' } | null>(
    null,
  )
  const [xp, setXp] = useState<number | null>(null)
  // O resultado DESTA tela vence o guardado (é mais novo); sem verificar aqui, vale o guardado.
  const [results, setResults] = useState<ProjectObjectiveResult[] | null>(null)
  const [stale, setStale] = useState(false)
  // O instante do projeto que o resultado mostrado descreve. O guardado é de antes desta tela: a
  // primeira edição depois de abrir já o deixa "de antes da mudança".
  const conferidoEm = useRef(Date.now())
  // A última edição avisada pelo Estúdio. Uma edição que chega ENQUANTO a verificação está no ar
  // é mais nova que o projeto conferido: a resposta não pode apagar o aviso dela.
  const editadoEm = useRef(0)
  const active = useRef<AbortController | null>(null)
  const unsubscribe = useRef<(() => void) | undefined>(undefined)
  const mounted = useRef(false)
  const inFlight = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      unsubscribe.current?.()
      active.current?.abort()
      active.current = null
      inFlight.current = false
    }
  }, [])

  useEffect(() => {
    if (!subscribeProjectChanges) return
    return subscribeProjectChanges((project) => {
      const quando = project.updatedAt ?? Number.POSITIVE_INFINITY
      editadoEm.current = Math.max(editadoEm.current, quando)
      if (quando > conferidoEm.current) setStale(true)
    })
  }, [subscribeProjectChanges])

  const check = player?.sectionProjectCheck
  const objectives = check?.objectives ?? []
  const shown = results ?? check?.savedResults ?? null
  const estadoDe = (id: string): Estado => {
    const r = shown?.find((item) => item.id === id)
    return r ? (r.passed ? 'passed' : 'failed') : 'unchecked'
  }
  const required = objectives.filter((o) => !o.optional)
  const extras = objectives.filter((o) => o.optional)
  const progressItems = required.length > 0 ? required : extras
  const completed = progressItems.filter((o) => estadoDe(o.id) === 'passed').length
  // Na Faísca e no Explorador a criança ainda está aprendendo a ler: a faixa conta em voz alta o que
  // está na tela (23/12/2026, pedido dela: "manter o botão de ouvir em praticamente tudo").
  const falas = falasDosObjetivos({
    verificacao,
    objetivos: objectives,
    estadoDe,
    vencido: stale && Boolean(shown),
    retorno: feedback?.text ?? '',
  })
  // "O jogo faz algo" e "a função responde certo" abrem o jogo num navegador do servidor.
  const runsGame = objectives.some(
    (o) => o.kind === 'game' || o.kind === 'function' || o.kind === 'script',
  )

  // O executor liga o contêiner da criança assim que a parte abre e de novo, no máximo a cada
  // 3 min, enquanto ela mexe no projeto com a aba à vista (23/11/2026): o "Verificar" encontra
  // tudo pronto. Erro é ignorado; a verificação continua igual.
  const aquecidoEm = useRef(Number.NEGATIVE_INFINITY)
  const lessonId = player?.lessonId
  const viewerId = player?.viewerId
  const sectionId = check?.sectionId
  const revision = check?.revision
  useEffect(() => {
    if (!runsGame || !lessonId || !viewerId || !sectionId || !revision) return
    const aquecer = () => {
      if (document.visibilityState !== 'visible') return
      const agora = Date.now()
      if (agora - aquecidoEm.current < AQUECER_A_CADA_MS) return
      aquecidoEm.current = agora
      void apiSend(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/sections/${encodeURIComponent(sectionId)}/project-check/warm`,
        'POST',
        { revision },
        { 'x-sz-viewer': viewerId },
      ).catch(() => undefined)
    }
    aquecer()
    return subscribeProjectChanges?.(aquecer)
  }, [runsGame, lessonId, viewerId, sectionId, revision, subscribeProjectChanges])

  async function verify() {
    const handle = handleRef.current
    if (!check || !handle || !player || !mounted.current || inFlight.current) return
    unsubscribe.current?.()
    active.current?.abort()
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(170_000)])
    active.current = controller
    inFlight.current = true
    setBusy(true)
    setFeedback(null)
    setXp(null)
    const assertOwner = () => {
      signal.throwIfAborted()
      if (!mounted.current || active.current !== controller || handleRef.current !== handle)
        throw new DOMException('O editor desta verificação foi retirado.', 'AbortError')
    }
    const invalidate = () => {
      controller.abort()
      if (active.current !== controller || !mounted.current) return
      active.current = null
      inFlight.current = false
      setBusy(false)
      setFeedback(null)
      setXp(null)
      setStale(true)
    }
    try {
      // Wait for the same editor's bridge parser, never an abandoned snapshot.
      let project = handle.getProject()
      for (let tries = 0; project?.bridgeCodeAhead && tries < 15; tries++) {
        await awaitWithSignal(
          () => new Promise<void>((resolve) => setTimeout(resolve, 200)),
          signal,
        )
        assertOwner()
        project = handle.getProject()
      }
      assertOwner()
      const liveContext = live
        ? await awaitWithSignal(() => live.prepare(signal), signal)
        : undefined
      assertOwner()
      if (!live) await awaitWithSignal(() => handle.save(), signal)
      assertOwner()
      project = handle.getProject()
      if (!project) return
      const submitted = JSON.stringify(project)
      unsubscribe.current = handle.onProjectChange?.(invalidate)
      const assertCurrent = () => {
        assertOwner()
        if (JSON.stringify(handle.getProject()) !== submitted) {
          invalidate()
          throw new DOMException('O projeto mudou durante a verificação.', 'AbortError')
        }
      }
      assertCurrent()
      const result = await awaitWithSignal(
        () =>
          apiSend<CheckResponse>(
            `/api/members/lessons/${encodeURIComponent(player.lessonId)}/sections/${encodeURIComponent(check.sectionId)}/project-check`,
            'POST',
            { revision: check.revision, project, ...(liveContext ? { liveContext } : {}) },
            { 'x-sz-viewer': player.viewerId ?? '' },
            { signal },
          ),
        signal,
      )
      assertCurrent()
      conferidoEm.current = project.updatedAt ?? Date.now()
      setResults(result.results)
      if (result.results.some((objective) => !objective.passed)) setDetailsOpen(true)
      setStale(editadoEm.current > conferidoEm.current)
      const extraFaltando = extras.some((o) => !result.results.find((r) => r.id === o.id)?.passed)
      // Parte só com desafios extras: o servidor diz `passed: false` (não há obrigatório para
      // cumprir), mas para a criança nada FALTA. Ela lê o estado dos extras.
      setFeedback(
        required.length === 0
          ? {
              text: extraFaltando ? verificacao.soExtras : verificacao.cumprido,
              tone: 'ok',
            }
          : result.passed
            ? {
                text: extraFaltando ? verificacao.cumpridoComExtra : verificacao.cumprido,
                tone: 'ok',
              }
            : {
                text:
                  required.filter((o) => !result.results.find((r) => r.id === o.id)?.passed)
                    .length > 1
                    ? verificacao.faltaram
                    : verificacao.faltou,
                tone: 'falta',
              },
      )
      player.onProjectCheckResult?.({
        passed: required.length === 0 || result.passed,
        objectives: objectives.map((objective) => {
          const item = result.results.find((r) => r.id === objective.id)
          return {
            label: objective.label,
            hint: objective.hint ?? null,
            optional: Boolean(objective.optional),
            passed: Boolean(item?.passed),
            // O que o jogo mostrou (coluna "Aconteceu" do Construtor), quando a verificação leu.
            ...(typeof item?.observado === 'string' && item.observado
              ? { observado: item.observado }
              : {}),
          }
        }),
      })
      const ganho = result.gamification?.xpAwarded ?? 0
      setXp(ganho > 0 ? ganho : null)
      // Só quando passou (11/10/2026), como o "Verificar minha ação": a resposta "ainda não" não
      // muda nada na aula, e cada atualização da página custava o modo ampliado (com build novo no
      // servidor ela vira recarregamento) e refazia a página inteira no servidor. O resultado de
      // cada objetivo já veio na resposta e fica nesta tela.
      if (result.passed) {
        if (result.sectionProgress?.revision === check.revision)
          player.onSectionProgress?.(result.sectionProgress)
        player.refreshAfterLearning?.()
      }
    } catch (error) {
      if (
        !mounted.current ||
        controller.signal.aborted ||
        active.current !== controller ||
        handleRef.current !== handle
      )
        return
      // ⚠️ O erro da API é um objeto simples (`ApiError`), não um `Error`: quem decide a frase é
      // o `erroDoServidor` (a rede sem `code` cai no padrão).
      setFeedback({
        text:
          codigoDoErro(error) === 'PAYLOAD_TOO_LARGE'
            ? verificacao.grandeDemais
            : erroDoServidor(error, verificacao.erro),
        tone: 'erro',
      })
    } finally {
      if (active.current === controller) {
        inFlight.current = false
        setBusy(false)
      }
    }
  }

  const botaoDeOuvir = ouvir ? (
    // Uma fala por frase: a voz guardada do Zappy é procurada frase por frase.
    <ZappyOuvirButton
      key={falas.join('|')}
      compacto
      textos={falas}
      rotulo="Ouvir os objetivos do projeto"
    />
  ) : null
  const conferindo = busy ? (
    // O projeto continua na tela enquanto o Zappy confere.
    <EsperaDaFaixa
      ferramenta="confere"
      lugar="linha"
      frase={runsGame ? 'Estou testando o seu jogo' : 'Estou conferindo o seu projeto'}
      padrao={null}
    />
  ) : null

  if (kids) {
    const naLista = (itens: LessonObjectiveView[]): ObjetivoDoProjeto[] =>
      itens.map((objetivo) => {
        const { estado, lido } = NO_KIDS[estadoDe(objetivo.id)]
        return {
          id: objetivo.id,
          texto: objetivo.label,
          estado,
          lido: verificacao[lido],
          antigo: stale && estado !== 'falta',
          ...(ouvir
            ? {
                figuras: <FigurasDoObjetivo simbolos={objetivo.symbols} jeito={objetivo.kind} />,
                ouvir: (
                  <ZappyOuvirButton
                    compacto
                    rotulo={`Ouvir: ${objetivo.label}`}
                    textos={[
                      objetivo.label,
                      ...(estado === 'quase' && objetivo.hint
                        ? [`${verificacao.dica}: ${objetivo.hint}`]
                        : []),
                    ]}
                  />
                ),
              }
            : {}),
          // A dica só aparece quando ajuda: depois de verificar, no que ainda não passou.
          ...(estado === 'quase' && objetivo.hint
            ? {
                dica: (
                  <>
                    <b>{verificacao.dica}:</b> {objetivo.hint}
                  </>
                ),
              }
            : {}),
        }
      })
    return (
      <ObjetivosDoProjeto
        titulo={verificacao.objetivos}
        conta={`${required.length === 0 ? `${verificacao.extras}: ` : ''}${verificacao.progresso(completed, progressItems.length)}`}
        aberta={detailsOpen}
        onAbrir={() => setDetailsOpen((open) => !open)}
        cheia={cheia}
        comSelo={!ouvir}
        comFiguras={ouvir}
        objetivos={naLista(required)}
        extras={naLista(extras)}
        extraFrase={verificacao.extrasNota}
        verificado={Boolean(shown)}
        ouvir={botaoDeOuvir}
        premio={xp ? verificacao.xp(xp) : null}
        acao={
          <Botao
            papel="projeto"
            icone={null}
            className="sz-lesson-objectives-action"
            ocupado={busy && (runsGame ? 'Testando' : 'Verificando')}
            disabled={busy}
            onClick={() => void verify()}
          >
            {verificacao.botao}
          </Botao>
        }
      >
        {conferindo}
        {stale && shown ? <p className="kz-apoio">{verificacao.mudou}</p> : null}
        {/* Sempre montada (região viva só anuncia o que muda dentro dela). */}
        <p
          role="status"
          className="sz-lesson-objectives-feedback kz-objetivos__retorno"
          data-tone={feedback?.tone}
        >
          {feedback?.text ?? ''}
        </p>
      </ObjetivosDoProjeto>
    )
  }

  return (
    <section
      className="sz-lesson-objectives flex shrink-0 flex-col gap-2 rounded-xl border bg-card px-3 py-2"
      aria-labelledby={titleId}
      data-stale={stale ? 'true' : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 id={titleId} className="sz-lesson-objectives-title min-w-0 font-semibold">
          <button
            type="button"
            className="flex min-h-11 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring"
            aria-expanded={detailsOpen}
            aria-controls={detailsId}
            onClick={() => setDetailsOpen((open) => !open)}
          >
            <Target className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex flex-wrap items-baseline gap-x-3">
              <span>{verificacao.objetivos}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {required.length === 0 ? `${verificacao.extras}: ` : ''}
                {verificacao.progresso(completed, progressItems.length)}
              </span>
            </span>
            <ChevronDown
              className={`size-4 shrink-0 ${detailsOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {botaoDeOuvir}
          <Button
            className="sz-lesson-objectives-action"
            variant={stale || !shown ? 'default' : 'outline'}
            disabled={busy}
            onClick={() => void verify()}
          >
            {busy ? (runsGame ? verificacao.testando : verificacao.verificando) : verificacao.botao}
          </Button>
          {xp ? (
            <span className="sz-lesson-objectives-xp text-sm font-semibold text-primary">
              {verificacao.xp(xp)}
            </span>
          ) : null}
        </div>
      </div>
      {conferindo}
      <div
        id={detailsId}
        hidden={!detailsOpen}
        className="sz-lesson-objectives-details max-h-48 space-y-3 overflow-y-auto overscroll-contain pr-1"
      >
        {required.length > 0 ? (
          <ObjectiveList items={required} estadoDe={estadoDe} stale={stale} />
        ) : null}
        {extras.length > 0 ? (
          <div className="sz-lesson-objectives-extras space-y-2">
            <p className="sz-lesson-objectives-extras-title flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                {verificacao.extras}
              </span>
              <span className="sz-lesson-objectives-extras-note text-xs font-normal text-muted-foreground">
                {verificacao.extrasNota}
              </span>
            </p>
            <ObjectiveList items={extras} estadoDe={estadoDe} stale={stale} extra />
          </div>
        ) : null}
      </div>
      {stale && shown ? (
        <p className="sz-lesson-objectives-stale flex items-start gap-2 text-sm text-muted-foreground">
          <RefreshCw className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {verificacao.mudou}
        </p>
      ) : null}
      {/* Sempre montada (região viva só anuncia o que muda dentro dela). */}
      <p
        role="status"
        className="sz-lesson-objectives-feedback text-sm empty:hidden"
        data-tone={feedback?.tone}
      >
        {feedback?.text ?? ''}
      </p>
    </section>
  )
}

function ObjectiveList({
  items,
  estadoDe,
  stale,
  extra = false,
}: {
  items: LessonObjectiveView[]
  estadoDe: (id: string) => Estado
  stale: boolean
  extra?: boolean
}) {
  const { verificacao } = useLessonCopy()
  return (
    <ul className="sz-lesson-objectives-list space-y-2">
      {items.map((objective) => {
        const estado = estadoDe(objective.id)
        const Icone = estado === 'passed' ? CheckCircle2 : estado === 'failed' ? CircleDot : Circle
        return (
          <li
            key={objective.id}
            className="sz-lesson-objective flex items-start gap-2.5 text-sm"
            data-state={estado}
            data-extra={extra ? 'true' : undefined}
            data-stale={stale && estado !== 'unchecked' ? 'true' : undefined}
          >
            <Icone
              className={`sz-lesson-objective-icon mt-0.5 size-5 shrink-0 ${
                estado === 'passed'
                  ? 'text-success'
                  : estado === 'failed'
                    ? 'text-primary'
                    : 'text-muted-foreground'
              }`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span
                className={`sz-lesson-objective-label ${
                  stale && estado !== 'unchecked' ? 'text-muted-foreground' : ''
                }`}
              >
                {objective.label}
              </span>
              <span className="sr-only">
                {': '}
                {estado === 'passed'
                  ? verificacao.estadoCumprido
                  : estado === 'failed'
                    ? verificacao.estadoFalta
                    : verificacao.estadoNaoVerificado}
              </span>
              {/* A dica só aparece quando ajuda: depois de uma verificação em que o objetivo
                  ainda não passou. Antes disso ela tiraria a descoberta. */}
              {estado === 'failed' && objective.hint ? (
                <span className="sz-lesson-objective-hint mt-1 flex items-start gap-1.5 text-muted-foreground">
                  <Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    <b className="font-semibold">{verificacao.dica}:</b> {objective.hint}
                  </span>
                </span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
