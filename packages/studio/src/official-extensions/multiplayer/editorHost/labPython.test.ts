import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../../tests/multiplayer/fixtures'
import { readTurtleFramePresentation } from '../../../runtime/python/multiplayer/turtleFramePresentation'
import { LabProblem } from './labInputs'
import { labTurtleDescriptor, labTurtlePresentation } from './labPython'

function rules(): RulesArtifact {
  const checked = validateRules(familyRules('cooperative', 'game-2d'))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

describe('laboratório do Multiplayer: Turtle', () => {
  test('a apresentação sai das regras e passa na mesma conferência do quadro protegido', () => {
    const compiled = rules()
    const presentation = readTurtleFramePresentation(labTurtlePresentation(compiled), compiled)
    expect(presentation.appearance).toHaveLength(compiled.entities.length)
    compiled.entities.forEach((entity, index) => {
      const item = presentation.appearance[index]!
      expect(item.role).toBe(entity.owner === 'player' ? 'turtle' : 'marker')
    })
    expect(presentation.drawingBudget).toBe(0)
    // Movimento pela ação do painel; as ações sem argumento em Espaço e E.
    expect(presentation.controls.movement?.axes).toBe(2)
    for (const [key, action] of Object.entries(presentation.controls.keys)) {
      expect([' ', 'e']).toContain(key)
      expect(presentation.controls.buttons).toContain(action)
    }
  })

  test('o descritor é o da distribuição Python do projeto; sem distribuição, recusa', () => {
    const manifest = 'a'.repeat(64)
    expect(labTurtleDescriptor('1.2.0', manifest)).toEqual({
      engineId: 'python-turtle',
      language: 'python',
      engineVersion: '1.2.0',
      adapterVersion: expect.any(String),
      engineHash: manifest,
      protocolVersion: 1,
    })
    expect(() => labTurtleDescriptor('1.2.0', '')).toThrow(LabProblem)
    expect(() => labTurtleDescriptor('1.2.0', 'A'.repeat(64))).toThrow(LabProblem)
  })
})
