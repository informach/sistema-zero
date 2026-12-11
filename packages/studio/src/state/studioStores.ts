import { useContext } from 'react'
import { createTranslator, type Locale, type StudioProBuildLimits } from '#core'
import { createPersistenceService, type PersistenceService } from '../persistence/service'
import { resolvePersistenceAdapter, type StudioPersistence } from '../persistence/types'
import { createStudioRuntimeCapture, type StudioRuntimeCapture } from '../runtime/capture'
import {
  createPythonEditorConsole,
  type PythonEditorConsole,
} from '../runtime/python/editorConsole'
import type {
  StudioStudentTestsRunSummary,
  StudioStudentTestsServer,
} from '../studio/student-tests-server'
import type { StudioWorkspacePreferencesAdapter } from '../studio/workspace'
import { createDiagnosticsStore } from './diagnosticsStore'
import { createEditorHistory, type EditorHistory } from './editorHistory'
import { createHighlightStore } from './highlightStore'
import { createLogsStore } from './logsStore'
import { createPendingEditorEdits, type PendingEditorEdits } from './pendingEditorEdits'
import { createPreviewSlot, type PreviewDocumentSource } from './previewDocumentFactory'
import { captureProjectStorageScope, type ProjectStorageScope } from './projectStorageRuntime'
import {
  createLocalPersistenceAdapter,
  createProjectStore,
  type StudioLimits,
  useProjectStore,
} from './projectStore'
import { createProRunStore } from './proRun'
import type { PythonTestHostSource } from './pythonTestHost'
import { createSourcemapStore } from './sourcemapStore'
import { StudioStoresContext } from './storesContext'
import { createUIStore } from './uiStore'
import { createLocalWorkspacePreferences } from './workspacePreferences'

/**
 * Conjunto de stores + serviço de persistência de UMA instância do <Studio>.
 * Criado no mount (1x por instância) e distribuído via StudioStoresContext —
 * duas instâncias na mesma página não compartilham projeto/console/highlight,
 * e cada montagem nasce limpa (StrictMode-safe).
 *
 * `settingsStore` fica DE FORA de propósito: é preferência do usuário
 * (tema/fonte do código/chave de IA), compartilhada entre instâncias e
 * persistida em IndexedDB — singleton de módulo.
 */
export interface StudioStores {
  project: ReturnType<typeof createProjectStore>
  ui: ReturnType<typeof createUIStore>
  highlight: ReturnType<typeof createHighlightStore>
  logs: ReturnType<typeof createLogsStore>
  sourcemap: ReturnType<typeof createSourcemapStore>
  diagnostics: ReturnType<typeof createDiagnosticsStore>
  pendingEditorEdits: PendingEditorEdits
  runtimeCapture: StudioRuntimeCapture
  pythonConsole: PythonEditorConsole
  /** As pilhas de desfazer dos editores desta instância (os botões da barra). */
  editorHistory: EditorHistory
  /** O estado de execução do projeto Pro (o Rodar/Parar da barra lê daqui; a prévia publica). */
  proRun: ReturnType<typeof createProRunStore>
  /** O documento do jogo como a prévia o monta (a aba "Meus testes" pede a ela). */
  previewDocument: PreviewDocumentSource
  /** O ambiente e o projeto do Python como a prévia os tem (a aba "Meus testes" pede a ela). */
  pythonTestHost: PythonTestHostSource
  /** O executor dos testes do Pro no servidor (a aba "Meus testes" no Pro); `null` sem ele. */
  studentTestsServer: StudioStudentTestsServer | null
  /** O resumo de cada rodada dos casos de teste para o host; `null` sem ele. */
  studentTestsRun: ((summary: StudioStudentTestsRunSummary) => void) | null
  persistence: PersistenceService
  workspacePreferences: StudioWorkspacePreferencesAdapter | null
}

export interface CreateStudioStoresOptions {
  /** Estático por instância (como locale): trocar exige remount do <Studio>. */
  persistence?: StudioPersistence
  workspacePreferences?: StudioWorkspacePreferencesAdapter
  /** Limites de política do host (maxFileChars etc.) — também estáticos. */
  limits?: StudioLimits
  /** Cotas do compilador Pro remoto, quando o host usa um runtime remoto. */
  proBuildLimits?: StudioProBuildLimits
  /** O executor dos testes do Pro no servidor, quando o host o entrega (estático por instância). */
  studentTestsServer?: StudioStudentTestsServer
  /** O resumo de cada rodada dos casos de teste (estático por instância). */
  studentTestsRun?: (summary: StudioStudentTestsRunSummary) => void
  /** Locale estático usado também por mensagens produzidas fora do React. */
  locale?: Locale
}

export function createStudioStores(options: CreateStudioStoresOptions = {}): StudioStores {
  const project = createProjectStore({
    limits: options.limits,
    proBuildLimits: options.proBuildLimits,
    translator: createTranslator(options.locale ?? 'pt-BR'),
  })
  const adapter = resolvePersistenceAdapter(
    options.persistence ?? 'local',
    createLocalPersistenceAdapter,
  )
  const pendingEditorEdits = createPendingEditorEdits()
  return {
    project,
    ui: createUIStore(),
    highlight: createHighlightStore(),
    logs: createLogsStore(),
    sourcemap: createSourcemapStore(),
    diagnostics: createDiagnosticsStore(),
    pendingEditorEdits,
    runtimeCapture: createStudioRuntimeCapture(),
    pythonConsole: createPythonEditorConsole(),
    editorHistory: createEditorHistory(),
    proRun: createProRunStore(),
    previewDocument: createPreviewSlot(),
    pythonTestHost: createPreviewSlot(),
    studentTestsServer: options.studentTestsServer ?? null,
    studentTestsRun: options.studentTestsRun ?? null,
    workspacePreferences:
      options.workspacePreferences ??
      ((options.persistence ?? 'local') === 'local' ? createLocalWorkspacePreferences() : null),
    persistence: createPersistenceService(project, adapter, {
      flushPendingEditorEdits: () => pendingEditorEdits.flush(),
    }),
  }
}

// Fallback fora de um <Studio> (lista de projetos/testes): serviço sobre a
// store default + IndexedDB, espelhando o comportamento do app standalone.
// Returning to the same namespace creates a new lifetime/signal, so the string alone is not a key.
/** Id do projeto que ficou na store default depois de uma troca de perfil. */
let carriedOverProjectId: string | null = null
let defaultPersistence: { scope: ProjectStorageScope; service: PersistenceService } | null = null

/** Serviço de persistência da instância atual (Salvar explícito, flush). */
export function useStudioPersistence(): PersistenceService {
  const stores = useContext(StudioStoresContext)
  if (stores) return stores.persistence
  const scope = captureProjectStorageScope()
  if (defaultPersistence?.scope !== scope) {
    const local = createLocalPersistenceAdapter()
    const service = createPersistenceService(useProjectStore, {
      ...local,
      // Projeto que veio do perfil anterior e continua na store default (ver abaixo): não é
      // deste banco e não é gravado nele.
      save: async (snapshot) => {
        if (carriedOverProjectId === snapshot.id) return
        await local.save(snapshot)
      },
    })
    defaultPersistence = { scope, service }
    // A troca de perfil aborta este sinal NA HORA, antes de qualquer rerender. É o único ponto em
    // que o projeto ainda é com certeza do perfil antigo: o que falta gravar vai para o banco DELE.
    // O projeto continua na store (a tela aberta ainda o mostra), marcado como "veio de outro
    // perfil" até a store receber outro projeto; enquanto isso o serviço do perfil novo não o grava.
    scope.signal?.addEventListener(
      'abort',
      () => {
        const state = useProjectStore.getState()
        if (!state.project) return
        if (state.isDirty) void service.save().catch(() => {})
        const carried = state.project
        carriedOverProjectId = carried.id
        // Vale enquanto a store guarda o MESMO objeto: qualquer troca (abrir, hidratar, editar)
        // já é um ato feito no perfil novo.
        const stop = useProjectStore.subscribe((next) => {
          if (next.project === carried) return
          if (carriedOverProjectId === carried.id) carriedOverProjectId = null
          stop()
        })
      },
      { once: true },
    )
  }
  return defaultPersistence.service
}

/** Buffers de edição que devem ser materializados antes de expor um snapshot. */
export function usePendingEditorEdits(): PendingEditorEdits | null {
  return useContext(StudioStoresContext)?.pendingEditorEdits ?? null
}

export function useStudioRuntimeCapture(): StudioRuntimeCapture | null {
  return useContext(StudioStoresContext)?.runtimeCapture ?? null
}

export function usePythonEditorConsole(): PythonEditorConsole | null {
  return useContext(StudioStoresContext)?.pythonConsole ?? null
}

/**
 * As pilhas de desfazer dos editores desta instância. `null` fora de um <Studio> (a lista de
 * projetos, testes de componente isolados): ali não há editor e a barra não mostra os botões.
 */
export function useEditorHistory(): EditorHistory | null {
  return useContext(StudioStoresContext)?.editorHistory ?? null
}

/**
 * A fábrica do documento do jogo desta instância (a prévia registra; a aba "Meus testes" pede).
 * `null` fora de um <Studio>.
 */
export function usePreviewDocumentSource(): PreviewDocumentSource | null {
  return useContext(StudioStoresContext)?.previewDocument ?? null
}

/**
 * O anfitrião dos testes no Python desta instância (a prévia Python registra; a aba "Meus testes"
 * pede). `null` fora de um <Studio>.
 */
export function usePythonTestHostSource(): PythonTestHostSource | null {
  return useContext(StudioStoresContext)?.pythonTestHost ?? null
}
