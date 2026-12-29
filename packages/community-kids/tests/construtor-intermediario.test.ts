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
import cases from '../src/components/kids/construtor/matematica/intermediario.json'
import {
  answerState,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/tentativas'

const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica',
)
const read = (path: string) => readFile(resolve(docs, path), 'utf8')
test('as 162 atividades do Intermediário distinguem os quatro laboratórios homônimos', async () => {
  const receipt = JSON.parse(await read('cadastro-staging.json')).libraries.find(
    (l: { slug: string }) => l.slug === 'matematica-construtor-intermediario',
  )
  const titles = new Map(cases.map((c) => [c.id, c.atividade]))
  const items = receipt.items.map(({ activityId }: { activityId: string }) => ({
    activityId,
    title: titles.get(activityId),
  })) as ActivityCataloguePage['items']
  expect(titles.size).toBe(162)
  expect(new Set(titles.values()).size).toBe(159)
  expect(possibleConstructorLibrary(items.slice(0, 20))).toBe(true)
  expect(isConstructorLibrary(items.slice(0, 20))).toBe(false)
  expect(isConstructorLibrary([...items].reverse())).toBe(true)
  expect(isConstructorLibrary([...items.slice(1), items[1]!])).toBe(false)
})
test('25 jogos do Intermediário cobrem as 397 etapas publicadas e preservam o contrato nativo', async () => {
  const map = JSON.parse(await read('mapa-intermediario.json'))
  const receipt = JSON.parse(await read('cadastro-staging.json')).libraries.find(
    (l: { slug: string }) => l.slug === map.biblioteca,
  )
  const ids = new Map<string, string>(
    receipt.items.map((x: { key: string; activityId: string }) => [x.key, x.activityId]),
  )
  const links = new Map<number, { chave: string; etapa: number }>()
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
      await read('importacao/matematica-construtor-intermediario-0' + part + '.json'),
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
        expect(links.get(n)?.chave).toBe(item.key)
        expect(links.get(n)?.etapa).toBe(j + 1)
        expect(cases[n]).toEqual({
          atividade: item.content.title,
          etapa: j,
          tipo: interaction.kind,
          id: ids.get(item.key)!,
        })
        const view = {
          attempt: { activityId: cases[n]!.id },
          content: variant,
        } as unknown as ActivityPlayerView
        if (n === 58 || n === 102 || n === 395 || n === 293 || n === 294) {
          const answer =
            n === 58 ? '[3,0,1,2]' : n === 102 ? '[0,3,1,2]' : n === 293 ? '7530' : '20479'
          const state = answerState(
            view,
            {
              id: n,
              answer,
              helped: false,
              pieces: [[9, 7, 10], [0, 3, 4, 8, 5, 11], [1, 2], [6]],
            },
            cases,
          )
          expect(evaluateActivityInteraction(interaction, state).result).toBe('passed')
        }
        n++
      }
    }
  }
  expect(n).toBe(397)
  expect(links.size).toBe(n)
})
