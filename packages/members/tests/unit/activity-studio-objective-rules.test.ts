import { expect, test } from 'bun:test'
import { sha256Hex } from '@sistemazero/core/security'
import { PinnedRevisionActivityRules } from '../../src/application/activity-attempts/studio-objective-rules'

const revisionId = '11111111-1111-4111-8111-111111111111'
const variantId = '22222222-2222-4222-8222-222222222222'
const criterionId = '33333333-3333-4333-8333-333333333333'
const rule = { type: 'declaresVariable', name: 'temRegador' } as const
const sourceProject = (code: string) => ({
  formatVersion: 2,
  name: 'Privado',
  files: { 'index.html': '', 'style.css': '', 'script.js': code },
})

/** Controlled repository projection and object transport, not a database or native execution proof. */
function fixture() {
  const initial = sourceProject(''),
    solution = sourceProject('let temRegador = false;')
  const texts = [initial, solution].map((item) => JSON.stringify(item))
  const materials = texts.map((text, index) => ({
    materialId: `material-${index}`,
    sha256: sha256Hex(text),
    audience: index ? 'reviewer' : 'learner',
    mime: 'application/json',
    bytes: Buffer.byteLength(text),
  }))
  const [initialMaterial, solutionMaterial] = materials
  if (!initialMaterial || !solutionMaterial) throw new Error('Missing controlled materials')
  const ref = (material: typeof initialMaterial) => ({
    kind: 'project',
    tool: 'studio',
    materialId: material.materialId,
    sha256: material.sha256,
    formatVersion: '2',
  })
  const pinned = {
    revision: { withdrawal: null as { blocksExecution: boolean } | null },
    content: {
      criteria: [
        { id: criterionId, verification: 'native_check', ruleRef: 'studio-objective:memoria' },
      ],
      variants: [
        {
          id: variantId,
          baseline: ref(initialMaterial),
          solution: ref(solutionMaterial),
          studioObjectives: [{ id: 'memoria', label: 'Memória', rule }],
        },
      ],
    },
    materials,
  }
  const asked: string[] = [],
    reads: string[] = []
  let present = true,
    change: (() => void) | undefined,
    corrupt = false
  const source = new PinnedRevisionActivityRules(
    {
      pinnedRevision: async (id) => {
        asked.push(id)
        return present ? (pinned as never) : null
      },
    },
    {
      async read(input, signal) {
        signal.throwIfAborted()
        reads.push(input.sha256)
        const index = materials.findIndex((material) => material.sha256 === input.sha256)
        change?.()
        return new TextEncoder().encode(corrupt ? '{}' : texts[index])
      },
    },
  )
  const request = {
    revisionId,
    variantId,
    criteria: [{ criterionId, ruleRef: 'studio-objective:memoria' }],
  }
  const signal = new AbortController().signal
  return {
    pinned,
    asked,
    reads,
    source,
    request,
    signal,
    initial,
    solution,
    missing: () => {
      present = false
    },
    corrupt: () => {
      corrupt = true
    },
    change: (next: () => void) => {
      change = next
    },
  }
}

test('reads one pinned variant and two private verified objects for all requested criteria', async () => {
  const f = fixture()
  const resolved = await f.source.resolve(
    {
      ...f.request,
      criteria: [
        ...f.request.criteria,
        { criterionId: 'unknown', ruleRef: 'studio-objective:other' },
      ],
    },
    f.signal,
  )
  expect(f.asked).toEqual([revisionId])
  expect(f.reads.length).toBe(2)
  expect(resolved).toEqual({
    initialProject: f.initial,
    referenceProjects: [f.initial, f.solution],
    criteria: [
      { criterionId, checks: [{ id: 'memoria', rule }] },
      { criterionId: 'unknown', checks: null },
    ],
  })
})

test('missing revision, older objective list or foreign variant never falls back to nominal grading', async () => {
  const f = fixture()
  expect(await f.source.resolve({ ...f.request, variantId: criterionId }, f.signal)).toBeNull()
  f.pinned.content.variants[0]!.studioObjectives = []
  expect(await f.source.resolve(f.request, f.signal)).toBeNull()
  f.missing()
  expect(await f.source.resolve(f.request, f.signal)).toBeNull()
  expect(f.reads).toEqual([])
})

test('wrong published association does not read any reference objects', async () => {
  const f = fixture()
  f.pinned.content.criteria[0]!.ruleRef = 'other-convention'
  expect(await f.source.resolve(f.request, f.signal)).toBeNull()
  expect(f.reads).toEqual([])
})

test('object digest, audience and size are checked against the published reference', async () => {
  const f = fixture()
  f.corrupt()
  await expect(f.source.resolve(f.request, f.signal)).rejects.toThrow('digest mismatch')
  const wrongAudience = fixture()
  wrongAudience.pinned.materials[1]!.audience = 'learner'
  await expect(
    wrongAudience.source.resolve(wrongAudience.request, wrongAudience.signal),
  ).rejects.toThrow('Invalid pinned')
})

test('safety withdrawal refuses private reads; other current publications are irrelevant', async () => {
  const f = fixture()
  f.pinned.revision.withdrawal = { blocksExecution: true }
  expect(await f.source.resolve(f.request, f.signal)).toBeNull()
  expect(f.reads).toEqual([])
  f.pinned.revision.withdrawal = { blocksExecution: false }
  expect(await f.source.resolve(f.request, f.signal)).not.toBeNull()
})

test('reference associations and rules are detached before object storage awaits', async () => {
  const f = fixture()
  f.change(() => {
    f.pinned.content.variants[0]!.studioObjectives[0]!.rule = { ...rule, name: 'changed' }
    f.request.criteria[0]!.ruleRef = 'changed'
  })
  const resolved = await f.source.resolve(f.request, f.signal)
  expect(resolved?.criteria[0]?.checks).toEqual([{ id: 'memoria', rule }])
  expect(resolved?.referenceProjects).toEqual([f.initial, f.solution])
})

test('cancelled requests do not read the database or objects', async () => {
  const f = fixture(),
    abort = new AbortController()
  abort.abort()
  await expect(f.source.resolve(f.request, abort.signal)).rejects.toThrow()
  expect(f.asked).toEqual([])
  expect(f.reads).toEqual([])
})
