import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildWorkspaceStateFromIR } from '../../../blockly/workspaceState'
import { compileStatements } from '../../../generators/js'
import { behaviorStatements } from '../../../ir'
import { trainingGameExtension } from '..'
import { trainingGameBlocks } from '../blocks'
import { trainingGameExamples } from '../examples'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})

describe('exemplos do Jogo de Treino', () => {
  test('a contagem declarada bate com a lista carregada', async () => {
    const loaded = await trainingGameExtension.examples.load()
    expect(loaded).toHaveLength(trainingGameExtension.examples.count)
    expect(loaded.length).toBeGreaterThanOrEqual(6)
  })

  for (const example of trainingGameExamples) {
    test(`${example.name}: lê sem código avançado, abre nas três áreas e volta igual`, () => {
      const text = JSON.stringify(example.ir)
      expect(text).not.toContain('rawJS')
      expect(text).toContain('"jt:game"')
      const workspace = new Blockly.Workspace()
      try {
        Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(example.ir), workspace)
        const tops = workspace.getTopBlocks(true).map((block) => block.type)
        expect(tops.filter((type) => type.startsWith('sz_frame_jt_'))).toHaveLength(3)
        const rebuilt = buildIRFromWorkspace(workspace)
        expect(compileStatements(behaviorStatements(rebuilt), 0)).toBe(
          compileStatements(behaviorStatements(example.ir), 0),
        )
      } finally {
        workspace.dispose()
      }
    })
  }
})
