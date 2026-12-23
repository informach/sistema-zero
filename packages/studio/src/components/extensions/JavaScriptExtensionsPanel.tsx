import type { JSX } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { buildWorkspaceStateFromIR } from '#blockly'
import { type InstalledExtension, isCategoryAllowed, type LearningProfile } from '#core'
import {
  type ExtensionDefinition,
  type ExtensionExample,
  extensionMinLevel,
  isOfferedInExtensionStore,
  loadExtensionDocs,
  loadExtensionExampleCatalogs,
} from '#extensions'
import { generateProjectFiles } from '#generators'
import { OFFICIAL_CATALOG } from '#official-extensions'
import { Badge, Button, Modal } from '#ui'
import { javaScriptProject } from '../../core/editableProject'
import {
  CORE_EXAMPLE_SUMMARIES,
  type CoreExampleSummary,
  loadCoreExample,
} from '../../examples/coreCatalog'
import { findExtensionConflict } from '../../extensions/compatibility'
import {
  countExtensionBlocksInProject,
  installExtension,
  registerExtension,
  removeExtensionArtifacts,
} from '../../state/extensionsAdapter'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useSettingsStore } from '../../state/settingsStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioExamplesVisible } from '../../studio/examples-visibility'
import {
  isJavaScriptExtensionOffered,
  javaScriptExtensionPresentationGroups,
} from '../../studio/extension-presentation'
import { useT } from '../../studio/i18n'
import { useStudioMultiplayerChild, useStudioMultiplayerLab } from '../../studio/multiplayer-lab'
import { unavailableJavaScriptStarterBlocks } from '../../studio/starter-blocks'
import { renderLessonMarkdown } from '../layout/lessonMarkdown'

export interface ExtensionsPanelProps {
  open: boolean
  onClose: () => void
}

const EMPTY_INSTALLED_EXTENSIONS: InstalledExtension[] = []

export function JavaScriptExtensionsPanel({ open, onClose }: ExtensionsPanelProps): JSX.Element {
  const t = useT()
  const { hasProject, projectId, installedExtensions } = useProjectStore(
    useShallow((s) => ({
      hasProject: Boolean(s.project),
      projectId: s.project?.id ?? null,
      installedExtensions: s.project?.installedExtensions ?? EMPTY_INSTALLED_EXTENSIONS,
    })),
  )
  const applyProjectState = useProjectStore((s) => s.applyProjectState)
  const projectStoreApi = useProjectStoreApi()
  // Exemplos prontos são material de teste do admin (podem estar desatualizados):
  // só aparecem quando o host libera (playground). Ver examples-visibility.ts.
  const showExamples = useStudioExamplesVisible()
  // O Multiplayer (oculto na loja) aparece para a equipe no laboratório e para a criança que pode
  // abrir salas com os jogos que criou (MP-45).
  const multiplayerLab = useStudioMultiplayerLab()
  const multiplayerChild = useStudioMultiplayerChild()
  const multiplayerOffered = multiplayerLab || multiplayerChild
  const [pendingRemoval, setPendingRemoval] = useState<{ id: string; count: number } | null>(null)
  // "📖 Saiba mais": o resumo do manifest abre na hora; extensões grandes
  // substituem pelo manual lazy. UM aberto por vez mantém o modal curto.
  const [docsOpenId, setDocsOpenId] = useState<string | null>(null)
  const [docsByExtension, setDocsByExtension] = useState<Record<string, string>>({})
  const [docsErrors, setDocsErrors] = useState<Record<string, boolean>>({})
  const [docsAttempt, setDocsAttempt] = useState(0)
  const [examplesByExtension, setExamplesByExtension] = useState<
    Record<string, readonly ExtensionExample[]>
  >({})
  const [examplesStatus, setExamplesStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'idle',
  )
  const [examplesAttempt, setExamplesAttempt] = useState(0)
  const [coreExampleLoading, setCoreExampleLoading] = useState<string | null>(null)
  const [coreExampleError, setCoreExampleError] = useState(false)
  const [exampleRefusal, setExampleRefusal] = useState<string | null>(null)
  const [moreFor, setMoreFor] = useState<string | null>(null)

  // Nível de aprendizado (mesma fonte da paleta no BlocklyPanel): não adianta
  // OFERECER p/ instalar uma extensão cujos blocos o nível atual nem mostra —
  // a criança instalaria o Jogo 3D no iniciante, a categoria viria VAZIA e
  // pareceria um bug. Some da lista de instalar; se por algum motivo já estiver
  // instalada (aula/legado), continua visível p/ poder REMOVER.
  const learning = useStudioConfig().learning
  const currentLearning = useRef(learning)
  currentLearning.current = learning
  const revealAdvanced = useSettingsStore((s) => s.revealAdvanced)
  const profile = useMemo<LearningProfile>(
    () => ({
      level: learning.level,
      revealed: learning.allowLevelReveal && revealAdvanced,
      allowBlocks: learning.allowBlocks,
      grantedBlockIds: learning.grantedBlockIds,
      allowCategories: learning.allowCategories,
    }),
    [learning, revealAdvanced],
  )

  useEffect(() => {
    // A tentativa é um nonce explícito: cada incremento refaz apenas este carregamento.
    void examplesAttempt
    if (!open || !showExamples) return
    let active = true
    setExamplesStatus('loading')

    void loadExtensionExampleCatalogs(OFFICIAL_CATALOG).then(({ loaded, failed }) => {
      if (!active) return
      setExamplesByExtension(Object.fromEntries(loaded))
      setExamplesStatus(failed.length > 0 ? 'error' : 'ready')
    })

    return () => {
      active = false
    }
  }, [examplesAttempt, open, showExamples])

  useEffect(() => {
    void docsAttempt
    if (!docsOpenId) return
    const extension = OFFICIAL_CATALOG.find((item) => item.manifest.id === docsOpenId)
    if (!extension?.documentation || docsByExtension[docsOpenId] !== undefined) return

    let active = true
    setDocsErrors((current) => ({ ...current, [docsOpenId]: false }))
    void loadExtensionDocs(extension)
      .then((docs) => {
        if (!active) return
        setDocsByExtension((current) => ({ ...current, [docsOpenId]: docs }))
      })
      .catch(() => {
        if (!active) return
        setDocsErrors((current) => ({ ...current, [docsOpenId]: true }))
      })

    return () => {
      active = false
    }
  }, [docsAttempt, docsByExtension, docsOpenId])

  if (!hasProject)
    return (
      <Modal open={open} onClose={onClose} title="Extensões">
        {' '}
        —{' '}
      </Modal>
    )
  const installedIds = new Set(installedExtensions.map((e) => e.id))
  const candidates = OFFICIAL_CATALOG.filter((ext) =>
    isOfferedInExtensionStore(ext, {
      installed: installedIds.has(ext.manifest.id),
      unlistedAllowed: multiplayerOffered && ext.manifest.id === 'multiplayer',
      allowedForProfile:
        (learning.allowExtensions === undefined ||
          learning.allowExtensions.includes(ext.manifest.id)) &&
        isCategoryAllowed(ext.blockly.toolboxCategory.name, extensionMinLevel(ext), profile),
    }),
  )
  const groups = javaScriptExtensionPresentationGroups(
    candidates.map((ext) => ext.manifest.id),
    learning.extensionPresentation,
    [...installedIds],
  )
  const presentationKey = JSON.stringify([projectId, learning.extensionPresentation])
  const showMore =
    learning.extensionPresentation?.detail === 'expanded' || moreFor === presentationKey
  const visibleIds = new Set(showMore ? groups.allIds : groups.initialIds)

  const handleInstall = (ext: ExtensionDefinition) => {
    if (
      !groups.offeredIds.includes(ext.manifest.id) ||
      !isJavaScriptExtensionOffered(
        ext.manifest.id,
        learning.allowExtensions,
        learning.extensionPresentation,
      )
    )
      return
    installExtension(ext, projectStoreApi)
  }

  const handleRemoveClick = (extId: string) => {
    const project = javaScriptProject(projectStoreApi.getState().project)
    if (!project) return
    const count = countExtensionBlocksInProject(project, extId)
    if (count > 0) setPendingRemoval({ id: extId, count })
    else removeAndClean(extId)
  }

  const confirmRemove = () => {
    if (!pendingRemoval) return
    removeAndClean(pendingRemoval.id)
    setPendingRemoval(null)
  }

  const removeAndClean = (extId: string) => {
    const project = javaScriptProject(projectStoreApi.getState().project)
    if (!project) return
    const cleaned = removeExtensionArtifacts(project, extId)
    // NÃO desregistra os blocos do Blockly: o registro é global de módulo
    // compartilhado entre instâncias (invariante #5; ver removeExtension). A
    // categoria some porque a toolbox é reconstruída a partir do
    // installedExtensions abaixo, sem tocar no Blockly.Blocks.
    applyProjectState({
      ir: cleaned.ir,
      blocksState: cleaned.blocksState,
      installedExtensions: project.installedExtensions.filter(
        (extension) => extension.id !== extId,
      ),
      ...(cleaned.ir
        ? {
            files: generateProjectFiles({
              ir: cleaned.ir,
              projectName: project.name,
              jsHeader: '// Gerado pelo Sistema Zero Studio',
            }),
          }
        : {}),
    })
  }

  const handleLoadExample = (ext: ExtensionDefinition, exampleIndex: number) => {
    const project = javaScriptProject(projectStoreApi.getState().project)
    if (!project) return
    const example = examplesByExtension[ext.manifest.id]?.[exampleIndex]
    if (!example) return
    const isInstalled = project.installedExtensions.some(
      (extension) => extension.id === ext.manifest.id,
    )
    if (
      (!isInstalled && !groups.offeredIds.includes(ext.manifest.id)) ||
      (learning.allowExtensions !== undefined &&
        !learning.allowExtensions.includes(ext.manifest.id))
    )
      return
    if (
      !isInstalled &&
      findExtensionConflict(
        { id: ext.manifest.id, conflictsWith: ext.conflictsWith },
        project.installedExtensions.map((installed) => ({
          id: installed.id,
          conflictsWith: OFFICIAL_CATALOG.find(
            (candidate) => candidate.manifest.id === installed.id,
          )?.conflictsWith,
        })),
      )
    ) {
      setExampleRefusal('Este modelo usa outro motor. Crie um projeto novo para experimentá-lo.')
      return
    }
    const blocksState = buildWorkspaceStateFromIR(example.ir)
    if (unavailableJavaScriptStarterBlocks(blocksState, learning.grantedBlockIds).length > 0) {
      setExampleRefusal('Este modelo usa blocos que você ainda não conquistou.')
      return
    }
    setExampleRefusal(null)
    if (!isInstalled) registerExtension(ext)
    applyProjectState({
      ir: example.ir,
      blocksState,
      installedExtensions: isInstalled
        ? project.installedExtensions
        : [
            ...project.installedExtensions,
            { id: ext.manifest.id, version: ext.manifest.version, installedAt: Date.now() },
          ],
      files: generateProjectFiles({
        ir: example.ir,
        projectName: project.name,
      }),
    })
    // Assets embutidos do exemplo (ex.: sprite do inimigo) — o patch acima não carrega
    // `assets`, então entram pelo addAsset (igual ao caminho dos exemplos clássicos).
    for (const asset of example.assets ?? []) {
      projectStoreApi.getState().addAsset({
        name: asset.name,
        dataUrl: asset.dataUrl,
        width: asset.width,
        height: asset.height,
        source: asset.source,
        libId: asset.libId,
      })
    }
  }

  // Exemplo CLÁSSICO (sem extensão): aplica a IR direto, sem registrar extensão.
  const handleLoadCoreExample = async (summary: CoreExampleSummary) => {
    const project = javaScriptProject(projectStoreApi.getState().project)
    if (!project) return
    setCoreExampleLoading(summary.name)
    setCoreExampleError(false)
    try {
      const example = await loadCoreExample(summary.name)
      if (projectStoreApi.getState().project !== project) return
      const blocksState = buildWorkspaceStateFromIR(example.ir, example.workspaceOptions)
      if (
        unavailableJavaScriptStarterBlocks(blocksState, currentLearning.current.grantedBlockIds)
          .length > 0
      ) {
        setExampleRefusal('Este modelo usa blocos que você ainda não conquistou.')
        return
      }
      setExampleRefusal(null)
      applyProjectState({
        ir: example.ir,
        blocksState,
        installedExtensions: project.installedExtensions,
        files: generateProjectFiles({ ir: example.ir, projectName: project.name }),
      })
      // Assets embutidos do exemplo (ex.: fundo por CSS): o patch acima não carrega
      // `assets`, então entram pelo addAsset. Nome já existente no projeto = já tem
      // uma imagem com esse nome referenciável pelo CSS — o erro é ignorado.
      for (const asset of example.assets ?? []) {
        projectStoreApi.getState().addAsset({
          name: asset.name,
          dataUrl: asset.dataUrl,
          width: asset.width,
          height: asset.height,
          source: asset.source,
          libId: asset.libId,
        })
      }
    } catch {
      setCoreExampleError(true)
    } finally {
      setCoreExampleLoading(null)
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={t('panel.extensions')}
        className="w-[640px] max-w-[90vw]"
        footer={
          <Button variant="ghost" size="sm" onClick={onClose}>
            Fechar
          </Button>
        }
      >
        <p className="mb-3 text-xs italic text-sz-fg-mute">{t('extensions.officialOnly')}</p>
        {exampleRefusal ? (
          <p role="alert" className="mb-3 text-sm text-sz-error">
            {exampleRefusal}
          </p>
        ) : null}
        {showExamples && examplesStatus === 'loading' && (
          <p role="status" aria-live="polite" className="mb-3 text-xs text-sz-fg-soft">
            {t('extensions.examplesLoading')}
          </p>
        )}
        {showExamples && examplesStatus === 'error' && (
          <div
            role="alert"
            className="mb-3 flex items-center justify-between gap-3 text-xs text-sz-error"
          >
            <span>{t('extensions.examplesError')}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExamplesAttempt((attempt) => attempt + 1)}
            >
              {t('extensions.examplesRetry')}
            </Button>
          </div>
        )}
        <ul className="space-y-3">
          {candidates
            .filter((ext) => visibleIds.has(ext.manifest.id))
            .map((ext) => {
              const installed = installedIds.has(ext.manifest.id)
              const conflictId = ext.conflictsWith?.find((id) => installedIds.has(id))
              const conflictName = OFFICIAL_CATALOG.find((item) => item.manifest.id === conflictId)
                ?.manifest.name
              const docsOpen = docsOpenId === ext.manifest.id
              const loadedDocs = docsByExtension[ext.manifest.id]
              const docsError = docsErrors[ext.manifest.id] === true
              const docsLoading =
                Boolean(ext.documentation) && loadedDocs === undefined && !docsError
              const docsToRender = loadedDocs ?? ext.manifest.docs
              return (
                <li
                  key={ext.manifest.id}
                  className="rounded-md border border-sz-border bg-sz-panel-soft p-3"
                >
                  {/* Linha única: identidade à esquerda, ação à direita (card enxuto). */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <strong className="truncate text-sm text-sz-fg">{ext.manifest.name}</strong>
                      <span className="shrink-0 text-xs text-sz-fg-mute">
                        v{ext.manifest.version}
                      </span>
                      {installed && <Badge tone="success">{t('extensions.installed')}</Badge>}
                    </div>
                    <div className="shrink-0">
                      {installed ? (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleRemoveClick(ext.manifest.id)}
                        >
                          {t('extensions.remove')}
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={Boolean(conflictId)}
                          title={
                            conflictName
                              ? `Remova ${conflictName} antes de instalar ${ext.manifest.name}.`
                              : undefined
                          }
                          onClick={() => handleInstall(ext)}
                        >
                          {t('extensions.install')}
                        </Button>
                      )}
                    </div>
                  </div>
                  {!installed && conflictName && (
                    <p className="mt-2 text-xs text-sz-warning">
                      Para instalar {ext.manifest.name}, remova {conflictName}: as duas extensões
                      controlam a mesma tela.
                    </p>
                  )}
                  <p className="mt-1 line-clamp-2 text-xs text-sz-fg-soft">
                    {ext.manifest.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <span className="text-[10px] uppercase tracking-wide text-sz-fg-mute">
                      {t('extensions.permissions')}:
                    </span>
                    {ext.manifest.permissions.map((p) => (
                      <Badge key={p} tone="accent">
                        {p}
                      </Badge>
                    ))}
                    {(ext.manifest.docs.trim().length > 0 || ext.documentation) && (
                      <button
                        type="button"
                        aria-expanded={docsOpen}
                        className="ml-auto shrink-0 text-xs font-medium text-sz-accent hover:underline"
                        onClick={() => setDocsOpenId(docsOpen ? null : ext.manifest.id)}
                      >
                        {docsOpen ? t('extensions.docsHide') : t('extensions.docsShow')}
                      </button>
                    )}
                  </div>
                  {docsOpen && (
                    <div className="mt-2 flex max-h-[40vh] flex-col gap-2 overflow-y-auto rounded border border-sz-border bg-sz-panel p-3 text-xs text-sz-fg-soft">
                      <div
                        // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML saneado por renderLessonMarkdown (escape-first + subconjunto seguro)
                        dangerouslySetInnerHTML={{ __html: renderLessonMarkdown(docsToRender) }}
                      />
                      {docsLoading && (
                        <p role="status" className="text-sz-fg-mute">
                          {t('extensions.docsLoading')}
                        </p>
                      )}
                      {docsError && (
                        <div
                          role="alert"
                          className="flex items-center justify-between gap-2 text-sz-error"
                        >
                          <span>{t('extensions.docsError')}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDocsErrors((current) => ({
                                ...current,
                                [ext.manifest.id]: false,
                              }))
                              setDocsAttempt((attempt) => attempt + 1)
                            }}
                          >
                            {t('extensions.docsRetry')}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  {showExamples && (examplesByExtension[ext.manifest.id]?.length ?? 0) > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-sz-border pt-2">
                      <span className="text-[10px] uppercase tracking-wide text-sz-fg-mute">
                        {t('extensions.loadExample')}:
                      </span>
                      {examplesByExtension[ext.manifest.id]?.map((example, i) => (
                        <Button
                          key={example.name}
                          variant="ghost"
                          size="sm"
                          onClick={() => handleLoadExample(ext, i)}
                        >
                          {example.name}
                        </Button>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
        </ul>
        {learning.extensionPresentation && groups.additionalIds.length > 0 && !showMore ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMoreFor(presentationKey)}
            aria-expanded={false}
          >
            Mais criações
          </Button>
        ) : null}

        {showExamples && CORE_EXAMPLE_SUMMARIES.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase text-sz-fg-mute">
              Exemplos clássicos (sem extensão)
            </p>
            <ul className="mt-2 space-y-2">
              {CORE_EXAMPLE_SUMMARIES.map((example) => (
                <li
                  key={example.name}
                  className="flex items-center justify-between gap-3 rounded-md border border-sz-border bg-sz-panel-soft p-3"
                >
                  <div className="min-w-0 flex-1">
                    <strong className="text-sm text-sz-fg">{example.name}</strong>
                    <p className="mt-1 text-xs text-sz-fg-soft">{example.description}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={coreExampleLoading !== null}
                    onClick={() => void handleLoadCoreExample(example)}
                  >
                    {coreExampleLoading === example.name ? 'Carregando…' : 'Abrir'}
                  </Button>
                </li>
              ))}
            </ul>
            {coreExampleError && (
              <p role="alert" className="mt-2 text-xs text-sz-error">
                Não foi possível carregar o exemplo clássico. Tente novamente.
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={pendingRemoval !== null}
        onClose={() => setPendingRemoval(null)}
        title={t('extensions.confirmRemove')}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPendingRemoval(null)}>
              {t('extensions.cancel')}
            </Button>
            <Button variant="danger" size="sm" onClick={confirmRemove}>
              {t('extensions.remove')}
            </Button>
          </>
        }
      >
        {pendingRemoval && t('extensions.removeWarning', { count: pendingRemoval.count })}
      </Modal>
    </>
  )
}
