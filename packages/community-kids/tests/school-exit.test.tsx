import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SchoolExit } from '../src/components/escola/school-exit'
import { SchoolSessionProvider } from '../src/components/escola/school-session'
import { SchoolTabletWatch } from '../src/components/escola/school-tablet-watch'
import {
  SCHOOL_TABLET_IDLE_MS,
  SCHOOL_TABLET_RENEW_EVERY_MS,
  SCHOOL_TABLET_WARN_MS,
  schoolIdleStep,
} from '../src/lib/school-tablet'
import { resetSchoolWork, schoolWorkSnapshot, trackSchoolWork } from '../src/lib/school-tablet-work'

/**
 * Lote K (K6): sair do tablet da escola com o salvamento conferido, e a saída sozinha depois de 10
 * minutos parado. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 */
const SESSAO = '33333333-3333-4333-8333-333333333333'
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
beforeEach(() => resetSchoolWork())
afterEach(() => {
  globalThis.fetch = originalFetch
  resetSchoolWork()
})

function withSession(children: React.ReactNode) {
  return (
    <SchoolSessionProvider
      session={{ sessionId: SESSAO, nickname: 'Raio Azul', idleExpiresAt: '2027-03-09T15:10:00Z' }}
    >
      {children}
    </SchoolSessionProvider>
  )
}
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0

describe('sair do tablet (K6)', () => {
  test('tudo salvo: encerra a sessão, mostra o que ficou guardado e devolve o tablet', async () => {
    trackSchoolWork('aula:1', 'A luz do farol', 'saved')
    trackSchoolWork('recado:1', 'Recado para a professora', 'sent')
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
    trackSchoolWork('recado:1', 'Recado para a professora', 'draft')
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
    trackSchoolWork('recado:1', 'Recado para a professora', 'draft')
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
