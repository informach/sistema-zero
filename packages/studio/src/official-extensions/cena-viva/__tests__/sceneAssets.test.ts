import { beforeAll, describe, expect, it } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { setExtensionWorkspaceData } from '../../../blockly/extensionWorkspaceData'
import { actorPickerOptions } from '../../../blockly/fields/actorPickerSources'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import type { ProjectAsset } from '../../../core/projectAssets'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { isCenaSceneAsset } from '../assetPicture'
import { CENA_ACTOR_SOURCE, CENA_SCENE_SOURCE, cenaVivaBlocks } from '../blocks'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

const PNG = 'data:image/png;base64,AAAA'
const image = (name: string, extra: Partial<ProjectAsset> = {}): ProjectAsset => ({
  id: name,
  name,
  kind: 'image',
  source: 'upload',
  dataUrl: PNG,
  ...extra,
})

/** O + dos Cenários (16/12/2026): um fundo do projeto é cenário nos blocos, não personagem. */
describe('cenários do projeto nos menus dos blocos', () => {
  const assets = [
    image('heroi'),
    image('castelo', { background: true }),
    image('mapa', { scene: { version: 1 } as never }),
  ]

  it('recupera Onde? do Pensa antigo na lista de cenários sem confundir um personagem de mesmo nome', () => {
    const legacy = [image('meu-cenario'), image('meu-desenho')]
    const options = (source: string) =>
      actorPickerOptions(source, { workspace: null, assets: legacy }).map((option) => option.value)
    expect(options(CENA_SCENE_SOURCE)).toContain('meu-cenario')
    expect(options(CENA_ACTOR_SOURCE)).not.toContain('meu-cenario')
    expect(options(CENA_ACTOR_SOURCE)).toContain('meu-desenho')
    expect(isCenaSceneAsset(image('meu-cenario', { id: 'importado' }))).toBe(false)
  })

  it('isCenaSceneAsset: o do Pinta Cenários e o fundo; nada de som', () => {
    expect(assets.map(isCenaSceneAsset)).toEqual([false, true, true])
    expect(
      isCenaSceneAsset({
        id: 's',
        name: 's',
        kind: 'audio',
        source: 'upload',
        dataUrl: 'data:audio/webm;base64,',
      }),
    ).toBe(false)
  })

  it('o fundo aparece no menu do cenário e fica fora do menu de quem faz', () => {
    const scenes = actorPickerOptions(CENA_SCENE_SOURCE, { workspace: null, assets }).map(
      (option) => option.value,
    )
    const actors = actorPickerOptions(CENA_ACTOR_SOURCE, { workspace: null, assets }).map(
      (option) => option.value,
    )
    expect(scenes).toContain('castelo')
    expect(scenes).toContain('mapa')
    expect(scenes).not.toContain('heroi')
    expect(actors).toContain('heroi')
    expect(actors).not.toContain('castelo')
    expect(actors).not.toContain('mapa')
  })
})

/** O cenário tirado da fileira do palco (17/12/2026) sai do menu dos blocos, menos onde já está. */
describe('cenários tirados da fileira', () => {
  it('somem do menu de cenário; o bloco que já usa um deles o mantém', () => {
    const workspace = new Blockly.Workspace()
    try {
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, {
        palco: '2d',
        inicio: 'pronta:praia',
        casas: [],
        fora: ['pronta:noite', 'castelo'],
      })
      const assets = [image('castelo', { background: true }), image('lua', { background: true })]
      const menu = (current?: string) =>
        actorPickerOptions(CENA_SCENE_SOURCE, {
          workspace,
          assets,
          ...(current ? { current } : {}),
        }).map((option) => option.value)
      expect(menu()).toEqual(['pronta:praia', 'pronta:floresta', 'pronta:lagoa', 'lua'])
      expect(menu('pronta:noite')).toContain('pronta:noite')
      expect(menu('pronta:noite')).not.toContain('castelo')
    } finally {
      workspace.dispose()
    }
  })
})
