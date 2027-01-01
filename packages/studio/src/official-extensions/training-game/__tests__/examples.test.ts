import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { loadExtensionExamples } from '#extensions'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { HTMLConnectionChecker } from '../../../blockly/htmlConnectionChecker'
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
    const loaded = await loadExtensionExamples(trainingGameExtension)
    expect(loaded).toHaveLength(trainingGameExtension.examples.count)
    expect(loaded.length).toBeGreaterThanOrEqual(6)
    expect(new Set(loaded.map((x) => x.cover)).size).toBe(loaded.length)
    for (const item of loaded) expect(item.cover).toMatch(/^data:image\/webp;base64,UklGR/)
  })

  for (const example of trainingGameExamples) {
    test(`${example.name}: lê sem código avançado, abre nas três áreas e volta igual`, () => {
      const text = JSON.stringify(example.ir)
      expect(text).not.toContain('rawJS')
      expect(text).toContain('"jt:game"')
      // O mesmo verificador de encaixe do editor de verdade (BlocklyPanel): sem ele, um bloco que
      // o editor recusa passaria aqui.
      const workspace = new Blockly.Workspace(
        new Blockly.Options({ plugins: { connectionChecker: HTMLConnectionChecker } }),
      )
      try {
        Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(example.ir), workspace)
        const tops = workspace.getTopBlocks(true).map((block) => block.type)
        expect(tops.filter((type) => type.startsWith('sz_frame_jt_'))).toHaveLength(3)
        // Nada ficou solto: todo bloco do Jogo de Treino está dentro de uma das três áreas.
        expect(tops.every((type) => type.startsWith('sz_frame_'))).toBe(true)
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
