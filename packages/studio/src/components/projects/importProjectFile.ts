import {
  projectFormatVersion,
  SUPPORTED_PROJECT_FORMAT_VERSION,
} from '../../core/projectDocumentGuards'
import { MAX_PROJECT_IMPORT_CHARS } from '../../state/projectLimits'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import type { useSharedT } from '../../studio/shared-i18n'
import {
  type ImportRefusalKey,
  ImportTooBigError,
  importRefusalDetail,
  importRefusalKey,
  looksLikeStudioProject,
} from './importRefusal'

/** O que a importação tem a dizer: a recusa (em chave de frase) ou os avisos do jogo já gravado. */
export type ImportButtonResult =
  | { refused: ImportRefusalKey }
  | { warnings: readonly string[]; projectId: string }

export interface ImportProjectFileOptions {
  scope: ReturnType<typeof captureProjectStorageScope>
  /** Lido de novo a cada passo: o direito pode mudar enquanto o arquivo é conferido. */
  authority: () => {
    javascriptAvailable: boolean
    authorizeJavaScript?: (kind: 'classic' | 'pro', signal?: AbortSignal) => Promise<void>
    authorizePython?: (snapshot: unknown, signal?: AbortSignal) => Promise<void>
  }
  allowedExtensions?: readonly string[]
  t: ReturnType<typeof useSharedT>
}

/**
 * Lê, confere e grava um projeto vindo de arquivo. Fora do `ImportButton` para não pesar na lista
 * inicial. `null` quando a conta ou o direito mudou no meio (nada foi gravado).
 */
export async function importProjectFile(
  file: File,
  { scope, authority, allowedExtensions, t }: ImportProjectFileOptions,
): Promise<ImportButtonResult | null> {
  const current = () => captureProjectStorageScope() === scope && !scope.signal?.aborted
  try {
    // `file.size` é em BYTES; o limite real é em CARACTERES (checado abaixo
    // com `text.length`). Aqui é só um teto anti-DoS para não ler arquivos
    // gigantescos: 4 bytes/char é o pior caso de expansão UTF-8, então comparar
    // bytes contra `MAX_PROJECT_IMPORT_CHARS * 4` evita rejeitar por engano
    // conteúdo multi-byte que cabe dentro do limite de caracteres.
    if (file.size > MAX_PROJECT_IMPORT_CHARS * 4) {
      throw new ImportTooBigError()
    }
    const text = await file.text()
    if (text.length > MAX_PROJECT_IMPORT_CHARS) {
      throw new ImportTooBigError()
    }
    // O JSON.parse fica no SEU PRÓPRIO try/catch: um arquivo que não é JSON
    // (ex.: uma imagem, um .txt) estoura um SyntaxError com texto em inglês
    // ("Unexpected token o in JSON") que não diz nada a uma criança. Aqui
    // trocamos por uma frase fixa em português que aponta o próximo passo.
    // Erros de JSON-válido-mas-projeto-inválido vêm do store e NÃO são engolidos
    // por este catch: o catch de fora troca o texto técnico por uma frase.
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      return { refused: 'projects.importNotJson' }
    }
    // JSON sem a forma de projeto (nem nome, nem arquivos) é "não é um projeto do
    // Estúdio", a mesma frase de cima. O store recusaria do mesmo jeito.
    if (!looksLikeStudioProject(parsed)) {
      return { refused: 'projects.importNotJson' }
    }
    const environment = parsed as { programmingLanguage?: unknown; kind?: unknown }
    const isPython =
      projectFormatVersion(parsed) === SUPPORTED_PROJECT_FORMAT_VERSION &&
      environment.programmingLanguage === 'python'
    if (isPython) {
      await authority().authorizePython?.(parsed, scope.signal)
      if (!current()) return null
    } else {
      if (!authority().javascriptAvailable) throw new Error('JavaScript ainda não foi conquistado.')
      await authority().authorizeJavaScript?.(
        environment.kind === 'pro' ? 'pro' : 'classic',
        scope.signal,
      )
      if (!current() || !authority().javascriptAvailable) return null
    }
    const { useProjectStore, extensionDisplayName } = await import('../../state/projectStore')
    if (!current() || (!isPython && !authority().javascriptAvailable)) return null
    const { project, warnings: importWarnings } = await useProjectStore
      .getState()
      .importProjectFromJSON(parsed, {
        storageScope: scope,
        isCurrent: () => current() && (isPython || authority().javascriptAvailable),
      })
    // ⚠️ Daqui em diante o projeto JÁ está gravado e aparece na lista: nenhum tropeço pode
    // cair no catch de baixo, que diria à criança "Nada mudou na sua lista".
    const warns = [...importWarnings]
    if (allowedExtensions) {
      const unavailable = project.installedExtensions
        .map((extension) => extension.id)
        .filter((id) => !allowedExtensions.includes(id))
      if (unavailable.length > 0) {
        // A criança lê o NOME da ferramenta (Jogo 2D), nunca o id interno (game-2d).
        const names = unavailable.map(extensionDisplayName).join(', ')
        warns.push(t('projects.importWarn.locked', { names }))
      }
    }
    return { warnings: warns, projectId: project.id }
  } catch (err) {
    // A criança lê uma frase; o motivo técnico (caminho no documento, tipo de bloco,
    // código da recusa) fica no console para quem investiga.
    console.warn('[studio] importação recusada', importRefusalDetail(err))
    return { refused: importRefusalKey(err) }
  }
}
