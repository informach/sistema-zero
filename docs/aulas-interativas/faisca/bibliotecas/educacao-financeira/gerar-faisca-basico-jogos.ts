/**
 * Gera `importacao/educacao-financeira-faisca-basico-jogos-03.biblioteca.json` a partir do catálogo dos
 * jogos de dinheiro da Faísca (`packages/core/src/activity-games/catalog-financas.ts`) e a lista das
 * falas fixas do Zappy. `--check` só confere se os arquivos estão em dia.
 * Rodar da raiz: `bun docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/gerar-faisca-basico-jogos.ts`.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '../../../../../packages/core/src/activity-games/catalog-financas'
import { createFaiscaFinancasBasicoManifest } from '../../../../../packages/core/src/activity-games/manifests-financas'

const check = process.argv.includes('--check')
const target = fileURLToPath(
  new URL('importacao/educacao-financeira-faisca-basico-jogos-03.biblioteca.json', import.meta.url),
)
const biome = fileURLToPath(
  new URL('../../../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
)
const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', target], {
  stdin: new TextEncoder().encode(
    `${JSON.stringify(createFaiscaFinancasBasicoManifest(), null, 2)}\n`,
  ),
  stdout: 'pipe',
  stderr: 'pipe',
})
if (formatted.exitCode !== 0)
  throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
const text = new TextDecoder().decode(formatted.stdout)
/** Falas fixas do Zappy para gravar: pergunta, dica e comemoração de cada rodada. */
const voices = `${FAISCA_FINANCAS_BASICO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.flatMap((round) => [
    `[warm, playful voice] ${round.prompt}`,
    ...round.hints.map((hint) => `[gentle, encouraging voice] ${hint}`),
    `[cheerful, celebrating voice] ${round.solution.explanation}`,
  ]),
).join('\n\n')}\n`
const voicesTarget = fileURLToPath(
  new URL('../../educacao-financeira/vozes/jogos-faisca-basico.elevenlabs.txt', import.meta.url),
)
if (check) {
  if ((await readFile(target, 'utf8').catch(() => null)) !== text)
    throw new Error('Manifesto desatualizado. Rode o gerador dos jogos de Educação financeira.')
  if ((await readFile(voicesTarget, 'utf8').catch(() => null)) !== voices)
    throw new Error(
      'Lista de falas desatualizada. Rode o gerador dos jogos de Educação financeira.',
    )
  console.log('O manifesto 03 e as falas correspondem ao catálogo dos jogos de dinheiro.')
} else {
  await writeFile(target, text)
  await writeFile(voicesTarget, voices)
  console.log('Gerados o manifesto 03 (9 jogos, 27 rodadas) e a lista de falas do Zappy.')
}
