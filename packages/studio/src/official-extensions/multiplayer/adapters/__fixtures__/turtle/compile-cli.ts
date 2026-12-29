/**
 * Compila as regras do Turtle (MP-39) pelo compilador real (CPython 3.14.2) para a bancada do
 * navegador. Uso: bun compile-cli.ts <hash do kernel qualificado> → JSON { variante: regras }.
 */
import { compileTurtleRules, type TurtleRulesVariant } from './rules'

const kernelHash = process.argv[2]
if (!kernelHash || !/^[0-9a-f]{64}$/.test(kernelHash))
  throw new Error('Informe o hash do kernel qualificado.')
const variants: TurtleRulesVariant[] = ['cooperative', 'turn-based']
const out: Record<string, unknown> = {}
for (const variant of variants) out[variant] = (await compileTurtleRules(variant, kernelHash)).rules
process.stdout.write(JSON.stringify(out))
