import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'

// O "Tentar de novo" relê a página pelo roteador: o registro de módulos do Bun é um só, então
// este arquivo também troca o `next/navigation`.
let refreshes = 0
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh: () => {
      refreshes += 1
    },
  }),
}))
const { VisaoGeralFamilia } = await import('../src/components/familia/minha-familia/visao-geral')
const { LUA_GUARDADA, SOFIA, THEO, visaoDeExemplo } = await import(
  './fixtures/minha-familia-exemplo'
)

// A visão geral de Minha família (Mesa da família, lote 3, prancha Familia): o que vem lido do
// servidor aparece como está; a falha de leitura diz "Não deu para ler", nunca zero.

const originalFetch = globalThis.fetch
let pedidos: { url: string; method: string; body: unknown }[] = []
let arquipelagoVe = true
function install() {
  pedidos = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      pedidos.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (url === '/api/familia/arquipelago/limite' && method === 'PUT')
        return Response.json({ limiteDiarioMinutos: 65 })
      if (url === '/api/familia/arquipelago/limite')
        return Response.json({ limiteDiarioMinutos: 60, algumaCriancaVe: arquipelagoVe })
      if (url.startsWith('/api/familia/exclusoes')) return Response.json({ removals: [] })
      return Response.json({}, { status: 503 })
    },
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  refreshes = 0
  arquipelagoVe = true
})

describe('a visão geral com decisões', () => {
  test('título, Precisa de você, etiquetas, ladrilhos e a linha da vaga com o preço real', async () => {
    install()
    render(<VisaoGeralFamilia visao={visaoDeExemplo('decisoes')} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(
      'Theo, Sofia e os adultos da casa',
    )
    const precisa = screen.getByRole('region', { name: 'Precisa de você' })
    expect(precisa.textContent).toContain('ainda não tem aparelho autorizado')
    expect(precisa.textContent).toContain('Publicação de criações')
    const theo = screen.getByRole('article', { name: 'Theo' })
    expect(
      within(theo).getByRole('link', { name: 'Ver recados de Theo' }).getAttribute('href'),
    ).toBe(`/recados?de=${THEO}`)
    const etiquetas = within(theo).getByRole('list', { name: 'Como está' })
    expect(etiquetas.textContent).toContain('Sem aparelho autorizado')
    expect(etiquetas.textContent).toContain('Limite de 1 h 30 por dia')
    expect(etiquetas.textContent).toContain('Pedido no Mural')
    expect(
      within(theo).getByRole('link', { name: 'Autorizar outro aparelho' }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${THEO}?aba=limites#tempo-e-aparelhos`)
    const sofia = screen.getByRole('article', { name: 'Sofia' })
    expect(within(sofia).getByRole('link', { name: /Permissões/ }).textContent).toContain(
      '1 autorização para rever',
    )
    expect(within(sofia).getByRole('link', { name: 'Sofia' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${SOFIA}`,
    )
    expect(
      screen.getByText(
        'Seu plano tem 2 perfis. Você usa 2. Uma criança a mais custa R$ 49,90 por mês ou R$ 539 por 12 meses.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver como adicionar' }).getAttribute('href')).toBe(
      '/minha-familia/criancas/nova',
    )
    // O tempo livre do Arquipélago só aparece quando o jogo diz que alguma criança o vê.
    expect(
      await screen.findByRole('heading', { name: 'Arquipélago: tempo livre por dia' }),
    ).toBeTruthy()
  })

  test('os adultos da casa, Fazer junto e as exclusões sem nenhuma marcada', async () => {
    install()
    render(<VisaoGeralFamilia visao={visaoDeExemplo('decisoes')} />)
    const adultos = screen.getByRole('region', { name: 'Adultos da casa' })
    expect(within(adultos).getByText('Mariana · você')).toBeTruthy()
    expect(within(adultos).getByText('Principal')).toBeTruthy()
    expect(
      within(adultos).getByRole('link', { name: 'Mudar o que pode fazer' }).getAttribute('href'),
    ).toBe('/minha-familia/responsaveis')
    expect(within(adultos).queryByRole('link', { name: 'Convidar outro adulto' })).toBeNull()
    const junto = screen.getByRole('region', { name: 'Fazer junto' })
    expect(
      within(junto)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/minha-familia/fazer-junto',
      '/minha-familia/fazer-junto#oficinas',
      '/minha-familia/fazer-junto#duplas',
      '/minha-familia/fazer-junto#sugestoes',
    ])
    expect(screen.queryByText(/Exclusões marcadas: nenhuma/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Recados das crianças' }).getAttribute('href')).toBe(
      '/recados',
    )
  })

  test('mais e menos tempo livre gravam na hora pela rota de sempre', async () => {
    install()
    render(<VisaoGeralFamilia visao={visaoDeExemplo('em-dia')} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Mais 5 minutos' }))
    await waitFor(() => expect(screen.queryByText(/^Salvo: .+ por dia\.$/) !== null).toBe(true))
    expect(pedidos.find((item) => item.method === 'PUT')?.body).toEqual({
      limiteDiarioMinutos: 65,
    })
  })
})

test('em dia: a linha verde no lugar de Precisa de você', () => {
  install()
  render(<VisaoGeralFamilia visao={visaoDeExemplo('em-dia')} />)
  expect(screen.getByText('Nenhuma decisão esperando por você.')).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Precisa de você' }) === null).toBe(true)
  expect(
    within(screen.getByRole('article', { name: 'Sofia' }))
      .getByRole('link', { name: /Permissões/ })
      .textContent?.includes('Tempo, aparelhos e autorizações'),
  ).toBe(true)
})

test('a leitura que falhou diz que não deu para ler e oferece tentar de novo', () => {
  install()
  render(<VisaoGeralFamilia visao={visaoDeExemplo('falha')} />)
  expect(screen.getByText('Não deu para ler as decisões agora.')).toBeTruthy()
  expect(screen.getByText('Não deu para ler a semana agora.')).toBeTruthy()
  expect(screen.getByText('Não deu para ler os adultos agora.')).toBeTruthy()
  expect(screen.getByText('Não deu para ler a vaga do seu plano agora.')).toBeTruthy()
  // Sem as decisões, Autorizações não diz "Tudo em dia".
  expect(screen.queryByText('Tudo em dia') === null).toBe(true)
  const theo = screen.getByRole('article', { name: 'Theo' })
  expect(within(theo).queryByRole('list', { name: 'Como está' }) === null).toBe(true)
  const botoes = screen.getAllByRole('button', { name: 'Tentar de novo' })
  // As decisões, a semana do Theo (desde o lote 7, a falha da parte também oferece tentar de
  // novo), os adultos e a vaga.
  expect(botoes.length).toBe(4)
  fireEvent.click(botoes[0] as HTMLElement)
  expect(refreshes).toBe(1)
})

test('quem acompanha pela guarda nova: sem vaga paga, sem Arquipélago e só as abas permitidas', () => {
  install()
  arquipelagoVe = true
  render(<VisaoGeralFamilia visao={visaoDeExemplo('guarda')} />)
  const lua = screen.getByRole('article', { name: 'Lua' })
  expect(within(lua).queryByRole('link', { name: /Ver recados/ })).toBeNull()
  expect(within(lua).getByRole('link', { name: 'Lua' }).getAttribute('href')).toBe(
    `/minha-familia/crianca/${LUA_GUARDADA.profileId}`,
  )
  const abas = within(lua)
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'))
    .filter((href) => href?.includes('?aba='))
  expect(abas.some((href) => /aba=(limites|autorizacoes)/.test(href ?? ''))).toBe(false)
  expect(screen.queryByText(/Seu plano tem|Você usa|Nenhum perfil liberado/) === null).toBe(true)
  expect(screen.queryByRole('link', { name: 'Conferir vagas no cadastro' })).toBeNull()
  expect(screen.getByText(/a convite de outro adulto/)).toBeTruthy()
  expect(pedidos.some((item) => item.url.includes('arquipelago'))).toBe(false)
})

test('sem criança: o convite para adicionar, sem os blocos da casa', () => {
  install()
  render(
    <VisaoGeralFamilia visao={{ ...visaoDeExemplo('uma-crianca'), criancas: [], adultos: null }} />,
  )
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Minha família')
  expect(screen.getByText(/Como você acompanha a criança/)).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Adultos da casa' }) === null).toBe(true)
  expect(screen.getAllByRole('link', { name: /Adicionar uma criança/ }).length).toBe(1)
})

test('convite só com gestão do perfil e lugar para outro adulto', () => {
  install()
  const visao = visaoDeExemplo('uma-crianca')
  const criancas = visao.criancas.map((c) => ({ ...c, formato: 'guarda' as const }))
  const { rerender } = render(<VisaoGeralFamilia visao={{ ...visao, criancas }} />)
  expect(screen.getByRole('link', { name: 'Convidar outro adulto' }).getAttribute('href')).toBe(
    '/minha-familia/responsaveis#convidar',
  )
  rerender(
    <VisaoGeralFamilia visao={{ ...visao, criancas, adultos: visaoDeExemplo('em-dia').adultos }} />,
  )
  expect(screen.queryByRole('link', { name: 'Convidar outro adulto' })).toBeNull()
  expect(screen.getByText(/Os dois estão ocupados/)).toBeTruthy()
})

test('com mais de uma origem de vagas, o cadastro confere a disponibilidade sem cobrar por uma criança extra', () => {
  install()
  render(
    <VisaoGeralFamilia visao={{ ...visaoDeExemplo('primeira'), vaga: { kind: 'cadastro' } }} />,
  )
  expect(
    screen.getByRole('link', { name: 'Conferir vagas no cadastro' }).getAttribute('href'),
  ).toBe('/minha-familia/criancas/nova')
  expect(screen.queryByText(/R\$/)).toBeNull()
  expect(screen.queryByRole('link', { name: 'Adicionar uma criança' })).toBeNull()
})
