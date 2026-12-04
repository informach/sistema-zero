import { expect, test } from 'bun:test'
import vm from 'node:vm'
import { familyProject } from '../../../tests/multiplayer/fixtures'
import type { ProjectAsset } from '../../core/projectAssets'
import {
  createLocalMultiplayerExecution,
  type LocalMultiplayerExecution,
} from '../../official-extensions/multiplayer/bridge/localExecution'
import { compileMultiplayerProject } from '../../official-extensions/multiplayer/compiler'
import { qualifiedKernel } from '../../official-extensions/multiplayer/simulator/__tests__/kernel'
import { roomConfig } from '../../official-extensions/multiplayer/simulator/__tests__/scenarios'
import {
  type LocalRoomClient,
  openLocalRoom,
} from '../../official-extensions/multiplayer/simulator/roomClient'
import { simulatorControls } from '../../official-extensions/multiplayer/simulator/rulesControls'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { buildSavedGame2dMultiplayerDocument } from './multiplayerDocument'

test('saved document compilation preserves image metadata and owns the real worker execution until revocation', async () => {
  const sprite = {
    frameW: 1,
    frameH: 1,
    animations: [{ name: 'parado', from: 0, to: 0, fps: 8, loop: true }],
    hitbox: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
  }
  const image: ProjectAsset = {
    id: 'sprite',
    name: 'sprite',
    kind: 'image',
    source: 'upload',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1kAAAAASUVORK5CYII=',
    width: 1,
    height: 1,
    sprite,
  }
  const project = await prepareEditableStudioProject({
    ...familyProject('cooperative', 'game-2d'),
    assets: [image],
  })
  if (!project || project.programmingLanguage === 'python')
    throw new Error('The saved project fixture is invalid')
  expect(project.assets?.[0]?.sprite).toEqual(sprite)
  const original = JSON.stringify(project)
  const owner = new AbortController(),
    request = new AbortController()
  const captured: { room?: LocalRoomClient; execution?: LocalMultiplayerExecution } = {}
  try {
    const result = await buildSavedGame2dMultiplayerDocument(
      project,
      {
        parentOrigin: 'https://studio.example',
        transformScript: (source) => source,
        trustedScripts: [],
        multiplayer: {
          signal: request.signal,
          async prepare(snapshot, signal) {
            expect(snapshot).not.toBe(project)
            expect(snapshot).toMatchObject({ files: project.files, assets: project.assets })
            const kernel = await qualifiedKernel()
            const compiled = await compileMultiplayerProject(
              {
                project: snapshot,
                descriptor: {
                  engineId: 'game-2d',
                  language: 'javascript',
                  engineVersion: '1.0.0',
                  adapterVersion: '1.0.0',
                  engineHash: 'b'.repeat(64),
                  protocolVersion: 1,
                },
                kernelHash: kernel.hash,
                minimumPlayers: 2,
              },
              {
                pythonParser: {
                  parse: async () => {
                    throw new Error('No Python parser for a JavaScript project')
                  },
                },
              },
            )
            if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
            captured.room = await openLocalRoom(await roomConfig(compiled.rules), {
              createWorker: () =>
                new Worker(
                  new URL(
                    '../../official-extensions/multiplayer/simulator/room.worker.ts',
                    import.meta.url,
                  ).href,
                  { type: 'module' },
                ),
            })
            await captured.room.join(1)
            await captured.room.join(2)
            await captured.room.start()
            captured.execution = await createLocalMultiplayerExecution({
              room: captured.room,
              slot: 1,
              rules: compiled.rules,
              signal,
            })
            const controls = simulatorControls(compiled.rules)
            return {
              execution: captured.execution,
              declarationRules: compiled.declarationRules,
              appearance: compiled.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
              controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
            }
          },
        },
      },
      owner.signal,
      () => true,
      {},
    )
    if (!('document' in result)) throw new Error('The saved document was not built')
    expect(result.execution).toBe(captured.execution)
    const seed = [...result.document.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
      .map((match) => match[1] ?? '')
      .find((source) => source.includes("Object.defineProperty(window, '__SZGAME_ASSETS'"))
    if (!seed) throw new Error('The actual asset bridge script is missing')
    const target: { __SZGAME_ASSETS?: unknown; __SZGAME_ASSET_META?: unknown } = {}
    vm.runInNewContext(seed, { window: target })
    expect(target.__SZGAME_ASSETS).toEqual({ sprite: image.dataUrl })
    expect(target.__SZGAME_ASSET_META).toEqual({ sprite: { hitbox: sprite.hitbox, sprite } })
    owner.abort()
    expect(captured.execution?.signal.aborted).toBe(true)
    // The execution's own signal fence runs first and names owner cancellation 'disposed'.
    expect(await captured.execution?.closed).toBe('disposed')
    expect(JSON.stringify(project)).toBe(original)
    await captured.room?.step()
    expect(captured.room?.closed).toBe(false)
  } finally {
    owner.abort()
    request.abort()
    await captured.execution?.close('replaced')
    await captured.room?.dispose()
  }
}, 20000)
