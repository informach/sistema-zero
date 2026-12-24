/**
 * MP-51: gera `src/examples/__gen_multiplayerReferenceIndex.ts`, o índice LEVE dos projetos de
 * referência do Multiplayer para o servidor (`@sistemazero/studio/server-examples`): o que cada
 * exemplo ensina, os passos, os blocos e as conferências, SEM o código do projeto.
 * `bun run gen:multiplayer-examples` escreve; `--check` só confere (CI).
 */
import { join } from 'node:path'
import { multiplayerExamples } from '../src/examples/multiplayer/catalog'
import type { MultiplayerReferenceIndexEntry } from '../src/examples/serverExamples'
import { writeGeneratedSource } from './writeGeneratedSource'

export function buildMultiplayerReferenceIndex(): MultiplayerReferenceIndexEntry[] {
  return multiplayerExamples.map((example) => ({
    id: example.id,
    engineId: example.engineId,
    language: example.project.programmingLanguage,
    mode: example.mode,
    enabledModes: [...example.enabledModes],
    hybrid: example.hybrid,
    order: example.order,
    name: example.name,
    summary: example.summary,
    steps: [...example.steps],
    learningGoals: [...example.learningGoals],
    sharedState: [...example.sharedState],
    localState: [...example.localState],
    players: { ...example.players },
    requiredBlocks: [...example.requiredBlocks],
    expectedChecks: example.expectedChecks.map((check) => check.id),
  }))
}

if (import.meta.main) {
  const entries = buildMultiplayerReferenceIndex()
  const target = join(
    import.meta.dir,
    '..',
    'src',
    'examples',
    '__gen_multiplayerReferenceIndex.ts',
  )
  if (process.argv.includes('--check')) {
    const current = (await import(target)).MULTIPLAYER_REFERENCE_INDEX
    if (JSON.stringify(current) !== JSON.stringify(entries))
      throw new Error(
        'O índice dos exemplos do Multiplayer mudou; rode bun run gen:multiplayer-examples',
      )
    console.log(`índice do Multiplayer conferido: ${entries.length} exemplos`)
  } else {
    writeGeneratedSource(
      target,
      [
        '// GERADO por scripts/gen-multiplayer-examples.ts. NÃO EDITE À MÃO.',
        '// Mudou um exemplo do Multiplayer? Rode `bun run gen:multiplayer-examples`.',
        "import type { MultiplayerReferenceIndexEntry } from './serverExamples'",
        '',
        `export const MULTIPLAYER_REFERENCE_INDEX: readonly MultiplayerReferenceIndexEntry[] = ${JSON.stringify(entries, null, 2)}`,
        '',
      ].join('\n'),
    )
    const formatted = Bun.spawnSync({
      cmd: [process.execPath, 'x', 'biome', 'format', '--write', target],
      cwd: join(import.meta.dir, '..'),
      stdout: 'inherit',
      stderr: 'inherit',
    })
    if (formatted.exitCode !== 0) throw new Error(`Biome não formatou ${target}`)
    console.log(`gerado: ${entries.length} exemplos do Multiplayer`)
  }
}
