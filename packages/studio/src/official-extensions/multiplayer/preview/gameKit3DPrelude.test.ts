/**
 * MP-37: o cenário do Molda (`loadScene`/`sceneStart`) no Jogo 3D Avançado ainda não entra na
 * partida (o kernel não tem o terreno do Molda, lote D do passo 3). A recusa vem antes de abrir as
 * telas, com a frase própria, e o projeto continua como está. O mesmo motor sem o cenário segue
 * para a preparação normal.
 */
import { expect, test } from 'bun:test'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import { extensionBootstrapContext } from '../../../extensions/runtime'
import { loadJavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import { DEFAULT_GAME_UI_FONT } from '../../gameUiFonts/catalog'
import { simulatorControls } from '../simulator/rulesControls'
import {
  GAME_KIT_3D_PREVIEW_ENGINE,
  prepareGameKit3DMultiplayerResources,
} from './gameKit3DPrelude'

async function prepare(js: string) {
  const data = await authoringFixture()
  const ids = ['game-3d-advanced', 'multiplayer']
  const resources = await loadJavaScriptClassicResources(
    ids,
    DEFAULT_GAME_UI_FONT,
    extensionBootstrapContext({ js }),
  )
  const controls = simulatorControls(data.rules)
  try {
    prepareGameKit3DMultiplayerResources(resources, ids, {
      parentOrigin: 'https://studio.example',
      rules: data.rules,
      declarationRules: data.rules,
      context: data.context,
      initial: data.initial,
      appearance: data.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
      controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
    } as never)
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  } finally {
    data.dispose()
  }
}

test('o cenário do Molda na partida é recusado antes das telas, com a frase própria', async () => {
  expect(GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal).toContain('cenário do Molda')
  for (const js of [
    'SZGameKit3D.loadScene("ilha");',
    'SZGameKit3D.onEnterState("jogando", function () { SZGameKit3D.loadScene("ilha"); });',
  ])
    expect(await prepare(js)).toBe(GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal)
  // Sem o cenário, o motor não cai na recusa do Molda (as regras 2D do exemplo param depois).
  expect(await prepare('SZGameKit3D.nextLevel();')).not.toBe(
    GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal,
  )
})
