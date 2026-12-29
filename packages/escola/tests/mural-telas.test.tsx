import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { SCHOOL_WALL_STAFF_TEXTS } from '@sistemazero/core/institutions'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import { SCHOOL_WALL_TIMEOUT_TEXT } from '@sistemazero/member-shell/lib/school-wall-runtime-limits'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * C4 (Sistema Zero Escola, S03): o mural da turma no Escola (happy-dom). A aba "Mural da turma · N"
 * do P2 com os jogos esperando e os do mural, aprovar, não aprovar com o motivo, tirar do mural,
 * jogar (a recusa em texto) e o jogo que mudou depois do envio; a linha do P1 com o "Olhar". Compara
 * textos e booleanos (nunca o elemento num `expect` que falha).
 */
// O `mock.module` vale no processo inteiro do `bun test`: o dublê leva todos os nomes do módulo de
// verdade e é devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
let refreshes = 0
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({
    refresh() {
      refreshes += 1
    },
    push() {},
    replace() {},
  }),
  usePathname: () => '/turmas',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  cleanup()
})

const { TurmaView } = await import('../src/components/screens/turma-screen')
const { MinhasTurmasView } = await import('../src/components/screens/minhas-turmas-screen')
const { teacherAttention } = await import('../src/lib/teaching')
const { wallAttentionRow, wallItemActions, wallTabLabel } = await import('../src/lib/school-wall')
const data = await import('./fixtures/professor-data')
const wall = await import('./fixtures/mural-data.mjs')

type Call = { path: string; method: string; body: unknown }

function install(answer: (call: Call) => { status: number; body: unknown }) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      calls.push(call)
      const { status, body } = answer(call)
      return Response.json(body, { status })
    },
    { preconnect: realFetch.preconnect },
  )
  return calls
}

function mountTurma(review: typeof wall.review | null) {
  return render(
    <TurmaView
      data={{
        klass: data.myClasses[1] as never,
        schoolName: 'Escola Ipê Amarelo',
        tab: 'mural',
        open: null,
        drafts: [],
        ended: [],
        students: null,
        wall: review,
      }}
    />,
  )
}

const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0
/** Os botões de um envio (o cartão que tem o título). */
function buttonsOf(title: string) {
  const row = screen.getByText(title).closest('.escola-row')
  return [...(row?.querySelectorAll('button') ?? [])]
}
function buttonOf(title: string, label: string) {
  const button = buttonsOf(title).find((b) => b.textContent === label)
  expect(button === undefined).toBe(false)
  return button as HTMLButtonElement
}

describe('C4: P2 Mural da turma', () => {
  test('a aba com o número, os esperando, o que mudou e os do mural, só com o que vale fazer', () => {
    mountTurma(wall.review)
    expect(screen.getByRole('link', { name: 'Mural da turma · 3' }).getAttribute('href')).toBe(
      `/turmas/${data.T5B}?parte=mural`,
    )
    expect(
      screen.getByRole('link', { name: 'Mural da turma · 3' }).getAttribute('aria-current'),
    ).toBe('page')
    expect(has(SCHOOL_WALL_STAFF_TEXTS.pendingTitle)).toBe(true)
    expect(has('Bruno Tavares · no mural como Bruno T. · enviado em 09/03')).toBe(true)
    // O esperando: jogar, aprovar e não aprovar.
    expect(buttonsOf('O farol que pisca').map((b) => b.textContent)).toEqual([
      'Jogar',
      'Aprovar',
      'Não aprovar',
    ])
    // Revisão do C4: o que mudou tem o texto e só "Não aprovar" (aprovar e jogar, só a versão de
    // agora); a lista diz em texto que ele conta no número da aba.
    expect(has(SCHOOL_WALL_STAFF_TEXTS.changed)).toBe(true)
    expect(buttonsOf('A nave que desvia').map((b) => b.textContent)).toEqual(['Não aprovar'])
    expect(has(SCHOOL_WALL_STAFF_TEXTS.changedPending(1))).toBe(true)
    expect(has(/Aparecem os/)).toBe(false)
    // O do mural: jogar e tirar.
    expect(buttonsOf('A chave do farol').map((b) => b.textContent)).toEqual([
      'Jogar',
      'Tirar do mural',
    ])
    expect(has(SCHOOL_WALL_STAFF_TEXTS.rules)).toBe(true)
    expect(has(/comentários, reações nem anexos/)).toBe(true)
  })

  test('aprovar leva a versão que a pessoa vê e lê a página de novo', async () => {
    const calls = install(() => ({ status: 200, body: { post: { ...wall.FAROL } } }))
    const before = refreshes
    mountTurma(wall.review)
    fireEvent.click(buttonOf('O farol que pisca', 'Aprovar'))
    await waitFor(() => expect(has('"O farol que pisca" está no mural da escola.')).toBe(true))
    expect(calls).toEqual([
      {
        path: `/api/escola/mural/${wall.POST_FAROL}/decisao`,
        method: 'POST',
        body: { decision: 'aprovar', revision: 3, contentFingerprint: wall.FP_FAROL },
      },
    ])
    expect(refreshes).toBe(before + 1)
  })

  test('não aprovar com o motivo; o jogo que mudou no meio do caminho diz em texto', async () => {
    const calls = install(() => ({
      status: 409,
      body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED', message: 'Mande de novo pela aula.' } },
    }))
    mountTurma(wall.review)
    // O envio que já mudou mostra a frase uma vez; a recusa do servidor mostra de novo no cartão.
    const changed = () => screen.queryAllByText(SCHOOL_WALL_STAFF_TEXTS.changed).length
    expect(changed()).toBe(1)
    fireEvent.click(buttonOf('Pizzaria das frações', 'Não aprovar'))
    fireEvent.change(screen.getByLabelText(SCHOOL_WALL_STAFF_TEXTS.reasonLabel), {
      target: { value: '  Falta o farol apagar quando recomeça.  ' },
    })
    fireEvent.click(buttonOf('Pizzaria das frações', 'Sim, não aprovar'))
    await waitFor(() => expect(changed()).toBe(2))
    // O texto da equipe (e não a frase para o aluno) aparece no cartão do envio.
    expect(has('Mande de novo pela aula.')).toBe(false)
    expect(calls[0]?.body).toEqual({
      decision: 'recusar',
      revision: 1,
      contentFingerprint: `v2:${'b'.repeat(64)}`,
      reason: 'Falta o farol apagar quando recomeça.',
    })
  })

  test('revisão do C4: não aprovar o jogo que mudou leva a versão do envio e o motivo', async () => {
    const calls = install(() => ({
      status: 200,
      body: { post: { ...wall.MUDOU, state: 'recusado', reason: 'Mande a versão nova.' } },
    }))
    mountTurma(wall.review)
    fireEvent.click(buttonOf('A nave que desvia', 'Não aprovar'))
    fireEvent.change(screen.getByLabelText(SCHOOL_WALL_STAFF_TEXTS.reasonLabel), {
      target: { value: 'Mande a versão nova.' },
    })
    fireEvent.click(buttonOf('A nave que desvia', 'Sim, não aprovar'))
    await waitFor(() => expect(has(/"A nave que desvia" não foi aprovado/)).toBe(true))
    expect(calls).toEqual([
      {
        path: `/api/escola/mural/${wall.POST_MUDOU}/decisao`,
        method: 'POST',
        body: {
          decision: 'recusar',
          revision: wall.MUDOU.revision,
          contentFingerprint: wall.MUDOU.contentFingerprint,
          reason: 'Mande a versão nova.',
        },
      },
    ])
  })

  test('revisão do C4: a lista diz quando o número passa do que aparece', () => {
    mountTurma({ ...wall.review, pendingCount: 70 })
    expect(screen.getByRole('link', { name: 'Mural da turma · 70' }).getAttribute('href')).toBe(
      `/turmas/${data.T5B}?parte=mural`,
    )
    expect(has(SCHOOL_WALL_STAFF_TEXTS.moreThanShown(3, 70))).toBe(true)
  })

  test('tirar do mural pede a confirmação e diz que saiu', async () => {
    const calls = install(() => ({ status: 200, body: { post: { ...wall.NO_MURAL } } }))
    mountTurma(wall.review)
    fireEvent.click(buttonOf('A chave do farol', 'Tirar do mural'))
    expect(calls.length).toBe(0)
    fireEvent.click(buttonOf('A chave do farol', 'Sim, tirar do mural'))
    await waitFor(() => expect(has('"A chave do farol" saiu do mural.')).toBe(true))
    expect([calls[0]?.path, (calls[0]?.body as { decision?: string })?.decision]).toEqual([
      `/api/escola/mural/${wall.POST_NO_MURAL}/decisao`,
      'retirar',
    ])
  })

  test('jogar: a recusa do servidor em texto; o jogo aberto com o fechar', async () => {
    let refuse = true
    const calls = install(() =>
      refuse
        ? {
            status: 409,
            body: {
              // D2: o jogo com a extensão em construção (o Multiplayer escondido) não abre.
              error: {
                code: 'SCHOOL_WALL_UNRELEASED_EXTENSION',
                message: STUDIO_UNRELEASED_EXTENSION_REFUSAL,
              },
            },
          }
        : { status: 200, body: { post: wall.FAROL, project: wall.GAME } },
    )
    mountTurma(wall.review)
    fireEvent.click(buttonOf('O farol que pisca', 'Jogar'))
    await waitFor(() => expect(has(STUDIO_UNRELEASED_EXTENSION_REFUSAL)).toBe(true))
    expect(calls[0]?.path).toBe(`/api/escola/mural/${wall.POST_FAROL}/jogar`)
    refuse = false
    fireEvent.click(buttonOf('O farol que pisca', 'Jogar'))
    await waitFor(() => expect(has('Fechar o jogo')).toBe(true))
    fireEvent.click(screen.getByText('Fechar o jogo'))
    expect(has('Fechar o jogo')).toBe(false)
  })

  test('D2: o jogo de Python pede o ambiente ao BFF do mural, com quem joga e a versão da linha', async () => {
    const calls = install((call) =>
      call.path.endsWith('/jogar')
        ? {
            status: 200,
            body: { post: wall.TARTARUGA, project: wall.PYTHON_GAME, viewerId: wall.VIEWER },
          }
        : { status: 503, body: { error: { code: 'SCHOOL_WALL_RUNTIME_UNAVAILABLE' } } },
    )
    mountTurma(wall.review)
    fireEvent.click(buttonOf('A tartaruga que desenha', 'Jogar'))
    await waitFor(() => expect(has(SCHOOL_WALL_STAFF_TEXTS.playUnavailable)).toBe(true))
    const runtime = calls.find(
      (call) => call.path === `/api/escola/mural/${wall.POST_TARTARUGA}/ambiente`,
    )
    expect(runtime?.method).toBe('POST')
    // Só o envio (no endereço): nenhum projeto no corpo; nunca o ambiente da aula.
    expect(runtime?.body).toEqual({})
    expect(calls.some((call) => call.path.startsWith('/api/members/'))).toBe(false)
  })

  test('D2: o jogo do Pro abre o artefato que o BFF compilou, no quadro isolado', async () => {
    // A URL do artefato é fictícia. Confere o endereço e o isolamento do quadro sem
    // abrir uma conexão real para a máquina de testes.
    const { settings } = (
      window as unknown as { happyDOM: { settings: { disableIframePageLoading: boolean } } }
    ).happyDOM
    const anterior = settings.disableIframePageLoading
    settings.disableIframePageLoading = true
    try {
      const artifact = wall.proArtifact('http://127.0.0.1')
      const calls = install((call) =>
        call.path.endsWith('/jogar')
          ? {
              status: 200,
              body: { post: wall.CORRIDA, project: wall.PRO_GAME, viewerId: wall.VIEWER },
            }
          : { status: 200, body: { artifact } },
      )
      mountTurma(wall.review)
      fireEvent.click(buttonOf('A corrida no Pro', 'Jogar'))
      await waitFor(() =>
        expect(document.querySelector(`iframe[src="${artifact.url}"]`) !== null).toBe(true),
      )
      expect(document.querySelector(`iframe[src="${artifact.url}"]`)?.getAttribute('sandbox')).toBe(
        'allow-scripts allow-pointer-lock',
      )
      const pro = calls.find((call) => call.path === `/api/escola/mural/${wall.POST_CORRIDA}/pro`)
      expect([pro?.method, pro?.body]).toEqual(['POST', {}])
    } finally {
      settings.disableIframePageLoading = anterior
    }
  })

  test('revisão do D2: o jogo que demorou demais pede para tentar de novo; a extensão em construção diz a regra', async () => {
    const late = {
      status: 504,
      body: { error: { code: 'SCHOOL_WALL_TIMEOUT', message: SCHOOL_WALL_TIMEOUT_TEXT } },
    }
    const unreleased = {
      status: 409,
      body: {
        error: {
          code: 'SCHOOL_WALL_UNRELEASED_EXTENSION',
          message: STUDIO_UNRELEASED_EXTENSION_REFUSAL,
        },
      },
    }
    for (const [title, post, project, answer, text] of [
      ['A tartaruga que desenha', wall.TARTARUGA, wall.PYTHON_GAME, late, SCHOOL_WALL_TIMEOUT_TEXT],
      [
        'A tartaruga que desenha',
        wall.TARTARUGA,
        wall.PYTHON_GAME,
        unreleased,
        STUDIO_UNRELEASED_EXTENSION_REFUSAL,
      ],
      ['A corrida no Pro', wall.CORRIDA, wall.PRO_GAME, late, SCHOOL_WALL_TIMEOUT_TEXT],
    ] as const) {
      install((call) =>
        call.path.endsWith('/jogar')
          ? { status: 200, body: { post, project, viewerId: wall.VIEWER } }
          : answer,
      )
      const view = mountTurma(wall.review)
      fireEvent.click(buttonOf(title, 'Jogar'))
      await waitFor(() => expect(has(text)).toBe(true))
      expect(has(SCHOOL_WALL_STAFF_TEXTS.playUnavailable)).toBe(false)
      view.unmount()
    }
  })

  test('o mural que não carregou diz em texto; a aba fica sem número', () => {
    mountTurma(null)
    expect(screen.getByRole('link', { name: 'Mural da turma' }).getAttribute('href')).toBe(
      `/turmas/${data.T5B}?parte=mural`,
    )
    expect(has(SCHOOL_WALL_STAFF_TEXTS.unavailable)).toBe(true)
    expect(screen.queryAllByRole('button').length).toBe(0)
  })

  test('as regras puras: o número da aba e o que cada envio deixa fazer', () => {
    expect(wallTabLabel({ pendingCount: 0 })).toBe('Mural da turma')
    expect(wallTabLabel(null)).toBe('Mural da turma')
    expect(wallItemActions({ state: 'mudou' }, 'onWall')).toEqual({
      play: false,
      approve: false,
      reject: false,
      remove: true,
    })
    // Revisão do C4: o esperando que mudou pode ser não aprovado; aprovar, só a versão de agora.
    expect(wallItemActions({ state: 'mudou' }, 'pending')).toEqual({
      play: false,
      approve: false,
      reject: true,
      remove: false,
    })
    expect(wallItemActions({ state: 'esperando' }, 'pending')).toEqual({
      play: true,
      approve: true,
      reject: true,
      remove: false,
    })
    expect(wallAttentionRow({ pending: 0, classes: [] })).toBeNull()
  })
})

describe('C4: P1 a linha do mural em "Pede sua atenção"', () => {
  const base = {
    today: 'Terça, 9 de março',
    personName: 'Paula',
    schoolName: 'Escola Ipê Amarelo',
    cards: [{ klass: data.myClasses[1] as never, activity: null, summary: null }],
    attention: teacherAttention({ items: [] }),
    attentionPartial: false,
    before: null,
    formation: null,
  }

  test('os jogos esperando, com o "Olhar" na turma deles', () => {
    render(<MinhasTurmasView data={{ ...base, wall: wall.attention }} />)
    expect(has('2 publicações esperando o mural')).toBe(true)
    expect(has(SCHOOL_WALL_STAFF_TEXTS.attentionHint)).toBe(true)
    expect(screen.getByRole('link', { name: 'Olhar' }).getAttribute('href')).toBe(
      `/turmas/${data.T5B}?parte=mural`,
    )
    expect(has('Nada pede a sua atenção agora.')).toBe(false)
  })

  test('sem jogo esperando, nada muda; sem a leitura, o texto diz', () => {
    const { unmount } = render(
      <MinhasTurmasView data={{ ...base, wall: { pending: 0, classes: [] } }} />,
    )
    expect(has('Nada pede a sua atenção agora.')).toBe(true)
    expect(screen.queryAllByRole('link', { name: 'Olhar' }).length).toBe(0)
    unmount()
    render(<MinhasTurmasView data={{ ...base, wall: null }} />)
    expect(has('Os jogos esperando o mural não carregaram agora.')).toBe(true)
    expect(has('Nada pede a sua atenção agora.')).toBe(false)
  })
})
