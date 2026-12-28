import { afterAll, afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { fingirNavegacao } from './support/rota'

/**
 * O "modo foco" esconde o menu lateral ao entrar nas aulas e ferramentas de
 * criação. Estes testes verificam onde o controle aparece e se cada entrada
 * começa recolhida, sem afetar o menu das demais páginas.
 */
let pathname = '/estudio'
const refresh = mock(() => {})
await fingirNavegacao({
  usePathname: () => pathname,
  useRouter: () => ({ refresh }),
})

const { FocusModeProvider } = await import('../src/components/kids/focus-mode')
const { FocusModeToggle } = await import('../src/components/kids/focus-mode-toggle')

/**
 * A largura da janela na mão: o `useMinWidth` lê `matchMedia`.
 *
 * ⚠️⚠️ Só responde às consultas de `min-width`; qualquer outra (`prefers-reduced-motion`, por exemplo) é
 * `false`, e o original volta no `afterAll` (full review de 16/09/2026). O falso respondia `true` a
 * toda consulta sem `min-width` e nunca era desfeito: como o bun roda os arquivos no mesmo processo,
 * o player de cena de TODO arquivo seguinte rodava com "menos movimento" ligado sem saber, e o teste
 * da barra do quadro em andamento (`lesson-scene-design`) reprovava conforme a ordem dos arquivos.
 */
const matchMediaOriginal = Object.getOwnPropertyDescriptor(window, 'matchMedia')
function setViewportWidth(width: number): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      const min = /\(min-width:\s*(\d+)px\)/.exec(query)?.[1]
      return {
        matches: min !== undefined && width >= Number(min),
        addEventListener: () => {},
        removeEventListener: () => {},
      }
    },
  })
}
afterAll(() => {
  if (matchMediaOriginal) Object.defineProperty(window, 'matchMedia', matchMediaOriginal)
  else Reflect.deleteProperty(window, 'matchMedia')
})

function renderNav(viewerId = 'perfil-1') {
  return render(
    <FocusModeProvider viewerId={viewerId}>
      <FocusModeToggle target="nav" />
    </FocusModeProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  setViewportWidth(1280)
})

afterEach(cleanup)

it('Faísca abre as quatro galerias com a alça no desktop e conserva as barras no tablet', () => {
  const anterior = document.documentElement.dataset.band
  document.documentElement.dataset.band = 'faisca'
  try {
    for (const path of ['/estudio', '/pinta', '/molda', '/pensa']) {
      pathname = path
      setViewportWidth(1440)
      const desktop = renderNav()
      fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
      fireEvent.click(screen.getByRole('button', { name: 'Esconder menu' }))
      expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeTruthy()
      desktop.unmount()
      setViewportWidth(834)
      const tablet = renderNav()
      expect(screen.queryByRole('button')).toBeNull()
      tablet.unmount()
    }
  } finally {
    if (anterior === undefined) delete document.documentElement.dataset.band
    else document.documentElement.dataset.band = anterior
  }
})

const { useFocusMode } = await import('../src/components/kids/focus-mode')

/** Sonda do estado que o shell usa para decidir se a alça aparece. */
function Probe() {
  const { navAvailable, outlineAvailable, navCollapsed } = useFocusMode()
  return (
    <output
      data-nav={String(navAvailable)}
      data-outline={String(outlineAvailable)}
      data-collapsed={String(navCollapsed)}
    />
  )
}

describe('modo foco — o que as ferramentas leem (`navAvailable`)', () => {
  it('é oferecido no personagem e no quarto, a partir de 768px; nas galerias o menu já está aberto', () => {
    for (const [route, alca] of [
      ['/meu-avatar', true],
      ['/quarto', true],
      ['/estudio', false],
      ['/pensa', false],
      ['/pinta', false],
      ['/molda', false],
    ] as const) {
      pathname = route
      const { container, unmount } = render(
        <FocusModeProvider viewerId="perfil-1">
          <Probe />
        </FocusModeProvider>,
      )
      const probe = container.querySelector('output')
      expect([route, probe?.getAttribute('data-nav')]).toEqual([route, String(alca)])
      expect([route, probe?.getAttribute('data-collapsed')]).toEqual([route, String(alca)])
      // A lista de aulas segue EXCLUSIVA da aula.
      expect(probe?.getAttribute('data-outline')).toBe('false')
      unmount()
    }
  })

  it('não é oferecido abaixo de 768px nem fora das telas de foco', () => {
    setViewportWidth(500)
    for (const route of ['/estudio', '/meu-avatar', '/quarto']) {
      pathname = route
      const narrow = render(
        <FocusModeProvider viewerId="perfil-1">
          <Probe />
        </FocusModeProvider>,
      )
      expect(narrow.container.querySelector('output')?.getAttribute('data-nav')).toBe('false')
      narrow.unmount()
    }

    setViewportWidth(1280)
    for (const route of ['/criar', '/cursos', '/perfil', '/']) {
      pathname = route
      const { container, unmount } = render(
        <FocusModeProvider viewerId="perfil-1">
          <Probe />
        </FocusModeProvider>,
      )
      expect(container.querySelector('output')?.getAttribute('data-nav')).toBe('false')
      expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('false')
      unmount()
    }
  })
})

describe('modo foco — onde o botão do menu é oferecido', () => {
  it('está disponível no personagem e no quarto pelo shell', () => {
    for (const route of ['/meu-avatar', '/quarto']) {
      pathname = route
      const { unmount } = renderNav()
      expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
      unmount()
    }
  })

  it('recolhe as duas barras por padrão na aula de notebook e permite reabrir', () => {
    pathname = '/cursos/meu-curso/aulas/abc123'
    const { container } = render(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="nav" />
        <FocusModeToggle target="outline" />
      </FocusModeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
    // A lista de aulas segue EXCLUSIVA da aula.
    expect(screen.getByRole('button', { name: 'Mostrar lista de aulas' })).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    expect(screen.getByRole('button', { name: 'Esconder menu' })).toBeDefined()
    expect(localStorage.getItem('sz:kids:hide-nav:perfil-1')).toBeNull()
    expect(container.querySelector('button[data-side="left"]')).not.toBeNull()
    expect(container.querySelector('button[data-side="right"]')).not.toBeNull()
  })

  it('entra em cada aula com os menus recolhidos também em monitor largo', () => {
    pathname = '/cursos/meu-curso/aulas/primeira'
    setViewportWidth(1800)
    const { rerender } = render(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="nav" />
        <FocusModeToggle target="outline" />
      </FocusModeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Mostrar lista de aulas' })).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    pathname = '/cursos/meu-curso/aulas/segunda'
    rerender(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="nav" />
        <FocusModeToggle target="outline" />
      </FocusModeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
  })

  it('no celular permite abrir a lista de aulas sem exibir o controle do menu global', () => {
    pathname = '/cursos/meu-curso/aulas/primeira'
    setViewportWidth(390)
    render(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="nav" />
        <FocusModeToggle target="outline" />
      </FocusModeProvider>,
    )
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar lista de aulas' }))
    expect(screen.getByRole('button', { name: 'Esconder lista de aulas' })).toBeDefined()
  })

  it('ao trocar de perfil, a aula volta ao estado recolhido', () => {
    pathname = '/cursos/meu-curso/aulas/primeira'
    const { rerender } = render(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    expect(screen.getByRole('button', { name: 'Esconder menu' })).toBeDefined()
    rerender(
      <FocusModeProvider viewerId="perfil-2">
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
  })

  it('não aparece nas demais telas, inclusive na página Criar', () => {
    for (const route of ['/criar', '/cursos', '/perfil', '/']) {
      pathname = route
      const { unmount } = renderNav()
      expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
      unmount()
    }
  })

  it('não aparece abaixo de 768px, onde a sidebar nem existe', () => {
    pathname = '/estudio'
    setViewportWidth(500)
    renderNav()
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
  })

  it('a lista de aulas NÃO é oferecida nos apps de criação', () => {
    pathname = '/estudio'
    render(
      <FocusModeProvider viewerId="perfil-1">
        <FocusModeToggle target="outline" />
      </FocusModeProvider>,
    )
    expect(screen.queryByRole('button', { name: /lista de fases/i })).toBeNull()
  })
})

describe('modo foco — o controle em si', () => {
  it('NÃO tem `title` (com aria-label ele viraria descrição e o leitor repetiria)', () => {
    pathname = '/quarto'
    renderNav()
    expect(screen.getByRole('button', { name: 'Mostrar menu' }).getAttribute('title')).toBeNull()
  })

  it('é uma alça presa à borda, não um quadrado no cabeçalho', () => {
    pathname = '/cursos/meu-curso/aulas/abc123'
    const { container } = renderNav()
    const handle = container.querySelector('button[data-side="left"]')
    expect(handle?.classList.contains('fixed')).toBe(true)
    expect(handle?.getAttribute('style')).toContain('left: 0')
    expect(handle?.getAttribute('aria-controls')).toBe('kids-app-sidebar')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    expect(handle?.getAttribute('style')).toContain('var(--kids-menu-width)')
  })
})

function WorkspaceProbe() {
  const { navCollapsed, setWorkspaceActive } = useFocusMode()
  return (
    <>
      <output data-testid="nav-collapsed">{String(navCollapsed)}</output>
      <button type="button" onClick={() => setWorkspaceActive(true)}>
        Abrir projeto
      </button>
      <button type="button" onClick={() => setWorkspaceActive(false)}>
        Voltar à galeria
      </button>
    </>
  )
}

describe('modo foco — projeto aberto', () => {
  it('a galeria da ferramenta fica com o menu (sem alça) e só a criação aberta recolhe', () => {
    for (const route of ['/estudio', '/pinta', '/molda', '/pensa']) {
      pathname = route
      const { unmount } = render(
        <FocusModeProvider viewerId="perfil-1">
          <FocusModeToggle target="nav" />
          <WorkspaceProbe />
        </FocusModeProvider>,
      )
      expect(screen.getByTestId('nav-collapsed').textContent).toBe('false')
      expect(screen.queryByRole('button', { name: /menu/i }) === null).toBe(true)
      fireEvent.click(screen.getByRole('button', { name: 'Abrir projeto' }))
      expect(screen.queryByRole('button', { name: /menu/i }) === null).toBe(true)
      expect(screen.getByTestId('nav-collapsed').textContent).toBe('true')
      fireEvent.click(screen.getByRole('button', { name: 'Voltar à galeria' }))
      expect(screen.getByTestId('nav-collapsed').textContent).toBe('false')
      unmount()
    }
  })

  it('o Estúdio Pro já nasce sem alça; avatar, quarto e aula não perdem a sua', () => {
    for (const route of ['/estudio/pro/abc123', '/meu-avatar', '/quarto', '/cursos/a/aulas/b']) {
      pathname = route
      const { unmount } = renderNav()
      if (route.startsWith('/estudio/pro/')) {
        expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
      } else {
        expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
      }
      unmount()
    }
  })
})

describe('modo foco — estado por visita', () => {
  it('começa recolhido e o clique alterna o menu sem gravar preferência', () => {
    pathname = '/quarto'
    renderNav('perfil-1')

    const button = screen.getByRole('button', { name: 'Mostrar menu' })
    expect(button.getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(button)

    const pressed = screen.getByRole('button', { name: 'Esconder menu' })
    expect(pressed.getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem('sz:kids:hide-nav:perfil-1')).toBeNull()

    fireEvent.click(pressed)
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
    expect(localStorage.getItem('sz:kids:hide-nav:perfil-1')).toBeNull()
  })

  it('ignora preferências antigas e recolhe novamente ao trocar de perfil', () => {
    localStorage.setItem('sz:kids:hide-nav:perfil-1', '1')
    pathname = '/quarto'

    const { rerender } = renderNav('perfil-1')
    expect(screen.getByRole('button', { name: 'Mostrar menu' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))

    rerender(
      <FocusModeProvider viewerId="perfil-2">
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
  })

  it('abre o menu em Criar e recolhe ao entrar de novo em uma tela de foco', () => {
    pathname = '/quarto'
    const { rerender, container } = render(
      <FocusModeProvider viewerId="perfil-1">
        <Probe />
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('false')

    pathname = '/criar'
    rerender(
      <FocusModeProvider viewerId="perfil-1">
        <Probe />
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('false')
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()

    pathname = '/meu-avatar'
    rerender(
      <FocusModeProvider viewerId="perfil-1">
        <Probe />
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar menu' }))
    pathname = '/quarto'
    rerender(
      <FocusModeProvider viewerId="perfil-1">
        <Probe />
        <FocusModeToggle target="nav" />
      </FocusModeProvider>,
    )
    expect(container.querySelector('output')?.getAttribute('data-collapsed')).toBe('true')
  })
})
