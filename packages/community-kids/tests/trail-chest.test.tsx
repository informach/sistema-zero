import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { ModuleChestView } from '@sistemazero/member-shell/lib/types'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { readStylesheet } from '../../ui/scripts/read-stylesheet.mjs'

/**
 * O baú da trilha, agora CLICÁVEL.
 *
 * Até 09/2026 o XP de fim de unidade caía sozinho na conta e o baú era um desenho.
 * Agora a criança clica, ele abre e AÍ ela ganha — e quem revalida é o servidor.
 */
// ⚠️ Espalhe o módulo inteiro e NÃO restaure no fim: bun:test não isola module
// mocks por arquivo, e devolver o real no `afterAll` derruba quem roda depois.
const nav = await import('next/navigation')
let refreshes = 0
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    refresh: () => {
      refreshes += 1
    },
    push: () => {},
  }),
}))

const { TrailChest } = await import('../src/components/kids/trail-chest')

const bau = (over: Partial<ModuleChestView> = {}): ModuleChestView => ({
  unlocked: true,
  claimed: false,
  xp: 25,
  coins: 15,
  ...over,
})

const originalFetch = globalThis.fetch
let pedidos: string[] = []

beforeEach(() => {
  pedidos = []
  refreshes = 0
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    pedidos.push(String(input))
    return Response.json({ xpAwarded: 25, coinsAwarded: 15 })
  }) as unknown as typeof fetch
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function montar(chest: ModuleChestView | null) {
  return render(
    <TrailChest courseSlug="meu-curso" moduleId="m1" unitNumber={2} chest={chest} offset={0} />,
  )
}

function movimentoReduzido(ligado: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: ligado && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

describe('baú da trilha', () => {
  test('fechado, liberado e aberto compartilham uma base 3D visível', () => {
    const css = readStylesheet(new URL('../src/app/globals.css', import.meta.url))
    const rule = (selector: string) =>
      css.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`, 's'))?.[1] ?? ''
    const base = rule('\\.kids-node--chest')
    const closed = rule('\\.kids-node--chest-closed')
    const open = rule('\\.kids-node--chest-open')
    const ready = rule('\\.kids-node-link \\.kids-node\\.kids-node--chest-ready')
    const hover = rule('\\.kids-node-link:hover \\.kids-node\\.kids-node--chest-ready')
    const active = rule('\\.kids-node-link:active \\.kids-node\\.kids-node--chest-ready')
    const label = rule('\\.kids-chest-label')
    const artwork = rule('\\.kids-chest-artwork')

    expect(base).toContain('box-shadow:')
    expect(base).toContain('inset 0 3px 0')
    expect(base).toContain('0 var(--k3d-altura) 0 var(--k3d-degrau)')
    expect(css).toContain(
      '.kids-node-link .kids-node:where(:not(.kids-node--locked):not(.kids-node--chest))',
    )
    // Fechado e aberto não fazem nada ao toque: o mesmo volume baixo e cinza da aula
    // travada. O degrau alto e dourado é só do baú que dá para abrir.
    const locked = rule('\\.kids-node--locked')
    expect(locked).toContain('box-shadow: 0 3px 0 var(--pen-degrau-cartao)')
    for (const parado of [closed, open]) {
      expect(parado).toContain('--k3d-altura: 3px')
      expect(parado).toContain('--k3d-degrau: var(--pen-degrau-cartao)')
    }
    expect(open).toContain('background-color: var(--card)')
    expect(ready).toContain('--k3d-altura: 8px')
    expect(ready).toContain('var(--kids-ouro) 58%')
    expect(hover).toContain('--k3d-altura: 9px')
    expect(active).toContain('--k3d-altura: 2px')
    expect(active).toContain('translate: 0 6px')
    expect(label).toContain('margin-top: 2px')
    // A arte do ediSVG não pode preencher o disco inteiro: ela é maior que o SVG
    // de fallback e pisaria visualmente na borda/na sombra 3D do botão.
    expect(artwork).toContain('width: 72%')
    expect(artwork).toContain('height: 72%')
  })

  test('todos os estados renderizam o mesmo molde de baú 3D', () => {
    const { container, rerender } = montar(bau({ unlocked: false }))
    expect(
      container.querySelector('.kids-node--chest-closed')?.classList.contains('kids-node--chest'),
    ).toBe(true)

    rerender(
      <TrailChest courseSlug="meu-curso" moduleId="m1" unitNumber={2} chest={bau()} offset={0} />,
    )
    expect(
      container.querySelector('.kids-node--chest-ready')?.classList.contains('kids-node--chest'),
    ).toBe(true)

    rerender(
      <TrailChest
        courseSlug="meu-curso"
        moduleId="m1"
        unitNumber={2}
        chest={bau({ claimed: true })}
        offset={0}
      />,
    )
    expect(
      container.querySelector('.kids-node--chest-open')?.classList.contains('kids-node--chest'),
    ).toBe(true)
  })

  test('só o baú que dá para abrir tem cursor de clique', () => {
    const raizDo = (container: HTMLElement) =>
      container.querySelector('[data-trail-obstacle]') as HTMLElement
    const { container, rerender } = montar(bau({ unlocked: false }))
    expect(raizDo(container).className).toContain('cursor-not-allowed')

    rerender(
      <TrailChest courseSlug="meu-curso" moduleId="m1" unitNumber={2} chest={bau()} offset={0} />,
    )
    expect(raizDo(container).className).not.toContain('cursor-not-allowed')
    expect(screen.getByRole('button').className).toContain('cursor-pointer')

    rerender(
      <TrailChest
        courseSlug="meu-curso"
        moduleId="m1"
        unitNumber={2}
        chest={bau({ claimed: true })}
        offset={0}
      />,
    )
    expect(raizDo(container).className).toContain('cursor-not-allowed')
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('fechado não é botão (seria uma parada de foco que não faz nada)', () => {
    montar(bau({ unlocked: false }))
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('fechado')
  })

  test('liberado é botão e diz o XP antes de abrir, sem prometer moeda', () => {
    // O XP é fixo; a MOEDA passa pelo teto diário e pode sair zero. Anunciar "15
    // moedas" num dia em que a criança já bateu o teto seria promessa falsa.
    montar(bau())
    const botao = screen.getByRole('button')
    expect(botao.closest('.kids-node-link')).toBeTruthy()
    expect(botao.getAttribute('aria-label')).toContain('25 XP')
    expect(botao.getAttribute('aria-label')).not.toContain('moedas')
  })

  test('sem estado do servidor o baú é decorativo, não promete zero', () => {
    montar(null)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('fechado')
  })

  test('abrir chama o servidor, mostra a festa e re-sincroniza o topo', async () => {
    montar(bau())
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(document.querySelector('.kids-chest-opening')).toBeTruthy())
    fireEvent.animationEnd(document.querySelector('.kids-chest-opening') as Element)
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(pedidos).toEqual(['/api/members/courses/meu-curso/units/m1/chest/claim'])
    expect(screen.getByText(/\+25 XP/)).toBeTruthy()
    // O XP muda foguinho, nível e ranking no cabeçalho: sem isto só um F5 mostraria.
    expect(refreshes).toBe(1)
  })

  test('clique duplo dispara UM pedido só', async () => {
    montar(bau())
    const botao = screen.getByRole('button')
    fireEvent.click(botao)
    fireEvent.click(botao)
    await waitFor(() => expect(pedidos.length).toBeGreaterThan(0))
    expect(pedidos).toHaveLength(1)
    fireEvent.animationEnd(document.querySelector('.kids-chest-opening') as Element)
  })

  test('outra aba já abriu: fica aberto, sem festa (nada foi ganho AGORA)', async () => {
    globalThis.fetch = (async () =>
      Response.json({ xpAwarded: 0, coinsAwarded: 0 })) as unknown as typeof fetch
    montar(bau())
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(document.querySelector('.kids-chest-opening')).toBeTruthy())
    fireEvent.animationEnd(document.querySelector('.kids-chest-opening') as Element)
    await waitFor(() => expect(screen.getByRole('img')).toBeTruthy())
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('aberto')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  test('falha de rede diz que o prêmio continua lá, e "Tentar de novo" abre', async () => {
    // Com menos movimento o prêmio aparece sem esperar o baú abrir.
    movimentoReduzido(true)
    const comRede = globalThis.fetch
    globalThis.fetch = (async () => {
      throw new TypeError('sem rede')
    }) as unknown as typeof fetch
    montar(bau())
    await act(async () => {
      fireEvent.click(screen.getByRole('button'))
    })
    const janela = await screen.findByRole('dialog', { name: 'O baú não abriu agora' })
    expect(janela.textContent).toContain('O prêmio continua lá dentro.')
    globalThis.fetch = comRede
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('dialog', { name: 'Baú aberto!' })).toBeTruthy()
  })

  test('já resgatado nasce aberto e sem botão', () => {
    montar(bau({ claimed: true }))
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('aberto')
    expect(document.querySelector('img')?.getAttribute('src')).toContain('/edisvg/chestOpen.')
  })

  test('movimento reduzido conclui no SVG aberto, sem esperar animationend', async () => {
    movimentoReduzido(true)
    montar(bau())
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(document.querySelector('.kids-chest-opening')).toBeNull()
    expect(refreshes).toBe(1)
  })
})
