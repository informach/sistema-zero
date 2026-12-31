import { expect, test } from 'bun:test'
import { games, topicIds } from '@sistemazero/core/course-tools'
import images from './drawings.json'
import { ages, levelFor, lexicon, material, themes, titleFor, topicOf } from './material'
import backgrounds from './scenes.json'

test('Todos os interesses com arte, regra, histórias e escolhas que cabem na tela', () => {
  expect(themes.map(topicOf).sort((a, b) => a - b)).toEqual(
    topicIds.flatMap((id, i) => (id ? [i] : [])),
  )
  expect(new Set(themes.map((t) => t.scene)).size).toBe(12)
  expect(ages.map((age) => levelFor(age, 1))).toEqual([2, 3, 4, 6, 7])
  for (const [id, d] of Object.entries(lexicon)) {
    expect(id in images).toBe(true)
    expect(new Set(d.clues).size).toBe(5)
  }
  for (const t of themes) {
    expect(t.scene in backgrounds).toBe(true)
    expect(new Set(t.items).size).toBe(8)
    expect(new Set([t.hero, t.goal, t.wall]).size).toBe(3)
    expect(t.hero).not.toBe(t.confuse)
    for (const id of [...t.items, t.hero, t.wall, t.goal, t.bag, t.confuse, t.host, t.emotion])
      expect(id in images).toBe(true)
    for (const g of games) expect(titleFor(g, t).length).toBeGreaterThan(3)
    for (const age of ages) {
      const kit = material(t, age)
      expect(new Set(kit.steps).size).toBe(10)
      expect(kit.stories).toHaveLength(3)
      expect(kit.situations).toHaveLength(5)
      for (const story of kit.stories) {
        expect(story.options.some((x) => x.includes('ajuda'))).toBe(true)
        expect(story.outcomes).toHaveLength(3)
        for (const text of [
          story.text + ' ' + story.feeling + ' ' + story.options.join(' '),
          ...story.outcomes,
          ...kit.situations,
          ...kit.steps,
        ]) {
          expect(text.split(/\s+/).length).toBeLessThanOrEqual(35)
          expect(text).not.toMatch(/\b(errado|errou|perdeu|pais|aluno|undefined)\b|—/i)
        }
      }
    }
  }
})
