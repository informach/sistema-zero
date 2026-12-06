import { afterEach, describe, expect, mock, test } from 'bun:test'
import { SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { schoolWallListText, schoolWallSendText } from '../src/lib/school-wall'

/**
 * C4 (K5): o Mural da escola no tablet, com o mesmo BFF falso da prova de navegador
 * (`fixtures/school-wall-data.mjs`). Os jogos aprovados com o apelido, as abas, "Meus" com a
 * situação e o motivo, tirar o envio, jogar (o recusado em texto) e a prova da sessão em toda
 * chamada. Compara textos e booleanos.
 */
const { SchoolMuralView } = await import('../src/components/escola/school-mural-view')
const { SchoolSessionProvider } = await import('../src/components/escola/school-session')
const data = await import('./fixtures/school-wall-data.mjs')

const SESSAO = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; session: string | null }

function install(override?: (call: Call) => Response | null) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://kids.test')
      const call = {
        path: `${url.pathname}${url.search}`,
        method: init?.method ?? 'GET',
        session: new Headers(init?.headers).get('x-sz-session'),
      }
      calls.push(call)
      const custom = override?.(call)
      if (custom) return custom
      const answer = data.wallApi(url.pathname, call.method, url.searchParams)
      return answer
        ? Response.json(answer.body, { status: answer.status ?? 200 })
        : Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

function mount() {
  return render(
    <SchoolSessionProvider
      session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: '2027-03-09T15:10:00Z' }}
    >
      <SchoolMuralView institutionName={null} />
    </SchoolSessionProvider>,
  )
}

describe('C4: o Mural da escola no tablet (K5)', () => {
  test('os jogos aprovados com o apelido, o título da escola e a prova da sessão', async () => {
    const calls = install()
    mount()
    await waitFor(() => expect(screen.queryAllByText('O farol que pisca').length).toBe(1))
    expect(screen.queryAllByText('Mural da Escola Ipê Amarelo').length).toBe(1)
    expect(screen.queryAllByText('Cometa B.').length).toBe(1)
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.subtitle).length).toBe(1)
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.howText).length).toBe(1)
    expect(screen.queryAllByText('O mural da escola ainda não abriu').length).toBe(0)
    expect(calls[0]).toEqual({
      path: '/api/escola/mural?visao=todos',
      method: 'GET',
      session: SESSAO,
    })
    // "Publicar meu jogo" leva ao caminho pela aula.
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.publish }))
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.publishSteps).length).toBe(1)
  })

  test('Minha turma e Meus: a situação, o motivo da professora e tirar o envio', async () => {
    const calls = install()
    mount()
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: 'Minha turma' }))
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(0))
    expect(calls.some((c) => c.path === '/api/escola/mural?visao=turma')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Meus' }))
    await waitFor(() =>
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.states.esperando).length).toBe(1),
    )
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.states.recusado).length).toBe(1)
    expect(screen.queryAllByText('Falta o farol apagar quando recomeça.').length).toBe(1)
    // Só o envio vivo pode sair.
    expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.cancel }).length).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.cancel }))
    await waitFor(() => expect(screen.queryAllByText(/Seu envio saiu do mural/).length).toBe(1))
    const cancel = calls.find((c) => c.path === `/api/escola/mural/${data.POST_MEU}/cancelar`)
    expect(cancel?.method).toBe('POST')
    expect(cancel?.session).toBe(SESSAO)
  })

  test('jogar: o recusado diz em texto; o aprovado abre o jogo com a volta ao mural', async () => {
    const calls = install()
    mount()
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[1] as HTMLElement,
    )
    await waitFor(() =>
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(1),
    )
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.close }))
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[0] as HTMLElement,
    )
    await waitFor(() =>
      expect(screen.queryAllByRole('heading', { name: 'O farol que pisca' }).length).toBe(1),
    )
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(0)
    const play = calls.find((c) => c.path === `/api/escola/mural/${data.POST_FAROL}/jogar`)
    expect(play?.method).toBe('POST')
    expect(play?.session).toBe(SESSAO)
  })

  test('o mural fechado e a falha dizem em texto, nunca uma lista vazia', async () => {
    install(() => Response.json({ error: { code: 'SCHOOL_WALL_CLOSED' } }, { status: 403 }))
    mount()
    await waitFor(() => expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.closed).length).toBe(1))
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.empty).length).toBe(0)
    expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.publish }).length).toBe(0)
  })

  test('as frases de cada recusa', () => {
    expect(schoolWallSendText(409, 'SCHOOL_WALL_ONLY_JAVASCRIPT')).toBe(
      SCHOOL_WALL_TEXTS.sendOnlyJavascript,
    )
    expect(schoolWallSendText(409, 'SCHOOL_WALL_SOURCE_CHANGED')).toBe(
      SCHOOL_WALL_TEXTS.sendSaveFirst,
    )
    expect(schoolWallSendText(409, 'SCHOOL_WALL_PAUSED')).toBe(SCHOOL_WALL_TEXTS.sendClosed)
    expect(schoolWallSendText(500, null)).toBe(SCHOOL_WALL_TEXTS.sendFailed)
    expect(schoolWallListText(503, 'SCHOOL_WALL_UNAVAILABLE')).toBe(SCHOOL_WALL_TEXTS.unavailable)
  })
})
