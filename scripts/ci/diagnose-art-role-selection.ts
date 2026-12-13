import assert from 'node:assert/strict'
import { isSectionCompletion } from '../../packages/core/src/learning'
import naveFixture from '../../packages/studio/src/blockly/__tests__/fixtures/art-slot-nave-roundtrip.json'
import fixture from '../../packages/studio/src/blockly/__tests__/fixtures/art-slot-role-roundtrip.json'
import { prepareStudioSectionObjectives } from '../../packages/studio/src/blockly/projectCheckAuthoring'
import { bindInitialProjectSymbolNames } from '../../packages/studio/src/check/initialProjectSymbols'
import type { ProjectRoleDeclaration } from '../../packages/studio/src/check/projectRoleDeclaration'
import { createProjectSymbolSyntax } from '../../packages/studio/src/check/projectSymbolSyntax'
import { sourceRoleConsumerSignatures } from '../../packages/studio/src/check/sourceRoleConsumers'

assert.equal(process.env.GITHUB_ACTIONS, 'true')
const naveCompletion: unknown = { version: 1, blockIds: [], projectChecks: naveFixture.checks }
assert(isSectionCompletion(naveCompletion))
const naveBound = bindInitialProjectSymbolNames(
  naveFixture.candidate,
  naveFixture.initial,
  naveFixture.references,
)
for (const node of naveFixture.initial.ir.behavior.start) {
  const name = 'varName' in node ? node.varName : 'name' in node ? node.name : undefined
  if (typeof name !== 'string') continue
  try {
    console.log(
      JSON.stringify({ fixture: 'nave', name, selected: naveBound.emittedVariable(name) }),
    )
  } catch (error) {
    console.log(
      JSON.stringify({
        fixture: 'nave',
        name,
        error: error instanceof Error ? error.name : 'Unknown',
      }),
    )
  }
}
for (const check of naveCompletion.projectChecks ?? []) {
  try {
    const result = prepareStudioSectionObjectives(
      [check],
      naveFixture.candidate,
      naveFixture.initial,
      naveFixture.references,
    )
    console.log(
      JSON.stringify({
        fixture: 'nave',
        id: check.id,
        execution: result.executionChecks.length,
        results: result.finish().results,
      }),
    )
  } catch (error) {
    console.log(
      JSON.stringify({
        fixture: 'nave',
        id: check.id,
        error: error instanceof Error ? error.name : 'Unknown',
      }),
    )
  }
}
const names = ['personagem', 'chave', 'farol', 'barco', 'fundoAviso', 'aviso', 'temChave', 'ganhou']
const bound = bindInitialProjectSymbolNames(fixture.candidate, fixture.initial, fixture.references)
for (const name of names) {
  try {
    console.log(JSON.stringify({ name, selected: bound.emittedVariable(name) }))
  } catch (error) {
    console.log(JSON.stringify({ name, error: error instanceof Error ? error.name : 'Unknown' }))
  }
}
for (const [owner, project] of [
  ['initial', fixture.initial],
  ['candidate', fixture.candidate],
] as const) {
  const syntax = createProjectSymbolSyntax()
  const index = syntax.index(project)
  const roles = new Map<object, number>()
  for (const [id, name] of names.entries()) {
    const root = index.rootsNamed(name)
    if (root.length === 1 && root[0] && !['temChave', 'ganhou'].includes(name))
      roles.set(root[0].identity, id)
  }
  for (const name of ['temChave', 'ganhou']) {
    const node = project.ir.behavior.start.find((node) => 'name' in node && node.name === name)
    assert(node)
    const declaration: ProjectRoleDeclaration = {
      scope: 'project',
      kind: 'variable',
      type: 'var',
      name,
      id: null,
      field: 'name',
      node,
      project,
    }
    let nodes = 0
    const consumers = sourceRoleConsumerSignatures(declaration, {
      syntax,
      role: (_index, identity) => roles.get(identity),
      spend(depth) {
        assert(depth <= 64 && ++nodes < 200000)
      },
    })
    console.log(
      JSON.stringify({
        owner,
        name,
        roots: index.roots.map((root) => root.name),
        consumers: [...consumers],
        nodes,
      }),
    )
  }
}
