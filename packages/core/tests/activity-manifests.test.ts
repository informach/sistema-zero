import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ActivityPublicationContentSchema } from '../src/activity-library'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  ACTIVITY_MANIFEST_CONTENT_MAX_BYTES,
  ACTIVITY_MANIFEST_MAX_BYTES,
  type ActivityManifest,
  type ActivityManifestIdNode,
  type ActivityManifestIdResolver,
  type ActivityManifestKeyResolver,
  ActivityManifestPortabilityError,
  ActivityManifestSchema,
  ApplyActivityManifestCommandSchema,
  activityManifestEntries,
  activityManifestJsonBytes,
  activityManifestNodePath,
  canonicalActivityManifestValue,
  exportActivityManifestContent,
  materializeActivityManifestContent,
  type PortableActivityContent,
  PortableActivityContentSchema,
  PreviewActivityManifestCommandSchema,
  parseActivityManifestJson,
} from '../src/activity-manifests'
import { createMissaoSaberManifestFiles } from '../src/activity-manifests/pilot'

const files = createMissaoSaberManifestFiles()
const library = files.find((file) => file.manifest.kind === 'library')?.manifest
const single = files.find((file) => file.manifest.kind === 'activity')?.manifest
if (library?.kind !== 'library' || single?.kind !== 'activity')
  throw new Error('O piloto precisa de bibliotecas e atividades individuais.')
const portable = single.content

function resolvers() {
  const ids = new Map<string, string>()
  const nodes = new Map<string, ActivityManifestIdNode>()
  const resolveId: ActivityManifestIdResolver = (node) => {
    const path = activityManifestNodePath(node)
    let id = ids.get(path)
    if (!id) {
      id = randomUUID()
      ids.set(path, id)
      nodes.set(id, node)
    }
    return id
  }
  const resolveKey: ActivityManifestKeyResolver = (node) => {
    const source = nodes.get(node.id)
    if (!source || source.kind !== node.kind) throw new Error('Mapa incompleto.')
    return source.key
  }
  return { ids, resolveId, resolveKey }
}

function materialize(content: PortableActivityContent = portable) {
  const mapping = resolvers()
  return { ...mapping, draft: materializeActivityManifestContent(content, mapping.resolveId) }
}

describe('portable interactive content', () => {
  test('every pilot activity round trips across different UUID namespaces', () => {
    for (const file of files.filter((file) => file.manifest.kind === 'activity')) {
      const entry = activityManifestEntries(file.manifest)[0]
      if (!entry) throw new Error('Atividade ausente.')
      const first = materialize(entry.content)
      const second = materialize(entry.content)
      expect(first.draft.variants[0]?.id).not.toBe(second.draft.variants[0]?.id)
      expect(ActivityPublicationContentSchema.safeParse(first.draft).success).toBe(true)
      expect(exportActivityManifestContent(first.draft, first.resolveKey)).toEqual(entry.content)
      expect(exportActivityManifestContent(second.draft, second.resolveKey)).toEqual(entry.content)
      expect(materializeActivityManifestContent(entry.content, first.resolveId)).toEqual(
        first.draft,
      )
      expect(activityManifestJsonBytes(first.draft)).toBeLessThan(
        ACTIVITY_MANIFEST_CONTENT_MAX_BYTES,
      )
      for (const variant of first.draft.variants)
        expect(variant.steps[0]?.criterionIds).toEqual(first.draft.objectives[0]?.criterionIds)
    }
  })

  test('step identity is scoped by variant and the resolver is called once per node', () => {
    const seen: string[] = []
    const draft = materializeActivityManifestContent(portable, (node) => {
      seen.push(activityManifestNodePath(node))
      return randomUUID()
    })
    expect(new Set(seen).size).toBe(seen.length)
    expect(seen).toContain('step:familia:resolver')
    expect(seen).toContain('step:profissional:resolver')
    expect(draft.variants[0]?.steps[0]?.id).not.toBe(draft.variants[1]?.steps[0]?.id)
  })

  test('unknown references and duplicate keys are rejected before allocating IDs', () => {
    const objective = portable.objectives[0]
    const variant = portable.variants[0]
    const step = variant?.steps[0]
    const criterion = portable.criteria[0]
    if (!objective || !variant || !step || !criterion) throw new Error('Fixture incompleta.')
    const invalid = [
      { ...portable, objectives: [{ ...objective, criterionKeys: ['ausente'] }] },
      { ...portable, criteria: [criterion, criterion] },
      { ...portable, variants: [variant, variant] },
      { ...portable, variants: [{ ...variant, steps: [step, step] }] },
      { ...portable, criteria: [{ ...criterion, key: 'chave:com:separador' }] },
    ]
    for (const candidate of invalid)
      expect(PortableActivityContentSchema.safeParse(candidate).success).toBe(false)
    const broken = { ...portable, objectives: [{ ...objective, criterionKeys: ['ausente'] }] }
    let called = false
    expect(() =>
      materializeActivityManifestContent(broken, () => {
        called = true
        return randomUUID()
      }),
    ).toThrow()
    expect(called).toBe(false)
  })

  test('the mapping must use UUIDs and preserve distinct keys in each scope', () => {
    expect(() => materializeActivityManifestContent(portable, () => 'uuid-invalido')).toThrow()
    const sameId = randomUUID()
    expect(() => materializeActivityManifestContent(portable, () => sameId)).toThrow(
      'repetiu um UUID',
    )
    const source = materialize()
    expect(() => exportActivityManifestContent(source.draft, () => 'mesma-chave')).toThrow(
      'repetiu uma chave',
    )
  })

  test('incomplete editorial text is portable but approval and publication are never invented', () => {
    const source = materialize()
    const edited = {
      ...source.draft,
      description: '',
      startingInstructions: '',
      skillsPracticed: [],
    }
    const result = exportActivityManifestContent(edited, source.resolveKey)
    expect(result.description).toBe('')
    expect(materializeActivityManifestContent(result, source.resolveId)).toEqual(edited)
    expect(ActivityPublicationContentSchema.safeParse(edited).success).toBe(false)
    for (const extra of [
      { approval: true },
      { state: 'published' },
      { license: 'all' },
      { reviewerId: randomUUID() },
    ])
      expect(ActivityManifestSchema.safeParse({ ...single, ...extra }).success).toBe(false)
  })

  test('projects, documents, guides, attachments and Studio configuration fail explicitly', () => {
    const source = materialize()
    const variant = source.draft.variants[0]
    const step = variant?.steps[0]
    if (!variant || !step) throw new Error('Fixture incompleta.')
    const ref = { materialId: 'material-teste', sha256: 'a'.repeat(64) }
    const invalid = [
      { ...source.draft, homeGuide: { ...ref, kind: 'home_guide' } },
      { ...source.draft, professionalGuide: { ...ref, kind: 'professional_guide' } },
      { ...source.draft, variants: [{ ...variant, modality: 'project' }] },
      { ...source.draft, variants: [{ ...variant, studio: { assembler: true } }] },
      {
        ...source.draft,
        variants: [
          { ...variant, baseline: { ...ref, kind: 'project', tool: 'studio', formatVersion: '1' } },
        ],
      },
      {
        ...source.draft,
        variants: [
          {
            ...variant,
            steps: [{ ...step, learnerDocument: { ...ref, kind: 'learner_document' } }],
          },
        ],
      },
      {
        ...source.draft,
        variants: [{ ...variant, steps: [{ ...step, assets: [{ ...ref, kind: 'asset' }] }] }],
      },
    ]
    for (const candidate of invalid) {
      try {
        exportActivityManifestContent(candidate, source.resolveKey)
        throw new Error('A exportação deveria ter sido recusada.')
      } catch (error) {
        expect(error instanceof ActivityManifestPortabilityError).toBe(true)
        if (error instanceof ActivityManifestPortabilityError) {
          expect(error.code).toBe('ACTIVITY_MANIFEST_NOT_PORTABLE')
          expect(error.issues.length).toBeGreaterThan(0)
        }
      }
    }
  })

  test('solutions, provenance, guidance and levels are retained exactly', () => {
    const source = materialize()
    const exported = exportActivityManifestContent(source.draft, source.resolveKey)
    expect(exported).toEqual(portable)
    const workspace = exported.variants[0]?.steps[0]?.workspace
    if (workspace?.kind !== 'interactive') throw new Error('Desafio ausente.')
    expect(workspace.interaction.provenance?.commit).toHaveLength(40)
    expect(workspace.interaction.solution).toBeDefined()
    expect(exported.homeGuidance).toEqual(portable.homeGuidance)
    expect(exported.record).toEqual(portable.record)
    expect(exported.curricularReferences.map((reference) => reference.code)).toEqual(['EF01CO03'])
  })
})

describe('manifest envelopes and command boundaries', () => {
  test('library entries have independent source identities', () => {
    const entry = library.activities[0]
    if (!entry) throw new Error('Atividade ausente.')
    expect(
      ActivityManifestSchema.safeParse({ ...library, activities: [entry, entry] }).success,
    ).toBe(false)
    expect(
      ActivityManifestSchema.safeParse({
        ...library,
        activities: [entry, { ...entry, sourceNamespace: 'outra-fonte.educacional' }],
      }).success,
    ).toBe(true)
    expect(ActivityManifestSchema.safeParse({ ...single, schemaVersion: 2 }).success).toBe(false)
    expect(
      ActivityManifestSchema.safeParse({
        ...library,
        activities: Array.from({ length: ACTIVITY_MANIFEST_ACTIVITIES_MAX + 1 }, (_, index) => ({
          ...entry,
          key: `atividade-${index + 1}`,
        })),
      }).success,
    ).toBe(false)
  })

  test('a standalone activity requires an explicit destination; a library can be prepared before creation', () => {
    expect(
      PreviewActivityManifestCommandSchema.safeParse({ manifest: single, targetLibraryId: null })
        .success,
    ).toBe(false)
    expect(
      PreviewActivityManifestCommandSchema.safeParse({
        manifest: single,
        targetLibraryId: randomUUID(),
      }).success,
    ).toBe(true)
    expect(
      PreviewActivityManifestCommandSchema.safeParse({ manifest: library, targetLibraryId: null })
        .success,
    ).toBe(true)
  })

  test('apply binds operation, preview fingerprint and unique explicit decisions to real items', () => {
    const base = {
      manifest: library,
      targetLibraryId: null,
      operationId: randomUUID(),
      expectedFingerprint: 'a'.repeat(64),
      resolutions: [],
    }
    expect(ApplyActivityManifestCommandSchema.safeParse(base).success).toBe(true)
    const entry = library.activities[0]
    if (!entry) throw new Error('Atividade ausente.')
    const resolution = {
      kind: 'activity',
      sourceNamespace: entry.sourceNamespace,
      key: entry.key,
      action: 'keep',
    }
    expect(
      ApplyActivityManifestCommandSchema.safeParse({ ...base, resolutions: [resolution] }).success,
    ).toBe(true)
    expect(
      ApplyActivityManifestCommandSchema.safeParse({
        ...base,
        resolutions: [resolution, resolution],
      }).success,
    ).toBe(false)
    expect(
      ApplyActivityManifestCommandSchema.safeParse({
        ...base,
        resolutions: [{ ...resolution, sourceNamespace: 'origem.ausente' }],
      }).success,
    ).toBe(false)
    expect(ApplyActivityManifestCommandSchema.safeParse({ ...base, publish: true }).success).toBe(
      false,
    )
    expect(
      ApplyActivityManifestCommandSchema.safeParse({ ...base, expectedFingerprint: '' }).success,
    ).toBe(false)
  })

  test('UTF-8 limits include materialized UUIDs and reserve normal save metadata space', () => {
    expect(activityManifestJsonBytes('á')).toBe(4)
    expect(ACTIVITY_MANIFEST_COMMAND_MAX_BYTES).toBe(ACTIVITY_MANIFEST_MAX_BYTES + 64 * 1024)
    expect(ACTIVITY_MANIFEST_CONTENT_MAX_BYTES).toBe(1024 * 1024 - 4096)
    expect(() =>
      parseActivityManifestJson(' '.repeat(ACTIVITY_MANIFEST_MAX_BYTES) + JSON.stringify(single)),
    ).toThrow('2 MiB')
    expect(() => parseActivityManifestJson('{quebrado')).toThrow('JSON válido')
    const variant = portable.variants[0]
    if (!variant) throw new Error('Variante ausente.')
    const oversized = {
      ...portable,
      variants: Array.from({ length: 7 }, (_, index) => ({
        ...variant,
        key: `variante-${index + 1}`,
        supports: Array(40).fill('á'.repeat(4000)),
      })),
    }
    const result = PortableActivityContentSchema.safeParse(oversized)
    expect(result.success).toBe(false)
    if (!result.success)
      expect(result.error.issues.some((issue) => issue.message.includes('1 MiB'))).toBe(true)
    expect(ActivityManifestSchema.safeParse({ ...single, content: oversized }).success).toBe(false)
  })

  test('canonical data is stable across object key order and sensitive to editorial changes', () => {
    expect(canonicalActivityManifestValue({ b: 2, a: [1, 2] })).toBe(
      canonicalActivityManifestValue({ a: [1, 2], b: 2 }),
    )
    expect(canonicalActivityManifestValue({ a: [1, 2] })).not.toBe(
      canonicalActivityManifestValue({ a: [2, 1] }),
    )
    const next = { ...single, contentVersion: single.contentVersion + 1 } satisfies ActivityManifest
    expect(canonicalActivityManifestValue(next.content)).toBe(
      canonicalActivityManifestValue(single.content),
    )
    expect(canonicalActivityManifestValue({ ...portable, title: 'Título editado' })).not.toBe(
      canonicalActivityManifestValue(portable),
    )
  })
})
