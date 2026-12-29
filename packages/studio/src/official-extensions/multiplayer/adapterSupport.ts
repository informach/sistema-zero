/**
 * `adapter-support.json` (MP-33): as combinações de motor e modo que o harness comum homologou, cada
 * uma com o resumo (SHA-256) da evidência e os hashes dos artefatos que ela provou (o kernel, o
 * runtime ou a camada do motor, as fontes do adaptador e da ponte, e as regras de cada variante).
 *
 * O arquivo é gerado pelo harness (`bun run --cwd packages/studio gen:adapter-support`), nunca à
 * mão; `tests/multiplayer/adapter-support.test.ts` roda o harness de novo no CI e reprova quando um
 * artefato ou um resultado mudou sem gerar outra vez. "Assinado" quer dizer amarrado por hash, nunca
 * por certificado (decisão 1 do Passo 3).
 *
 * O catálogo só expõe o que está homologado: o laboratório e a sala (`labSupport`) só abrem um motor
 * com os três modos homologados no alvo `browser`. Um manifesto que não se reconhece (outra versão,
 * campo a mais ou a menos) falha fechado: nenhum motor abre, e o arquivo não é tocado.
 */
import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import committed from './adapter-support.json'

export const ADAPTER_SUPPORT_FORMAT = 1
/** O alvo homologado aqui. O Pro e a cópia web têm harness próprio (MP-44/MP-50); o nativo, a MP-49. */
export type AdapterSupportTarget = 'browser'
export const ADAPTER_SUPPORT_MODES: readonly MultiplayerMode[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
]

export interface AdapterSupportEntry {
  /** SHA-256 da evidência canônica (checagens, hashes de estado e de artefatos). */
  readonly evidence: string
  /** Os hashes dos artefatos que a evidência provou. */
  readonly artifacts: Readonly<Record<string, string>>
}

export interface AdapterSupport {
  readonly formatVersion: typeof ADAPTER_SUPPORT_FORMAT
  readonly engines: Readonly<
    Partial<
      Record<EngineId, { readonly browser: Partial<Record<MultiplayerMode, AdapterSupportEntry>> }>
    >
  >
}

export class AdapterSupportError extends Error {
  override readonly name = 'AdapterSupportError'
  constructor(
    readonly code: 'UNKNOWN_MANIFEST' | 'INVALID_MANIFEST',
    message: string,
  ) {
    super(message)
  }
}

const SHA256 = /^[0-9a-f]{64}$/
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const exactKeys = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))

/** Lê o manifesto sem consertar nada: o que não se reconhece é recusado inteiro. */
export function readAdapterSupport(value: unknown): AdapterSupport {
  if (!isRecord(value) || value.formatVersion !== ADAPTER_SUPPORT_FORMAT)
    throw new AdapterSupportError(
      'UNKNOWN_MANIFEST',
      'O adapter-support.json não é de uma versão conhecida; nenhum motor foi liberado.',
    )
  if (!exactKeys(value, ['formatVersion', 'engines']) || !isRecord(value.engines))
    throw new AdapterSupportError('INVALID_MANIFEST', 'O adapter-support.json tem outro formato.')
  for (const [engineId, targets] of Object.entries(value.engines)) {
    if (!isRecord(targets) || !exactKeys(targets, ['browser']) || !isRecord(targets.browser))
      throw new AdapterSupportError('INVALID_MANIFEST', `Alvos inválidos para ${engineId}.`)
    for (const [mode, entry] of Object.entries(targets.browser)) {
      if (
        !(ADAPTER_SUPPORT_MODES as readonly string[]).includes(mode) ||
        !isRecord(entry) ||
        !exactKeys(entry, ['evidence', 'artifacts']) ||
        typeof entry.evidence !== 'string' ||
        !SHA256.test(entry.evidence) ||
        !isRecord(entry.artifacts) ||
        !Object.values(entry.artifacts).every(
          (hash) => typeof hash === 'string' && SHA256.test(hash),
        )
      )
        throw new AdapterSupportError(
          'INVALID_MANIFEST',
          `Entrada inválida para ${engineId} no modo ${mode}.`,
        )
    }
  }
  return value as unknown as AdapterSupport
}

/** O manifesto do repositório, ou `null` quando ele não se reconhece (falha fechada). */
function committedSupport(): AdapterSupport | null {
  try {
    return readAdapterSupport(committed)
  } catch {
    return null
  }
}
const COMMITTED = committedSupport()

/** Os modos homologados de um motor num alvo. Sem manifesto reconhecido, nenhum. */
export function homologatedModes(
  engineId: string,
  support: AdapterSupport | null = COMMITTED,
): MultiplayerMode[] {
  const entries = support?.engines[engineId as EngineId]?.browser
  return ADAPTER_SUPPORT_MODES.filter((mode) => entries?.[mode] !== undefined)
}

/** O motor só entra no catálogo com os três modos homologados (o gate final da MP-33). */
export function isEngineHomologated(
  engineId: string,
  support: AdapterSupport | null = COMMITTED,
): boolean {
  return homologatedModes(engineId, support).length === ADAPTER_SUPPORT_MODES.length
}
