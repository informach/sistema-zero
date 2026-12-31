import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { fakeUseStore } from '../../testing/fakeIdbStore'

/**
 * A lista de projetos com o que vem de quem hospeda: a volta para Criar, o que está na conta, as
 * marcas do servidor ("Tirar daqui" por 30 dias) e a faixa, que chega pelo
 * `CreatorPresentationProvider`. Arquivo próprio pelo mesmo motivo dos irmãos: o mock de idb-keyval é
 * por arquivo.
 */
type KV = Map<IDBValidKey, unknown>
const dbs = new Map<string, KV>()
const kvOf = (store?: { name?: string }): KV => {
  const key = store?.name ?? ''
  let kv = dbs.get(key)
  if (!kv) {
    kv = new Map()
    dbs.set(key, kv)
  }
  return kv
}

mock.module('idb-keyval', () => ({
  createStore: (dbName: string) => fakeUseStore(dbName),
  get: async (key: IDBValidKey, store?: { name?: string }) => kvOf(store).get(key),
  getMany: async (keys: IDBValidKey[], store?: { name?: string }) =>
    keys.map((key) => kvOf(store).get(key)),
  set: async (key: IDBValidKey, value: unknown, store?: { name?: string }) => {
    kvOf(store).set(key, value)
  },
  setMany: async (pairs: Array<[IDBValidKey, unknown]>, store?: { name?: string }) => {
    for (const [key, value] of pairs) kvOf(store).set(key, value)
  },
  del: async (key: IDBValidKey, store?: { name?: string }) => {
    kvOf(store).delete(key)
  },
  delMany: async (keys: IDBValidKey[], store?: { name?: string }) => {
    for (const key of keys) kvOf(store).delete(key)
  },
  keys: async (store?: { name?: string }) => [...kvOf(store).keys()],
  update: async (
    key: IDBValidKey,
    updater: (old: unknown) => unknown,
    store?: { name?: string },
  ) => {
    const kv = kvOf(store)
    kv.set(key, updater(kv.get(key)))
  },
}))

const { createEmptyProject } = await import('#core')
const { persistProject } = await import('../../state/persistence')
const { ProjectList } = await import('../ProjectList')
const { StudioHostChromeProvider } = await import('../../studio/host-chrome')
const { CreatorPresentationProvider } = await import('@sistemazero/ui/creator-presentation')
const { creatorPedagogicalPresentation } = await import('@sistemazero/core/creator-tools')
type AgeBand = import('@sistemazero/core/age-bands').AgeBand
type StudioHostChrome = import('../../studio/host-chrome').StudioHostChrome

afterEach(() => {
  cleanup()
  dbs.clear()
})

const AAA = '01J00000000000000000000AAA'
const BBB = '01J00000000000000000000BBB'
const gravar = (id: string, nome: string) => persistProject(createEmptyProject(id, nome))
const guardado = (id: string) =>
  [...dbs.values()].some((kv) =>
    [...kv.keys()].some((k) => String(k).endsWith(`project-meta:${id}`)),
  )
const chrome = (dela: Partial<StudioHostChrome> = {}): StudioHostChrome => ({
  menu: null,
  status: null,
  back: null,
  account: null,
  ...dela,
})
const lista = (
  dela: Partial<StudioHostChrome> = {},
  faixa: AgeBand = 'realizador',
  props: Partial<ComponentProps<typeof ProjectList>> = {},
) => (
  <StudioHostChromeProvider value={chrome(dela)}>
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', faixa)}>
      <ProjectList onOpenProject={() => {}} theme="light" {...props} />
    </CreatorPresentationProvider>
  </StudioHostChromeProvider>
)
const botao = (name: string | RegExp) => screen.findByRole('button', { name }, { timeout: 5000 })
const naoHa = (papel: string, name: string | RegExp) =>
  expect(screen.queryByRole(papel, { name }) === null).toBe(true)
const naoDiz = (texto: string | RegExp) => expect(screen.queryByText(texto) === null).toBe(true)

describe('ProjectList e quem hospeda', () => {
  it('a volta para Criar é um link, e o clique simples é de quem hospeda', async () => {
    const onNavigate = mock(() => {})
    render(lista({ back: { label: 'Voltar para Criar', href: '/criar', onNavigate } }))
    const seta = await screen.findByRole('link', { name: /Voltar para Criar/ })
    expect(seta.getAttribute('href')).toBe('/criar')
    // Com Ctrl (ou Cmd) o navegador cuida.
    fireEvent.click(seta, { ctrlKey: true })
    expect(onNavigate).toHaveBeenCalledTimes(0)
    const simples = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    seta.dispatchEvent(simples)
    expect(onNavigate).toHaveBeenCalledTimes(1)
    expect(simples.defaultPrevented).toBe(true)
  })

  it('só diz "na sua conta" quando a conta já guardou tudo', async () => {
    await gravar(AAA, 'Nave')
    await gravar(BBB, 'Pong')
    const account = { label: 'Guardado na sua conta' }
    const casos: [Partial<StudioHostChrome>, string][] = [
      [{ account }, 'na sua conta'],
      [{}, 'neste aparelho'],
      [
        {
          account,
          status: {
            tone: 'warn',
            icon: 'offline',
            label: 'Sem internet agora',
            text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
          },
        },
        'neste aparelho',
      ],
      [
        {
          account,
          status: {
            tone: 'danger',
            icon: 'alert',
            label: 'Não consegui guardar',
            text: 'Não consegui guardar na sua conta. Vou tentar de novo.',
          },
        },
        'neste aparelho',
      ],
      [
        {
          account,
          status: {
            tone: 'muted',
            icon: 'upload',
            label: 'Guardando…',
            text: 'Guardando na sua conta…',
          },
        },
        'neste aparelho',
      ],
    ]
    for (const [dela, onde] of casos) {
      const { unmount } = render(lista(dela))
      expect(
        await screen.findByRole(
          'heading',
          { name: `2 jogos guardados ${onde}` },
          { timeout: 5000 },
        ),
      ).toBeTruthy()
      unmount()
    }
  })

  it('não anuncia uma galeria vazia enquanto a conta ainda responde', async () => {
    const vazia = /Toque em Criar um jogo e faça o primeiro!/
    const view = render(lista({}, 'faisca'))
    await screen.findByText(vazia)
    view.rerender(lista({ syncing: true }, 'faisca'))
    await screen.findByText('Abrindo os seus jogos')
    naoDiz(vazia)
    view.rerender(lista({}, 'faisca'))
    await screen.findByText(vazia)
  })
})

describe('ProjectList e as marcas do servidor', () => {
  const marcas = (
    lista: { checkedAt: string; removed: unknown[]; renames: unknown[] },
    log: string[],
  ) =>
    ({
      list: async () => lista,
      remove: async (itemId: string, name: string) => {
        log.push(`remove ${itemId} ${name}`)
      },
      resolve: async (id: string, acao: string) => {
        log.push(`${id} ${acao}`)
      },
    }) as never

  it('só apaga o jogo quando o servidor confirma o fim do prazo, mesmo no limite', async () => {
    await gravar(AAA, 'Sol')
    const log: string[] = []
    const expiresAt = '2999-01-01T00:00:00.000Z'
    const gameMarks = marcas(
      { checkedAt: expiresAt, removed: [{ id: 'm3', itemId: AAA, expiresAt }], renames: [] },
      log,
    )
    render(lista({}, 'faisca', { gameMarks }))
    await waitFor(() => expect(log).toEqual(['m3 deleted']))
    expect(guardado(AAA)).toBe(false)
  })

  it('esconde o tirado, aplica o nome novo e "Tirar daqui" guarda a marca', async () => {
    await gravar(AAA, 'Nave')
    await gravar(BBB, 'Praia')
    const log: string[] = []
    const gameMarks = marcas(
      {
        // O aparelho já passou do prazo, o servidor ainda permite trazer de volta.
        checkedAt: '2020-01-01T00:00:00.000Z',
        removed: [{ id: 'm1', itemId: BBB, expiresAt: '2020-01-02T00:00:00.000Z' }],
        renames: [{ id: 'm2', itemId: AAA, name: 'Foguete' }],
      },
      log,
    )
    render(lista({}, 'faisca', { gameMarks }))
    await botao('Abrir Foguete')
    naoHa('button', 'Abrir Praia')
    expect(log).toEqual(['m2 applied'])
    fireEvent.click(await botao('Mais opções de Foguete'))
    fireEvent.click(await botao('Tirar daqui'))
    naoHa('button', 'Abrir Foguete')
    // Recarregar durante a janela de desfazer não pode perder a retirada.
    expect(log).toEqual(['m2 applied', `remove ${AAA} Foguete`])
    // Os dois continuam no aparelho.
    expect([guardado(AAA), guardado(BBB)]).toEqual([true, true])
  }, 20_000)
})

describe('ProjectList em cada faixa', () => {
  async function naFaixa(faixa: AgeBand, props: Partial<ComponentProps<typeof ProjectList>> = {}) {
    await gravar(AAA, 'Nave')
    return mostrar(faixa, props)
  }
  async function mostrar(faixa: AgeBand, props: Partial<ComponentProps<typeof ProjectList>> = {}) {
    const view = render(lista({}, faixa, props))
    await screen.findAllByRole('button', { name: 'Abrir Nave' }, { timeout: 15_000 })
    return view
  }

  it('Faísca: continuar, os começos e as fotos, sem arquivo, busca nem data', async () => {
    const { container } = await naFaixa('faisca')
    expect(screen.getByRole('heading', { level: 1, name: 'Meus jogos' })).toBeTruthy()
    expect(screen.getByText('Toque num jogo para continuar. Ou comece um novo!')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Continuar/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Criar um jogo/ })).toBeTruthy()
    // Sem a Cena Viva, não há modelos.
    naoHa('button', /Começar de um modelo/)
    naoHa('button', 'Trazer um arquivo')
    naoHa('searchbox', /./)
    naoDiz(/JavaScript|Mudou hoje/)
    // A foto de quem não tem capa é a do lugar do jogo.
    await waitFor(() => expect(screen.getByText('Outro jogo')).toBeTruthy())
    expect(container.querySelector('[data-band="faisca"]') !== null).toBe(true)
  })

  it('Faísca: "Mais" só copia e tira; a cópia ganha o próximo número', async () => {
    await naFaixa('faisca')
    fireEvent.click(await botao('Mais opções de Nave'))
    const janela = within(await screen.findByRole('dialog', { name: 'Nave' }))
    expect(janela.queryByRole('button', { name: /Mudar o nome/ }) === null).toBe(true)
    expect(janela.queryByRole('button', { name: /Baixar/ }) === null).toBe(true)
    fireEvent.click(janela.getByRole('button', { name: 'Fazer uma cópia' }))
    expect(await screen.findByText('Pronto! Fiz uma cópia.', {}, { timeout: 5000 })).toBeTruthy()
    expect(await botao('Abrir Nave 2')).toBeTruthy()
  })

  it('Explorador: tirar some na hora, "Trazer de volta" devolve e o jogo segue guardado', async () => {
    const gameMarks = {
      list: async () => ({ checkedAt: '2020-01-01T00:00:00.000Z', removed: [], renames: [] }),
      remove: async () => {},
      resolve: async () => {},
    } as never
    await naFaixa('explorador', { gameMarks })
    expect(screen.getByRole('button', { name: /^Continuar/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tem um jogo num arquivo\?/ })).toBeTruthy()
    fireEvent.click(await botao('Mais opções de Nave'))
    fireEvent.click(await botao(/^Tirar daqui/))
    naoHa('button', 'Abrir Nave')
    expect(await screen.findByText('Tirei “Nave” daqui.')).toBeTruthy()
    fireEvent.click(await botao('Trazer de volta'))
    expect((await screen.findAllByRole('button', { name: 'Abrir Nave' })).length).toBeGreaterThan(0)
    expect(guardado(AAA)).toBe(true)
  }, 20_000)

  it('sem a caixa de 30 dias, tirar pergunta antes e apaga de vez', async () => {
    await naFaixa('realizador')
    fireEvent.click(await botao('Mais opções de Nave'))
    fireEvent.click(await botao(/^Tirar daqui/))
    const janela = within(await screen.findByRole('dialog', { name: 'Apagar este jogo de vez?' }))
    fireEvent.click(janela.getByRole('button', { name: 'Agora não' }))
    expect(guardado(AAA)).toBe(true)
    fireEvent.click(await botao('Mais opções de Nave'))
    fireEvent.click(await botao(/^Tirar daqui/))
    fireEvent.click(await botao('Apagar'))
    await waitFor(() => expect(guardado(AAA)).toBe(false))
    expect(await screen.findByText('Você ainda não tem projetos')).toBeTruthy()
  })

  it('Construtor: a abertura da faixa, a tabela e a ordem; o nome muda na própria linha', async () => {
    await naFaixa('construtor')
    expect(screen.getByText(/Na sua faixa: Jogo 2D/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Novo projeto' })).toHaveLength(1)
    const tabela = screen.getByRole('table', { name: 'Meus jogos' })
    expect(tabela.textContent).toContain('JavaScript, com blocos')
    expect(screen.getByRole('tab', { name: 'Nome (A a Z)' })).toBeTruthy()
    fireEvent.click(await botao('Mais opções de Nave'))
    fireEvent.click(await botao(/^Mudar o nome/))
    fireEvent.change(await screen.findByLabelText('Nome de Nave'), {
      target: { value: 'Foguete' },
    })
    fireEvent.click(await botao('Guardar'))
    await screen.findAllByRole('button', { name: 'Abrir Foguete' }, { timeout: 5000 })
    expect(screen.getByText('Mudei o nome.')).toBeTruthy()
  })

  it('Inventor: a tabela, com o jogo 3D na abertura', async () => {
    await naFaixa('inventor')
    expect(screen.getByText(/Na sua faixa: Jogo 2D e 3D/)).toBeTruthy()
    expect(screen.getByRole('table', { name: 'Meus jogos' })).toBeTruthy()
  })

  it('do Arquiteto em diante, cartões com um começo só no alto; o Realizador tem os dois', async () => {
    await gravar(AAA, 'Nave')
    for (const [faixa, comecos] of [
      ['arquiteto', 1],
      ['visionario', 1],
      ['realizador', 2],
    ] as const) {
      const { unmount } = await mostrar(faixa)
      expect(screen.queryByRole('table') === null).toBe(true)
      expect(screen.getAllByRole('button', { name: /^Novo projeto/ })).toHaveLength(comecos)
      unmount()
    }
  })

  it('Realizador com o essencial da faixa: o projeto novo já nasce com o Jogo de Treino', async () => {
    const abrir = mock((_: string) => {})
    render(
      lista({}, 'realizador', {
        onOpenProject: abrir,
        allowedExtensions: ['jogo-de-treino'],
        initialExtensions: ['jogo-de-treino'],
        grantedBlockIds: ['sz_jt_mechanic'],
      }),
    )
    fireEvent.click((await screen.findAllByRole('button', { name: /^Novo projeto/ }))[0] as Element)
    const janela = within(await screen.findByRole('dialog'))
    const comeco = janela.getByRole('button', { name: /^Jogo de Treino/ })
    expect(comeco.getAttribute('aria-pressed')).toBe('true')
    expect(janela.queryByRole('button', { name: /^Jogo 2D/ }) === null).toBe(true)
    fireEvent.click(janela.getByRole('button', { name: /^Criar/ }))
    await waitFor(() => expect(abrir).toHaveBeenCalledTimes(1))
  })

  it('só o Visionário e o Realizador contam as versões guardadas nos blocos', async () => {
    await persistProject({
      ...createEmptyProject(AAA, 'Nave'),
      blockVersions: [1, 2].map((i) => ({
        id: `v${i}`,
        name: `Versão ${i}`,
        createdAt: 1_765_000_000_000 + i,
        blocksState: { blocks: { languageVersion: 0, blocks: [] } },
      })),
    })
    for (const [faixa, conta] of [
      ['arquiteto', false],
      ['visionario', true],
    ] as const) {
      const { unmount } = render(lista({}, faixa))
      await botao('Abrir Nave')
      expect(screen.queryByText(/2 versões/) !== null).toBe(conta)
      naoDiz(/Publicado/)
      unmount()
    }
  })

  it('sem jogos: cada faixa com a sua frase e o seu começo', async () => {
    for (const [faixa, frase, comeco] of [
      ['faisca', /Toque em Criar um jogo e faça o primeiro!/, /Criar um jogo/],
      ['explorador', /Vamos fazer o seu primeiro jogo\?/, /Começar do zero/],
      ['construtor', 'Nenhum projeto ainda', 'Novo projeto'],
      ['arquiteto', 'Use “Novo projeto” para começar.', 'Novo projeto'],
      ['visionario', 'Seu portfólio ainda está vazio', 'Novo projeto'],
    ] as const) {
      const { unmount } = render(lista({}, faixa))
      expect(await screen.findByText(frase, {}, { timeout: 5000 })).toBeTruthy()
      expect(screen.getAllByRole('button', { name: comeco })).toHaveLength(1)
      naoHa('button', /^Continuar/)
      unmount()
    }
  })
})
