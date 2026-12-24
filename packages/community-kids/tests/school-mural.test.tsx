import { afterEach, describe, expect, mock, test } from 'bun:test'
import { SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import { SCHOOL_WALL_TIMEOUT_TEXT } from '@sistemazero/member-shell/lib/school-wall-runtime-limits'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  schoolWallListText,
  schoolWallSendText,
  schoolWallSubmitResult,
} from '../src/lib/school-wall'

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
type Call = { path: string; method: string; session: string | null; body?: string }

function install(override?: (call: Call) => Response | null | Promise<Response | null>) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://kids.test')
      const call = {
        path: `${url.pathname}${url.search}`,
        method: init?.method ?? 'GET',
        session: new Headers(init?.headers).get('x-sz-session'),
        body: typeof init?.body === 'string' ? init.body : undefined,
      }
      calls.push(call)
      const custom = await override?.(call)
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
    // Só o envio vivo pode sair, também o que mudou depois do envio (revisão do C4).
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.states.mudou).length).toBe(1)
    expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.cancel }).length).toBe(2)
    const mudou = screen.getByText('A pista de corrida').closest('li')
    expect(
      [...(mudou?.querySelectorAll('button') ?? [])].some(
        (b) => b.textContent === SCHOOL_WALL_TEXTS.cancel,
      ),
    ).toBe(true)
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.cancel })[0] as HTMLElement,
    )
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

  test('revisão do C4: "Ver mais" traz a próxima página com o cursor; a página vazia com cursor não diz "vazio"', async () => {
    const calls = install()
    mount()
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    expect(screen.queryAllByText('O robô que dança').length).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.more }))
    await waitFor(() => expect(screen.queryAllByText('O robô que dança').length).toBe(1))
    // A primeira página continua; o cursor foi junto; sem mais páginas, o botão sai.
    expect(screen.queryAllByText('O farol que pisca').length).toBe(1)
    expect(
      calls.some(
        (c) =>
          c.path ===
          `/api/escola/mural?visao=todos&cursor=${encodeURIComponent(data.CURSOR_TODOS)}`,
      ),
    ).toBe(true)
    expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.more }).length).toBe(0)
  })

  test('revisão do C4: a página que veio vazia com cursor mostra "Ver mais", nunca o texto de vazio', async () => {
    install((call) =>
      call.path === '/api/escola/mural?visao=todos'
        ? Response.json({ ...data.wallList('todos'), items: [] })
        : null,
    )
    mount()
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.more }).length).toBe(1),
    )
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.empty).length).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.more }))
    await waitFor(() => expect(screen.queryAllByText('O robô que dança').length).toBe(1))
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.empty).length).toBe(0)
  })

  test('revisão do C4: a resposta de jogar que chega tarde não troca a tela', async () => {
    let release: (() => void) | null = null
    install((call) =>
      call.path === `/api/escola/mural/${data.POST_FAROL}/jogar`
        ? new Promise<Response>((resolve) => {
            release = () =>
              resolve(
                Response.json({ post: data.wallList('todos').items[0], project: data.WALL_GAME }),
              )
          })
        : null,
    )
    mount()
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    // Jogar o farol e voltar ao mural antes da resposta.
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[0] as HTMLElement,
    )
    await waitFor(() => expect(screen.queryAllByText('Preparando o jogo').length).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.close }))
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    // Jogar a nave (a recusa em texto) e só então a resposta do farol chega.
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[1] as HTMLElement,
    )
    await waitFor(() =>
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(1),
    )
    await act(async () => {
      ;(release as (() => void) | null)?.()
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(screen.queryAllByRole('heading', { name: 'A nave que desvia' }).length).toBe(1)
    expect(screen.queryAllByRole('heading', { name: 'O farol que pisca' }).length).toBe(0)
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(1)
  })

  test('D2: o jogo de Python pede o ambiente ao BFF do mural (só o envio), nunca à aula', async () => {
    const calls = install()
    mount()
    await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.more }))
    await waitFor(() => expect(screen.queryAllByText('A tartaruga que desenha').length).toBe(1))
    fireEvent.click(
      screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[3] as HTMLElement,
    )
    // O BFF falso não tem o catálogo do ambiente: responde 503 e a tela diz em texto.
    await waitFor(() =>
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(1),
    )
    const runtime = calls.find(
      (c) => c.path === `/api/escola/mural/${data.POST_TARTARUGA}/ambiente`,
    )
    expect(runtime?.method).toBe('POST')
    expect(runtime?.session).toBe(SESSAO)
    // A página manda só o envio (no endereço): nenhum projeto, sujeito ou perfil no corpo.
    expect(runtime?.body).toBe('{}')
    // Nunca pelo ambiente da aula nem pela página pública.
    expect(
      calls.some((c) => c.path.startsWith('/api/members/') || c.path.includes('public-runtime')),
    ).toBe(false)
  })

  test('D2: o jogo do Pro abre o artefato que o BFF compilou da versão do envio', async () => {
    // O artefato é fictício. A prova do componente confere a URL e o isolamento
    // sem pedir ao happy-dom que navegue no servidor local do executor.
    const { settings } = (
      window as unknown as { happyDOM: { settings: { disableIframePageLoading: boolean } } }
    ).happyDOM
    const anterior = settings.disableIframePageLoading
    settings.disableIframePageLoading = true
    try {
      const calls = install()
      mount()
      await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
      fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.more }))
      await waitFor(() => expect(screen.queryAllByText('A corrida no Pro').length).toBe(1))
      fireEvent.click(
        screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[4] as HTMLElement,
      )
      const url = data.wallProArtifact('http://127.0.0.1').url
      await waitFor(() =>
        expect(document.querySelector(`iframe[src="${url}"]`) !== null).toBe(true),
      )
      const frame = document.querySelector(`iframe[src="${url}"]`)
      // O quadro isolado do Pro: sem a mesma origem.
      expect(frame?.getAttribute('sandbox')).toBe('allow-scripts allow-pointer-lock')
      const pro = calls.find((c) => c.path === `/api/escola/mural/${data.POST_PRO}/pro`)
      expect(pro?.method).toBe('POST')
      expect(pro?.session).toBe(SESSAO)
      expect(pro?.body).toBe('{}')
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(0)
    } finally {
      settings.disableIframePageLoading = anterior
    }
  })

  test('revisão do D2: o jogo que demorou demais pede para tentar de novo; a extensão em construção diz a regra', async () => {
    const ambiente = `/api/escola/mural/${data.POST_TARTARUGA}/ambiente`
    const pro = `/api/escola/mural/${data.POST_PRO}/pro`
    const late = () =>
      Response.json(
        { error: { code: 'SCHOOL_WALL_TIMEOUT', message: SCHOOL_WALL_TIMEOUT_TEXT } },
        { status: 504 },
      )
    const unreleased = () =>
      Response.json(
        {
          error: {
            code: 'SCHOOL_WALL_UNRELEASED_EXTENSION',
            message: STUDIO_UNRELEASED_EXTENSION_REFUSAL,
          },
        },
        { status: 409 },
      )
    for (const [path, answer, button, title, text] of [
      [ambiente, late, 3, 'A tartaruga que desenha', SCHOOL_WALL_TIMEOUT_TEXT],
      [ambiente, unreleased, 3, 'A tartaruga que desenha', STUDIO_UNRELEASED_EXTENSION_REFUSAL],
      [pro, late, 4, 'A corrida no Pro', SCHOOL_WALL_TIMEOUT_TEXT],
    ] as const) {
      const calls = install((call) => (call.path === path ? answer() : null))
      const view = mount()
      await waitFor(() => expect(screen.queryAllByText('A nave que desvia').length).toBe(1))
      fireEvent.click(screen.getByRole('button', { name: SCHOOL_WALL_TEXTS.more }))
      await waitFor(() => expect(screen.queryAllByText(title).length).toBe(1))
      fireEvent.click(
        screen.getAllByRole('button', { name: SCHOOL_WALL_TEXTS.play })[button] as HTMLElement,
      )
      await waitFor(() => expect(screen.queryAllByText(text).length).toBe(1))
      expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.playUnavailable).length).toBe(0)
      expect(calls.some((call) => call.path === path)).toBe(true)
      view.unmount()
    }
  })

  test('o mural fechado e a falha dizem em texto, nunca uma lista vazia', async () => {
    install(() => Response.json({ error: { code: 'SCHOOL_WALL_CLOSED' } }, { status: 403 }))
    mount()
    await waitFor(() => expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.closed).length).toBe(1))
    expect(screen.queryAllByText(SCHOOL_WALL_TEXTS.empty).length).toBe(0)
    expect(screen.queryAllByRole('button', { name: SCHOOL_WALL_TEXTS.publish }).length).toBe(0)
  })

  test('as frases de cada recusa', () => {
    // D2: o jogo com a extensão em construção (o Multiplayer escondido) diz a regra em português.
    expect(schoolWallSendText(409, 'SCHOOL_WALL_UNRELEASED_EXTENSION')).toBe(
      STUDIO_UNRELEASED_EXTENSION_REFUSAL,
    )
    // Proteção do menor: o jogo com a voz gravada da criança diz por que não vai.
    expect(schoolWallSendText(409, 'SCHOOL_WALL_RECORDED_VOICE')).toBe(
      'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
    )
    // O código antigo (o mural só com JavaScript) não existe mais: cai na falha genérica.
    expect(schoolWallSendText(409, 'SCHOOL_WALL_ONLY_JAVASCRIPT')).toBe(
      SCHOOL_WALL_TEXTS.sendFailed,
    )
    expect(schoolWallSendText(409, 'SCHOOL_WALL_SOURCE_CHANGED')).toBe(
      SCHOOL_WALL_TEXTS.sendSaveFirst,
    )
    expect(schoolWallSendText(409, 'SCHOOL_WALL_PAUSED')).toBe(SCHOOL_WALL_TEXTS.sendClosed)
    expect(schoolWallSendText(500, null)).toBe(SCHOOL_WALL_TEXTS.sendFailed)
    expect(schoolWallListText(503, 'SCHOOL_WALL_UNAVAILABLE')).toBe(SCHOOL_WALL_TEXTS.unavailable)
  })

  test('revisão do C4: a frase do envio segue a situação e o "created" que o servidor devolveu', () => {
    const sent = (created: boolean, state: string, status = created ? 201 : 200) =>
      schoolWallSubmitResult({
        status,
        code: null,
        body: { created, post: { ...data.wallList('meus').items[0], state } },
      })
    expect(sent(true, 'esperando')).toEqual({ ok: true, message: SCHOOL_WALL_TEXTS.sent })
    expect(sent(false, 'no_mural')).toEqual({ ok: true, message: SCHOOL_WALL_TEXTS.alreadyOnWall })
    expect(sent(false, 'esperando')).toEqual({
      ok: true,
      message: SCHOOL_WALL_TEXTS.alreadyWaiting,
    })
    expect(schoolWallSubmitResult({ status: 409, code: 'SCHOOL_WALL_PAUSED', body: null })).toEqual(
      { ok: false, message: SCHOOL_WALL_TEXTS.sendClosed },
    )
  })
})
