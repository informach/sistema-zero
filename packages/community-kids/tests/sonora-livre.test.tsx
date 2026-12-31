import { afterAll, afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { novoArranjo, SONORA } from '@sistemazero/core/activity-games/sonora'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const reais = { navigation: { ...(await import('next/navigation')) }, fetch: globalThis.fetch }
mock.module('next/navigation', () => ({
  ...reais.navigation,
  usePathname: () => '/sonora',
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
  useSearchParams: () => new URLSearchParams(),
}))
const { SonoraLivre } = await import('@sistemazero/member-shell/components/sonora/livre')
const { default: SonoraNaAtividade } = await import('@sistemazero/member-shell/components/sonora')

const VIEWER = '11111111-1111-4111-8111-111111111111'
const chave = (faixa: AgeBand) => `sz-sonora-v1:${VIEWER}:${faixa}`
const guardadas = (faixa: AgeBand) =>
  (
    JSON.parse(localStorage.getItem(chave(faixa)) ?? '{"lista":[]}').lista as { nome: string }[]
  ).map(({ nome }) => nome)
const botao = (name: string | RegExp) => screen.getByRole('button', { name })
const existe = (name: string | RegExp) => screen.queryAllByRole('button', { name }).length > 0

beforeEach(() => {
  localStorage.clear()
  globalThis.fetch = (async (entrada: RequestInfo | URL) =>
    String(entrada).includes('musicas-do-sonora')
      ? Response.json({ checkedAt: new Date().toISOString(), removed: [], renames: [] })
      : String(entrada).includes('/livres/sonora')
        ? Response.json({ items: [], nextCursor: null })
        : Response.json({ tutorials: [] })) as unknown as typeof fetch
})
afterEach(cleanup)
afterAll(() => {
  globalThis.fetch = reais.fetch
  mock.module('next/navigation', () => reais.navigation)
})

function abrir(faixa: AgeBand, musica?: string) {
  return render(
    <SonoraLivre
      faixa={faixa}
      conta={{ viewerId: VIEWER, audience: 'kids', source: 'canonical_subject' as never }}
      musica={musica}
    />,
  )
}
function guardar(faixa: AgeBand, nome = 'Festa na lua') {
  const arranjo = novoArranjo(faixa)
  const comSom = SONORA[faixa].sequencia
    ? { seq: [[0, 1]] }
    : { partes: [{ ...arranjo.partes[0], mel: [0, 9] }] }
  const musica = { ...arranjo, ...comSom, id: 'm1', band: faixa, nome }
  localStorage.setItem(chave(faixa), JSON.stringify({ lista: [musica], versoes: {} }))
}

for (const faixa of AGE_BANDS)
  test(`${faixa}: sem músicas, a galeria convida; com uma, ela abre pelo endereço`, async () => {
    abrir(faixa)
    await waitFor(() => expect(existe(/Fazer|Começar|Nov[ao]/)).toBe(true))
    expect(guardadas(faixa)).toEqual([])
    cleanup()
    guardar(faixa)
    abrir(faixa, 'm1')
    await waitFor(() => expect(existe('Tocar')).toBe(true))
    expect(existe('Voltar para Minhas músicas')).toBe(true)
    fireEvent.click(botao('Voltar para Minhas músicas'))
    await waitFor(() => expect(screen.queryAllByText('Festa na lua').length > 0).toBe(true))
    expect(guardadas(faixa)).toEqual(['Festa na lua'])
  })

function receberNaFaisca() {
  guardar('faisca', 'Chuva de verão')
  const banco = JSON.parse(localStorage.getItem(chave('faisca')) ?? '{}')
  // A mais recente não é a pedida pelo link.
  banco.lista.unshift({ ...banco.lista[0], id: 'm2', nome: 'Outro som' })
  banco.nuvem = {
    m1: { em: 100, revisao: 1, pendente: false },
    m2: { em: 200, revisao: 1, pendente: false },
  }
  localStorage.setItem(chave('faisca'), JSON.stringify(banco))
  fireEvent(window, new Event('focus'))
}

test('Faísca: o link antecipado oferece Continuar na música certa assim que ela chega', async () => {
  abrir('faisca', 'm1')
  await waitFor(() => expect(existe('Ver minhas músicas')).toBe(true))
  expect(screen.queryAllByText('Esta música não está mais aqui')).toHaveLength(0)
  expect(screen.getByText('Ainda não encontrei esta música')).toBeTruthy()
  receberNaFaisca()
  await waitFor(() => expect(existe('Continuar')).toBe(true))
  expect(existe('Ver minhas músicas')).toBe(false)
  expect(existe('Tocar')).toBe(false)
  fireEvent.click(botao('Continuar'))
  await waitFor(() => expect(existe('Tocar')).toBe(true))
  expect(screen.getByText('Chuva de verão')).toBeTruthy()
  fireEvent.click(botao('Voltar para Minhas músicas'))
  await waitFor(() => expect(existe('Continuar')).toBe(true))
  expect(existe('Ver minhas músicas')).toBe(false)
})

test('Faísca: sair do aviso descarta o pedido, mesmo se a música chegar depois', async () => {
  abrir('faisca', 'm1')
  await waitFor(() => expect(existe('Ver minhas músicas')).toBe(true))
  fireEvent.click(botao('Ver minhas músicas'))
  receberNaFaisca()
  await waitFor(() => expect(existe('Continuar')).toBe(true))
  fireEvent.click(botao('Continuar'))
  await waitFor(() => expect(existe('Tocar')).toBe(true))
  expect(screen.getByText('Outro som')).toBeTruthy()
})

test('Faísca: quem entra e sai sem nenhum som não deixa uma música vazia', async () => {
  abrir('faisca')
  await waitFor(() => expect(existe(/Fazer música/)).toBe(true))
  fireEvent.click(screen.getAllByRole('button', { name: /Fazer música/ })[0] as HTMLElement)
  await waitFor(() => expect(existe('Tocar')).toBe(true))
  fireEvent.click(botao('Voltar para Minhas músicas'))
  await waitFor(() => expect(existe('Tocar')).toBe(false))
  expect(guardadas('faisca')).toEqual([])
})

test('o que não dá para ler continua guardado, e a tela diz isso', () => {
  localStorage.setItem(chave('inventor'), 'não é uma lista')
  abrir('inventor')
  expect(screen.getByRole('alert').textContent).toContain('Suas músicas não abriram agora')
  expect(localStorage.getItem(chave('inventor'))).toBe('não é uma lista')
})

test('dentro da aula não há galeria nem barra: só Desfazer, Refazer, Baixar e Ajuda', () => {
  for (const faixa of ['faisca', 'realizador'] as const) {
    const props = {
      config: { mechanic: 'sonora', id: 'a', band: faixa, objetivo: '', minimo: 1 },
      play: { mechanic: 'sonora', id: 'a', arranjo: novoArranjo(faixa) },
      onPlay() {},
      disabled: false,
      mode: 'play',
    } as unknown as Parameters<typeof SonoraNaAtividade>[0]
    render(<SonoraNaAtividade {...props} />)
    for (const nome of ['Desfazer', 'Refazer', 'Baixar', 'Ajuda', 'Tocar'])
      expect([faixa, nome, existe(nome)]).toEqual([faixa, nome, true])
    expect(existe('Voltar para Minhas músicas')).toBe(false)
    expect(existe('Pronto!')).toBe(false)
    cleanup()
  }
})

test('o primeiro HTML do Sonora oferece a galeria sem publicar dados locais nem antecipar uma música pedida', async () => {
  const { renderToString } = await import('react-dom/server')
  for (const faixa of AGE_BANDS) {
    guardar(faixa, 'Teste local não serializar')
    const conta = {
      viewerId: VIEWER,
      audience: 'kids' as const,
      source: 'canonical_subject' as never,
    }
    const html = renderToString(<SonoraLivre faixa={faixa} conta={conta} />)
    expect(html).toContain('Buscando suas músicas')
    expect(html).not.toContain('Teste local não serializar')
    expect(html).toContain('data-sonora-pronto="false"')
    expect(renderToString(<SonoraLivre faixa={faixa} conta={conta} musica="m1" />)).not.toContain(
      'Buscando suas músicas',
    )
  }
})
