import { afterAll, afterEach, beforeAll, describe, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PensaHostAdapter } from '../../core/types'
import { exploradorStarterBoard } from '../exploradorStarterBoard'
import { FAISCA_HISTORIAS_PRONTAS, quadroDaHistoria } from '../faisca/historiasProntas'
import { PensaBoardApp } from '../PensaBoardApp'
import { HISTORIAS_DO_EXPLORADOR, ideiaDaHistoria } from './quadros'

afterEach(cleanup)

const CASTELO = '00000000-0000-4000-8000-000000000001'
const AVENTURA = '00000000-0000-4000-8000-000000000002'
const QUADROS = [
  { id: CASTELO, title: 'Castelo', revision: 1, updatedAt: '2026-12-01T10:00:00.000Z' },
  { id: AVENTURA, title: 'Aventura', revision: 2, updatedAt: '2026-12-10T10:00:00.000Z' },
]
const [HISTORIA_DA_FAISCA] = FAISCA_HISTORIAS_PRONTAS
if (!HISTORIA_DA_FAISCA) throw new Error('sem histórias')
/** Os três quadros com alguma coisa em cada um. */
const PRONTA = quadroDaHistoria(HISTORIA_DA_FAISCA)

function montar(
  band: AgeBand | null,
  {
    quadros = QUADROS,
    documento = exploradorStarterBoard(),
    recusa = () => false,
    planos,
    ...extra
  }: {
    quadros?: readonly { id: string; title: string }[]
    documento?: PensaBoardDocument
    /** Quais pedidos falham. */
    recusa?: (pedido: string) => boolean
    planos?: () => void
  } & Partial<PensaHostAdapter> = {},
) {
  const pedidos: string[] = []
  const gravados: { document: PensaBoardDocument }[] = []
  const adapter: PensaHostAdapter = {
    viewerId: 'fixture',
    mode: 'kids',
    onOpenGame: mock(),
    onOpenMission: mock(),
    transport: {
      async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
        const pedido = `${init?.method ?? 'GET'} ${path}`
        pedidos.push(pedido)
        if (recusa(pedido)) throw new Error('fora do ar')
        if (path === '/boards') return quadros as T
        if (path === '/boards/open-questions')
          return [
            {
              boardId: CASTELO,
              boardTitle: 'Castelo',
              nodeId: '00000000-0000-4000-8000-0000000000aa',
              text: 'O dragão volta?',
              updatedAt: '2026-12-01T10:00:00.000Z',
            },
          ] as T
        if (init?.method === 'DELETE') return undefined as T
        const id = path.slice('/boards/'.length)
        const guardado = quadros.find((quadro) => quadro.id === id)
        const view = {
          id,
          revision: 1,
          updatedAt: '2026-12-10T10:00:00.000Z',
          document: { ...documento, title: guardado?.title ?? documento.title },
        }
        if (init?.method !== 'PUT') return view as T
        const corpo = init.body as { document: PensaBoardDocument }
        gravados.push(corpo)
        return { board: { ...view, document: corpo.document }, conflict: false } as T
      },
    },
    ...extra,
  }
  render(
    <PensaBoardApp
      adapter={adapter}
      presentation={creatorPedagogicalPresentation('pensa', band)}
      aiAllowed={false}
      onOpenPlanner={planos}
    />,
  )
  return { pedidos, gravados }
}

const botao = (nome: string | RegExp) => screen.findByRole('button', { name: nome })
const tocar = async (nome: string | RegExp) => fireEvent.click(await botao(nome))
const janela = (titulo: string) => screen.findByRole('dialog', { name: titulo })
/** Na ordem da tela. Na tabela, a foto e a linha abrem a mesma ideia. */
const nomes = () => [
  ...new Set(
    screen
      .getAllByRole('button', { name: /^Abrir (?!cópia|quadro)/ })
      .map((quem) => quem.getAttribute('aria-label')?.slice('Abrir '.length)),
  ),
]

const marcas = (
  removed: { id: string; itemId: string; expiresAt: string }[] = [],
  renames: { id: string; itemId: string; name: string }[] = [],
) => {
  const tiradas: [string, string][] = []
  const resolvidas: [string, string][] = []
  return {
    tiradas,
    resolvidas,
    ideaMarks: {
      list: async () => ({ checkedAt: '2026-12-19T10:00:00.000Z', removed, renames }),
      remove: async (id: string, nome: string) => {
        tiradas.push([id, nome])
      },
      resolve: async (id: string, como: string) => {
        resolvidas.push([id, como])
      },
    } as NonNullable<PensaHostAdapter['ideaMarks']>,
  }
}
const daquiAUmMes = '2027-01-18T10:00:00.000Z'

describe('a galeria em cada faixa', () => {
  for (const faixa of ['faisca', 'explorador'] as const) {
    test(`${faixa}: três capas separadas no cartão de histórias e prancha inteira no Explorador`, async () => {
      const galleryArt = {
        blank: '/vazio.svg',
        faisca: ['/foguete.svg', '/gato.svg', '/sapo.svg'],
        explorador: ['/sapo.svg', '/foguete.svg', '/cao.svg'],
      } as const
      montar(faixa, { galleryArt, quadros: [] })
      const pronta = await botao(
        faixa === 'faisca' ? /^Começar de uma história/ : /^Mudar uma pronta/,
      )
      expect(
        Array.from(pronta.querySelectorAll('.kz-comeco__arte > img'), (img) =>
          img.getAttribute('src'),
        ),
      ).toEqual([...galleryArt[faixa]])
      if (faixa === 'explorador') {
        const comeco = await botao(/^Do começo/)
        expect(comeco.querySelector('.kz-comeco__arte > img')?.getAttribute('src')).toBe(
          galleryArt.blank,
        )
      }
    })
  }

  test('Faísca: a mais nova primeiro, os dois começos e quanto da história está pronto', async () => {
    montar('faisca', {
      quadros: [
        {
          ...QUADROS[0],
          faisca: { filled: ['quem', 'onde', 'primeiro'], quem: 'sapo', onde: 'lagoa' },
        } as (typeof QUADROS)[number],
        ...QUADROS.slice(1),
      ],
      ideasInStudio: async () => [AVENTURA],
    })
    await botao('Continuar')
    expect(nomes()).toEqual(['Aventura', 'Castelo'])
    expect(await botao(/^Nova ideia/)).toBeTruthy()
    expect(await botao(/^Começar de uma história/)).toBeTruthy()
    expect(
      screen.getByRole('progressbar', { name: '3 de 5 partes da história prontas' }),
    ).toBeTruthy()
    expect(await screen.findByText('No Estúdio')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /arquivo|cópia de um quadro/ }) === null).toBe(true)
  })

  test('Explorador: a ordem, os planos e o arquivo; o que já virou jogo', async () => {
    const planos = mock()
    montar('explorador', { planos, ideasInStudio: async () => [CASTELO] })
    await botao('Continuar')
    expect(await screen.findByText('Já virou jogo')).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Por nome' }))
    expect(nomes()).toEqual(['Aventura', 'Castelo'])
    await tocar(/^Meus planos de jogos/)
    expect(planos).toHaveBeenCalledTimes(1)
    await tocar(/^Tem uma ideia num arquivo/)
    expect(await janela('Trazer uma ideia')).toBeTruthy()
  })

  for (const faixa of ['construtor', 'inventor'] as const)
    test(`${faixa}: a tabela, com a ordem e a cópia de um quadro`, async () => {
      montar(faixa, { planos: () => {} })
      expect(await screen.findByText('Na sua faixa: Com o Zappy')).toBeTruthy()
      expect(screen.getAllByRole('button', { name: 'Novo projeto' })).toHaveLength(1)
      for (const nome of ['Abrir cópia de um quadro', 'Meus planos de jogos'])
        expect(await botao(nome)).toBeTruthy()
      expect(nomes()).toEqual(['Aventura', 'Castelo'])
      fireEvent.click(screen.getByRole('tab', { name: 'Mais antigas' }))
      expect(nomes()).toEqual(['Castelo', 'Aventura'])
    })

  test('Arquiteto: as dúvidas abertas levam ao quadro', async () => {
    const { pedidos } = montar('arquiteto')
    const duvidas = await screen.findByRole('region', { name: 'Dúvidas abertas' })
    expect(within(duvidas).getByText('O dragão volta?')).toBeTruthy()
    fireEvent.click(within(duvidas).getByRole('button', { name: 'Abrir quadro: Castelo' }))
    await waitFor(() => expect(pedidos).toContain(`GET /boards/${CASTELO}`))
  })

  test('as versões aparecem no Visionário e no Realizador, e a ordem só no Realizador', async () => {
    for (const [faixa, versoes, ordem] of [
      ['arquiteto', 0, 0],
      ['visionario', 1, 0],
      ['realizador', 1, 3],
      [null, 1, 3],
    ] as const) {
      montar(faixa)
      await botao('Abrir Castelo')
      expect([faixa, screen.queryAllByText(/2 versões/).length]).toEqual([faixa, versoes])
      expect([faixa, screen.queryAllByRole('tab').length]).toEqual([faixa, ordem])
      cleanup()
    }
  })

  test('a miniatura que o servidor desenhou entra na foto', async () => {
    const thumb =
      'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E'
    for (const faixa of ['construtor', 'arquiteto', 'visionario', 'realizador'] as const) {
      montar(faixa, { quadros: QUADROS.map((quadro) => ({ ...quadro, thumb })).slice(0, 1) })
      const [foto] = await screen.findAllByRole('button', { name: 'Abrir Castelo' })
      expect([faixa, foto?.querySelector('img')?.getAttribute('src')]).toEqual([faixa, thumb])
      cleanup()
    }
  })

  test('na primeira vez, cada faixa diz por onde começar', async () => {
    for (const [faixa, frase] of [
      ['faisca', 'Vamos contar a sua primeira ideia?'],
      ['explorador', 'Todo jogo começa com uma ideia. A gente pensa em três quadros!'],
      ['construtor', 'Nenhum quadro ainda'],
      ['visionario', 'Seu portfólio ainda está vazio'],
    ] as const) {
      montar(faixa, { quadros: [] })
      expect(await screen.findByText(frase)).toBeTruthy()
      expect([faixa, screen.queryByRole('button', { name: 'Continuar' }) === null]).toEqual([
        faixa,
        true,
      ])
      cleanup()
    }
  })
})

describe('começar uma ideia', () => {
  test('Explorador: do começo, com a espera, e só abre depois de guardada', async () => {
    const { gravados } = montar('explorador')
    await tocar(/^Do começo/)
    expect(screen.getByText('Preparando os seus quadros')).toBeTruthy()
    await waitFor(() => expect(gravados).toHaveLength(1))
    expect(await screen.findByRole('navigation', { name: 'Ferramentas do quadro' })).toBeTruthy()
  })

  test('não deu para criar: a janela conta, e tentar de novo leva a mesma ideia', async () => {
    let fora = true
    const { gravados } = montar('explorador', {
      recusa: (pedido) => fora && pedido.startsWith('PUT'),
    })
    await tocar(/^Mudar uma pronta/)
    fireEvent.click(
      within(await janela('Qual história você continua?')).getByRole('button', {
        name: 'Usar esta',
      }),
    )
    await janela('Não deu para criar uma ideia nova agora')
    fora = false
    await tocar('Tentar de novo')
    await waitFor(() =>
      expect(gravados.map(({ document }) => document.title)).toEqual([
        HISTORIAS_DO_EXPLORADOR[0]?.titulo ?? '',
      ]),
    )
  })

  test('Faísca: a nova só vai à conta quando ganha algo; a de uma história vai na hora', async () => {
    const { pedidos } = montar('faisca')
    await tocar(/^Nova ideia/)
    await screen.findByText('Quem?')
    expect(pedidos.some((pedido) => pedido.startsWith('PUT'))).toBe(false)
    cleanup()
    const outra = montar('faisca')
    await tocar(/^Começar de uma história/)
    const escolha = await janela('Escolha uma história')
    fireEvent.click(within(escolha).getByRole('button', { name: /^O gato na praia/ }))
    fireEvent.click(within(escolha).getByRole('button', { name: 'Começar' }))
    await waitFor(() => expect(outra.gravados[0]?.document.title).toBe('O gato na praia'))
  })

  test('com cem ideias, a janela explica; as tiradas também contam', async () => {
    const cem = Array.from({ length: 100 }, (_, i) => ({
      id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      title: `Ideia ${i}`,
      revision: 1,
      updatedAt: '2026-12-01T10:00:00.000Z',
    }))
    montar('arquiteto', { quadros: cem })
    await tocar('Nova ideia')
    await janela('Sua galeria chegou ao limite')
    cleanup()
    const { ideaMarks } = marcas([{ id: 'm1', itemId: cem[0]?.id ?? '', expiresAt: daquiAUmMes }])
    montar('explorador', { quadros: cem, ideaMarks })
    await botao(/^Tirei daqui/)
    await tocar(/^Do começo/)
    expect(within(await janela('Seu espaço está cheio')).getByText(/por 30 dias/)).toBeTruthy()
  })

  test('um arquivo de outro lugar não entra; o do Pensa abre como outra ideia', async () => {
    const { gravados } = montar('construtor')
    await botao('Abrir cópia de um quadro')
    const campo = document.querySelector<HTMLInputElement>('input[name="pensa-quadro"]')
    if (!campo) throw new Error('sem o campo do arquivo')
    const escolher = (texto: string) =>
      fireEvent.change(campo, { target: { files: [new File([texto], 'x.json')] } })
    escolher('{}')
    await janela('Este arquivo não é um quadro do Pensa')
    escolher(JSON.stringify({ ...PRONTA, title: 'Do meu amigo' }))
    await waitFor(() => expect(gravados[0]?.document.title).toBe('Do meu amigo'))
  })

  test('na sessão de suporte nada é criado', async () => {
    const { pedidos } = montar('visionario', { readOnly: true })
    await tocar('Nova ideia')
    expect(screen.getAllByText('A sessão de suporte permite somente consultar.')).toHaveLength(2)
    expect(pedidos).toEqual(['GET /boards'])
  })
})

describe('cada ideia', () => {
  test('mudar o nome e copiar gravam na conta', async () => {
    const { gravados } = montar('explorador')
    await tocar('Mais opções de Castelo')
    await tocar(/^Fazer uma cópia/)
    await waitFor(() => expect(gravados.map((g) => g.document.title)).toEqual(['Castelo 2']))
    await tocar('Mais opções de Castelo')
    await tocar(/^Mudar o nome/)
    fireEvent.change(within(await janela('Qual é o nome?')).getByRole('textbox'), {
      target: { value: 'Castelo do dragão' },
    })
    await tocar('Guardar o nome')
    await waitFor(() => expect(gravados.at(-1)?.document.title).toBe('Castelo do dragão'))
  })

  test('sem a caixa de 30 dias, tirar pergunta antes e apaga', async () => {
    const { pedidos } = montar('faisca')
    await tocar('Mais opções de Castelo')
    await tocar('Tirar daqui')
    fireEvent.click(
      within(await janela('Apagar esta ideia de vez?')).getByRole('button', { name: 'Apagar' }),
    )
    await waitFor(() => expect(pedidos).toContain(`DELETE /boards/${CASTELO}`))
  })

  test('com a caixa, a tirada some da lista e volta', async () => {
    const { ideaMarks, resolvidas } = marcas([
      { id: 'm1', itemId: CASTELO, expiresAt: daquiAUmMes },
    ])
    montar('explorador', { ideaMarks })
    await tocar(/^Tirei daqui/)
    await tocar('Trazer de volta Castelo')
    await waitFor(() => expect(resolvidas).toEqual([['m1', 'restored']]))
  })

  test('um pedido reservado por outro aparelho não grava nem confirma o quadro', async () => {
    const { ideaMarks, resolvidas } = marcas([], [{ id: 'm3', itemId: CASTELO, name: 'Vila' }])
    let chamadas = 0
    ideaMarks.claimRename = async () => {
      chamadas++
      return false
    }
    const { gravados } = montar('faisca', { ideaMarks })
    await waitFor(() => expect(chamadas).toBe(1))
    expect(gravados).toEqual([])
    expect(resolvidas).toEqual([])
  })

  test('enquanto falta o recibo do nome a marca continua aberta', async () => {
    const { ideaMarks, resolvidas } = marcas([], [{ id: 'm4', itemId: CASTELO, name: 'Vila' }])
    let conferido = false
    ideaMarks.claimRename = async () => true
    ideaMarks.renameSaved = async (id, nome) => {
      conferido = id === CASTELO && nome === 'Vila'
      return false
    }
    const { gravados } = montar('explorador', { ideaMarks })
    await waitFor(() => expect(conferido).toBe(true))
    expect(gravados).toHaveLength(1)
    expect(resolvidas).toEqual([])
  })

  test('o nome novo do responsável é gravado e confirmado', async () => {
    const { ideaMarks, resolvidas } = marcas(
      [],
      [{ id: 'm2', itemId: CASTELO, name: '  O castelo   do dragão ' }],
    )
    const { gravados } = montar('faisca', { ideaMarks })
    await waitFor(() => expect(resolvidas).toEqual([['m2', 'applied']]))
    expect(gravados[0]?.document.title).toBe('O castelo do dragão')
  })

  test('tirar de dentro do quadro guarda por 30 dias, e a galeria oferece a volta', async () => {
    const { ideaMarks, tiradas } = marcas()
    const { pedidos } = montar('visionario', { ideaMarks })
    await tocar('Abrir Castelo')
    await tocar('Mais opções')
    await tocar('Tirar daqui')
    expect(await screen.findByText('Tirei “Castelo” daqui.')).toBeTruthy()
    expect(tiradas).toEqual([[CASTELO, 'Castelo']])
    expect(pedidos.some((pedido) => pedido.startsWith('DELETE'))).toBe(false)
    expect(nomes()).toEqual(['Aventura'])
    await tocar('Trazer de volta')
    await screen.findByText('A ideia voltou.')
    expect(nomes()).toEqual(['Aventura', 'Castelo'])
  })

  test('a lista que não veio e a ideia que não abriu têm caminho de volta', async () => {
    let fora = true
    montar('arquiteto', { recusa: () => fora })
    await screen.findByText('Suas ideias não vieram agora')
    fora = false
    await tocar('Tentar de novo')
    await botao('Abrir Castelo')
    fora = true
    await tocar('Abrir Castelo')
    await screen.findByText('Esta ideia não abriu agora. Ela continua guardada.')
    fora = false
    await tocar('Tentar de novo')
    expect(await screen.findByRole('navigation', { name: 'Ferramentas do quadro' })).toBeTruthy()
  })
})

describe('Explorador: a ideia vira jogo', () => {
  // Sem o observador, a ideia é lida assim que o cartão aparece.
  const observador = globalThis.IntersectionObserver
  beforeAll(() => {
    Reflect.deleteProperty(globalThis, 'IntersectionObserver')
  })
  afterAll(() => {
    globalThis.IntersectionObserver = observador
  })
  // A história de exemplo já tem cenas antes da leitura. Esperar a capa da ideia testada.
  const lida = (nome: string) =>
    waitFor(() => {
      const capa = screen.getByRole('button', { name: `Abrir ${nome}` })
      expect(capa.querySelector('.pz-tres .pz-cena')).toBeTruthy()
    })

  test('com os três quadros prontos, a galeria pergunta o que vem agora', async () => {
    const onOpenStudio = mock(async () => {})
    montar('explorador', { documento: PRONTA, onOpenStudio })
    await lida('Aventura')
    await tocar('Continuar')
    const pergunta = await janela('Sua ideia está pronta!')
    fireEvent.click(within(pergunta).getByRole('button', { name: 'Fazer no Estúdio' }))
    await waitFor(() => expect(onOpenStudio).toHaveBeenCalledTimes(1))
  })

  test('falta um quadro: a janela diz qual e leva a ele', async () => {
    const [historia] = HISTORIAS_DO_EXPLORADOR
    if (!historia) throw new Error('sem histórias')
    const onOpenStudio = mock(async () => {})
    montar('explorador', { documento: ideiaDaHistoria(historia, 'O sapo'), onOpenStudio })
    await lida('Castelo')
    await tocar('Mais opções de Castelo')
    await tocar(/^Fazer no Estúdio/)
    await janela('Falta desenhar o que acontece')
    await tocar('Continuar a ideia')
    expect(await screen.findByRole('navigation', { name: 'Ferramentas do quadro' })).toBeTruthy()
    expect(onOpenStudio).not.toHaveBeenCalled()
  })

  test('o Estúdio que não abriu: a ideia segue guardada, com nova tentativa', async () => {
    let fora = true
    const onOpenStudio = mock(async () => {
      if (fora) throw new Error('fora do ar')
    })
    montar('explorador', { documento: PRONTA, onOpenStudio })
    await lida('Castelo')
    await tocar('Mais opções de Castelo')
    await tocar(/^Fazer no Estúdio/)
    await janela('O Estúdio não abriu agora')
    fora = false
    await tocar('Tentar de novo')
    await waitFor(() => expect(onOpenStudio).toHaveBeenCalledTimes(2))
  })
})
