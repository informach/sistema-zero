import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { PensaFaiscaSummary } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { FaiscaGallery, type FaiscaGalleryItem } from './FaiscaGallery'

afterEach(cleanup)

const ITEMS = [
  { id: 'a', title: 'Sapo na lagoa' },
  { id: 'b', title: 'Robô no espaço' },
]

function gallery(
  items: readonly FaiscaGalleryItem[],
  props: Partial<Parameters<typeof FaiscaGallery>[0]> = {},
) {
  const handlers = {
    onNew: mock(() => {}),
    onOpen: mock((_id: string) => {}),
    onOpenCopy: mock(() => {}),
    onDownload: mock((_id: string) => {}),
    onDelete: mock(async (_id: string) => true as unknown),
    onRename: mock((_id: string, _name: string) => {}),
    onDuplicate: mock((_id: string) => {}),
  }
  const view = render(
    <FaiscaGallery
      items={items}
      readOnly={false}
      help="O Pensa ajuda a criança a contar uma ideia."
      listen={(_textos, rotulo, textoLivre) => (
        <button type="button" data-livre={textoLivre ? 'sim' : 'nao'}>
          {rotulo}
        </button>
      )}
      undoMs={40}
      {...handlers}
      {...props}
    />,
  )
  return { ...handlers, view }
}

function menu(title: string, item: string) {
  fireEvent.click(screen.getByRole('button', { name: `Mais coisas com ${title}, para um adulto` }))
  fireEvent.click(screen.getByRole('menuitem', { name: item }))
}

const open = (title: string) => screen.queryByRole('button', { name: `Abrir ${title}` })

describe('Faísca: Minhas ideias', () => {
  test('apagar não pede confirmação: o cartão some e "Desfazer" o traz de volta', () => {
    const { onDelete } = gallery(ITEMS, { undoMs: 5000 })
    menu('Sapo na lagoa', 'Apagar esta ideia')
    expect(open('Sapo na lagoa')).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('Apagou Sapo na lagoa')
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(open('Sapo na lagoa') !== null).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
    expect(onDelete).not.toHaveBeenCalled()
  })

  test('sem desfazer, o quadro sai da conta depois do tempo', async () => {
    const { onDelete } = gallery(ITEMS)
    menu('Robô no espaço', 'Apagar esta ideia')
    await waitFor(() => expect(onDelete.mock.calls.length).toBe(1))
    expect(onDelete.mock.calls[0]?.[0]).toBe('b')
    expect(screen.queryByRole('status')).toBeNull()
    // Continua escondido até a lista nova chegar.
    expect(open('Robô no espaço')).toBeNull()
  })

  test('se o servidor não apagar, o cartão volta', async () => {
    gallery(ITEMS, { onDelete: mock(async () => false) })
    menu('Robô no espaço', 'Apagar esta ideia')
    await waitFor(() => expect(open('Robô no espaço') !== null).toBe(true))
  })

  test('abrir outra ideia ou sair da galeria confirma o apagar na hora', () => {
    const first = gallery(ITEMS, { undoMs: 5000 })
    menu('Sapo na lagoa', 'Apagar esta ideia')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir Robô no espaço' }))
    expect(first.onDelete.mock.calls[0]?.[0]).toBe('a')
    expect(first.onOpen.mock.calls[0]?.[0]).toBe('b')
    cleanup()
    const second = gallery(ITEMS, { undoMs: 5000 })
    menu('Robô no espaço', 'Apagar esta ideia')
    second.view.unmount()
    expect(second.onDelete.mock.calls[0]?.[0]).toBe('b')
  })

  test('um segundo apagar confirma o primeiro (um Desfazer por vez)', () => {
    const { onDelete } = gallery(ITEMS, { undoMs: 5000 })
    menu('Sapo na lagoa', 'Apagar esta ideia')
    menu('Robô no espaço', 'Apagar esta ideia')
    expect(onDelete.mock.calls.map((call) => call[0])).toEqual(['a'])
    expect(screen.getByRole('status').textContent).toContain('Apagou Robô no espaço')
  })

  test('o "⋯" do cartão: baixar, fazer uma cópia e mudar o nome', () => {
    const { onDownload, onDuplicate, onRename } = gallery(ITEMS)
    menu('Sapo na lagoa', 'Baixar uma cópia')
    expect(onDownload.mock.calls[0]?.[0]).toBe('a')
    menu('Sapo na lagoa', 'Fazer uma cópia')
    expect(onDuplicate.mock.calls[0]?.[0]).toBe('a')
    menu('Robô no espaço', 'Mudar o nome')
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: 'Robô na lua' } })
    fireEvent.submit(field.closest('form') as HTMLFormElement)
    expect(onRename.mock.calls[0]).toEqual(['b', 'Robô na lua'])
  })

  test('"Importar" e o fechamento abrem a cópia; o "⋯" de cima só tem a ajuda', () => {
    const { onOpenCopy } = gallery(ITEMS)
    fireEvent.click(screen.getByRole('button', { name: 'Importar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Importar uma ideia' }))
    expect(onOpenCopy).toHaveBeenCalledTimes(2)
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Como o Pensa ajuda a criança',
    ])
    fireEvent.click(screen.getByRole('menuitem', { name: 'Como o Pensa ajuda a criança' }))
    expect(screen.getByRole('dialog').textContent).toContain('O Pensa ajuda a criança')
  })

  test('o cabeçalho do Meus Jogos: título, subtítulo e o selo "Guardado"', () => {
    gallery(ITEMS, { saved: 'Guardado na sua conta' })
    expect(screen.getByRole('heading', { level: 1, name: 'Minhas ideias' })).toBeTruthy()
    expect(screen.getByText('Conte suas histórias em cinco partes...')).toBeTruthy()
    expect(screen.getByText('Guardado na sua conta')).toBeTruthy()
  })

  test('sem o selo, o cabeçalho não inventa um', () => {
    gallery(ITEMS)
    expect(screen.queryByText(/Guardado/)).toBeNull()
  })

  test('o fechamento conta as ideias, no singular e no plural', () => {
    gallery(ITEMS)
    expect(screen.getByRole('heading', { name: '2 ideias guardadas' })).toBeTruthy()
    cleanup()
    gallery([{ id: 'a', title: 'Sapo na lagoa' }])
    expect(screen.getByRole('heading', { name: '1 ideia guardada' })).toBeTruthy()
    cleanup()
    gallery([])
    expect(screen.queryByRole('heading', { name: /^\d+ ideias? guardadas?$/ })).toBeNull()
  })

  test('"Procurar" acha pelo nome, sem acento, e "Limpar busca" volta tudo', () => {
    gallery([...ITEMS, { id: 'c', title: 'Pássaro na árvore' }])
    const field = screen.getByRole('searchbox', { name: 'Procurar uma ideia pelo nome' })
    fireEvent.change(field, { target: { value: 'ROBO' } })
    expect(open('Robô no espaço')).toBeTruthy()
    expect(open('Sapo na lagoa')).toBeNull()
    fireEvent.change(field, { target: { value: '  passaro  ' } })
    expect(open('Pássaro na árvore')).toBeTruthy()
    expect(open('Robô no espaço')).toBeNull()
    fireEvent.change(field, { target: { value: 'dragão' } })
    expect(screen.getByRole('status').textContent).toBe('Nenhuma ideia com esse nome.')
    fireEvent.click(screen.getByRole('button', { name: 'Limpar busca' }))
    expect(open('Sapo na lagoa')).toBeTruthy()
    expect(open('Robô no espaço')).toBeTruthy()
  })

  test('Esc no campo limpa a busca; sem ideias, não há "Procurar"', () => {
    gallery(ITEMS)
    const field = screen.getByRole('searchbox', { name: 'Procurar uma ideia pelo nome' })
    fireEvent.change(field, { target: { value: 'sapo' } })
    expect(open('Robô no espaço')).toBeNull()
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(open('Robô no espaço')).toBeTruthy()
    cleanup()
    gallery([])
    expect(screen.queryByText('Procurar')).toBeNull()
  })

  test('o nome é da criança: o "Ouvir" dele usa a voz do aparelho', () => {
    gallery(ITEMS)
    const say = screen.getByRole('button', { name: 'Ouvir o nome: Sapo na lagoa' })
    expect(say.getAttribute('data-livre')).toBe('sim')
  })

  test('sem ideias, o cartão grande "Nova ideia" também cria', () => {
    const { onNew } = gallery([])
    const buttons = screen.getAllByRole('button', { name: 'Nova ideia' })
    expect(buttons.length).toBe(2)
    fireEvent.click(buttons[1] as HTMLElement)
    expect(onNew).toHaveBeenCalled()
  })
})

describe('Faísca: os selos do cartão', () => {
  const summary = (filled: PensaFaiscaSummary['filled']): PensaFaiscaSummary => ({
    filled,
    quem: filled.includes('quem') ? 'sapo' : null,
    onde: filled.includes('onde') ? 'lagoa' : null,
  })

  test('com os cinco lugares, a etiqueta "História pronta" no lugar das marcas; com o projeto, "No Estúdio"', () => {
    gallery([
      {
        id: 'a',
        title: 'Sapo',
        faisca: summary(['quem', 'onde', 'primeiro', 'depois', 'final']),
        inStudio: true,
      },
    ])
    const ready = screen.getByText('História pronta')
    const studio = screen.getByText('No Estúdio')
    // As duas são etiquetas na mesma linha, fora da capa (em cima dela elas se sobrepunham).
    expect(ready.parentElement?.className).toBe('pz-fx-tags')
    expect(studio.parentElement).toBe(ready.parentElement)
    expect(document.querySelector('.pz-fx-cover')?.textContent).toBe('')
    expect(screen.queryByRole('img', { name: /partes prontas/ })).toBeNull()
  })

  test('marca o que falta, cheio e vazio', () => {
    gallery([{ id: 'a', title: 'Gato', faisca: summary(['quem', 'primeiro', 'depois']) }])
    const marks = screen.getByRole('img', { name: '3 de 5 partes prontas' })
    expect(marks.querySelectorAll('.pz-fx-chip').length).toBe(5)
    expect(marks.querySelectorAll('.pz-fx-chip.is-empty').length).toBe(2)
    expect(marks.querySelectorAll('.pz-fx-chip--30').length).toBe(5)
    expect(screen.queryByText('História pronta')).toBeNull()
  })

  test('sem resumo (quadro livre ou salvo antes), só a capa', () => {
    gallery([{ id: 'a', title: 'Livre', faisca: null }])
    expect(screen.queryByRole('img', { name: /partes prontas/ })).toBeNull()
    expect(screen.queryByText('História pronta')).toBeNull()
  })
})
