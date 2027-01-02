import { expect, test } from 'bun:test'
import { firstUse, makeWeek, suggest, uses } from '@sistemazero/core/course-tools/plan'
import { planCatalog } from '../../src/domain/learning/plan-catalog'

const catalog = planCatalog([0, 1, 2, 3], 9, 'ele')
const prefs = { topics: [0, 1, 2], skills: [] }
const days = Array.from({ length: 7 }, (_, i) => ({ date: '2027-01-0' + (i + 1) }))
test('a ordem do mapa difere da tela e os vídeos curtos também contam', () => {
  expect([0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 6, 12, 24, 34, 255].map(firstUse)).toEqual([
    'Assistir',
    'Assistir',
    'Jogar',
    'Criar',
    'Comunicar',
    'Pesquisar',
    'Assistir',
    'Assistir',
    'Assistir',
    'Assistir',
    'Jogar',
    'Comunicar',
    'Comunicar',
    'Assistir',
    'Assistir',
  ])
})
test('um dia, sete dias e uma preferência repetida', () => {
  expect(makeWeek(catalog, prefs, days.slice(0, 1))[0]).toMatchObject({
    kind: 'corrido',
    use: 'Assistir',
  })
  const input = { ...prefs, uses: 4, usual: 'tempo' as const }
  const week = makeWeek(catalog, input, days)
  expect(week).toEqual(makeWeek(catalog, input, days.toReversed()))
  expect(week[0]?.use).toBe('Criar')
  expect(new Set(week.slice(0, 5).map((d) => d.use)).size).toBe(5)
  expect(week.every((d) => d.kind === 'tempo')).toBe(true)
  expect(week.map((d) => d.topic)).toEqual([0, 1, 2, 0, 1, 2, 0])
  const one = makeWeek(catalog, { ...prefs, topics: [0] }, days)
  expect(new Set(one.map((x) => x.frase)).size).toBe(7)
  expect(() => makeWeek(catalog, prefs, [])).toThrow()
})
test('a habilidade desempata e a frase utilizada dá lugar a outra', () => {
  const item = catalog.topics[1]!.ideas.Assistir.tempo
  const skills = catalog.trains[item.habilidade!]!
  const [day] = makeWeek(catalog, { ...prefs, skills, usual: 'tempo' }, days.slice(0, 1))
  expect(day?.skill).toBeDefined()
  const used = uses.flatMap((use) => ['tempo', 'corrido'].map((kind) => '0:' + use + ':' + kind))
  const [next] = makeWeek(catalog, { ...prefs, topics: [0], used }, days.slice(0, 1))
  expect(next?.exhausted).toBe(true)
  expect(next?.key).toStartWith('other:')
})
test('até dois jogos guardados, depois a atividade pronta', () => {
  const games = ['a', 'b', 'c'].map((id) => ({ id, title: id, topic: 0 }))
  const choice = { kind: 'parar' as const, use: 'Jogar' as const, topic: 0 }
  const input = { ...prefs, games }
  expect(suggest(catalog, input, choice).gameId).toBe('a')
  expect(suggest(catalog, input, choice, ['game:a']).gameId).toBe('b')
  expect(suggest(catalog, input, choice, ['game:a', 'game:b']).pergunta).toBeTruthy()
  expect(suggest(catalog, input, choice, ['game:a', 'game:b']).gameId).toBeUndefined()
})
test('as três faixas, os dois pronomes e os quinze fechamentos saem prontos', () => {
  for (const age of [7, 8, 11, 12]) {
    for (const p of ['ele', 'ela'] as const) {
      const data = planCatalog([0], age, p)
      expect(Object.keys(data.topics)).toEqual(['0'])
      for (const [i, use] of uses.entries()) {
        for (const [video, kind] of (['tempo', 'corrido', 'parar'] as const).entries()) {
          const guide = data.guides[use][kind]
          expect(guide.aula).toBe(i + 4)
          expect(guide.video).toBe(video + 1)
          expect(guide.child).toBeTruthy()
          const d = suggest(data, prefs, { use, kind, topic: 0, when: 'no jantar' })
          expect([d.frase, d.sinal, d.fazer, d.pergunta, d.permite].join(' ')).not.toMatch(/[~{}]/)
        }
      }
    }
  }
})
