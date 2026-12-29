import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { pgzeroRules } from '../../../official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { readPgzeroFramePresentation, readPygameFramePresentation } from './pgzeroFramePresentation'

function rules(): RulesArtifact {
  const checked = validateRules(pgzeroRules('cooperative'))
  if (!checked.ok) throw new Error('Regras da nave inválidas.')
  return checked.value
}

function valid(compiled: RulesArtifact) {
  const movement = compiled.actions.find((action) => action.id === 'move')
  if (!movement) throw new Error('As regras da nave mudaram.')
  return {
    version: 1,
    appearance: compiled.entities.map((entity) =>
      entity.owner === 'player'
        ? { role: 'player' }
        : { role: 'item', color: '#fbbf24', pattern: 'solid' },
    ),
    palette: ['#38bdf8'],
    controls: {
      movement: { action: 'move', arity: movement.arguments.length, axes: 2 },
      buttons: ['turbo'],
      keys: { ' ': 'turbo' },
    },
  }
}

describe('apresentação do pygame-ce no quadro protegido', () => {
  test('a mesma camada e os mesmos controles do Pygame Zero passam inteiros', () => {
    const compiled = rules()
    const read = readPygameFramePresentation(JSON.stringify(valid(compiled)), compiled)
    expect(read.appearance).toHaveLength(compiled.entities.length)
    expect(read.controls.keys).toEqual({ ' ': 'turbo' })
  })

  test('imagem na aparência é recusada antes de abrir: a camada nunca recebe as imagens do jogo', () => {
    const compiled = rules()
    const base = valid(compiled)
    const player = compiled.entities.findIndex((entity) => entity.owner === 'player')
    const world = compiled.entities.findIndex((entity) => entity.owner !== 'player')
    for (const [index, change] of [
      [player, { role: 'player', image: 'images/nave.png' }],
      [world, { role: 'item', color: '#fbbf24', image: 'images/estrela.png' }],
    ] as const) {
      const appearance: unknown[] = [...base.appearance]
      appearance[index] = change
      const raw = JSON.stringify({ ...base, appearance })
      expect(() => readPygameFramePresentation(raw, compiled)).toThrow(
        'Confira a aparência e os controles desta partida antes de abrir o jogo.',
      )
      // A mesma apresentação continua valendo no Pygame Zero, onde a imagem existe.
      expect(readPgzeroFramePresentation(raw, compiled).appearance[index]).toMatchObject(change)
    }
  })

  test('teclas reservadas, ações fora das regras e regras 3D continuam recusadas', () => {
    const compiled = rules()
    const base = valid(compiled)
    for (const raw of [
      { ...base, controls: { ...base.controls, keys: { c: 'turbo' } } },
      { ...base, controls: { ...base.controls, buttons: ['voar'], keys: {} } },
      { ...base, appearance: base.appearance.slice(1) },
    ])
      expect(() => readPygameFramePresentation(JSON.stringify(raw), compiled)).toThrow()
    expect(() =>
      readPygameFramePresentation(JSON.stringify(base), {
        ...compiled,
        dimension: '3d',
      } as RulesArtifact),
    ).toThrow()
  })
})
