import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import {
  createFaiscaAvancadoManifest,
  createFaiscaBasicoManifest,
  createFaiscaIntermediarioManifest,
  FAISCA_AVANCADO_CONTENT_VERSION,
  FAISCA_AVANCADO_LIBRARY_KEY,
} from '../src/activity-games/manifests'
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

const intermediarioFile = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/importacao/matematica-faisca-intermediario-02.json',
)

test('o manifesto 02 da Faísca intermediário está em dia e cada jogo vira um rascunho publicável', async () => {
  const stored = parseActivityManifestJson(await readFile(intermediarioFile, 'utf8'))
  expect(stored).toEqual(createFaiscaIntermediarioManifest())
  if (stored.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  expect(stored.contentVersion).toBe(2)
  expect(stored.activities).toHaveLength(13)
  let next = 0
  for (const entry of stored.activities) {
    expect(entry.key).toMatch(/^mo\.faisca\.jogo\.intermediate\.\d{2}$/)
    const draft = materializeActivityManifestContent(
      entry.content,
      () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    )
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.issues).toEqual([])
    if (!diagnosis.content) throw new Error('Sem conteúdo publicável.')
    const variant = diagnosis.content.variants[0]
    if (!variant) throw new Error('Sem variante.')
    expect(diagnosis.content.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe(
      'intermediate',
    )
    for (const step of variant.steps) {
      if (
        step.workspace.kind !== 'interactive' ||
        step.workspace.interaction.kind !== 'faisca_game'
      )
        throw new Error('Rodada sem jogo.')
      const learner = JSON.stringify(toLearnerActivityInteraction(step.workspace.interaction))
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('reasons')
    }
  }
})

const avancadoFile = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/importacao/matematica-faisca-avancado-02.json',
)

test('o manifesto do Avançado: em dia, 13 jogos publicáveis, nível avançado, sem solução na projeção', async () => {
  const manifest = createFaiscaAvancadoManifest()
  expect(parseActivityManifestJson(await readFile(avancadoFile, 'utf8'))).toEqual(manifest)
  if (manifest.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  expect(manifest.key).toBe(FAISCA_AVANCADO_LIBRARY_KEY)
  expect(manifest.contentVersion).toBe(FAISCA_AVANCADO_CONTENT_VERSION)
  expect(manifest.activities).toHaveLength(13)
  let next = 0
  for (const entry of manifest.activities) {
    expect(entry.key).toMatch(/^mo\.faisca\.jogo\.advanced\.\d{2}$/)
    const draft = materializeActivityManifestContent(
      entry.content,
      () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    )
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.issues).toEqual([])
    if (!diagnosis.content) throw new Error('Sem conteúdo publicável.')
    expect(diagnosis.content.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe(
      'advanced',
    )
    const variant = diagnosis.content.variants[0]
    if (!variant) throw new Error('Sem variante.')
    expect(variant.steps).toHaveLength(3)
    for (const step of variant.steps) {
      if (
        step.workspace.kind !== 'interactive' ||
        step.workspace.interaction.kind !== 'faisca_game'
      )
        throw new Error('Rodada sem jogo.')
      const learner = JSON.stringify(toLearnerActivityInteraction(step.workspace.interaction))
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('reasons')
      expect(learner).not.toContain('whys')
    }
  }
})
