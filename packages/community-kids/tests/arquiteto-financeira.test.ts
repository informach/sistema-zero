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
  financeSize,
  financeTier,
} from '../src/components/kids/construtor/financeira-progress'

for (const level of ['basico', 'intermediario', 'avancado'] as const)
  test(
    'Arquiteto · ' +
      level +
      ' · identifica apenas as 48 atividades e as rodadas da revisão jogável',
    async () => {
      const tier = level === 'basico' ? 'arquiteto' : (`arquiteto-${level}` as const)
      const file = resolve(
        import.meta.dirname,
        '../../../docs/aulas-interativas/arquiteto/bibliotecas/educacao-financeira/importacao/educacao-financeira-arquiteto-' +
          level +
          '-jogos-03.biblioteca.json',
      )
      const manifest = parseActivityManifestJson(await Bun.file(file).text())
      if (manifest.kind !== 'library') throw Error('Manifesto incorreto')
      const items = manifest.activities.map((a) => ({ title: a.content.title }))
      expect(financeLibrary(items)).toBe(tier)
      expect(financeSize(tier)).toBe(48)
      for (const [i, a] of manifest.activities.entries()) {
        const c = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
        const variant = c.variants[0]
        if (!variant) throw Error('Sem variante')
        const content = toLearnerActivityContent(c, variant.id)
        if (!content) throw Error('Atividade sem conteúdo para a criança')
        if (level !== 'basico' && i === 0) {
          expect(
            financeGame({ ...content, title: 'O caixa da feira · Finanças do Arquiteto · Básico' }),
          ).toBeUndefined()
        }
        if (level === 'avancado')
          expect(
            financeGame({ ...content, title: content.title.replace('Avançado', 'Intermediário') }),
          ).toBeUndefined()
        expect(financeTier(content.title)).toBe(tier)
        expect(financeNumber(content.title)).toBe(i + 1)
        expect(financeGame(content)).toBe(i + 1)
        expect(
          financeGame({ ...content, title: items[(i + 1) % items.length]?.title ?? '' }),
        ).toBeUndefined()
      }
      expect(items).toHaveLength(48)
      expect(financeLibrary([...items, { title: 'Outra atividade' }])).toBeUndefined()
    },
  )
