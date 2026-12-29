import { describe, expect, it } from 'bun:test'
import { buildWorkspaceStateFromIR } from '../blockly/workspaceState'
import { cenaVivaStarterIR } from '../official-extensions/cena-viva/starter'
import {
  isJavaScriptCreationSelectionOffered,
  isJavaScriptExtensionOffered,
  javaScriptExtensionPresentationGroups,
  type StudioExtensionPresentation,
} from './extension-presentation'
import { disallowedProjectExtensions } from './project-access'
import { unavailableJavaScriptStarterBlocks } from './starter-blocks'

const emptyOffer: StudioExtensionPresentation = {
  offeredIds: [],
  initialIds: [],
  detail: 'initial',
}

describe('JavaScript offer is separate from project authority', () => {
  it('keeps the legacy offer when absent, and treats an explicit empty offer as empty', () => {
    const candidates = ['cena-viva', 'game-2d', 'game-3d']
    expect(javaScriptExtensionPresentationGroups(candidates)).toEqual({
      offeredIds: candidates,
      initialIds: candidates,
      additionalIds: [],
      allIds: candidates,
    })
    expect(javaScriptExtensionPresentationGroups(candidates, emptyOffer)).toEqual({
      offeredIds: [],
      initialIds: [],
      additionalIds: [],
      allIds: [],
    })
    expect(isJavaScriptExtensionOffered('game-3d', candidates, emptyOffer)).toBe(false)
  })

  it('preserves an authorized old project outside the new offer without restoring denied rights', () => {
    const project = { installedExtensions: [{ id: 'game-3d', version: '1.0.0', installedAt: 1 }] }
    const before = JSON.stringify(project)
    const candidates = ['cena-viva', 'game-3d']
    expect(javaScriptExtensionPresentationGroups(candidates, emptyOffer, ['game-3d'])).toEqual({
      offeredIds: [],
      initialIds: ['game-3d'],
      additionalIds: [],
      allIds: ['game-3d'],
    })
    expect(disallowedProjectExtensions(project, candidates)).toEqual([])
    expect(disallowedProjectExtensions(project, ['cena-viva'])).toEqual(['game-3d'])
    expect(JSON.stringify(project)).toBe(before)
  })

  it('caps initial choices at two, intersects candidates and keeps additional choices opt-in', () => {
    const presentation: StudioExtensionPresentation = {
      offeredIds: ['game-2d', 'game-3d', 'game-2d-advanced', 'not-authorized'],
      initialIds: ['game-2d', 'game-3d', 'game-2d-advanced'],
      detail: 'initial',
    }
    const groups = javaScriptExtensionPresentationGroups(
      ['game-2d', 'game-3d', 'game-2d-advanced'],
      presentation,
    )
    expect(groups.initialIds).toEqual(['game-2d', 'game-3d'])
    expect(groups.additionalIds).toEqual(['game-2d-advanced'])
    expect(groups.allIds).not.toContain('not-authorized')
    expect(
      javaScriptExtensionPresentationGroups(['game-2d', 'game-3d', 'game-2d-advanced'], {
        ...presentation,
        detail: 'expanded',
      }),
    ).toEqual(groups)
    expect(isJavaScriptExtensionOffered('game-2d', [], presentation)).toBe(false)
  })

  it('a new choice installs one engine, while an empty classic project is still possible', () => {
    const ids = ['game-2d', 'game-2d-advanced']
    const presentation: StudioExtensionPresentation = {
      offeredIds: ids,
      initialIds: ['game-2d-advanced'],
      detail: 'expanded',
    }
    expect(isJavaScriptCreationSelectionOffered(['game-2d-advanced'], ids, presentation)).toBe(true)
    expect(isJavaScriptCreationSelectionOffered(ids, ids, presentation)).toBe(false)
    expect(isJavaScriptCreationSelectionOffered(['game-3d'], ids, presentation)).toBe(false)
    expect(isJavaScriptCreationSelectionOffered([], ids, emptyOffer)).toBe(true)
  })
})

describe('new model block grants', () => {
  const model = {
    // Stage metadata is data, not a Blockly type or a course requirement.
    szCenaViva: { type: 'saved-stage-data' },
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'sz_frame_start',
          inputs: {
            CHILDREN: {
              block: {
                type: 'sz_g2d_create_sprite',
                inputs: { X: { shadow: { type: 'sz_val_number', fields: { NUM: 100 } } } },
                next: { block: { type: 'sz_g2d_move_toward' } },
              },
            },
          },
        },
      ],
    },
  }

  it('one granted extension block does not unlock the remaining program in a model', () => {
    expect(unavailableJavaScriptStarterBlocks(model, ['sz_g2d_create_sprite'])).toEqual([
      'sz_g2d_move_toward',
    ])
    expect(
      unavailableJavaScriptStarterBlocks(model, ['sz_g2d_create_sprite', 'sz_g2d_move_toward']),
    ).toEqual([])
    expect(unavailableJavaScriptStarterBlocks(model, [])).toEqual([
      'sz_g2d_create_sprite',
      'sz_g2d_move_toward',
    ])
    expect(unavailableJavaScriptStarterBlocks(model, undefined)).toEqual([])
  })

  it('a real value expression or a fake factory shadow still needs its own grant', () => {
    const expression = {
      blocks: {
        blocks: [
          {
            type: 'sz_g2d_create_sprite',
            inputs: {
              X: { block: { type: 'sz_val_number', fields: { NUM: 5 } } },
              Y: { shadow: { type: 'sz_val_compare' } },
            },
          },
        ],
      },
    }
    expect(unavailableJavaScriptStarterBlocks(expression, ['sz_g2d_create_sprite'])).toEqual([
      'sz_val_number',
      'sz_val_compare',
    ])
  })

  it('extension hats are commands, and unknown block IDs cannot be granted by a model', () => {
    const state = {
      blocks: {
        blocks: [
          {
            type: 'sz_frame_cv_comecar',
            next: {
              block: { type: 'sz_unknown_future' },
            },
          },
        ],
      },
    }
    expect(unavailableJavaScriptStarterBlocks(state, ['sz_unknown_future'])).toEqual([
      'sz_frame_cv_comecar',
      'sz_unknown_future',
    ])
  })

  it('both actual Cena Viva starters contain a stage and actor without injecting unearned programs', () => {
    for (const palco of ['2d', '3d'] as const) {
      const state = buildWorkspaceStateFromIR(cenaVivaStarterIR(palco))
      expect(state.blocks.blocks).toEqual([])
      expect(unavailableJavaScriptStarterBlocks(state, [])).toEqual([])
      expect(JSON.stringify(state)).toContain(palco)
    }
  })
})
