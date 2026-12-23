/**
 * Gera `importacao/matematica-explorador-avancado-03.json` (versão 2: os 18 jogos) a partir do
 * catálogo dos jogos do Explorador Avançado
 * (`packages/core/src/activity-games/catalog-explorador-avancado.ts`, que junta os cinco
 * acampamentos), a lista de falas do Zappy (com os cartões do porquê) e as identidades da
 * biblioteca em `composicao.json`. `--check` só confere se os três estão em dia.
 * Rodar da raiz: `bun docs/aulas-interativas/explorador/bibliotecas/matematica-olimpica/gerar-explorador-avancado.ts`.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { faiscaCardReading } from '../../../../../packages/core/src/activity-games/card-speech'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from '../../../../../packages/core/src/activity-games/catalog-explorador-avancado'
import { EXPLORADOR_AVANCADO_STOPS } from '../../../../../packages/core/src/activity-games/explorador-avancado'
import {
  createExploradorAvancadoManifest,
  EXPLORADOR_AVANCADO_CONTENT_VERSION,
  EXPLORADOR_AVANCADO_LIBRARY_KEY,
} from '../../../../../packages/core/src/activity-games/manifests'

const check = process.argv.includes('--check')
const FILE = `${EXPLORADOR_AVANCADO_LIBRARY_KEY}-03.json`
const target = fileURLToPath(new URL(`importacao/${FILE}`, import.meta.url))
const biome = fileURLToPath(
  new URL('../../../../../node_modules/@biomejs/biome/bin/biome', import.meta.url),
)
function format(path: string, value: unknown) {
  const formatted = Bun.spawnSync([process.execPath, biome, 'format', '--stdin-file-path', path], {
    stdin: new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (formatted.exitCode !== 0)
    throw new Error(`Não foi possível formatar: ${new TextDecoder().decode(formatted.stderr)}`)
  return new TextDecoder().decode(formatted.stdout)
}

const manifest = createExploradorAvancadoManifest()
if (manifest.kind !== 'library') throw new Error('Esperava uma biblioteca.')
const text = format(target, manifest)

type Porque = Readonly<{ pergunta: string; itens: readonly string[] }>
type PorqueSolucao = Readonly<{ falas: readonly string[] }>
const porqueDe = (value: object): Porque | undefined =>
  'porque' in value ? (value.porque as Porque | undefined) : undefined
const falasDoPorque = (value: object): PorqueSolucao | undefined =>
  'porque' in value ? (value.porque as PorqueSolucao | undefined) : undefined

/**
 * Falas fixas do Zappy para gravar, no formato do Básico e do Intermediário: a fala da rodada, a
 * dica e a comemoração; no cartão de desafio (rodada 3), também a leitura das cinco alternativas, a
 * fala do brinquedo e o porquê de cada alternativa errada. Nas rodadas com o porquê, a pergunta, os
 * três cartões e a fala de cada um.
 */
const voices = `${EXPLORADOR_AVANCADO_ACTIVITIES.flatMap((activity) =>
  activity.rounds.flatMap((round) => [
    `[warm, playful voice] ${round.prompt}`,
    ...(round.config.card
      ? [
          `[warm, clear voice, reading options slowly] ${faiscaCardReading(round.config.card)}`,
          `[warm, playful voice] ${round.config.card.toyPrompt}`,
        ]
      : []),
    ...round.hints.map((hint) => `[gentle, encouraging voice] ${hint}`),
    ...(round.solution.card?.reasons
      .filter(Boolean)
      .map((reason) => `[gentle, encouraging voice] ${reason}`) ?? []),
    ...(porqueDe(round.config)
      ? [
          `[warm, curious voice] ${porqueDe(round.config)?.pergunta}`,
          ...(porqueDe(round.config)?.itens ?? []).map(
            (item, index) => `[warm, clear voice] ${index + 1}. ${item}.`,
          ),
          ...(falasDoPorque(round.solution)?.falas ?? []).map(
            (fala) => `[gentle, encouraging voice] ${fala}`,
          ),
        ]
      : []),
    `[cheerful, celebrating voice] ${round.solution.explanation}`,
  ]),
).join('\n\n')}\n`
const voicesTarget = fileURLToPath(
  new URL(
    '../../matematica-olimpica/vozes/jogos-explorador-avancado.elevenlabs.txt',
    import.meta.url,
  ),
)

/**
 * A composição da biblioteca: as identidades vêm do manifesto (a versão 2 troca as 49 atividades
 * dos arquivos 01 e 02, que ficam no repositório como histórico, sem ser apagadas).
 */
type Entrada = Record<string, unknown> & { id: string }
const compositionTarget = fileURLToPath(new URL('composicao.json', import.meta.url))
const composition = JSON.parse(await readFile(compositionTarget, 'utf8')) as Entrada[]
const at = composition.findIndex((entry) => entry.id === EXPLORADOR_AVANCADO_LIBRARY_KEY)
const before = composition[at]
if (!before) throw new Error(`A composição não tem ${EXPLORADOR_AVANCADO_LIBRARY_KEY}.`)
const replaced = ['01', '02'].map((part) => `${EXPLORADOR_AVANCADO_LIBRARY_KEY}-${part}.json`)
const history = await Promise.all(
  replaced.map(
    async (name) =>
      (
        JSON.parse(
          await readFile(fileURLToPath(new URL(`importacao/${name}`, import.meta.url)), 'utf8'),
        ) as { activities: unknown[] }
      ).activities.length,
  ),
)
const oldCount = history.reduce((sum, count) => sum + count, 0)
const entry: Entrada = {
  id: EXPLORADOR_AVANCADO_LIBRARY_KEY,
  faixa: 'explorador',
  dificuldade: 'advanced',
  existentes: 0,
  novas: manifest.activities.length,
  atividades: manifest.activities.map((activity) => ({
    namespace: activity.sourceNamespace,
    key: activity.key,
  })),
  arquivos: [FILE],
  experienciasNovas: 0,
  versaoDoConteudo: EXPLORADOR_AVANCADO_CONTENT_VERSION,
  substitui: {
    arquivos: replaced,
    atividades: oldCount,
    observacao: `As ${oldCount} atividades da versão 1 saem da composição, mas não são apagadas: tentativas e direitos continuam.`,
  },
}
// No formato do Biome, como a composição da Faísca (o CI confere a formatação).
const compositionText = format(
  compositionTarget,
  composition.map((each, index) => (index === at ? entry : each)),
)

const games = manifest.activities.length
const missing = EXPLORADOR_AVANCADO_STOPS.filter(
  (stop) => !EXPLORADOR_AVANCADO_ACTIVITIES.some((activity) => activity.number === stop.number),
).map((stop) => stop.number)
if (check) {
  if ((await readFile(target, 'utf8').catch(() => null)) !== text)
    throw new Error('Manifesto desatualizado. Rode o gerador da biblioteca Explorador avançado.')
  if ((await readFile(voicesTarget, 'utf8').catch(() => null)) !== voices)
    throw new Error(
      'Lista de falas desatualizada. Rode o gerador da biblioteca Explorador avançado.',
    )
  if ((await readFile(compositionTarget, 'utf8')) !== compositionText)
    throw new Error('Composição desatualizada. Rode o gerador da biblioteca Explorador avançado.')
  console.log('O manifesto 03, as falas e a composição correspondem ao catálogo dos jogos.')
} else {
  await writeFile(target, text)
  await writeFile(voicesTarget, voices)
  await writeFile(compositionTarget, compositionText)
  console.log(
    `Gerados o manifesto 03 (${games} jogos, ${games * 3} rodadas), a lista de falas do Zappy e a composição (substitui ${oldCount} atividades da versão 1).`,
  )
}
if (missing.length) console.warn(`Ainda sem jogo no catálogo: paradas ${missing.join(', ')}.`)
