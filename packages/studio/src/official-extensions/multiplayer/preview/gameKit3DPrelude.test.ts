/**
 * O cenário do Molda (`loadScene`/`sceneStart`) na prévia Multiplayer do Jogo 3D Avançado. No lote D
 * (passo 3) ele era recusado antes das telas; desde a MP-37 (28/12/2026) a colisão do cenário está
 * no kernel e o documento da partida leva o módulo das cenas: o runtime completo (o da criança que
 * usa o cenário) segue para a preparação normal, como o mesmo motor sem o cenário. A frase própria
 * fica só para um runtime que não é nenhuma das variantes aceitas.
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

test('MP-37: o cenário do Molda segue para a preparação normal, sem a recusa antes das telas', async () => {
  const withoutScene = await prepare('SZGameKit3D.nextLevel();')
  // Sem o cenário, o motor não cai na recusa (as regras 2D do exemplo param depois).
  expect(withoutScene).not.toBeNull()
  expect(withoutScene).not.toBe(GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal)
  // Com o cenário, o mesmo caminho: para no mesmo ponto que o motor sem o cenário.
  for (const js of [
    'SZGameKit3D.loadScene("ilha");',
    'SZGameKit3D.onEnterState("jogando", function () { SZGameKit3D.loadScene("ilha"); });',
  ])
    expect(await prepare(js)).toBe(withoutScene)
  // A frase própria não fala mais do cenário: ela é de um runtime fora das variantes aceitas.
  expect(GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal).not.toContain('cenário do Molda')
  expect(GAME_KIT_3D_PREVIEW_ENGINE.sceneRefusal).toContain('Seu projeto foi preservado.')
})
