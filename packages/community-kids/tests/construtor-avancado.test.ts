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
import cases from '../src/components/kids/construtor/matematica/avancado.json'
import {
  answerState,
  constructorLevel,
  isConstructorLibrary,
  possibleConstructorLibrary,
} from '../src/components/kids/construtor/matematica/tentativas'

const docs = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/construtor/bibliotecas/matematica-olimpica',
)
const read = (path: string) => readFile(resolve(docs, path), 'utf8')
// Uma resposta certa de cada jeito de responder; o 141 é o de montar as peças e o 19 só registra.
const respostas: Record<number, string> = {
  2: '3',
  8: '[3,0,1,2]',
  9: 'Porque saiu o mesmo peso dos dois lados',
  19: 'Autoavaliação · Comparei as duas dobras.',
  46: 'Escola em E4, padaria em E2, praça em B1',
  47: '[2,3,0,1]',
  141: '',
}
test('as 77 atividades do Avançado abrem o mapa somente com o catálogo completo', async () => {
  const receipt = JSON.parse(await read('cadastro-staging.json')).libraries.find(
    (l: { slug: string }) => l.slug === 'matematica-construtor-avancado',
  )
  const titles = new Map(cases.map((c) => [c.id, c.atividade]))
  const items = receipt.items.map(({ activityId }: { activityId: string }) => ({
    activityId,
    title: titles.get(activityId),
  })) as ActivityCataloguePage['items']
  expect(constructorLevel(items)).toBe('avancado')
  expect(titles.size).toBe(77)
  expect(new Set(titles.values()).size).toBe(77)
  expect(possibleConstructorLibrary(items.slice(0, 20))).toBe(true)
  expect(isConstructorLibrary(items.slice(0, 20))).toBe(false)
  expect(isConstructorLibrary([...items].reverse())).toBe(true)
  expect(isConstructorLibrary([...items.slice(1), items[1]!])).toBe(false)
})
test('25 jogos do Avançado cobrem as 143 etapas publicadas e preservam o contrato nativo', async () => {
  const map = JSON.parse(await read('mapa-avancado.json'))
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
  for (let part = 1; part <= 3; part++) {
    const lib = parseActivityManifestJson(
      await read('importacao/matematica-construtor-avancado-0' + part + '.json'),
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
          activityTitle: item.content.title,
          content: variant,
        } as unknown as ActivityPlayerView
        const resposta = respostas[n]
        if (resposta !== undefined) {
          const state = answerState(
            view,
            {
              id: n,
              answer: resposta,
              pieces: [[9], [0], [6, 7], [1, 2, 8], [3, 4, 10, 5, 11]],
              helped: false,
            },
            cases,
          )
          expect(evaluateActivityInteraction(interaction, state).result).toBe(
            n === 19 ? 'recorded' : 'passed',
          )
        }
        if (n >= 75 && n <= 77) {
          const state = answerState(
            view,
            {
              id: n,
              answer: ['8', '4', 'Não, esses dados não bastam'][n - 75]!,
              pieces: [],
              helped: false,
              model: { n: 0, m: 0, k: 0, a: n === 75 ? [4] : [1, 1, 0, 0], stack: [] },
            },
            cases,
          )
          if (state.kind !== 'lab') throw Error()
          if (n === 75)
            expect(state.toolState.cells).toEqual(
              Array.from({ length: 36 }, (_, i) => [0, 1, 2, 6, 8, 12, 13, 14].includes(i)),
            )
          if (n === 76) expect(state.toolState.commands).toEqual(['N', 'N', 'E', 'E'])
          expect(evaluateActivityInteraction(interaction, state).result).toBe('not_yet')
        }
        n++
      }
    }
  }
  expect(n).toBe(143)
  expect(links.size).toBe(n)
})
