import { afterAll, afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from 'react'
import {
  SCHOOL_TABLET_IDLE_MS,
  SCHOOL_TABLET_RENEW_EVERY_MS,
  SCHOOL_TABLET_WARN_MS,
  schoolIdleStep,
} from '../../src/lib/school-tablet'
import {
  pendingSchoolWork,
  registerSchoolFlush,
  resetSchoolWork,
  schoolWorkSnapshot,
  trackSchoolWork,
} from '../../src/lib/school-tablet-work'

/**
 * Lote K (K6): sair do tablet da escola com o salvamento conferido, e a saída sozinha depois de 10
 * minutos parado. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 *
 * Sem o relógio falso do Bun: no Linux do CI, o estado do React mudado por um timer falso dentro do
 * `act` (a volta do `SchoolTabletWatch`) parava o teste até o prazo estourar. O tempo anda pelo
 * relógio de cada componente (`now`), com as voltas curtas de verdade (`tickMs`) e o `waitFor`.
 */
const SESSAO = '33333333-3333-4333-8333-333333333333'
// Outros arquivos substituem next/navigation no processo inteiro com um `useRouter` que ignora o
// contexto (no CI, o `course-trail` roda antes e o "Voltar e terminar" empurrava para o roteador
// dele). Aqui o roteador lê o `AppRouterContext` de cada render, como o Next, e os componentes são
// importados depois. Ao terminar volta o que estava instalado (a receita do
// `lesson-completion-refresh`).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => {
    const router = useContext(AppRouterContext)
    if (!router) throw new Error('Missing test router')
    return router
  },
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const { SchoolExit } = await import('../../src/components/escola/school-exit')
const { SchoolSessionProvider } = await import('../../src/components/escola/school-session')
const { SchoolTabletWatch } = await import('../../src/components/escola/school-tablet-watch')
// A página `/escola/sair` de verdade, com a sessão do crachá lida dos cookies (falsos aqui).
mock.module('@/server/school-tablet', () => ({
  readSchoolSession: async () => ({ sessionId: SESSAO, expiresAt: '2027-03-09T15:10:00Z' }),
  readSchoolDevice: async () => ({
    label: 'Tablet 07',
    location: null,
    institutionName: 'Escola Ipê Amarelo',
  }),
  readSchoolNickname: async () => 'Raio Azul',
}))
const { default: SchoolExitPage } = await import('../../src/app/escola/sair/page')
const pushed: string[] = []
const router = {
  back() {},
  forward() {},
  refresh() {},
  prefetch() {},
  replace() {},
  push: (href: string) => {
    pushed.push(href)
  },
}
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; session: string | null }
function install(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      const call = {
        path: String(input),
        method: init?.method ?? 'GET',
        session: headers.get('x-sz-session'),
      }
      calls.push(call)
      return handler(call)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
beforeEach(() => {
  resetSchoolWork()
  pushed.length = 0
})
afterEach(() => {
  globalThis.fetch = originalFetch
  resetSchoolWork()
})

function withSession(children: React.ReactNode) {
  return (
    <AppRouterContext.Provider value={router as never}>
      <SchoolSessionProvider
        session={{
          sessionId: SESSAO,
          nickname: 'Raio Azul',
          idleExpiresAt: '2027-03-09T15:10:00Z',
        }}
      >
        {children}
      </SchoolSessionProvider>
    </AppRouterContext.Provider>
  )
}
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0

type WatchProps = Parameters<typeof SchoolTabletWatch>[0]
const isWatch = (node: ReactNode): node is ReactElement<WatchProps> =>
  isValidElement<WatchProps>(node) && node.type === SchoolTabletWatch

/** Os `SchoolTabletWatch` da árvore que a página devolve, sem renderizar. */
function watchesIn(node: ReactNode): ReactElement<WatchProps>[] {
  if (isWatch(node)) return [node]
  if (!isValidElement<{ children?: ReactNode }>(node)) return []
  return Children.toArray(node.props.children).flatMap((child) => watchesIn(child))
}

/** A mesma árvore da página, com o relógio do teste no `SchoolTabletWatch` e nada mais trocado. */
function withClock(node: ReactNode, now: () => number): ReactNode {
  if (isWatch(node)) return cloneElement(node, { now, tickMs: 10 })
  if (!isValidElement<{ children?: ReactNode }>(node) || node.props.children === undefined)
    return node
  return cloneElement(
    node,
    undefined,
    ...Children.toArray(node.props.children).map((child) => withClock(child, now)),
  )
}

describe('sair do tablet (K6)', () => {
  test('tudo salvo: encerra a sessão, mostra o que ficou guardado e devolve o tablet', async () => {
    trackSchoolWork('aula:1', 'A luz do farol', 'saved')
    trackSchoolWork('recado-enviado:1', 'Recado sobre A luz do farol', 'sent')
    const calls = install(() => Response.json({ ok: true, revoked: true }))
    const went: string[] = []
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName="Escola Ipê Amarelo"
          deviceLabel="Tablet 07"
          navigate={(href) => went.push(href)}
        />,
      ),
    )
    await waitFor(() => expect(has('Tudo salvo, Raio Azul!')).toBe(true))
    expect(calls).toEqual([{ path: '/api/escola/sair', method: 'POST', session: SESSAO }])
    expect(has('A luz do farol')).toBe(true)
    expect(has('Salvo')).toBe(true)
    expect(has('Enviado')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pronto, pode passar o tablet' }))
    expect(went).toEqual(['/escola/entrar'])
    // O próximo colega começa do zero.
    expect(schoolWorkSnapshot()).toEqual([])
  })

  test('recado não mandado: avisa antes de encerrar; "Sair mesmo assim" encerra', async () => {
    trackSchoolWork('recado:1', 'Recado sobre A luz do farol', 'draft')
    trackSchoolWork('aula:1', 'A luz do farol', 'failed')
    const calls = install(() => Response.json({ ok: true, revoked: true }))
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName={null}
          deviceLabel={null}
          navigate={() => {}}
        />,
      ),
    )
    await waitFor(() => expect(has('Ainda não está tudo salvo')).toBe(true))
    expect(has('Não enviado')).toBe(true)
    expect(has('Não salvou')).toBe(true)
    expect(calls).toEqual([])
    expect(screen.getByRole('link', { name: 'Voltar e terminar' }).getAttribute('href')).toBe(
      '/escola',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sair mesmo assim' }))
    await waitFor(() => expect(has('Tudo salvo, Raio Azul!')).toBe(false))
    await waitFor(() => expect(calls.map((c) => c.path)).toEqual(['/api/escola/sair']))
  })

  test('a gravação em andamento espera voltar antes de decidir', async () => {
    trackSchoolWork('aula:1', 'A luz do farol', 'saving')
    const calls = install(() => Response.json({ ok: true, revoked: true }))
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName={null}
          deviceLabel={null}
          navigate={() => {}}
        />,
      ),
    )
    expect(has('Conferindo se está tudo salvo')).toBe(true)
    act(() => trackSchoolWork('aula:1', 'A luz do farol', 'saved'))
    await waitFor(() => expect(has('Tudo salvo, Raio Azul!')).toBe(true))
    expect(calls.map((c) => c.path)).toEqual(['/api/escola/sair'])
  })

  test('sem internet: o tablet avisa e deixa tentar de novo', async () => {
    globalThis.fetch = Object.assign(
      mock(async () => {
        throw new TypeError('offline')
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName={null}
          deviceLabel={null}
          navigate={() => {}}
        />,
      ),
    )
    await waitFor(() => expect(has('A internet caiu')).toBe(true))
    expect(screen.queryAllByRole('button', { name: 'Tentar de novo' }).length).toBe(1)
  })
})

describe('o relógio do tablet (K6)', () => {
  test('a régua: renova com atividade, avisa aos 8 minutos e sai aos 10', () => {
    const t0 = 1_000_000
    expect(schoolIdleStep({ now: t0, lastActivity: t0, lastRenew: t0 })).toBe('wait')
    expect(
      schoolIdleStep({
        now: t0 + SCHOOL_TABLET_RENEW_EVERY_MS,
        lastActivity: t0 + 1000,
        lastRenew: t0,
      }),
    ).toBe('renew')
    // Sem atividade depois da última renovação, não renova.
    expect(
      schoolIdleStep({ now: t0 + SCHOOL_TABLET_RENEW_EVERY_MS, lastActivity: t0, lastRenew: t0 }),
    ).toBe('wait')
    expect(
      schoolIdleStep({ now: t0 + SCHOOL_TABLET_WARN_MS, lastActivity: t0, lastRenew: t0 }),
    ).toBe('warn')
    expect(
      schoolIdleStep({ now: t0 + SCHOOL_TABLET_IDLE_MS, lastActivity: t0, lastRenew: t0 }),
    ).toBe('exit')
  })

  test('parado 10 minutos: encerra no Auth e volta ao crachá avisando', async () => {
    let now = 1_000_000
    const calls = install(() => Response.json({ ok: true }))
    const went: string[] = []
    trackSchoolWork('recado:1', 'Recado sobre A luz do farol', 'draft')
    render(
      withSession(
        <SchoolTabletWatch now={() => now} tickMs={10} navigate={(href) => went.push(href)} />,
      ),
    )
    now += SCHOOL_TABLET_WARN_MS
    await waitFor(() => expect(screen.queryAllByRole('alertdialog').length).toBe(1))
    expect(has('Você ainda está aí?')).toBe(true)
    now += SCHOOL_TABLET_IDLE_MS - SCHOOL_TABLET_WARN_MS
    await waitFor(() => expect(went).toEqual(['/escola/entrar?saiu=parado']))
    expect(calls.map((c) => [c.path, c.session])).toEqual([['/api/escola/sair', SESSAO]])
    expect(schoolWorkSnapshot()).toEqual([])
  })

  test('com atividade, renova a sessão; "Continuar aqui" tira o aviso; a sessão encerrada sai', async () => {
    let now = 1_000_000
    let renew = Response.json({ session: { sessionId: SESSAO } })
    const calls = install(() => renew.clone())
    const went: string[] = []
    render(
      withSession(
        <SchoolTabletWatch now={() => now} tickMs={10} navigate={(href) => went.push(href)} />,
      ),
    )
    now += 1000
    fireEvent.pointerDown(window)
    now += SCHOOL_TABLET_RENEW_EVERY_MS
    await waitFor(() => expect(calls.map((c) => c.path)).toEqual(['/api/escola/sessao/renovar']))
    // O aviso aparece com 8 minutos parado e some com o "Continuar aqui".
    fireEvent.pointerDown(window)
    now += SCHOOL_TABLET_WARN_MS
    await waitFor(() => expect(screen.queryAllByRole('alertdialog').length).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar aqui' }))
    expect(screen.queryAllByRole('alertdialog').length).toBe(0)
    // A escola encerrou a sessão (ou outro crachá entrou): o tablet volta ao crachá.
    renew = Response.json({ error: { code: 'SCHOOL_SESSION_ENDED' } }, { status: 401 })
    fireEvent.pointerDown(window)
    now += SCHOOL_TABLET_RENEW_EVERY_MS
    await waitFor(() => expect(went).toEqual(['/escola/entrar?saiu=fim']))
  })
})

describe('revisão do lote K: o "Sair"', () => {
  test('o "Sair" esquecido aberto sai sozinho aos 10 minutos: esquece a lista, encerra a sessão e carrega o crachá de novo', async () => {
    const went: string[] = []
    const assign = spyOn(window.location, 'assign').mockImplementation((href: string | URL) => {
      went.push(String(href))
    })
    try {
      trackSchoolWork('recado:1', 'Recado sobre A luz do farol', 'draft')
      const calls = install(() => Response.json({ ok: true, revoked: true }))
      const page = await SchoolExitPage()
      // A página monta o relógio só de saída, sem trocar mais nada dele (a volta, a hora e o
      // `navigate` são os de sempre).
      expect(watchesIn(page).map((watch) => watch.props)).toStrictEqual([{ renew: false }])
      // A mesma página, com a hora do teste no relógio. O `navigate` continua o de sempre: o
      // crachá carrega pelo `window.location.assign`.
      let now = 1_000_000
      const reads: number[] = []
      const clock = () => {
        reads.push(now)
        return now
      }
      render(
        <AppRouterContext.Provider value={router as never}>
          {withClock(page, clock)}
        </AppRouterContext.Provider>,
      )
      await waitFor(() => expect(has('Ainda não está tudo salvo')).toBe(true))
      // Mexer na tela do "Sair" não renova a sessão do crachá (aqui ninguém está trabalhando): o
      // toque conta como atividade (o relógio leu a hora dele), e as voltas depois do prazo da
      // renovação não chamam nada.
      now += 1000
      fireEvent.pointerDown(window)
      expect(reads.at(-1)).toBe(now)
      now += SCHOOL_TABLET_RENEW_EVERY_MS + 30_000
      const renewDue = now
      await waitFor(() =>
        expect(reads.filter((at) => at === renewDue).length).toBeGreaterThanOrEqual(3),
      )
      expect(calls.length).toBe(0)
      expect(went).toEqual([])
      // Parado 10 minutos: encerra a sessão (se ainda vale), esquece tudo e recarrega no crachá.
      now += SCHOOL_TABLET_IDLE_MS
      await waitFor(() => expect(went).toEqual(['/escola/entrar?saiu=parado']))
      expect(calls.map((c) => [c.path, c.method, c.session])).toEqual([
        ['/api/escola/sair', 'POST', SESSAO],
      ])
      expect(schoolWorkSnapshot()).toEqual([])
    } finally {
      assign.mockRestore()
    }
  })

  test('"Voltar e terminar" volta sem recarregar com a sessão viva; encerrada, carrega o crachá de novo', async () => {
    trackSchoolWork('recado:1', 'Recado sobre A luz do farol', 'draft')
    let renew = Response.json({ session: { sessionId: SESSAO } })
    const calls = install(() => renew.clone())
    const went: string[] = []
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName={null}
          deviceLabel={null}
          navigate={(href) => went.push(href)}
        />,
      ),
    )
    await waitFor(() => expect(has('Ainda não está tudo salvo')).toBe(true))
    // A sessão vale: a volta é sem recarregar, e a memória da página (o rascunho) continua.
    fireEvent.click(screen.getByRole('link', { name: 'Voltar e terminar' }))
    await waitFor(() => expect(pushed).toEqual(['/escola']))
    expect(calls.map((c) => [c.path, c.session])).toEqual([['/api/escola/sessao/renovar', SESSAO]])
    expect(went).toEqual([])
    expect(pendingSchoolWork().length).toBe(1)
    // A sessão acabou: a página do crachá abre como documento novo (a câmera volta a valer).
    renew = Response.json({ error: { code: 'SCHOOL_SESSION_ENDED' } }, { status: 401 })
    fireEvent.click(screen.getByRole('link', { name: 'Voltar e terminar' }))
    await waitFor(() => expect(went).toEqual(['/escola/entrar?saiu=fim']))
    expect(pushed).toEqual(['/escola'])
    expect(schoolWorkSnapshot()).toEqual([])
  })
})

describe('revisão do C2: o rascunho do editor no "Sair"', () => {
  const exit = (waitMs = 5_000, now?: () => number) =>
    render(
      withSession(
        <SchoolExit
          nickname="Raio Azul"
          institutionName={null}
          deviceLabel={null}
          waitMs={waitMs}
          now={now}
          navigate={() => {}}
        />,
      ),
    )

  test('um prazo só para subir o rascunho e esperar as gravações (nunca o dobro)', async () => {
    // O prazo corre na hora do teste. O editor tem rascunho, recebe o prazo inteiro e responde
    // quando o teste manda; uma gravação da aula nunca volta.
    let now = 1_000_000
    const limits: number[] = []
    let answer = () => {}
    registerSchoolFlush(
      'rascunho:1',
      'Rascunho de A luz do farol',
      (limitMs) => {
        limits.push(limitMs)
        return new Promise<void>((resolve) => {
          answer = () => resolve()
        })
      },
      () => true,
    )
    trackSchoolWork('aula:1', 'A luz do farol', 'saving')
    install(() => Response.json({ ok: true, revoked: true }))
    exit(5_000, () => now)
    await waitFor(() => expect(limits).toEqual([5_000]))
    expect(has('Conferindo se está tudo salvo')).toBe(true)
    now += 4_000
    await act(async () => {})
    expect(has('Conferindo se está tudo salvo')).toBe(true)
    // O editor responde no fim do prazo, ainda sem subir: não sobra prazo para esperar a gravação,
    // e o "Sair" decide na hora. Um segundo prazo inteiro (5 s de verdade para a gravação que não
    // volta) passaria da espera do `waitFor` (1 s).
    now += 1_000
    await act(async () => answer())
    await waitFor(() => expect(has('Ainda não está tudo salvo')).toBe(true))
    expect(has('Salvando')).toBe(true)
    expect(has('Não salvou')).toBe(true)
  })

  test('só o editor com rascunho pendente entra na lista; sem rascunho, nada é marcado', async () => {
    let flushed = 0
    registerSchoolFlush(
      'rascunho:1',
      'Rascunho de A luz do farol',
      async () => {
        flushed++
      },
      () => false,
    )
    let unsaved = true
    registerSchoolFlush(
      'rascunho:2',
      'Rascunho de O farol que decide',
      async () => {
        unsaved = false
      },
      () => unsaved,
    )
    const calls = install(() => Response.json({ ok: true, revoked: true }))
    exit()
    await waitFor(() => expect(has('Tudo salvo, Raio Azul!')).toBe(true))
    expect(flushed).toBe(0)
    expect(has('Rascunho de A luz do farol')).toBe(false)
    expect(has('Rascunho de O farol que decide')).toBe(true)
    expect(calls.map((c) => c.path)).toEqual(['/api/escola/sair'])
  })

  test('o rascunho que continua sem subir aparece como "Não salvou"', async () => {
    registerSchoolFlush(
      'rascunho:1',
      'Rascunho de A luz do farol',
      async () => {},
      () => true,
    )
    const calls = install(() => Response.json({ ok: true, revoked: true }))
    exit()
    await waitFor(() => expect(has('Ainda não está tudo salvo')).toBe(true))
    expect(has('Rascunho de A luz do farol')).toBe(true)
    expect(has('Não salvou')).toBe(true)
    expect(calls).toEqual([])
  })
})
