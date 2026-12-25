import { afterAll, afterEach, describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render, screen } from '@testing-library/react'
import { readStylesheet } from '../../ui/scripts/read-stylesheet.mjs'
import { fingirNavegacao } from './support/rota'

/**
 * O Quarto e o configurador de avatar entraram no modo foco em 19/09/2026: o menu da esquerda
 * nasce recolhido e o shell desenha uma única alça presa à borda. Aqui ficam as duas pontas
 * que os testes de régua (`focus-route`, `focus-mode`, `main-container`) não alcançam: a alça no
 * endereço do Quarto e a mesa de montar deixar o menu à vista.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: espalhar o módulo atual é a receita do
 * `focus-mode.test.tsx`, para nenhum outro arquivo perder export.
 */
const source = (relativePath: string) =>
  relativePath.endsWith('.css')
    ? readStylesheet(resolve(import.meta.dir, '..', relativePath))
    : readFileSync(resolve(import.meta.dir, '..', relativePath), 'utf8')

let pathname = '/quarto'
await fingirNavegacao({ usePathname: () => pathname })

const { FocusModeProvider } = await import('../src/components/kids/focus-mode')
const { FocusModeToggle } = await import('../src/components/kids/focus-mode-toggle')

const matchMediaOriginal = Object.getOwnPropertyDescriptor(window, 'matchMedia')
function setViewportWidth(width: number) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      const min = /\(min-width:\s*(\d+)px\)/.exec(query)
      return {
        matches: min ? width >= Number(min[1]) : false,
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
afterEach(cleanup)

function renderAlca() {
  return render(
    <FocusModeProvider viewerId="perfil-1">
      <FocusModeToggle target="nav" />
    </FocusModeProvider>,
  )
}

describe('o Quarto no shell Kids', () => {
  it('traz uma única alça de mostrar o menu, que nasce recolhido', () => {
    pathname = '/quarto'
    setViewportWidth(1280)
    renderAlca()
    expect(screen.getByRole('button', { name: 'Mostrar menu' })).toBeDefined()
    expect(screen.getAllByRole('button', { name: 'Mostrar menu' })).toHaveLength(1)
  })

  it('no celular o botão some: lá a barra da esquerda nem existe', () => {
    pathname = '/quarto'
    setViewportWidth(390)
    renderAlca()
    expect(screen.queryByRole('button', { name: 'Mostrar menu' })).toBeNull()
  })
})

describe('o configurador de avatar dentro do layout', () => {
  it('no celular a mesa cobre a tela; do tablet em diante ela entra na página, com o menu à vista', () => {
    // ⚠️ O par é load-bearing: em fluxo no celular a cena 3D encolhia a ~66px, e a foto do
    // personagem, que é um recorte da cena, saía borrada. Fixa também no computador, a mesa
    // tamparia o menu.
    const pecas = readFileSync(resolve(import.meta.dir, '../../ui/src/kids/pecas.css'), 'utf8')
    const mesa = pecas.slice(pecas.indexOf('  .kz-montar {'))
    expect(mesa).toMatch(/^ {2}\.kz-montar \{[^}]*position: fixed;[^}]*inset: 0;/)
    expect(mesa).toMatch(/@media \(width >= 48rem\) \{\s*\.kz-montar \{\s*position: relative;/)
    expect(source('src/app/(app)/layout.tsx')).toContain('<FocusModeToggle target="nav" />')
  })

  it('a página mora no grupo `(app)`: é o que faz existir um menu para mostrar', () => {
    expect(() => source('src/app/(app)/meu-avatar/page.tsx')).not.toThrow()
    expect(() => source('src/app/meu-avatar/page.tsx')).toThrow()
  })
})
