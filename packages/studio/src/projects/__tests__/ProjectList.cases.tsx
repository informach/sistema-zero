import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { setStudioZappyVoice } from '../../core/deviceSpeech'
import {
  PROJECT_META_KEY_PREFIX,
  projectMetaKey,
  projectThumbKey,
} from '../../state/projectStorageKeys'
import { fakeUseStore } from '../../testing/fakeIdbStore'

/**
 * "Meus jogos": o que a galeria mostra, os nomes que os e2e usam ('Novo projeto', a busca, a ordem) e
 * o que chega em segundo plano. Sem faixa, é a galeria do Realizador, a original. Arquivo próprio
 * pelo mesmo motivo dos irmãos: o mock de idb-keyval é por arquivo (registry global de mocks).
 */
type KV = Map<IDBValidKey, unknown>
const dbs = new Map<string, KV>()
/** Chaves pedidas em cada `getMany` (para provar a releitura INCREMENTAL da lista). */
const getManyCalls: IDBValidKey[][] = []
/** Atraso injetado no `getMany` do LOTE de metas (a leitura inicial da lista, com muitos projetos). */
let slowMetaBatchMs = 0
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
  getMany: async (keys: IDBValidKey[], store?: { name?: string }) => {
    getManyCalls.push([...keys])
    const allMeta =
      keys.length > 1 &&
      keys.every((k) => typeof k === 'string' && k.startsWith(PROJECT_META_KEY_PREFIX))
    if (allMeta && slowMetaBatchMs > 0) await new Promise((r) => setTimeout(r, slowMetaBatchMs))
    return keys.map((key) => kvOf(store).get(key))
  },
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
const { ProjectList } = await import('../ProjectList')
const { CreatorPresentationProvider } = await import('@sistemazero/ui/creator-presentation')
// As peças chegam sob demanda: já carregadas, a primeira tela não espera por elas.
await Promise.all([
  import('../galeria/galeria-de-jogos'),
  import('../galeria/comecar-um-jogo'),
  import('../../components/projects/NewProjectModal'),
])
const {
  persistProject,
  PROJECT_CHANGED_EVENT,
  PROJECT_THUMB_UPDATED_EVENT,
  deleteProject,
  writeProjectThumb,
  loadProjectById,
} = await import('../../state/persistence')

afterEach(() => {
  cleanup()
  dbs.clear()
  slowMetaBatchMs = 0
})

/** Semeia projetos no "IndexedDB" falso (meta/files/state), como o autosave faria. */
async function seedProjects(): Promise<void> {
  const nave = createEmptyProject('01J00000000000000000000NAV', 'Nave Espacial')
  const acao = createEmptyProject('01J00000000000000000000ACA', 'Jogo de Ação')
  const codigo = {
    ...createEmptyProject('01J00000000000000000000COD', 'Meu Site'),
    mode: 'code' as const,
  }
  await persistProject(nave)
  await persistProject(acao)
  await persistProject(codigo)
}

/** O nome de cada jogo na lista, na ordem da tela. */
const jogos = () =>
  screen
    .queryAllByRole('button', { name: /^Abrir (?!a cópia)/ })
    .map((botao) => (botao.getAttribute('aria-label') ?? '').replace(/^Abrir /, ''))
const comJogos = (quantos: number) =>
  waitFor(() => expect(jogos()).toHaveLength(quantos), { timeout: 3000 })
const novoProjeto = async () =>
  fireEvent.click((await screen.findAllByRole('button', { name: 'Novo projeto' }))[0] as Element)
const naFaixa = (band: string, lista: ReactNode) => (
  <CreatorPresentationProvider value={{ band } as never}>{lista}</CreatorPresentationProvider>
)

describe('ProjectList: a galeria sem faixa é a do Realizador', () => {
  it('a prévia do Mundo 3D exige a indicação do host e a extensão liberada', async () => {
    const lista = (preview: boolean, allowed: string[]) => (
      <ProjectList
        onOpenProject={() => {}}
        theme="light"
        previewWorld3D={preview}
        allowedExtensions={allowed}
      />
    )
    const extensions = ['game-2d', 'game-3d', 'world-3d']
    const view = render(lista(false, extensions))
    await novoProjeto()
    const dialog = within(await screen.findByRole('dialog', { name: 'Novo projeto' }))
    expect(dialog.getByText('Jogo 3D')).toBeTruthy()
    expect(dialog.queryByText('Mundo 3D')).toBeNull()
    view.rerender(lista(true, ['game-2d', 'game-3d']))
    expect(dialog.queryByText('Mundo 3D')).toBeNull()
    view.rerender(lista(true, extensions))
    fireEvent.click(dialog.getByText('Mundo 3D'))
    expect(dialog.getByText('Mundo 3D')).toBeTruthy()
  })

  it('abre a criação sob demanda e recomeça o formulário ao cancelar e abrir novamente', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    expect(screen.queryByRole('dialog') === null).toBe(true)
    await novoProjeto()
    const janela = await screen.findByRole('dialog', { name: 'Novo projeto' })
    const nome = within(janela).getByRole('textbox') as HTMLInputElement
    const padrao = nome.value
    fireEvent.change(nome, { target: { value: 'Rascunho cancelado' } })
    fireEvent.click(within(janela).getByRole('button', { name: 'Agora não' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    await novoProjeto()
    const outra = await screen.findByRole('dialog', { name: 'Novo projeto' })
    expect((within(outra).getByRole('textbox') as HTMLInputElement).value).toBe(padrao)
  })

  it('sem jogos: o recado da primeira vez, começar e trazer um arquivo', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    expect(await screen.findByText('Você ainda não tem projetos')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Meus jogos', level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Trazer um arquivo' })).toBeTruthy()
    expect(screen.queryByRole('searchbox') === null).toBe(true)
    expect(screen.getByText('Nenhum jogo ainda neste aparelho')).toBeTruthy()
  })

  it('um caminho só para trazer: o mesmo campo de arquivo', async () => {
    await seedProjects()
    const { container } = render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    const campos = container.querySelectorAll<HTMLInputElement>('input[type="file"]')
    expect(campos).toHaveLength(1)
    let aberturas = 0
    campos[0]?.addEventListener('click', (evento) => {
      aberturas += 1
      evento.preventDefault()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Trazer um arquivo' }))
    expect(aberturas).toBe(1)
    expect(screen.getByRole('heading', { name: '3 jogos guardados neste aparelho' })).toBeTruthy()
  })

  it('os exemplos só aparecem para a equipe', async () => {
    await seedProjects()
    const view = render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    expect(screen.queryByText('Exemplos do Estúdio') === null).toBe(true)
    view.rerender(<ProjectList onOpenProject={() => {}} theme="light" showExamples />)
    expect(await screen.findByText('Exemplos do Estúdio')).toBeTruthy()
  })
})

describe('ProjectList: busca, filtros e ordem', () => {
  it('a busca casa sem acento e por vários termos, conta e limpa; o filtro se combina', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    // Sem procurar, a conta é uma frase; procurando, é o que o leitor de tela anuncia.
    expect(screen.getByText('Mostrando 3 de 3 jogos')).toBeTruthy()
    expect(screen.queryByRole('status') === null).toBe(true)
    const busca = screen.getByRole('searchbox') as HTMLInputElement
    fireEvent.change(busca, { target: { value: 'ESPAÇIAL' } })
    await waitFor(() => expect(jogos()).toEqual(['Nave Espacial']))
    expect(screen.getByRole('status').textContent).toBe('Mostrando 1 de 3 jogos')
    fireEvent.change(busca, { target: { value: 'dinossauro' } })
    expect(await screen.findByText('Nenhum jogo com “dinossauro”')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
    await comJogos(3)
    fireEvent.click(screen.getByRole('tab', { name: 'Código' }))
    await waitFor(() => expect(jogos()).toEqual(['Meu Site']))
    fireEvent.click(screen.getByRole('tab', { name: 'Blocos' }))
    await comJogos(2)
    fireEvent.change(busca, { target: { value: 'nave' } })
    await waitFor(() => expect(jogos()).toEqual(['Nave Espacial']))
  })

  it('a ordem por nome é a natural do português; por data, a mais recente primeiro', async () => {
    for (const [i, [nome, updatedAt]] of (
      [
        ['Ônibus', 10],
        ['abacaxi', 30],
        ['Zebra', 20],
      ] as const
    ).entries())
      await persistProject({
        ...createEmptyProject(`01J0000000000000000000ORD${i}`, nome),
        updatedAt,
      })
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    expect(jogos()).toEqual(['abacaxi', 'Zebra', 'Ônibus'])
    fireEvent.click(screen.getByRole('tab', { name: 'Nome (A a Z)' }))
    await waitFor(() => expect(jogos()).toEqual(['abacaxi', 'Ônibus', 'Zebra']))
    fireEvent.click(screen.getByRole('tab', { name: 'Mais recentes' }))
    await waitFor(() => expect(jogos()).toEqual(['abacaxi', 'Zebra', 'Ônibus']))
  })
})

describe('ProjectList: atualização incremental', () => {
  it('capa pronta / projeto mudou = relê SÓ aquele card (2 chaves), e apagar tira o card sem recarregar tudo', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    getManyCalls.length = 0
    // A capa da nave ficou pronta (o que a captura do exit faz): só a nave é relida.
    await writeProjectThumb('01J00000000000000000000NAV', 'data:image/jpeg;base64,AAA')
    window.dispatchEvent(
      new CustomEvent(PROJECT_THUMB_UPDATED_EVENT, { detail: '01J00000000000000000000NAV' }),
    )
    await waitFor(() => {
      const img = document.querySelector('img[src="data:image/jpeg;base64,AAA"]')
      expect(img).toBeTruthy()
    })
    const asked = getManyCalls.flat()
    expect(asked).toContain(projectMetaKey('01J00000000000000000000NAV'))
    expect(asked).toContain(projectThumbKey('01J00000000000000000000NAV'))
    expect(asked).not.toContain(projectMetaKey('01J00000000000000000000ACA'))
    // Apagar (o card/restauro/nuvem avisa `PROJECT_CHANGED_EVENT` com deleted): some da lista.
    await deleteProject('01J00000000000000000000ACA')
    await waitFor(() => {
      expect(jogos()).toHaveLength(2)
    })
    expect(jogos().some((name) => name.includes('Jogo de Ação'))).toBe(false)
    // Um projeto NOVO gravado por fora (restauro da nuvem) aparece sozinho.
    await persistProject(createEmptyProject('01J00000000000000000000NOV', 'Chegou da nuvem'), {
      silent: true,
    })
    await waitFor(() => {
      expect(jogos().some((name) => name.includes('Chegou da nuvem'))).toBe(true)
    })
    // Evento SEM id (caminho antigo): recarrega tudo, sem quebrar.
    window.dispatchEvent(new CustomEvent(PROJECT_CHANGED_EVENT))
    await comJogos(3)
  })

  it('um projeto gravado (restauro da nuvem) ENQUANTO a primeira leitura da lista está em voo aparece assim que ela termina (não só no F5)', async () => {
    await seedProjects()
    // A leitura inicial demora (lista grande): o lote de metas leva 300 ms.
    slowMetaBatchMs = 300
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    // Enquanto a lista carrega (o `keys()` já passou, o `getMany` das metas está preso), a
    // descida da nuvem grava um projeto novo — é o fluxo "lista local primeiro, nuvem depois".
    await new Promise((r) => setTimeout(r, 50))
    await persistProject(createEmptyProject('01J00000000000000000000NOV', 'Chegou da nuvem'), {
      silent: true,
    })
    await waitFor(
      () => {
        expect(jogos().some((name) => name.includes('Chegou da nuvem'))).toBe(true)
      },
      { timeout: 3000 },
    )
    expect(jogos()).toHaveLength(4)
  })

  it('vários ids que chegam juntos são relidos num `getMany` só (meta + capa de cada), não um por id', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(3)
    getManyCalls.length = 0
    window.dispatchEvent(
      new CustomEvent(PROJECT_CHANGED_EVENT, { detail: { id: '01J00000000000000000000NAV' } }),
    )
    window.dispatchEvent(
      new CustomEvent(PROJECT_CHANGED_EVENT, { detail: { id: '01J00000000000000000000ACA' } }),
    )
    await waitFor(() => {
      expect(getManyCalls.length).toBeGreaterThan(0)
    })
    await new Promise((r) => setTimeout(r, 100))
    expect(getManyCalls).toHaveLength(1)
    expect(getManyCalls[0]).toHaveLength(4)
  })
})

describe('ProjectList: os jogos que quem hospeda reconhece', () => {
  const PLANO = 'pensa-0123456789abcdef0123456789abcdef'
  const doPlano = (onNavigate = mock()) => [
    {
      key: 'pensa',
      title: 'Jogos dos seus planos',
      description: 'Cada um nasceu de um plano do Pensa.',
      includes: (project: { id: string }) => project.id.startsWith('pensa-'),
      action: { label: 'Abrir meus planos', href: '/pensa', onNavigate },
    },
  ]
  const comPlano = async () => {
    await seedProjects()
    await persistProject(createEmptyProject(PLANO, 'O voo do dragão'))
  }

  it('os do plano ficam juntos, com título, depois dos outros; procurando, tudo numa lista só', async () => {
    await comPlano()
    render(<ProjectList onOpenProject={() => {}} theme="light" sections={doPlano()} />)
    await comJogos(4)
    expect(screen.getByRole('heading', { name: 'Jogos dos seus planos' })).toBeTruthy()
    expect(jogos().at(-1)).toBe('O voo do dragão')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'dragao' } })
    await waitFor(() => expect(jogos()).toEqual(['O voo do dragão']))
    expect(screen.queryByRole('heading', { name: 'Jogos dos seus planos' }) === null).toBe(true)
  })

  it('o atalho é um link: o clique simples navega por quem hospeda, Ctrl fica com o navegador', async () => {
    await comPlano()
    const onNavigate = mock()
    render(<ProjectList onOpenProject={() => {}} theme="light" sections={doPlano(onNavigate)} />)
    const link = await screen.findByRole('link', { name: /Abrir meus planos/ })
    expect(link.getAttribute('href')).toBe('/pensa')
    expect(link.textContent).toContain('Cada um nasceu de um plano do Pensa.')
    fireEvent.click(link, { ctrlKey: true })
    expect(onNavigate).not.toHaveBeenCalled()
    fireEvent.click(link)
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })

  it('sem isso, o jogo do plano fica com os outros', async () => {
    await comPlano()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await comJogos(4)
    expect(screen.queryByRole('heading', { name: 'Jogos dos seus planos' }) === null).toBe(true)
  })
})

describe('ProjectList: começar um jogo na Faísca e no Explorador', () => {
  const ONDE = 'Onde vai ser o seu jogo?'
  type Props = Partial<ComponentProps<typeof ProjectList>>
  const lista = (faixa: 'faisca' | 'explorador', props: Props = {}) =>
    naFaixa(
      faixa,
      <ProjectList
        onOpenProject={() => {}}
        theme="light"
        cenaVivaCreation={faixa}
        allowedExtensions={['cena-viva']}
        {...props}
      />,
    )
  const criarUmJogo = async (nome: RegExp) => {
    fireEvent.click(await screen.findByRole('button', { name: nome }))
    return within(await screen.findByRole('dialog', { name: ONDE }))
  }

  it('Faísca: escolhe a mesa 3D pela figura, começa e o jogo já nasce com nome', async () => {
    const abertos: string[] = []
    const pedidos: string[] = []
    render(
      lista('faisca', {
        onOpenProject: (id) => abertos.push(id),
        initialExtensions: ['cena-viva'],
        authorizeJavaScript: async (kind) => {
          pedidos.push(kind)
        },
      }),
    )
    const janela = await criarUmJogo(/Criar um jogo/)
    // Sem campo de nome nem escolha de linguagem, e sem "Outro jogo" quando não há outro.
    expect(janela.queryByRole('textbox') === null).toBe(true)
    expect(janela.getByRole('button', { name: 'No palco' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(janela.queryByRole('button', { name: /Outro jogo/ }) === null).toBe(true)
    fireEvent.click(janela.getByRole('button', { name: 'Na mesa 3D' }))
    fireEvent.click(janela.getByRole('button', { name: 'Começar' }))
    await waitFor(() => expect(abertos).toHaveLength(1))
    expect(pedidos).toEqual(['classic'])
    const salvo = (await loadProjectById(abertos[0] as string)) as {
      name?: string
      installedExtensions?: { id: string }[]
      blocksState?: { szCenaViva?: { palco?: string } }
    } | null
    expect(salvo?.name).toBe('Zappy na mesa')
    expect(salvo?.installedExtensions?.map(({ id }) => id)).toEqual(['cena-viva'])
    expect(salvo?.blocksState?.szCenaViva?.palco).toBe('3d')
  })

  it('Explorador: o lugar com a frase, o nome escolhido e os outros tipos de jogo', async () => {
    const abertos: string[] = []
    render(
      lista('explorador', {
        onOpenProject: (id) => abertos.push(id),
        allowedExtensions: ['cena-viva', 'game-2d'],
      }),
    )
    let janela = await criarUmJogo(/Começar do zero/)
    expect(janela.getByText('Os personagens andam na tela')).toBeTruthy()
    fireEvent.click(janela.getByRole('button', { name: /^Outro jogo/ }))
    fireEvent.click(janela.getByRole('button', { name: 'Continuar' }))
    const tipos = within(await screen.findByRole('dialog', { name: 'Outros tipos de jogo' }))
    // O que ainda não ganhou diz como chega, sem botão.
    expect(tipos.getByRole('button', { name: 'Escolher Jogo 2D' })).toBeTruthy()
    expect(tipos.queryByRole('button', { name: 'Escolher Jogo 3D' }) === null).toBe(true)
    expect(tipos.getByText('Abre quando você ganhar os blocos do 3D.')).toBeTruthy()
    fireEvent.click(tipos.getByRole('button', { name: 'Voltar' }))
    janela = within(await screen.findByRole('dialog', { name: ONDE }))
    fireEvent.click(janela.getByRole('button', { name: 'Continuar' }))
    const nome = within(await screen.findByRole('dialog', { name: 'Seu jogo novo' }))
    fireEvent.change(nome.getByLabelText('Nome do jogo'), { target: { value: 'Pulo do sapo' } })
    fireEvent.click(nome.getByRole('button', { name: 'Trocar' }))
    expect(nome.getByText('Onde vai ser: Na mesa 3D')).toBeTruthy()
    fireEvent.click(nome.getByRole('button', { name: 'Criar e abrir' }))
    await waitFor(() => expect(abertos).toHaveLength(1))
    const salvo = (await loadProjectById(abertos[0] as string)) as {
      name?: string
      blocksState?: { szCenaViva?: { palco?: string } }
    } | null
    expect(salvo?.name).toBe('Pulo do sapo')
    expect(salvo?.blocksState?.szCenaViva?.palco).toBe('3d')
  })

  it('Faísca com outros jogos liberados: "Outro jogo" abre a janela de projeto', async () => {
    for (const props of [
      { allowedExtensions: ['cena-viva', 'game-2d'] },
      { cenaVivaOtherGames: true },
    ]) {
      const view = render(lista('faisca', props))
      const janela = await criarUmJogo(/Criar um jogo/)
      fireEvent.click(janela.getByRole('button', { name: 'Outro jogo' }))
      fireEvent.click(janela.getByRole('button', { name: 'Começar' }))
      expect(await screen.findByRole('dialog', { name: 'Novo projeto' })).toBeTruthy()
      view.unmount()
    }
  })

  it('Faísca: a pergunta é dita no próprio toque (o iOS só libera a voz assim)', async () => {
    const ditas: string[] = []
    const desligar = setStudioZappyVoice({
      ready: (texto) => {
        ditas.push(texto)
        return null
      },
      resolve: async () => null,
    })
    const win = window as unknown as Record<string, unknown>
    const antes = { synth: win.speechSynthesis, fala: win.SpeechSynthesisUtterance }
    win.speechSynthesis = { cancel() {}, getVoices: () => [], speak() {} }
    win.SpeechSynthesisUtterance = class {
      lang = ''
      rate = 1
      voice: unknown = null
      constructor(public text: string) {}
    }
    try {
      render(lista('faisca'))
      fireEvent.click(await screen.findByRole('button', { name: /Criar um jogo/ }))
      expect(ditas).toEqual([`${ONDE} No palco ou Na mesa 3D?`])
    } finally {
      desligar()
      if (antes.synth === undefined) delete win.speechSynthesis
      else win.speechSynthesis = antes.synth
      if (antes.fala === undefined) delete win.SpeechSynthesisUtterance
      else win.SpeechSynthesisUtterance = antes.fala
    }
  })

  it('a falha diz o porquê: a recusa do servidor ou a rede', async () => {
    const { StudioCreationRefusedError } = await import('@sistemazero/core/studio/creation-refusal')
    for (const [erro, titulo] of [
      [
        new StudioCreationRefusedError('Conclua um curso.'),
        'Este jogo ainda não está liberado para você',
      ],
      [new TypeError('Failed to fetch'), 'Não deu para criar o jogo agora'],
    ] as const) {
      const view = render(
        lista('faisca', {
          authorizeJavaScript: async () => {
            throw erro
          },
        }),
      )
      const janela = await criarUmJogo(/Criar um jogo/)
      fireEvent.click(janela.getByRole('button', { name: 'Começar' }))
      expect(await screen.findByRole('dialog', { name: titulo })).toBeTruthy()
      view.unmount()
    }
  })

  it('começar de um pronto: um jogo novo com o nome do modelo', async () => {
    const abertos: string[] = []
    render(lista('faisca', { onOpenProject: (id) => abertos.push(id) }))
    fireEvent.click(await screen.findByRole('button', { name: /Começar de um modelo/ }))
    const janela = within(await screen.findByRole('dialog', { name: 'Começar de um modelo' }))
    const prontos = janela.getAllByRole('button', { pressed: false })
    fireEvent.click(prontos[0] as Element)
    const nome = prontos[0]?.querySelector('.kz-nome')?.textContent
    fireEvent.click(janela.getByRole('button', { name: 'Começar' }))
    await waitFor(() => expect(abertos).toHaveLength(1))
    expect((await loadProjectById(abertos[0] as string))?.name).toBe(nome)
  })

  it('sem a Cena Viva liberada, criar um jogo é a janela de projeto', async () => {
    render(lista('faisca', { allowedExtensions: ['game-2d'] }))
    fireEvent.click(await screen.findByRole('button', { name: /Criar um jogo/ }))
    expect(await screen.findByRole('dialog', { name: 'Novo projeto' })).toBeTruthy()
  })
})
