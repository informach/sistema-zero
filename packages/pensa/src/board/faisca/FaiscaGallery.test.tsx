import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FaiscaGallery } from './FaiscaGallery'

afterEach(cleanup)

const ITEMS = [
  { id: 'a', title: 'Sapo na lagoa' },
  { id: 'b', title: 'Robô no espaço' },
]

function setup(onDelete = mock(async (_id: string) => true), undoMs = 40) {
  const onOpen = mock((_id: string) => {})
  const onDownload = mock((_id: string) => {})
  const view = render(
    <FaiscaGallery
      items={ITEMS}
      readOnly={false}
      cover={() => <span>capa</span>}
      onOpen={onOpen}
      onDownload={onDownload}
      onDelete={onDelete}
      undoMs={undoMs}
    />,
  )
  return { onOpen, onDownload, onDelete, view }
}

function apagar(title: string) {
  fireEvent.click(screen.getByRole('button', { name: `Mais para ${title}` }))
  fireEvent.click(screen.getByRole('button', { name: `Apagar ${title}` }))
}

describe('Faísca: Minhas ideias', () => {
  test('apagar não pede confirmação: o cartão some e "Desfazer" o traz de volta', async () => {
    const { onDelete } = setup(undefined, 5000)
    apagar('Sapo na lagoa')
    expect(screen.queryByRole('button', { name: 'Abrir quadro Sapo na lagoa' })).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('Apagou Sapo na lagoa')
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.queryByRole('button', { name: 'Abrir quadro Sapo na lagoa' }) !== null).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
    expect(onDelete).not.toHaveBeenCalled()
  })

  test('sem desfazer, o quadro sai da conta depois do tempo', async () => {
    const { onDelete } = setup()
    apagar('Robô no espaço')
    await waitFor(() => expect(onDelete.mock.calls.length).toBe(1))
    expect(onDelete.mock.calls[0]?.[0]).toBe('b')
    expect(screen.queryByRole('status')).toBeNull()
    // Continua escondido até a lista nova chegar.
    expect(screen.queryByRole('button', { name: 'Abrir quadro Robô no espaço' })).toBeNull()
  })

  test('se o servidor não apagar, o cartão volta', async () => {
    setup(mock(async () => false))
    apagar('Robô no espaço')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Abrir quadro Robô no espaço' }) !== null).toBe(
        true,
      ),
    )
  })

  test('abrir outra ideia ou sair da galeria confirma o apagar na hora', async () => {
    const first = setup(undefined, 5000)
    apagar('Sapo na lagoa')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir quadro Robô no espaço' }))
    expect(first.onDelete.mock.calls[0]?.[0]).toBe('a')
    expect(first.onOpen.mock.calls[0]?.[0]).toBe('b')
    cleanup()
    const second = setup(undefined, 5000)
    apagar('Robô no espaço')
    second.view.unmount()
    expect(second.onDelete.mock.calls[0]?.[0]).toBe('b')
  })

  test('um segundo apagar confirma o primeiro (um Desfazer por vez)', () => {
    const { onDelete } = setup(undefined, 5000)
    apagar('Sapo na lagoa')
    apagar('Robô no espaço')
    expect(onDelete.mock.calls.map((call) => call[0])).toEqual(['a'])
    expect(screen.getByRole('status').textContent).toContain('Apagou Robô no espaço')
  })

  test('baixar uma cópia fica no mesmo menu', () => {
    const { onDownload } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Mais para Sapo na lagoa' }))
    fireEvent.click(screen.getByRole('button', { name: 'Baixar uma cópia de Sapo na lagoa' }))
    expect(onDownload.mock.calls[0]?.[0]).toBe('a')
  })
})
