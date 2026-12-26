import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  cenaDecisao,
  createFaiscaGameState,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
  faiscaPagina,
  faltaNaDecisao,
  isFaiscaGameAnswered,
  mesaDecisao,
  parseFaiscaGameState,
} from '../src/activity-games'
import {
  createFaiscaFinancasAvancadoManifest,
  DECISOES_FINANCEIRAS,
} from '../src/activity-games/catalog-decisoes'
import { enganoDaDecisao } from '../src/activity-games/decisoes-enganos'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const folder = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/importacao',
)
const read = async (name: string) =>
  parseActivityManifestJson(
    await Bun.file(
      resolve(folder, `educacao-financeira-faisca-avancado-${name}.biblioteca.json`),
    ).text(),
  )

test('mesma biblioteca, mesmas 16 origens, só o baú é novo e os 17 jogos são publicáveis', async () => {
  const old = await read('parte-01')
  const lib = await read('jogos-03')
  expect(lib).toEqual(createFaiscaFinancasAvancadoManifest())
  if (old.kind !== 'library' || lib.kind !== 'library') throw Error('Esperava bibliotecas')
  expect(lib.key).toBe(old.key)
  expect(lib.sourceNamespace).toBe(old.sourceNamespace)
  expect(lib.contentVersion).toBeGreaterThan(old.contentVersion)
  expect(lib.activities).toHaveLength(17)
  const index = JSON.parse(
    await Bun.file(
      resolve(
        folder,
        '../../../../../aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json',
      ),
    ).text(),
  )
  const selected = index.libraries.filter((entry: { slug: string }) => entry.slug === lib.key)
  expect(selected).toHaveLength(1)
  expect(selected[0].activities).toBe(lib.activities.length)
  expect(selected[0].files).toEqual([
    'docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-avancado-jogos-03.biblioteca.json',
  ])
  for (const prior of old.activities) {
    const current = lib.activities.find(
      (x) => x.key === prior.key && x.sourceNamespace === prior.sourceNamespace,
    )
    expect(current?.content.learning?.skillKeys).toEqual(prior.content.learning?.skillKeys)
    expect(current?.content.learning?.prerequisiteKeys).toEqual(
      prior.content.learning?.prerequisiteKeys,
    )
    expect(current?.content.learning?.sourceKind).toBe(prior.content.learning?.sourceKind)
    expect(current?.contentVersion).toBeGreaterThan(prior.contentVersion)
  }
  let seq = 0
  for (const item of lib.activities) {
    const draft = materializeActivityManifestContent(
      item.content,
      () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
    )
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.issues).toEqual([])
    expect(diagnosis.content?.variants[0]?.steps).toHaveLength(3)
  }
})

test('as 51 rodadas validam no servidor, sem gabarito no conteúdo infantil', () => {
  for (const activity of DECISOES_FINANCEIRAS) {
    const page = faiscaPagina('financas-avancado', activity.number)
    expect(page?.fala).toBeTruthy()
    expect(page?.fala).not.toBe(activity.rounds[0].prompt)
    for (const round of activity.rounds) {
      const { config, solution } = round
      if (config.mechanic !== 'decisoes' || solution.mechanic !== 'decisoes')
        throw Error('Mecânica incorreta')
      const start = createFaiscaGameState(config)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: 1,
        kind: 'faisca_game',
        ...round,
      })
      const publicView = toLearnerActivityInteraction(definition)
      expect(JSON.stringify(publicView)).not.toMatch(/"(solution|rules|accepted|answer|reasons)":/)
      expect(faiscaGameHasCheckButton(config)).toBe(true)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')

      const scene = cenaDecisao(config)
      const moves = trials[activity.number - 1]?.[config.round - 1]?.split('').map(Number)
      if (!moves || start.play.mechanic !== 'decisoes') throw Error('Faltou o roteiro.')
      const play = { ...start.play, moves }
      const waiting = { ...start, play }
      expect(isFaiscaGameAnswered(config, waiting)).toBe(false)
      // O botão ligado diz o que falta na mesa, em cada passo, e cala quando ela está pronta.
      for (const [i] of moves.entries()) {
        const { counts } = mesaDecisao(scene, moves.slice(0, i))
        expect(faltaNaDecisao(scene, counts)).toMatch(
          /^(Falta|Tem|Passou|Não ficou|Sobrou)[^{}]+\.$/,
        )
      }
      expect(faltaNaDecisao(scene, mesaDecisao(scene, moves).counts)).toBeNull()
      expect(() =>
        parseFaiscaGameState(config, { ...start, play: { ...play, moves: [], answer: 0 } }),
      ).toThrow()
      expect(() =>
        parseFaiscaGameState(config, { ...start, play: { ...play, answer: scene.options.length } }),
      ).toThrow()
      if (config.round === 3) expect(scene.options).toHaveLength(5)
      for (const [answer] of scene.options.entries()) {
        const end = {
          ...start,
          play: { ...play, answer, prediction: config.round === 3 ? 1 : null },
        }
        expect(isFaiscaGameAnswered(config, end)).toBe(true)
        expect(faiscaGameDecides(config, start, end)).toBe(false)
        const res = evaluateFaiscaGame(config, solution, end)
        expect(res.result).toBe(solution.accepted.includes(answer) ? 'passed' : 'not_yet')
        // Certa: a conta. Errada: o engano daquela resposta, que não é a dica nem a explicação.
        const engano = enganoDaDecisao(config, answer)
        if (solution.accepted.includes(answer)) {
          expect(engano).toBeNull()
          expect(res.feedback).toBe(solution.explanation)
        } else {
          if (!engano) throw Error(`Faltou o engano: ${config.game}.${config.round} ${answer}`)
          expect(res.feedback).toBe(engano)
          expect([solution.hint, solution.explanation]).not.toContain(engano)
        }
      }
    }
  }
})
// Toques independentes do motor, em ordem de jogo e rodada.
const trials = [
  ['01', '0', '10'],
  ['00', '001', '00011'],
  ['0', '0', '01'],
  ['10', '01', '10'],
  ['01', '10', '01'],
  ['01', '00111', '001111'],
  ['0', '00', '000'],
  ['00', '01', '01'],
  ['000011', '000011', '00011'],
  ['01', '10', '01'],
  ['10', '01', '10'],
  ['10', '01', '10'],
  ['0', '1', '0'],
  ['10', '01', '10'],
  ['01', '01', '01'],
  ['01', '10', '10'],
  ['01', '000111', '1022'],
]
test('a mochila admite duas escolhas e o baú exige separar a volta depois de comparar', () => {
  const round = DECISOES_FINANCEIRAS[3]?.rounds[1]
  const config = DECISOES_FINANCEIRAS[16]?.rounds[2].config
  if (round?.solution.mechanic !== 'decisoes' || config?.mechanic !== 'decisoes')
    throw Error('Falta a rodada.')
  expect(round.solution.accepted).toEqual([0, 1])
  const start = createFaiscaGameState(config)
  for (const moves of [
    [2, 0, 1],
    [0, 1, 2, 2, 2],
    [0, 0, 1, 2, 2],
    [0, 1, 2],
  ]) {
    expect(() =>
      parseFaiscaGameState(config, { ...start, play: { ...start.play, moves, answer: 2 } }),
    ).toThrow()
  }
})
