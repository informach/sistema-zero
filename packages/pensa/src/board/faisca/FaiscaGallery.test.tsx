import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FaiscaGallery, type FaiscaGalleryItem, FAISCA_IDEIAS as T } from './FaiscaGallery'

afterEach(cleanup)

const ITEMS: FaiscaGalleryItem[] = [
  {
    id: 'a',
    title: 'O sapo na lagoa',
    faisca: { filled: ['quem', 'onde'], quem: 'sapo', onde: 'lagoa' },
  },
  { id: 'b', title: 'Robô no espaço' },
]

function gallery(
  items: readonly FaiscaGalleryItem[],
  props: Partial<Parameters<typeof FaiscaGallery>[0]> = {},
) {
  const handlers = {
    onNew: mock(() => {}),
    onStory: mock((_id: string) => {}),
    onOpen: mock((_id: string) => {}),
    onDelete: mock(async (_id: string) => true as unknown),
    onDuplicate: mock(async (_id: string) => true),
  }
  const tela = (ideias: readonly FaiscaGalleryItem[]) => (
    <FaiscaGallery
      items={ideias}
      readOnly={false}
      listen={(_textos, rotulo, textoLivre) => (
        <button type="button" data-livre={textoLivre ? 'sim' : 'nao'}>
          {rotulo}
        </button>
      )}
      undoMs={40}
      {...handlers}
      {...props}
    />
  )
  const view = render(tela(items))
  return {
    ...handlers,
    view,
    atualizar: (ideias: readonly FaiscaGalleryItem[]) => view.rerender(tela(ideias)),
  }
}

function ladrilho(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-pz-faisca-ideia="${id}"]`)
  if (!el) throw new Error(`sem o ladrilho ${id}`)
  return el
}
const temLadrilho = (id: string) =>
  document.querySelector(`[data-pz-faisca-ideia="${id}"]`) !== null

function menu(title: string, item: string) {
  fireEvent.click(screen.getByRole('button', { name: T.mais(title) }))
  fireEvent.click(screen.getByRole('button', { name: item }))
}

describe('Faísca: Minhas ideias (galeria de 19/12/2026)', () => {
  test('as peças: título, Zappy, Continuar com a mais nova, os dois começos e os ladrilhos', () => {
    gallery(ITEMS, { saved: 'Guardado na sua conta' })
    expect(screen.getByRole('heading', { level: 1, name: T.titulo })).toBeTruthy()
    expect(screen.getByText('Guardado na sua conta')).toBeTruthy()
    expect(screen.getByText(T.zappy)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'O sapo na lagoa' })).toBeTruthy()
    expect(screen.getByRole('button', { name: T.nova })).toBeTruthy()
    expect(screen.getByRole('button', { name: T.historia })).toBeTruthy()
    expect(temLadrilho('a') && temLadrilho('b')).toBe(true)
    // Saíram o Procurar, o Importar e o "Como o Pensa ajuda a criança".
    expect(screen.queryByText('Procurar')).toBeNull()
    expect(screen.queryByText(/Importar/)).toBeNull()
    expect(screen.queryByText('Como o Pensa ajuda a criança')).toBeNull()
  })

  test('primeira vez: a frase do Zappy, sem Continuar', () => {
    gallery([])
    expect(screen.getByText(T.primeiraVez)).toBeTruthy()
    expect(screen.queryByRole('button', { name: T.continuar })).toBeNull()
  })

  test('esperando: a espera da Faísca; a leitura que falha diz que continuam guardadas', () => {
    const { view } = gallery([], { loading: true })
    expect(screen.getByText(T.esperando)).toBeTruthy()
    view.unmount()
    const onRetry = mock(() => {})
    gallery([], { failed: true, onRetry })
    expect(screen.getAllByText(T.naoVeio).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: T.tentar }))
    expect(onRetry).toHaveBeenCalled()
  })

  test('os cinco pontinhos dizem quanto está pronto, e "No Estúdio" aparece', () => {
    gallery([{ ...(ITEMS[0] as FaiscaGalleryItem), inStudio: true }])
    const foto = within(ladrilho('a')).getAllByRole('button')[0] as HTMLElement
    expect(foto.getAttribute('aria-label')).toContain(T.partes(2))
    expect(foto.getAttribute('aria-label')).toContain(T.noEstudio)
  })

  test('o nome é da criança: o "Ouvir" dele usa a voz do aparelho', () => {
    gallery(ITEMS)
    const ouvir = within(ladrilho('b')).getByRole('button', { name: 'Ouvir Robô no espaço' })
    expect(ouvir.getAttribute('data-livre')).toBe('sim')
  })

  test('"⋯": só "Fazer uma cópia" e "Tirar daqui"', async () => {
    const { onDuplicate } = gallery(ITEMS)
    fireEvent.click(screen.getByRole('button', { name: T.mais('Robô no espaço') }))
    const itens = [...document.querySelectorAll('.fx-projeto-menu__item')].map((b) => b.textContent)
    expect(itens).toEqual([T.copiar, T.tirar])
    fireEvent.click(screen.getByRole('button', { name: T.copiar }))
    await screen.findByText(T.copiou)
    expect(onDuplicate).toHaveBeenCalledWith('b')
  })

  test('o menu preserva o foco durante atualizações e Escape volta ao botão de ações', () => {
    const { atualizar } = gallery(ITEMS)
    const gatilho = screen.getByRole('button', { name: T.mais('Robô no espaço') })
    fireEvent.click(gatilho)
    const copiar = screen.getByRole('button', { name: T.copiar })
    expect(document.activeElement).toBe(copiar)
    const tirar = screen.getByRole('button', { name: T.tirar })
    tirar.focus()
    atualizar([{ ...ITEMS[0]!, title: 'Outra ideia' }, ITEMS[1]!])
    expect(document.activeElement).toBe(tirar)
    fireEvent.keyDown(tirar, { key: 'Escape' })
    expect(gatilho.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(gatilho)
  })

  test('tirar some na hora, "Desfazer" traz de volta e, sem desfazer, sai depois', async () => {
    const { onDelete } = gallery(ITEMS, { undoMs: 5000 })
    menu('Robô no espaço', T.tirar)
    expect(temLadrilho('b')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: T.desfazer }))
    expect(temLadrilho('b')).toBe(true)
    expect(onDelete).not.toHaveBeenCalled()
    cleanup()
    const segundo = gallery(ITEMS, { undoMs: 30 })
    menu('Robô no espaço', T.tirar)
    await waitFor(() => expect(segundo.onDelete).toHaveBeenCalledWith('b'))
  })

  test('se não deu para tirar, a ideia volta com o recado', async () => {
    gallery(ITEMS, { undoMs: 20, onDelete: async () => false })
    menu('Robô no espaço', T.tirar)
    await screen.findByText(T.naoTirou)
    expect(temLadrilho('b')).toBe(true)
  })

  test('"Começar de uma história": escolher e começar chama a história escolhida', () => {
    const { onStory } = gallery(ITEMS)
    fireEvent.click(screen.getByRole('button', { name: T.historia }))
    const janela = screen.getByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: /^O gato na praia/ }))
    fireEvent.click(within(janela).getByRole('button', { name: 'Começar com o gato na praia' }))
    expect(onStory).toHaveBeenCalledWith('gato-praia')
  })

  test('só leitura: sem começos nem "⋯"', () => {
    gallery(ITEMS, { readOnly: true })
    expect(screen.queryByRole('button', { name: T.nova })).toBeNull()
    expect(screen.queryByRole('button', { name: T.mais('Robô no espaço') })).toBeNull()
  })

  test('chegou do adulto: o recado com "Ver" abre a ideia', () => {
    const vista = mock(() => {})
    const { onOpen } = gallery(ITEMS, {
      chegada: { quantas: 1, abrir: 'b' },
      onChegadaVista: vista,
    })
    expect(screen.getByText(T.chegouUma)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: T.ver }))
    expect(vista).toHaveBeenCalled()
    expect(onOpen).toHaveBeenCalledWith('b')
  })
})
