import { CodeXml } from 'lucide-react'
import type * as Monaco from 'monaco-editor'
import type { ComponentType, JSX, ReactNode } from 'react'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ProjectTree } from '#core'
import { isProConfigPath } from '../../components/code/proFileKinds'
import { EditorSkeleton } from '../../components/layout/LoadingViews'
import { useProTutorDock } from '../../components/layout/proTutorDock'
import { isPythonProject } from '../../core/editableProject'
import type { ProExample } from '../../core/proExamples'
import { proFileDescriptions } from '../../core/proLearningGuides'
import type { MonacoHighlight, MonacoTabsProps } from '../../monaco/MonacoTabs'
import { getMonacoModelPath } from '../../monaco/modelPaths'
import type {
  ProAnalysisState,
  ProEditorDiagnostic,
  ProLanguageSession,
} from '../../monaco/pro/session'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useProRunApi } from '../../state/proRun'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { useProCandidatePreview } from '../../studio/pro-candidate-preview'
import { useStudioTutor } from '../../studio/tutor'
import { currentProDiagnostics } from './workspace/diagnostics'
import type { ProWorkspaceLanguage } from './workspace/language'
import {
  closeWorkspaceFile,
  openWorkspaceFile,
  pinWorkspaceFile,
  reconcileWorkspace,
  remapWorkspace,
} from './workspace/model'
import { ProCodeTools } from './workspace/ProCodeTools'
import { ProDock } from './workspace/ProDock'
import { ProEditorStrip, type ProEditorTools } from './workspace/ProEditorStrip'
import { ProNavigator } from './workspace/ProNavigator'
import { ProOperationReview } from './workspace/ProOperationReview'
import { ProQuickOpen } from './workspace/ProQuickOpen'
import { ProWorkspaceLayout } from './workspace/ProWorkspaceLayout'
import { proSourcePosition } from './workspace/search'
import { useProHistory } from './workspace/useProHistory'
import { useProOperations } from './workspace/useProOperations'
import { useProWorkspace } from './workspace/useProWorkspace'

const EMPTY_TREE: ProjectTree = {}
export type ProWorkspaceEditorProps = Omit<MonacoTabsProps, 'onProLanguageReady'> & {
  onProLanguageReady?: (session: ProWorkspaceLanguage | ProLanguageSession | null) => void
}

/** Shared file operations, navigation and history; language-specific editors own their services. */
export function ProWorkspace({
  Editor,
  preview,
  examples,
}: {
  Editor: ComponentType<ProWorkspaceEditorProps>
  preview: ReactNode
  examples?: (path: string) => ProExample[]
}): JSX.Element {
  const t = useT()
  const store = useProjectStoreApi()
  const proRun = useProRunApi()
  const { projectId, tree, templateId, entrypoint, python } = useProjectStore(
    useShallow((s) => ({
      projectId: s.project?.id,
      tree: s.project?.tree ?? EMPTY_TREE,
      templateId: s.project?.proMeta?.templateId,
      entrypoint: s.project && isPythonProject(s.project) ? s.project.python.entrypoint : undefined,
      python: Boolean(s.project && isPythonProject(s.project)),
    })),
  )
  // O que a criança vê no palco: um JOGO (JavaScript) ou um PROGRAMA (Python).
  const subject = python ? ('program' as const) : ('game' as const)
  const [editError, setEditError] = useState<string | null>(null)
  const observer = useProjectStore((state) => state.editingAccess === 'observer')
  const studioConfig = useStudioConfig()
  const { focusNonce } = useProCandidatePreview()
  // No ESTREITO (abas) o olhinho da Topbar não é renderizado, então `showPreview`
  // ali é só uma preferência velha de desktop. Se ela apagasse a aba, quem
  // desligou o preview no computador abriria no celular sem preview E sem botão
  // para trazer de volta. A aba existe sempre que o host oferece preview.
  const previewAvailable = studioConfig.preview
  const tutorDock = useProTutorDock()
  const [diagnostics, setDiagnostics] = useState<ProEditorDiagnostic[] | null>(null)
  const [analysis, setAnalysis] = useState<ProAnalysisState>({ status: 'pending' })
  const updateAnalysis = useCallback((next: ProAnalysisState) => {
    setAnalysis((previous) =>
      previous.status === next.status && next.status !== 'error' ? previous : next,
    )
  }, [])

  const workspace = useProWorkspace(projectId, tree, entrypoint)
  const { state: workspaceState, change: changeWorkspace } = workspace
  const { openFiles, activeFile } = workspaceState
  const [codeRequest, setCodeRequest] = useState(0)
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null)
  const [readyEditor, setReadyEditor] = useState<Monaco.editor.IStandaloneCodeEditor | null>(null)
  const [languageSession, setLanguageSession] = useState<ProWorkspaceLanguage | null>(null)
  // Python entrega só as operações do projeto; a sessão do TypeScript também consulta modelos.
  const proSessionRef = useRef<ProWorkspaceLanguage | ProLanguageSession | null>(null)
  // Organizar as importações do arquivo aberto (lote 6 da missão, seção 7.2): o serviço do
  // TypeScript calcula as mudanças e o editor as aplica como UM passo de desfazer. A contribuição de
  // code actions do Monaco não é carregada no Estúdio, então a ação dele não existiria aqui.
  const organizeImports = async () => {
    const editor = editorRef.current
    const model = editor?.getModel()
    const session = proSessionRef.current
    if (!editor || !model || !session || !('query' in session)) return
    const version = model.getVersionId()
    const edits = await session.query('organizeImports', model).catch(() => null)
    if (!edits) {
      // A análise caiu no meio: a criança vê o aviso, e nada muda no código (revisão do lote 6).
      setEditError('Não consegui organizar as importações agora. Tente de novo daqui a pouco.')
      return
    }
    if (!edits.length || model.isDisposed() || editor.getModel() !== model) return
    // A criança digitou enquanto o serviço calculava: as posições já não valem.
    if (model.getVersionId() !== version) return
    editor.pushUndoStop()
    editor.executeEdits(
      'organizar-importacoes',
      edits.map((edit) => {
        const from = model.getPositionAt(edit.span.start)
        const to = model.getPositionAt(edit.span.start + edit.span.length)
        return {
          range: {
            startLineNumber: from.lineNumber,
            startColumn: from.column,
            endLineNumber: to.lineNumber,
            endColumn: to.column,
          },
          text: edit.newText,
        }
      }),
    )
    editor.pushUndoStop()
  }
  const [quickOpen, setQuickOpen] = useState<{ query: string } | null>(null)
  const formatRef = useRef<(() => void) | null>(null)
  // As janelas do `ProCodeTools`, abertas pela faixa do editor (redesenho de 11/2026).
  const [tools, setTools] = useState<ProEditorTools | null>(null)
  // A coluna ao lado do editor onde o "Mapa do arquivo" aparece.
  const [mapSlot, setMapSlot] = useState<HTMLDivElement | null>(null)
  // "Mostrar espaços" (ligado por padrão no Python, onde a indentação organiza o código).
  const [showWhitespace, setShowWhitespace] = useState(python)
  useEffect(() => {
    // Desligado = o padrão do Monaco (os espaços aparecem só no trecho selecionado).
    readyEditor?.updateOptions({ renderWhitespace: showWhitespace ? 'all' : 'selection' })
  }, [readyEditor, showWhitespace])
  const [locations, setLocations] = useState<Array<{ path: string; line: number; column: number }>>(
    [],
  )
  const remember = useCallback(() => {
    const model = editorRef.current?.getModel(),
      position = editorRef.current?.getPosition()
    if (!model || !position) return
    const full = getMonacoModelPath(model)
    const location = {
      path: full.slice(full.indexOf('/') + 1),
      line: position.lineNumber,
      column: position.column,
    }
    setLocations((previous) => {
      const last = previous.at(-1)
      return last?.path === location.path &&
        last.line === location.line &&
        last.column === location.column
        ? previous
        : [...previous.slice(-39), location]
    })
  }, [])
  // O Histórico do projeto (proposta aprovada em 21/11/2026): as versões guardadas neste computador.
  const history = useProHistory(projectId)
  const operations = useProOperations(projectId, (next, pathMap) => {
    changeWorkspace((previous) => {
      const mapped = reconcileWorkspace(remapWorkspace(previous, pathMap), next)
      const temporary = previous.temporaryFile
      const oldNode = temporary ? tree[temporary] : undefined
      const nextNode = mapped.temporaryFile ? next[mapped.temporaryFile] : undefined
      return mapped.temporaryFile &&
        (pathMap[temporary ?? ''] ||
          (oldNode?.kind === 'file' &&
            nextNode?.kind === 'file' &&
            oldNode.content !== nextNode.content))
        ? pinWorkspaceFile(mapped, mapped.temporaryFile)
        : mapped
    })
    setCodeRequest((previous) => previous + 1)
    setLocations((previous) =>
      previous
        .map((item) => ({ ...item, path: pathMap[item.path] ?? item.path }))
        .filter((item) => next[item.path]?.kind === 'file'),
    )
  })
  const [searchRequest, setSearchRequest] = useState(0)
  // "Mostrar na lista de arquivos" (era o clique no nome do arquivo, no breadcrumb que saiu).
  const [revealRequest, setRevealRequest] = useState(0)
  const revealActiveFile = () => {
    const active = workspaceState.activeFile
    if (!active) return
    changeWorkspace((previous) => ({
      ...previous,
      panel: 'files',
      collapsed: previous.collapsed.filter((path) => !active.startsWith(`${path}/`)),
    }))
    setRevealRequest((value) => value + 1)
  }
  const descriptions = useMemo(() => proFileDescriptions(templateId, tree), [templateId, tree])
  const {
    config: tutorConfig,
    proEditor,
    proNavigate,
    proValidateReference,
    proCapture,
    requestProHelp,
  } = useStudioTutor()
  const askFromCode = (intent: 'explain' | 'investigate' | 'change') => {
    const context = proCapture.current?.()
    if (context)
      requestProHelp({ projectId: context.projectId, intent, selection: context.selection })
  }
  const [tutorHighlight, setTutorHighlight] = useState<MonacoHighlight | null>(null)
  useEffect(() => {
    proNavigate.current = (requested) => {
      const reference = proValidateReference.current?.(requested)
      if (!reference) return
      if (tree[reference.path]?.kind !== 'file') return
      setCodeRequest((previous) => previous + 1)
      remember()
      changeWorkspace((previous) => openWorkspaceFile(previous, reference.path, true))
      const { startLine, endLine } = reference
      setTutorHighlight((previous) =>
        startLine !== undefined && endLine !== undefined
          ? {
              file: reference.path,
              startLine,
              endLine,
              nonce: (previous?.nonce ?? 0) + 1,
            }
          : null,
      )
    }
    return () => {
      proNavigate.current = null
    }
  }, [tree, proNavigate, proValidateReference, changeWorkspace, remember])
  useEffect(() => {
    if (!projectId) return
    proEditor.current = {
      ...(proEditor.current?.projectId === projectId ? proEditor.current : {}),
      projectId,
      activeFile,
    }
  }, [projectId, activeFile, proEditor])
  useEffect(
    () => () => {
      proEditor.current = null
    },
    [proEditor],
  )

  const filesArray = useMemo(
    () =>
      openFiles
        .map((path) => {
          const node = tree[path]
          return node?.kind === 'file' ? { name: path, value: node.content } : null
        })
        .filter((f): f is { name: string; value: string } => f !== null),
    [openFiles, tree],
  )

  const handleSelectFile = (path: string) => {
    const node = tree[path]
    if (node?.kind !== 'file') return
    setCodeRequest((previous) => previous + 1)
    if (path !== activeFile) remember()
    setTutorHighlight(null)
    changeWorkspace((previous) => openWorkspaceFile(previous, path))
  }

  const handleCloseFile = (name: string) => {
    changeWorkspace((previous) => closeWorkspaceFile(previous, name))
  }

  const navigator = (close: () => void, options: { phone: boolean; visible: boolean }) => (
    <ProNavigator
      tree={tree}
      view={workspaceState.panel}
      onViewChange={(panel) => changeWorkspace((previous) => ({ ...previous, panel }))}
      showViewSwitcher={options.phone}
      visible={options.visible}
      onGuideReference={async (path, name) => {
        handleSelectFile(path)
        close()
        if (!operations.language.current)
          throw new Error('Arquivo aberto. Aguarde a análise para localizar o símbolo.')
        const symbols = await operations.language.current.requestForTree(tree, 'symbols', path)
        const node = tree[path]
        const model = editorRef.current?.getModel()
        if (
          store.getState().project?.tree !== tree ||
          !model ||
          !getMonacoModelPath(model).endsWith(`/${path}`)
        )
          return
        const symbol = symbols.find((item) => item.name === name)
        if (!symbol || node?.kind !== 'file')
          throw new Error('Arquivo aberto. Este símbolo não está mais disponível na análise atual.')
        const position = proSourcePosition(node.content, symbol.start)
        setTutorHighlight((previous) => ({
          file: path,
          startLine: position.line,
          endLine: position.line,
          startColumn: position.column,
          nonce: (previous?.nonce ?? 0) + 1,
        }))
      }}
      onInsert={(example) => {
        const node = tree[activeFile]
        if (node?.kind === 'file')
          void operations.prepare({
            kind: 'example',
            path: activeFile,
            source: node.content,
            asset: example.asset,
            text: example.code,
            name: example.name,
            label: example.label,
          })
      }}
      onRequestOperation={(intent) => void operations.prepare(intent)}
      operationsBusy={operations.busy}
      activeFile={activeFile}
      descriptions={descriptions}
      searchRequest={searchRequest}
      revealRequest={revealRequest}
      collapsedPaths={workspaceState.collapsed}
      onCollapsedChange={(collapsed) => changeWorkspace((previous) => ({ ...previous, collapsed }))}
      onSelectFile={(path) => {
        handleSelectFile(path)
        close()
      }}
      onPinFile={(path) => changeWorkspace((previous) => openWorkspaceFile(previous, path, true))}
      onResult={(result) => {
        remember()
        handleSelectFile(result.path)
        setTutorHighlight((previous) => ({
          file: result.path,
          startLine: result.line,
          endLine: result.line,
          startColumn: result.column,
          nonce: (previous?.nonce ?? 0) + 1,
        }))
        close()
      }}
    />
  )

  const codeEditor = (
    <section
      className="relative flex h-full min-h-0 flex-col"
      aria-label="Código do projeto"
      onKeyDownCapture={(event) => {
        // Ctrl+K is a Monaco chord prefix. Keep it intact; this action has its own scoped shortcut.
        if (
          (event.ctrlKey || event.metaKey) &&
          event.altKey &&
          !event.shiftKey &&
          event.key.toLowerCase() === 'k' &&
          tutorConfig &&
          editorRef.current?.hasTextFocus()
        ) {
          event.preventDefault()
          event.stopPropagation()
          askFromCode('change')
          return
        }
        if (
          (event.ctrlKey || event.metaKey) &&
          !event.shiftKey &&
          !event.altKey &&
          event.key.toLowerCase() === 'p'
        ) {
          event.preventDefault()
          event.stopPropagation()
          setQuickOpen({ query: '' })
        }
      }}
    >
      <ProOperationReview operations={operations} history={history} />
      {editError && (
        <p role="alert" className="px-3 py-2 text-sm">
          {editError}
        </p>
      )}
      <ProCodeTools
        examples={examples}
        help={tutorConfig ? askFromCode : undefined}
        search={() => setQuickOpen({ query: '' })}
        searchProject={() => setSearchRequest((previous) => previous + 1)}
        format={() => formatRef.current?.()}
        // Só no JavaScript e no TypeScript: o Python Pro não tem o serviço que organiza.
        organizeImports={python ? undefined : () => void organizeImports()}
        onToolsReady={setTools}
        mapContainer={mapSlot}
        path={activeFile}
        tree={tree}
        language={languageSession}
        editor={editorRef}
        readyEditor={readyEditor}
        busy={operations.busy}
        prepare={(intent) => void operations.prepare(intent)}
        recover={() => operations.setHistoryOpen(true)}
        canGoBack={locations.some((item) => tree[item.path]?.kind === 'file')}
        navigate={(path, line, column) => {
          if (tree[path]?.kind !== 'file') return
          setCodeRequest((previous) => previous + 1)
          remember()
          changeWorkspace((previous) => openWorkspaceFile(previous, path, true))
          setTutorHighlight((previous) => ({
            file: path,
            startLine: line,
            endLine: line,
            startColumn: column,
            nonce: (previous?.nonce ?? 0) + 1,
          }))
        }}
        back={() => {
          const valid = locations.filter((item) => tree[item.path]?.kind === 'file')
          const target = valid.pop()
          setLocations(valid)
          if (!target) return
          setCodeRequest((previous) => previous + 1)
          changeWorkspace((previous) => openWorkspaceFile(previous, target.path, true))
          setTutorHighlight((previous) => ({
            file: target.path,
            startLine: target.line,
            endLine: target.line,
            startColumn: target.column,
            nonce: (previous?.nonce ?? 0) + 1,
          }))
        }}
      />
      {workspace.error && (
        <p role="status" className="px-3 py-2 text-xs text-sz-error">
          {workspace.error}{' '}
          <button type="button" onClick={workspace.dismissError}>
            Fechar
          </button>
        </p>
      )}
      {isProConfigPath(activeFile) && (
        // A faixa amarela dos arquivos de configuração (redesenho de 11/2026).
        <p role="note" className="sz-pro-config-banner">
          {t('pro.files.configBanner')}
        </p>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1">
          <Suspense
            fallback={
              <EditorSkeleton
                message="Carregando editor de código…"
                kids={{ titulo: 'Abrindo o código', icone: CodeXml }}
              />
            }
          >
            <Editor
              key={projectId}
              files={filesArray}
              modelPathPrefix={projectId}
              activeFile={activeFile}
              highlight={tutorHighlight}
              onActiveFileChange={handleSelectFile}
              onChange={(name, value) => {
                const state = store.getState()
                const current = state.project
                const original = tree[name]
                if (!current || current.id !== projectId || state.editingAccess === 'observer')
                  return { rejectedValue: original?.kind === 'file' ? original.content : '' }
                if (isPythonProject(current)) {
                  const accepted = current.kind === 'pro' ? current.tree[name] : undefined
                  const issue = state.setPythonFile(name, value)
                  setEditError(
                    issue
                      ? `${issue} A alteração foi recusada; o código anterior foi mantido.`
                      : null,
                  )
                  if (issue)
                    return { rejectedValue: accepted?.kind === 'file' ? accepted.content : '' }
                } else state.setProFileContent(name, value)
                if (workspaceState.temporaryFile === name)
                  changeWorkspace((previous) => pinWorkspaceFile(previous, name))
              }}
              readOnly={observer}
              headerSlot={(ctx) => (
                <ProEditorStrip
                  ctx={ctx}
                  subject={subject}
                  layout={workspaceState.layout}
                  entrypoint={entrypoint}
                  tools={tools}
                  editor={editorRef}
                  showWhitespace={showWhitespace}
                  onToggleWhitespace={() => setShowWhitespace((value) => !value)}
                  // O mesmo caminho do Rodar: sai de "Só o código", fecha o Zappy e, no
                  // celular, abre a aba do jogo.
                  onShowStage={() => proRun.getState().revealStage?.()}
                  onReveal={revealActiveFile}
                  onHistory={() => operations.setHistoryOpen(true)}
                  onQuickOpen={() => setQuickOpen({ query: '' })}
                  onCloseOthers={() =>
                    changeWorkspace((previous) =>
                      previous.activeFile
                        ? { ...previous, openFiles: [previous.activeFile], temporaryFile: null }
                        : previous,
                    )
                  }
                />
              )}
              onFormatReady={(run) => {
                formatRef.current = run
              }}
              canCloseFile={() => true}
              onCloseFile={handleCloseFile}
              temporaryFile={workspaceState.temporaryFile}
              onPinFile={(path) => changeWorkspace((previous) => pinWorkspaceFile(previous, path))}
              onEditorReady={(editor) => {
                editorRef.current = editor
                setReadyEditor(editor)
              }}
              onProLanguageReady={(session) => {
                operations.language.current = session
                proSessionRef.current = session
                setLanguageSession(session)
                if (!session) setDiagnostics(null)
              }}
              onProDiagnostics={setDiagnostics}
              onProAnalysis={updateAnalysis}
            />
          </Suspense>
        </div>
        <div ref={setMapSlot} className="sz-pro-map-slot" />
      </div>
    </section>
  )

  return (
    <>
      {quickOpen && (
        <ProQuickOpen
          key={projectId}
          tree={tree}
          recent={openFiles}
          initialQuery={quickOpen.query}
          onClose={() => setQuickOpen(null)}
          onSelect={handleSelectFile}
        />
      )}
      <ProWorkspaceLayout
        navigator={navigator}
        editor={codeEditor}
        preview={previewAvailable ? preview : null}
        tutor={tutorDock}
        subject={subject}
        preferences={workspaceState}
        change={changeWorkspace}
        gameRequest={focusNonce}
        searchRequest={searchRequest + revealRequest}
        codeRequest={codeRequest}
        dock={
          <ProDock
            tree={tree}
            python={python}
            diagnostics={diagnostics}
            analysis={analysis}
            investigate={
              tutorConfig
                ? (item) => {
                    const project = store.getState().project
                    if (
                      project?.id !== projectId ||
                      !project?.tree ||
                      !currentProDiagnostics([item], project.tree).length
                    )
                      return
                    const reference = proValidateReference.current?.({
                      path: item.path,
                      startLine: item.line,
                      endLine: item.line,
                      sourceHash: item.sourceHash,
                    })
                    const node = project.tree[item.path]
                    if (!reference?.startLine || node?.kind !== 'file' || !item.sourceHash) return
                    requestProHelp({
                      projectId: project.id,
                      intent: 'investigate',
                      question: `Me ajude a investigar ${item.source === 'pyright' ? 'Python · ' : 'TS'}${item.code}: ${item.message}`,
                      selection: {
                        path: item.path,
                        startLine: item.line,
                        endLine: item.line,
                        sourceHash: item.sourceHash,
                        startColumn: 1,
                        endColumn:
                          (node.content.split(/\r\n|\r|\n/)[item.line - 1]?.length ?? 0) + 1,
                        documentVersion: 0,
                      },
                    })
                  }
                : undefined
            }
            selected={workspaceState.bottom}
            onSelect={(bottom) => changeWorkspace((previous) => ({ ...previous, bottom }))}
            navigate={(path, line, column) => {
              setCodeRequest((previous) => previous + 1)
              remember()
              changeWorkspace((previous) => ({
                ...openWorkspaceFile(previous, path, true),
                layout: 'split',
              }))
              setTutorHighlight((previous) => ({
                file: path,
                startLine: line,
                endLine: line,
                startColumn: column,
                nonce: (previous?.nonce ?? 0) + 1,
              }))
            }}
          />
        }
      />
    </>
  )
}
