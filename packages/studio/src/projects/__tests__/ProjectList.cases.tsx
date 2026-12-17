import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { setStudioZappyVoice } from '../../core/deviceSpeech'
import {
  PROJECT_META_KEY_PREFIX,
  projectMetaKey,
  projectThumbKey,
} from '../../state/projectStorageKeys'
import { fakeUseStore } from '../../testing/fakeIdbStore'

/**
 * Fumaça da HOME do Estúdio ("Meus Jogos", padrão visual do Pinta): trava o
 * copy do cabeçalho E os nomes acessíveis que os specs e2e usam para entrar
 * ('+ Novo projeto', busca, ordenação). Arquivo próprio pelo mesmo motivo dos
 * irmãos: o mock de idb-keyval é por arquivo (registry global de mocks).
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

const { t, createEmptyProject } = await import('#core')
const { ProjectList } = await import('../ProjectList')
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

const cardNames = () =>
  screen
    .queryAllByRole('button', { name: /^Abrir projeto / })
    .map((b) => b.getAttribute('aria-label') ?? '')

describe('ProjectList — home "Meus Jogos" (padrão Pinta)', () => {
  it('abre a criação sob demanda e recomeça o formulário ao cancelar e abrir novamente', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
    const dialog = await screen.findByRole('dialog', { name: t('projects.newModal.title') })
    const name = within(dialog).getByRole('textbox') as HTMLInputElement
    const defaultName = name.value
    fireEvent.change(name, { target: { value: 'Rascunho cancelado' } })
    fireEvent.click(within(dialog).getByRole('button', { name: t('projects.newModal.cancel') }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
    const reopened = await screen.findByRole('dialog', { name: t('projects.newModal.title') })
    expect((within(reopened).getByRole('textbox') as HTMLInputElement).value).toBe(defaultName)
  })
  it('abre com o cabeçalho novo e os nomes acessíveis dos e2e intactos', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    // Copy do cabeçalho (decisão da usuária, imagem-modelo).
    expect(screen.getByRole('heading', { name: 'Meus Jogos' })).toBeTruthy()
    expect(screen.getByText('Dê vida aos seus jogos...')).toBeTruthy()
    expect(screen.getByRole('heading', { name: t('projects.title') })).toBeTruthy()
    // Nomes que os specs e2e usam para navegar — NÃO renomear.
    expect(screen.getByRole('button', { name: '+ Novo projeto' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Importar' })).toBeTruthy()
    expect(screen.getByLabelText(t('projects.sort'))).toBeTruthy()
    expect(screen.getByLabelText(t('projects.search'))).toBeTruthy()
    // Lista vazia carregada → estado de primeiro uso (sem exemplos p/ cliente).
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
  })
})

describe('ProjectList — busca e filtro de modo', () => {
  it('a busca casa sem acento e por vários termos, mostra o contador e limpa; o filtro de modo se combina', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    const search = screen.getByLabelText(t('projects.search')) as HTMLInputElement
    fireEvent.change(search, { target: { value: 'ESPAÇIAL' } })
    await waitFor(() => {
      expect(cardNames()).toEqual([expect.stringContaining('Nave Espacial')])
    })
    expect(screen.getByRole('status').textContent).toBe(t('projects.searchCountOne', { total: 3 }))
    // Só símbolos ("!!!") normalizam para nenhum termo: casa tudo e NÃO conta como filtro.
    fireEvent.change(search, { target: { value: '!!!' } })
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    expect(screen.queryByRole('status')).toBeNull()
    // Nada casa: mensagem + "limpar busca e filtros" (limpa os dois).
    fireEvent.change(search, { target: { value: 'dinossauro' } })
    await waitFor(() => {
      expect(screen.getByText(t('projects.emptySearch'))).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: t('projects.searchClearAll') }))
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    // Modo Código: só o site; Blocos: os dois de blocos.
    const modes = screen.getByRole('group', { name: t('projects.filterMode') })
    fireEvent.click(within(modes).getByRole('button', { name: /Código/ }))
    await waitFor(() => {
      expect(cardNames()).toEqual([expect.stringContaining('Meu Site')])
    })
    fireEvent.click(within(modes).getByRole('button', { name: /Blocos/ }))
    await waitFor(() => {
      expect(cardNames()).toHaveLength(2)
    })
    // Blocos + "nave": só a nave.
    fireEvent.change(search, { target: { value: 'nave' } })
    await waitFor(() => {
      expect(cardNames()).toEqual([expect.stringContaining('Nave Espacial')])
    })
  })
})

describe('ProjectList — atualização incremental', () => {
  it('capa pronta / projeto mudou = relê SÓ aquele card (2 chaves), e apagar tira o card sem recarregar tudo', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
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
      expect(cardNames()).toHaveLength(2)
    })
    expect(cardNames().some((name) => name.includes('Jogo de Ação'))).toBe(false)
    // Um projeto NOVO gravado por fora (restauro da nuvem) aparece sozinho.
    await persistProject(createEmptyProject('01J00000000000000000000NOV', 'Chegou da nuvem'), {
      silent: true,
    })
    await waitFor(() => {
      expect(cardNames().some((name) => name.includes('Chegou da nuvem'))).toBe(true)
    })
    // Evento SEM id (caminho antigo): recarrega tudo, sem quebrar.
    window.dispatchEvent(new CustomEvent(PROJECT_CHANGED_EVENT))
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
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
        expect(cardNames().some((name) => name.includes('Chegou da nuvem'))).toBe(true)
      },
      { timeout: 3000 },
    )
    expect(cardNames()).toHaveLength(4)
  })

  it('ordenação por nome usa o `Collator` pt-BR (acentos e maiúsculas na ordem natural, como o `localeCompare` anterior); por data, a mais recente primeiro', async () => {
    await persistProject({
      ...createEmptyProject('01J00000000000000000000ORD1', 'Ônibus'),
      updatedAt: 10,
    })
    await persistProject({
      ...createEmptyProject('01J00000000000000000000ORD2', 'abacaxi'),
      updatedAt: 30,
    })
    await persistProject({
      ...createEmptyProject('01J00000000000000000000ORD3', 'Zebra'),
      updatedAt: 20,
    })
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    // Padrão: mais recente primeiro.
    expect(cardNames()).toEqual([
      'Abrir projeto abacaxi',
      'Abrir projeto Zebra',
      'Abrir projeto Ônibus',
    ])
    fireEvent.change(screen.getByRole('combobox', { name: t('projects.sort') }), {
      target: { value: 'name' },
    })
    await waitFor(() => {
      expect(cardNames()).toEqual([
        'Abrir projeto abacaxi',
        'Abrir projeto Ônibus',
        'Abrir projeto Zebra',
      ])
    })
  })

  it('vários ids que chegam juntos são relidos num `getMany` só (meta + capa de cada), não um por id', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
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

/**
 * Cabeçalho de DUAS linhas (07/09/2026): o "Meus projetos" vira heading só para o leitor de
 * tela, o rodapé "Mostrando N de M projetos" é frase permanente (e `role="status"` SÓ ao
 * filtrar), os jogos prontos abrem entre a barra de ferramentas e a grade, e a ajuda do rodapé
 * os abre também.
 */
describe('ProjectList — cabeçalho de duas linhas', () => {
  it('sem filtro o rodapé é uma frase sem role; ao filtrar vira o ÚNICO status', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    expect(screen.getByText(t('projects.searchCount', { shown: 3, total: 3 }))).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    // O heading da seção segue no DOM (só para o leitor), e a legend nomeia o grupo de chips.
    expect(screen.getByRole('heading', { name: t('projects.title') }).className).toContain(
      'sr-only',
    )
    const modos = screen.getByRole('group', { name: t('projects.filterMode') })
    fireEvent.click(within(modos).getByRole('button', { name: /Código/ }))
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(
        t('projects.searchCountOne', { total: 3 }),
      )
    })
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('"Ver os jogos prontos" abre o painel ENTRE a barra e a grade; a ajuda do rodapé também', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" showExamples />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    const abrir = screen.getByRole('button', { name: t('kits.show') })
    expect(abrir.getAttribute('aria-expanded')).toBe('false')
    expect(document.getElementById('sz-kits-panel')).toBeNull()
    fireEvent.click(abrir)
    const fechar = screen.getByRole('button', { name: t('kits.hide') })
    expect(fechar.getAttribute('aria-expanded')).toBe('true')
    const painel = document.getElementById('sz-kits-panel') as HTMLElement
    expect(painel).not.toBeNull()
    const primeiroCard = screen.getAllByRole('button', { name: /^Abrir projeto / })[0] as Element
    // O painel vem ANTES do primeiro card no DOM (entre a barra e a grade).
    const posicao = painel.compareDocumentPosition(primeiroCard)
    expect(Boolean(posicao & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    fireEvent.click(fechar)
    expect(document.getElementById('sz-kits-panel')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: t('projects.help') }))
    await waitFor(() => {
      expect(document.getElementById('sz-kits-panel')).not.toBeNull()
    })
  })

  it('o cartão "Novo projeto" abre a grade, tem nome próprio e some quando a lista é filtrada', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    // ⚠️ 3 s, como o teste da descida em voo: rodando o arquivo SOZINHO a primeira leitura da
    // lista passava dos 1000 ms de fábrica (1,2 s medido) e o caso reprovava só em isolamento.
    await waitFor(
      () => {
        expect(cardNames()).toHaveLength(3)
      },
      { timeout: 3000 },
    )
    const novo = screen.getByRole('button', { name: /^Novo projeto Comece do zero no Estúdio\.$/ })
    // O PRIMEIRO da grade, antes dos projetos.
    const grade = novo.parentElement as HTMLElement
    expect(grade.className).toContain('sz-tool-grid')
    expect(grade.firstElementChild).toBe(novo)
    // Nome diferente do botão do cabeçalho: o "+ Novo projeto" dos e2e continua único.
    expect(screen.getAllByRole('button', { name: '+ Novo projeto' })).toHaveLength(1)
    fireEvent.click(novo)
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: t('projects.newModal.cancel') }))

    const modos = screen.getByRole('group', { name: t('projects.filterMode') })
    fireEvent.click(within(modos).getByRole('button', { name: /Código/ }))
    await waitFor(() => {
      expect(cardNames()).toHaveLength(1)
    })
    expect(screen.queryByRole('button', { name: /^Novo projeto Comece/ })).toBeNull()
  })

  it('a lista vazia mostra o recado e o cartão "Novo projeto" sozinho, sem a faixa lilás', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    expect(screen.getByRole('button', { name: /^Novo projeto Comece/ })).toBeTruthy()
    // "N projetos guardados" só faz sentido com projetos.
    expect(
      screen.queryByRole('heading', { name: /guardados? (na sua conta|neste aparelho)/ }),
    ).toBeNull()
  })

  it('"Importar um jogo" do cartão lilás usa o MESMO input do "Importar" do cabeçalho', async () => {
    await seedProjects()
    const { container } = render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    // Um input só na página inteira: dois seriam dois caminhos de import para manter iguais.
    const inputs = container.querySelectorAll('input[type="file"]')
    expect(inputs).toHaveLength(1)
    const input = inputs[0] as HTMLInputElement
    let aberturas = 0
    input.addEventListener('click', (event) => {
      aberturas += 1
      event.preventDefault()
    })
    expect(
      screen.getByRole('heading', { name: '3 projetos guardados neste aparelho' }),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: t('projects.importCta') }))
    expect(aberturas).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Importar' }))
    expect(aberturas).toBe(2)
  })

  it('sem os jogos prontos (cliente) não há botão nem ajuda', async () => {
    await seedProjects()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(3)
    })
    expect(screen.queryByRole('button', { name: t('kits.show') })).toBeNull()
    expect(screen.queryByRole('button', { name: t('projects.help') })).toBeNull()
  })
})

describe('ProjectList — seções do host (15/10/2026)', () => {
  const PLANO = 'pensa-0123456789abcdef0123456789abcdef'

  async function seedComPlano(): Promise<void> {
    await seedProjects()
    await persistProject(createEmptyProject(PLANO, 'O voo do dragão'))
  }

  const secaoDoPlano = (onNavigate = mock()) => [
    {
      key: 'pensa',
      title: 'Jogos dos seus planos',
      description: 'Cada um nasceu de um plano do Pensa.',
      includes: (project: { id: string }) => project.id.startsWith('pensa-'),
      action: { label: 'Abrir meus planos', href: '/pensa', onNavigate },
    },
  ]

  it('o jogo do plano sai da grade principal e ganha a faixa própria, com título e frase', async () => {
    await seedComPlano()
    render(<ProjectList onOpenProject={() => {}} theme="light" sections={secaoDoPlano()} />)
    const secao = await screen.findByRole('region', { name: 'Jogos dos seus planos' })
    expect(within(secao).getByText('Cada um nasceu de um plano do Pensa.')).toBeTruthy()
    const daSecao = within(secao)
      .getAllByRole('button', { name: /^Abrir projeto / })
      .map((b) => b.getAttribute('aria-label'))
    expect(daSecao).toEqual([expect.stringContaining('O voo do dragão')])
    // Os quatro seguem na galeria (o contador conta tudo), e só o do plano está na faixa.
    expect(cardNames()).toHaveLength(4)
    const principal = cardNames().filter((nome) => !nome.includes('O voo do dragão'))
    expect(principal).toHaveLength(3)
  })

  it('a busca vale para as seções: casa só o do plano, a grade principal some; casa outro, a faixa some', async () => {
    await seedComPlano()
    render(<ProjectList onOpenProject={() => {}} theme="light" sections={secaoDoPlano()} />)
    await screen.findByRole('region', { name: 'Jogos dos seus planos' })
    const search = screen.getByLabelText(t('projects.search')) as HTMLInputElement
    fireEvent.change(search, { target: { value: 'dragao' } })
    await waitFor(() => {
      expect(cardNames()).toEqual([expect.stringContaining('O voo do dragão')])
    })
    expect(screen.getByRole('region', { name: 'Jogos dos seus planos' })).toBeTruthy()
    fireEvent.change(search, { target: { value: 'nave' } })
    await waitFor(() => {
      expect(cardNames()).toEqual([expect.stringContaining('Nave Espacial')])
    })
    expect(screen.queryByRole('region', { name: 'Jogos dos seus planos' })).toBeNull()
  })

  it('o atalho da faixa é um link: clique simples navega pelo host, Ctrl fica com o navegador', async () => {
    await seedComPlano()
    const onNavigate = mock()
    render(
      <ProjectList onOpenProject={() => {}} theme="light" sections={secaoDoPlano(onNavigate)} />,
    )
    const link = await screen.findByRole('link', { name: 'Abrir meus planos' })
    expect(link.getAttribute('href')).toBe('/pensa')
    fireEvent.click(link, { ctrlKey: true })
    expect(onNavigate).not.toHaveBeenCalled()
    fireEvent.click(link)
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })

  it('sem seções, o jogo do plano fica na grade de sempre (nada muda para quem não pede)', async () => {
    await seedComPlano()
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(cardNames()).toHaveLength(4)
    })
    expect(screen.queryByRole('region', { name: 'Jogos dos seus planos' })).toBeNull()
  })
})

describe('ProjectList — a nova criação da Cena Viva (Faísca e Explorador, C7b-a)', () => {
  const question = 'Onde vai ser o seu jogo?'

  it('Faísca: "Novo projeto" escolhe o palco pela figura e o jogo nasce na mesa 3D', async () => {
    const opened: string[] = []
    const authorized: string[] = []
    render(
      <ProjectList
        onOpenProject={(id) => opened.push(id)}
        theme="light"
        cenaVivaCreation="faisca"
        initialExtensions={['cena-viva']}
        allowedExtensions={['cena-viva']}
        authorizeJavaScript={async (kind) => {
          authorized.push(kind)
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
    const dialog = await screen.findByRole('dialog', { name: question })
    // Sem campo de nome nem escolha de linguagem: só os dois palcos (e nada de "Outro jogo").
    expect(within(dialog).queryByRole('textbox')).toBeNull()
    expect(within(dialog).getByRole('button', { name: 'No palco' })).toBeTruthy()
    expect(within(dialog).queryByRole('button', { name: /Outro jogo/ })).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Na mesa 3D' }))
    await waitFor(() => expect(opened).toHaveLength(1))
    expect(authorized).toEqual(['classic'])
    expect(screen.queryByRole('dialog')).toBeNull()
    const saved = (await loadProjectById(opened[0] as string)) as {
      installedExtensions?: { id: string }[]
      blocksState?: { szCenaViva?: { palco?: string } }
    } | null
    expect(saved?.installedExtensions?.map((extension) => extension.id)).toEqual(['cena-viva'])
    expect(saved?.blocksState?.szCenaViva?.palco).toBe('3d')
  })

  it('Explorador: o palco 2D ou "Outro jogo", que abre a janela de sempre', async () => {
    render(
      <ProjectList
        onOpenProject={() => {}}
        theme="light"
        cenaVivaCreation="explorador"
        allowedExtensions={['cena-viva', 'game-2d']}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
    const dialog = await screen.findByRole('dialog', { name: question })
    expect(within(dialog).getByText('O jogo acontece numa cena, como um desenho.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: /^Outro jogo/ }))
    expect(await screen.findByRole('dialog', { name: t('projects.newModal.title') })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: question })).toBeNull()
  })

  it('Faísca com outros jogos liberados: "Outro jogo" pela figura (nada liberado é retirado)', async () => {
    for (const props of [
      { allowedExtensions: ['cena-viva', 'game-2d'] },
      { allowedExtensions: ['cena-viva'], cenaVivaOtherGames: true },
    ]) {
      const view = render(
        <ProjectList onOpenProject={() => {}} theme="light" cenaVivaCreation="faisca" {...props} />,
      )
      fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
      const dialog = await screen.findByRole('dialog', { name: question })
      // Sem texto de dica na Faísca: o nome é só o título (a figura e o "Ouvir" fazem o resto).
      fireEvent.click(within(dialog).getByRole('button', { name: 'Outro jogo' }))
      expect(await screen.findByRole('dialog', { name: t('projects.newModal.title') })).toBeTruthy()
      view.unmount()
    }
  })

  it('Faísca: a pergunta é dita no próprio toque de "Novo projeto" (o iOS só libera a voz assim)', async () => {
    const spoken: string[] = []
    const local: string[] = []
    const unregister = setStudioZappyVoice({
      ready: (text) => {
        spoken.push(text)
        return null
      },
      resolve: async () => null,
    })
    const win = window as unknown as Record<string, unknown>
    const before = { synth: win.speechSynthesis, utterance: win.SpeechSynthesisUtterance }
    win.speechSynthesis = {
      cancel() {},
      getVoices: () => [],
      speak: (utterance: { text: string }) => local.push(utterance.text),
    }
    win.SpeechSynthesisUtterance = class {
      lang = ''
      rate = 1
      voice: unknown = null
      constructor(public text: string) {}
    }
    try {
      render(
        <ProjectList
          onOpenProject={() => {}}
          theme="light"
          cenaVivaCreation="faisca"
          allowedExtensions={['cena-viva']}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
      // Antes de a janela (sob demanda) chegar: a fala saiu de dentro do clique.
      expect(spoken).toEqual([`${question} No palco ou Na mesa 3D?`])
      const dialog = await screen.findByRole('dialog', { name: question })
      fireEvent.click(within(dialog).getByRole('button', { name: 'Ouvir: Na mesa 3D' }))
      expect(spoken.at(-1)).toContain('Na mesa 3D. Os personagens ficam em pé')
      expect(local).toEqual([])
    } finally {
      unregister()
      // Sem voz antes (happy-dom): a chave sai, para o "Ouvir" não aparecer nos casos seguintes.
      if (before.synth === undefined) delete win.speechSynthesis
      else win.speechSynthesis = before.synth
      if (before.utterance === undefined) delete win.SpeechSynthesisUtterance
      else win.SpeechSynthesisUtterance = before.utterance
    }
  })

  it('a falha diz o porquê: a recusa do servidor ou a rede', async () => {
    const { StudioCreationRefusedError } = await import('@sistemazero/core/studio/creation-refusal')
    for (const [error, text] of [
      [new StudioCreationRefusedError('Conclua um curso.'), 'ainda não está liberado para você'],
      [new TypeError('Failed to fetch'), 'Confira a internet'],
    ] as const) {
      const view = render(
        <ProjectList
          onOpenProject={() => {}}
          theme="light"
          cenaVivaCreation="faisca"
          allowedExtensions={['cena-viva']}
          authorizeJavaScript={async () => {
            throw error
          }}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
      const dialog = await screen.findByRole('dialog', { name: question })
      fireEvent.click(within(dialog).getByRole('button', { name: 'No palco' }))
      const alert = await within(dialog).findByRole('alert')
      expect(alert.textContent?.includes(text)).toBe(true)
      view.unmount()
    }
  })

  it('sem a Cena Viva liberada, "Novo projeto" é a janela de sempre', async () => {
    render(
      <ProjectList
        onOpenProject={() => {}}
        theme="light"
        cenaVivaCreation="faisca"
        allowedExtensions={['game-2d']}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Novo projeto' }))
    expect(await screen.findByRole('dialog', { name: t('projects.newModal.title') })).toBeTruthy()
  })
})
