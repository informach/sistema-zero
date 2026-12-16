import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
import {
  createExploradorBasicoManifest,
  EXPLORADOR_BASICO_CONTENT_VERSION,
  EXPLORADOR_BASICO_LIBRARY_KEY,
} from '../src/activity-games/manifests'
import { toLearnerActivityInteraction } from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const file = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/explorador/matematica-olimpica/bibliotecas/importacao/matematica-explorador-basico-04.json',
)

test('o manifesto 04 do Explorador básico está em dia com o catálogo dos jogos', async () => {
  const stored = parseActivityManifestJson(await readFile(file, 'utf8'))
  expect(stored).toEqual(createExploradorBasicoManifest())
  if (stored.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  expect(stored.key).toBe(EXPLORADOR_BASICO_LIBRARY_KEY)
  expect(stored.contentVersion).toBe(EXPLORADOR_BASICO_CONTENT_VERSION)
  expect(stored.activities).toHaveLength(EXPLORADOR_BASICO_STOPS.length)
  expect(stored.activities.map((entry) => entry.key)).toEqual(
    EXPLORADOR_BASICO_STOPS.map(
      (stop) => `mo.explorador.jogo.basic.${String(stop.number).padStart(2, '0')}`,
    ),
  )
})

test('cada jogo do Explorador vira um rascunho publicável da faixa Explorador, sem solução na projeção', () => {
  const manifest = createExploradorBasicoManifest()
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
    expect(diagnosis.content.record?.ageBand).toBe('explorador')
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
