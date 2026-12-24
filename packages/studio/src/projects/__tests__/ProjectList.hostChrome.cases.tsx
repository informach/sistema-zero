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

    // Com a fila pendente, a cópia garantida é a do aparelho até a confirmação.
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
        screen.getByRole('heading', { name: '2 projetos guardados neste aparelho' }),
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
    await waitFor(
      () => {
        // Na Faísca a foto é o botão (o nome do jogo); nas outras, o cartão de sempre.
        expect(
          screen.getByRole('button', {
            name:
              band === 'faisca'
                ? 'Nave'
                : band === 'explorador'
                  ? 'Continuar Nave'
                  : 'Abrir projeto Nave',
          }),
        ).toBeTruthy()
        // A galeria do Explorador chega sob demanda.
      },
      { timeout: 15_000 },
    )
    return view
  }

  it('Faísca: a galeria nas peças da Faísca (título com Ouvir, Zappy, Continuar e os começos)', async () => {
    const { container } = await listaNaFaixa('faisca')
    expect(container.querySelector('[data-sz-faisca-gallery="estudio"]')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Meus jogos' })).toBeTruthy()
    expect(screen.getByText('Toque num jogo para continuar. Ou comece um novo!')).toBeTruthy()
    // Os dois começos em blocos de cor; o "+ Novo projeto" e o cartão da grade não existem.
    expect(screen.getByRole('button', { name: 'Criar um jogo' }).className).toContain('fx-bloco')
    expect(screen.queryByRole('button', { name: '+ Novo projeto' })).toBeNull()
    expect(container.querySelector('.sz-tool-card--new')).toBeNull()
    // O "Continuar" leva ao jogo mais recente.
    expect(screen.getByRole('button', { name: /Continuar/ })).toBeTruthy()
    // Sai o que o guia diz para não exigir: arquivo, busca para digitar, etiquetas e data.
    expect(screen.queryByRole('button', { name: t('projects.import') })).toBeNull()
    expect(container.querySelector('input[name="project-import-file"]')).toBeNull()
    expect(screen.queryByText('Procurar')).toBeNull()
    expect(screen.queryByText('JavaScript')).toBeNull()
    expect(screen.queryByText(/Atualizado em/)).toBeNull()
    // Sem a Cena Viva oferecida, não há "Começar de um modelo".
    expect(screen.queryByRole('button', { name: 'Começar de um modelo' })).toBeNull()
  })

  it('Faísca: o selo do lugar e o "⋯" com só "Fazer uma cópia" e "Tirar daqui"', async () => {
    await listaNaFaixa('faisca')
    // Jogo sem a Cena Viva: "Outro jogo" (as palavras da escolha do palco nos outros).
    await waitFor(() => expect(screen.getByText('Outro jogo')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Nave' }))
    expect(screen.getByRole('button', { name: 'Fazer uma cópia' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tirar daqui' })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: t('projects.rename') })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: t('projects.delete') })).toBeNull()
    // A cópia ganha o próximo número livre, não "(cópia)".
    fireEvent.click(screen.getByRole('button', { name: 'Fazer uma cópia' }))
    // Espere a gravação antes de calcular os nomes acessíveis de todos os cartões.
    expect(await screen.findByText('Pronto! Fiz uma cópia.', {}, { timeout: 5000 })).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Nave 2' }, { timeout: 5000 })).toBeTruthy()
  })

  it('Faísca: "Tirar daqui" some na hora, "Desfazer" devolve e fechar o aviso apaga', async () => {
    await listaNaFaixa('faisca')
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Nave' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    expect(screen.queryByRole('button', { name: 'Nave' })).toBeNull()
    expect(screen.getByText('Tirei este jogo daqui.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getByRole('button', { name: 'Nave' })).toBeTruthy()
    // O jogo continua guardado.
    const guardado = () =>
      [...dbs.values()].some((kv) =>
        [...kv.keys()].some((k) => String(k).endsWith('project-meta:01J00000000000000000000AAA')),
      )
    expect(guardado()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Nave' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar o aviso' }))
    // Apagado de verdade, e o ladrilho não volta enquanto a lista relê.
    expect(screen.queryByRole('button', { name: 'Nave' }) === null).toBe(true)
    await waitFor(() => expect(guardado()).toBe(false))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Nave' }) === null).toBe(true))
  })

  it('só apaga o jogo quando o servidor confirma o fim do prazo, mesmo no limite', async () => {
    const itemId = '01J00000000000000000000AAA'
    await persistProject(createEmptyProject(itemId, 'Sol'))
    const resolved: string[] = []
    const expiresAt = '2999-01-01T00:00:00.000Z'
    const gameMarks = {
      async list() {
        return { checkedAt: expiresAt, removed: [{ id: 'm3', itemId, expiresAt }], renames: [] }
      },
      async remove() {},
      async resolve(id: string, action: string) {
        resolved.push(`${id} ${action}`)
      },
    }
    render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'faisca')}>
        <ProjectList onOpenProject={() => {}} theme="light" gameMarks={gameMarks} />
      </CreatorPresentationProvider>,
    )
    await waitFor(() => expect(resolved).toEqual(['m3 deleted']))
    expect(
      [...dbs.values()].some((kv) =>
        [...kv.keys()].some((k) => String(k).endsWith(`project-meta:${itemId}`)),
      ),
    ).toBe(false)
  })

  it('Faísca com as marcas do host: esconde o tirado, aplica o nome novo e "Tirar" guarda a marca', async () => {
    const AAA = '01J00000000000000000000AAA'
    const BBB = '01J00000000000000000000BBB'
    await persistProject(createEmptyProject(AAA, 'Nave'))
    await persistProject(createEmptyProject(BBB, 'Praia'))
    const log: string[] = []
    const gameMarks = {
      async list() {
        return {
          // O aparelho já passou do prazo, o servidor ainda permite restaurar.
          checkedAt: '2020-01-01T00:00:00.000Z',
          removed: [{ id: 'm1', itemId: BBB, expiresAt: '2020-01-02T00:00:00.000Z' }],
          renames: [{ id: 'm2', itemId: AAA, name: 'Foguete' }],
        }
      },
      async remove(itemId: string, name: string) {
        log.push(`remove ${itemId} ${name}`)
      },
      async resolve(markId: string, resolution: string) {
        log.push(`resolve ${markId} ${resolution}`)
      },
    }
    render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'faisca')}>
        <ProjectList onOpenProject={() => {}} theme="light" gameMarks={gameMarks} />
      </CreatorPresentationProvider>,
    )
    // O nome novo do responsável vale aqui, e o jogo tirado não aparece.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Foguete' })).toBeTruthy())
    expect(screen.queryByRole('button', { name: 'Praia' }) === null).toBe(true)
    expect(log).toEqual(['resolve m2 applied'])
    // "Tirar daqui" guarda a marca no lugar de apagar: o jogo continua no aparelho.
    fireEvent.click(screen.getByRole('button', { name: 'Mais coisas para Foguete' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar o aviso' }))
    await waitFor(() => expect(log).toContain(`remove ${AAA} Foguete`))
    const guardado = (id: string) =>
      [...dbs.values()].some((kv) =>
        [...kv.keys()].some((k) => String(k).endsWith(`project-meta:${id}`)),
      )
    expect(guardado(AAA)).toBe(true)
    expect(guardado(BBB)).toBe(true)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Foguete' }) === null).toBe(true),
    )
  })

  it('Explorador (24/12/2026): Continuar, os começos e "Tirar daqui" com o jogo ainda guardado', async () => {
    const { container } = await listaNaFaixa('explorador')
    expect(screen.getByRole('heading', { level: 1, name: 'Meus jogos' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Continuar Nave' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Começar do zero' })).toBeTruthy()
    // As peças da galeria de antes saem: a grade de cartões e a data por extenso.
    expect(container.querySelector('.sz-project-card')).toBeNull()
    expect(screen.queryByText(/Atualizado em/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Nave' }))
    fireEvent.click(screen.getByRole('button', { name: /^Tirar daqui/ }))
    expect(screen.queryByRole('button', { name: 'Opções de Nave' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Trazer de volta' }))
    expect(screen.getByRole('button', { name: 'Opções de Nave' })).toBeTruthy()
    expect(
      [...dbs.values()].some((kv) =>
        [...kv.keys()].some((k) => String(k).endsWith('project-meta:01J00000000000000000000AAA')),
      ),
    ).toBe(true)
  }, 20_000)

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

  it('Faísca: não anuncia uma galeria vazia durante a busca da conta', async () => {
    const gallery = (syncing: boolean) => (
      <StudioHostChromeProvider
        value={{ menu: null, account: null, back: null, status: null, syncing }}
      >
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'faisca')}>
          <ProjectList onOpenProject={() => {}} theme="light" />
        </CreatorPresentationProvider>
      </StudioHostChromeProvider>
    )
    const view = render(gallery(false))
    const empty = /Toque em Criar um jogo e faça o primeiro!/
    await screen.findByText(empty)
    view.rerender(gallery(true))
    await screen.findByText('Abrindo os seus jogos')
    expect(screen.queryByText(empty)).toBeNull()
    view.rerender(gallery(false))
    await screen.findByText(empty)
  })

  it('sem projetos: o estado vazio da faixa cita o único botão de começar', async () => {
    const faisca = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'faisca')}>
        <ProjectList onOpenProject={() => {}} theme="light" />
      </CreatorPresentationProvider>,
    )
    await waitFor(() => {
      expect(screen.getByText(/Toque em Criar um jogo e faça o primeiro!/)).toBeTruthy()
    })
    // Na Faísca o Zappy diz o vazio; sem "Continuar", sem "Todos os meus jogos", sem cartão novo.
    expect(faisca.container.querySelector('[data-sz-faisca-gallery]')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Continuar/ })).toBeNull()
    expect(screen.queryByText('Todos os meus jogos')).toBeNull()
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
