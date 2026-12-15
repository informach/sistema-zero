import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import { createFaiscaBasicoManifest } from '../src/activity-games/manifests'
import { toLearnerActivityInteraction } from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const file = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/importacao/matematica-faisca-basico-02.json',
)

test('o manifesto 02 da Faísca básico está em dia com o catálogo dos jogos', async () => {
  const stored = parseActivityManifestJson(await readFile(file, 'utf8'))
  expect(stored).toEqual(createFaiscaBasicoManifest())
  if (stored.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  expect(stored.contentVersion).toBe(2)
  expect(stored.activities).toHaveLength(13)
})

test('cada jogo vira um rascunho publicável, com rodadas estritas e sem solução na projeção', () => {
  const manifest = createFaiscaBasicoManifest()
  if (manifest.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  let next = 0
  for (const entry of manifest.activities) {
    const draft = materializeActivityManifestContent(
      entry.content,
      () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    )
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.issues).toEqual([])
    if (!diagnosis.content) throw new Error('Sem conteúdo publicável.')
    expect(diagnosis.content.record?.ageBand).toBe('faisca')
    const variant = diagnosis.content.variants[0]
    if (!variant) throw new Error('Sem variante.')
    expect(variant.steps).toHaveLength(3)
    const policy = deriveCompletionPolicy(diagnosis.content, variant.id)
    expect(JSON.stringify(policy)).toContain('"acceptance":"correct"')
    for (const step of variant.steps) {
      if (
        step.workspace.kind !== 'interactive' ||
        step.workspace.interaction.kind !== 'faisca_game'
      )
        throw new Error('Rodada sem jogo.')
      expect('solution' in toLearnerActivityInteraction(step.workspace.interaction)).toBe(false)
    }
  }
})
