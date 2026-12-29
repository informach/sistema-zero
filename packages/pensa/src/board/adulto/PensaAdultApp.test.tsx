import { afterEach, describe, expect, test } from 'bun:test'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PensaHostChromeProvider } from '../../components/hostChrome'
import type { PensaHostAdapter, PensaHostChrome } from '../../core/types'
import { adultExampleBoard } from './model'
import { PensaAdultApp } from './PensaAdultApp'

/**
 * O quadro do Família (17/12/2026): escrever sem nomear nem clicar em Aplicar, o título sugerido,
 * o caminho manual do plano, o cartão excluído que fica fora do plano, só leitura e conflito.
 */
/** O quadro grava 400 ms depois da última letra e mais 700 ms do salvar automático. */
const wait = (check: () => void) => waitFor(check, { timeout: 4000 })

afterEach(() => {
  cleanup()
  localStorage.clear()
})

type Stored = { id: string; revision: number; updatedAt: string; document: PensaBoardDocument }

function server(options: { boards?: Stored[]; conflictOnce?: boolean; failSave?: boolean } = {}) {
  const boards = new Map<string, Stored>((options.boards ?? []).map((board) => [board.id, board]))
  const puts: { id: string; document: PensaBoardDocument }[] = []
  let conflictOnce = options.conflictOnce === true
  const transport = {
    async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
      const method = init?.method ?? 'GET'
      if (path === '/credits') throw Error('sem créditos no teste')
      if (path === '/boards' && method === 'GET')
        return [...boards.values()].map((board) => ({
          id: board.id,
          title: board.document.title,
          revision: board.revision,
          updatedAt: board.updatedAt,
        })) as T
      const match = /^\/boards\/([0-9a-f-]{36})$/.exec(path)
      if (match?.[1] && method === 'GET') {
        const found = boards.get(match[1])
        if (!found) throw Error('não achei')
        return structuredClone(found) as T
      }
      if (match?.[1] && method === 'PUT') {
        if (options.failSave) throw Error('offline')
        const id = match[1]
        const body = init?.body as { baseRevision: number; document: PensaBoardDocument }
        const old = boards.get(id)
        if (conflictOnce && old) {
          conflictOnce = false
          const theirs: Stored = {
            ...old,
            revision: old.revision + 1,
            document: { ...old.document, title: 'Mudado no celular' },
          }
          boards.set(id, theirs)
          return { board: structuredClone(theirs), conflict: true } as T
        }
        if ((old?.revision ?? 0) !== body.baseRevision)
          return { board: structuredClone(old), conflict: true } as T
        const saved: Stored = {
          id,
          revision: (old?.revision ?? 0) + 1,
          updatedAt: '2026-12-17T12:00:00.000Z',
          document: structuredClone(body.document),
        }
        boards.set(id, saved)
        puts.push({ id, document: structuredClone(body.document) })
        return { board: structuredClone(saved), conflict: false } as T
      }
      throw Error(`rota sem teste: ${method} ${path}`)
    },
  }
  return { boards, puts, transport }
}

function mount(
  transport: PensaHostAdapter['transport'],
  extra: Partial<PensaHostAdapter> = {},
  id?: string,
  chrome?: PensaHostChrome,
) {
  const adapter: PensaHostAdapter = {
    viewerId: 'adulto-teste',
    mode: 'adult',
    onOpenGame: () => {},
    onOpenMission: () => {},
    transport,
    ...extra,
  } as PensaHostAdapter
  const app = <PensaAdultApp adapter={adapter} initialBoardId={id ?? null} />
  return render(
    chrome ? <PensaHostChromeProvider value={chrome}>{app}</PensaHostChromeProvider> : app,
  )
}

const ideia = () =>
  screen.getByLabelText('Ideia principal', { selector: 'textarea' }) as HTMLTextAreaElement

const EXEMPLO_ID = '00000000-0000-4000-8000-0000000000aa'
function exemploGuardado(): Stored {
  return {
    id: EXEMPLO_ID,
    revision: 3,
    updatedAt: '2026-12-16T12:00:00.000Z',
    document: adultExampleBoard(),
  }
}

describe('Pensa do Família: o quadro', () => {
  test('escrever na ideia principal cria o cartão e grava, sem nomear nem Aplicar', async () => {
    const { puts, transport } = server()
    mount(transport)
    expect(screen.getByText('Guarda sozinho quando você escrever')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Montar plano de jogo' }).hasAttribute('disabled'),
    ).toBe(true)
    fireEvent.change(ideia(), {
      target: { value: 'Quero criar um jogo em que um barco foge da tempestade' },
    })
    await wait(() => expect(puts.length > 0).toBe(true))
    const saved = puts.at(-1)?.document
    expect(saved?.nodes.some((node) => node.slot === 'ideia' && node.text.includes('barco'))).toBe(
      true,
    )
    // As perguntas de apoio sem texto não viram cartão guardado.
    expect(saved?.nodes.filter((node) => node.kind === 'text').length).toBe(1)
    await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
    expect(
      screen.getByRole('button', { name: 'Montar plano de jogo' }).hasAttribute('disabled'),
    ).toBe(false)
  })

  test('o nome dado pelo lápis fica, e a sugestão só entra com "Usar sugestão"', async () => {
    const { puts, transport } = server()
    mount(transport)
    fireEvent.change(ideia(), { target: { value: 'Um gato que salta telhados' } })
    await wait(() => expect(puts.length > 0).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Mudar o nome' }))
    // A janela abre com o foco no campo do nome (a moldura do Família, lote D).
    expect(document.activeElement === screen.getByLabelText('Nome do quadro')).toBe(true)
    fireEvent.change(screen.getByLabelText('Nome do quadro'), { target: { value: 'Telhados' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar o nome' }))
    await wait(() => expect(puts.at(-1)?.document.title).toBe('Telhados'))
    expect(screen.getByRole('heading', { level: 1, name: 'Telhados' })).toBeTruthy()
    fireEvent.change(ideia(), { target: { value: 'Um gato que salta telhados à noite' } })
    await wait(() =>
      expect(screen.queryByRole('button', { name: 'Usar sugestão' }) !== null).toBe(true),
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Telhados' })).toBeTruthy()
  })

  test('a gravação que falha mostra o estado e o "Tentar de novo"', async () => {
    const { transport } = server({ failSave: true })
    mount(transport)
    fireEvent.change(ideia(), { target: { value: 'Uma corrida de balões' } })
    await wait(() => expect(screen.queryByText('Não deu para guardar') !== null).toBe(true))
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
    // O texto continua na tela.
    expect(ideia().value).toBe('Uma corrida de balões')
  })

  test('só leitura: nada grava e as ações que mudam o quadro ficam desligadas', async () => {
    const { puts, transport } = server({ boards: [exemploGuardado()] })
    mount(transport, { readOnly: true }, EXEMPLO_ID)
    await wait(() => expect(screen.queryByText('Só para ler') !== null).toBe(true))
    expect(screen.queryByRole('button', { name: 'Mudar o nome' })).toBeNull()
    expect(screen.getByRole('button', { name: /Cartão/ }).hasAttribute('disabled')).toBe(true)
    expect(
      screen.getByRole('button', { name: 'Montar plano de jogo' }).hasAttribute('disabled'),
    ).toBe(true)
    expect(puts.length).toBe(0)
  })

  test('a edição ao mesmo tempo guarda o rascunho e oferece o caminho de volta', async () => {
    const { transport } = server({ boards: [exemploGuardado()], conflictOnce: true })
    mount(transport, {}, EXEMPLO_ID)
    await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
    const field = ideia()
    fireEvent.change(field, { target: { value: `${field.value} com ondas` } })
    await wait(() => expect(screen.queryByText('Mudou em outro lugar') !== null).toBe(true))
    expect(screen.getByRole('button', { name: 'Guardar o meu como cópia' })).toBeTruthy()
    expect(ideia().value.endsWith('com ondas')).toBe(true)
  })
})

describe('Pensa do Família: o plano', () => {
  test('o caminho manual: o cartão desmarcado fica fora do plano e o quadro continua', async () => {
    const { boards, puts, transport } = server({ boards: [exemploGuardado()] })
    mount(transport, {}, EXEMPLO_ID)
    await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
    const before = boards.get(EXEMPLO_ID)?.document.nodes.length
    fireEvent.click(screen.getByRole('button', { name: 'Montar plano de jogo' }))
    await wait(() =>
      expect(screen.queryByRole('heading', { name: 'O que entra no plano?' }) !== null).toBe(true),
    )
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes.length > 1).toBe(true)
    const excluded =
      boxes[1]?.closest('label')?.querySelector('.pz-ad-pick-text')?.textContent ?? ''
    expect(excluded.length > 0).toBe(true)
    if (boxes[1]) fireEvent.click(boxes[1])
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Escrever as missões' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar plano' }))
    await wait(() => expect(puts.some((put) => put.document.plan !== undefined)).toBe(true))
    const plan = puts.find((put) => put.document.plan)?.document.plan
    expect(plan?.source).toBe('manual')
    expect(plan?.missions.some((mission) => mission.text.includes(excluded))).toBe(false)
    expect(boards.get(EXEMPLO_ID)?.document.nodes.length).toBe(before)
  })

  test('voltar sem criar não muda o quadro', async () => {
    const { puts, transport } = server({ boards: [exemploGuardado()] })
    mount(transport, {}, EXEMPLO_ID)
    await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Montar plano de jogo' }))
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Voltar ao quadro sem criar' })[0] as HTMLElement,
    )
    await wait(() =>
      expect(screen.queryByRole('toolbar', { name: 'Ferramentas do quadro' }) !== null).toBe(true),
    )
    expect(puts.length).toBe(0)
  })
})

describe('Pensa do Família: cópias, teclado e o menu do host', () => {
  test('"Abrir cópia de um quadro" abre o arquivo como um quadro novo e grava', async () => {
    const { puts, transport } = server()
    mount(transport)
    fireEvent.click(screen.getByRole('button', { name: 'Meus planos' }))
    await wait(() =>
      expect(screen.queryByRole('button', { name: 'Abrir cópia de um quadro' }) !== null).toBe(
        true,
      ),
    )
    const copia = { ...adultExampleBoard(), title: 'Cópia da corrida' }
    const file = new File([JSON.stringify(copia)], 'corrida.pensa.json', {
      type: 'application/json',
    })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } })
    })
    await wait(() =>
      expect(screen.queryByRole('heading', { level: 1, name: 'Cópia da corrida' }) !== null).toBe(
        true,
      ),
    )
    await wait(() =>
      expect(puts.some((put) => put.document.title === 'Cópia da corrida')).toBe(true),
    )
  })

  test('o arquivo que não é quadro do Pensa vira um recado, e nada grava', async () => {
    const { puts, transport } = server()
    mount(transport)
    fireEvent.click(screen.getByRole('button', { name: 'Meus planos' }))
    const file = new File(['{"nada": true}'], 'outro.json', { type: 'application/json' })
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } })
    })
    await wait(() =>
      expect(screen.queryByText('Este arquivo não é um quadro do Pensa.') !== null).toBe(true),
    )
    expect(puts.length).toBe(0)
  })

  test('"Baixar uma cópia deste quadro" nas Preferências baixa o documento', async () => {
    // Um desenho válido de muitos pontos supera o limite de leitura se o JSON for indentado.
    const stored = exemploGuardado()
    stored.document.nodes.push({
      id: crypto.randomUUID(),
      kind: 'drawing',
      x: 0,
      y: 0,
      text: '',
      image: null,
      groupId: null,
      labels: [],
      reference: null,
      role: 'idea',
      strokes: Array.from({ length: 20 }, () =>
        Array.from({ length: 2000 }, (_, i) => ({ x: i % 400, y: i % 300 })),
      ),
    })
    const { transport } = server({ boards: [stored] })
    const blobs: Blob[] = []
    const create = URL.createObjectURL
    const revoke = URL.revokeObjectURL
    URL.createObjectURL = ((blob: Blob) => {
      blobs.push(blob)
      return 'blob:teste'
    }) as typeof URL.createObjectURL
    URL.revokeObjectURL = () => {}
    try {
      mount(transport, {}, EXEMPLO_ID)
      await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
      fireEvent.click(screen.getByRole('button', { name: 'Preferências' }))
      fireEvent.click(screen.getByRole('menuitem', { name: 'Baixar uma cópia deste quadro' }))
      expect(blobs.length).toBe(1)
      expect((blobs[0] as Blob).size).toBeLessThanOrEqual(2_100_000)
      const saved = JSON.parse(await (blobs[0] as Blob).text()) as PensaBoardDocument
      expect(saved.title).toBe(adultExampleBoard().title)
      expect(saved.nodes.at(-1)?.strokes[19]?.length).toBe(2000)
    } finally {
      URL.createObjectURL = create
      URL.revokeObjectURL = revoke
    }
  })

  test('a barra de ferramentas é um ponto só do Tab; as setas, Home e End andam nela', async () => {
    const { transport } = server()
    mount(transport)
    const bar = screen.getByRole('toolbar', { name: 'Ferramentas do quadro' })
    const buttons = [...bar.querySelectorAll('button')].filter((button) => !button.disabled)
    expect(buttons.filter((button) => button.tabIndex === 0).length).toBe(1)
    const first = buttons[0] as HTMLButtonElement
    const last = buttons.at(-1) as HTMLButtonElement
    first.focus()
    fireEvent.keyDown(first, { key: 'End' })
    expect(document.activeElement === last).toBe(true)
    await wait(() => expect(last.tabIndex).toBe(0))
    expect(first.tabIndex).toBe(-1)
    fireEvent.keyDown(last, { key: 'Home' })
    expect(document.activeElement === first).toBe(true)
  })

  test('o botão de menu do host entra no cabeçalho', () => {
    const { transport } = server()
    let toggled = 0
    mount(transport, {}, undefined, {
      menu: { hidden: false, label: 'Esconder menu', onToggle: () => toggled++ },
      back: null,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Esconder menu' }))
    expect(toggled).toBe(1)
  })

  test('o cartão novo que perde todo o texto continua na tela, com o cursor', async () => {
    const { puts, transport } = server({ boards: [exemploGuardado()] })
    mount(transport, {}, EXEMPLO_ID)
    await wait(() => expect(screen.queryByText('Guardado na conta') !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: /Cartão/ }))
    const novo = () => screen.getByLabelText('Cartão novo', { selector: 'textarea' })
    fireEvent.change(novo(), { target: { value: 'Uma ideia solta' } })
    await wait(() =>
      expect(puts.some((put) => put.document.nodes.some((n) => n.text === 'Uma ideia solta'))).toBe(
        true,
      ),
    )
    fireEvent.change(screen.getByDisplayValue('Uma ideia solta'), { target: { value: '' } })
    await wait(() => expect(document.activeElement === novo()).toBe(true))
    expect((novo() as HTMLTextAreaElement).value).toBe('')
    await wait(() =>
      expect(puts.at(-1)?.document.nodes.some((n) => n.text === 'Uma ideia solta')).toBe(false),
    )
  })
})
