import type { OfficialPlayTarget } from '@sistemazero/multiplayer-client/export-launcher'
import type { EditableStudioProject } from '../core/editableProject'
import { multiplayerRuntimeSource } from '../official-extensions/multiplayer/runtime'
import type { ExportFileMap } from './fileMap'

/**
 * O que a cópia exportada de um projeto com Multiplayer leva (MP-50), sem nada pesado: o mapa de
 * arquivos do clássico e do Pro usa isto sem carregar o compilador nem o índice do Multiplayer.
 * Quem monta a cópia é `multiplayerWeb.ts`.
 */

export interface MultiplayerExport {
  /** O runtime do Multiplayer da cópia (vai no lugar do runtime da plataforma). */
  readonly runtime: string
  /** Arquivos a mais, relativos à raiz do site exportado. */
  readonly files: Readonly<Record<string, string>>
  /** O player oficial gravado na cópia, ou nenhum. */
  readonly target: OfficialPlayTarget | null
}

export const MULTIPLAYER_EXPORT_MANIFEST_PATH = 'sz-multiplayer/manifesto.json'
export const MULTIPLAYER_EXPORT_README_PATH = 'sz-multiplayer/LEIA-ME.txt'

/** O runtime da plataforma que o Estúdio copia no projeto Pro (o "SDK" das cópias da MP-44). */
const PLATFORM_COPY_PATHS = ['public/sz-ext/multiplayer.js', 'src/converted/sz-ext/multiplayer.js']

/**
 * Leva os arquivos da cópia para o mapa de um site (prefixo `public/` no clássico e no Pro). Um
 * arquivo do aluno no mesmo caminho fica como está, com aviso: a cópia nunca apaga a fonte.
 */
export function addMultiplayerExportFiles(
  files: ExportFileMap,
  exported: MultiplayerExport,
  prefix: string,
): string[] {
  const warnings: string[] = []
  for (const [path, content] of Object.entries(exported.files)) {
    const destination = `${prefix}${path}`
    if (destination in files) {
      warnings.push(
        `O arquivo "${destination}" do projeto foi mantido e a cópia ficou sem o ${path.endsWith('.json') ? 'manifesto' : 'leia-me'} do Multiplayer.`,
      )
      continue
    }
    files[destination] = content
  }
  return warnings
}

/**
 * No Pro, troca na cópia o runtime da plataforma que a conversão escreveu pelo runtime da cópia
 * exportada. Um arquivo alterado pelo aluno no lugar dele é a fonte do aluno: fica como está.
 */
export function applyProMultiplayerExport(
  files: ExportFileMap,
  exported: MultiplayerExport,
): string[] {
  const warnings: string[] = []
  let platformCopies = 0
  for (const path of PLATFORM_COPY_PATHS) {
    const current = files[path]
    if (current === undefined) continue
    if (current === multiplayerRuntimeSource) {
      files[path] = exported.runtime
      platformCopies += 1
    } else
      warnings.push(
        `A cópia do Multiplayer em "${path}" foi alterada no projeto e foi levada como está. Ela não mostra o aviso de que a partida online acontece no Sistema Zero.`,
      )
  }
  if (platformCopies === 0 && warnings.length === 0)
    warnings.push(
      'Este projeto Pro não tem a cópia do Multiplayer que o Estúdio escreve. A cópia exportada não mostra o aviso de que a partida online acontece no Sistema Zero.',
    )
  return [...warnings, ...addMultiplayerExportFiles(files, exported, 'public/')]
}

/**
 * O que o host sabe da publicação na hora de exportar: a origem do app em que o Estúdio está
 * aberto e o id do post no Mural (o `status` do Compartilhar). No clássico JavaScript o projeto não
 * guarda o link; no Pro e no Python clássico, o link local vale quando o host não disse.
 */
export interface MultiplayerExportPublication {
  readonly platformOrigin?: string
  readonly playId?: string
}

/** A cópia do Multiplayer (MP-50), carregada só para quem tem o complemento. */
export async function multiplayerExportFor(
  project: EditableStudioProject,
  publication: MultiplayerExportPublication,
): Promise<MultiplayerExport | undefined> {
  if (!project.installedExtensions.some((extension) => extension.id === 'multiplayer'))
    return undefined
  const { buildMultiplayerExport, multiplayerPublicationBinding } = await import('./multiplayerWeb')
  return buildMultiplayerExport({
    project,
    publicationBinding: multiplayerPublicationBinding(project, publication),
  })
}
