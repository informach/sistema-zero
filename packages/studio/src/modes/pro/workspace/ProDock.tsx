import { Eye, Sparkles } from 'lucide-react'
import { type JSX, lazy, Suspense, useContext, useEffect, useId, useMemo, useState } from 'react'
import { cn, ErrorBoundary } from '#ui'
import { LadrilhoDoArquivo } from '../../../components/code/LadrilhoDoArquivo'
import { proFileBaseName, proFileKind } from '../../../components/code/proFileKinds'
import { ConsolePanel } from '../../../components/console/ConsolePanel'
import { AbasDaGaveta } from '../../../components/layout/AbasDaGaveta'
import { renderBottomPanel, useVisibleBottomTabs } from '../../../components/layout/bottomTabs'
import { CartaoDeProblema } from '../../../components/layout/CartaoDeProblema'
import { SectionErrorFallback } from '../../../components/layout/ErrorViews'
import type { ProjectTree } from '../../../core/proProject'
import type { ProAnalysisState, ProEditorDiagnostic } from '../../../monaco/pro/session'
import { glossErrorMessage } from '../../../state/errorGloss'
import { isCurrentPageError, useLogsStore } from '../../../state/logsStore'
import { useProjectStore } from '../../../state/projectStore'
import { useProRun } from '../../../state/proRun'
import { StudioStoresContext } from '../../../state/storesContext'
import { useUIStore, useUIStoreApi } from '../../../state/uiStore'
import { useStudioConfig } from '../../../studio/config'
import { useT } from '../../../studio/i18n'
import {
  useStudioMultiplayerChild,
  useStudioMultiplayerLab,
  useStudioMultiplayerSchool,
} from '../../../studio/multiplayer-lab'
import { currentProDiagnostics } from './diagnostics'
import type { ProWorkspaceBottom } from './model'

export { currentProDiagnostics } from './diagnostics'

type DockTab = Exclude<ProWorkspaceBottom, 'closed'>

/** A cor da pílula de cada gravidade, nos outros apps. */
const PILULA = {
  error: 'sz-pro-pill--error',
  warning: 'sz-pro-pill--wait',
  info: 'sz-pro-pill--prep',
} as const

// As abas Investigar e Desempenho (proposta aprovada em 20/11/2026) só baixam quando abrem.
const ProInvestigatePanel = lazy(async () => ({
  default: (await import('../../../components/devtools/ProInvestigatePanel')).ProInvestigatePanel,
}))
const PerformancePanel = lazy(async () => ({
  default: (await import('../../../components/devtools/PerformancePanel')).PerformancePanel,
}))
// Meus testes no Pro: os testes rodam no executor do servidor (o host entrega o adaptador).
const StudentTestsPanel = lazy(async () => ({
  default: (await import('../../../components/devtools/StudentTestsPanel')).StudentTestsPanel,
}))
// MP-50: as quatro telas e a sala online do Pro JavaScript, como na gaveta do Clássico.
const EditorMultiplayerPanel = lazy(
  () => import('../../../official-extensions/multiplayer/editorHost/EditorMultiplayerPanel'),
)
const PlayTogetherPanel = lazy(
  () => import('../../../official-extensions/multiplayer/editorHost/PlayTogetherPanel'),
)

function diagnosticHint(code: number | string, source?: ProEditorDiagnostic['source']) {
  if (source === 'pyright') {
    if (code === 'reportUndefinedVariable')
      return 'Este nome ainda não foi definido. Confira a escrita e onde ele foi criado.'
    if (code === 'reportMissingImports' || code === 'reportMissingModuleSource')
      return 'Confira o nome do módulo e se ele está disponível neste projeto Python.'
    if (
      code === 'reportArgumentType' ||
      code === 'reportAssignmentType' ||
      code === 'reportCallIssue'
    )
      return 'Confira os valores e argumentos usados nesta linha.'
    return 'Confira a mensagem e a linha indicada. Em Python, a indentação também organiza o código.'
  }
  if (code === 2307) return 'Confira se o caminho do arquivo ou o nome da biblioteca está certo.'
  if (code === 2322 || code === 2345)
    return 'O valor usado aqui tem um tipo diferente do esperado. Confira a linha indicada.'
  if (code === 2304)
    return 'Este nome ainda não foi definido. Confira a escrita ou onde ele foi criado.'
  if (code === 1005 || code === 1128)
    return 'Parece faltar uma parte da escrita do código. Confira parênteses, chaves e sinais nesta linha.'
  return 'Abra a linha indicada e confira a mensagem técnica. Você também pode pedir uma dica ao Zappy.'
}

/**
 * A gaveta de baixo do workspace Pro (redesenho de 11/2026): um cartão com abas de verdade
 * (`role="tablist"`). JavaScript: "Mensagens do jogo" · "Problemas" · "Terminal" (avançado);
 * Python: "Problemas" · "Experimentar comandos" · "Mensagens do programa". Apertar a aba aberta
 * fecha a gaveta; "Abrir/Fechar" à direita faz o mesmo. Os Problemas viram cartões: o lugar
 * (arquivo e linha), a DICA como texto principal, "Ir para a linha N", "Pedir uma dica ao
 * Zappy" e o texto técnico dobrado. O console e o terminal continuam passando pelos portões do
 * host (`useVisibleBottomTabs`); o "Experimentar comandos" é o console com o campo de Python.
 */
export function ProDock({
  tree,
  diagnostics,
  selected,
  onSelect,
  navigate,
  analysis,
  investigate,
  python = false,
}: {
  tree: ProjectTree
  diagnostics: ProEditorDiagnostic[] | null
  selected: ProWorkspaceBottom
  onSelect: (tab: ProWorkspaceBottom) => void
  navigate: (path: string, line: number, column?: number) => void
  analysis?: ProAnalysisState
  investigate?: (item: ProEditorDiagnostic) => void
  python?: boolean
}): JSX.Element {
  const t = useT()
  const allowed = useVisibleBottomTabs()
  const config = useStudioConfig()
  const entries = useLogsStore((state) => state.entries)
  // Só os erros de execução da página do jogo que está aberta: os de uma página anterior (antes de
  // o Vite recarregar o jogo consertado) não valem mais.
  const pageLoadedAt = useProRun((state) => state.pageLoadedAt)
  const problems = useMemo(
    () => currentProDiagnostics(diagnostics ?? [], tree),
    [diagnostics, tree],
  )
  const runtime = useMemo(
    () =>
      [
        ...new Map(
          entries
            .filter((entry) => isCurrentPageError(entry, pageLoadedAt))
            .map((entry) => [entry.text, entry]),
        ).values(),
      ].slice(-50),
    [entries, pageLoadedAt],
  )
  const count = problems.length + runtime.length
  const hasConsole = allowed.some((item) => item.id === 'console')
  // O "Experimentar comandos" depende só do portão do HOST: esconder "Mensagens do programa"
  // pelo menu ⋯ (a preferência que o `useVisibleBottomTabs` cruza) não pode levar o REPL junto.
  const hasRepl = python && config.console
  const hasTerminal = !python && allowed.some((item) => item.id === 'terminal')
  const serverTests = useContext(StudioStoresContext)?.studentTestsServer ?? null
  const hasServerTests = !python && serverTests !== null
  const subject = python ? 'program' : 'game'
  // A aba "Quatro jogadores" (laboratório da equipe) ou "Jogar junto" (a criança que abre salas),
  // com o Multiplayer instalado: a mesma regra da gaveta do Clássico (`classicDockTabs.ts`).
  const multiplayerLab = useStudioMultiplayerLab()
  const multiplayerChild = useStudioMultiplayerChild() && !multiplayerLab
  const multiplayerSchool = useStudioMultiplayerSchool() && multiplayerChild
  const multiplayerInstalled = useProjectStore((s) =>
    Boolean(s.project?.installedExtensions?.some((extension) => extension.id === 'multiplayer')),
  )
  const hasMultiplayer = !python && (multiplayerLab || multiplayerChild) && multiplayerInstalled
  const playTogetherKey = multiplayerSchool ? 'pro.dock.playWithClass' : 'pro.dock.playTogether'
  const tabs: DockTab[] = python
    ? [
        'problems',
        ...(hasRepl ? (['repl'] as const) : []),
        ...(hasConsole ? (['console'] as const) : []),
      ]
    : [
        ...(hasConsole ? (['console'] as const) : []),
        'problems',
        'investigate',
        'performance',
        ...(hasServerTests ? (['tests'] as const) : []),
        ...(hasMultiplayer ? (['multiplayer'] as const) : []),
        ...(hasTerminal ? (['terminal'] as const) : []),
      ]
  const active: ProWorkspaceBottom = (tabs as string[]).includes(selected) ? selected : 'closed'
  const [visited, setVisited] = useState<Set<string>>(() => new Set([selected]))
  const id = useId()
  useEffect(() => {
    if (active !== 'closed')
      setVisited((previous) => (previous.has(active) ? previous : new Set([...previous, active])))
  }, [active])
  const label = (tab: DockTab) =>
    tab === 'console'
      ? t(`pro.dock.messages.${subject}`)
      : tab === 'problems'
        ? t('pro.dock.problems')
        : tab === 'terminal'
          ? t('pro.dock.terminal')
          : tab === 'investigate'
            ? t('pro.dock.investigate')
            : tab === 'performance'
              ? t('pro.dock.performance')
              : tab === 'tests'
                ? t('pro.dock.tests')
                : tab === 'multiplayer'
                  ? t(multiplayerChild ? playTogetherKey : 'pro.dock.multiplayer')
                  : t('pro.dock.repl')
  const open = active !== 'closed'
  // A medida para quando a gaveta fecha, como a frase da aba promete (a mesma do clássico).
  const ui = useUIStoreApi()
  const measuring = useUIStore((state) => state.measuring)
  useEffect(() => {
    if (!open && measuring) ui.setState({ measuring: false })
  }, [open, measuring, ui])
  useEffect(() => () => ui.setState({ measuring: false }), [ui])
  return (
    <section className="sz-pro-dock" aria-label={t('pro.dock.label')}>
      <AbasDaGaveta
        id={id}
        abas={tabs}
        aberta={active}
        nome={label}
        marca={(tab) => {
          if (tab === 'terminal')
            return <span className="sz-pro-tag">{t('pro.dock.advanced')}</span>
          if (tab === 'console' && entries.length)
            return <span className="sz-pro-badge sz-pro-badge--quiet">{entries.length}</span>
          if (tab !== 'problems') return null
          if (count) return <span className="sz-pro-badge">{count}</span>
          return diagnostics !== null && (analysis?.status ?? 'ready') === 'ready' ? (
            <span className="sz-pro-badge sz-pro-badge--ok">
              <span aria-hidden="true">✓</span>
              <span className="sr-only">{t('pro.dock.noProblems')}</span>
            </span>
          ) : null
        }}
        onEscolher={(tab) => {
          setVisited((previous) => new Set([...previous, tab]))
          onSelect(active === tab ? 'closed' : tab)
        }}
        onAbrir={() => onSelect(open ? 'closed' : (tabs[0] ?? 'problems'))}
      />
      <div hidden={!open} className="sz-pro-dock__body">
        <div
          id={`${id}-problems`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-problems`}
          hidden={active !== 'problems'}
          className="h-full space-y-2 overflow-auto p-3"
        >
          {(analysis?.status === 'pending' || (!analysis && diagnostics === null)) && (
            <p role="status" className="text-sm text-sz-fg-mute">
              {t('pro.problems.analysing')}
            </p>
          )}
          {analysis?.status === 'error' && (
            <p role="alert" className="text-sm text-sz-error">
              {t('pro.problems.analysisFailed', { message: analysis.message })}
            </p>
          )}
          {diagnostics && diagnostics.length >= 100 && (
            <p className="text-sm text-sz-fg-mute">{t('pro.problems.limited')}</p>
          )}
          {diagnostics && diagnostics.length > problems.length && (
            <p className="text-sm text-sz-fg-mute">{t('pro.problems.waiting')}</p>
          )}
          {!count &&
            diagnostics !== null &&
            diagnostics.length === 0 &&
            (!analysis || analysis.status === 'ready') && (
              <p className="text-sm">{t('pro.problems.none')}</p>
            )}
          {problems.map((item) => {
            const severity =
              item.severity === 'warning' ? 'warning' : item.severity === 'info' ? 'info' : 'error'
            return (
              <CartaoDeProblema
                key={`${item.path}:${item.line}:${item.column}:${item.code}:${item.message}`}
                tom={severity === 'error' ? 'falha' : severity === 'warning' ? 'aviso' : 'neutro'}
                titulo={t('pro.problems.where', {
                  file: proFileBaseName(item.path),
                  line: item.line,
                })}
                alto={
                  <p className="m-0 flex items-center gap-2 text-xs font-bold text-sz-fg-soft">
                    <LadrilhoDoArquivo menor kind={proFileKind(item.path)} />
                    <span className="min-w-0 truncate" title={item.path}>
                      {t('pro.problems.where', {
                        file: proFileBaseName(item.path),
                        line: item.line,
                      })}
                    </span>
                    <span className={cn('sz-pro-pill sz-pro-pill--quiet', PILULA[severity])}>
                      {t(`pro.problems.${severity}`)}
                    </span>
                  </p>
                }
                acoes={[
                  {
                    nome: t('pro.problems.goTo', { line: item.line }),
                    rotulo: t('pro.problems.goToLabel', { path: item.path, line: item.line }),
                    icone: Eye,
                    principal: true,
                    onClick: () => navigate(item.path, item.line, item.column),
                  },
                  ...(investigate
                    ? [
                        {
                          nome: t('pro.problems.askZappy'),
                          icone: Sparkles,
                          onClick: () => investigate(item),
                        },
                      ]
                    : []),
                ]}
                tecnico={`${
                  item.source === 'pyright'
                    ? `Python · Pyright · ${item.code}`
                    : `TypeScript · TS${item.code}`
                }\n${item.message}`}
              >
                {diagnosticHint(item.code, item.source)}
              </CartaoDeProblema>
            )
          })}
          {runtime.map((entry) => (
            <CartaoDeProblema
              key={entry.id}
              tom="falha"
              titulo={t(`pro.problems.runtime.${subject}`)}
              tecnico={entry.errorStack ?? entry.text}
            >
              {glossErrorMessage(entry.text) ?? t('pro.problems.runtimeFallback')}
            </CartaoDeProblema>
          ))}
          {(problems.length >= 100 || runtime.length >= 50) && (
            <p className="text-xs">{t('pro.problems.capped')}</p>
          )}
        </div>
        {active === 'multiplayer' ? (
          <div
            id={`${id}-multiplayer`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-multiplayer`}
            className="h-full overflow-auto p-3"
          >
            {/* Sair da aba encerra a partida, como no Clássico: o painel só monta aberto. */}
            <ErrorBoundary
              label="multiplayer"
              fallback={(props) => (
                <SectionErrorFallback
                  {...props}
                  title={t(multiplayerChild ? playTogetherKey : 'pro.dock.multiplayer')}
                />
              )}
            >
              <Suspense fallback={null}>
                {multiplayerChild ? <PlayTogetherPanel /> : <EditorMultiplayerPanel />}
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : null}
        {tabs
          .filter(
            (tab): tab is 'investigate' | 'performance' | 'tests' =>
              tab === 'investigate' || tab === 'performance' || tab === 'tests',
          )
          .map((tab) => (
            <div
              key={tab}
              id={`${id}-${tab}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${tab}`}
              hidden={active !== tab}
              className="h-full overflow-auto p-3"
            >
              {(visited.has(tab) || active === tab) && (
                <ErrorBoundary
                  label={tab}
                  fallback={(props) => (
                    <SectionErrorFallback {...props} title={t(`pro.dock.${tab}`)} />
                  )}
                >
                  <Suspense fallback={null}>
                    {tab === 'investigate' ? (
                      <ProInvestigatePanel tree={tree} navigate={navigate} />
                    ) : tab === 'tests' ? (
                      <StudentTestsPanel />
                    ) : (
                      <PerformancePanel />
                    )}
                  </Suspense>
                </ErrorBoundary>
              )}
            </div>
          ))}
        {tabs
          .filter(
            (tab): tab is 'console' | 'terminal' | 'repl' =>
              tab === 'console' || tab === 'terminal' || tab === 'repl',
          )
          .map((tab) => (
            <div
              key={tab}
              id={`${id}-${tab}`}
              role="tabpanel"
              aria-labelledby={`${id}-tab-${tab}`}
              hidden={active !== tab}
              className="h-full"
            >
              {(visited.has(tab) || active === tab) &&
                (tab === 'terminal' ? (
                  renderBottomPanel('terminal')
                ) : (
                  <ErrorBoundary
                    label="console"
                    fallback={(props) => (
                      <SectionErrorFallback {...props} title="O console falhou ao carregar" />
                    )}
                  >
                    <ConsolePanel variant={tab === 'repl' ? 'repl' : 'messages'} />
                  </ErrorBoundary>
                ))}
            </div>
          ))}
      </div>
    </section>
  )
}
