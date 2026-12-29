import { afterAll, afterEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { fingirNavegacao } from './support/rota'

/**
 * Contrato de LAYOUT do `MainContainer` para apps embarcados. "App embarcado NÃO rola a
 * janela" e "é de borda a borda" só se provam em browser (happy-dom não faz layout), mas
 * as CLASSES são o mecanismo — e classe some em limpeza sem ninguém perceber. Trava:
 *  - o regime de altura das rotas embarcadas (galeria: calc com o alto do celular até `lg`;
 *    criação aberta: a tela inteira, `h-dvh`, sem o alto e sem a barra; as duas com
 *    `md:min-h-[34rem]` + `overflow-hidden`) — sem o min-height, janela desktop < ~544px CLIPA o pé do app;
 *  - BORDA A BORDA (07/09/2026): nenhum padding lateral/superior, nenhuma calha, nenhum
 *    puxador dentro do <main> — o botão do menu e o selo vivem na barra da ferramenta;
 *  - o ramo normal SEM o regime (páginas comuns rolam a janela, como sempre);
 *  - o PAR main ↔ frames: `md:min-h-[34rem]` do main = piso `min-h-[34rem]` dos frames + zero
 *    de padding — mexeu num, mexa no outro;
 *  - o Molda no MESMO regime desde o lote 6b (11/09/2026): a calha e o puxador saíram.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: o mock ESPALHA o módulo atual (receita
 * do focus-mode.test.tsx) para nenhum outro arquivo perder export.
 */
let pathname = '/pinta'
await fingirNavegacao({
  usePathname: () => pathname,
})

const { MainContainer } = await import('../src/components/kids/main-container')
const { FocusModeProvider, useFocusMode } = await import('../src/components/kids/focus-mode')
const { EMBEDDED_APP_FRAME, EMBEDDED_STUDIO_FRAME } = await import(
  '../src/components/kids/embedded-app-loading'
)

/** happy-dom não implementa `matchMedia`; o FocusModeProvider usa. */
const matchMediaOriginal = Object.getOwnPropertyDescriptor(window, 'matchMedia')
Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
})
afterAll(() => {
  if (matchMediaOriginal) Object.defineProperty(window, 'matchMedia', matchMediaOriginal)
  else Reflect.deleteProperty(window, 'matchMedia')
})

afterEach(cleanup)

function mainFor(path: string): HTMLElement {
  pathname = path
  const { container } = render(
    <FocusModeProvider viewerId="perfil-teste">
      <MainContainer>
        <div>conteudo</div>
      </MainContainer>
    </FocusModeProvider>,
  )
  const main = container.querySelector('main')
  if (!main) throw new Error('main não renderizou')
  return main
}

// `/meu-avatar` entrou em 19/09/2026: o configurador saiu do `fixed inset-0` e passou a ocupar
// a área útil como as ferramentas.
const GALERIAS = ['/pinta', '/estudio', '/pensa', '/molda']
const EMBEDDED = ['/pinta', '/estudio', '/estudio/pro/abc', '/pensa', '/molda', '/meu-avatar']

describe('MainContainer: regime de altura + borda a borda dos apps embarcados', () => {
  it('rota embarcada trava a altura e fica de borda a borda (sem padding, calha ou puxador)', () => {
    for (const path of EMBEDDED) {
      const main = mainFor(path)
      const cls = main.className.split(' ')
      for (const token of [
        'flex',
        'min-h-0',
        'w-full',
        'flex-col',
        'overflow-hidden',
        'md:min-h-[34rem]',
        // A galeria segue com o menu: até 1024px ficam o alto e a barra do celular. Com a criação
        // aberta os dois saem, e a altura é a da tela.
        ...(GALERIAS.includes(path)
          ? ['h-[calc(100dvh-var(--kids-topo))]', 'pb-(--kids-barra)', 'lg:h-dvh', 'lg:flex-none']
          : ['h-dvh', 'flex-none', '[--kids-barra:0px]']),
      ]) {
        expect(cls).toContain(token)
      }
      for (const token of [
        'relative',
        'px-2',
        'pt-4',
        'md:py-4',
        'md:pr-4',
        'md:pl-9',
        'md:min-h-[36rem]',
      ]) {
        expect(cls).not.toContain(token)
      }
      // Nenhum padding de topo/lado (só o `pb-*` do mobile é permitido).
      expect(cls.filter((t) => /^(md:)?p[xytlr]-/.test(t))).toEqual([])
      // O puxador saiu do host: o botão do menu mora na barra da ferramenta.
      expect(main.querySelector('button')).toBeNull()
      cleanup()
    }
  })

  it.each(GALERIAS)('%s restaura a galeria ao fechar o editor de borda a borda', (path) => {
    pathname = path
    function Ferramenta() {
      const { galleryNav, setWorkspaceActive } = useFocusMode()
      return (
        <button type="button" onClick={() => setWorkspaceActive(galleryNav)}>
          {galleryNav ? 'Abrir editor' : 'Voltar à galeria'}
        </button>
      )
    }
    const view = render(
      <FocusModeProvider viewerId="perfil-teste">
        <MainContainer>
          <Ferramenta />
        </MainContainer>
      </FocusModeProvider>,
    )
    const main = view.getByRole('main')
    expect(main.classList.contains('lg:h-dvh')).toBe(true)
    fireEvent.click(view.getByRole('button', { name: 'Abrir editor' }))
    expect(main.classList.contains('h-dvh')).toBe(true)
    expect(main.className).not.toContain('--kids-topo')
    expect(main.className).not.toContain('pb-')
    expect(main.classList.contains('w-full')).toBe(true)
    expect(main.className).not.toContain('max-w-')
    expect(main.className).not.toContain('px-')
    fireEvent.click(view.getByRole('button', { name: 'Voltar à galeria' }))
    expect(main.classList.contains('lg:h-dvh')).toBe(true)
  })

  it('⚠️ o QUARTO recolhe o menu mas fica FORA do regime: as bandejas rolam', () => {
    // A tela é de foco (`FOCUS_ONLY_PREFIXES`), mas travar a altura aqui cortaria as bandejas
    // de móveis sem caminho de rolagem — é a razão de existirem duas réguas.
    const main = mainFor('/quarto')
    expect(main.className).not.toContain('overflow-hidden')
    expect(main.className).not.toContain('h-dvh')
    expect(main.className).toContain('flex-1')
    // A barra do celular sai com o quarto aberto, e nada reserva o lugar dela.
    expect(main.classList.contains('[--kids-barra:0px]')).toBe(true)
  })

  it('página comum fica FORA do regime (a janela rola, como sempre)', () => {
    const main = mainFor('/perfil')
    expect(main.className).toContain('flex-1')
    expect(main.className).not.toContain('overflow-hidden')
    expect(main.className).not.toContain('md:h-dvh')
  })

  it('página comum é em FAIXAS: largura toda e ZERO padding lateral', () => {
    // Quem centraliza e dá a margem (`--fx-margem`) é a `KidsBand` de cada seção: o <main>
    // precisa ser mais largo que o texto para a cor ir até a borda.
    const main = mainFor('/perfil')
    expect(main.className).toContain('w-full')
    expect(main.className).not.toContain('max-w-5xl')
    expect(main.className).not.toContain('mx-auto')
    // Nenhum padding lateral nem de topo: só o `pb-*` que reserva a barra de abas.
    const cls = main.className.split(' ')
    expect(cls.filter((t) => /^(md:)?p[xytlr]?-/.test(t) && !t.includes('pb-'))).toEqual([])
  })

  it('a aula gravada dá mais espaço aos puxadores em telas maiores', () => {
    const main = mainFor('/cursos/meu-curso/aulas/aula-1')
    expect(main.className).toContain('w-full')
    // Fundo LISO (telas-modelo de 11/09/2026): a textura de pontinhos saiu.
    expect(main.className).not.toContain('kids-field')
    // A PELE da aula (fundo azul-claro + cartas brancas) pende inteira deste gancho:
    // a aula é do member-shell e o kids só a veste por CSS a partir daqui.
    expect(main.className).toContain('kids-aula')
    expect(main.className).toContain('px-4')
    expect(main.classList.contains('md:px-(--kids-lesson-gutter)')).toBe(true)
    expect(main.classList.contains('md:[--kids-lesson-gutter:2.5rem]')).toBe(true)
    expect(main.classList.contains('lg:[--kids-lesson-gutter:2.75rem]')).toBe(true)
    expect(main.className).not.toContain('max-w-5xl')
  })

  it('a sala da oficina ao vivo não põe margem dos lados: quem põe é a tela da sala', () => {
    const main = mainFor('/oficinas/aulas/oficina-1')
    expect(main.className).not.toContain('px-')
    expect(main.className).not.toContain('--kids-lesson-gutter')
  })

  it('o PAR main ↔ frames: os dois frames carregam o piso min-h-[34rem] + overflow-hidden', () => {
    // 34rem (frame) + 0 de padding = o md:min-h-[34rem] travado acima.
    for (const frame of [EMBEDDED_APP_FRAME, EMBEDDED_STUDIO_FRAME]) {
      expect(frame).toContain('min-h-[34rem]')
      expect(frame).toContain('flex-1')
      expect(frame).toContain('overflow-hidden')
    }
  })
})
