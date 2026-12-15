import { afterEach, describe, expect, mock, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import type { PensaHostAdapter } from '../../core/types'
import { PensaBoardApp } from '../PensaBoardApp'
import { FaiscaBoard } from './FaiscaBoard'
import { faiscaEmptyBoard, faiscaSlots, setFaiscaItem } from './model'

afterEach(cleanup)

type Listen = { textos: string[]; rotulo: string; textoLivre?: boolean }

function adapter(listened: Listen[] = []): PensaHostAdapter {
  return {
    viewerId: 'fixture',
    mode: 'kids',
    mascotImages: { happy: '/zappy/happy.webp' },
    onOpenGame: mock(),
    onOpenMission: mock(),
    renderPlatformListen: (input) => {
      listened.push(input)
      return (
        <button type="button" data-livre={input.textoLivre ? 'sim' : 'nao'}>
          {input.rotulo}
        </button>
      )
    },
    transport: {
      async request<T>(): Promise<T> {
        throw Error('offline')
      },
    },
  }
}

/** O quadro com o desfazer de verdade (uma pilha simples), como o `usePensaBoard` faz. */
function Harness({
  start,
  host,
  free,
}: {
  start: PensaBoardDocument
  host: PensaHostAdapter
  free?: () => void
}) {
  const [stack, setStack] = useState<PensaBoardDocument[]>([start])
  const doc = stack[stack.length - 1] as PensaBoardDocument
  const view = faiscaSlots(doc)
  if (!view) return <p>quadro livre</p>
  return (
    <>
      <FaiscaBoard
        doc={doc}
        view={view}
        onChange={(next) => {
          expect(PensaBoardDocumentSchema.safeParse(next).success).toBe(true)
          setStack([...stack, next])
        }}
        blocked={false}
        readOnly={false}
        canUndo={stack.length > 1}
        canRedo={false}
        onUndo={() => setStack(stack.slice(0, -1))}
        onRedo={() => {}}
        adapter={host}
        onDraftChange={() => {}}
        onOpenFree={free ?? (() => {})}
      />
      <output data-testid="doc">{JSON.stringify(doc)}</output>
    </>
  )
}

function current(): PensaBoardDocument {
  return JSON.parse(screen.getByTestId('doc').textContent ?? '{}')
}
function slot(name: string) {
  return screen.getByRole('region', { name })
}

describe('o quadro da Faísca', () => {
  test('mostra os cinco lugares e o Zappy pergunta pelo primeiro vazio', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    for (const name of ['Quem?', 'Onde?', 'Primeiro', 'Depois', 'No final'])
      expect(slot(name)).toBeTruthy()
    expect(document.querySelector('.pz-fx__bubble')?.textContent).toBe('Quem vai brincar?')
  })

  test('põe uma figura, depois uma ação que já traz a frase', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Quem?' }))
    const pick = screen.getByRole('dialog', { name: 'Escolha quem vai brincar' })
    fireEvent.click(within(pick).getByRole('button', { name: 'sapo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      within(slot('Quem?')).getByRole('button', { name: 'O que fazer com o sapo' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Primeiro' }))
    const actions = screen.getByRole('dialog', { name: 'O que o sapo faz primeiro?' })
    fireEvent.click(within(actions).getByRole('button', { name: 'Pular' }))
    expect(within(slot('Primeiro')).getByText('O sapo pula')).toBeTruthy()
    expect(faiscaSlots(current())?.items.primeiro?.action).toBe('pular')
  })

  test('o lugar Onde mostra só os cenários', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Onde?' }))
    const pick = screen.getByRole('dialog', { name: 'Escolha o lugar' })
    expect(within(pick).queryByRole('button', { name: 'sapo' })).toBeNull()
    fireEvent.click(within(pick).getByRole('button', { name: 'lagoa' }))
    expect(faiscaSlots(current())?.items.onde?.figure).toBe('lagoa')
  })

  test('escreve dentro do balão e o texto da criança vai com a voz do aparelho', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter(listened)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Contar o que acontece em Depois' }))
    const box = screen.getByPlaceholderText('Fale ou peça a um adulto para escrever')
    fireEvent.change(box, { target: { value: 'Ele acha um amigo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))
    expect(faiscaSlots(current())?.items.depois?.caption).toBe('Ele acha um amigo')
    const own = listened.filter((input) => input.textos[0] === 'Ele acha um amigo')
    expect(own.length > 0 && own.every((input) => input.textoLivre === true)).toBe(true)
    // A pergunta do lugar é da plataforma: voz do Zappy.
    const ask = listened.find((input) => input.textos[0] === 'E depois, o que acontece?')
    expect(ask?.textoLivre).toBe(false)
  })

  test('a frase que a ação montou é da plataforma (voz do Zappy)', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter(listened)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em No final' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ficar feliz' }))
    const said = listened.filter((input) => input.textos[0] === 'Alguém fica feliz')
    expect(said.length > 0 && said.every((input) => input.textoLivre === false)).toBe(true)
  })

  test('apaga o item selecionado e o aviso desfaz', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Quem?' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'gato' }))
    fireEvent.click(screen.getByRole('button', { name: 'O que fazer com o gato' }))
    const bar = screen.getByRole('group', { name: 'O que fazer com o gato' })
    fireEvent.click(within(bar).getByRole('button', { name: 'Apagar' }))
    expect(faiscaSlots(current())?.items.quem).toBeNull()
    expect(screen.getByText('Apagou o gato')).toBeTruthy()
    const toast = screen.getByText('Apagou o gato').parentElement as HTMLElement
    fireEvent.click(within(toast).getByRole('button', { name: 'Desfazer' }))
    expect(faiscaSlots(current())?.items.quem?.figure).toBe('gato')
  })

  test('trocar abre a escolha e mantém o balão que a criança escreveu', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Quem?' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'gato' }))
    fireEvent.click(screen.getByRole('button', { name: 'Contar o que acontece em Quem?' }))
    fireEvent.change(screen.getByPlaceholderText('Fale ou peça a um adulto para escrever'), {
      target: { value: 'Meu gato Tom' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))
    fireEvent.click(screen.getByRole('button', { name: 'O que fazer com o gato' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'sapo' }))
    expect(faiscaSlots(current())?.items.quem).toMatchObject({
      figure: 'sapo',
      caption: 'Meu gato Tom',
    })
  })

  test('desenha na folha e o desenho entra no lugar', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Primeiro' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desenhar' }))
    const pad = screen.getByRole('img', { name: 'Folha para desenhar' })
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 })
    fireEvent.pointerMove(pad, { clientX: 60, clientY: 40, pointerId: 1 })
    fireEvent.pointerMove(pad, { clientX: 120, clientY: 90, pointerId: 1 })
    fireEvent.pointerUp(pad, { pointerId: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))
    const strokes = faiscaSlots(current())?.items.primeiro?.strokes
    expect(strokes?.length).toBe(1)
    expect((strokes?.[0]?.length ?? 0) >= 2).toBe(true)
  })

  test('"Ver minha história" passa as páginas; a frase é do Zappy e o balão, do aparelho', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter(listened)} />)
    expect(
      (screen.getByRole('button', { name: 'Ver minha história' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Quem?' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'sapo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Onde?' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'lagoa' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Primeiro' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Pular' }))
    fireEvent.click(screen.getByRole('button', { name: 'Contar o que acontece em Depois' }))
    fireEvent.change(screen.getByPlaceholderText('Fale ou peça a um adulto para escrever'), {
      target: { value: 'Ele acha um amigo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))

    fireEvent.click(screen.getByRole('button', { name: 'Ver minha história' }))
    const story = screen.getByRole('dialog', { name: 'Minha ideia' })
    expect(within(story).getByText('Página 1 de 4')).toBeTruthy()
    expect(within(story).getByText('Esta é a história do sapo, na lagoa.')).toBeTruthy()
    fireEvent.click(within(story).getByRole('button', { name: 'Próxima página' }))
    expect(within(story).getByText('Primeiro: O sapo pula.')).toBeTruthy()
    const said = listened.filter((input) => input.textos[0] === 'Primeiro: O sapo pula.')
    expect(said.length > 0 && said.every((input) => input.textoLivre === false)).toBe(true)
    fireEvent.click(within(story).getByRole('button', { name: 'Próxima página' }))
    expect(within(story).getByText('Ele acha um amigo')).toBeTruthy()
    const own = listened.filter(
      (input) =>
        input.rotulo === 'Ouvir o que você contou' && input.textos[0] === 'Ele acha um amigo',
    )
    expect(own.length > 0 && own.every((input) => input.textoLivre === true)).toBe(true)
    // O texto da criança nunca vai para a voz do Zappy, nem dentro da frase da página.
    expect(
      listened.some((input) => !input.textoLivre && input.textos.join(' ').includes('amigo')),
    ).toBe(false)
    fireEvent.click(within(story).getByRole('button', { name: 'Próxima página' }))
    expect(within(story).getByText('No final: ainda vazio.')).toBeTruthy()
    fireEvent.click(within(story).getByRole('button', { name: 'Começar de novo' }))
    expect(within(story).getByText('Página 1 de 4')).toBeTruthy()
    expect(
      (within(story).getByRole('button', { name: 'Página anterior' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    fireEvent.click(within(story).getByRole('button', { name: 'Voltar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('"Mais coisas, para um adulto" pede o quadro livre', () => {
    const free = mock()
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} free={free} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    expect(free).toHaveBeenCalled()
  })
})

describe('no PensaBoardApp', () => {
  function oldStarter(): PensaBoardDocument {
    const quem = { ...pensaBoardNode('group', 40, 40), text: 'Quem?' }
    const onde = { ...pensaBoardNode('group', 520, 40), text: 'Onde?' }
    const acontece = { ...pensaBoardNode('group', 40, 360), text: 'O que acontece?' }
    const passos = ['Primeiro', 'Depois', 'No final'].map((text, index) => ({
      ...pensaBoardNode('text', 80 + index * 260, 420),
      text,
      groupId: acontece.id,
    }))
    return { version: 1, title: 'Minha ideia', nodes: [quem, onde, acontece, ...passos], links: [] }
  }

  function setup(band: 'faisca' | 'explorador', document?: PensaBoardDocument) {
    const id = '00000000-0000-4000-8000-000000000009'
    const host = adapter()
    host.transport = {
      async request<T>(path: string): Promise<T> {
        if (path === '/boards')
          return [
            { id, title: 'Minha ideia', revision: 1, updatedAt: '2026-12-10T10:00:00.000Z' },
          ] as T
        if (path === `/boards/${id}` && document)
          return { id, revision: 1, updatedAt: '2026-12-10T10:00:00.000Z', document } as T
        throw Error('offline')
      },
    }
    render(
      <PensaBoardApp
        adapter={host}
        presentation={creatorPedagogicalPresentation('pensa', band)}
        aiAllowed={false}
      />,
    )
  }

  test('a ideia nova da Faísca abre nos cinco lugares; o adulto vai e volta do quadro livre', async () => {
    setup('faisca')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Nova ideia' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Nova ideia' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Quem?' }) !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    expect(screen.queryByRole('region', { name: 'Quem?' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao quadro da história' }))
    expect(screen.getByRole('region', { name: 'Quem?' })).toBeTruthy()
  })

  test('o quadro inicial antigo abre nos cinco lugares', async () => {
    setup('faisca', oldStarter())
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Abrir quadro Minha ideia' }) !== null).toBe(
        true,
      ),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abrir quadro Minha ideia' }))
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'No final' }) !== null).toBe(true),
    )
  })

  test('fora da Faísca, o quadro livre de sempre', async () => {
    setup('explorador')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Nova ideia' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Nova ideia' }))
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Ferramentas do quadro' }) !== null).toBe(true),
    )
    expect(screen.queryByRole('region', { name: 'Quem?' })).toBeNull()
  })

  test('"Fazer no Estúdio" leva só os ids da história gravada; a falha avisa', async () => {
    const id = '00000000-0000-4000-8000-000000000010'
    let document = faiscaEmptyBoard()
    for (const [slot, input] of [
      ['quem', { figure: 'sapo' }],
      ['primeiro', { action: 'pular', caption: 'Meu sapo pula no quintal da vovó' }],
    ] as const) {
      const view = faiscaSlots(document)
      if (!view) throw new Error('quadro fora dos lugares')
      document = setFaiscaItem(document, view, slot, input).doc
    }
    const opened: unknown[] = []
    let fail = true
    const host = adapter()
    host.onOpenStudio = async (input) => {
      opened.push(input)
      if (fail) throw new Error('offline')
    }
    host.transport = {
      async request<T>(path: string): Promise<T> {
        if (path === '/boards')
          return [{ id, title: 'O sapo', revision: 1, updatedAt: '2026-12-10T10:00:00.000Z' }] as T
        if (path === `/boards/${id}`)
          return { id, revision: 1, updatedAt: '2026-12-10T10:00:00.000Z', document } as T
        throw Error('offline')
      },
    }
    render(
      <PensaBoardApp
        adapter={host}
        presentation={creatorPedagogicalPresentation('pensa', 'faisca')}
        aiAllowed={false}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Abrir quadro O sapo' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abrir quadro O sapo' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Fazer no Estúdio' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    expect(screen.getByRole('alert').textContent).toContain('Não consegui abrir o Estúdio agora')
    expect(opened).toEqual([
      {
        boardId: id,
        story: {
          titulo: document.title,
          quem: 'sapo',
          onde: null,
          passos: [
            { lugar: 'primeiro', acao: 'pular', figura: null },
            { lugar: 'depois', acao: null, figura: null },
            { lugar: 'final', acao: null, figura: null },
          ],
        },
      },
    ])
    expect(JSON.stringify(opened)).not.toContain('vovó')

    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    await waitFor(() => expect(opened.length).toBe(2))
    await waitFor(() => expect(screen.queryByRole('alert') === null).toBe(true))
  })

  test('sem o host que sabe abrir o Estúdio, o botão não aparece', async () => {
    setup('faisca')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Nova ideia' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Nova ideia' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Quem?' }) !== null).toBe(true))
    expect(screen.queryByRole('button', { name: 'Fazer no Estúdio' })).toBeNull()
  })
})
