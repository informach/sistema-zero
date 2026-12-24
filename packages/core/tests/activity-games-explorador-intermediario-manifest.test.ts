import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from '../src/activity-games/explorador-intermediario'
import {
  createExploradorIntermediarioManifest,
  EXPLORADOR_INTERMEDIARIO_CONTENT_VERSION,
  EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY,
} from '../src/activity-games/manifests'
import { toLearnerActivityInteraction } from '../src/activity-interactions'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'

const file = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/explorador/bibliotecas/matematica-olimpica/importacao/matematica-explorador-intermediario-04.json',
)

test('o manifesto 04 do Explorador intermediário está em dia com o catálogo dos jogos', async () => {
  const stored = parseActivityManifestJson(await readFile(file, 'utf8'))
  expect(stored).toEqual(createExploradorIntermediarioManifest())
  if (stored.kind !== 'library') throw new Error('Esperava uma biblioteca.')
  expect(stored.key).toBe(EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY)
  expect(stored.contentVersion).toBe(EXPLORADOR_INTERMEDIARIO_CONTENT_VERSION)
  expect(stored.activities).toHaveLength(EXPLORADOR_INTERMEDIARIO_STOPS.length)
  expect(stored.activities.map((entry) => entry.key)).toEqual(
    EXPLORADOR_INTERMEDIARIO_STOPS.map(
      (stop) => `mo.explorador.jogo.intermediate.${String(stop.number).padStart(2, '0')}`,
    ),
  )
})

test('cada jogo do Explorador Intermediário vira um rascunho publicável da faixa Explorador, sem solução na projeção', () => {
  const manifest = createExploradorIntermediarioManifest()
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

test('a trilha do Intermediário: 32 paradas, uma por aula, com o jogo do Básico da mesma aula', async () => {
  const { EXPLORADOR_BASICO_STOPS } = await import('../src/activity-games/explorador-basico')
  const { EXPLORADOR_INTERMEDIARIO_PAGINAS } = await import(
    '../src/activity-games/explorador-paginas'
  )
  const { isExploradorGame } = await import('../src/activity-games/schemas')
  expect(EXPLORADOR_INTERMEDIARIO_STOPS.map((stop) => stop.number)).toEqual(
    EXPLORADOR_BASICO_STOPS.map((stop) => stop.number),
  )
  const titulos = new Set(EXPLORADOR_BASICO_STOPS.map((stop) => stop.title))
  const mecanicas = new Set(EXPLORADOR_BASICO_STOPS.map((stop) => stop.mechanic as string))
  for (const stop of EXPLORADOR_INTERMEDIARIO_STOPS) {
    // O Kids reconhece a trilha pelo título: nenhum se repete com o Básico.
    expect(titulos.has(stop.title)).toBe(false)
    // As paradas 19 a 32 (o conteúdo do ano) usam a mesma brincadeira nos três níveis.
    if (stop.number <= 18) expect(mecanicas.has(stop.mechanic)).toBe(false)
    expect(isExploradorGame({ mechanic: stop.mechanic })).toBe(true)
    expect(stop.basico).toBe(stop.number)
    expect(EXPLORADOR_BASICO_STOPS[stop.number - 1]?.island).toBe(stop.island)
    expect(EXPLORADOR_INTERMEDIARIO_PAGINAS[stop.number]?.rodadas.length).toBe(3)
  }
})
