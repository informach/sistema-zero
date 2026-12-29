import { afterEach, describe, expect, mock, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { faiscaSketchSprite, readPensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import { ExploradorHostProvider } from '@sistemazero/ui/kids/galeria/host'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { type PensaHostAdapter, PensaStudioOpenError } from '../../core/types'
import { PensaBoardApp } from '../PensaBoardApp'
import { FaiscaBoard } from './FaiscaBoard'
import { faiscaEmptyBoard, faiscaSlots, setFaiscaItem } from './model'

afterEach(cleanup)

type Estado = Parameters<typeof FaiscaBoard>[0]['estado']
type Listen = { textos: string[]; rotulo: string; textoLivre?: boolean }

function adapter(): PensaHostAdapter {
  return {
    viewerId: 'fixture',
    mode: 'kids',
    mascotImages: { happy: '/zappy/happy.webp' },
    onOpenGame: mock(),
    onOpenMission: mock(),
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
  listened = [],
  versions,
  extra,
}: {
  start: PensaBoardDocument
  host: PensaHostAdapter
  free?: () => void
  /** O que foi pedido à voz da plataforma. */
  listened?: Listen[]
  versions?: { history: Estado['history']; version: Estado['version'] }
  extra?: Partial<Parameters<typeof FaiscaBoard>[0]>
}) {
  const [stack, setStack] = useState<PensaBoardDocument[]>([start])
  const doc = stack[stack.length - 1] as PensaBoardDocument
  const view = faiscaSlots(doc)
  if (!view) return <p>quadro livre</p>
  const estado = {
    items: [],
    board: { id: 'quadro', revision: 1, updatedAt: '', document: doc },
    dirty: false,
    busy: false,
    error: null,
    conflict: null,
    canUndo: stack.length > 1,
    canRedo: false,
    history: async () => [],
    ...versions,
  } as unknown as Estado
  return (
    <ExploradorHostProvider
      value={{
        ouvir: ({ textos, rotulo = '', textoLivre }) => {
          listened.push({ textos: [...textos], rotulo, textoLivre })
          return <button type="button">{rotulo}</button>
        },
      }}
    >
      <FaiscaBoard
        estado={estado}
        doc={doc}
        view={view}
        parada={false}
        saindo={false}
        aula={false}
        aoMudar={(next) => {
          expect(PensaBoardDocumentSchema.safeParse(next).success).toBe(true)
          setStack([...stack, next])
          return true
        }}
        aoAndar={() => setStack(stack.slice(0, -1))}
        adapter={host}
        onDraftChange={semRascunho}
        onBack={() => {}}
        onOpenFree={free ?? (() => {})}
        onDownload={() => {}}
        {...extra}
      />
      <output data-testid="doc">{JSON.stringify(doc)}</output>
    </ExploradorHostProvider>
  )
}
const semRascunho = () => {}

function current(): PensaBoardDocument {
  return JSON.parse(screen.getByTestId('doc').textContent ?? '{}')
}
function slot(name: string) {
  return screen.getByRole('region', { name })
}
function dialog() {
  return within(screen.getByRole('dialog'))
}
/** "+" do lugar e o ladrilho da folha "Escolher". */
function choose(place: string, tile: string) {
  fireEvent.click(screen.getByRole('button', { name: `Pôr algo em ${place}` }))
  fireEvent.click(dialog().getByRole('button', { name: tile }))
}
function figure(place: string, name: string) {
  choose(place, 'Escolher figura')
  fireEvent.click(dialog().getByRole('button', { name }))
}
function action(place: string, label: string) {
  choose(place, 'O que faz')
  fireEvent.click(dialog().getByRole('button', { name: label }))
}
function tell(button: string, text: string) {
  fireEvent.click(screen.getByRole('button', { name: button }))
  fireEvent.change(screen.getByRole('textbox', { name: 'O que você contou' }), {
    target: { value: text },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))
}
/** Os cinco lugares cheios (o "Ver minha história" e a ponte aparecem). */
function fillAll() {
  figure('Quem?', 'sapo')
  figure('Onde?', 'lagoa')
  action('Primeiro', 'Pular')
  action('Depois', 'Ficar feliz')
  tell('Mudar o que você contou: O sapo fica feliz', 'Ele acha um amigo')
  action('No final', 'Ganhar estrela')
}

describe('o quadro da Faísca', () => {
  test('mostra os cinco lugares e o Zappy pergunta pelo primeiro vazio', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    for (const name of ['Quem?', 'Onde?', 'Primeiro', 'Depois', 'No final'])
      expect(slot(name)).toBeTruthy()
    expect(screen.getByText('Quem vai brincar?')).toBeTruthy()
    expect(slot('Quem?').dataset.agora).toBe('true')
    expect(slot('Onde?').dataset.agora).toBe(undefined)
  })

  test('o "+" abre a escolha; o passo oferece "O que faz", o Quem oferece figura e desenho', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Quem?' }))
    expect(screen.getByRole('dialog', { name: 'Quem vai brincar?' })).toBeTruthy()
    expect(dialog().queryByRole('button', { name: 'O que faz' })).toBeNull()
    expect(dialog().getByRole('button', { name: 'Desenhar uma ideia' })).toBeTruthy()
    fireEvent.click(dialog().getByRole('button', { name: 'Fechar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Primeiro' }))
    expect(dialog().getByRole('button', { name: 'O que faz' })).toBeTruthy()
  })

  test('põe uma figura, depois uma ação que já traz a frase', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    choose('Quem?', 'Escolher figura')
    const pick = screen.getByRole('dialog', { name: 'Escolha quem vai brincar' })
    fireEvent.click(within(pick).getByRole('button', { name: 'sapo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      within(slot('Quem?')).getByRole('button', { name: 'Quem?: o sapo. Toque para mudar.' }),
    ).toBeTruthy()

    choose('Primeiro', 'O que faz')
    const actions = screen.getByRole('dialog', { name: 'O que o sapo faz primeiro?' })
    fireEvent.click(within(actions).getByRole('button', { name: 'Pular' }))
    expect(within(slot('Primeiro')).getByText('O sapo pula')).toBeTruthy()
    expect(faiscaSlots(current())?.items.primeiro?.action).toBe('pular')
  })

  test('"Voltar" das figuras volta para a escolha', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    choose('Onde?', 'Escolher figura')
    fireEvent.click(dialog().getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('dialog', { name: 'Onde fica a brincadeira?' })).toBeTruthy()
  })

  test('o lugar Onde mostra só os cenários', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    choose('Onde?', 'Escolher figura')
    const pick = screen.getByRole('dialog', { name: 'Escolha o lugar' })
    expect(within(pick).queryByRole('button', { name: 'sapo' })).toBeNull()
    fireEvent.click(within(pick).getByRole('button', { name: 'lagoa' }))
    expect(faiscaSlots(current())?.items.onde?.figure).toBe('lagoa')
  })

  test('escreve dentro do balão e o texto da criança vai com a voz do aparelho', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} listened={listened} />)
    action('Depois', 'Ficar feliz')
    tell('Mudar o que você contou: Alguém fica feliz', 'Ele acha um amigo')
    expect(faiscaSlots(current())?.items.depois?.caption).toBe('Ele acha um amigo')
    const own = listened.filter((input) => input.textos[0] === 'Ele acha um amigo')
    expect(own.length > 0 && own.every((input) => input.textoLivre === true)).toBe(true)
    // A pergunta do lugar é da plataforma: voz do Zappy.
    const ask = listened.find((input) => input.textos[0] === 'E depois, o que acontece?')
    expect(ask?.textoLivre).toBe(false)
  })

  test('Esc no balão desiste sem gravar', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    figure('Quem?', 'gato')
    fireEvent.click(screen.getByRole('button', { name: 'Contar o que acontece em Quem?' }))
    const field = screen.getByRole('textbox', { name: 'O que você contou' })
    fireEvent.change(field, { target: { value: 'Meu gato' } })
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(faiscaSlots(current())?.items.quem?.caption).toBe('')
  })

  test('a frase que a ação montou é da plataforma (voz do Zappy)', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} listened={listened} />)
    action('No final', 'Ficar feliz')
    const said = listened.filter((input) => input.textos[0] === 'Alguém fica feliz')
    expect(said.length > 0 && said.every((input) => input.textoLivre === false)).toBe(true)
  })

  test('tocar no item mostra a barra; apagar avisa e "Desfazer" traz de volta', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    figure('Quem?', 'gato')
    fireEvent.click(screen.getByRole('button', { name: 'Quem?: o gato. Toque para mudar.' }))
    const bar = screen.getByRole('group', { name: 'O que fazer com o gato' })
    fireEvent.click(within(bar).getByRole('button', { name: 'Apagar' }))
    expect(faiscaSlots(current())?.items.quem).toBeNull()
    expect(screen.getByText('Apagou o gato')).toBeTruthy()
    const toast = screen.getByText('Apagou o gato').parentElement as HTMLElement
    fireEvent.click(within(toast).getByRole('button', { name: 'Desfazer' }))
    expect(faiscaSlots(current())?.items.quem?.figure).toBe('gato')
    expect(screen.queryByText('Apagou o gato') === null).toBe(true)
  })

  test('trocar abre a escolha e mantém o balão que a criança escreveu', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    figure('Quem?', 'gato')
    tell('Contar o que acontece em Quem?', 'Meu gato Tom')
    fireEvent.click(screen.getByRole('button', { name: 'Quem?: o gato. Toque para mudar.' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    fireEvent.click(dialog().getByRole('button', { name: 'Escolher figura' }))
    fireEvent.click(dialog().getByRole('button', { name: 'sapo' }))
    expect(faiscaSlots(current())?.items.quem).toMatchObject({
      figure: 'sapo',
      caption: 'Meu gato Tom',
    })
  })

  test('desenha na folha e o desenho entra no lugar', () => {
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    choose('Primeiro', 'Desenhar uma ideia')
    const pad = screen.getByRole('img', { name: 'Folha para desenhar' })
    fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 })
    fireEvent.pointerMove(pad, { clientX: 60, clientY: 40, pointerId: 1 })
    fireEvent.pointerMove(pad, { clientX: 120, clientY: 90, pointerId: 1 })
    fireEvent.pointerUp(pad, { pointerId: 1 })
    fireEvent.click(dialog().getByRole('button', { name: 'Pronto!' }))
    const strokes = faiscaSlots(current())?.items.primeiro?.strokes
    expect(strokes?.length).toBe(1)
    expect((strokes?.[0]?.length ?? 0) >= 2).toBe(true)
  })

  test('Caprichar aparece no desenho de Quem e mantém os traços ao abrir o Pinta', async () => {
    const start = faiscaEmptyBoard()
    const view = faiscaSlots(start)
    if (!view) throw Error('Faltam os lugares')
    const strokes = [[{ x: 20, y: 30 }]]
    const { doc } = setFaiscaItem(start, view, 'quem', { strokes })
    const onOpenPinta = mock(async () => {})
    render(<Harness start={doc} host={adapter()} extra={{ onOpenPinta }} />)
    expect(screen.queryByRole('button', { name: 'Caprichar no Pinta' })).toBeNull()
    fireEvent.click(within(slot('Quem?')).getByRole('button', { name: /Toque para mudar/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Caprichar no Pinta' }))
    await waitFor(() => expect(onOpenPinta).toHaveBeenCalledTimes(1))
    expect(faiscaSlots(current())?.items.quem?.strokes).toEqual(strokes)
    figure('Onde?', 'floresta')
    fireEvent.click(within(slot('Onde?')).getByRole('button', { name: /Toque para mudar/ }))
    expect(screen.queryByRole('button', { name: 'Caprichar no Pinta' })).toBeNull()
  })

  test('"Do Pinta" põe o desenho do Pinta no lugar; a falha avisa e deixa tentar de novo', async () => {
    const WEBP = 'data:image/webp;base64,UklGRgAAAA'
    let fail = true
    const host = {
      ...adapter(),
      pintaDrawings: {
        list: async () => [
          { id: 'sol', name: 'Sol sorridente', thumb: 'data:image/png;base64,iVBORw0KGgoAAAA' },
          { id: 'sem-nome', name: '', thumb: 'data:image/png;base64,iVBORw0KGgoAAAA' },
        ],
        image: async (id: string, _signal: AbortSignal, use?: string) => {
          expect(use).toBe('character')
          if (fail) throw Error('não deu')
          expect(id).toBe('sol')
          return WEBP
        },
      },
    }
    render(<Harness start={faiscaEmptyBoard()} host={host} />)
    choose('Quem?', 'Do Pinta')
    const mine = await screen.findByRole('group', { name: 'Meus desenhos' })
    expect(within(mine).getByText('Desenho sem nome')).toBeTruthy()
    fireEvent.click(within(mine).getByRole('button', { name: 'Sol sorridente' }))
    await waitFor(() => {
      expect(within(screen.getByRole('dialog')).queryByRole('alert') !== null).toBe(true)
    })
    expect(faiscaSlots(current())?.items.quem).toBeNull()
    fail = false
    fireEvent.click(within(mine).getByRole('button', { name: 'Sol sorridente' }))
    await waitFor(() => {
      expect(faiscaSlots(current())?.items.quem?.image).toBe(WEBP)
    })
    expect(
      within(slot('Quem?')).getByRole('button', { name: 'Quem?: o desenho. Toque para mudar.' }),
    ).toBeTruthy()
  })

  test('"Do Pinta" sem desenhos ou sem abrir diz o porquê; sem o host, não aparece', async () => {
    const vazio = {
      ...adapter(),
      pintaDrawings: { list: async () => [], image: async () => '' },
    }
    const { unmount } = render(<Harness start={faiscaEmptyBoard()} host={vazio} />)
    choose('Onde?', 'Do Pinta')
    await waitFor(() => {
      expect(screen.queryByText('Você ainda não tem desenhos no Pinta.') !== null).toBe(true)
    })
    unmount()
    let pedidos = 0
    const fora = {
      ...adapter(),
      pintaDrawings: {
        list: async () => {
          pedidos += 1
          throw Error('fora do ar')
        },
        image: async () => '',
      },
    }
    const second = render(<Harness start={faiscaEmptyBoard()} host={fora} />)
    choose('Onde?', 'Do Pinta')
    await waitFor(() => {
      expect(screen.queryByText('Seus desenhos não vieram agora') !== null).toBe(true)
    })
    expect(screen.queryByText('Sua história continua aqui.') !== null).toBe(true)
    const antes = pedidos
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(pedidos).toBe(antes + 1))
    second.unmount()
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pôr algo em Onde?' }))
    expect(dialog().queryByRole('button', { name: 'Do Pinta' })).toBeNull()
  })

  test('"Ver minha história" passa as páginas; a frase é do Zappy e o balão, do aparelho', () => {
    const listened: Listen[] = []
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} listened={listened} />)
    expect(screen.queryByRole('button', { name: 'Ver minha história' })).toBeNull()
    fillAll()

    fireEvent.click(screen.getByRole('button', { name: 'Ver minha história' }))
    const story = within(screen.getByRole('dialog', { name: 'A história do sapo' }))
    expect(story.getByRole('list', { name: 'Passo 1 de 4' })).toBeTruthy()
    expect(story.getByText('Esta é a história do sapo, na lagoa.')).toBeTruthy()
    expect((story.getByRole('button', { name: 'Voltar' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(story.getByRole('button', { name: 'Próximo' }))
    expect(story.getByText('Primeiro: O sapo pula.')).toBeTruthy()
    const said = listened.filter((input) => input.textos[0] === 'Primeiro: O sapo pula.')
    expect(said.length > 0 && said.every((input) => input.textoLivre === false)).toBe(true)
    fireEvent.click(story.getByRole('button', { name: 'Próximo' }))
    expect(story.getByText('Ele acha um amigo')).toBeTruthy()
    const own = listened.filter(
      (input) =>
        input.rotulo === 'Ouvir o que você contou' && input.textos[0] === 'Ele acha um amigo',
    )
    expect(own.length > 0 && own.every((input) => input.textoLivre === true)).toBe(true)
    // O texto da criança nunca vai para a voz do Zappy, nem dentro da frase da página.
    expect(
      listened.some((input) => !input.textoLivre && input.textos.join(' ').includes('amigo')),
    ).toBe(false)
    fireEvent.click(story.getByRole('button', { name: 'Próximo' }))
    fireEvent.click(story.getByRole('button', { name: 'Contar de novo' }))
    expect(story.getByRole('list', { name: 'Passo 1 de 4' })).toBeTruthy()
    fireEvent.click(story.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('"Pronto!" guarda e volta à galeria; com a história completa, o Zappy comemora', () => {
    const onBack = mock()
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} extra={{ onBack }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pronto!' }))
    expect(onBack).toHaveBeenCalledTimes(1)
    fillAll()
    fireEvent.click(screen.getByRole('button', { name: 'Pronto!' }))
    expect(onBack).toHaveBeenCalledTimes(1)
    const festa = within(screen.getByRole('dialog', { name: 'Que história legal!' }))
    expect(festa.getByRole('img', { name: 'O palco começa com o sapo na lagoa' })).toBeTruthy()
    // Sem o Estúdio, o segundo botão leva às ideias.
    fireEvent.click(festa.getByRole('button', { name: 'Minhas ideias' }))
    expect(onBack).toHaveBeenCalledTimes(2)
    fireEvent.click(festa.getByRole('button', { name: 'Ver minha história' }))
    expect(screen.getByRole('dialog', { name: 'A história do sapo' })).toBeTruthy()
  })

  test('a ponte mostra o desenho do Pinta no palco novo', () => {
    const start = faiscaEmptyBoard()
    const view = faiscaSlots(start)
    if (!view) throw Error('Faltam os lugares')
    const { doc } = setFaiscaItem(start, view, 'quem', {
      image: 'data:image/webp;base64,UklGRgAAAA',
    })
    render(<Harness start={doc} host={adapter()} extra={{ onOpenStudio: async () => {} }} />)
    figure('Onde?', 'lagoa')
    action('Primeiro', 'Pular')
    action('Depois', 'Ficar feliz')
    action('No final', 'Ganhar estrela')
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    expect(
      dialog().getByRole('img', { name: 'O palco começa com seu desenho na lagoa' }),
    ).toBeTruthy()
    expect(dialog().getByText(/Seu desenho vai junto/)).toBeTruthy()
    expect(faiscaSlots(current())?.items.quem?.image).toBeTruthy()
  })

  test('a ponte mostra o palco e os blocos e abre o Estúdio', async () => {
    const onOpenStudio = mock(async () => {})
    render(<Harness start={faiscaEmptyBoard()} host={adapter()} extra={{ onOpenStudio }} />)
    expect(screen.queryByRole('button', { name: 'Fazer no Estúdio' })).toBeNull()
    fillAll()
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    const bridge = within(
      screen.getByRole('dialog', { name: 'Vamos dar vida à sua ideia no Estúdio?' }),
    )
    expect(bridge.getByRole('img', { name: 'Bloco Pular, na gaveta Mover' })).toBeTruthy()
    fireEvent.click(bridge.getByRole('button', { name: 'Abrir no Estúdio' }))
    await waitFor(() => expect(onOpenStudio).toHaveBeenCalled())
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })

  test('a ponte mostra o desenho de Quem e o preserva se não conseguir abrir o Estúdio', async () => {
    const start = faiscaEmptyBoard()
    const view = faiscaSlots(start)
    if (!view) throw Error('Faltam os lugares')
    const strokes = [
      [
        { x: 20, y: 30 },
        { x: 40, y: 60 },
      ],
    ]
    const { doc } = setFaiscaItem(start, view, 'quem', { strokes })
    const onOpenStudio = async () => {
      throw new PensaStudioOpenError('cloud-check')
    }
    render(<Harness start={doc} host={adapter()} extra={{ onOpenStudio }} />)
    figure('Onde?', 'floresta')
    action('Primeiro', 'Andar')
    action('Depois', 'Pular')
    action('No final', 'Ganhar estrela')
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    const palco = dialog().getByRole('img', { name: 'O palco começa com seu desenho na floresta' })
    expect(palco.querySelector('.pz-palco__quem')?.getAttribute('src')).toBe(
      faiscaSketchSprite(strokes),
    )
    expect(readPensaFaiscaStory(current())?.tracosQuem).toEqual(strokes)
    expect(dialog().getByText('Seu desenho vai junto para o palco novo.')).toBeTruthy()
    fireEvent.click(dialog().getByRole('button', { name: 'Abrir no Estúdio' }))
    await waitFor(() =>
      expect(dialog().getByRole('alert').textContent).toContain('conferir seus jogos'),
    )
    expect(faiscaSlots(current())?.items.quem?.strokes).toEqual(strokes)
  })

  test('com o projeto já no Estúdio, "Abrir no Estúdio" vai direto', async () => {
    const onOpenStudio = mock(async () => {})
    render(
      <Harness
        start={faiscaEmptyBoard()}
        host={adapter()}
        extra={{ onOpenStudio, linked: true }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abrir no Estúdio' }))
    await waitFor(() => expect(onOpenStudio).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('"Mais coisas, para um adulto": quadro livre, nome e versões', async () => {
    const free = mock()
    const withSapo = (() => {
      const empty = faiscaEmptyBoard()
      const view = faiscaSlots(empty)
      if (!view) throw Error('quadro fora dos lugares')
      return setFaiscaItem(empty, view, 'quem', { figure: 'sapo' }).doc
    })()
    const version = mock(async (revision: number) => ({
      id: 'quadro',
      revision,
      updatedAt: '2026-12-14T10:00:00.000Z',
      document: withSapo,
    }))
    const history = async () => [
      {
        id: 'quadro',
        title: 'O sapo saltador',
        revision: 3,
        updatedAt: '2026-12-14T10:00:00.000Z',
        nodeCount: 6,
        linkCount: 0,
      },
    ]
    render(
      <Harness
        start={faiscaEmptyBoard()}
        host={adapter()}
        free={free}
        versions={{ history, version }}
      />,
    )
    const more = () =>
      fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    more()
    fireEvent.click(dialog().getByRole('button', { name: 'Abrir o quadro livre' }))
    expect(free).toHaveBeenCalled()

    fireEvent.click(dialog().getByRole('button', { name: 'Mudar o nome' }))
    const field = await screen.findByRole('textbox')
    fireEvent.change(field, { target: { value: 'O sapo saltador' } })
    fireEvent.submit(field.closest('form') as HTMLFormElement)
    await waitFor(() => expect(current().title).toBe('O sapo saltador'))

    more()
    fireEvent.click(dialog().getByRole('button', { name: 'Versões guardadas' }))
    fireEvent.click(await screen.findByRole('button', { name: /^Versão 3/ }))
    const voltar = screen.getByRole('button', { name: 'Voltar a esta versão' }) as HTMLButtonElement
    await waitFor(() => expect(voltar.disabled).toBe(false))
    fireEvent.click(voltar)
    await waitFor(() => expect(faiscaSlots(current())?.items.quem?.figure).toBe('sapo'))
    expect(version.mock.calls[0]).toEqual([3])
  })
})

describe('no PensaBoardApp', () => {
  test.each([
    'rascunho',
    'arte que já voltou',
  ] as const)('aplica o desenho do Pinta e restaura %s ao desfazer', async (previous) => {
    const boardId = '00000000-0000-4000-8000-000000000009'
    const start = faiscaEmptyBoard()
    const view = faiscaSlots(start)
    if (!view) throw Error('Faltam os lugares')
    const strokes = [[{ x: 20, y: 30 }]]
    const image = 'data:image/webp;base64,UklGRgAAAA'
    const source = `pensa-${boardId}`
    const previousImage = 'data:image/webp;base64,UklGRgBBBB'
    const previousArt = previous === 'rascunho' ? { strokes } : { image: previousImage, source }
    const original = setFaiscaItem(start, view, 'quem', { ...previousArt, caption: 'Meu amigo' })
    const art = previous === 'rascunho' ? JSON.stringify(strokes) : previousImage
    const host = adapter()
    let returned = true
    let document = original.doc
    let revision = 1
    const updatedAt = '2026-12-10T10:00:00.000Z'
    host.takePintaSketchReturn = (id) => {
      if (id !== boardId || !returned) return null
      returned = false
      return { nodeId: original.nodeId, art, source, image }
    }
    host.transport = {
      async request<T>(
        path: string,
        init?: Parameters<PensaHostAdapter['transport']['request']>[1],
      ) {
        if (path === '/boards') return [] as T
        if (init?.method !== 'PUT') return { id: boardId, document, revision, updatedAt } as T
        document = (init.body as { document: PensaBoardDocument }).document
        return {
          board: { id: boardId, document, revision: ++revision, updatedAt },
          conflict: false,
        } as T
      },
    }
    render(
      <PensaBoardApp
        adapter={host}
        presentation={creatorPedagogicalPresentation('pensa', 'faisca')}
        aiAllowed={false}
        initialBoardId={boardId}
      />,
    )

    const status = await screen.findByText('Seu desenho está em Quem?')
    const undo = within(status.closest('[role="status"]') as HTMLElement).getByRole('button', {
      name: 'Desfazer',
    })
    // A gravação automática aguarda 700 ms tanto na volta do Pinta quanto ao desfazer.
    const saveOptions = { timeout: 4000 }
    await waitFor(() => {
      expect(faiscaSlots(document)?.items.quem).toMatchObject({ image, caption: 'Meu amigo' })
      expect(document.nodes.find(({ id }) => id === original.nodeId)?.labels).toEqual([
        `pinta:${source}`,
      ])
      expect(undo.hasAttribute('disabled')).toBe(false)
    }, saveOptions)
    fireEvent.click(undo)
    await waitFor(
      () =>
        expect(faiscaSlots(document)?.items.quem).toMatchObject({
          strokes: previous === 'rascunho' ? strokes : null,
          image: previous === 'rascunho' ? null : previousImage,
          caption: 'Meu amigo',
        }),
      saveOptions,
    )
    expect(screen.queryByText('Seu desenho está em Quem?')).toBeNull()
  })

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
      expect(screen.queryByRole('button', { name: /^Nova ideia/ }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: /^Nova ideia/ }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Quem?' }) !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas, para um adulto' }))
    fireEvent.click(dialog().getByRole('button', { name: 'Abrir o quadro livre' }))
    expect(screen.queryByRole('region', { name: 'Quem?' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao quadro da história' }))
    expect(screen.getByRole('region', { name: 'Quem?' })).toBeTruthy()
  })

  test('o quadro inicial antigo abre nos cinco lugares', async () => {
    setup('faisca', oldStarter())
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Abrir Minha ideia' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abrir Minha ideia' }))
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'No final' }) !== null).toBe(true),
    )
  })

  test('fora da Faísca, o quadro livre de sempre', async () => {
    setup('explorador', oldStarter())
    const continuar = { name: 'Continuar' }
    await waitFor(() => expect(screen.queryByRole('button', continuar) !== null).toBe(true))
    fireEvent.click(screen.getByRole('button', continuar))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: 'Ferramentas do quadro' }) !== null).toBe(
        true,
      ),
    )
    expect(screen.queryByRole('region', { name: 'Quem?' })).toBeNull()
  })

  test('"Fazer no Estúdio" leva só os ids da história gravada; a falha avisa', async () => {
    const id = '00000000-0000-4000-8000-000000000010'
    let document = faiscaEmptyBoard()
    for (const [slot, input] of [
      ['quem', { figure: 'sapo' }],
      ['onde', { figure: 'lagoa' }],
      ['primeiro', { action: 'pular', caption: 'Meu sapo pula no quintal da vovó' }],
      ['depois', { action: 'feliz' }],
      ['final', { action: 'estrela' }],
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
      expect(screen.queryByRole('button', { name: 'Abrir O sapo' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abrir O sapo' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Fazer no Estúdio' }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fazer no Estúdio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Abrir no Estúdio' }))
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    // A falha diz onde a ideia ficou e oferece voltar, sem pedir que a criança confira nada.
    expect(screen.getByRole('alert').textContent).toContain('O Estúdio não abriu')
    expect(screen.getByRole('alert').textContent).toContain('Sua ideia continua no Pensa.')
    expect(screen.getByRole('alert').textContent).not.toContain('Confira')
    expect(screen.queryByRole('button', { name: 'Ficar no Pensa' }) !== null).toBe(true)
    expect(opened).toEqual([
      {
        boardId: id,
        story: {
          titulo: document.title,
          quem: 'sapo',
          onde: 'lagoa',
          passos: [
            { lugar: 'primeiro', acao: 'pular', figura: null },
            { lugar: 'depois', acao: 'feliz', figura: null },
            { lugar: 'final', acao: 'estrela', figura: null },
          ],
        },
      },
    ])
    expect(JSON.stringify(opened)).not.toContain('vovó')

    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(opened.length).toBe(2))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })

  test('sem o host que sabe abrir o Estúdio, o botão não aparece', async () => {
    setup('faisca')
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Nova ideia/ }) !== null).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: /^Nova ideia/ }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Quem?' }) !== null).toBe(true))
    expect(screen.queryByRole('button', { name: 'Fazer no Estúdio' })).toBeNull()
  })
})
