/**
 * Gera `importacao/matematica-faisca-avancado-02.json` a partir do catálogo dos jogos do
 * Avançado (`packages/core/src/activity-games/catalog-avancado.ts`). `--check` só confere
 * se o arquivo está em dia.
 * Rodar da raiz: `bun docs/aulas-interativas/faisca/bibliotecas/matematica-olimpica/gerar-faisca-avancado.ts`.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { faiscaCardReading } from '../../../../../packages/core/src/activity-games/card-speech'
import { FAISCA_AVANCADO_ACTIVITIES } from '../../../../../packages/core/src/activity-games/catalog-avancado'
import { createFaiscaAvancadoManifest } from '../../../../../packages/core/src/activity-games/manifests'

const check = process.argv.includes('--check')
const target = fileURLToPath(
  new URL('importacao/matematica-faisca-avancado-02.json', import.meta.url),
)
const biome = fileURLToPath(
  new URL('../../../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
)
const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', target], {
  stdin: new TextEncoder().encode(`${JSON.stringify(createFaiscaAvancadoManifest(), null, 2)}\n`),
  stdout: 'pipe',
  stderr: 'pipe',
})
if (formatted.exitCode !== 0)
  throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
const text = new TextDecoder().decode(formatted.stdout)
/**
 * Falas fixas do Zappy para gravar: pergunta, dica e comemoração de cada rodada. No cartão de
 * desafio (nas cadeiras, duas pessoas se leem “Téo ou Bia”) entram também a leitura das cinco alternativas, a fala do brinquedo e o porquê de cada
 * alternativa errada.
 */
const voices = `${FAISCA_AVANCADO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.flatMap((round) => [
    `[warm, playful voice] ${round.prompt}`,
    ...(round.config.card
      ? [
          `[warm, clear voice, reading options slowly] ${faiscaCardReading(
            round.config.card,
            round.config.mechanic === 'casas' && round.config.mode === 'cadeiras',
          )}`,
          `[warm, playful voice] ${round.config.card.toyPrompt}`,
        ]
      : []),
    ...round.hints.map((hint) => `[gentle, encouraging voice] ${hint}`),
    ...(round.solution.card?.reasons
      .filter(Boolean)
      .map((reason) => `[gentle, encouraging voice] ${reason}`) ?? []),
    `[cheerful, celebrating voice] ${round.solution.explanation}`,
  ]),
).join('\n\n')}\n`
const voicesTarget = fileURLToPath(
  new URL('../../matematica-olimpica/vozes/jogos-faisca-avancado.elevenlabs.txt', import.meta.url),
)
if (check) {
  if ((await readFile(target, 'utf8').catch(() => null)) !== text)
    throw new Error('Manifesto desatualizado. Rode o gerador da biblioteca Faísca avançado.')
  if ((await readFile(voicesTarget, 'utf8').catch(() => null)) !== voices)
    throw new Error('Lista de falas desatualizada. Rode o gerador da biblioteca Faísca avançado.')
  console.log('O manifesto 02 e as falas correspondem ao catálogo dos jogos.')
} else {
  await writeFile(target, text)
  await writeFile(voicesTarget, voices)
  console.log('Gerados o manifesto 02 (13 jogos, 39 rodadas) e a lista de falas do Zappy.')
}
