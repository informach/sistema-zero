import { expect, test } from 'bun:test'
import { changedLines, clearZappyMarks, markZappyChange, zappyMarksFor } from './zappyMarks'

test('o trecho do Zappy é o bloco que mudou, e sai quando a criança mexe nele', () => {
  expect(changedLines('a\nb\nc', 'a\nB\nX\nc')).toEqual({ startLine: 2, endLine: 3 })
  expect(changedLines(null, 'x\ny')).toEqual({ startLine: 1, endLine: 2 })
  expect(changedLines('a', 'a')).toBeNull()
  expect(changedLines('a', null)).toBeNull()
  expect(changedLines('a\nb\nc', 'a\nc')).toEqual({ startLine: 2, endLine: 2 })
  const instancia = {}
  markZappyChange(instancia, 'p', [
    { path: 'regras.py', before: 'a\nb', content: 'a\nb\nmax(0)' },
    { path: 'velho.py', before: 'x', content: null },
  ])
  expect(zappyMarksFor(instancia).getState().byFile).toEqual({
    'regras.py': [{ startLine: 3, endLine: 3 }],
  })
  clearZappyMarks(instancia, 'regras.py', 1, 1)
  expect(zappyMarksFor(instancia).getState().byFile['regras.py']).toHaveLength(1)
  clearZappyMarks(instancia, 'regras.py', 3, 3)
  expect(zappyMarksFor(instancia).getState().byFile['regras.py']).toBeUndefined()
})
