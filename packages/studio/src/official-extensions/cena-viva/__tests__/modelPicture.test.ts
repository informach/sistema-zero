import { afterEach, describe, expect, test } from 'bun:test'
import type { ProjectAsset } from '../../../core/projectAssets'
import {
  miniaturasDosModelos,
  trocarDesenhoDasMiniaturasParaTestes,
} from '../../../three/modelThumbnails'
import { cenaAssetPicture } from '../assetPicture'
import { MOLDA_PIECE_ICON } from '../icons'
import { cenaActorPoseArt } from '../pills'

const nave = {
  id: 'a-nave',
  name: 'nave',
  kind: 'model3d',
  dataUrl: 'data:model/gltf-binary;base64,Z2xURg==',
} as ProjectAsset

afterEach(() => trocarDesenhoDasMiniaturasParaTestes(null))

describe('a peça do Molda na Cena Viva mostra a miniatura do modelo', () => {
  test('o ícone da peça enquanto desenha, depois a miniatura, com aviso a quem mostra', async () => {
    trocarDesenhoDasMiniaturasParaTestes(async () => 'data:image/png;base64,bWluaQ==')
    let avisos = 0
    const desligar = miniaturasDosModelos.aoFicarPronta(() => avisos++)
    expect(cenaAssetPicture(nave)).toBe(MOLDA_PIECE_ICON)
    await miniaturasDosModelos.pedir(nave)
    expect(avisos).toBe(1)
    expect(cenaAssetPicture(nave)).toBe('data:image/png;base64,bWluaQ==')
    // A figura do Trocar pose também usa a miniatura.
    expect(cenaActorPoseArt('nave', 1, [nave])).toContain('bWluaQ%3D%3D')
    desligar()
  })

  test('sem WebGL (o desenho não sai), fica o ícone da peça e ninguém é avisado', async () => {
    trocarDesenhoDasMiniaturasParaTestes(async () => null)
    let avisos = 0
    const desligar = miniaturasDosModelos.aoFicarPronta(() => avisos++)
    cenaAssetPicture(nave)
    await miniaturasDosModelos.pedir(nave)
    expect(avisos).toBe(0)
    expect(cenaAssetPicture(nave)).toBe(MOLDA_PIECE_ICON)
    expect(cenaActorPoseArt('nave', 1, [nave])).toBe(MOLDA_PIECE_ICON)
    desligar()
  })
})
