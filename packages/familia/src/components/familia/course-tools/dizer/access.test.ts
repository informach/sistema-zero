import { expect, test } from 'bun:test'
import { readMaterial } from './access'
import { linkedLesson } from './lesson'

test('conteúdo restrito à ferramenta habilitada e aberta', async () => {
  const closed = {
    title: 'Teste',
    enabled: ['dizer'],
    release: { dizer: 'a' },
    gates: { dizer: { open: false, lessonId: 'a' } },
  }
  const open = { ...closed, gates: { dizer: { open: true, lessonId: 'a' } } }
  expect(await readMaterial('curso', closed)).toBeUndefined()
  expect(await readMaterial('curso', { ...open, enabled: [] })).toBeUndefined()
  expect(await readMaterial('nao-encontrado', open)).toBeUndefined()
  expect((await readMaterial('curso', open))?.items).toHaveLength(26)
})
test('a atividade determina a aula e o progresso determina o link', () => {
  const links = [{ id: 'b', readyId: 'uma-rodada-do-seu-lado' }]
  for (const completed of [true, false]) {
    const course = [
      { id: 'a', completed: true },
      { id: 'b', completed },
    ]
    expect(linkedLesson('Jogar', course, links)).toEqual({ id: 'b', number: 2, completed })
    expect(linkedLesson('Assistir', course, links)).toBeUndefined()
  }
})
