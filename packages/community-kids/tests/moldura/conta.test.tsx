import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MenuDaConta } from '@/components/kids/moldura/menu-da-conta'
import { CRIANCA, contaDe, Moldura, rotaDoContexto } from './apoio'

const fetchDeAntes = globalThis.fetch
let pedidos: string[] = []
let devolveRota = () => {}
beforeAll(async () => {
  devolveRota = await rotaDoContexto()
})
beforeEach(() => {
  pedidos = []
  // A saída nunca dá certo aqui: o caminho feliz navega para fora da página.
  globalThis.fetch = (async (alvo: RequestInfo | URL) => {
    pedidos.push(String(alvo))
    return new Response('{}', { status: 503 })
  }) as unknown as typeof fetch
})
afterAll(() => {
  globalThis.fetch = fetchDeAntes
  devolveRota()
})
afterEach(cleanup)

function abrir(faixa: AgeBand | null, mais: Parameters<typeof contaDe>[1] = {}) {
  const view = render(
    <Moldura>
      {/* O menu cria um contexto de empilhamento, como o do lado e o do alto. */}
      <div style={{ transform: 'translateZ(0)' }}>
        <MenuDaConta no="menu" {...contaDe(faixa, mais)} />
      </div>
    </Moldura>,
  )
  fireEvent.click(screen.getByRole('button', { name: /^Menu da conta/ }))
  return view
}
const tocar = (nome: string | RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole('button', { name: nome }))
  })
const titulo = () => document.querySelector('dialog h2, dialog h1')?.textContent

describe('a conta', () => {
  test('abre no <body>, fora do empilhamento do menu', () => {
    const { container } = abrir('construtor')
    const menu = document.querySelector('dialog')
    expect(menu?.parentElement === document.body).toBe(true)
    expect(container.contains(menu)).toBe(false)
  })

  test('mostra a faixa da criança; sem a faixa, nada inventado', () => {
    abrir('explorador', { faixaNome: 'Explorador' })
    expect(document.querySelector('dialog')?.textContent).toContain('Explorador')
    cleanup()
    abrir(null, { gamification: null })
    for (const nome of ['Faísca', 'Explorador', 'Posto'])
      expect(document.body.textContent?.includes(nome)).toBe(false)
  })

  test('na Faísca são três escolhas, e o que é do adulto fica atrás de "Só para adultos"', async () => {
    abrir('faisca')
    expect(screen.getAllByRole('link').map((no) => no.textContent)).toEqual([
      'Meu espaço',
      'Trocar de criança',
    ])
    expect(screen.queryAllByText('Esquecer este aparelho').length).toBe(0)
    await tocar('Só para adultos')
    expect(titulo()).toBe('Só para adultos')
    expect(screen.queryAllByText('Esquecer este aparelho').length).toBe(1)
  })

  test('a área da família abre em outra aba, sem encerrar a sessão da criança', () => {
    abrir('visionario')
    const link = screen.getByRole('link', { name: /Área da família/ })
    expect(link.getAttribute('href')).toBe('https://familia.example/minha-familia')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    fireEvent.click(link)
    expect(pedidos.filter((url) => url.includes('/leave')).length).toBe(0)
  })

  test('na sessão da conta aparece o adulto, sem faixa nem XP', () => {
    abrir(null, {
      user: { ...CRIANCA, role: 'staff', activeProfile: undefined, kids: undefined },
      faixaNome: null,
    })
    expect(document.querySelector('dialog')?.textContent?.includes('XP')).toBe(false)
  })
})

describe('sair', () => {
  test('até o Construtor pergunta antes; do Inventor em diante, sai no primeiro toque', async () => {
    for (const faixa of AGE_BANDS) {
      abrir(faixa)
      await tocar('Sair')
      const pergunta = ['faisca', 'explorador', 'construtor'].includes(faixa)
      expect([faixa, titulo()]).toEqual([
        faixa,
        pergunta ? 'Quer sair agora?' : 'Não deu para sair agora',
      ])
      cleanup()
    }
  })

  test('"Continuar aqui" fica, sem pedir nada ao servidor', async () => {
    abrir('explorador')
    await tocar('Sair')
    const antes = pedidos.length
    await tocar('Continuar aqui')
    expect(document.querySelector('dialog') === null).toBe(true)
    expect(pedidos.length).toBe(antes)
  })

  test('sem conexão a janela explica e "Tentar de novo" repete o MESMO pedido', async () => {
    abrir('arquiteto')
    await tocar('Esquecer este aparelho')
    expect(titulo()).toBe('Esquecer este aparelho?')
    await tocar('Esquecer este aparelho')
    expect(titulo()).toBe('Não deu para sair agora')
    const primeiro = pedidos.at(-1)
    const quantos = pedidos.length
    await tocar('Tentar de novo')
    expect(pedidos.length).toBeGreaterThan(quantos)
    expect(pedidos.at(-1)).toBe(primeiro as string)
  })

  test('o suporte encerra a própria sessão e não mexe no aparelho da família', async () => {
    abrir('construtor', { user: { ...CRIANCA, act: { sub: 'suporte' } as never } })
    expect(screen.queryAllByText('Esquecer este aparelho').length).toBe(0)
    expect(screen.queryAllByRole('link', { name: /Área da família/ }).length).toBe(0)
    await tocar('Sair')
    expect(titulo()).toBe('Encerrar sessão de suporte?')
    await tocar('Encerrar suporte')
    expect(pedidos.some((url) => url.includes('/api/auth/logout'))).toBe(true)
    expect(pedidos.some((url) => url.includes('/leave'))).toBe(false)
  })
})
