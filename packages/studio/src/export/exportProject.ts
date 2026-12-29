import { isPythonProject, type EditableStudioProject as Project } from '../core/editableProject'
import type { StudioRuntimeEnvironment } from '../runtime/environment'
import { classicDeployTemplates, proDeployTemplates } from './deployTemplates'
import { buildClassicFileMap, buildProFileMap, type ExportFileMap } from './fileMap'
import { defaultMinifiers, identityMinifiers, type Minifiers } from './minify'
import { multiplayerExportFor } from './multiplayerExportFiles'
import { sanitizeBaseFilename } from './sanitize'
import { zipFiles } from './zip'

export type ExportStep = 'collecting' | 'minifying' | 'zipping' | 'done'

export interface ExportOptions {
  signal?: AbortSignal
  runtimeEnvironment?: StudioRuntimeEnvironment | null
  /** Minifica o caminho clássico. Default true. Ignorado no pro (Vite minifica). */
  minify?: boolean
  /** Injeta minificadores (testes usam `identityMinifiers`). */
  minifiers?: Minifiers
  /** Progresso grosso para a UI. */
  onProgress?: (step: ExportStep, pct: number) => void
  /**
   * A origem do app em que o Estúdio está aberto. Com o Multiplayer, a cópia grava o player
   * oficial da publicação só quando esta origem é uma das oficiais (MP-50).
   */
  platformOrigin?: string
  /** O id do post no Mural que o host informou (o clássico JavaScript não guarda o link). */
  publicationPlayId?: string
}

export interface ExportResult {
  blob: Blob
  filename: string
  kind: 'classic' | 'pro'
  /** Avisos não-fatais (ex.: pro sem script de build). */
  warnings: string[]
}

/**
 * Build de produção do projeto → ZIP pronto para deploy (Railway). Clássico vira
 * site estático minificado sob `public/`; pro embarca a árvore Vite e o build
 * roda no deploy. Em ambos adiciona Dockerfile/railway.json/.dockerignore/README.
 */
export async function exportProject(
  project: Project,
  opts: ExportOptions = {},
): Promise<ExportResult> {
  const report = (step: ExportStep, pct: number) => opts.onProgress?.(step, pct)
  opts.signal?.throwIfAborted()
  if (isPythonProject(project)) {
    // MP-50: o ambiente Python da cópia ainda não tem o `sz` da cópia exportada; o pacote não
    // rodaria (o executor recusa o Multiplayer sem a ponte da plataforma).
    if (project.installedExtensions.some((extension) => extension.id === 'multiplayer'))
      throw new Error(PYTHON_MULTIPLAYER_EXPORT_REFUSAL)
    const captured = structuredClone(project)
    report('collecting', 5)
    const { buildPythonWebFiles } = await import('./pythonWeb')
    const signal = opts.runtimeEnvironment?.signal
      ? AbortSignal.any([
          opts.signal ?? new AbortController().signal,
          opts.runtimeEnvironment.signal,
        ])
      : (opts.signal ?? new AbortController().signal)
    const built = await buildPythonWebFiles(captured, opts.runtimeEnvironment ?? undefined, signal)
    report('zipping', 80)
    const bytes = await zipFiles(built.files, { signal })
    await built.revalidate()
    signal.throwIfAborted()
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/zip' })
    report('done', 100)
    return {
      blob,
      filename: `${sanitizeBaseFilename(captured.name)}-web.zip`,
      kind: captured.kind,
      warnings: built.warnings,
    }
  }
  const isPro = project.kind === 'pro' && !!project.tree

  report('collecting', 5)

  let files: ExportFileMap
  const warnings: string[] = []

  const multiplayer = await multiplayerExportFor(project, {
    platformOrigin: opts.platformOrigin,
    playId: opts.publicationPlayId,
  })
  if (isPro) {
    const built = await buildProFileMap(project, multiplayer ? { multiplayer } : {})
    files = built.files
    warnings.push(...built.warnings)
    // Não sobrescreve arquivos de deploy que o usuário já tenha na árvore.
    const deploy = proDeployTemplates(project.name, 'package-lock.json' in files)
    for (const [path, content] of Object.entries(deploy)) {
      if (!(path in files)) files[path] = content
    }
  } else {
    report('minifying', 30)
    const minifiers =
      opts.minifiers ?? (opts.minify === false ? identityMinifiers : await defaultMinifiers())
    const built = await buildClassicFileMap(project, minifiers, multiplayer ? { multiplayer } : {})
    files = built.files
    warnings.push(...built.warnings)
    Object.assign(files, classicDeployTemplates(project.name))
  }

  report('zipping', 80)
  const bytes = await zipFiles(files, { signal: opts.signal })
  // Cópia para um Uint8Array com ArrayBuffer "comum": o retorno do fflate é
  // tipado como ArrayBufferLike (pode ser SharedArrayBuffer), que o Blob recusa.
  const blobBytes = new Uint8Array(bytes.byteLength)
  blobBytes.set(bytes)
  const blob = new Blob([blobBytes], { type: 'application/zip' })

  report('done', 100)

  return {
    blob,
    filename: `${sanitizeBaseFilename(project.name)}-deploy.zip`,
    kind: isPro ? 'pro' : 'classic',
    warnings,
  }
}

/** A recusa da cópia web Python com Multiplayer (o mesmo texto do diálogo). */
export const PYTHON_MULTIPLAYER_EXPORT_REFUSAL =
  'A cópia web de um jogo Python com Multiplayer ainda não roda fora do Sistema Zero. Para jogar junto, use o Sistema Zero; para guardar o código, use Baixar fonte.'
