/**
 * CLI Bun do e2e da MP-37: imprime as regras da arena 3D compiladas pelo compilador real (que usa
 * `node:crypto` e não roda no navegador).
 *
 *   bun --no-env-file <este arquivo> <kernelHash>
 */
import { compileGame3dAdvancedRules } from './rules'

if (import.meta.main) {
  const kernelHash = process.argv[2]
  if (!kernelHash || !/^[0-9a-f]{64}$/.test(kernelHash)) {
    console.error('Informe o hash do kernel qualificado.')
    process.exit(2)
  }
  const compiled = await compileGame3dAdvancedRules('competitive-action', kernelHash)
  process.stdout.write(
    JSON.stringify({ rules: compiled.rules, rulesHash: compiled.manifest.rulesHash }),
  )
}
