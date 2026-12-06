import { describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { RecadosList } from '../src/app/(app)/recados/recados-client'
import type { TeacherThreadSummaryView } from '../src/lib/types'

/**
 * As conversas do adulto em Recados (#32: as dúvidas dos cursos para pais vieram do Kids): o
 * filtro por contexto aparece com mais de um tipo e mostra só as conversas daquele tipo.
 */
const thread = (id: string, contextType: string, title: string) =>
  ({
    id,
    contextType,
    title,
    unread: false,
    lastMessageAt: '2026-12-05T12:00:00.000Z',
    lastMessagePreview: 'Oi',
    lastMessageRole: 'teacher',
  }) as unknown as TeacherThreadSummaryView

describe('recados por contexto', () => {
  test('filtra as dúvidas de aula e volta a todas', () => {
    render(
      <RecadosList
        initialThreads={[
          thread('a0000000-0000-4000-8000-000000000001', 'lesson_section', 'Dúvida do curso'),
          thread('a0000000-0000-4000-8000-000000000002', 'general', 'Boas-vindas'),
        ]}
        initialNextCursor={null}
      />,
    )
    expect(screen.getByText('Boas-vindas')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dúvida na aula' }))
    expect(screen.getByText('Dúvida do curso')).toBeTruthy()
    expect(screen.queryByText('Boas-vindas') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }))
    expect(screen.getByText('Boas-vindas')).toBeTruthy()
  })

  test('com um tipo só, sem filtro', () => {
    render(
      <RecadosList
        initialThreads={[thread('a0000000-0000-4000-8000-000000000003', 'general', 'Recado')]}
        initialNextCursor={null}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Todas' }) === null).toBe(true)
  })
})
