import { describe, expect, test } from 'bun:test'
import { PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { GAME_3D_ADVANCED_SOLO_SCRIPT } from './__fixtures__/game3dAdvanced/project'
import {
  ADVANCED_KIND,
  compileGame3dAdvancedRules,
  game3dAdvancedRules,
} from './__fixtures__/game3dAdvanced/rules'
import { fitMoldToShape, GAME_3D_ADVANCED_PRESENTATION } from './game3dAdvancedPresentation'
import { game3dReplicaShapes } from './game3dPresentation'

describe('apresentação do Jogo 3D Avançado: unidades, eixos e encaixe do molde', () => {
  test('descritor: 1 bloco por unidade, y para cima, origem no centro do mundo', () => {
    expect(GAME_3D_ADVANCED_PRESENTATION).toEqual({
      engineId: 'game-3d-advanced',
      dimension: '3d',
      unitsPerKernelUnit: 1,
      verticalAxis: 'y-up',
      origin: 'world-origin',
    })
    expect(Object.isFrozen(GAME_3D_ADVANCED_PRESENTATION)).toBe(true)
  })

  test('o molde encaixa na caixa do collider: escala por eixo e centro no centro dela', () => {
    const shapes = game3dReplicaShapes(game3dAdvancedRules('cooperative'))
    const hero = shapes[ADVANCED_KIND.hero]!
    // Molde de pé (origem nos pés): 0,8 × 1,85 × 0,8, centro em y = 0,925.
    const fit = fitMoldToShape({ min: [-0.4, 0, -0.4], max: [0.4, 1.85, 0.4] }, hero)
    expect(fit.scale[0]).toBeCloseTo(0.7 / 0.8, 12)
    expect(fit.scale[1]).toBeCloseTo(1.5 / 1.85, 12)
    // O centro da caixa do molde vai ao centro da cápsula (a origem da entidade no kernel).
    expect(fit.offset[1] + fit.scale[1] * 0.925).toBeCloseTo(hero.center[1], 12)
    // Um molde achatado (um plano) não divide por zero.
    const flat = fitMoldToShape(
      { min: [-1, 0, -1], max: [1, 0, 1] },
      shapes[ADVANCED_KIND.platform]!,
    )
    expect(flat.scale.every(Number.isFinite)).toBe(true)
  })

  test('forma inválida é recusada', () => {
    const broken = { definitionId: 'x', parts: [], center: [0, 0, 0], size: [0, 1, 1] } as const
    expect(() => fitMoldToShape({ min: [0, 0, 0], max: [1, 1, 1] }, broken)).toThrow(
      PresentationError,
    )
  })

  test('o tamanho é artefato das regras: moldes e modelos da criança não mudam o hash; o collider muda a forma', async () => {
    const kernel = await qualifiedKernel()
    const a = await compileGame3dAdvancedRules('competitive-action', kernel.hash)
    // Outro projeto individual: herói muito maior e sem modelo; moeda de outro arquivo.
    const other = GAME_3D_ADVANCED_SOLO_SCRIPT.replace(
      "model: 'heroi', color: '#f97316', w: 0.8, h: 1.4",
      "color: '#000000', w: 3, h: 5",
    ).replace("model: 'moeda'", "model: 'outra'")
    expect(other).not.toBe(GAME_3D_ADVANCED_SOLO_SCRIPT)
    const b = await compileGame3dAdvancedRules('competitive-action', kernel.hash, other)
    expect(a.manifest.rulesHash).toBe(b.manifest.rulesHash)
    const changed = game3dAdvancedRules('competitive-action') as {
      assets: { id: string; radius?: number }[]
    }
    const bullet = changed.assets.find((asset) => asset.id === 'bullet-shape')!
    expect(game3dReplicaShapes(changed)[ADVANCED_KIND.bullet]!.size).toEqual([0.4, 0.4, 0.4])
    bullet.radius = 0.3
    expect(game3dReplicaShapes(changed)[ADVANCED_KIND.bullet]!.size).toEqual([0.6, 0.6, 0.6])
  })
})
