import { CENA_STAGE_DATA_KEY } from './areas'
import { CENA_BLOCKS, cenaBlockType, cenaFieldParts } from './catalog'
import { type CenaStageData, normalizeCenaStageData } from './stage'

/**
 * O que o painel da arrumação (embaixo da prévia, L2 da proposta do canvas da Faísca, 15/12/2026)
 * lê do projeto, sem Blockly: o palco guardado no estado salvo dos blocos e quanto cada personagem
 * é usado. Módulo puro: roda sobre o `blocksState` da store.
 */

/** O palco guardado no estado salvo dos blocos; null num projeto sem palco. */
export function cenaStageOf(blocksState: unknown): CenaStageData | null {
  if (!blocksState || typeof blocksState !== 'object') return null
  const raw = (blocksState as Record<string, unknown>)[CENA_STAGE_DATA_KEY]
  return raw && typeof raw === 'object' ? normalizeCenaStageData(raw) : null
}

const HAT_TYPES = new Set(CENA_BLOCKS.filter((entry) => entry.hat).map(cenaBlockType))
const ACTOR_FIELDS = new Set(
  CENA_BLOCKS.flatMap((entry) =>
    cenaFieldParts(entry)
      .filter((part) => part.kind === 'actor')
      .map((part) => part.name),
  ),
)

export function isCenaActorField(name: string): boolean {
  return ACTOR_FIELDS.has(name)
}

interface JsonBlock {
  type?: unknown
  fields?: Record<string, unknown>
  inputs?: Record<string, { block?: JsonBlock; shadow?: JsonBlock }>
  next?: { block?: JsonBlock }
}

function topBlocks(blocksState: unknown): JsonBlock[] {
  const blocks = (blocksState as { blocks?: { blocks?: unknown } } | null)?.blocks?.blocks
  return Array.isArray(blocks) ? (blocks as JsonBlock[]) : []
}

/** Algum campo de ator da pilha (o bloco, o que está dentro dele e os de baixo) cita `quem`? */
function cites(block: JsonBlock | undefined, quem: string, depth = 0): boolean {
  // Um projeto torto (ou enorme) não trava o painel.
  for (let at = block, steps = 0; at && steps < 2000 && depth < 64; at = at.next?.block, steps++) {
    for (const [name, value] of Object.entries(at.fields ?? {}))
      if (isCenaActorField(name) && value === quem) return true
    for (const input of Object.values(at.inputs ?? {}))
      if (cites(input.block, quem, depth + 1) || cites(input.shadow, quem, depth + 1)) return true
  }
  return false
}

export interface CenaActorUsage {
  /** Quantos "Quando…" começam com este personagem (os programas dele). */
  programas: number
  /**
   * Outro programa cita este personagem (com quem encosta, até quem vai). Tirar os programas dele
   * não o tira de cena: o palco o traria de volta sozinho.
   */
  citado: boolean
}

export function cenaActorUsage(blocksState: unknown, quem: string): CenaActorUsage {
  let programas = 0
  let citado = false
  for (const top of topBlocks(blocksState)) {
    // Só os programas contam (pilha solta é rascunho: não põe ninguém em cena).
    if (typeof top.type !== 'string' || !HAT_TYPES.has(top.type)) continue
    if (top.fields?.QUEM === quem) programas++
    else if (!citado && cites(top, quem)) citado = true
  }
  return { programas, citado }
}
