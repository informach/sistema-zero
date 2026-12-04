import { expect, test } from 'bun:test'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import { extensionBootstrapContext } from '../../../extensions/runtime'
import { readPreviewPrelude } from '../../../preview/executionPrelude'
import {
  buildJavaScriptClassicDocument,
  loadJavaScriptClassicResources,
} from '../../../runtime/javascript/classicDocument'
import { DEFAULT_GAME_UI_FONT } from '../../gameUiFonts/catalog'
import { simulatorControls } from '../simulator/rulesControls'
import { prepareGame2dMultiplayerResources } from './game2dPrelude'

async function fixture() {
  const data = await authoringFixture()
  const ids = ['game-2d', 'multiplayer']
  const resources = await loadJavaScriptClassicResources(
    ids,
    DEFAULT_GAME_UI_FONT,
    extensionBootstrapContext({ js: 'SZGame2D.setupStage(480,360);' }),
  )
  const controls = simulatorControls(data.rules)
  return {
    ...data,
    resources,
    ids,
    configuration: {
      parentOrigin: 'https://studio.example',
      rules: data.rules,
      declarationRules: data.rules,
      context: data.context,
      initial: data.initial,
      appearance: data.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
      controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
    },
  }
}

test('a receita clássica recebe SDK e motor oficiais sem duplicar runtimes nem embrulhar o programa', async () => {
  const data = await fixture()
  try {
    const resources = prepareGame2dMultiplayerResources(
      data.resources,
      data.ids,
      data.configuration,
    )
    if (!resources.executionPrelude) throw new Error('O início oficial não foi preparado')
    const source = readPreviewPrelude(resources.executionPrelude)
    expect(new Bun.Transpiler({ loader: 'js' }).scan(source).imports).toHaveLength(0)
    expect(data.resources.extensionScripts).toHaveLength(2)
    expect(resources.extensionScripts).toHaveLength(0)
    const code = 'function GLOBAL_AUTHOR_FUNCTION(){return 7;} window.MAIN_AUTHOR_SCRIPT=true;'
    const document = buildJavaScriptClassicDocument({
      html: '<body></body>',
      css: '',
      js: code,
      resources,
    })
    const scripts = [...document.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(
      (script) => Buffer.from(script[1] ?? '', 'base64').toString('utf8'),
    )
    expect(scripts.filter((script) => script === source)).toHaveLength(1)
    expect(
      scripts.some(
        (script) =>
          script.includes('GLOBAL_AUTHOR_FUNCTION') && !script.includes('__szInstallMultiplayer'),
      ),
    ).toBe(true)
    expect(document).not.toContain('type="module"')
  } finally {
    data.dispose()
  }
})

test('nenhuma confirmação de outra sala ou participação é embutida no documento', async () => {
  const data = await fixture()
  try {
    expect(() =>
      prepareGame2dMultiplayerResources(data.resources, data.ids, {
        ...data.configuration,
        context: { ...data.context, simulationId: crypto.randomUUID() },
      }),
    ).toThrow()
    expect(() =>
      prepareGame2dMultiplayerResources(data.resources, data.ids, {
        ...data.configuration,
        context: { ...data.context, playerSlot: 2 },
      }),
    ).toThrow()
  } finally {
    data.dispose()
  }
})

test('trocar a ordem dos ids sem trocar os runtimes ou acrescentar um motor não produz documento', async () => {
  const data = await fixture()
  try {
    expect(() =>
      prepareGame2dMultiplayerResources(
        data.resources,
        [...data.ids].reverse(),
        data.configuration,
      ),
    ).toThrow()
    expect(() =>
      prepareGame2dMultiplayerResources(
        data.resources,
        [...data.ids, 'game-3d'],
        data.configuration,
      ),
    ).toThrow()
  } finally {
    data.dispose()
  }
})
