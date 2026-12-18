import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { PensaBoardSave, PensaBoardView } from '@sistemazero/core/pensa'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef } from 'react'
import type { PensaHostAdapter } from '../core/types'
import { PensaLesson } from './PensaLesson'
import type { PensaLessonHandle } from './types'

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
  expect(screen.queryByRole('button', { name: 'Nova ideia' })).toBeNull()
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

test('flush não entrega texto sem aplicar e espera a gravação que já está em andamento', async () => {
  const handle = createRef<PensaLessonHandle>()
  let head: PensaBoardView = {
    id: boardId,
    document: emptyPensaBoard(),
    revision: 1,
    updatedAt: '2026-12-11T12:00:00.000Z',
  }
  let writes = 0
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const adapter: PensaHostAdapter = {
    viewerId: 'aluno',
    mode: 'kids',
    onOpenGame() {},
    onOpenMission() {},
    transport: {
      async request<T>(
        path: string,
        init?: Parameters<PensaHostAdapter['transport']['request']>[1],
      ): Promise<T> {
        if (path !== `/boards/${boardId}`) throw Error('Fora da atividade')
        if (init?.method === 'PUT') {
          writes++
          const request = init.body as PensaBoardSave
          await gate
          head = { ...head, revision: head.revision + 1, document: request.document }
          return { board: head, conflict: false } as T
        }
        return head as T
      },
    },
  }
  render(
    <PensaLesson
      boardId={boardId}
      adapter={adapter}
      presentation={creatorPedagogicalPresentation('pensa', 'construtor')}
      handleRef={handle}
    />,
  )
  await waitFor(() => expect(screen.getByLabelText('Nome do quadro')).toBeTruthy())
  fireEvent.click(screen.getByRole('button', { name: 'Ideia' }))
  fireEvent.change(screen.getByLabelText('O que você está pensando?'), {
    target: { value: 'Quero construir uma ponte' },
  })
  expect(await handle.current!.flush()).toBeNull()
  expect(writes).toBe(0)
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
  })
  let first: ReturnType<PensaLessonHandle['flush']> | undefined
  let second: ReturnType<PensaLessonHandle['flush']> | undefined
  await act(async () => {
    first = handle.current!.flush()
    second = handle.current!.flush()
    release()
    await Promise.all([first, second])
  })
  expect((await first)?.nodes[0]?.text).toBe('Quero construir uma ponte')
  expect((await second)?.nodes[0]?.text).toBe('Quero construir uma ponte')
  expect(writes).toBe(1)
})

test('Faísca monta e retoma uma história no próprio bloco da aula', async () => {
  const handle = createRef<PensaLessonHandle>()
  let head: PensaBoardView = {
    id: boardId,
    revision: 1,
    updatedAt: '2026-12-11T12:00:00.000Z',
    document: { ...emptyPensaBoard(), title: 'Uma aventura' },
  }
  const paths = new Set<string>()
  const adapter: PensaHostAdapter = {
    viewerId: 'aluno',
    mode: 'kids',
    onOpenGame() {},
    onOpenMission() {},
    renderPlatformListen: ({ textos }) => <button type="button">{textos.join(' ')}</button>,
    transport: {
      async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
        paths.add(path)
        if (init?.method === 'PUT') {
          head = {
            ...head,
            revision: head.revision + 1,
            document: (init.body as PensaBoardSave).document,
          }
          return { board: head, conflict: false } as T
        }
        return head as T
      },
    },
  }
  const lesson = () =>
    render(
      <PensaLesson
        boardId={boardId}
        adapter={adapter}
        presentation={creatorPedagogicalPresentation('pensa', 'faisca')}
        handleRef={handle}
      />,
    )
  const first = lesson()
  fireEvent.click(await screen.findByRole('button', { name: 'Montar uma história' }))
  expect(screen.getByRole('button', { name: 'Quem vai brincar?' })).toBeTruthy()
  for (const name of ['Pôr algo em Quem?', 'Escolher figura', 'sapo']) {
    fireEvent.click(screen.getByRole('button', { name }))
  }
  await act(async () => {
    expect((await handle.current!.flush())?.title).toBe('Uma aventura')
  })
  first.unmount()
  lesson()
  expect(await screen.findByRole('button', { name: 'Onde fica a brincadeira?' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Voltar para Minhas ideias' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Montar uma história' })).toBeNull()
  expect([...paths]).toEqual([`/boards/${boardId}`])
})
