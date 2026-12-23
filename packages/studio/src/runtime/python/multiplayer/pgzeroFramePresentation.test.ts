import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { pgzeroRules } from '../../../official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { readPgzeroFramePresentation } from './pgzeroFramePresentation'

function rules(): RulesArtifact {
  const checked = validateRules(pgzeroRules('cooperative'))
  if (!checked.ok) throw new Error('Regras do Pygame Zero inválidas.')
  return checked.value
}

/** Uma apresentação válida das regras da nave: nave de jogador, estrela e perigo. */
function valid(compiled: RulesArtifact) {
  const movement = compiled.actions.find((action) => action.id === 'move')
  const turbo = compiled.actions.find((action) => action.id === 'turbo')
  if (!movement || !turbo) throw new Error('As regras da nave mudaram.')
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

const refused = (raw: unknown, compiled: RulesArtifact) =>
  expect(() => readPgzeroFramePresentation(JSON.stringify(raw), compiled)).toThrow(
    'Confira a aparência e os controles desta partida antes de abrir o jogo.',
  )

describe('apresentação do Pygame Zero no quadro protegido', () => {
  test('a apresentação válida passa inteira', () => {
    const compiled = rules()
    const read = readPgzeroFramePresentation(JSON.stringify(valid(compiled)), compiled)
    expect(read.appearance).toHaveLength(compiled.entities.length)
    expect(read.controls.keys).toEqual({ ' ': 'turbo' })
  })

  test('texto que não é JSON, grande demais ou de regras 3D é recusado', () => {
    const compiled = rules()
    expect(() => readPgzeroFramePresentation('{', compiled)).toThrow()
    expect(() => readPgzeroFramePresentation({} as never, compiled)).toThrow()
    expect(() =>
      readPgzeroFramePresentation(JSON.stringify(valid(compiled)), {
        ...compiled,
        dimension: '3d',
      } as RulesArtifact),
    ).toThrow()
  })

  test('a aparência precisa de uma entrada por definição, e o papel de jogador só no personagem', () => {
    const compiled = rules()
    const base = valid(compiled)
    refused({ ...base, appearance: base.appearance.slice(1) }, compiled)
    const world = compiled.entities.findIndex((entity) => entity.owner !== 'player')
    const appearance = [...base.appearance]
    appearance[world] = { role: 'player' }
    refused({ ...base, appearance }, compiled)
  })

  test('cor, padrão, nome, imagem e campo que esconde ficam dentro do protocolo da camada', () => {
    const compiled = rules()
    const base = valid(compiled)
    const world = compiled.entities.findIndex((entity) => entity.owner !== 'player')
    const withItem = (item: Record<string, unknown>) => {
      const appearance: unknown[] = [...base.appearance]
      appearance[world] = { role: 'item', color: '#fbbf24', ...item }
      return { ...base, appearance }
    }
    refused(withItem({ color: 'amarelo' }), compiled)
    refused(withItem({ pattern: 'zigue' }), compiled)
    refused(withItem({ label: 'x'.repeat(25) }), compiled)
    refused(withItem({ label: 'quebra\nde linha' }), compiled)
    refused(withItem({ image: '../fora.png' }), compiled)
    refused(withItem({ image: 'images/nave.exe' }), compiled)
    refused(withItem({ hiddenField: 'field.nao_existe' }), compiled)
    refused(withItem({ extra: true }), compiled)
    // Paleta sem cor ou com cor fora do formato.
    refused({ ...base, palette: [] }, compiled)
    refused({ ...base, palette: ['azul'] }, compiled)
  })

  test('definição sem collider não tem tamanho na camada e é recusada antes de abrir', () => {
    const compiled = rules()
    const entities = compiled.entities.map((entity, index) =>
      index === 0 ? { ...entity, colliders: [] } : entity,
    )
    refused(valid(compiled), { ...compiled, entities } as RulesArtifact)
  })

  test('movimento, botões e teclas só com as ações das regras e fora das teclas reservadas', () => {
    const compiled = rules()
    const base = valid(compiled)
    const controls = base.controls
    // O movimento precisa ser a ação de movimento de dois eixos.
    refused(
      { ...base, controls: { ...controls, movement: { ...controls.movement, action: 'turbo' } } },
      compiled,
    )
    refused(
      { ...base, controls: { ...controls, movement: { ...controls.movement, axes: 3 } } },
      compiled,
    )
    // Botão com argumentos, desconhecido ou repetido.
    refused({ ...base, controls: { ...controls, buttons: ['move'] } }, compiled)
    refused({ ...base, controls: { ...controls, buttons: ['voar'] } }, compiled)
    refused({ ...base, controls: { ...controls, buttons: ['turbo', 'turbo'] } }, compiled)
    // Tecla de uma ação que não é botão, tecla do movimento, da câmera ou fora do protocolo.
    for (const key of ['ArrowLeft', 'w', 'a', 's', 'd', 'c', 'ç', 'E'])
      refused({ ...base, controls: { ...controls, keys: { [key]: 'turbo' } } }, compiled)
    refused({ ...base, controls: { ...controls, buttons: [], keys: { ' ': 'turbo' } } }, compiled)
    refused(
      { ...base, controls: { ...controls, keys: JSON.parse('{"__proto__":"turbo"}') } },
      compiled,
    )
  })
})
