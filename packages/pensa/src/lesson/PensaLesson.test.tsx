import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { PensaHostAdapter } from '../core/types'
import { PensaLesson } from './PensaLesson'

afterEach(cleanup)
const boardId = '00000000-0000-4000-8000-000000000001'

for (const band of [...AGE_BANDS, null]) {
  test(`quadro da aula em ${band}: abre só o documento da atividade`, async () => {
    const requests: string[] = []
    const adapter: PensaHostAdapter = {
      viewerId: 'aluno-a',
      mode: 'kids',
      onOpenGame() {},
      onOpenMission() {},
      transport: {
        async request<T>(path: string): Promise<T> {
          requests.push(path)
          if (path !== `/boards/${boardId}`) throw Error('Fora da atividade')
          return {
            id: boardId,
            document: emptyPensaBoard(),
            revision: 1,
            updatedAt: '2026-12-11T12:00:00.000Z',
          } as T
        },
      },
    }
    render(
      <PensaLesson
        boardId={boardId}
        adapter={adapter}
        presentation={creatorPedagogicalPresentation('pensa', band)}
      />,
    )
    await waitFor(() => expect(screen.getByLabelText('Nome do quadro')).toBeTruthy())
    expect(requests).toEqual([`/boards/${boardId}`])
    expect(screen.queryByRole('button', { name: 'Voltar aos quadros' })).toBeNull()
    expect(screen.queryByText('Meus planos de jogos')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    expect(screen.queryByRole('button', { name: 'Apagar quadro' })).toBeNull()
    expect(screen.queryByText('Pedir ajuda ao Zappy')).toBeNull()
  })
}

test('falha ao abrir a aula não oferece criar um quadro livre', async () => {
  const adapter: PensaHostAdapter = {
    viewerId: 'aluno',
    mode: 'kids',
    onOpenGame() {},
    onOpenMission() {},
    transport: {
      async request() {
        throw Error('offline')
      },
    },
  }
  render(
    <PensaLesson
      boardId={boardId}
      adapter={adapter}
      presentation={creatorPedagogicalPresentation('pensa', 'faisca')}
    />,
  )
  await waitFor(() =>
    expect(screen.getByText('Não foi possível abrir o quadro desta aula.')).toBeTruthy(),
  )
  expect(screen.queryByRole('button', { name: 'Guardar uma ideia' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Abrir cópia de um quadro' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy()
})

test('mudar a faixa preserva o documento; trocar de aluno abre outro contexto', async () => {
  const requests: string[] = []
  function adapter(viewerId: string): PensaHostAdapter {
    return {
      viewerId,
      mode: 'kids',
      readOnly: true,
      onOpenGame() {},
      onOpenMission() {},
      transport: {
        async request<T>(path: string): Promise<T> {
          requests.push(viewerId)
          if (path !== `/boards/${boardId}`) throw Error('Fora da atividade')
          return {
            id: boardId,
            document: { ...emptyPensaBoard(), title: viewerId },
            revision: 1,
            updatedAt: '2026-12-11T12:00:00.000Z',
          } as T
        },
      },
    }
  }
  const first = adapter('aluno-a')
  const view = render(
    <PensaLesson
      boardId={boardId}
      adapter={first}
      presentation={creatorPedagogicalPresentation('pensa', 'faisca')}
    />,
  )
  await waitFor(() => expect(screen.getByDisplayValue('aluno-a')).toBeTruthy())
  view.rerender(
    <PensaLesson
      boardId={boardId}
      adapter={first}
      presentation={creatorPedagogicalPresentation('pensa', 'explorador')}
    />,
  )
  expect(screen.getByDisplayValue('aluno-a')).toBeTruthy()
  expect(requests).toEqual(['aluno-a'])
  view.rerender(
    <PensaLesson
      boardId={boardId}
      adapter={adapter('aluno-b')}
      presentation={creatorPedagogicalPresentation('pensa', 'explorador')}
    />,
  )
  await waitFor(() => expect(screen.getByDisplayValue('aluno-b')).toBeTruthy())
  expect(screen.queryByDisplayValue('aluno-a')).toBeNull()
  expect((screen.getByLabelText('Nome do quadro') as HTMLInputElement).disabled).toBe(true)
  expect(requests).toEqual(['aluno-a', 'aluno-b'])
})
