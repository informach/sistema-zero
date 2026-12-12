import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

function inventory(manifests) {
  const workspace = mkdtempSync(join(tmpdir(), 'sz-objective-inventory-'))
  try {
    const directory = join(workspace, 'docs', 'aulas-interativas')
    mkdirSync(directory, { recursive: true })
    for (const [name, document] of Object.entries(manifests))
      writeFileSync(join(directory, `${name}.manifesto.json`), JSON.stringify(document))
    const output = join(workspace, 'audit.json')
    const result = spawnSync(
      process.execPath,
      [
        fileURLToPath(new URL('./audit-project-objectives.mjs', import.meta.url)),
        workspace,
        output,
      ],
      { encoding: 'utf8' },
    )
    return { status: result.status, audit: JSON.parse(readFileSync(output, 'utf8')) }
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
}

test('inventories nested alternatives and every typed execution path without treating project metadata as objectives', () => {
  const checks = [
    {
      id: 'block',
      rule: {
        type: 'usesBlock',
        blockType: 'outer',
        fieldOptions: { NAME: ['one', 'two'] },
        fieldAlternatives: [{ NAME: 'three' }],
        inputBlocksAll: { BODY: [{ blockType: 'inner', fields: { NAME: 'four' } }] },
      },
    },
    {
      id: 'behavior',
      rule: {
        type: 'behavior',
        steps: [
          {
            action: 'approachObject3d',
            actorPath: 'actor',
            targetPath: 'item',
            avoidPaths: ['wall'],
          },
          { action: 'clickTarget', target: { kind: 'sprite', path: 'sprite', groupPath: 'group' } },
        ],
        expect: { target: { kind: 'value', path: 'memory' } },
        checkpoints: [{ afterStep: 0, expect: { target: { kind: 'value', path: 'count' } } }],
      },
    },
    {
      id: 'module',
      rule: { type: 'functionReturns', module: 'src/rules.ts', name: 'answer', cases: [] },
    },
  ]
  const { status, audit } = inventory({
    one: {
      sections: [{ completion: { projectChecks: checks } }],
      projectExamples: {
        examples: { one: { projectChecks: [{ id: 'fake', rule: { type: 'usesLoop' } }] } },
      },
    },
  })
  assert.equal(status, 0)
  assert.equal(audit.objectives.length, 3)
  assert.deepEqual(audit.objectives[0].criterion, checks[0].rule)
  const findings = audit.objectives.flatMap((item) => item.findings)
  for (const value of [
    'three',
    'four',
    'actor',
    'item',
    'wall',
    'sprite',
    'group',
    'memory',
    'count',
  ])
    assert.ok(
      findings.some((item) => item.value === value),
      value,
    )
  assert.ok(
    findings.some(
      (item) => item.field === 'NAME' && item.blockType === 'outer' && Array.isArray(item.value),
    ),
  )
  assert.ok(findings.some((item) => item.value === 'answer' && item.kind === 'explicit-module-api'))
})

test('a malformed source never contributes partial objectives or a successful coverage claim', () => {
  const { status, audit } = inventory({
    bad: { projectChecks: [{ id: 'partial', rule: { type: 'usesLoop' } }, { id: 'invalid' }] },
    good: { projectChecks: [{ id: 'real', rule: { type: 'usesLoop' } }] },
  })
  assert.equal(status, 1)
  assert.deepEqual(
    audit.objectives.map((item) => item.id),
    ['real'],
  )
  assert.equal(audit.failures.length, 1)
})

test('deep criteria cannot silently produce a successful partial inventory', () => {
  let rule = { type: 'usesBlock', blockType: 'leaf', fields: { NAME: 'hidden' } }
  for (let index = 0; index < 35; index++)
    rule = { type: 'usesBlock', blockType: 'parent', inputBlocks: { BODY: rule } }
  const { status, audit } = inventory({ deep: { projectChecks: [{ id: 'deep', rule }] } })
  assert.equal(status, 1)
  assert.equal(audit.objectives.length, 0)
  assert.match(audit.failures[0].error, /profundidade/)
})
