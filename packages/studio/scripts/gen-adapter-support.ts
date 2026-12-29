/**
 * `gen:adapter-support` (MP-33): roda o harness comum com o adaptador OFICIAL de cada um dos dez
 * motores nos três modos (alvo `browser`) e grava `src/official-extensions/multiplayer/
 * adapter-support.json` com o resumo de cada evidência aprovada. Uma combinação reprovada para o
 * gerador (código 1) e nada é gravado. `--check` só compara com o arquivo do repositório.
 *
 *   STUDIO_MULTIPLAYER_PYTHON=<CPython 3.14.2> bun run --cwd packages/studio gen:adapter-support
 *
 * Os motores JavaScript rodam antes dos Python: o canvas de prova dos renderizadores Python troca
 * o `getContext` da janela do happy-dom até o fim.
 */
import { readFile } from 'node:fs/promises'
import { type EngineId, MULTIPLAYER_ENGINE_LANGUAGES } from '@sistemazero/core/multiplayer'
import { type AdapterEvidence, MODES, verifyAdapter } from '../tests/multiplayer/adapter-harness'
import {
  ADAPTER_SUPPORT_PATH,
  adapterSupportManifest,
  formatAdapterSupport,
  writeAdapterSupport,
} from '../tests/multiplayer/adapterSupportManifest'
import { restorePythonCanvas } from '../tests/multiplayer/pythonHarness'

const engines = (Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as EngineId[]).sort(
  (a, b) =>
    Number(MULTIPLAYER_ENGINE_LANGUAGES[a] === 'python') -
    Number(MULTIPLAYER_ENGINE_LANGUAGES[b] === 'python'),
)

const check = process.argv.includes('--check')
const evidences: AdapterEvidence[] = []
let failed = false
try {
  for (const engine of engines)
    for (const mode of MODES) {
      const started = Date.now()
      const evidence = await verifyAdapter(engine, mode, 'browser')
      console.error(
        `${engine} ${mode}: ${evidence.passed ? 'aprovado' : 'REPROVADO'} ` +
          `(${evidence.checks.length} checagens, ${((Date.now() - started) / 1000).toFixed(1)} s)`,
      )
      for (const item of evidence.checks.filter((entry) => !entry.passed))
        console.error(`  ${item.scenario}/${item.name}: ${item.detail}`)
      if (!evidence.passed) failed = true
      evidences.push(evidence)
    }
} finally {
  restorePythonCanvas()
}
if (failed) {
  console.error('Há combinação reprovada: o adapter-support.json não foi gravado.')
  process.exit(1)
}
const manifest = adapterSupportManifest(evidences)
if (check) {
  const committed = await readFile(ADAPTER_SUPPORT_PATH, 'utf8')
  // O conteúdo, não a formatação (o Biome do repositório formata o JSON).
  if (JSON.stringify(JSON.parse(committed)) !== JSON.stringify(manifest)) {
    console.error('O adapter-support.json não corresponde ao harness. Rode gen:adapter-support.')
    process.stdout.write(formatAdapterSupport(manifest))
    process.exit(1)
  }
  console.error('adapter-support.json confere.')
} else {
  await writeAdapterSupport(ADAPTER_SUPPORT_PATH, manifest)
  console.error(`Gravado ${ADAPTER_SUPPORT_PATH}.`)
}
process.exit(0)
