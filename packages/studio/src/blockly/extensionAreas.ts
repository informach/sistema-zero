import type { JSStatement } from '../ir/schema'
import {
  type ExtensionAreaSet,
  TRAINING_AREA_SET,
} from '../official-extensions/training-game/areas'

export type { ExtensionAreaSet }

/**
 * Áreas que uma extensão traz para o projeto (hoje: as três do Jogo de Treino). São molduras de
 * verdade, como as seis do núcleo, mas só existem nos projetos que usam a extensão. Lista
 * estática, como o `OFFICIAL_CATALOG`: nada depende da ordem em que os módulos carregam.
 *
 * O que muda no Estúdio é só ACRESCENTAR: as áreas do núcleo, os projetos salvos e as aulas não
 * passam por nada novo, porque nenhum deles tem estas molduras.
 */
export const EXTENSION_AREA_SETS: readonly ExtensionAreaSet[] = Object.freeze([TRAINING_AREA_SET])

/** Os tipos de todas as molduras de extensão. */
export const EXTENSION_AREA_FRAME_TYPES: ReadonlySet<string> = new Set(
  EXTENSION_AREA_SETS.flatMap((set) => set.frames),
)

export function isExtensionAreaFrame(type: string): boolean {
  return EXTENSION_AREA_FRAME_TYPES.has(type)
}

/** Monta os blocos de uma moldura de extensão sabendo qual é (IR → blocos). */
export function inExtensionArea<T>(frame: string, run: () => T): T {
  const set = extensionAreaSetOfFrame(frame)
  return set ? set.inFrame(frame, run) : run()
}

/** O conjunto de áreas dono de uma moldura. */
export function extensionAreaSetOfFrame(type: string): ExtensionAreaSet | undefined {
  return EXTENSION_AREA_SETS.find((set) => set.frames.includes(type))
}

/**
 * Separa o statement de um jogo de extensão nas molduras dele (o inverso do que o `buildIR`
 * junta). Devolve null quando o statement é comum e fica na área ⚙️ Ao iniciar.
 */
export function extensionAreaChildren(
  statement: JSStatement,
): { set: ExtensionAreaSet; children: JSStatement[][] } | null {
  for (const set of EXTENSION_AREA_SETS) {
    const children = set.fromStatement(statement)
    if (children) return { set, children }
  }
  return null
}

/** As molduras que a paleta deve oferecer, dados os blocos que ela já oferece. */
export function offeredExtensionAreaFrames(offeredTypes: Iterable<string>): string[] {
  const types = [...offeredTypes]
  return EXTENSION_AREA_SETS.filter((set) =>
    types.some((type) => type.startsWith(set.blockPrefix)),
  ).flatMap((set) => [...set.frames])
}
