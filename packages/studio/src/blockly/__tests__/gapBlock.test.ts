import { beforeAll, describe, expect, it } from 'bun:test'
import { evaluateProjectStructure } from '@sistemazero/core/learning'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { compileStatements } from '../../generators/js'
import { behaviorStatements, normalizeSZIR, SZIRV2Schema } from '../../ir'
import { trainingGameBlocks } from '../../official-extensions/training-game/blocks'
import { parseJS } from '../../parsers/js'
import { CORE_BLOCKLY_BLOCK_TYPES } from '../../state/projectValidation'
import { turnIntoGap } from '../authoring'
import { CORE_BLOCKS, registerExtensionBlocks } from '../blocks'
import { GAP_BLOCK_TYPE, GAP_MISSING_MESSAGE } from '../blocks/gap'
import { buildIRFromWorkspace } from '../buildIR'
import { applySemanticDiagnostics, type CollectedSemanticIssue } from '../semanticDiagnostics'
import { ensureBlocklyInitialized } from '../setup'
import { buildWorkspaceStateFromIR } from '../workspaceState'

/**
 * A lacuna "?" (`sz_gap`): bloco do núcleo, fora da paleta, que a professora deixa num soquete.
 * Prova que ela é aceita no projeto salvo, vira `null` na IR (o programa roda, mas não é resposta
 * válida), aparece nos Problemas, sobrevive à Ponte e não conta como bloco usado num objetivo.
 */
beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(trainingGameBlocks)
})

const RULE_GAME = `SZTreino.jogo({
  visual: function () {
    SZTreino.nome("Grupos");
  },
  regra: function () {
    SZTreino.sortear("grupos", 2, 5);
    SZTreino.sortear("itens", 2, 6);
    SZTreino.certa(SZTreino.conta("grupos", "*", "itens"));
  },
  rodadas: function () {
    SZTreino.rodadas(10);
  },
});`

function workspaceFromCode(code: string): Blockly.Workspace {
  const ir = SZIRV2Schema.parse(
    normalizeSZIR({
      html: [],
      css: [],
      js: parseJS(code),
      extensions: [{ extensionId: 'jogo-de-treino' }],
    }),
  )
  const workspace = new Blockly.Workspace()
  Blockly.serialization.workspaces.load(buildWorkspaceStateFromIR(ir), workspace)
  return workspace
}

const codeOf = (workspace: Blockly.Workspace) =>
  compileStatements(behaviorStatements(buildIRFromWorkspace(workspace)), 0)

describe('lacuna "?"', () => {
  it('é bloco do núcleo, fica fora da paleta e o projeto salvo a aceita', () => {
    const definition = CORE_BLOCKS.find((block) => block.type === GAP_BLOCK_TYPE)
    expect(definition?.hidden).toBe(true)
    expect(definition?.output).toBe('JSValue')
    expect(CORE_BLOCKLY_BLOCK_TYPES.has(GAP_BLOCK_TYPE)).toBe(true)
    expect(Blockly.Blocks[GAP_BLOCK_TYPE]).toBeDefined()
    const workspace = new Blockly.Workspace()
    const gap = workspace.newBlock(GAP_BLOCK_TYPE)
    // O "?" largo: o rótulo guarda os espaços (a mensagem do Blockly os aparava).
    expect(gap.inputList[0]?.fieldRow[0]?.getValue()).toBe('      ?      ')
    workspace.dispose()
  })

  it('vira null na IR, aparece nos Problemas e a Ponte devolve o mesmo código', () => {
    const workspace = workspaceFromCode(RULE_GAME)
    try {
      const calc = workspace.getBlocksByType('sz_jt_calc', false)[0] as Blockly.Block
      expect(turnIntoGap(calc)).toBe(true)
      const answer = workspace.getBlocksByType('sz_jt_answer', false)[0] as Blockly.Block
      expect(answer.getInputTargetBlock('VALUE')?.type).toBe(GAP_BLOCK_TYPE)

      // IR: `null`, o "nada" que já existe (nunca é resposta certa).
      const ir = buildIRFromWorkspace(workspace)
      expect(JSON.stringify(ir)).toContain('"method":"certa","args":[{"type":"null"')
      const code = codeOf(workspace)
      expect(code).toContain('SZTreino.certa(null);')

      // Problemas: a frase vai para o bloco que tem o soquete; o programa continua válido.
      let issues: CollectedSemanticIssue[] = []
      const valid = applySemanticDiagnostics(workspace, ir, (list) => {
        issues = list
      })
      expect(valid).toBe(true)
      expect(issues).toContainEqual({ blockId: answer.id, message: GAP_MISSING_MESSAGE })
      expect(GAP_MISSING_MESSAGE).toBe('Falta encaixar um bloco no espaço com ?')

      // Ponte: código → blocos → código é estável (o null volta como o bloco "nada").
      const again = workspaceFromCode(code)
      try {
        expect(codeOf(again)).toBe(code)
        expect(compileStatements(parseJS(code), 0)).toBe(code)
      } finally {
        again.dispose()
      }

      // Encaixar um bloco de verdade tira o aviso.
      const numero = workspace.newBlock('sz_val_number')
      numero.setFieldValue(10, 'NUM')
      answer.getInput('VALUE')?.connection?.connect(numero.outputConnection as Blockly.Connection)
      applySemanticDiagnostics(workspace, buildIRFromWorkspace(workspace), (list) => {
        issues = list
      })
      expect(issues.some((issue) => issue.message === GAP_MISSING_MESSAGE)).toBe(false)
      expect(codeOf(workspace)).toContain('SZTreino.certa(10);')
    } finally {
      workspace.dispose()
    }
  })

  it('a conferência "usou o bloco" não conta a lacuna', () => {
    const project = (shadow: Record<string, unknown>) => ({
      blocksState: {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'sz_frame_start',
              inputs: {
                CHILDREN: {
                  block: {
                    type: 'sz_js_console_log_value',
                    inputs: { VALUE: { shadow } },
                  },
                },
              },
            },
          ],
        },
      },
    })
    const withNumber = project({ type: 'sz_val_number', fields: { NUM: 5 } })
    const withGap = project({ type: GAP_BLOCK_TYPE })
    const values = new Set(['sz_val_number'])
    const usesNumber = { type: 'usesBlock', blockType: 'sz_val_number' } as const
    const logsFive = {
      type: 'usesBlock',
      blockType: 'sz_js_console_log_value',
      inputs: { VALUE: 5 },
    } as const
    // O caso de controle: com o número no soquete, as duas regras passam.
    expect(evaluateProjectStructure(usesNumber, withNumber, values)).toBe(true)
    expect(evaluateProjectStructure(logsFive, withNumber, values)).toBe(true)
    // Com a lacuna, nenhuma passa: o "?" não é bloco usado nem valor.
    expect(evaluateProjectStructure(usesNumber, withGap, values)).toBe(false)
    expect(evaluateProjectStructure(logsFive, withGap, values)).toBe(false)
    // Mesmo se o catálogo de valores a listasse, ela só "contaria" como ela mesma.
    const withGapListed = new Set([...values, GAP_BLOCK_TYPE])
    expect(evaluateProjectStructure(usesNumber, withGap, withGapListed)).toBe(false)
  })
})
