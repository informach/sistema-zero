import { expect, test } from 'bun:test'
import { cleanDrawingTitle, drawingTitle, drawingTitleField, fileNameOfTitle } from './freeName'

test('o nome livre guarda o arquivo sozinho, sem acento', () => {
  expect(fileNameOfTitle('Gato herói')).toBe('gato-heroi')
  expect(fileNameOfTitle('★')).toBe('desenho')
  expect(cleanDrawingTitle('  Gato \n herói  ')).toBe('Gato herói')
  expect(cleanDrawingTitle('   ')).toBeNull()
  expect(cleanDrawingTitle(12)).toBeNull()
})

test('o livre vale enquanto combina com o arquivo, com o número da galeria', () => {
  expect(drawingTitle({ name: 'gato-heroi', title: 'Gato herói' })).toBe('Gato herói')
  expect(drawingTitle({ name: 'gato-heroi-2', title: 'Gato herói' })).toBe('Gato herói 2')
  // Renomeado por outra tela: o livre velho some.
  expect(drawingTitle({ name: 'nave', title: 'Gato herói' })).toBe('Nave')
  expect(drawingTitleField('Gato herói', 'nave')).toEqual({})
  expect(drawingTitleField('Gato herói', 'gato-heroi')).toEqual({ title: 'Gato herói' })
})
