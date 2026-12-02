/**
 * CLI Bun: imprime as regras do projeto Jogo 2D da família, compiladas pelo compilador real da
 * MP-08, para o e2e (o compilador usa `node:crypto` e não roda no navegador).
 *
 *   bun --no-env-file packages/studio/tests/multiplayer/compile-fixtures.ts <kernelHash>
 */
import { compileFamilyRules } from './fixtures'
import type { RulesVariant } from './harness-core'

const VARIANTS: readonly RulesVariant[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
  'hybrid',
]

export async function compiledFamilyRules(kernelHash: string) {
  const rules: Record<string, unknown> = {}
  const hashes: Record<string, string> = {}
  for (const variant of VARIANTS) {
    const compiled = await compileFamilyRules(variant, kernelHash)
    rules[variant] = compiled.rules
    hashes[`rules:${variant}`] = compiled.manifest.rulesHash
  }
  return { rules, hashes }
}

if (import.meta.main) {
  const kernelHash = process.argv[2]
  if (!kernelHash || !/^[0-9a-f]{64}$/.test(kernelHash)) {
    console.error('Informe o hash do kernel qualificado.')
    process.exit(2)
  }
  process.stdout.write(JSON.stringify(await compiledFamilyRules(kernelHash)))
}
