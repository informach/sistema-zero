import { expect, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { parseLessonBlock } from '../../member-shell/src/lib/lesson-block-content'
import { completionBlockLabel, copyLessonContent } from '../src/lib/lesson-authoring'
import { buildContent, EMPTY_BLOCK, validateBlock } from '../src/lib/lesson-block-form'

test('Pensa: formulário preserva modelo, finalidade, cópia independente e parser dos players', () => {
  const document = { ...emptyPensaBoard(), title: 'Plano da aula' }
  const form = {
    ...EMPTY_BLOCK,
    kind: 'pensa' as const,
    pensaInitialBoard: document,
    toolPurpose: 'experiment' as const,
  }
  const content = buildContent(form)
  if (content.kind !== 'pensa') throw new Error('O formulário deve produzir um bloco Pensa')
  expect(content).toEqual({ kind: 'pensa', initialBoard: document, purpose: 'experiment' })
  expect(validateBlock(form)).toBeNull()
  const copy = copyLessonContent(content)
  expect(copy).toEqual(content)
  expect(copy === content).toBe(false)
  if (copy.kind !== 'pensa') throw new Error('Tipo mudou')
  if (copy.initialBoard) copy.initialBoard.title = 'Outra aula'
  expect(document.title).toBe('Plano da aula')
  expect(completionBlockLabel({ ...content, purpose: 'submission' })).toContain('Enviar')
  expect(parseLessonBlock({ id: 'a', kind: 'pensa', content, sortOrder: 0 })?.content).toEqual(
    content,
  )
})
