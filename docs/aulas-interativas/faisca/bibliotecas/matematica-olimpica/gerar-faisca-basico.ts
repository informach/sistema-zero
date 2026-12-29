/**
 * Gera `importacao/matematica-faisca-basico-02.json` a partir do catálogo dos jogos da Faísca
 * (`packages/core/src/activity-games/catalog.ts`). `--check` só confere se o arquivo está em dia.
 * Rodar da raiz: `bun docs/aulas-interativas/faisca/bibliotecas/matematica-olimpica/gerar-faisca-basico.ts`.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { FAISCA_BASICO_ACTIVITIES } from '../../../../../packages/core/src/activity-games/catalog'
import { createFaiscaBasicoManifest } from '../../../../../packages/core/src/activity-games/manifests'

const check = process.argv.includes('--check')
const target = fileURLToPath(
  new URL('importacao/matematica-faisca-basico-02.json', import.meta.url),
)
const biome = fileURLToPath(
  new URL('../../../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
)
const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', target], {
  stdin: new TextEncoder().encode(`${JSON.stringify(createFaiscaBasicoManifest(), null, 2)}\n`),
  stdout: 'pipe',
  stderr: 'pipe',
})
if (formatted.exitCode !== 0)
  throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
const text = new TextDecoder().decode(formatted.stdout)
/** Falas fixas do Zappy para gravar: pergunta, dica e comemoração de cada rodada. */
const voices = `${FAISCA_BASICO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.flatMap((round) => [
    `[warm, playful voice] ${round.prompt}`,
    ...round.hints.map((hint) => `[gentle, encouraging voice] ${hint}`),
    `[cheerful, celebrating voice] ${round.solution.explanation}`,
  ]),
).join('\n\n')}\n`
const voicesTarget = fileURLToPath(
  new URL('../../matematica-olimpica/vozes/jogos-faisca-basico.elevenlabs.txt', import.meta.url),
)
if (check) {
  if ((await readFile(target, 'utf8').catch(() => null)) !== text)
    throw new Error('Manifesto desatualizado. Rode o gerador da biblioteca Faísca básico.')
  if ((await readFile(voicesTarget, 'utf8').catch(() => null)) !== voices)
    throw new Error('Lista de falas desatualizada. Rode o gerador da biblioteca Faísca básico.')
  console.log('O manifesto 02 e as falas correspondem ao catálogo dos jogos.')
} else {
  await writeFile(target, text)
  await writeFile(voicesTarget, voices)
  console.log('Gerados o manifesto 02 (13 jogos, 39 rodadas) e a lista de falas do Zappy.')
}
