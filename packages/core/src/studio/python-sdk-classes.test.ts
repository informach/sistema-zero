import { expect, test } from 'bun:test'
import { StudioPythonNamespaceSdkSchema } from './python-namespace-sdk'

function inventory() {
  return {
    runtimeManifestSha256: 'a'.repeat(64),
    projectRevision: 'b'.repeat(64),
    modules: [
      {
        name: 'turtle',
        kind: 'module',
        preloaded: false,
        members: [
          { name: 'Turtle', module: null },
          { name: 'Pen', module: null, origin: { module: 'turtle', member: 'Turtle' } },
        ],
        starExports: 'public',
      },
    ],
    mainGlobals: [],
    builtins: [],
    classes: {
      version: 1,
      items: [
        {
          module: 'turtle',
          member: 'Turtle',
          methods: [
            { name: 'forward', canonical: 'forward' },
            { name: 'fd', canonical: 'forward' },
            { name: 'back', canonical: 'back' },
            { name: 'backward', canonical: 'back' },
          ],
        },
      ],
    },
  }
}

test('method aliases retain SDK identity and detach from the capture', () => {
  const raw = inventory()
  const sdk = StudioPythonNamespaceSdkSchema.parse(raw)
  raw.classes.items[0]!.methods[1]!.canonical = 'back'
  expect(sdk.classes?.items[0]?.methods[1]).toEqual({ name: 'fd', canonical: 'forward' })
  expect(sdk.classes).not.toHaveProperty('passed')
})

test('old SDK inventories remain explicit about unknown class methods', () => {
  const raw = { ...inventory(), classes: undefined }
  expect(StudioPythonNamespaceSdkSchema.parse(raw).classes).toBeUndefined()
})

test('class owners must be known canonical slots, not aliases, modules or duplicates', () => {
  for (const member of ['Missing', 'Pen']) {
    const raw = inventory()
    raw.classes.items[0]!.member = member
    expect(StudioPythonNamespaceSdkSchema.safeParse(raw).success).toBe(false)
  }
  const repeated = inventory()
  repeated.classes.items.push(structuredClone(repeated.classes.items[0]!))
  expect(StudioPythonNamespaceSdkSchema.safeParse(repeated).success).toBe(false)
  const module = inventory()
  expect(
    StudioPythonNamespaceSdkSchema.safeParse({
      ...module,
      modules: module.modules.map((owner) => ({
        ...owner,
        members: owner.members.map((member) => ({ ...member, module: 'turtle' })),
      })),
    }).success,
  ).toBe(false)
})

test('missing canonical methods, chains, cycles and duplicate aliases are invalid', () => {
  for (const methods of [
    [{ name: 'fd', canonical: 'forward' }],
    [
      { name: 'forward', canonical: 'forward' },
      { name: 'fd', canonical: 'forward' },
      { name: 'move', canonical: 'fd' },
    ],
    [
      { name: 'fd', canonical: 'forward' },
      { name: 'forward', canonical: 'fd' },
    ],
    [
      { name: 'fd', canonical: 'fd' },
      { name: 'fd', canonical: 'fd' },
    ],
  ]) {
    const raw = inventory()
    raw.classes.items[0]!.methods = methods
    expect(StudioPythonNamespaceSdkSchema.safeParse(raw).success).toBe(false)
  }
})

test('class inventories share the SDK name budget and reject grading fields', () => {
  const raw = inventory()
  raw.classes.items[0]!.methods = Array.from({ length: 4096 }, (_, index) => ({
    name: `m${index}`,
    canonical: `m${index}`,
  }))
  raw.classes.items.push({
    module: 'turtle',
    member: 'Other',
    methods: structuredClone(raw.classes.items[0]!.methods),
  })
  raw.modules[0]!.members.push({ name: 'Other', module: null })
  raw.classes.items.push({
    module: 'turtle',
    member: 'Third',
    methods: structuredClone(raw.classes.items[0]!.methods),
  })
  raw.modules[0]!.members.push({ name: 'Third', module: null })
  expect(StudioPythonNamespaceSdkSchema.safeParse(raw).success).toBe(false)
  expect(
    StudioPythonNamespaceSdkSchema.safeParse({
      ...inventory(),
      classes: { ...inventory().classes, passed: true },
    }).success,
  ).toBe(false)
})
