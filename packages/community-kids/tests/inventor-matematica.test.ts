import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { ActivityCataloguePage, ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import cases from '../src/components/kids/construtor/matematica/inventor.json'
import {
  answerState,
  constructorLevel,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/tentativas'

const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/inventor/matematica-olimpica/bibliotecas',
)
const read = (path: string) => readFile(resolve(docs, path), 'utf8')
test('as 163 atividades do Inventor Básico abrem o mapa somente com o catálogo completo', async () => {
  const receipt = JSON.parse(await read('cadastro-staging.json')).libraries.find(
    (l: { slug: string }) => l.slug === 'matematica-inventor-basico',
  )
  const titles = new Map(cases.map((c) => [c.id, c.atividade]))
  const items = receipt.items.map(({ activityId }: { activityId: string }) => ({
    activityId,
    title: titles.get(activityId),
  })) as ActivityCataloguePage['items']
  expect(constructorLevel(items)).toBe('inventor')
  expect(titles.size).toBe(163)
  expect(new Set(titles.values()).size).toBe(163)
  expect(possibleConstructorLibrary(items.slice(0, 20))).toBe(true)
  expect(isConstructorLibrary(items.slice(0, 20))).toBe(false)
  expect(isConstructorLibrary([...items].reverse())).toBe(true)
  expect(isConstructorLibrary([...items.slice(1), items[1]!])).toBe(false)
})
test('25 jogos do Inventor Básico cobrem as 205 etapas publicadas e preservam o contrato nativo', async () => {
  const map = JSON.parse(await read('mapa-basico.json'))
  const receipt = JSON.parse(await read('cadastro-staging.json')).libraries.find(
    (l: { slug: string }) => l.slug === map.biblioteca,
  )
  const ids = new Map<string, string>(
    receipt.items.map((x: { key: string; activityId: string }) => [x.key, x.activityId]),
  )
  const links = new Map<number, { chave: string; etapa: number; transferencia: boolean }>()
  expect(map.jogos.length).toBe(25)
  for (const game of map.jogos) {
    expect(game.rodadas.length).toBe(3)
    for (const round of game.rodadas) {
      expect(round.length).toBeGreaterThan(0)
      for (const link of round) {
        expect(links.has(link.caso)).toBe(false)
        links.set(link.caso, link)
      }
    }
  }
  let n = 0
  for (let part = 1; part <= 5; part++) {
    const lib = parseActivityManifestJson(
      await read('importacao/matematica-inventor-basico-0' + part + '.json'),
    )
    if (lib.kind !== 'library') throw Error()
    expect(lib.contentVersion).toBe(2)
    for (const item of lib.activities) {
      const draft = materializeActivityManifestContent(item.content, () => crypto.randomUUID())
      expect(diagnoseActivityDraft(draft, { curriculumFramework: null }).issues).toEqual([])
      const variant = item.content.variants[0]!
      for (const [j, step] of variant.steps.entries()) {
        if (step.workspace.kind !== 'interactive') throw Error()
        const interaction = step.workspace.interaction

        const targets = [...links].filter(
          ([, link]) => link.chave === item.key && link.etapa === j + 1,
        )
        expect(targets.length).toBe(interaction.kind === 'lab' ? 2 : 1)
        for (const [index, link] of targets) {
          n++
          expect(cases[index]).toEqual({
            id: ids.get(item.key)!,
            atividade: item.content.title,
            etapa: j,
            tipo: interaction.kind,
            transferencia: link.transferencia,
          })
          const view = {
            activityTitle: item.content.title,
            content: variant,
          } as unknown as ActivityPlayerView
          if (interaction.kind === 'pieces') {
            const state = answerState(
              view,
              {
                id: index,
                answer: '',
                helped: false,
                pieces: [[0, 1, 3, 4, 7], [2, 6, 8, 9, 10, 11], [5]],
              },
              cases,
            )
            expect(evaluateActivityInteraction(interaction, state).result).toBe('passed')
            expect(() =>
              answerState(view, { id: index, answer: '', helped: false, pieces: [] }, cases),
            ).toThrow()
          }
          if (interaction.kind === 'lab') {
            const labState = (link.transferencia ? interaction.config.transfer : interaction.config)
              .initialState
            const state = answerState(
              view,
              { id: index, answer: '2', helped: false, pieces: [], labState },
              cases,
            )
            if (state.kind !== 'lab') throw Error()
            expect(state.toolState).toEqual(interaction.config.initialState)
            expect(state.transferState).toEqual(interaction.config.transfer.initialState)
            expect(state.transferAnswer).toBe(link.transferencia ? '2' : '')
            expect(state.answer).toBe(link.transferencia ? '' : '2')
          }
        }
      }
    }
  }
  expect(n).toBe(205)
  expect(links.size).toBe(cases.length)
  expect(cases.filter((c) => c.transferencia)).toHaveLength(14)
})
