import { expect, test } from 'bun:test'
import { isDeviceQualificationKey } from '../src/editorial'
import {
  liveOnsiteQualificationIssue,
  liveQualificationMatrix,
  liveToolsOfBlocks,
} from '../src/live'

test('só as ferramentas usadas pelo curso precisam do tablet', () => {
  const tools = liveToolsOfBlocks(['video', 'studio', 'quiz', 'pinta'])
  expect(tools).toEqual(['studio', 'pinta'])
  const none = liveQualificationMatrix(tools, [])
  expect(liveOnsiteQualificationIssue(none)).toContain('Estúdio, Pinta')
  const partial = liveQualificationMatrix(tools, ['tablet_estudio'])
  expect(liveOnsiteQualificationIssue(partial)).toContain('Pinta')
  expect(liveOnsiteQualificationIssue(partial)).not.toContain('Estúdio')
  const full = liveQualificationMatrix(tools, ['tablet_estudio', 'tablet_pinta'])
  expect(liveOnsiteQualificationIssue(full)).toBeNull()
  expect(full.molda).toEqual({ used: false, tablet: false })
  // Curso sem ferramenta não precisa de nada.
  expect(liveOnsiteQualificationIssue(liveQualificationMatrix([], []))).toBeNull()
})

test('as conferências de aparelho são do curso, fora da lista da publicação', () => {
  expect(isDeviceQualificationKey('curso', 'tablet_molda')).toBe(true)
  expect(isDeviceQualificationKey('curso', 'testado_celular')).toBe(false)
  expect(isDeviceQualificationKey('atividade', 'tablet_molda')).toBe(false)
})
