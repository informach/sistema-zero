/**
 * Geração e conferência do `adapter-support.json` (MP-33), a partir das evidências do harness.
 *
 * Cada combinação homologada guarda o SHA-256 da evidência canônica: o motor, o modo, o alvo, cada
 * checagem com o seu resultado, os hashes de estado de cada cenário e os hashes dos artefatos. Mudou
 * o kernel, o runtime do motor, o adaptador, a ponte, as regras ou o resultado de um cenário, muda o
 * resumo: o arquivo precisa ser gerado de novo. Só evidência aprovada entra; uma reprovada não gera
 * entrada (e o gerador para).
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  ADAPTER_SUPPORT_FORMAT,
  type AdapterSupport,
  type AdapterSupportEntry,
  AdapterSupportError,
  readAdapterSupport,
} from '../../src/official-extensions/multiplayer/adapterSupport'
import type { AdapterEvidence } from './harness-core'

export const ADAPTER_SUPPORT_PATH = resolve(
  import.meta.dir,
  '../../src/official-extensions/multiplayer/adapter-support.json',
)

/** JSON com as chaves em ordem: o mesmo resumo em qualquer sistema. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`)
      .join(',')}}`
  return JSON.stringify(value)
}

/** A entrada de uma evidência aprovada. */
export function adapterSupportEntry(evidence: AdapterEvidence): AdapterSupportEntry {
  if (!evidence.passed || evidence.adapter !== 'official' || evidence.target !== 'browser')
    throw new Error(
      `Só evidência aprovada do adaptador oficial no navegador entra no adapter-support.json ` +
        `(${evidence.engineId}/${evidence.mode}/${evidence.target}: ${evidence.adapter}, ` +
        `aprovada=${evidence.passed}).`,
    )
  const summary = {
    engineId: evidence.engineId,
    mode: evidence.mode,
    target: evidence.target,
    checks: evidence.checks.map(({ name, scenario, passed }) => ({ name, scenario, passed })),
    stateHashes: evidence.stateHashes,
    artifactHashes: evidence.artifactHashes,
  }
  return {
    evidence: createHash('sha256').update(canonical(summary)).digest('hex'),
    artifacts: Object.fromEntries(
      Object.entries(evidence.artifactHashes).sort(([a], [b]) => a.localeCompare(b)),
    ),
  }
}

/** O manifesto inteiro, com os motores e os modos em ordem estável. */
export function adapterSupportManifest(evidences: readonly AdapterEvidence[]): AdapterSupport {
  const engines: Record<string, { browser: Record<string, AdapterSupportEntry> }> = {}
  for (const evidence of [...evidences].sort(
    (a, b) => a.engineId.localeCompare(b.engineId) || a.mode.localeCompare(b.mode),
  )) {
    engines[evidence.engineId] ??= { browser: {} }
    const engine = engines[evidence.engineId]!
    engine.browser[evidence.mode] = adapterSupportEntry(evidence)
  }
  return readAdapterSupport({ formatVersion: ADAPTER_SUPPORT_FORMAT, engines })
}

export const formatAdapterSupport = (support: AdapterSupport) =>
  `${JSON.stringify(support, null, 2)}\n`

/**
 * Grava o manifesto. Um arquivo que já existe e não se reconhece (outra versão) não é sobrescrito:
 * o gerador para e o arquivo fica como está.
 */
export async function writeAdapterSupport(path: string, support: AdapterSupport) {
  let existing: string | null = null
  try {
    existing = await readFile(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  if (existing !== null) {
    try {
      readAdapterSupport(JSON.parse(existing))
    } catch (error) {
      if (error instanceof AdapterSupportError && error.code === 'UNKNOWN_MANIFEST')
        throw new AdapterSupportError(
          'UNKNOWN_MANIFEST',
          `${path} é de outra versão do manifesto: o gerador não o sobrescreve.`,
        )
      if (!(error instanceof SyntaxError) && !(error instanceof AdapterSupportError)) throw error
    }
  }
  await writeFile(path, formatAdapterSupport(support))
}
