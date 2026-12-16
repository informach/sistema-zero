import { afterEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { fakeUseStore } from '../../testing/fakeIdbStore'

/**
 * Chrome do HOST no cabeçalho da lista de projetos (07/09/2026): o botão de esconder o menu
 * da comunidade vem antes do título e o selo "Guardado na sua conta" é o 1º item das ações.
 * Desde 11/09/2026 (as telas-modelo) também a seta de volta para Criar, ao lado do menu, e a
 * nuvem da conta em repouso (a pílula e a frase do cartão da faixa lilás).
 * Arquivo próprio pelo mesmo motivo dos irmãos: o mock de idb-keyval é por arquivo.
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

const { t, createEmptyProject } = await import('#core')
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

describe('ProjectList × chrome do host', () => {
  it('menu antes do título (sem title) e o selo como 1º item das ações', async () => {
    const onToggle = mock(() => {})
    const chrome: StudioHostChrome = {
      menu: { hidden: false, label: 'Esconder menu', onToggle },
      status: {
        tone: 'muted',
        icon: 'download',
        label: 'Buscando…',
        text: 'Buscando o que você guardou na sua conta…',
      },
      back: null,
      account: null,
    }
    const { container } = render(
      <StudioHostChromeProvider value={chrome}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    const header = container.querySelector('header')
    const primeiro = header?.querySelector('button')
    expect(primeiro?.getAttribute('aria-label')).toBe('Esconder menu')
    expect(primeiro?.getAttribute('aria-pressed')).toBe('false')
    expect(primeiro?.getAttribute('title')).toBeNull()
    // A receita COMPARTILHADA das ferramentas (a mesma do Pinta e do Pensa): o quadrado das
    // telas-modelo, dentro do padding (a aba colada na sidebar saiu em 11/09/2026).
    expect(primeiro?.className).toBe('sz-tool-btn-menu')
    expect(header?.className).not.toContain('--sz-tool-inset')
    fireEvent.click(primeiro as HTMLButtonElement)
    expect(onToggle).toHaveBeenCalledTimes(1)
    // A lista mostra a frase INTEIRA (tem espaço; a barra do editor usa o rótulo curto), na
    // pílula compartilhada.
    const selo = screen.getByRole('status', {
      name: 'Buscando o que você guardou na sua conta…',
    })
    expect(header?.contains(selo)).toBe(true)
    expect(selo.className).toContain('sz-tool-status')
    // Os nomes acessíveis dos e2e seguem intactos.
    // A lista vazia mostra também a vitrine (que tem o próprio "+ Novo projeto"); o do cabeçalho segue lá.
    const novos = screen.getAllByRole('button', { name: '+ Novo projeto' })
    expect(novos.some((b) => header?.contains(b))).toBe(true)
    expect(screen.getByRole('button', { name: 'Importar' })).toBeTruthy()
  })

  it('a seta de volta para Criar vem logo depois do menu, e o clique simples é do host', async () => {
    const onNavigate = mock(() => {})
    const chrome: StudioHostChrome = {
      menu: { hidden: false, label: 'Esconder menu', onToggle: () => {} },
      status: null,
      back: { label: 'Voltar para Criar', href: '/criar', onNavigate },
      account: null,
    }
    const { container } = render(
      <StudioHostChromeProvider value={chrome}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    const seta = screen.getByRole('link', { name: 'Voltar para Criar' })
    // Um LINK de verdade (abre noutra aba com Ctrl), no quadrado das barras, sem `title`.
    expect(seta.getAttribute('href')).toBe('/criar')
    expect(seta.className).toBe('sz-tool-back')
    expect(seta.getAttribute('title')).toBeNull()
    // [menu][voltar], nessa ordem, no grupo antes do título.
    const nav = container.querySelector('.sz-tool-header__nav')
    expect(nav?.children[0]?.getAttribute('aria-label')).toBe('Esconder menu')
    expect(nav?.children[1]).toBe(seta)
    // Com Ctrl (ou Cmd) o navegador cuida: nada de navegação do host.
    fireEvent.click(seta, { ctrlKey: true })
    expect(onNavigate).toHaveBeenCalledTimes(0)
    const simples = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    seta.dispatchEvent(simples)
    expect(onNavigate).toHaveBeenCalledTimes(1)
    // O clique simples não segue o `href` (a página não recarrega).
    expect(simples.defaultPrevented).toBe(true)
  })

  it('sem o menu (tela sem sidebar) a seta aparece sozinha no grupo', async () => {
    const chrome: StudioHostChrome = {
      menu: null,
      status: null,
      back: { label: 'Voltar para Criar', href: '/criar', onNavigate: () => {} },
      account: null,
    }
    const { container } = render(
      <StudioHostChromeProvider value={chrome}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
    const nav = container.querySelector('.sz-tool-header__nav')
    expect(nav?.children).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Voltar para Criar' })).toBeTruthy()
  })

  it('a nuvem da conta em REPOUSO vira a pílula menta e a frase "na sua conta"', async () => {
    await persistProject(createEmptyProject('01J00000000000000000000AAA', 'Nave'))
    await persistProject(createEmptyProject('01J00000000000000000000BBB', 'Pong'))
    const comConta: StudioHostChrome = {
      menu: null,
      status: null,
      back: null,
      account: { label: 'Guardado na sua conta' },
    }
    const { unmount } = render(
      <StudioHostChromeProvider value={comConta}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: '2 projetos guardados na sua conta' }),
      ).toBeTruthy()
    })
    // Em repouso, a mesma pílula do "guardado" (tom ok): nada acontecendo e a conta ligada.
    const pilula = screen.getByRole('status', { name: 'Guardado na sua conta' })
    expect(pilula.className).toContain('sz-tool-status--ok')
    unmount()

    // Sem a conta (sem perfil, playground), a frase não promete nuvem nenhuma.
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: '2 projetos guardados neste aparelho' }),
      ).toBeTruthy()
    })
    expect(screen.queryByText(/na sua conta/)).toBeNull()
  })

  it('com a nuvem falhando, o cartão lilás não promete "na sua conta"; guardando, promete', async () => {
    await persistProject(createEmptyProject('01J00000000000000000000AAA', 'Nave'))
    await persistProject(createEmptyProject('01J00000000000000000000BBB', 'Pong'))
    const comStatus = (status: StudioHostChrome['status']): StudioHostChrome => ({
      menu: null,
      status,
      back: null,
      account: { label: 'Guardado na sua conta' },
    })
    const semInternet = comStatus({
      tone: 'warn',
      icon: 'offline',
      label: 'Sem internet agora',
      text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
    })
    const falhou = comStatus({
      tone: 'danger',
      icon: 'alert',
      label: 'Não consegui guardar',
      text: 'Não consegui guardar na sua conta. Vou tentar de novo.',
    })
    for (const chrome of [semInternet, falhou]) {
      const { unmount } = render(
        <StudioHostChromeProvider value={chrome}>
          <ProjectList onOpenProject={() => {}} theme="light" />
        </StudioHostChromeProvider>,
      )
      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: '2 projetos guardados neste aparelho' }),
        ).toBeTruthy()
      })
      unmount()
    }

    // Anti-vácuo: guardando (tom neutro) a nuvem está funcionando, e a frase segue "na sua conta".
    render(
      <StudioHostChromeProvider
        value={comStatus({
          tone: 'muted',
          icon: 'upload',
          label: 'Guardando…',
          text: 'Guardando na sua conta…',
        })}
      >
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: '2 projetos guardados na sua conta' }),
      ).toBeTruthy()
    })
  })

  it('o que acontece AGORA vence a conta em repouso (o selo do host manda na pílula)', async () => {
    const chrome: StudioHostChrome = {
      menu: null,
      status: {
        tone: 'muted',
        icon: 'upload',
        label: 'Guardando…',
        text: 'Guardando na sua conta…',
      },
      back: null,
      account: { label: 'Guardado na sua conta' },
    }
    render(
      <StudioHostChromeProvider value={chrome}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </StudioHostChromeProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    expect(screen.getAllByRole('status').map((s) => s.getAttribute('title'))).toEqual([
      'Guardando na sua conta…',
    ])
  })

  it('sem Provider nada do host aparece e a marca segue como sempre', async () => {
    render(<ProjectList onOpenProject={() => {}} theme="light" />)
    await waitFor(() => {
      expect(screen.getByText(t('projects.empty'))).toBeTruthy()
    })
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
    expect(screen.queryByText(/na sua conta/)).toBeNull()
  })
})

/**
 * A tela inicial por faixa (11/12/2026): a faixa chega pelo `CreatorPresentationProvider` que o
 * member-shell já põe em volta da lista. Só a apresentação muda: o "⋯" com renomear, duplicar,
 * exportar e apagar e o "Abrir" seguem em todas as faixas.
 */
describe('ProjectList × faixa', () => {
  async function listaNaFaixa(band: AgeBand, versoes = 0) {
    const projeto = createEmptyProject('01J00000000000000000000AAA', 'Nave')
    await persistProject(
      versoes > 0
        ? {
            ...projeto,
            blockVersions: Array.from({ length: versoes }, (_, i) => ({
              id: `v${i + 1}`,
              name: `Versão ${i + 1}`,
              createdAt: 1_765_000_000_000 + i,
              blocksState: { blocks: { languageVersion: 0, blocks: [] } },
            })),
          }
        : projeto,
    )
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', band)}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </CreatorPresentationProvider>,
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Abrir projeto Nave' })).toBeTruthy()
    })
    return view
  }

  it('Faísca: o Zappy, o "Criar um jogo" enorme, o cartão grande e o "⋯" de 56px', async () => {
    const { container } = await listaNaFaixa('faisca')
    const criar = screen.getByRole('button', { name: 'Criar um jogo' })
    expect(criar.className).toContain('sz-tool-band-start--faisca')
    expect(screen.getByText('Vamos criar um jogo?')).toBeTruthy()
    // O começar é um só: o "+ Novo projeto" do cabeçalho e o cartão da grade saem.
    expect(screen.queryByRole('button', { name: '+ Novo projeto' })).toBeNull()
    expect(container.querySelector('.sz-tool-card--new')).toBeNull()
    const cartao = container.querySelector('.sz-project-card--block')
    expect(cartao?.closest('.sz-tool-grid--blocks') != null).toBe(true)
    const mais = screen.getByRole('button', { name: 'Mais ações' })
    expect(mais.className).toContain('min-h-14')
    // A busca mora no "Procurar"; a data sai (poucas palavras).
    expect(screen.getByText('Procurar').closest('details') != null).toBe(true)
    expect(screen.queryByText(/Atualizado em/)).toBeNull()
    fireEvent.click(mais)
    expect(screen.getByRole('menuitem', { name: t('projects.rename') })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: t('projects.delete') })).toBeTruthy()
  })

  it('Faísca: "Importar" branco na linha do Zappy, "Procurar" no fim e os selos abaixo do nome', async () => {
    const { container } = await listaNaFaixa('faisca')
    const intro = container.querySelector('.sz-tool-band-intro')
    // Um "Importar" só, o bloco branco da linha do Zappy (o do cabeçalho some).
    const importar = screen.getAllByRole('button', { name: t('projects.import') })
    expect(importar).toHaveLength(1)
    expect(importar[0]?.className).toContain('sz-tool-band-start--branco')
    expect(intro?.contains(importar[0] ?? null)).toBe(true)
    // Ele abre o MESMO input de arquivo do botão de sempre.
    const input = container.querySelector('input[name="project-import-file"]') as HTMLInputElement
    let clicou = 0
    input.addEventListener('click', () => {
      clicou += 1
    })
    fireEvent.click(importar[0] as HTMLElement)
    expect(clicou).toBe(1)
    // "Procurar" à direita da mesma linha.
    const procurar = screen.getByText('Procurar').closest('details')
    expect(procurar?.parentElement?.className).toContain('sz-tool-band-intro__end')
    // Os selos numa linha própria, fora da capa.
    const cartao = container.querySelector('.sz-project-card--block')
    const selos = cartao?.querySelector('.sz-project-tags--inline')
    expect(selos?.textContent).toContain('JavaScript')
    expect(cartao?.querySelector('.sz-project-card__cover .sz-project-tags')).toBeNull()
  })

  it('Explorador: a frase e o "Novo jogo", com os cartões de sempre', async () => {
    const { container } = await listaNaFaixa('explorador')
    expect(screen.getByText('Monte, rode e mude as regras do seu jogo.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novo jogo' })).toBeTruthy()
    expect(container.querySelector('.sz-project-card--block')).toBeNull()
    expect(container.querySelector('.sz-project-card--row')).toBeNull()
    expect(screen.getByText(/Atualizado em/)).toBeTruthy()
  })

  it('Construtor: "Na sua faixa: Jogo 2D", a tabela de projetos e o "Ordenar" como Escolha', async () => {
    const { container } = await listaNaFaixa('construtor')
    expect(screen.getByText('Na sua faixa: Jogo 2D')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Novo projeto' })).toBeTruthy()
    const linha = container.querySelector('.sz-project-card--row')
    expect(linha?.closest('.sz-tool-table') != null).toBe(true)
    expect(container.querySelector('.sz-tool-table__head') != null).toBe(true)
    expect(linha?.textContent).toContain('Mudou hoje')
    expect(screen.getByRole('button', { name: 'Abrir' })).toBeTruthy()
    // Sem lista nativa: a Escolha da faixa, com os dois botões.
    expect(screen.queryByRole('combobox', { name: t('projects.sort') })).toBeNull()
    const ordenar = screen.getByRole('group', { name: t('projects.sort') })
    expect(ordenar.querySelectorAll('button[aria-pressed]')).toHaveLength(2)
    // O "Abrir" é o secundário (a única cor é o começar).
    expect(screen.getByRole('button', { name: 'Abrir' }).className).not.toContain(
      'sz-tool-pill--primary',
    )
  })

  it('Inventor: a lista do Construtor', async () => {
    const { container } = await listaNaFaixa('inventor')
    expect(container.querySelector('[data-sz-gallery-band="construtor"]') != null).toBe(true)
  })

  it('Arquiteto: a galeria de sempre com UM começo (sai o cartão "Novo projeto" da grade)', async () => {
    const { container } = await listaNaFaixa('arquiteto')
    expect(container.querySelector('.sz-tool-band-intro')).toBeNull()
    expect(screen.getByRole('button', { name: '+ Novo projeto' })).toBeTruthy()
    expect(container.querySelector('.sz-tool-card--new')).toBeNull()
  })

  it('Visionário: o portfólio, e o número de versões SÓ quando o projeto tem versões', async () => {
    const { container } = await listaNaFaixa('visionario')
    expect(
      container.querySelector('.sz-project-card')?.closest('.sz-tool-grid--portfolio'),
    ).toBeTruthy()
    expect(container.querySelector('.sz-tool-card--new')).toBeNull()
    expect(container.querySelector('.sz-tool-meta')).toBeNull()
    expect(screen.queryByText(/Publicado/)).toBeNull()
    cleanup()
    dbs.clear()
    await listaNaFaixa('visionario', 2)
    expect(screen.getByText('2 versões')).toBeTruthy()
    // Nenhuma ferramenta guarda a publicação na lista: o estado "Publicado" não é inventado.
    expect(screen.queryByText(/Publicado/)).toBeNull()
  })

  it('Realizador: a tabela com o Tipo, e o "Ordenar" na linha dos filtros', async () => {
    const { container } = await listaNaFaixa('realizador')
    const linha = container.querySelector('.sz-project-card--row')
    expect(linha?.closest('.sz-tool-table--tipo') != null).toBe(true)
    const cabeca = container.querySelector('.sz-tool-table__head--tipo')
    expect(cabeca?.textContent).toBe('NomeTipoMudou')
    expect(linha?.textContent).toContain('JavaScript')
    expect(screen.getByRole('group', { name: t('projects.sort') })).toBeTruthy()
    expect(container.querySelector('.sz-tool-card--new')).toBeNull()
  })

  it('sem projetos: o estado vazio da faixa cita o único botão de começar', async () => {
    const faisca = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'faisca')}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </CreatorPresentationProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText('Toque em Criar um jogo e faça o primeiro!')).toBeTruthy()
    })
    // O Zappy fala uma vez só (o da abertura sai) e não há cartão "Novo projeto".
    expect(faisca.container.querySelector('.sz-tool-band-intro__zappy')).toBeNull()
    expect(faisca.container.querySelector('.sz-tool-empty--zappy')).toBeTruthy()
    expect(faisca.container.querySelector('.sz-tool-card--new')).toBeNull()
    cleanup()
    const arquiteto = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'arquiteto')}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </CreatorPresentationProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText('Use Novo projeto para começar.')).toBeTruthy()
    })
    expect(arquiteto.container.querySelector('.sz-tool-empty--zappy')).toBeNull()
    expect(arquiteto.container.querySelector('.sz-tool-card--new')).toBeNull()
    expect(screen.getAllByRole('button', { name: '+ Novo projeto' })).toHaveLength(1)
  })
})
