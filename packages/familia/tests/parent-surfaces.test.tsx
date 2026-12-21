import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'
import { FALHOU, lido } from '../src/lib/home-data'
import { paginaDoTheo } from './fixtures/crianca-pagina'

// O "Tentar de novo" relê a página pelo roteador: o registro de módulos do Bun é um só, então
// este arquivo também troca o `next/navigation`.
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
  }),
}))
const { CriancaPaginaView } = await import('../src/components/familia/crianca/crianca-pagina')
const { ResumoPorEmail } = await import('../src/components/familia/crianca/semana')

/**
 * A semana de uma criança e o resumo da semana por e-mail (vieram do `parent-surfaces.test.tsx`
 * do Kids; desde a Mesa da família, lote 3, a Semana chega lida do servidor).
 */
const originalFetch = globalThis.fetch
const originalUrl = window.location.href
// O cartão do jogo monta o endereço a partir da página: o happy-dom começa sem uma.
function setBrowserUrl(url: string) {
  const happy = (window as unknown as { happyDOM?: { setURL?: (url: string) => void } }).happyDOM
  if (typeof happy?.setURL !== 'function') throw new Error('Janela do navegador de teste ausente.')
  happy.setURL(url)
}
function installFetch(handler: (path: string, method: string, init?: RequestInit) => Response) {
  const calls: Array<{ path: string; method: string; body?: unknown }> = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      calls.push({ path, method, body: init?.body })
      return handler(path, method, init)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  setBrowserUrl(originalUrl)
})

describe('a semana de uma criança', () => {
  test('o jogo publicado toca no Kids e tem o cartão para imprimir', () => {
    setBrowserUrl('https://familia.test/minha-familia/crianca/theo')
    installFetch(() => Response.json({}))
    render(
      <KidsOriginProvider origin="https://kids.test">
        <CriancaPaginaView pagina={paginaDoTheo()} />
      </KidsOriginProvider>,
    )
    const jogos = screen
      .getByRole('heading', { name: 'Jogos publicados nesta semana' })
      .closest('section') as HTMLElement
    expect(
      within(jogos)
        .getByRole('link', { name: /^Jogar Esconde-esconde/ })
        .getAttribute('href'),
    ).toBe('https://kids.test/jogar/esconde-esconde')
    fireEvent.click(within(jogos).getByRole('button', { name: /cartão do jogo/i }))
    expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0)
  })

  test('jogos que não deu para ler não viram zero; sem jogo na semana, o bloco some', () => {
    installFetch(() => Response.json({}))
    const pagina = paginaDoTheo()
    const semana = pagina.semana
    if (!semana) throw new Error('semana ausente')
    const falhou = render(
      <CriancaPaginaView pagina={{ ...pagina, semana: { ...semana, jogos: FALHOU } }} />,
    )
    const jogos = screen
      .getByRole('heading', { name: 'Jogos publicados nesta semana' })
      .closest('section') as HTMLElement
    expect(within(jogos).getByText('Não deu para ler agora')).toBeTruthy()
    // Sem a leitura dos jogos, "Para conversar" não pergunta sobre jogo nenhum.
    expect(screen.queryByText('Que ideia você quis colocar neste jogo?') === null).toBe(true)
    falhou.unmount()
    render(
      <CriancaPaginaView
        pagina={{
          ...pagina,
          semana: {
            ...semana,
            jogos: lido({
              profileId: pagina.crianca.id,
              state: 'available',
              games: [],
              nextCursor: null,
            }),
          },
        }}
      />,
    )
    expect(screen.queryByRole('heading', { name: 'Jogos publicados nesta semana' }) === null).toBe(
      true,
    )
  })

  test('a trilha da faixa, o tempo dos 7 dias e o total', () => {
    installFetch(() => Response.json({}))
    render(<CriancaPaginaView pagina={paginaDoTheo()} />)
    const trilha = screen.getByRole('heading', { name: 'Trilha de Theo' }).closest('section')
    expect(trilha?.textContent).toContain('Faixa Explorador')
    expect(
      screen.getByRole('progressbar', { name: 'Criação de Jogos · Explorador: 3 de 10' }),
    ).toBeTruthy()
    expect(trilha?.textContent).toContain('3 de 10 · agora: Cadê Todo Mundo?')
    const tempo = screen.getByRole('heading', { name: 'Tempo nesta semana' }).closest('section')
    expect(tempo?.textContent).toContain('4 de 7 dias')
    expect(within(tempo as HTMLElement).getByRole('link', { name: 'Mudar o limite' })).toBeTruthy()
    const total = screen.getByRole('heading', { name: 'No total' }).closest('section')
    expect(total?.textContent).toContain('Cursos concluídos2')
    expect(total?.textContent).toContain('Medalhas4')
  })

  test('o tempo que não deu para ler diz que o limite continua valendo', () => {
    installFetch(() => Response.json({}))
    const pagina = paginaDoTheo()
    const semana = pagina.semana
    if (!semana) throw new Error('semana ausente')
    render(<CriancaPaginaView pagina={{ ...pagina, semana: { ...semana, uso: FALHOU } }} />)
    const tempo = screen.getByRole('heading', { name: 'Tempo nesta semana' }).closest('section')
    expect(tempo?.textContent).toContain('Não deu para ler agora')
    expect(tempo?.textContent).toContain('O limite continua valendo.')
    expect(tempo?.textContent?.includes('0 de 7 dias')).toBe(false)
  })
})

describe('o resumo da semana por e-mail', () => {
  test('é um interruptor que grava a escolha', async () => {
    const calls = installFetch((path, method) => {
      if (path === '/api/familia/report-prefs' && method === 'PUT')
        return Response.json({ disabled: true })
      throw new Error(`fetch de teste não previsto: ${method} ${path}`)
    })
    render(<ResumoPorEmail inicial={lido({ disabled: false })} />)
    const toggle = screen.getByRole('switch', { name: 'Receber o resumo da semana por e-mail' })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PUT')?.body).toBe(
        JSON.stringify({ disabled: true }),
      ),
    )
    await waitFor(() => expect(toggle.getAttribute('aria-checked')).toBe('false'))
    expect(screen.getByText('Desligado: você não recebe o resumo.')).toBeTruthy()
  })

  test('a leitura que falhou não deixa o interruptor na tela', () => {
    installFetch(() => Response.json({}))
    const view = render(<ResumoPorEmail inicial={FALHOU} />)
    expect(view.container.innerHTML).toBe('')
  })
})
