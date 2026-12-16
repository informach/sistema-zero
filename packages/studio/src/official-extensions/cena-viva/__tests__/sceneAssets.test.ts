import { describe, expect, it } from 'bun:test'
import { actorPickerOptions } from '../../../blockly/fields/actorPickerSources'
import type { ProjectAsset } from '../../../core/projectAssets'
import { isCenaSceneAsset } from '../assetPicture'
import { CENA_ACTOR_SOURCE, CENA_SCENE_SOURCE } from '../blocks'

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
