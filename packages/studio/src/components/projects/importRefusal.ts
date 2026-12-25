import {
  isDocumentRecord,
  ProjectDocumentError,
  ProjectTooLargeError,
  SUPPORTED_PROJECT_FORMAT_VERSION,
} from '../../core/projectDocument'

/**
 * Recusas da importação, em frase de criança. O texto técnico das recusas (o caminho no
 * documento, o tipo de bloco, o motivo do validador) é para quem diagnostica e vai só para o
 * console: na tela ele aparecia cru ("fora da allowlist", "$.installedExtensions") e não dizia
 * nada a quem tentava abrir o próprio jogo. Aqui só se escolhe a FRASE; as regras de recusa
 * continuam onde estão (validação e migrações do documento).
 */
export type ImportRefusal =
  | 'outro-arquivo'
  | 'mais-novo'
  | 'blocos'
  | 'partes'
  | 'grande'
  | 'agora-nao'

/** O arquivo passou do teto de tamanho antes mesmo de ser lido como projeto. */
export class ImportTooBigError extends Error {
  constructor() {
    super('arquivo excede o tamanho máximo permitido')
    this.name = 'ImportTooBigError'
  }
}

/**
 * Um JSON que nem tem a forma de projeto (sem nome ou sem arquivos) é "este arquivo não é um
 * projeto do Estúdio", a mesma frase do arquivo que nem é JSON. É a mesma checagem de entrada do
 * `prepareProjectDocument`; só serve para escolher a frase, quem recusa é ele.
 */
export function looksLikeStudioProject(value: unknown): boolean {
  if (!isDocumentRecord(value) || typeof value.name !== 'string') return false
  const pythonPro =
    value.formatVersion === SUPPORTED_PROJECT_FORMAT_VERSION &&
    value.programmingLanguage === 'python' &&
    value.kind === 'pro'
  return isDocumentRecord(pythonPro ? value.tree : value.files)
}

export function importRefusal(err: unknown): ImportRefusal {
  // Grande demais é PERMANENTE: a frase genérica mandaria tentar de novo para sempre.
  if (err instanceof ImportTooBigError || err instanceof ProjectTooLargeError) return 'grande'
  if (err instanceof ProjectDocumentError) {
    if (err.code === 'future-format') return 'mais-novo'
    if (err.path === '$.blocksState' || err.path.startsWith('$.blocksState.')) return 'blocos'
    return 'partes'
  }
  return 'agora-nao'
}

/** O detalhe que a tela não mostra, para o console de quem investiga. */
export function importRefusalDetail(err: unknown): Record<string, string> {
  if (err instanceof ProjectDocumentError)
    return { code: err.code, path: err.path, message: err.message }
  if (err instanceof Error) return { name: err.name, message: err.message }
  return { value: String(err) }
}
