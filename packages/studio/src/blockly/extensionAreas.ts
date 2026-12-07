import type { JSStatement } from '../ir/schema'
import { CENA_HAT_SET } from '../official-extensions/cena-viva/areas'
import { TRAINING_AREA_SET } from '../official-extensions/training-game/areas'
import type {
  ExtensionAreaSet,
  ExtensionHat,
  FixedExtensionAreaSet,
  HatExtensionAreaSet,
} from './extensionAreaSet'

export type { ExtensionAreaSet, ExtensionHat, FixedExtensionAreaSet, HatExtensionAreaSet }

/**
 * Raízes que uma extensão traz para o projeto (`extensionAreaSet.ts`): as três áreas do Jogo de
 * Treino e os chapéus "Quando…" da Cena Viva. São raízes de verdade, como as seis áreas do
 * núcleo, mas só existem nos projetos que usam a extensão. Lista estática, como o
 * `OFFICIAL_CATALOG`: nada depende da ordem em que os módulos carregam.
 *
 * O que muda no Estúdio é só ACRESCENTAR: as áreas do núcleo, os projetos salvos e as aulas não
 * passam por nada novo, porque nenhum deles tem estas molduras.
 */
export const EXTENSION_AREA_SETS: readonly ExtensionAreaSet[] = Object.freeze([
  TRAINING_AREA_SET,
  CENA_HAT_SET,
])

/** Os tipos de todas as raízes de extensão: áreas e chapéus. Nunca são rascunho. */
export const EXTENSION_AREA_FRAME_TYPES: ReadonlySet<string> = new Set(
  EXTENSION_AREA_SETS.flatMap((set) => set.frames),
)

/**
 * Só as ÁREAS (uma de cada no projeto, oferecidas em 🗂️ Áreas do projeto, não copiáveis). Os
 * chapéus ficam de fora: repetem, moram na paleta da extensão e se copiam como qualquer pilha.
 */
export const EXTENSION_SINGLE_AREA_FRAME_TYPES: ReadonlySet<string> = new Set(
  EXTENSION_AREA_SETS.flatMap((set) => (set.kind === 'areas' ? set.frames : [])),
)

/** Os chapéus de extensão (os "Quando…" da Cena Viva): raízes com os comandos embaixo. */
export const EXTENSION_HAT_FRAME_TYPES: ReadonlySet<string> = new Set(
  EXTENSION_AREA_SETS.flatMap((set) => (set.kind === 'hats' ? set.frames : [])),
)

export function isExtensionHatFrame(type: string): boolean {
  return EXTENSION_HAT_FRAME_TYPES.has(type)
}

export function isExtensionAreaFrame(type: string): boolean {
  return EXTENSION_AREA_FRAME_TYPES.has(type)
}

export function isExtensionSingleAreaFrame(type: string): boolean {
  return EXTENSION_SINGLE_AREA_FRAME_TYPES.has(type)
}

/** Monta os blocos de uma moldura de área de extensão sabendo qual é (IR → blocos). */
export function inExtensionArea<T>(frame: string, run: () => T): T {
  const set = extensionAreaSetOfFrame(frame)
  return set?.kind === 'areas' ? set.inFrame(frame, run) : run()
}

/** O conjunto de raízes dono de uma moldura (ou de um chapéu). */
export function extensionAreaSetOfFrame(
  type: string,
  sets: readonly ExtensionAreaSet[] = EXTENSION_AREA_SETS,
): ExtensionAreaSet | undefined {
  return sets.find((set) => set.frames.includes(type))
}

/** O que o statement de uma extensão guarda, separado para voltar às raízes (IR → blocos). */
export type ExtensionRootSplit =
  | { kind: 'areas'; set: FixedExtensionAreaSet; children: JSStatement[][] }
  | { kind: 'hats'; set: HatExtensionAreaSet; hats: ExtensionHat[]; data?: unknown }

/**
 * Separa o statement de uma extensão nas raízes dela (o inverso do que o `buildIR` junta).
 * Devolve null quando o statement é comum e fica na área ⚙️ Ao iniciar.
 */
export function extensionAreaChildren(
  statement: JSStatement,
  sets: readonly ExtensionAreaSet[] = EXTENSION_AREA_SETS,
): ExtensionRootSplit | null {
  for (const set of sets) {
    if (set.kind === 'areas') {
      const children = set.fromStatement(statement)
      if (children) return { kind: 'areas', set, children }
    } else {
      const split = set.fromStatement(statement)
      if (split) return { kind: 'hats', set, ...split }
    }
  }
  return null
}

/** As molduras que 🗂️ Áreas do projeto deve oferecer, dados os blocos que a paleta oferece. */
export function offeredExtensionAreaFrames(offeredTypes: Iterable<string>): string[] {
  const types = [...offeredTypes]
  return EXTENSION_AREA_SETS.filter(
    (set) => set.kind === 'areas' && types.some((type) => type.startsWith(set.blockPrefix)),
  ).flatMap((set) => [...set.frames])
}

/** O mínimo do bloco que a coleta das raízes lê (o `Blockly.Block` real cumpre). */
export interface ExtensionRootBlock {
  readonly id: string
  readonly type: string
}

/** Como a coleta lê um bloco: o conteúdo de uma área, ou os campos e a pilha de um chapéu. */
export interface ExtensionRootReader<B extends ExtensionRootBlock> {
  /** Os statements do encaixe `CHILDREN` de uma área. */
  areaChildren(frame: B): JSStatement[]
  /** Os campos nomeados de um chapéu. */
  hatFields(hat: B): Record<string, string>
  /** Os statements encaixados embaixo de um chapéu. */
  hatBody(hat: B): JSStatement[]
  /** Os dados que o conjunto guarda no workspace (`HatExtensionAreaSet.data`). */
  extensionData(set: HatExtensionAreaSet): unknown
  /** Guarda no workspace os dados assentados (`HatExtensionAreaSet.settle`), sem evento. */
  settleData?(set: HatExtensionAreaSet, data: unknown): void
}

/**
 * Junta as raízes de extensão do topo do canvas, cada conjunto num statement da seção "start"
 * (bloco → IR). `tops` vem na ordem de leitura do canvas (`getTopBlocks(true)`).
 *
 * - Áreas: a primeira de cada tipo vale (a guarda de áreas desfaz duplicatas na interface).
 * - Chapéus: TODOS valem, na ordem do canvas; o conjunto entra quando há chapéu ou dados (o
 *   palco montado sem nenhum "Quando" ainda aparece na prévia).
 */
export function collectExtensionRoots<B extends ExtensionRootBlock>(
  tops: readonly B[],
  reader: ExtensionRootReader<B>,
  sets: readonly ExtensionAreaSet[] = EXTENSION_AREA_SETS,
): JSStatement[] {
  const out: JSStatement[] = []
  for (const set of sets) {
    if (set.kind === 'areas') {
      const frames = set.frames.map((type) => tops.find((b) => b.type === type))
      if (frames.some(Boolean))
        out.push(set.toStatement(frames.map((f) => (f ? reader.areaChildren(f) : []))))
      continue
    }
    const hats = tops
      .filter((b) => set.frames.includes(b.type))
      .map(
        (b): ExtensionHat => ({
          frame: b.type,
          id: b.id,
          fields: reader.hatFields(b),
          body: reader.hatBody(b),
        }),
      )
    const stored = reader.extensionData(set)
    const settled = set.settle?.(hats, stored)
    if (settled !== undefined) reader.settleData?.(set, settled)
    const data = settled ?? stored
    if (hats.length > 0 || data !== undefined) out.push(set.toStatement(hats, data))
  }
  return out
}
