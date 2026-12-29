import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { game3dRules } from '../../../official-extensions/multiplayer/adapters/__fixtures__/game3d/rules'
import { pgzeroRules } from '../../../official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { labRaylibPresentation } from '../../../official-extensions/multiplayer/editorHost/labPython'
import {
  readPgzeroFramePresentation,
  readPygameFramePresentation,
  readRaylib2dFramePresentation,
  readRaylib3dFramePresentation,
} from './pgzeroFramePresentation'

function checked(raw: unknown): RulesArtifact {
  const result = validateRules(raw)
  if (!result.ok) throw new Error('Regras da fixture inválidas.')
  return result.value
}
const rules2d = checked(pgzeroRules('cooperative'))
const rules3d = checked(game3dRules('cooperative'))
const REFUSED = 'Confira a aparência e os controles desta partida antes de abrir o jogo.'

describe('apresentação do Raylib no quadro protegido: recusas primeiro', () => {
  test('cada extensão só aceita as regras da sua dimensão', () => {
    const two = labRaylibPresentation(rules2d)
    const three = labRaylibPresentation(rules3d)
    expect(() => readRaylib3dFramePresentation(two, rules2d)).toThrow(REFUSED)
    expect(() => readRaylib2dFramePresentation(three, rules3d)).toThrow(REFUSED)
    expect(() => readPygameFramePresentation(three, rules3d)).toThrow(REFUSED)
  })

  test('a marca de cenário não pode esconder itens 2D, jogadores, sensores ou objetos móveis', () => {
    function markAsScenery(rules: RulesArtifact, index: number) {
      expect(index).toBeGreaterThanOrEqual(0)
      const value = JSON.parse(labRaylibPresentation(rules))
      value.appearance[index] = { role: 'item', color: '#cbd5e1', scenery: true }
      return JSON.stringify(value)
    }
    const two = markAsScenery(
      rules2d,
      rules2d.entities.findIndex((item) => item.owner === 'world'),
    )
    for (const read of [
      readRaylib2dFramePresentation,
      readPgzeroFramePresentation,
      readPygameFramePresentation,
    ])
      expect(() => read(two, rules2d)).toThrow(REFUSED)
    for (const index of [
      rules3d.entities.findIndex((item) => item.owner === 'player'),
      rules3d.entities.findIndex((item) => item.physics.sensor),
      rules3d.entities.findIndex((item) => item.id === 'ball'),
    ]) {
      const three = markAsScenery(rules3d, index)
      expect(() => readRaylib3dFramePresentation(three, rules3d)).toThrow(REFUSED)
    }
  })

  test('imagem na aparência, três eixos no 2D e um marcador sem formato são recusados', () => {
    const base = JSON.parse(labRaylibPresentation(rules2d))
    const withImage = {
      ...base,
      appearance: [{ role: 'player', image: 'images/nave.png' }, ...base.appearance.slice(1)],
    }
    expect(() => readRaylib2dFramePresentation(JSON.stringify(withImage), rules2d)).toThrow(REFUSED)
    const threeAxes = {
      ...base,
      controls: { ...base.controls, movement: { ...base.controls.movement, axes: 3 } },
    }
    expect(() => readRaylib2dFramePresentation(JSON.stringify(threeAxes), rules2d)).toThrow(REFUSED)
    // A rampa convexa não tem formato de marcador: só passa como cenário que o jogo desenha.
    const three = JSON.parse(labRaylibPresentation(rules3d))
    const ramp = rules3d.entities.findIndex((entity) => entity.id === 'ramp')
    const visibleRamp = {
      ...three,
      appearance: three.appearance.map((item: object, index: number) =>
        index === ramp ? { role: 'item', color: '#cbd5e1' } : item,
      ),
    }
    expect(() => readRaylib3dFramePresentation(JSON.stringify(visibleRamp), rules3d)).toThrow(
      REFUSED,
    )
  })
})

describe('apresentação do Raylib no quadro protegido', () => {
  test('Raylib 2D: a mesma camada e os mesmos controles do pygame-ce', () => {
    const read = readRaylib2dFramePresentation(labRaylibPresentation(rules2d), rules2d)
    expect(read.appearance).toHaveLength(rules2d.entities.length)
    expect(read.appearance.every((item) => !('scenery' in item))).toBe(true)
    expect(read.controls.movement).toMatchObject({ action: 'move', axes: 2 })
  })

  test('Raylib 3D: o cenário sólido fica com o jogo, os sensores e o que se move na camada', () => {
    const read = readRaylib3dFramePresentation(labRaylibPresentation(rules3d), rules3d)
    const scenery = rules3d.entities
      .filter((_, index) => {
        const item = read.appearance[index]
        return item?.role === 'item' && item.scenery === true
      })
      .map((entity) => entity.id)
    expect(scenery).toEqual(['ground', 'wall', 'ramp'])
    expect(read.controls.movement).toMatchObject({ action: 'move', axes: 2, arity: 3 })
  })
})
