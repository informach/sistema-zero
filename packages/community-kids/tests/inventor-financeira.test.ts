import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import {
  financeGame,
  financeLibrary,
  financeNumber,
  financeTier,
} from '../src/components/kids/construtor/financeira-progress'

test('Inventor · identifica apenas as 46 atividades e as rodadas da revisão jogável', async () => {
  const tier = 'inventor'
  const file = resolve(
    import.meta.dirname,
    '../../../docs/aulas-interativas/inventor/educacao-financeira/nativo/educacao-financeira-inventor-basico-jogos-03.biblioteca.json',
  )
  const manifest = parseActivityManifestJson(await Bun.file(file).text())
  if (manifest.kind !== 'library') throw Error('Manifesto incorreto')
  const items = manifest.activities.map((a) => ({ title: a.content.title }))
  expect(financeLibrary(items)).toBe(tier)
  for (const [i, a] of manifest.activities.entries()) {
    const c = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
    const variant = c.variants[0]
    if (!variant) throw Error('Sem variante')
    const content = toLearnerActivityContent(c, variant.id)
    if (!content) throw Error('Atividade sem conteúdo para a criança')
    expect(financeTier(content.title)).toBe(tier)
    expect(financeNumber(content.title)).toBe(i + 1)
    expect(financeGame(content)).toBe(i + 1)
    expect(
      financeGame({ ...content, title: items[(i + 1) % items.length]?.title ?? '' }),
    ).toBeUndefined()
  }
  expect(items).toHaveLength(46)
  expect(financeLibrary([...items, { title: 'Outra atividade' }])).toBeUndefined()
})
