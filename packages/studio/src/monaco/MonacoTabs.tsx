import Editor, { type OnChange, type OnMount } from '@monaco-editor/react'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type * as monacoNs from 'monaco-editor'
import type { JSX, ReactNode } from 'react'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useMeasuredWidth } from '../hooks/useMeasuredWidth'
import { useProjectStoreApi } from '../state/projectStore'
import { clearZappyMarks, zappyMarksFor } from '../state/zappyMarks'
import { useStudioCodeObservation } from '../studio/code-observation'
import { inferLanguage } from './languages'
import {
  buildMonacoModelPath,
  disposeModelsForPathPrefix,
  getMonacoModelPath,
  isModelInPathPrefix,
  isMonacoModelSynchronizing,
  reserveMonacoModelUri,
  resolveModelPathPrefix,
  synchronizeMonacoModel,
} from './modelPaths'
import { proLanguage } from './pro/languages'
import type {
  attachProLanguageService,
  ProEditorDiagnostic,
  ProLanguageSession,
  ProProjectLanguageInput,
} from './pro/session'
import {
  configureMonacoWorkers,
  getMonacoModelRegistry,
  loadLanguageServices,
  monacoThemeName,
  prewarmEditorModels,
  warmupMonacoLanguageServices,
} from './workers'

configureMonacoWorkers()

/**
 * Abaixo desta largura do PRÓPRIO contêiner do editor (não do Studio inteiro), o
 * cabeçalho compacta: o botão "Formatar" vira só ícone. Medido por
 * `ResizeObserver`, então acompanha o arraste do split do `PanelGroup` — o editor
 * encolhe na Ponte (3 painéis) ou quando o aluno reduz o painel, e o cabeçalho
 * reage à largura REAL dele, não à da página.
 */
const MONACO_COMPACT_MAX_PX = 560

export interface MonacoTabsFile {
  name: string
  value: string
}

export interface MonacoHiddenArea {
  startLine: number
  endLine: number
}

// O widget standalone implementa esta API (é a mesma usada pelo folding e pelo
// diff editor), mas o pacote não a expõe em IStandaloneCodeEditor.
interface MonacoHiddenAreaEditor extends monacoNs.editor.IStandaloneCodeEditor {
  setHiddenAreas(ranges: monacoNs.IRange[], source?: string): void
}

export interface MonacoCursorPosition {
  file: string
  line: number
  column: number
  /**
   * true = gesto EXPLÍCITO do aluno (clique/navegação por teclado). Digitar
   * também move o cursor, mas com reason NotSet — consumidores que sincronizam
   * seleção (Ponte código→bloco) filtram por isto para não puxar a seleção a
   * cada tecla.
   */
  explicit: boolean
}

// monaco.editor.CursorChangeReason.Explicit (o enum é valor; o import de
// 'monaco-editor' aqui é type-only de propósito — não pagar o módulo inteiro).
const CURSOR_CHANGE_REASON_EXPLICIT = 3

// Espera do Formatar pelo provider: o registro é ASSÍNCRONO mesmo com as
// contribuições estáticas (onLanguage → import do chunk do modo). Não há evento
// público de "provider registrado" no Monaco standalone, então o handleFormat
// faz poll da API pública `action.isSupported()` (reflete a precondição
// `editorHasDocumentFormattingProvider` do model ativo) dentro desta janela.
let formatWaitIntervalMs = 100
let formatWaitTimeoutMs = 4000
// Teto do PRÓPRIO `action.run()`: com o worker de linguagem morto (ex.: COEP
// sem header no chunk do worker → fallback de main thread quebrado), o pedido
// de formatação NUNCA resolve — sem o teto, o `finally` não roda e o busy
// prende o botão para sempre ("só deixa clicar uma vez"). O run atrasado que
// eventualmente resolver ainda formata (inofensivo); o teto só solta a UI.
let formatRunTimeoutMs = 10_000

/** Encurta as esperas do Formatar nos testes (a suíte não usa fake timers). */
export function setFormatWaitForTests(
  intervalMs: number,
  timeoutMs: number,
  runTimeoutMs = formatRunTimeoutMs,
): void {
  formatWaitIntervalMs = intervalMs
  formatWaitTimeoutMs = timeoutMs
  formatRunTimeoutMs = runTimeoutMs
}

// Linguagens cujo language service registra provider de formatação (JSON entra
// pelo serviço próprio; markdown/xml/plaintext são só colorização/texto).
const FORMATTABLE_LANGUAGES: ReadonlySet<string> = new Set([
  'html',
  'css',
  'javascript',
  'typescript',
  'sz-pro-typescript',
  'sz-pro-javascript',
  'json',
  'python',
])

/**
 * Por que uma formatação pedida não aconteceu — consumido pelos modos para dar
 * feedback VISÍVEL ao aluno (Console da IDE); os `console.warn` internos ficam
 * como diagnóstico de DevTools.
 */
export type MonacoFormatIssue = 'services-failed' | 'action-missing' | 'no-provider' | 'run-failed'

export interface MonacoHighlight {
  file: string
  startLine: number
  endLine: number
  startColumn?: number
  endColumn?: number
  /**
   * Valor que muda a cada pedido de realce (mesmo para a mesma faixa). Faz o
   * efeito re-rolar/re-realçar ao re-selecionar o mesmo bloco. Não afeta o range.
   */
  nonce?: number
}

export interface MonacoTabsProps {
  /** Isolated Pro service; includes closed source files and actual installed declarations. */
  proProject?: ProProjectLanguageInput
  onProDiagnostics?: (items: ProEditorDiagnostic[]) => void
  onProAnalysis?: (state: import('./pro/session').ProAnalysisState) => void
  onProLanguageReady?: (session: ProLanguageSession | null) => void
  files: MonacoTabsFile[]
  activeFile?: string
  /** Return the accepted source when a synchronous document policy rejects this edit. */
  onChange:
    | ((fileName: string, value: string) => void)
    | ((fileName: string, value: string) => { rejectedValue: string } | undefined)
  onActiveFileChange?: (fileName: string) => void
  onCursorChange?: (pos: MonacoCursorPosition) => void
  /** Faixa de linhas para destacar e rolar até o topo no arquivo indicado. */
  highlight?: MonacoHighlight | null
  theme?: 'vs-dark' | 'light'
  /** Tamanho da fonte (px). Reativo: muda imediatamente quando o pai atualiza. */
  fontSize?: number
  readOnly?: boolean
  indentSize?: 2 | 4
  className?: string
  /** Conteúdo extra renderizado à direita da fila de abas. */
  tabsRightSlot?: JSX.Element
  /**
   * Substitui o cabeçalho INTEIRO (abas + Formatar + `tabsRightSlot`) por um desenho do chamador,
   * que recebe o estado interno de que precisa (redesenho do Pro, 11/2026: a faixa única sobre o
   * código). Trocar, fechar e fixar aba continuam passando pelos callbacks de sempre. Sem o slot,
   * nada muda (a Ponte clássica).
   */
  headerSlot?: (context: MonacoHeaderContext) => ReactNode
  /** Linhas de infraestrutura que podem ficar recolhidas no arquivo exibido. */
  hiddenAreas?: (file: MonacoTabsFile) => readonly MonacoHiddenArea[]
  /**
   * Rótulo do botão "Formatar" (i18n fica no app; o pacote é genérico). Quando
   * omitido, o botão não é exibido. O atalho Shift+Alt+F continua funcionando
   * independentemente deste botão.
   */
  formatLabel?: string
  /**
   * O nome que a aba MOSTRA para cada arquivo (redesenho do clássico, 11/2026: "Página",
   * "Estilo", "Programa"). O nome do arquivo segue na dica e no nome acessível.
   */
  tabLabels?: Readonly<Record<string, string>>
  /**
   * Chamado quando uma formatação pedida NÃO acontece (serviços falharam,
   * provider ausente após a espera, ação indisponível ou erro ao rodar). Os
   * modos usam para avisar o aluno no Console da IDE — sem isto a falha só
   * aparece em `console.warn` (invisível sem DevTools).
   */
  onFormatIssue?: (issue: MonacoFormatIssue) => void
  onFormatReady?: (run: (() => void) | null) => void
  /**
   * Decide se uma aba pode ser fechada (mostra o "×"). Fechar é só de UI: o
   * arquivo continua existindo; quem o reabre é o componente pai. Os arquivos
   * canônicos (index.html, style.css, script.js) devolvem `false` aqui.
   */
  canCloseFile?: (fileName: string) => boolean
  /** Chamado ao clicar no "×" de uma aba fechável. */
  onCloseFile?: (fileName: string) => void
  temporaryFile?: string | null
  onPinFile?: (fileName: string) => void
  /**
   * Prefixo do `path` dos models do Monaco (ex.: id do projeto). O `path` é o
   * identificador do model num registro GLOBAL que sobrevive ao desmonte do
   * componente; sem prefixo, projetos diferentes reusam o mesmo model
   * (`script.js`…) e o editor mostra o código do projeto anterior até trocar de
   * aba. Prefixar por projeto garante models distintos por projeto.
   *
   * Internamente este prefixo é AINDA salgado com um id estável por instância
   * (via `useId`) — ver `resolveModelPathPrefix`. Sem o sal, dois <Studio> no
   * mesmo `projectId` (rota /dual) compartilham os models globais e o desmonte
   * de um descarta os models vivos do outro.
   */
  modelPathPrefix?: string
  /**
   * O editor do Monaco depois de montado (e `null` quando sai). É por onde o Studio liga a pilha
   * de desfazer do código aos botões da barra (`useCodeHistory`) sem este pacote conhecer o
   * estado do Studio.
   */
  onEditorReady?: (
    editor: monacoNs.editor.IStandaloneCodeEditor | null,
    scope?: { modelPathPrefix: string },
  ) => void
}

/** O que o cabeçalho de fora (`headerSlot`) recebe deste editor. */
export interface MonacoHeaderContext {
  files: readonly MonacoTabsFile[]
  active: string
  setActive: (fileName: string) => void
  temporaryFile: string | null
  canClose: (fileName: string) => boolean
  closeFile: (fileName: string) => void
  pinFile: (fileName: string) => void
  format: () => void
  formatBusy: boolean
  /** A aba ativa tem formatador (README.md, .svg e texto puro não têm). */
  canFormat: boolean
  /** O PRÓPRIO contêiner do editor está estreito (abaixo de 480px). */
  compact: boolean
}

/** Ícone "formatar" (linhas alinhadas) — usado no botão compacto, sem dep externa. */
function FormatGlyph(): JSX.Element {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="14" y2="12" />
      <line x1="4" y1="18" x2="18" y2="18" />
    </svg>
  )
}

function clampLine(line: number, model: monacoNs.editor.ITextModel): number {
  return Math.min(Math.max(1, line), model.getLineCount())
}

function toMonacoRange(
  highlight: MonacoHighlight,
  model: monacoNs.editor.ITextModel,
): monacoNs.IRange {
  const startLine = clampLine(highlight.startLine, model)
  const endLine = Math.max(startLine, clampLine(highlight.endLine, model))
  const startColumn = Math.min(
    Math.max(1, highlight.startColumn ?? 1),
    model.getLineMaxColumn(startLine),
  )
  const maxEndColumn = model.getLineMaxColumn(endLine)
  const minEndColumn = startLine === endLine ? startColumn : 1
  const endColumn = Math.min(
    Math.max(minEndColumn, highlight.endColumn ?? maxEndColumn),
    maxEndColumn,
  )

  return {
    startLineNumber: startLine,
    startColumn,
    endLineNumber: endLine,
    endColumn,
  }
}

function scheduleLanguageServicesLoad(): () => void {
  if (typeof window === 'undefined') return () => {}

  let cancelled = false
  let idleHandle: ReturnType<typeof requestIdleCallback> | null = null

  const run = () => {
    if (cancelled) return
    // Força o worker do TS (chunk do WORKER com o compilador, ~11 MB,
    // off-main-thread) a inicializar AGORA, no idle — não na 1ª vez que o aluno
    // pede autocomplete no script.js. Os providers em si já registram no mount
    // (contribuições estáticas em ./workers).
    void warmupMonacoLanguageServices().catch(() => {})
  }

  const startIdleWork = () => {
    if (cancelled) return
    const requestIdle = window.requestIdleCallback
    if (typeof requestIdle === 'function') {
      idleHandle = requestIdle(run, { timeout: 2500 })
      return
    }
    run()
  }

  const frameHandle = window.requestAnimationFrame(startIdleWork)

  return () => {
    cancelled = true
    window.cancelAnimationFrame(frameHandle)
    if (idleHandle !== null) {
      window.cancelIdleCallback?.(idleHandle)
    }
  }
}

export function MonacoTabs({
  proProject,
  onProDiagnostics,
  onProAnalysis,
  onProLanguageReady,
  files,
  activeFile,
  onChange,
  onActiveFileChange,
  onCursorChange,
  highlight,
  theme = 'vs-dark',
  fontSize = 13,
  readOnly = false,
  indentSize = 2,
  className,
  tabsRightSlot,
  headerSlot,
  hiddenAreas,
  formatLabel,
  tabLabels,
  onFormatIssue,
  onFormatReady,
  canCloseFile,
  onCloseFile,
  temporaryFile,
  onPinFile,
  modelPathPrefix,
  onEditorReady,
}: MonacoTabsProps): JSX.Element {
  // Mede o PRÓPRIO contêiner (não o Studio): o cabeçalho compacta conforme a
  // largura real do editor, que muda ao arrastar o split do PanelGroup.
  const rootRef = useRef<HTMLDivElement>(null)
  const measuredWidth = useMeasuredWidth(rootRef)
  const compact = measuredWidth > 0 && measuredWidth < MONACO_COMPACT_MAX_PX
  // Id ESTÁVEL por instância: gerado uma vez por montagem do componente. Salga o
  // prefixo dos models para que dois <Studio> no mesmo `projectId` (rota /dual)
  // não compartilhem nem descartem os models um do outro no registro global.
  const instanceId = useId()
  const saltedPrefix = useMemo(
    () => resolveModelPathPrefix(modelPathPrefix, instanceId),
    [modelPathPrefix, instanceId],
  )
  const [internalActive, setInternalActive] = useState<string>(activeFile ?? files[0]?.name ?? '')
  const requested = activeFile ?? internalActive
  const file = files.find((f) => f.name === requested) ?? files[0]
  // Deriva o nome ativo do arquivo RESOLVIDO (não do pedido): se a aba ativa some
  // de `files` (fechar arquivo no modo não-controlado + fechável), `requested`
  // ainda aponta para o arquivo removido enquanto o editor cai em `files[0]`. Sem
  // derivar daqui, a fila de abas não realça nenhuma aba e o realce/cursor
  // comparam contra um nome que não existe mais. Manter `current` casado com o
  // model exibido garante que a aba ativa, o realce e o editor concordem.
  const current = file?.name ?? requested

  // Reconcilia o estado não-controlado quando a aba ativa deixa de existir em
  // `files`. Sem isso, `internalActive` fica preso no arquivo removido: uma
  // próxima mudança de `files` que reintroduza esse nome o reativaria por
  // engano, e o estado divergiria do que o editor exibe. Só roda no modo
  // não-controlado (controlado é responsabilidade do pai).
  useEffect(() => {
    if (activeFile !== undefined) return
    if (files.some((f) => f.name === internalActive)) return
    const fallback = files[0]?.name ?? ''
    if (fallback !== internalActive) setInternalActive(fallback)
  }, [activeFile, files, internalActive])
  const editorRef = useRef<monacoNs.editor.IStandaloneCodeEditor | null>(null)
  // View state (cursor/scroll) POR ABA, por INSTÂNCIA. O `saveViewState` do
  // @monaco-editor/react fica `false` de propósito (o Map global dele não tem
  // .delete e vazaria um estado por projeto pela vida da aba do navegador);
  // este Map morre com o componente e devolve o "lugar onde eu estava" ao
  // revisitar um arquivo na mesma sessão.
  const viewStatesRef = useRef(new Map<string, monacoNs.editor.ICodeEditorViewState | null>())
  const decorationsRef = useRef<monacoNs.editor.IEditorDecorationsCollection | null>(null)
  const activeHighlightRef = useRef<MonacoHighlight | null>(null)
  // Último `nonce` cuja SELEÇÃO já foi aplicada — evita re-selecionar (e roubar o
  // cursor) quando o highlight é só recomputado pelo reparse durante a digitação.
  const lastSelectionNonceRef = useRef<number | undefined>(undefined)
  const hiddenAreasAppliedRef = useRef(false)
  const onCursorChangeRef = useRef(onCursorChange)
  const [mountedEditor, setMountedEditor] = useState<monacoNs.editor.IStandaloneCodeEditor | null>(
    null,
  )
  const hasFile = Boolean(file)
  useEffect(() => {
    if (hasFile) return
    editorRef.current = null
    setMountedEditor(null)
    disposeModelsForPathPrefix(saltedPrefix, getMonacoModelRegistry())
    viewStatesRef.current.clear()
  }, [hasFile, saltedPrefix])

  const proMode = proProject !== undefined
  // Arquiteto (prancha F2): o trecho que veio do Zappy fica marcado até a criança mexer nele.
  const marcaZappy = useCreatorPresentation()?.band === 'arquiteto' && proMode
  const projectApi = useProjectStoreApi()
  const fileName = file?.name
  useEffect(() => {
    if (!marcaZappy || !mountedEditor || !fileName) return
    const marks = zappyMarksFor(projectApi)
    const collection = mountedEditor.createDecorationsCollection([])
    const draw = () => {
      const list = marks.getState().byFile[fileName] ?? []
      collection.set(
        list.flatMap((mark) => [
          {
            range: {
              startLineNumber: mark.startLine,
              startColumn: 1,
              endLineNumber: mark.endLine,
              endColumn: 1,
            },
            options: {
              isWholeLine: true,
              className: 'sz-zappy-line',
              linesDecorationsClassName: 'sz-zappy-gutter',
            },
          },
          {
            range: {
              startLineNumber: mark.endLine,
              startColumn: Number.MAX_SAFE_INTEGER,
              endLineNumber: mark.endLine,
              endColumn: Number.MAX_SAFE_INTEGER,
            },
            options: {
              after: {
                content: '  sugestão do Zappy · adapte e teste',
                inlineClassName: 'sz-zappy-label',
              },
            },
          },
        ]),
      )
    }
    draw()
    const unsubscribe = marks.subscribe(draw)
    // Só a edição da criança tira a marca: trocar o texto pelo programa (`isFlush`) não conta.
    const edits = mountedEditor.onDidChangeModelContent((event) => {
      if (event.isFlush || !mountedEditor.hasTextFocus()) return
      for (const change of event.changes)
        clearZappyMarks(
          projectApi,
          fileName,
          change.range.startLineNumber,
          change.range.endLineNumber + change.text.split('\n').length - 1,
        )
    })
    return () => {
      unsubscribe()
      edits.dispose()
      collection.clear()
    }
  }, [marcaZappy, mountedEditor, fileName, projectApi])
  const proInput = useRef(proProject)
  proInput.current = proProject
  const proNavigate = useRef(onActiveFileChange)
  proNavigate.current = onActiveFileChange
  const proDiagnostics = useRef(onProDiagnostics)
  proDiagnostics.current = onProDiagnostics
  const proAnalysis = useRef(onProAnalysis)
  proAnalysis.current = onProAnalysis
  const proSession = useRef<ReturnType<typeof attachProLanguageService> | null>(null)
  const proReady = useRef(onProLanguageReady)
  proReady.current = onProLanguageReady
  const [languageIssue, setLanguageIssue] = useState<string | null>(null)
  const [languageLoadFailed, setLanguageLoadFailed] = useState(false)
  const [languageAttempt, setLanguageAttempt] = useState(0)
  const hasJavaScriptFiles = files.some((item) =>
    ['javascript', 'typescript'].includes(inferLanguage(item.name)),
  )
  useEffect(
    () => (proMode || !hasJavaScriptFiles ? undefined : scheduleLanguageServicesLoad()),
    [proMode, hasJavaScriptFiles],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: retry creates a fresh worker and resends the complete project.
  useEffect(() => {
    if (!proMode || !mountedEditor) return
    let active = true
    let dispose: (() => void) | undefined
    setLanguageLoadFailed(false)
    setLanguageIssue('Conferindo código e bibliotecas…')
    proAnalysis.current?.({ status: 'pending' })
    void Promise.all([import('./pro/session'), import('monaco-editor/esm/vs/editor/editor.api.js')])
      .catch((error: unknown) => {
        // A rejected ES module load is cached by the browser. Recreating a worker
        // cannot repair it; keep editing available and require saving before reload.
        if (active) setLanguageLoadFailed(true)
        throw error
      })
      .then(([module, monaco]) => {
        if (!active) return
        const session = module.attachProLanguageService(
          monaco,
          saltedPrefix,
          () => proInput.current ?? { tree: {}, dependencies: {} },
          (message) => {
            if (active) setLanguageIssue(message)
          },
          {
            editor: mountedEditor,
            openFile: (path) => proNavigate.current?.(path),
            diagnostics: (items) => proDiagnostics.current?.(items),
            analysis: (state) => proAnalysis.current?.(state),
          },
        )
        proSession.current = session
        proReady.current?.(session)
        dispose = () => {
          session.dispose()
          if (proSession.current === session) proSession.current = null
          proReady.current?.(null)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          const message = error instanceof Error ? error.message : String(error)
          setLanguageIssue(message)
          proAnalysis.current?.({ status: 'error', message })
        }
      })
    return () => {
      active = false
      dispose?.()
    }
  }, [proMode, mountedEditor, saltedPrefix, languageAttempt])
  useEffect(() => {
    if (proProject) proSession.current?.update()
  }, [proProject])

  // Pré-cria os models das DEMAIS abas assim que o editor monta (a ativa já foi
  // criada pelo @monaco-editor/react). Sem isto, a 1ª visita a cada aba criava o
  // model + instanciava o worker da linguagem ON-DEMAND e o editor "piscava" uma
  // vez por aba até estabilizar; pré-criar move esse custo para o carregamento do
  // editor e deixa a troca de abas instantânea. Roda uma vez por instância.
  const prewarmedRef = useRef(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `files` é lido só para o conteúdo inicial dos models; o `prewarmedRef` garante 1 execução
  useEffect(() => {
    if (!mountedEditor || prewarmedRef.current) return
    prewarmedRef.current = true
    prewarmEditorModels(
      saltedPrefix,
      files.map((f) => ({
        name: f.name,
        language: proMode ? proLanguage(inferLanguage(f.name)) : inferLanguage(f.name),
        value: f.value,
      })),
    )
  }, [mountedEditor, saltedPrefix, proMode])

  useEffect(() => {
    const prefix = saltedPrefix
    return () => {
      disposeModelsForPathPrefix(prefix, getMonacoModelRegistry())
    }
  }, [saltedPrefix])

  // Reconcilia o registro GLOBAL de models a cada mudança do conjunto de
  // arquivos: fechar uma aba tira o arquivo de `files`, mas o
  // `@monaco-editor/react` NÃO descarta o model antigo — e a varredura no
  // desmonte só roda no fim da sessão. Sem isto, cada aba fechada deixa um model
  // vivo no registro até o componente desmontar (pior no ProCodeMode, com a
  // árvore de arquivos inteira). Descartamos aqui os models sob `saltedPrefix`
  // que não estão mais abertos, PRESERVANDO o model ativo do editor (descartá-lo
  // deixaria o editor sem documento até a próxima troca de aba). A varredura do
  // desmonte permanece como rede de segurança.
  useEffect(() => {
    if (!mountedEditor) return
    const openPaths = new Set(files.map((f) => buildMonacoModelPath(saltedPrefix, f.name)))
    const activeModelPath = (() => {
      const model = mountedEditor.getModel()
      return model ? getMonacoModelPath(model) : null
    })()
    for (const model of getMonacoModelRegistry().getModels()) {
      if (!isModelInPathPrefix(model, saltedPrefix)) continue
      const path = getMonacoModelPath(model)
      if (openPaths.has(path)) continue
      // Nunca descarta o model que o editor está exibindo agora.
      if (path === activeModelPath) continue
      model.dispose()
    }
  }, [files, saltedPrefix, mountedEditor])

  useEffect(() => {
    onCursorChangeRef.current = onCursorChange
  }, [onCursorChange])

  // O model do Monaco é a autoridade enquanto o aluno está digitando. Passar
  // `value` ao wrapper o torna controlado; no Firefox, uma inserção longa pode
  // produzir vários eventos no mesmo gesto e o eco atrasado de uma prop parcial
  // recoloca esse prefixo no model. Reconciliamos apenas mudanças realmente
  // externas: o eco normal já é igual ao conteúdo vivo e vira no-op.
  useEffect(() => {
    const model = mountedEditor?.getModel()
    if (!model || !file) return
    if (getMonacoModelPath(model) !== buildMonacoModelPath(saltedPrefix, file.name)) return
    const value = model.getValue()
    if (
      value === file.value ||
      value.replace(/\r\n|\r/g, '\n') === file.value.replace(/\r\n|\r/g, '\n')
    )
      return
    // Loading external source is not a learner edit. Monaco normalizes mixed
    // EOLs in setValue and emits synchronously; do not echo that into storage.
    synchronizeMonacoModel(model, () => model.setValue(file.value))
  }, [file, mountedEditor, saltedPrefix])

  const clearHighlightDecorations = useCallback(() => {
    decorationsRef.current?.clear()
  }, [])

  const setActive = useCallback(
    (name: string) => {
      if (activeFile === undefined) setInternalActive(name)
      onActiveFileChange?.(name)
    },
    [activeFile, onActiveFileChange],
  )

  // onChange e nome do arquivo ativo num ref → `handleChange` ESTÁVEL. Sem isto,
  // @monaco-editor/react descarta e re-assina o listener onDidChangeModelContent a
  // CADA render (a chave do efeito é a identidade do onChange). Espelha onCursorChangeRef.
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])
  const activeFileNameRef = useRef(file?.name)
  useEffect(() => {
    activeFileNameRef.current = file?.name
  }, [file?.name])
  const reconcilingRejectedEdit = useRef(false)
  const handleChange = useCallback<OnChange>((value, event) => {
    if (reconcilingRejectedEdit.current) return
    const editor = editorRef.current
    const model = editor?.getModel()
    if (model && isMonacoModelSynchronizing(model)) return
    const name = activeFileNameRef.current
    if (name === undefined) return
    const result = onChangeRef.current(name, value ?? '')
    if (
      !result ||
      typeof result !== 'object' ||
      !('rejectedValue' in result) ||
      typeof result.rejectedValue !== 'string' ||
      !model ||
      !editor ||
      model.getValue() === result.rejectedValue
    )
      return
    // A refusal is part of the same edit transaction. Append its compensation to
    // that undo group, so Undo/Redo cannot resurrect the rejected buffer. Unlike
    // setValue(), this preserves earlier accepted edits and their undo history.
    reconcilingRejectedEdit.current = true
    try {
      if (!event.isUndoing && !event.isRedoing && !event.isFlush) model.popStackElement()
      editor.executeEdits('studio.rejected-edit', [
        { range: model.getFullModelRange(), text: result.rejectedValue },
      ])
      editor.pushUndoStop()
    } finally {
      reconcilingRejectedEdit.current = false
    }
  }, [])

  // Busy do Formatar: desabilita o botão enquanto roda (feedback visível — sem
  // ele, latência/falha silenciosa é indistinguível de "quebrado") e barra
  // reentrância pelo ref (o state só pinta; o guard não pode depender de render).
  const [formatBusy, setFormatBusy] = useState(false)
  const formatBusyRef = useRef(false)
  // Espelha onChangeRef: mantém o handleFormat estável sem perder o callback vivo.
  const onFormatIssueRef = useRef(onFormatIssue)
  useEffect(() => {
    onFormatIssueRef.current = onFormatIssue
  }, [onFormatIssue])

  const handleFormat = useCallback(async () => {
    const editor = editorRef.current
    if (!editor || formatBusyRef.current) return
    formatBusyRef.current = true
    setFormatBusy(true)
    try {
      // As contribuições de linguagem são estáticas (ver ./workers); o aguardo
      // fica como cinto de segurança barato e ponto de injeção dos testes.
      try {
        const language = editor.getModel()?.getLanguageId()
        if (language !== 'python' && !language?.startsWith('sz-pro-')) await loadLanguageServices()
      } catch (err) {
        console.warn('[studio] Formatar: serviços de linguagem não carregaram', err)
        onFormatIssueRef.current?.('services-failed')
        return
      }
      const action = editor.getAction('editor.action.formatDocument')
      if (!action) {
        console.warn('[studio] Formatar: ação editor.action.formatDocument indisponível')
        onFormatIssueRef.current?.('action-missing')
        return
      }
      // O provider registra assíncrono (onLanguage → chunk do modo, logo após o
      // mount). Se o aluno clicar dentro dessa janela, `run()` no-oparia em
      // silêncio pela precondição — aguarda o registro com poll curto.
      const deadline = Date.now() + formatWaitTimeoutMs
      while (!action.isSupported() && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, formatWaitIntervalMs))
      }
      if (!action.isSupported()) {
        console.warn(
          '[studio] Formatar: nenhum provider de formatação registrado para a linguagem atual',
        )
        onFormatIssueRef.current?.('no-provider')
        return
      }
      try {
        // Race com teto: um provider pendurado (worker morto) deixaria o run()
        // pendente PARA SEMPRE e o finally nunca soltaria o busy. O run que
        // resolver depois do teto ainda aplica a formatação — só a UI destrava.
        let timedOut = false
        await Promise.race([
          action.run(),
          new Promise<void>((resolve) => {
            setTimeout(() => {
              timedOut = true
              resolve()
            }, formatRunTimeoutMs)
          }),
        ])
        if (timedOut) {
          console.warn('[studio] Formatar: a formatação não respondeu a tempo')
          onFormatIssueRef.current?.('run-failed')
        }
      } catch (err) {
        console.warn('[studio] Formatar falhou ao rodar', err)
        onFormatIssueRef.current?.('run-failed')
      }
    } finally {
      formatBusyRef.current = false
      setFormatBusy(false)
    }
  }, [])

  const handleMount: OnMount = useCallback((editor) => {
    editorRef.current = editor
    setMountedEditor(editor)
  }, [])
  const formatReadyRef = useRef(onFormatReady)
  formatReadyRef.current = onFormatReady
  useEffect(() => {
    formatReadyRef.current?.(() => void handleFormat())
    return () => formatReadyRef.current?.(null)
  }, [handleFormat])

  // Entrega o editor montado a quem pediu (e `null` na saída). Pelo ref: o efeito roda uma vez
  // por editor, mesmo que o pai passe um callback novo a cada render.
  const onEditorReadyRef = useRef(onEditorReady)
  const codeObservation = useStudioCodeObservation()
  const observedFiles = useRef(files)
  useLayoutEffect(() => {
    observedFiles.current = files
    codeObservation?.invalidate()
  }, [codeObservation, files])
  useEffect(() => {
    if (!mountedEditor || !codeObservation) return
    const prefix = `${saltedPrefix}/`
    return codeObservation.register(mountedEditor, (model) => {
      const logical = getMonacoModelPath(model)
      const path = logical.startsWith(prefix) ? logical.slice(prefix.length) : null
      const source = observedFiles.current.find((candidate) => candidate.name === path)?.value
      return path && source !== undefined ? { path, source } : null
    })
  }, [mountedEditor, codeObservation, saltedPrefix])
  useEffect(() => {
    onEditorReadyRef.current = onEditorReady
  }, [onEditorReady])
  useEffect(() => {
    if (!mountedEditor) return
    onEditorReadyRef.current?.(mountedEditor, { modelPathPrefix: saltedPrefix })
    return () => onEditorReadyRef.current?.(null)
  }, [mountedEditor, saltedPrefix])

  // Salva o view state da aba que está SAINDO. É layout effect de propósito: a
  // troca de model do <Editor> acontece num efeito PASSIVO do
  // @monaco-editor/react, então neste ponto o editor ainda exibe o model
  // anterior — `saveViewState()` captura o cursor/scroll certo sob a chave certa.
  const activeModelPath = file
    ? proMode
      ? reserveMonacoModelUri(getMonacoModelRegistry(), saltedPrefix, file.name)
      : buildMonacoModelPath(saltedPrefix, file.name)
    : ''
  const prevModelPathRef = useRef(activeModelPath)
  useLayoutEffect(() => {
    const prev = prevModelPathRef.current
    if (prev === activeModelPath) return
    prevModelPathRef.current = activeModelPath
    const editor = editorRef.current
    if (editor && prev) viewStatesRef.current.set(prev, editor.saveViewState())
  }, [activeModelPath])

  // Restaura cursor/scroll ao entrar num model já visitado. Registrado ANTES do
  // efeito de highlight (ordem de inscrição): com realce pendente, o reveal dele
  // roda depois e vence a rolagem restaurada. O evento de cursor emitido pela
  // restauração tem reason ≠ Explicit — não dispara a sincronização código→bloco.
  useEffect(() => {
    if (!mountedEditor) return
    const disposable = mountedEditor.onDidChangeModel(() => {
      const model = mountedEditor.getModel()
      if (!model) return
      const saved =
        viewStatesRef.current.get(model.uri.toString()) ??
        viewStatesRef.current.get(getMonacoModelPath(model))
      if (saved) mountedEditor.restoreViewState(saved)
    })
    return () => disposable.dispose()
  }, [mountedEditor])

  // Opções memoizadas: todo campo é constante MENOS `fontSize`. Com um literal
  // inline, @monaco-editor/react chamava editor.updateOptions() a CADA render (o
  // efeito de opções é chaveado pela IDENTIDADE do objeto) — desperdício em Ponte,
  // onde o editor re-renderiza muito enquanto o aluno digita.
  const editorOptions = useMemo<monacoNs.editor.IStandaloneEditorConstructionOptions>(
    () => ({
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      fontSize,
      readOnly,
      fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, Menlo, monospace",
      tabSize: indentSize,
      // Mantido `true` DE PROPÓSITO. Sim, ele adiciona um observador de tamanho por
      // editor que em parte se sobrepõe ao nosso `useMeasuredWidth` (ResizeObserver da
      // seção). Mas trocar por `false` + `editor.layout()` manual exigiria um sinal
      // CONFIÁVEL para TODOS os relayouts, e o que temos aqui é só LARGURA:
      // `useMeasuredWidth` ignora mudança de ALTURA (split vertical do PanelGroup no
      // wide) e não dispara no mostrar/esconder de aba (o TabStrip alterna `hidden`,
      // indo de 0 ao tamanho real). Sem cobrir esses casos, o editor relayout-aria
      // errado (gutter/scroll desalinhados). O custo do polling do Monaco é baixo; o
      // risco de quebrar o layout numa IDE infantil não vale a micro-otimização.
      automaticLayout: true,
      // Formatação (Shift+Alt+F continua disponível); evitamos formatOnType
      // por ser intrusivo enquanto o aluno digita.
      formatOnPaste: true,
      // Autocomplete responsivo.
      // A delayed word suggestion inside a comment can reopen after Escape
      // and consume Enter. Keep automatic suggestions in code/strings; comments
      // retain explicit Ctrl+Space without competing with ordinary line breaks.
      quickSuggestions: { other: true, comments: false, strings: true },
      // Sem sugestão por PALAVRAS do documento, o recurso de reserva para onde o serviço de
      // linguagem não oferece nada (comentários, textos). Com o realce ainda atrasado numa
      // máquina lenta, a linha não era comentário nas primeiras letras, a sessão abria e
      // seguia oferecendo um "ssss…" antigo; o Enter aceitava e a quebra de linha sumia
      // (homologação 44729611073). As sugestões da linguagem continuam.
      wordBasedSuggestions: 'off',
      suggestOnTriggerCharacters: true,
      tabCompletion: 'on',
      parameterHints: { enabled: true },
      // UX de edição.
      bracketPairColorization: { enabled: true },
      guides: { bracketPairs: true, indentation: true },
      autoIndent: 'full',
      autoClosingBrackets: 'languageDefined',
    }),
    [fontSize, readOnly, indentSize],
  )

  const applyHighlightToCurrentModel = useCallback(
    (target: MonacoHighlight): boolean => {
      const editor = editorRef.current
      const model = editor?.getModel()
      if (!editor || !model) return false

      const expectedPath = buildMonacoModelPath(saltedPrefix, target.file)
      if (getMonacoModelPath(model) !== expectedPath) return false

      const range = toMonacoRange(target, model)
      editor.revealRangeInCenterIfOutsideViewport(range)

      // Seleciona DE FATO o trecho do bloco (o aluno espera "selecionar a linha"),
      // mas SÓ quando o pedido é NOVO: `nonce` muda a cada clique de bloco
      // (selectBlock), e NÃO muda quando o highlight é só recomputado pelo reparse
      // durante a digitação. Sem esse gate, cada reparse (~900ms) re-selecionava o
      // trecho e roubava o cursor do aluno no meio da edição — por isso a seleção
      // tinha sido removida. Com o gate, editar nunca mexe na seleção; a decoration
      // abaixo permanece como realce persistente enquanto o bloco está selecionado.
      if (target.nonce !== undefined && target.nonce !== lastSelectionNonceRef.current) {
        lastSelectionNonceRef.current = target.nonce
        editor.setSelection(range)
      }

      const decorations = [
        {
          range,
          options: {
            isWholeLine: true,
            className: 'sz-highlight-line',
            linesDecorationsClassName: 'sz-highlight-gutter',
          },
        },
      ]
      if (decorationsRef.current) {
        decorationsRef.current.set(decorations)
      } else {
        decorationsRef.current = editor.createDecorationsCollection(decorations)
      }
      // O realce persiste até `highlight` virar `null` (efeito abaixo limpa via
      // `clearHighlightDecorations`). Não usamos timer: o aluno espera que o
      // realce viva enquanto o bloco estiver selecionado no canvas.
      return true
    },
    [saltedPrefix],
  )

  useEffect(() => {
    if (!mountedEditor) return
    const prefix = saltedPrefix
    const disposable = mountedEditor.onDidChangeCursorPosition((e) => {
      const emitCursorChange = onCursorChangeRef.current
      if (!emitCursorChange) return
      // Deriva o arquivo do model ATUAL do editor — não de um ref de nome do
      // arquivo atualizado num efeito do PAI que roda DEPOIS da troca de model do
      // filho: um evento de cursor durante o `restoreViewState` ao revisitar uma
      // aba carregaria o nome ANTERIOR. O guard por `source` não serve aqui
      // (`restoreViewState` emite com `source === 'api'`, não `'model'`).
      const model = mountedEditor.getModel()
      if (!model) return
      const modelPath = getMonacoModelPath(model)
      const expectedStart = `${prefix}/`
      if (!modelPath.startsWith(expectedStart)) return
      const fileName = modelPath.slice(expectedStart.length)
      if (!fileName) return
      emitCursorChange({
        file: fileName,
        line: e.position.lineNumber,
        column: e.position.column,
        explicit: e.reason === CURSOR_CHANGE_REASON_EXPLICIT,
      })
    })
    return () => disposable.dispose()
  }, [mountedEditor, saltedPrefix])

  useEffect(() => {
    if (!mountedEditor) return
    const applyHiddenAreas = () => {
      if (!hiddenAreas && !hiddenAreasAppliedRef.current) return
      const model = mountedEditor.getModel()
      if (!model) return
      const modelPath = getMonacoModelPath(model)
      const expectedStart = `${saltedPrefix}/`
      if (!modelPath.startsWith(expectedStart)) return
      const active = files.find(
        (candidate) => candidate.name === modelPath.slice(expectedStart.length),
      )
      if (!active) return
      const ranges = (hiddenAreas?.(active) ?? []).map(({ startLine, endLine }) => {
        const startLineNumber = clampLine(startLine, model)
        const endLineNumber = Math.max(startLineNumber, clampLine(endLine, model))
        return {
          startLineNumber,
          startColumn: 1,
          endLineNumber,
          endColumn: model.getLineMaxColumn(endLineNumber),
        }
      })
      const hiddenAreaEditor = mountedEditor as MonacoHiddenAreaEditor
      hiddenAreaEditor.setHiddenAreas(ranges, 'canvas3d-generated')
      hiddenAreasAppliedRef.current = Boolean(hiddenAreas)
    }
    const disposable = mountedEditor.onDidChangeModel(applyHiddenAreas)
    applyHiddenAreas()
    return () => disposable.dispose()
  }, [files, hiddenAreas, mountedEditor, saltedPrefix])

  useEffect(() => {
    if (!mountedEditor) return
    const applyPendingHighlight = () => {
      const pending = activeHighlightRef.current
      if (pending) applyHighlightToCurrentModel(pending)
    }
    const disposable = mountedEditor.onDidChangeModel(applyPendingHighlight)
    applyPendingHighlight()
    return () => disposable.dispose()
  }, [mountedEditor, applyHighlightToCurrentModel])

  useEffect(
    () => () => {
      clearHighlightDecorations()
    },
    [clearHighlightDecorations],
  )

  // Reage a `highlight`: troca tab se necessário, rola para a linha e
  // pinta uma decoration na faixa indicada.
  useEffect(() => {
    activeHighlightRef.current = highlight ?? null
    if (!highlight) {
      clearHighlightDecorations()
      return
    }
    if (highlight.file !== current) {
      setActive(highlight.file)
      return
    }
    applyHighlightToCurrentModel(highlight)
  }, [highlight, current, setActive, applyHighlightToCurrentModel, clearHighlightDecorations])

  if (!file) {
    return <div className={className}>Nenhum arquivo.</div>
  }

  // Aba ativa sem provider de formatação (README.md, .svg, texto puro) → botão
  // desabilitado, em vez de aguardar o teto do poll e falhar em silêncio.
  const canFormat = FORMATTABLE_LANGUAGES.has(inferLanguage(file.name))

  return (
    <div
      ref={rootRef}
      className={['flex h-full min-h-0 flex-col', className].filter(Boolean).join(' ')}
    >
      {headerSlot ? (
        headerSlot({
          files,
          active: current,
          setActive,
          temporaryFile: temporaryFile ?? null,
          canClose: (name) => canCloseFile?.(name) ?? false,
          closeFile: (name) => onCloseFile?.(name),
          pinFile: (name) => onPinFile?.(name),
          format: () => void handleFormat(),
          formatBusy,
          canFormat,
          compact,
        })
      ) : (
        <div className="sz-code-head flex items-stretch border-b border-sz-border bg-sz-panel">
          <div className="flex flex-1 overflow-x-auto">
            {files.map((f) => {
              const isActive = f.name === current
              const closable = canCloseFile?.(f.name) ?? false
              return (
                <div
                  key={f.name}
                  data-aberta={isActive || undefined}
                  className={[
                    'sz-code-tab group flex items-center transition-colors',
                    isActive
                      ? 'border-b-2 border-sz-accent text-sz-fg'
                      : 'border-b-2 border-transparent text-sz-fg-soft hover:text-sz-fg',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => setActive(f.name)}
                    onDoubleClick={() => onPinFile?.(f.name)}
                    title={f.name}
                    aria-label={
                      tabLabels?.[f.name] ? `${tabLabels[f.name]} · ${f.name}` : undefined
                    }
                    className={[
                      'py-2 pl-3 text-xs font-medium',
                      temporaryFile === f.name ? 'italic' : '',
                      closable ? 'pr-1' : 'pr-3',
                    ].join(' ')}
                  >
                    {tabLabels?.[f.name] ?? f.name}
                  </button>
                  {closable && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onCloseFile?.(f.name)
                      }}
                      className="sz-code-tab__close mr-1 rounded px-1 text-sz-fg-soft opacity-60 hover:bg-sz-border hover:opacity-100"
                      title={`Fechar ${f.name}`}
                      aria-label={`Fechar ${f.name}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          {formatLabel && (
            <div className="sz-code-head__fim flex items-center border-l border-sz-border px-2">
              <button
                type="button"
                onClick={handleFormat}
                disabled={formatBusy || !canFormat}
                aria-busy={formatBusy}
                title={`${formatLabel} (Shift+Alt+F)`}
                aria-label={formatLabel}
                className="sz-code-btn inline-flex items-center rounded px-2.5 py-1.5 text-xs font-medium leading-none text-sz-fg hover:bg-sz-bg disabled:opacity-50 disabled:hover:bg-transparent"
              >
                {compact ? <FormatGlyph /> : formatLabel}
              </button>
            </div>
          )}
          {tabsRightSlot && (
            <div className="sz-code-head__fim flex items-center border-l border-sz-border px-2">
              {tabsRightSlot}
            </div>
          )}
        </div>
      )}
      {languageIssue && (
        <div role="status" className="shrink-0 px-3 py-1 text-xs">
          {languageIssue}
          {languageLoadFailed ? (
            <p>
              A análise não carregou. Você pode continuar editando. Salve o projeto antes de
              recarregar a página.
            </p>
          ) : (
            languageIssue !== 'Conferindo código e bibliotecas…' && (
              <button
                type="button"
                className="sz-code-btn ml-2 underline"
                onClick={() => setLanguageAttempt((attempt) => attempt + 1)}
              >
                Reiniciar análise
              </button>
            )
          )}
        </div>
      )}
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          theme={monacoThemeName(theme)}
          path={activeModelPath}
          defaultLanguage={
            proMode ? proLanguage(inferLanguage(file.name)) : inferLanguage(file.name)
          }
          defaultValue={file.value}
          onChange={handleChange}
          onMount={handleMount}
          // Cada projeto/instância recebe um path de model salgado e NUNCA reusado, então
          // a restauração de view-state entre projetos nunca casa. Com o default `true`, o
          // Map interno (global, sem .delete) do @monaco-editor/react acumularia um
          // view-state por projeto aberto pela vida da aba. `false` corta esse vazamento;
          // o cursor/scroll por aba é restaurado pelo Map POR INSTÂNCIA acima
          // (`viewStatesRef`), que morre com o componente.
          saveViewState={false}
          options={editorOptions}
        />
      </div>
    </div>
  )
}
