import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createEmptyProject } from '#core'
import { useProjectStore } from '../../state/projectStore'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { useUIStore } from '../../state/uiStore'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { type StudioHostChrome, StudioHostChromeProvider } from '../../studio/host-chrome'
import { type StudioLayout, StudioLayoutProvider } from '../../studio/layoutContext'
import {
  type StudioShareAdapter,
  StudioShareDisabledProvider,
  StudioShareProvider,
} from '../../studio/share'
import { type StudioTutorAdapter, StudioTutorProvider } from '../../studio/tutor'
import { Topbar } from './Topbar'

/**
 * Chrome do HOST na Topbar (07/09/2026): o botão de esconder o menu da comunidade vem
 * PRIMEIRO na barra e o selo "Guardado na sua conta" fica ao lado do "Salvo" (desde 11/09 só a
 * nuvem em repouso), bolinha com o texto no aria-label em narrow/compact, como o próprio
 * "Salvo". Sem Provider nada aparece. E o desenho da tela-modelo (11/09/2026): os três grupos,
 * a marca que vira nome acessível quando aperta, o segmentado com ícones, o nome em pílula e a
 * pílula azul do Compartilhar. happy-dom não faz layout: trava-se a estrutura, os nomes e o
 * foco; o desenho confere-se no playground.
 */
const layoutFor = (width: number): StudioLayout => ({
  width,
  isNarrow: width < 1024,
  isCompact: width < 440,
})

function chromeWith(overrides: Partial<StudioHostChrome> = {}): {
  chrome: StudioHostChrome
  onToggle: ReturnType<typeof mock>
} {
  const onToggle = mock(() => {})
  return {
    onToggle,
    chrome: {
      menu: { hidden: false, label: 'Esconder menu', onToggle },
      status: {
        tone: 'ok',
        icon: 'cloud',
        label: 'Guardado na sua conta',
        text: 'Guardado na sua conta',
      },
      back: null,
      account: null,
      ...overrides,
    },
  }
}

function mount(
  width: number,
  chrome: StudioHostChrome | null,
  wrap: (node: ReactElement) => ReactElement = (node) => node,
) {
  const topbar = <Topbar onExit={() => {}} />
  return render(
    <StudioLayoutProvider value={layoutFor(width)}>
      {wrap(
        chrome ? (
          <StudioHostChromeProvider value={chrome}>{topbar}</StudioHostChromeProvider>
        ) : (
          topbar
        ),
      )}
    </StudioLayoutProvider>,
  )
}

const SHARE: StudioShareAdapter = {
  publish: async () => ({}),
}

beforeEach(() => {
  useProjectStore.setState({
    project: createEmptyProject('01J00000000000000000000TOP', 'Meu jogo'),
    isDirty: false,
    saveError: null,
  })
})

afterEach(() => {
  cleanup()
  useProjectStore.setState({ project: null, isDirty: false, saveError: null })
})

describe('Topbar × "Mostrar o jogo" (era o olhinho da barra)', () => {
  /**
   * Redesenho de 11/2026: o olhinho saiu da barra (o meio dela é Rodar / Parar) e virou o item
   * "Mostrar o jogo" do menu ⋯. No ESTREITO o jogo é uma ABA (ver NarrowPanels): o item não teria
   * o que esconder ali e, pior, apagaria a própria aba — "o app quebrou", para uma criança.
   */
  it('wide: sem olho na barra; "Mostrar o jogo" no menu, marcado e alternando', () => {
    mount(1280, null)
    expect(screen.queryByRole('button', { name: 'Ocultar pré-visualização' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    const item = screen.getByRole('menuitem', { name: /Mostrar o jogo/ })
    expect(item.getAttribute('data-sz-menu-item')).toBe('stage')
    fireEvent.click(item)
    expect(useUIStore.getState().showPreview).toBe(false)
    useUIStore.getState().setShowPreview(true)
  })

  it('narrow: o item NÃO aparece (lá o jogo é aba)', () => {
    mount(800, null)
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    expect(screen.queryByRole('menuitem', { name: /Mostrar o jogo/ })).toBeNull()
  })
})

describe('Topbar × chrome do host', () => {
  it('wide: o menu é o PRIMEIRO botão da barra (sem title) e, em repouso, um selo só: "Salvo"', () => {
    const { chrome, onToggle } = chromeWith()
    const { container } = mount(1440, chrome)
    const header = container.querySelector('header')
    const primeiro = header?.querySelector('button')
    expect(primeiro?.getAttribute('aria-label')).toBe('Esconder menu')
    expect(primeiro?.getAttribute('aria-pressed')).toBe('false')
    expect(primeiro?.getAttribute('title')).toBeNull()
    // O quadrado das telas-modelo, dentro do padding: a barra não desconta mais o respiro
    // (a aba colada na linha da sidebar saiu em 11/09/2026).
    expect(primeiro?.className).toBe('sz-tool-btn-menu')
    expect(header?.className).not.toContain('--sz-tool-inset')
    fireEvent.click(primeiro as HTMLButtonElement)
    expect(onToggle).toHaveBeenCalledTimes(1)

    // Um selo só (redesenho do clássico, 11/2026): com a nuvem em repouso não há segundo selo; a
    // frase da conta vai na dica do "Salvo" (que é âncora das aulas gravadas e do smoke).
    expect(screen.queryByRole('status', { name: 'Guardado na sua conta' })).toBeNull()
    const salvo = screen.getByText('Salvo').closest('.sz-bar-seal') as HTMLElement
    expect(salvo.className).toContain('sz-bar-seal--ok')
    expect(salvo.getAttribute('title')).toBe('Salvo · Guardado na sua conta')
    expect(header?.querySelectorAll('.sz-bar-seal')).toHaveLength(1)
  })

  it('o primeiro envio mostra Guardando no lugar de Salvo mesmo a 1366px', () => {
    const { chrome } = chromeWith({
      status: {
        tone: 'muted',
        icon: 'upload',
        label: 'Guardando…',
        text: 'Guardando na sua conta…',
      },
    })
    mount(1366, chrome)
    expect(screen.queryByText('Salvo')).toBeNull()
    expect(screen.getByText('Guardando…')).toBeTruthy()
    expect(screen.getAllByTitle('Guardando na sua conta…')).toHaveLength(1)
  })

  it('a partir de 1600px: quando algo acontece (sem internet) o selo volta a ter a frase curta', () => {
    const { chrome } = chromeWith({
      status: {
        tone: 'warn',
        icon: 'offline',
        label: 'Sem internet agora',
        text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
      },
    })
    mount(1600, chrome)
    const selo = screen.getByRole('status', {
      name: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
    })
    expect(selo.textContent).toBe('Sem internet agora')
    expect(selo.className).toContain('sz-bar-seal--warn')
    expect(selo.getAttribute('aria-live')).toBe('off')
  })

  it('menu escondido = pressionado, na receita COMPARTILHADA das ferramentas', () => {
    const { chrome } = chromeWith({
      menu: { hidden: true, label: 'Mostrar menu', onToggle: () => {} },
    })
    mount(1200, chrome)
    const botao = screen.getByRole('button', { name: 'Mostrar menu' })
    expect(botao.getAttribute('aria-pressed')).toBe('true')
    expect(botao.getAttribute('data-tooltip')).toBe('Mostrar menu')
    // `.sz-tool-btn-menu` de `@sistemazero/ui/tool-chrome.css` (a mesma do Pinta e do Pensa);
    // o "ligado" é pintado pelo `[aria-pressed="true"]` da folha.
    expect(botao.className).toBe('sz-tool-btn-menu')
  })

  it('largo apertado, narrow e compact: o selo vira BOLINHA com o texto no aria-label', () => {
    // 1200 = o largo abaixo de `STUDIO_BAR_LABELS_MIN_PX`: a barra não tem wrap, e com a frase o
    // "Salvo" e a nuvem passavam por baixo do segmentado (full review de 11/09/2026).
    for (const width of [1440, 1200, 900, 400]) {
      const { chrome } = chromeWith({
        status: {
          tone: 'warn',
          icon: 'offline',
          label: 'Sem internet agora',
          text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
        },
      })
      const { unmount } = mount(width, chrome)
      const bolinha = screen.getByRole('status', {
        name: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
      })
      expect(bolinha.textContent).toBe('')
      expect(bolinha.className).toContain('rounded-full')
      expect(bolinha.className).toContain('bg-sz-warn')
      expect(screen.queryByText('Sem internet agora')).toBeNull()
      unmount()
    }
  })

  it('sem Provider (aula, admin, playground) nada do host aparece', () => {
    const { container } = mount(1200, null)
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
    expect(screen.queryByText(/na sua conta/)).toBeNull()
    // A marca continua sendo o primeiro botão.
    expect(container.querySelector('header')?.querySelector('button')?.textContent).toContain(
      'Studio',
    )
  })
})

describe('Topbar × o projeto Pro (redesenho de 11/2026)', () => {
  function mountPro(width = 1440) {
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject({
      ...createEmptyProject('01J00000000000000000000PRO', 'Meu jogo Pro'),
      kind: 'pro',
      mode: 'code',
    } as never)
    const view = mount(width, null, (node) => (
      <StudioStoresContext.Provider value={stores}>{node}</StudioStoresContext.Provider>
    ))
    const header = view.container.querySelector('header') as HTMLElement
    return { stores, view, header }
  }

  it('o meio da barra é Rodar / Parar (não o segmentado), desligados até a prévia publicar', () => {
    const { header } = mountPro()
    const grupos = Array.from(header.children).map((el) => el.className)
    expect(grupos).toEqual(['sz-bar__start', 'sz-bar__center', 'sz-bar__end'])
    const meio = header.children[1] as HTMLElement
    expect(within(meio).queryByRole('group', { name: 'Modo de edição' })).toBeNull()
    const rodar = within(meio).getByRole('button', { name: 'Rodar' })
    const parar = within(meio).getByRole('button', { name: 'Parar' })
    expect(rodar.getAttribute('data-live-target')).toBe('studio-run')
    expect(parar.getAttribute('data-live-target')).toBe('studio-stop')
    expect(rodar.hasAttribute('disabled')).toBe(true)
    expect(parar.hasAttribute('disabled')).toBe(true)
    // A barra contribui com UM alvo de cada (o cursor da professora usa `querySelector`). Que
    // ninguém mais na página desenhe os seus no largo é cobrado onde eles moram:
    // `ProWorkspaceLayout.test.tsx` (palco e botão flutuante) e `PythonRuntimePreview.test.tsx`
    // (`controls="hidden"`).
    expect(header.querySelectorAll('[data-live-target="studio-run"]')).toHaveLength(1)
    expect(header.querySelectorAll('[data-live-target="studio-stop"]')).toHaveLength(1)
  })

  it('lê a store da instância: Rodar vira "Rodar de novo", chama a ação e traz o palco; Parar para', () => {
    const { stores, header } = mountPro()
    const run = mock(() => {})
    const stop = mock(() => {})
    const reveal = mock(() => {})
    act(() => {
      stores.proRun.getState().setRevealStage(reveal)
      stores.proRun
        .getState()
        .publish({ phase: 'idle', canRun: true, canStop: false }, { run, stop })
    })
    const meio = header.children[1] as HTMLElement
    fireEvent.click(within(meio).getByRole('button', { name: 'Rodar' }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(reveal).toHaveBeenCalledTimes(1)
    act(() => {
      stores.proRun
        .getState()
        .publish({ phase: 'running', canRun: true, canStop: true }, { run, stop })
    })
    expect(within(meio).getByRole('button', { name: 'Rodar de novo' })).toBeTruthy()
    fireEvent.click(within(meio).getByRole('button', { name: 'Parar' }))
    expect(stop).toHaveBeenCalledTimes(1)
    // A prévia saiu de cena (a proposta do construtor): tudo desliga de novo.
    act(() => stores.proRun.getState().publish(null, null))
    expect(within(meio).getByRole('button', { name: 'Rodar' }).hasAttribute('disabled')).toBe(true)
  })

  it('no Pro o Compartilhar é amarelo (o azul é do Rodar) e o olho da prévia não existe', () => {
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().setProject({
      ...createEmptyProject('01J00000000000000000000PRO', 'Meu jogo Pro'),
      kind: 'pro',
      mode: 'code',
    } as never)
    mount(1440, null, (node) => (
      <StudioStoresContext.Provider value={stores}>
        <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>
      </StudioStoresContext.Provider>
    ))
    expect(screen.getByRole('button', { name: 'Compartilhar' }).className).toBe(
      'sz-bar-pill sz-bar-pill--joy',
    )
    expect(screen.queryByRole('button', { name: 'Ocultar pré-visualização' })).toBeNull()
  })

  it('Cena Viva: sem "Rodar"/"Rodar de novo" e "Parar" na barra (o jogo se controla pelo palco)', () => {
    const projeto = createEmptyProject('01J00000000000000000000CEN', 'Minha cena')
    useProjectStore.setState({
      project: {
        ...projeto,
        installedExtensions: [{ id: 'cena-viva', version: '0.2.0', installedAt: 1 }],
      },
    })
    const { container } = mount(1440, null, (node) => (
      <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>
    ))
    const header = container.querySelector('header') as HTMLElement
    expect(header.hasAttribute('data-sz-cena-viva')).toBe(true)
    expect(header.querySelector('.sz-bar__center')).toBeNull()
    expect(header.querySelectorAll('[data-live-target="studio-run"]')).toHaveLength(0)
    expect(header.querySelectorAll('[data-live-target="studio-stop"]')).toHaveLength(0)
    expect(within(header).queryByRole('button', { name: /^Rodar/ })).toBeNull()
    expect(within(header).queryByRole('button', { name: 'Parar' })).toBeNull()
    // A única ação colorida da barra é o Compartilhar (o CSS da faixa dá o relevo).
    expect(within(header).getByRole('button', { name: 'Compartilhar' }).className).toContain(
      'sz-bar-pill--joy',
    )
    cleanup()
    // Sem a Cena Viva (o Jogo 2D), o Rodar e o Parar continuam no meio da barra.
    useProjectStore.setState({ project: projeto })
    const outro = mount(1440, null)
    const barra = outro.container.querySelector('header') as HTMLElement
    expect(barra.hasAttribute('data-sz-cena-viva')).toBe(false)
    expect(within(barra).getByRole('button', { name: 'Rodar' })).toBeTruthy()
    expect(within(barra).getByRole('button', { name: 'Parar' })).toBeTruthy()
  })

  it('com o projeto já no Mural, o botão vira "Atualizar no Mural"', async () => {
    const status = mock(async () => ({ published: true }))
    mount(1440, null, (node) => (
      <StudioShareProvider value={{ ...SHARE, status }}>{node}</StudioShareProvider>
    ))
    expect(await screen.findByRole('button', { name: 'Atualizar no Mural' })).toBeTruthy()
    expect((status.mock.calls[0] as unknown[])[0]).toMatchObject({ compare: false })
  })

  it('menu ⋯ no Pro em JavaScript: "Mensagens do jogo", "Atalhos do teclado" e sem Extensões', async () => {
    mountPro()
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    const ids = screen
      .getAllByRole('menuitem')
      .map((item) => item.getAttribute('data-sz-menu-item'))
    expect(ids).toContain('shortcuts')
    expect(ids).not.toContain('extensions')
    expect(screen.getByRole('menuitem', { name: 'Mensagens do jogo' })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Atalhos do teclado' }))
    expect(await screen.findByRole('dialog', { name: 'Atalhos do teclado' })).toBeTruthy()
  })

  it('no celular (abaixo de 720px) o meio some: o Rodar é o botão flutuante do workspace', () => {
    const { header } = mountPro(600)
    expect(Array.from(header.children).map((el) => el.className)).toEqual([
      'sz-bar__start',
      'sz-bar__end',
    ])
    expect(document.querySelectorAll('[data-live-target="studio-run"]')).toHaveLength(0)
  })

  it('no estreito os dois ficam só no ícone, com o nome acessível de sempre', () => {
    const { header } = mountPro(800)
    const meio = header.children[1] as HTMLElement
    const rodar = within(meio).getByRole('button', { name: 'Rodar' })
    expect(rodar.className).toContain('sz-bar-pill--icon')
    expect(rodar.getAttribute('title')).toBe('Rodar')
    expect(within(meio).getByRole('button', { name: 'Parar' }).className).toContain(
      'sz-bar-pill--icon',
    )
  })
})

describe('Topbar × a tela-modelo do Estúdio', () => {
  it('três grupos: [voltar, nome, Salvo] · [Rodar, Parar] · [modos, ⋯, Compartilhar]', () => {
    const { container } = mount(1440, null, (node) => (
      <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>
    ))
    const header = container.querySelector('header') as HTMLElement
    expect(header.className).toBe('sz-bar')
    const grupos = Array.from(header.children).map((el) => el.className)
    expect(grupos).toEqual(['sz-bar__start', 'sz-bar__center', 'sz-bar__end'])

    const [inicio, meio, fim] = Array.from(header.children) as HTMLElement[]
    expect(
      within(inicio as HTMLElement).getByRole('button', { name: 'Sistema Zero Studio' }),
    ).toBeTruthy()
    expect(within(inicio as HTMLElement).getByText('Salvo')).toBeTruthy()
    // O meio é Rodar / Parar, também no clássico (redesenho de 11/2026), com UM alvo de cada.
    expect(within(meio as HTMLElement).getByRole('button', { name: 'Rodar' })).toBeTruthy()
    expect(within(meio as HTMLElement).getByRole('button', { name: 'Parar' })).toBeTruthy()
    expect(header.querySelectorAll('[data-live-target="studio-run"]')).toHaveLength(1)
    expect(header.querySelectorAll('[data-live-target="studio-stop"]')).toHaveLength(1)
    // Os modos foram para a direita, antes do ⋯ e do Compartilhar.
    expect(within(fim as HTMLElement).getByRole('group', { name: 'Modo de edição' })).toBeTruthy()
    const nomes = within(fim as HTMLElement)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent)
    expect(nomes.slice(-2)).toEqual(['Mais opções', 'Compartilhar'])
    expect(nomes).not.toContain('Ocultar pré-visualização')
  })

  it('o voltar é UM botão (círculo + marca) com o nome e o title de sempre; a 1600 a marca aparece', () => {
    const onExit = mock(() => {})
    const { container } = render(
      <StudioLayoutProvider value={layoutFor(1600)}>
        <Topbar onExit={onExit} />
      </StudioLayoutProvider>,
    )
    const voltar = screen.getByRole('button', { name: 'Sistema Zero Studio' })
    expect(voltar.className).toBe('sz-bar-back')
    expect(voltar.getAttribute('title')).toBe('Voltar à lista de projetos')
    expect(voltar.querySelector('.sz-bar-back__circle svg')).not.toBeNull()
    expect(within(voltar).getByText('Sistema Zero Studio').className).toBe('sz-bar-brand')
    // A divisória separa a marca da pílula do nome.
    expect(container.querySelector('.sz-bar-divider')).not.toBeNull()
    fireEvent.click(voltar)
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('abaixo de 1600px a marca vira só nome acessível (e a divisória sai)', () => {
    // 1440 de propósito: com desfazer e refazer na barra, a marca a 1360 empurrava o "Salvo" por
    // baixo do segmentado; hoje ela só aparece com folga.
    const { container } = mount(1440, null)
    const voltar = screen.getByRole('button', { name: 'Sistema Zero Studio' })
    expect(within(voltar).getByText('Sistema Zero Studio').className).toBe('sr-only')
    expect(container.querySelector('.sz-bar-divider')).toBeNull()
  })

  it('sem onExit (aula, admin) a marca é estática e só aparece quando cabe', () => {
    const { container, unmount } = render(
      <StudioLayoutProvider value={layoutFor(1600)}>
        <Topbar />
      </StudioLayoutProvider>,
    )
    expect(screen.queryByRole('button', { name: 'Sistema Zero Studio' })).toBeNull()
    expect(container.querySelector('.sz-bar-brand')?.textContent).toBe('Sistema Zero Studio')
    unmount()
    const estreito = render(
      <StudioLayoutProvider value={layoutFor(1200)}>
        <Topbar />
      </StudioLayoutProvider>,
    )
    expect(estreito.container.querySelector('.sz-bar-brand')).toBeNull()
  })

  it('o segmentado: ícone + rótulo no largo, só o ícone (rótulo sr-only + title) abaixo dele', () => {
    const { unmount } = mount(1440, null)
    const blocos = screen.getByRole('button', { name: 'Blocos' })
    expect(blocos.className).toBe('sz-bar-mode')
    expect(blocos.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Ponte' }).getAttribute('aria-pressed')).toBe('false')
    expect(blocos.querySelector('svg')).not.toBeNull()
    expect(within(blocos).getByText('Blocos').className).toBe('')
    expect(blocos.getAttribute('title')).toBeNull()
    unmount()

    mount(900, null)
    const estreito = screen.getByRole('button', { name: 'Blocos' })
    expect(within(estreito).getByText('Blocos').className).toBe('sr-only')
    expect(estreito.getAttribute('title')).toBe('Blocos')
    fireEvent.click(screen.getByRole('button', { name: 'Ponte' }))
    expect(useProjectStore.getState().project?.mode).toBe('bridge')
  })

  it('o "Salvo" é a pílula menta sem role no largo; não salvo e erro trocam o tom', () => {
    const { unmount } = mount(1440, null)
    // O texto mora num span próprio (que encolhe com reticências); a pílula é o pai dele.
    const salvo = screen.getByText('Salvo').parentElement as HTMLElement
    expect(salvo.className).toBe('sz-bar-seal sz-bar-seal--ok')
    expect(salvo.getAttribute('role')).toBeNull()
    expect(salvo.getAttribute('title')).toBe('Salvo')
    unmount()

    useProjectStore.setState({ isDirty: true })
    const sujo = mount(1440, null)
    expect(screen.getByText('Alterações não salvas').parentElement?.className).toContain(
      'sz-bar-seal--warn',
    )
    sujo.unmount()

    useProjectStore.setState({ saveError: 'Sem espaço no aparelho' })
    mount(1440, null)
    const erro = screen.getByText('Erro ao salvar').parentElement as HTMLElement
    expect(erro.className).toContain('sz-bar-seal--danger')
    expect(erro.getAttribute('title')).toBe('Sem espaço no aparelho')
  })

  // Full review de 11/09/2026: com desfazer e refazer na barra, os limites antigos deixavam a
  // esquerda passar por baixo do segmentado (medido no playground com o chrome do host, no pior
  // caso de texto). Os limites novos, travados pelo que eles fazem:
  it('no largo apertado (abaixo de 1400) as pílulas e o segmentado ficam no ícone, na altura larga', () => {
    mount(1200, null, (node) => <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>)
    const header = document.querySelector('header') as HTMLElement
    expect(header.className).toBe('sz-bar')
    const blocos = screen.getByRole('button', { name: 'Blocos' })
    expect(within(blocos).getByText('Blocos').className).toBe('sr-only')
    expect(screen.getByRole('button', { name: 'Compartilhar' }).textContent).toBe('')
  })

  it('abaixo de 520px a barra fica compacta (o "Salvo" vira a bolinha, o nome perde o lápis)', () => {
    const { container } = mount(500, null)
    expect(container.querySelector('header')?.className).toContain('sz-bar--compact')
    expect(screen.getByRole('status', { name: 'Salvo' }).className).toContain('rounded-full')
  })

  it('compacto: o "Salvo" continua a bolinha com role status (o e2e a 390px)', () => {
    mount(390, null)
    const bolinha = screen.getByRole('status', { name: 'Salvo' })
    expect(bolinha.textContent).toBe('')
    expect(bolinha.className).toContain('rounded-full')
  })

  it('o nome: pílula com lápis; clicar leva o FOCO ao campo, Enter grava e devolve o foco', () => {
    mount(1440, null)
    const pilula = screen.getByRole('button', { name: 'Meu jogo' })
    expect(pilula.className).toBe('sz-bar-name')
    expect(pilula.getAttribute('title')).toBe('Renomear projeto')
    expect(pilula.querySelector('svg')).not.toBeNull()

    fireEvent.click(pilula)
    const campo = screen.getByRole('textbox', { name: 'Nome do projeto' }) as HTMLInputElement
    expect(document.activeElement).toBe(campo)
    fireEvent.change(campo, { target: { value: '  Nave veloz  ' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
    // O Enter tira o foco do campo (blur → grava); aqui o blur é disparado à mão, como o
    // navegador faria.
    fireEvent.blur(campo)
    expect(useProjectStore.getState().project?.name).toBe('Nave veloz')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Nave veloz' }))
  })

  it('o nome: Esc desiste sem gravar e devolve o foco à pílula', () => {
    mount(1440, null)
    fireEvent.click(screen.getByRole('button', { name: 'Meu jogo' }))
    const campo = screen.getByRole('textbox', { name: 'Nome do projeto' })
    fireEvent.change(campo, { target: { value: 'Outro nome' } })
    fireEvent.keyDown(campo, { key: 'Escape' })
    expect(screen.queryByRole('textbox', { name: 'Nome do projeto' })).toBeNull()
    expect(useProjectStore.getState().project?.name).toBe('Meu jogo')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Meu jogo' }))
  })

  it('compacto: o nome vira só o lápis (antes encolhia até sumir), com o nome no nome acessível', () => {
    mount(390, null)
    const lapis = screen.getByRole('button', { name: 'Meu jogo' })
    expect(lapis.className).toBe('sz-bar-name sz-bar-name--icon')
    expect(lapis.textContent).toBe('')
    expect(lapis.querySelector('svg')).not.toBeNull()
    expect(lapis.getAttribute('title')).toBe('Renomear projeto: Meu jogo')
  })

  it('o "⋯" é o círculo quieto da barra', () => {
    mount(1440, null)
    expect(screen.getByRole('button', { name: 'Mais opções' }).className).toBe('sz-bar-icon-btn')
  })

  it('Compartilhar: pílula amarela com o rótulo no largo (o azul é do Rodar), só o ícone abaixo', () => {
    const comShare = (node: ReactElement) => (
      <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>
    )
    const { unmount } = mount(1440, null, comShare)
    const largo = screen.getByRole('button', { name: 'Compartilhar' })
    expect(largo.className).toBe('sz-bar-pill sz-bar-pill--joy')
    expect(largo.textContent).toBe('Compartilhar')
    unmount()

    mount(900, null, comShare)
    const estreito = screen.getByRole('button', { name: 'Compartilhar' })
    expect(estreito.className).toBe('sz-bar-pill sz-bar-pill--joy sz-bar-pill--icon')
    expect(estreito.textContent).toBe('')
  })

  it('Zappy: a pílula suave com o nome a partir de 1600px, só a faísca abaixo; abrir = expandido', () => {
    const comZappy = (node: ReactElement) => (
      <StudioTutorProvider value={{ adapter: {} as StudioTutorAdapter }}>
        {node}
      </StudioTutorProvider>
    )
    const { unmount } = mount(1600, null, comZappy)
    const largo = screen.getByRole('button', { name: 'Abrir Zappy' })
    expect(largo.className).toBe('sz-bar-pill sz-bar-pill--soft')
    expect(largo.textContent).toBe('Zappy')
    expect(largo.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(largo)
    expect(screen.getByRole('button', { name: 'Fechar Zappy' }).getAttribute('aria-expanded')).toBe(
      'true',
    )
    unmount()

    // A 1440 (o notebook) o Zappy já é só a faísca: Rodar / Parar e os modos dividem a barra.
    for (const width of [1440, 900]) {
      const { unmount: sai } = mount(width, null, comZappy)
      const icone = screen.getByRole('button', { name: 'Abrir Zappy' })
      expect(icone.className).toBe('sz-bar-pill sz-bar-pill--soft sz-bar-pill--icon')
      expect(icone.textContent).toBe('')
      expect(icone.getAttribute('title')).toBe('Zappy')
      sai()
    }
  })

  it('Compartilhar desabilitado: aria-disabled, o motivo no nome e a bolha de dica', () => {
    const motivo = 'Envie ao professor primeiro'
    mount(1440, null, (node) => (
      <StudioShareProvider value={SHARE}>
        <StudioShareDisabledProvider value={motivo}>{node}</StudioShareDisabledProvider>
      </StudioShareProvider>
    ))
    const botao = screen.getByRole('button', { name: motivo })
    expect(botao.getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('tooltip').textContent).toBe(motivo)
    fireEvent.click(botao)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('projeto com extensão ainda em construção: Compartilhar desabilitado com a frase da recusa', () => {
    const project = createEmptyProject('01J00000000000000000000TOP', 'Meu jogo')
    useProjectStore.setState({
      project: {
        ...project,
        installedExtensions: [
          { id: 'game-2d', version: '2.1.0', installedAt: 1 },
          { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
        ],
      },
    })
    mount(1440, null, (node) => <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>)
    const botao = screen.getByRole('button', { name: /ainda está em construção/ })
    expect(botao.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(botao)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Topbar × desfazer e refazer', () => {
  /** Uma pilha falsa que a barra lê pelo registro da instância (o `editorHistory` das stores). */
  function fakeHistory(canUndo: boolean, canRedo: boolean) {
    const listeners = new Set<() => void>()
    const state = { canUndo, canRedo }
    return {
      state,
      undo: mock(() => {}),
      redo: mock(() => {}),
      canUndo: () => state.canUndo,
      canRedo: () => state.canRedo,
      subscribe(listener: () => void) {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
      emit() {
        for (const listener of listeners) listener()
      },
    }
  }

  function mountInStudio(width: number, mode: 'blocks' | 'bridge' | 'code' = 'blocks') {
    const stores = createStudioStores({ persistence: 'none' })
    const project = createEmptyProject('01J00000000000000000000UND', 'Meu jogo')
    stores.project.setState({ project: { ...project, mode }, isDirty: false, saveError: null })
    const view = render(
      <StudioStoresContext.Provider value={stores}>
        <StudioLayoutProvider value={layoutFor(width)}>
          <Topbar onExit={() => {}} />
        </StudioLayoutProvider>
      </StudioStoresContext.Provider>,
    )
    return { stores, view }
  }

  it('fora de um Studio (sem editor) a barra não mostra os botões', () => {
    mount(1440, null)
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
  })

  it('no largo: dois círculos entre o Zappy e o ⋯, nome fixo e a dica diz onde', () => {
    const { stores } = mountInStudio(1440)
    const blocos = fakeHistory(true, false)
    act(() => {
      stores.editorHistory.register('blocks', blocos)
    })
    const desfazer = screen.getByRole('button', { name: 'Desfazer' })
    const refazer = screen.getByRole('button', { name: 'Refazer' })
    expect(desfazer.className).toBe('sz-bar-icon-btn')
    expect(desfazer.getAttribute('title')).toBe('Desfazer nos blocos (Ctrl+Z)')
    expect(refazer.getAttribute('title')).toBe('Refazer nos blocos (Ctrl+Y)')
    expect((desfazer as HTMLButtonElement).disabled).toBe(false)
    expect((refazer as HTMLButtonElement).disabled).toBe(true)
    // A ordem da tela-modelo: desfazer e refazer logo antes do "⋯" (o olho saiu da barra).
    const fim = desfazer.closest('.sz-bar__end') as HTMLElement
    const nomes = within(fim)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'))
    const i = nomes.indexOf('Desfazer')
    expect(nomes.slice(i, i + 3)).toEqual(['Desfazer', 'Refazer', 'Mais opções'])

    fireEvent.click(desfazer)
    expect(blocos.undo).toHaveBeenCalledTimes(1)
    // A pilha mudou (o adaptador avisa): o refazer liga.
    blocos.state.canRedo = true
    act(() => blocos.emit())
    fireEvent.click(screen.getByRole('button', { name: 'Refazer' }))
    expect(blocos.redo).toHaveBeenCalledTimes(1)
  })

  it('com o editor ainda carregando (nada registrado), os botões aparecem desligados', () => {
    mountInStudio(1440)
    const desfazer = screen.getByRole('button', { name: 'Desfazer' })
    expect((desfazer as HTMLButtonElement).disabled).toBe(true)
  })

  it('na Ponte o alvo é o último editor tocado: blocos até a criança tocar no código', () => {
    const { stores } = mountInStudio(1440, 'bridge')
    const blocos = fakeHistory(true, false)
    const codigo = fakeHistory(true, true)
    act(() => {
      stores.editorHistory.register('blocks', blocos)
      stores.editorHistory.register('code', codigo)
    })
    const desfazer = () => screen.getByRole('button', { name: 'Desfazer' })
    expect(desfazer().getAttribute('title')).toBe('Desfazer nos blocos (Ctrl+Z)')

    act(() => stores.editorHistory.markActive('code'))
    expect(desfazer().getAttribute('title')).toBe('Desfazer no código (Ctrl+Z)')
    fireEvent.click(desfazer())
    expect(codigo.undo).toHaveBeenCalledTimes(1)
    expect(blocos.undo).not.toHaveBeenCalled()
  })

  it('no modo Código o alvo é sempre o código', () => {
    const { stores } = mountInStudio(1440, 'code')
    const codigo = fakeHistory(true, false)
    act(() => {
      stores.editorHistory.register('code', codigo)
      // Um toque antigo nos blocos (de outro modo) não muda o alvo aqui.
      stores.editorHistory.markActive('blocks')
    })
    const desfazer = screen.getByRole('button', { name: 'Desfazer' })
    expect(desfazer.getAttribute('title')).toBe('Desfazer no código (Ctrl+Z)')
  })

  it('abaixo de 720px (o estreito apertado) os dois também moram no "⋯"; a 760 ficam na barra', () => {
    const acima = mountInStudio(760)
    act(() => {
      acima.stores.editorHistory.register('blocks', fakeHistory(true, false))
    })
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy()
    acima.view.unmount()

    const { stores } = mountInStudio(700)
    act(() => {
      stores.editorHistory.register('blocks', fakeHistory(true, false))
    })
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    const editar = screen.getByRole('group', { name: 'Editar' })
    expect(
      within(editar)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Desfazer', 'Refazer'])
  })

  it('no compacto os dois saem da barra e entram no "⋯", numa seção Editar', () => {
    const { stores } = mountInStudio(390)
    const blocos = fakeHistory(true, false)
    act(() => {
      stores.editorHistory.register('blocks', blocos)
    })
    expect(screen.queryByRole('button', { name: 'Desfazer' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    const editar = screen.getByRole('group', { name: 'Editar' })
    const itens = within(editar).getAllByRole('menuitem')
    expect(itens.map((item) => item.textContent)).toEqual(['Desfazer', 'Refazer'])
    expect((itens[1] as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(itens[0] as HTMLElement)
    expect(blocos.undo).toHaveBeenCalledTimes(1)
  })
})

describe('Topbar × fala gravada pela criança (proteção do menor, 07/12/2026)', () => {
  const VOZ =
    'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.'
  const comFala = (asset: Record<string, unknown>) =>
    useProjectStore.setState({
      project: {
        ...createEmptyProject('01J00000000000000000000VOZ', 'Cena'),
        assets: [
          {
            id: 'f1',
            kind: 'audio',
            source: 'upload',
            dataUrl: 'data:audio/webm;base64,AAAA',
            name: 'fala-1',
            capture: 'microphone',
            ...asset,
          },
        ],
      },
    })

  it('o Compartilhar diz por que não publica antes de a criança tentar, e volta sem as falas', () => {
    comFala({})
    mount(1440, null, (node) => <StudioShareProvider value={SHARE}>{node}</StudioShareProvider>)
    const botao = screen.getByRole('button', { name: VOZ })
    expect(botao.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(botao)
    expect(screen.queryByRole('dialog') === null).toBe(true)
    act(() => {
      comFala({ name: 'oi-gato' })
    })
    expect(screen.getByRole('button', { name: VOZ }).getAttribute('aria-disabled')).toBe('true')
    // O som `fala-1` enviado do computador, sem a marca do microfone, não trava nada.
    act(() => {
      comFala({ capture: undefined })
    })
    expect(screen.getByRole('button', { name: 'Compartilhar' }).getAttribute('aria-disabled')).toBe(
      'false',
    )
    act(() => {
      comFala({})
    })
    expect(screen.getByRole('button', { name: VOZ }).getAttribute('aria-disabled')).toBe('true')
    act(() => {
      useProjectStore.setState({
        project: createEmptyProject('01J00000000000000000000VOZ', 'Cena'),
      })
    })
    expect(screen.getByRole('button', { name: 'Compartilhar' }).getAttribute('aria-disabled')).toBe(
      'false',
    )
  })
})

it('palavras opcionais preservam os nomes acessíveis de Rodar e Parar', () => {
  const view = mount(1600, null, (node) => (
    <CreatorPresentationProvider
      value={creatorPedagogicalPresentation('studio', 'inventor', { words: false })}
    >
      {node}
    </CreatorPresentationProvider>
  ))
  const run = screen.getByRole('button', { name: 'Rodar' })
  const stop = screen.getByRole('button', { name: 'Parar' })
  expect(run.querySelector('span')?.className).toBe('sr-only')
  expect(stop.querySelector('span')?.className).toBe('sr-only')
  expect(view.container.querySelectorAll('[data-live-target="studio-run"]')).toHaveLength(1)
})

describe('A barra da Faísca', () => {
  const naFaisca = (width: number) => {
    const stores = createStudioStores({ persistence: 'none' })
    const project = createEmptyProject('01J00000000000000000000FAI', 'Meu jogo')
    stores.project.setState({ project, isDirty: false, saveError: null })
    return mount(width, null, (node) => (
      <StudioStoresContext.Provider value={stores}>
        <StudioConfigProvider value={{ ...STANDALONE_CONFIG, faisca: true }}>
          {node}
        </StudioConfigProvider>
      </StudioStoresContext.Provider>
    ))
  }

  it('muda o nome na janela e descarta a segunda edição ao cancelar', async () => {
    naFaisca(1600)
    fireEvent.click(screen.getByRole('button', { name: 'Meu jogo' }))
    const caixa = within(await screen.findByRole('dialog', { name: 'Que nome ele vai ter?' }))
    fireEvent.change(caixa.getByLabelText('Nome do jogo'), { target: { value: 'Gato na Lua' } })
    fireEvent.submit(caixa.getByRole('button', { name: 'Guardar o nome' }).closest('form')!)
    fireEvent.click(screen.getByRole('button', { name: 'Gato na Lua' }))
    fireEvent.change(screen.getByLabelText('Nome do jogo'), { target: { value: 'Outro nome' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(screen.getByRole('button', { name: 'Gato na Lua' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('é a do design system, com o Desfazer por extenso e sem "Mais opções"', () => {
    naFaisca(1600)
    expect(document.querySelector('.kz-editor') !== null).toBe(true)
    expect(document.querySelector('.sz-bar') === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Desfazer' }).textContent).toBe('Desfazer')
    expect(screen.queryByRole('button', { name: 'Mais opções' }) === null).toBe(true)
  })

  it('no celular, o Desfazer continua na barra e o resto vai para "Mais opções"', () => {
    naFaisca(390)
    expect(screen.getAllByRole('button', { name: 'Desfazer' })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Mais opções' }) !== null).toBe(true)
  })
})
