import { Botao } from '@sistemazero/ui/kids'
import { Flag } from 'lucide-react'
import {
  type CSSProperties,
  type JSX,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { ImperativePanelGroupHandle } from 'react-resizable-panels'
import { useShallow } from 'zustand/react/shallow'
import { cn, IconColumns, IconMaximize, IconMinimize, IconPlay, IconRefresh, IconStop } from '#ui'
import { javaScriptProject } from '../../core/editableProject'
import { useFullscreen } from '../../hooks/useFullscreen'
import { useMeasuredWidth } from '../../hooks/useMeasuredWidth'
import { useHighlightStoreApi } from '../../state/highlightStore'
import { useProjectStore } from '../../state/projectStore'
import { type ProRunActions, proRunLabelKey, useProRun, useProRunApi } from '../../state/proRun'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { useStudioLayout } from '../../studio/layoutContext'
import { useStudioExecution } from '../../studio/observation'
import { useBarraDoKids, useTelaDoKids } from '../../studio/useTelaDoKids'
import { proLayoutTier } from '../layout/layoutBreakpoints'
import { BotaoDeRodar, RodarEParar } from '../layout/topbar/RodarEParar'
import { CabecalhoDoJogo } from './CabecalhoDoJogo'
import { ConstrutorConferencia } from './ConstrutorConferencia'
import { InventorPartes } from './InventorPartes'
import { ProStageState, type ProStageSubject } from './ProStageState'
import { SomDoJogo } from './SomDoJogo'
import { stagePillFor } from './stagePill'
import { UmaMudancaUmTeste } from './UmaMudancaUmTeste'
import { useLadoDoJogo } from './useLadoDoJogo'

/**
 * O painel de arrumar a Cena Viva (L2 da proposta do canvas da Faísca), sob demanda: fora do
 * pacote de abertura e só para projetos com a extensão.
 */
const CenaArrumacao = lazy(() =>
  import('../../official-extensions/cena-viva/CenaArrumacao').then((m) => ({
    default: m.CenaArrumacao,
  })),
)

/**
 * A proporção do palco da Cena Viva (a área do jogo) e a altura da barra de botões embaixo: a mesma
 * do motor (`runtimeStage.ts`; o teste do painel confere, sem importar o motor no pacote).
 */
const CENA_STAGE_RATIO = 600 / 1180
export const CENA_STAGE_BAR_PX = 100
/** O painel de arrumar nunca fica menor que isto: o palco encolhe antes. */
const CENA_PANEL_MIN_PX = 140

/** Abaixo desta largura do PRÓPRIO palco, os botões do cabeçalho ficam só no ícone. */
const STAGE_HEAD_COMPACT_MAX_PX = 520

/**
 * O palco do Estúdio clássico, blocos e Ponte, JavaScript e Python (redesenho de 11/2026): o
 * cabeçalho do palco do Pro — [Jogo/Página/Programa] [pílula de estado] [Jogo maior] [tela cheia]
 * — e, embaixo, a prévia. Quem roda, roda de novo e para é a barra de cima (`ProRunControls`,
 * lendo o `proRun` que a prévia publica); no celular, onde a barra não tem o Rodar, entra o par
 * Rodar / Parar embaixo do palco, com os `data-live-target`.
 *
 * Sem "Atualizar" no cabeçalho (decisão da Helena, 09/11/2026): com o jogo rodando ele fazia o
 * mesmo que o "Rodar de novo" da barra (recomeça do zero e dá o foco ao jogo), e as aulas mandam
 * clicar em Rodar de novo.
 */
export function ClassicStage({
  subject,
  phone,
  cards,
  onToggleLarge,
  onShowBlock,
  onOpenProblems,
  liveTargets = true,
  children,
}: {
  subject: ProStageSubject
  /** Celular: sem "Jogo maior" e com o par Rodar / Parar embaixo do palco. */
  phone: boolean
  /**
   * Os cartões por cima da prévia: `all` = "Aperte Rodar…" (parado) e "Opa, o jogo parou" (erro);
   * `error` = só o do erro (a prévia Python desenha o parado e o preparando, mas o "Opa" com
   * "Mostrar o bloco" é deste palco, que sabe trazer a aba dos blocos no estreito).
   */
  cards: 'all' | 'error'
  /** Presente no largo: alterna o "Jogo maior" (meio a meio). */
  onToggleLarge?: () => void
  /** "Mostrar o bloco" do cartão de erro (quando o erro tem lugar no código). */
  onShowBlock?: () => void
  /** "Ver em Problemas" do cartão de erro (quando o erro não tem lugar no código). */
  onOpenProblems?: () => void
  /**
   * O par Rodar/Parar do celular leva os alvos do cursor da professora só quando está à vista
   * (com a aba dos blocos aberta, o alvo do Rodar é o botão flutuante).
   */
  liveTargets?: boolean
  children: ReactNode
}): JSX.Element {
  const t = useT()
  const api = useProRunApi()
  const card = useRef<HTMLDivElement>(null)
  const width = useMeasuredWidth(card)
  const fullscreen = useFullscreen(card)
  const compact = phone || (width > 0 && width < STAGE_HEAD_COMPACT_MAX_PX)
  const stageLarge = useUIStore((s) => s.stageLarge)
  // No Kids, o lado do jogo usa as peças do design system; o alto dele (`CabecalhoDoJogo`) é o mesmo
  // nas sete faixas. O Explorador ainda tem o palco dele (`palcoExplorador.ts`), com o Rodar e o
  // Parar dentro, e a Faísca, o palco escuro.
  const claro = useTelaDoKids()
  const cabecalhoDoKids = useBarraDoKids()
  const { explorador: doExplorador, faisca } = useStudioConfig()
  const { soundControl } = useStudioExecution()
  // A Cena Viva: o palco ocupa a largura toda na proporção dele (sem faixas) e a arrumação mora
  // embaixo, no Estúdio. Só no jogo em JavaScript (a extensão não existe no Python).
  const cena = useProjectStore(
    (s) =>
      subject === 'game' &&
      (javaScriptProject(s.project)?.installedExtensions.some((ext) => ext.id === 'cena-viva') ??
        false),
  )
  const { state, canRun, canStop } = useProRun(
    useShallow((s) => ({
      state: s.state,
      canRun: Boolean(s.actions && s.state?.canRun),
      canStop: Boolean(s.actions && s.state?.canStop),
    })),
  )
  const phase = state?.phase ?? null
  const held = state?.held === true
  const pill = stagePillFor(state)
  const { coberto } = useLadoDoJogo(card, width, claro)
  const run = () => {
    const { actions, revealStage } = api.getState()
    actions?.run()
    revealStage?.()
  }
  return (
    <div
      ref={card}
      // O painel aberto cobre o lado do jogo: ele continua rodando, sem receber toque nem foco.
      inert={coberto || undefined}
      data-maior={(claro && stageLarge) || undefined}
      data-palco={claro && doExplorador ? 'explorador' : undefined}
      // A gaveta da Cena Viva (Trazer do Pinta e do Molda) sobe por cima do palco inteiro.
      className={cn(
        'sz-pro-stage flex h-full min-h-0 flex-col',
        claro ? 'sz-jogo' : faisca ? 'sz-jogo-escuro' : 'bg-sz-bg',
        cena && 'relative',
      )}
    >
      {cabecalhoDoKids ? (
        <CabecalhoDoJogo
          subject={subject}
          onToggleLarge={phone ? undefined : onToggleLarge}
          cheia={fullscreen.active}
          onCheia={() => void fullscreen.toggle().catch(() => undefined)}
        >
          {faisca && soundControl ? <SomDoJogo /> : null}
        </CabecalhoDoJogo>
      ) : (
        <header className="sz-pro-stage__head">
          <h2 className="sz-pro-stage__title">{t(`pro.stage.title.${subject}`)}</h2>
          {pill ? (
            <span role="status" className={cn('sz-pro-pill', pill.tone)}>
              {t(pill.key)}
            </span>
          ) : null}
          <span className="flex-1" />
          {onToggleLarge && !phone ? (
            <button
              type="button"
              className={cn('sz-pro-btn sz-pro-btn--sm', compact && 'sz-pro-btn--icon')}
              aria-pressed={stageLarge}
              title={compact ? t(stageLarge ? 'stage.smaller' : 'stage.bigger') : undefined}
              onClick={onToggleLarge}
            >
              <IconColumns />
              {!compact ? <span>{t(stageLarge ? 'stage.smaller' : 'stage.bigger')}</span> : null}
              {compact ? (
                <span className="sr-only">{t(stageLarge ? 'stage.smaller' : 'stage.bigger')}</span>
              ) : null}
            </button>
          ) : null}
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--sm sz-pro-btn--icon"
            aria-label={t(fullscreen.active ? 'run.exitFullscreen' : 'run.fullscreen')}
            title={t(fullscreen.active ? 'run.exitFullscreen' : 'run.fullscreen')}
            onClick={() => void fullscreen.toggle().catch(() => undefined)}
          >
            {fullscreen.active ? <IconMinimize /> : <IconMaximize />}
          </button>
        </header>
      )}
      {subject === 'game' ? <ConstrutorConferencia /> : null}
      {subject === 'game' ? (
        <>
          <UmaMudancaUmTeste />
          <InventorPartes />
        </>
      ) : null}
      <div
        className={cn(
          'relative min-h-0',
          cena ? 'sz-cena-palco' : 'flex-1',
          claro && !cena && 'sz-jogo__quadro',
        )}
        style={
          cena && !claro && width > 0
            ? ({
                '--sz-cena-altura': `${Math.round(width * CENA_STAGE_RATIO) + CENA_STAGE_BAR_PX}px`,
              } as CSSProperties)
            : undefined
        }
      >
        {children}
        {state &&
        ((cards === 'all' && state.phase === 'idle') ||
          (state.phase === 'error' && state.errorKind === 'runtime')) ? (
          <div
            className={cn(
              'absolute inset-0 flex items-center justify-center overflow-auto',
              claro ? 'sz-jogo__aviso' : 'bg-sz-bg p-4',
            )}
          >
            <ProStageState
              state={state}
              subject={subject}
              flavor="classic"
              idleHintKey="pro.stage.idle.hint.blocks"
              seeProblemKey={state.errorAt ? 'stage.showBlock' : 'stage.seeProblems'}
              onRun={run}
              onSeeProblem={state.errorAt ? onShowBlock : onOpenProblems}
            />
          </div>
        ) : null}
      </div>
      {cena ? (
        <div className="sz-cena-arrumacao-slot" style={{ minHeight: CENA_PANEL_MIN_PX }}>
          <Suspense fallback={null}>
            <CenaArrumacao />
          </Suspense>
        </div>
      ) : null}
      {/* No Explorador, o Rodar e o Parar são os do palco, em qualquer tamanho. */}
      {phone && claro && !doExplorador ? (
        <div className="sz-jogo__pe">
          <RodarEParar alvo={liveTargets} />
        </div>
      ) : null}
      {phone && !claro ? (
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-sz-border bg-sz-panel p-2">
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--primary"
            data-live-target={liveTargets ? 'studio-run' : undefined}
            disabled={!canRun}
            onClick={run}
          >
            {phase && proRunLabelKey({ phase, held }) === 'run.runAgain' ? (
              <IconRefresh />
            ) : (
              <IconPlay />
            )}
            <span>{t(proRunLabelKey(phase ? { phase, held } : null))}</span>
          </button>
          <button
            type="button"
            className="sz-pro-btn"
            data-live-target={liveTargets ? 'studio-stop' : undefined}
            disabled={!canStop}
            onClick={() => api.getState().actions?.stop()}
          >
            <IconStop />
            <span>{t('run.stop')}</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}

/**
 * A fiação do palco clássico num modo (Blocos, Ponte, Python): o "Jogo maior" (o `PanelGroup`
 * do modo passa a dividir meio a meio), o tamanho celular e o `revealStage` que a barra chama
 * junto com o Rodar (no largo mostra o palco escondido; no estreito abre a aba do jogo).
 * `normal`/`large` são os tamanhos dos painéis do modo, na ordem do `PanelGroup`.
 */
export function useClassicStage(
  sizes: { normal: number[]; large: number[] },
  showPreview: boolean,
) {
  const { width, isNarrow } = useStudioLayout()
  const group = useRef<ImperativePanelGroupHandle>(null)
  const stageLarge = useUIStore((s) => s.stageLarge)
  const setStageLarge = useUIStore((s) => s.setStageLarge)
  const setShowPreview = useUIStore((s) => s.setShowPreview)
  const api = useProRunApi()
  const highlight = useHighlightStoreApi()
  const setClassicDock = useUIStore((s) => s.setClassicDock)
  const [previewRequest, setPreviewRequest] = useState(0)
  // No estreito blocos, jogo e mensagens são abas: "Mostrar o bloco" traz a aba dos blocos e
  // "Ver em Problemas" a das mensagens (os pedidos sobem e o `NarrowPanels` troca a aba).
  const [editorRequest, setEditorRequest] = useState(0)
  const [dockRequest, setDockRequest] = useState(0)
  // A aba à vista no estreito (o `NarrowPanels` avisa): no celular, o alvo ao vivo do Rodar é o
  // botão flutuante enquanto a criança está nos blocos, e o par do palco na aba do jogo.
  const [narrowTab, setNarrowTab] = useState('')
  const sizesRef = useRef(sizes)
  sizesRef.current = sizes
  useEffect(() => {
    if (!showPreview || isNarrow) return
    group.current?.setLayout(stageLarge ? sizesRef.current.large : sizesRef.current.normal)
  }, [stageLarge, showPreview, isNarrow])
  useEffect(() => {
    api.getState().setRevealStage(() => {
      if (isNarrow) setPreviewRequest((n) => n + 1)
      else setShowPreview(true)
    })
    return () => api.getState().setRevealStage(null)
  }, [api, isNarrow, setShowPreview])
  // Jogo escondido no largo (⋯ → "Mostrar o jogo" desligado): a prévia sai de cena e leva o
  // Rodar dela junto. O palco publica no lugar um Rodar que traz o jogo de volta já rodando,
  // senão a barra ficaria com Rodar e Parar apagados sem dizer por quê. A prévia, ao voltar,
  // publica o dela por cima (a limpeza daqui só apaga o que ainda for daqui).
  const previewConfigured = useStudioConfig().preview
  const observer = useProjectStore((s) => s.editingAccess === 'observer')
  const setPreviewRunning = useUIStore((s) => s.setPreviewRunning)
  const ui = useUIStoreApi()
  useEffect(() => {
    if (showPreview || isNarrow || !previewConfigured) return
    const actions: ProRunActions = {
      run: () => {
        ui.setState({ cenaRodarAoAbrir: true })
        setPreviewRunning(true)
        setShowPreview(true)
      },
      stop: () => {},
    }
    api.getState().publish({ phase: 'idle', canRun: !observer, canStop: false }, actions)
    return () => {
      if (api.getState().actions === actions) api.getState().publish(null, null)
    }
  }, [
    showPreview,
    isNarrow,
    previewConfigured,
    observer,
    api,
    ui,
    setPreviewRunning,
    setShowPreview,
  ])
  const phone = proLayoutTier(width) === 'phone'
  return {
    group,
    previewRequest,
    editorRequest,
    dockRequest,
    phone,
    setNarrowTab,
    stageLiveTargets: !phone || narrowTab === 'preview',
    toggleLarge: () => setStageLarge(!stageLarge),
    /** Depois do pedido ao editor (`revealBlock`), no estreito traz a aba dos blocos. */
    revealBlocks: () => {
      if (isNarrow) setEditorRequest((n) => n + 1)
    },
    showBlock: () => {
      highlight.getState().revealBlock({ kind: 'runtime' })
      if (isNarrow) setEditorRequest((n) => n + 1)
    },
    openProblems: () => {
      setClassicDock('problems')
      if (isNarrow) setDockRequest((n) => n + 1)
    },
  }
}

/**
 * O Rodar flutuando sobre os blocos no celular (como no Pro): a barra de cima não tem o par nesse
 * tamanho. Rodar também traz a aba do jogo (`revealStage`). Leva o alvo ao vivo do Rodar.
 */
export function ClassicRunFab(): JSX.Element {
  const t = useT()
  const api = useProRunApi()
  const { phase, held, canRun } = useProRun(
    useShallow((s) => ({
      phase: s.state?.phase ?? null,
      held: s.state?.held === true,
      canRun: Boolean(s.actions && s.state?.canRun),
    })),
  )
  const { explorador } = useStudioConfig()
  const kids = useTelaDoKids()
  const key = proRunLabelKey(phase ? { phase, held } : null)
  const run = () => {
    const { actions, revealStage } = api.getState()
    actions?.run()
    revealStage?.()
  }
  // O mesmo Rodar do palco dele: verde, com a bandeira.
  if (explorador)
    return (
      <Botao
        papel="terminar"
        icone={Flag}
        className="sz-jogo__rodar"
        data-live-target="studio-run"
        disabled={!canRun}
        onClick={run}
      >
        {t('run.run')}
      </Botao>
    )
  if (kids) return <BotaoDeRodar className="sz-jogo__rodar" />
  return (
    <button
      type="button"
      className="sz-pro-fab"
      data-live-target="studio-run"
      disabled={!canRun}
      onClick={run}
    >
      {key === 'run.runAgain' ? <IconRefresh /> : <IconPlay />}
      <span>{t(key)}</span>
    </button>
  )
}
