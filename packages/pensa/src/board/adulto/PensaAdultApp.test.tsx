import { afterEach, describe, expect, test } from 'bun:test'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { PensaHostAdapter } from '../../core/types'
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
) {
  const adapter: PensaHostAdapter = {
    viewerId: 'adulto-teste',
    mode: 'adult',
    onOpenGame: () => {},
    onOpenMission: () => {},
    transport,
    ...extra,
  } as PensaHostAdapter
  return render(<PensaAdultApp adapter={adapter} initialBoardId={id ?? null} />)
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
