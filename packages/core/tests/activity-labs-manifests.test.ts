import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { destinoDaMissaoSaber } from '../../../scripts/missao-saber/destinos'
import { toLearnerActivityInteraction } from '../src/activity-interactions'
import { ACTIVITY_LAB_CATALOG } from '../src/activity-labs/catalog'
import { individualGuidance } from '../src/activity-labs/individual-guidance'
import {
  activityLabManifestSelection,
  createActivityLabManifestEntry,
  createActivityLabManifestFiles,
  createSingleActivityLabManifest,
} from '../src/activity-labs/manifests'
import { ACTIVITY_LAB_SOURCE_CONTEXTS } from '../src/activity-labs/source-contexts'
import {
  exportActivityManifestContent,
  materializeActivityManifestContent,
} from '../src/activity-manifests/conversion'
import {
  ACTIVITY_MANIFEST_MAX_BYTES,
  activityManifestJsonBytes,
} from '../src/activity-manifests/limits'
import { ActivityManifestSchema } from '../src/activity-manifests/schemas'

test('todos os 379 modos têm rascunhos nativos, dois casos e relações de origem preservadas', () => {
  const files = createActivityLabManifestFiles()
  const libraries = new Set<string>()
  const entries = files.flatMap((file) => {
    expect(ActivityManifestSchema.safeParse(file.manifest).success).toBe(true)
    expect(activityManifestJsonBytes(file.manifest)).toBeLessThanOrEqual(
      ACTIVITY_MANIFEST_MAX_BYTES,
    )
    if (file.manifest.kind !== 'library') throw new Error('Esperava uma parte de biblioteca.')
    expect(file.manifest.library.title).not.toContain('undefined')
    libraries.add(file.manifest.key)
    expect(file.manifest.activities.length).toBeLessThanOrEqual(50)
    return file.manifest.activities
  })
  expect(libraries.size).toBe(5)
  expect(entries).toHaveLength(379)
  expect(new Set(entries.map((entry) => entry.key)).size).toBe(379)
  expect(
    ACTIVITY_LAB_SOURCE_CONTEXTS.modes.map((entry) => `${entry.family}.${entry.mode}`).sort(),
  ).toEqual(
    ACTIVITY_LAB_CATALOG.flatMap((family) =>
      family.modes.map((mode) => `${family.family}.${mode.id}`),
    ).sort(),
  )
  for (const entry of entries) {
    expect(entry.content.variants.map((variant) => variant.audience)).toEqual([
      'home',
      'professional',
    ])
    for (const variant of entry.content.variants) {
      expect(variant.interactionPolicy?.mode).toBe('practice')
      const step = variant.steps[0]
      if (step?.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== 'lab')
        throw new Error('Laboratório ausente.')
      expect(step.learning?.purpose).toBe('guided-practice')
      const interaction = step.workspace.interaction
      expect(interaction.config.transfer.launch.variant).not.toBe(interaction.config.launch.variant)
      expect(interaction.solution.rubric.length).toBeGreaterThan(0)
      expect(interaction.solution.transferRubric.length).toBeGreaterThan(0)
      const projected = toLearnerActivityInteraction(interaction)
      expect('solution' in projected).toBe(false)
      expect('provenance' in projected).toBe(false)
    }
  }
})

test('o ano sugerido vem das referências curriculares; modos avançados não usam o primeiro ano aceito pelo parser', () => {
  const context = ACTIVITY_LAB_SOURCE_CONTEXTS.modes.find(
    (entry) => entry.family === 'L15' && entry.mode === 'inducao-somas-desigualdades',
  )
  if (!context) throw new Error('Modo de indução ausente.')
  const selected = activityLabManifestSelection(context)
  expect(selected.grade).toBe(11)
  expect(selected.band).toBe('visionario')
  expect(selected.primarySkill.id).toBe('inducao')
  const entry = createActivityLabManifestEntry(context.family, context.mode)
  expect(entry.content.record?.ageBand).toBe('visionario')
  expect(entry.content.homeGuidance).toContain(selected.primarySkill.homeSupport[0] ?? '')
  expect(entry.content.curricularReferences.map((reference) => reference.code)).toEqual([
    'EF07MA15',
    'EF08MA01',
    'EF08MA06',
  ])
})

test('cada modo suporta atividade avulsa e ciclo de materialização/exportação sem perder texto, montagens ou rubricas', () => {
  for (const context of ACTIVITY_LAB_SOURCE_CONTEXTS.modes) {
    const manifest = createSingleActivityLabManifest(context.family, context.mode)
    if (manifest.kind !== 'activity') throw new Error('Esperava atividade avulsa.')
    let next = 0
    const idByKey = new Map<string, string>()
    const keyById = new Map<string, string>()
    const draft = materializeActivityManifestContent(manifest.content, (node) => {
      const path = JSON.stringify(node)
      let id = idByKey.get(path)
      if (!id) {
        id = `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`
        idByKey.set(path, id)
        keyById.set(id, node.key)
      }
      return id
    })
    const portable = exportActivityManifestContent(draft, (node) => {
      const key = keyById.get(node.id)
      if (!key) throw new Error(`Identidade ausente: ${node.id}`)
      return key
    })
    expect(portable).toEqual(manifest.content)
  }
})

test('arquivos gerados cobrem os mesmos 379 modos e cabem no upload de 2 MiB', async () => {
  const base = resolve(
    import.meta.dirname,
    '../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/laboratorios',
  )
  for (const file of createActivityLabManifestFiles()) {
    const text = await readFile(destinoDaMissaoSaber(base, file.path), 'utf8')
    expect(Buffer.byteLength(text, 'utf8')).toBeLessThanOrEqual(ACTIVITY_MANIFEST_MAX_BYTES)
    expect(JSON.parse(text)).toEqual(file.manifest)
  }
})

test('as extensões individuais acompanham o modo sem editar as sugestões da fonte', () => {
  const observed = new Set<string>()
  for (const { family, mode } of ACTIVITY_LAB_SOURCE_CONTEXTS.modes) {
    const key = `laboratorio.${family.toLowerCase()}.${mode}`
    if (!Object.hasOwn(individualGuidance, key)) continue
    const entry = createActivityLabManifestEntry(family, mode)
    const extension = entry.content.homeGuidance?.[1] ?? ''
    const expected = individualGuidance[key]
    if (!expected) throw new Error(`Orientação individual ausente em ${key}`)
    expect(extension).toBe(expected)
    expect(extension).not.toMatch(
      /em dupla|troquem os papéis|quem chega primeiro|uma pessoa pensa/i,
    )
    expect(observed.has(extension)).toBe(false)
    observed.add(extension)
  }
  expect(observed.size).toBe(27)
  expect(Object.keys(individualGuidance)).toHaveLength(observed.size)
})
