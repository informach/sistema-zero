import { expect, test } from 'bun:test'
import { MULTIPLAYER_OPERATIONS } from '@sistemazero/core/multiplayer'
import { presentationSource } from '../../e2e/fixtures/multiplayer-editor-four/presentationSource'
import { semanticSource } from '../../e2e/fixtures/multiplayer-editor-four/semanticProject'
import { registerExtensionBlocks } from '../../src/blockly/blocks'
import { gameTwoDBlocks } from '../../src/official-extensions/game-2d/blocks'
import {
  compileScript,
  generateScript,
  irThroughBlocks,
  parseScript,
  rulesBytesOf,
  setupBlockly,
  withComposition,
} from '../../src/official-extensions/multiplayer/__tests__/harness'

setupBlockly()
registerExtensionBlocks(gameTwoDBlocks)

for (const mode of ['cooperative', 'turn-based'] as const)
  test(`${mode}: the executed author program preserves compiled rules through Bridge and real Blocks`, async () => {
    const source = semanticSource(mode) + presentationSource
    const initial = await compileScript(source, 'game-2d')
    if (!initial.ok) throw new Error(JSON.stringify(initial.diagnostics))
    if (mode === 'turn-based') {
      const operations = new Set<string | null>(
        initial.sourceMap.map((location) => location.blockId),
      )
      for (const operation of Object.keys(MULTIPLAYER_OPERATIONS))
        expect(operations.has(`multiplayer_${operation}`)).toBe(true)
    }
    const expected = await rulesBytesOf(source, 'game-2d')
    const bridge = withComposition(parseScript(source), 'game-2d')
    const bridgeText = generateScript(bridge)
    expect(await rulesBytesOf(bridgeText, 'game-2d')).toEqual(expected)
    const blocksText = generateScript(irThroughBlocks(bridge, 'game-2d'))
    expect(await rulesBytesOf(blocksText, 'game-2d', 'blocks')).toEqual(expected)
    // Native loop keys are derived from workspace block IDs. This proof compares authority
    // bytes, not presentation formatting or regenerated workspace identities.
    const reopened = generateScript(withComposition(parseScript(blocksText), 'game-2d'))
    expect(await rulesBytesOf(reopened, 'game-2d')).toEqual(expected)
  })
