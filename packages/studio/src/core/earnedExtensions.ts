import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { pythonCourseExtensionsForBlocks } from '../python/course-unlocks'

/**
 * As extensões que a pessoa tem no Estúdio, pela lista de blocos conquistados (regra da usuária: "se
 * tiver blocos daquela extensão que eu tô liberando, automaticamente vai estar liberando aquela
 * extensão"). O vínculo bloco → extensão é o do catálogo do próprio Estúdio: ninguém declara
 * extensão à mão e não há mapa duplicado.
 *
 * É a fonte ÚNICA da regra: o host do editor (`member-shell/server/studio-unlocks.ts`, que monta o
 * `allowedExtensions` e o aviso "ainda vai ganhar" da importação) e o Members (a decisão de abrir
 * sala do Multiplayer) usam estas funções. Só servidor: importa o catálogo inteiro de blocos.
 */
const EXTENSION_BY_BLOCK: ReadonlyMap<string, string> = new Map(
  SERVER_BLOCK_CATALOG.filter((entry) => entry.extension).map((entry) => [
    entry.type,
    entry.extension as string,
  ]),
)

/** As extensões liberadas pelos blocos da lista (bloco fora do catálogo não libera nada). */
export function extensionsForBlocks(blocks: readonly string[]): string[] {
  const extensions = new Set<string>()
  for (const type of blocks) {
    const extension = EXTENSION_BY_BLOCK.get(type)
    if (extension) extensions.add(extension)
  }
  return [...extensions]
}

/** Todas as extensões com blocos no catálogo (o catálogo inteiro da equipe). */
export function allCatalogExtensions(): string[] {
  return [...new Set(EXTENSION_BY_BLOCK.values())]
}

/**
 * As extensões do projeto que a pessoa ainda vai ganhar: as instaladas que os blocos conquistados
 * não liberam. É a mesma conta do editor: no JavaScript, a do aviso "Este projeto usa ferramentas
 * que você ainda vai ganhar" (`allowedExtensions` do host); no Python, a das extensões concedidas
 * pelos cursos Python (`freePythonCurriculum` do Members, sem o teto da release, que a sala confere
 * à parte). `earnedBlocks === null` é a prévia da equipe (o catálogo inteiro): nada falta.
 */
export function extensionsStillToEarn(
  projectExtensions: readonly string[],
  earnedBlocks: readonly string[] | null,
  language: 'javascript' | 'python' = 'javascript',
): string[] {
  if (earnedBlocks === null) return []
  const earned = new Set(
    language === 'python'
      ? pythonCourseExtensionsForBlocks(earnedBlocks)
      : extensionsForBlocks(earnedBlocks),
  )
  return [...new Set(projectExtensions)].filter((id) => !earned.has(id))
}
