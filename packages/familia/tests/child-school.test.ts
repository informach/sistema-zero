import { describe, expect, test } from 'bun:test'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  activeSinceLine,
  activityState,
  activityTitle,
  enrollmentLine,
  schoolZappyParentLine,
  teacherLine,
} from '../src/lib/child-school'
import {
  birthDateIso,
  maskBirthDate,
  orderProfileOptions,
  ticketCodeFromHash,
} from '../src/lib/school-ticket'
import {
  createChildSchoolRoutes,
  parseChildSchoolThreads,
  readChildrenSchools,
} from '../src/server/child-school'

/**
 * A escola do filho no Família (lote F, F4, F5 e F7): as leituras do serviço das escolas passam pela
 * forma do core (fora dela, 502; nunca uma lista vazia inventada), 404 de outra família passa como
 * 404, e as frases da tela dizem só o que o sistema sabe.
 */
const child = '44444444-aaaa-4444-8444-444444444444'
const activity = {
  activityId: '3f0d0a62-4b8e-4b8f-9a0e-1f5a6d7c8b9a',
  title: 'A luz do farol',
  parentTitle: 'A Chave do Farol',
  kind: 'jornada_aula' as const,
  number: 3,
  status: 'ativa' as const,
  dueAt: '2027-03-17T03:00:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  receivedAt: '2027-03-02T13:00:00.000Z',
  endedAt: null,
}
const enrollment = {
  institutionName: 'Escola Ipê Amarelo',
  unitName: null,
  className: '5º ano B',
  grade: 'ef5',
  teacherNames: ['Paula Ribeiro'],
  activeSince: '2027-02-02T13:00:00.000Z',
  activities: [activity],
}

function fetcher(replies: Record<string, GatewayResponse<unknown>>) {
  const asked: string[] = []
  const fetch = async <T>(path: string) => {
    asked.push(path)
    return (replies[path] ?? { status: 404, body: null }) as GatewayResponse<T>
  }
  return { fetch, asked }
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

describe('as rotas da escola do filho', () => {
  test('a escola: a forma do core passa; torta, 502; outra família, 404; id torto não sai daqui', async () => {
    const path = `/institutions/family/children/${child}/school`
    const ok = fetcher({ [path]: { status: 200, body: { school: { enrollments: [enrollment] } } } })
    const res = await createChildSchoolRoutes({ gatewayFetch: ok.fetch }).school.GET(
      new Request('https://familia.test'),
      ctx(child.toUpperCase()),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(((await res.json()) as { school: unknown }).school).toEqual({
      enrollments: [enrollment],
    })
    expect(ok.asked).toEqual([path])

    const torta = fetcher({ [path]: { status: 200, body: { school: { enrollments: [{}] } } } })
    expect(
      (
        await createChildSchoolRoutes({ gatewayFetch: torta.fetch }).school.GET(
          new Request('https://familia.test'),
          ctx(child),
        )
      ).status,
    ).toBe(502)
    const outra = fetcher({
      [path]: { status: 404, body: { error: { code: 'X', message: 'pilha' } } },
    })
    const recusada = await createChildSchoolRoutes({ gatewayFetch: outra.fetch }).school.GET(
      new Request('https://familia.test'),
      ctx(child),
    )
    expect(recusada.status).toBe(404)
    expect(JSON.stringify(await recusada.json()).includes('pilha')).toBe(false)
    const fora = fetcher({ [path]: { status: 502, body: null } })
    expect(
      (
        await createChildSchoolRoutes({ gatewayFetch: fora.fetch }).school.GET(
          new Request('https://familia.test'),
          ctx(child),
        )
      ).status,
    ).toBe(503)
    const nada = fetcher({})
    expect(
      (
        await createChildSchoolRoutes({ gatewayFetch: nada.fetch }).school.GET(
          new Request('https://familia.test'),
          ctx('../outra-coisa'),
        )
      ).status,
    ).toBe(404)
    expect(nada.asked).toEqual([])
  })

  test('os recados: só leitura, cada recado na forma; o resto do corpo do serviço não passa', async () => {
    const path = `/institutions/family/children/${child}/school-messages`
    const message = {
      id: 'm1',
      author: 'professor',
      kind: 'recado',
      authorName: 'Paula Ribeiro',
      body: 'Testa sem a chave.',
      createdAt: '2027-03-09T14:02:00.000Z',
      readAt: null,
      outro: 'nao-passa',
    }
    const thread = {
      institutionName: 'Escola Ipê Amarelo',
      className: '5º ano B',
      activityId: activity.activityId,
      activityTitle: 'A luz do farol',
      messages: [message],
    }
    const ok = fetcher({ [path]: { status: 200, body: { threads: [thread] } } })
    const res = await createChildSchoolRoutes({ gatewayFetch: ok.fetch }).messages.GET(
      new Request('https://familia.test'),
      ctx(child),
    )
    expect(res.status).toBe(200)
    const { threads } = (await res.json()) as { threads: { messages: Record<string, unknown>[] }[] }
    expect(threads[0]?.messages[0]).toEqual({
      id: 'm1',
      author: 'professor',
      kind: 'recado',
      authorName: 'Paula Ribeiro',
      body: 'Testa sem a chave.',
      createdAt: '2027-03-09T14:02:00.000Z',
      readAt: null,
    })
    expect(parseChildSchoolThreads({ threads: [{ ...thread, messages: [{ id: 1 }] }] })).toBeNull()
  })

  test('a leitura do servidor: sem leitura é null por filho (nunca "sem escola")', async () => {
    const a = '11111111-aaaa-4111-8111-111111111111'
    const reads = await readChildrenSchools(
      fetcher({
        [`/institutions/family/children/${a}/school`]: {
          status: 200,
          body: { school: { enrollments: [] } },
        },
      }).fetch,
      [a, child],
    )
    expect(reads).toEqual({ [a]: { enrollments: [] }, [child]: null })
  })
})

describe('as frases da escola do filho', () => {
  test('o cabeçalho, quem dá aula e desde quando (o ano só quando não é o de agora)', () => {
    const now = new Date('2027-03-10T12:00:00.000Z')
    expect(teacherLine(['Paula Ribeiro'])).toBe('professora Paula')
    expect(teacherLine(['Paula Ribeiro', 'Ana Souza', 'Marta Lima'])).toBe(
      'professoras Paula, Ana e Marta',
    )
    expect(teacherLine([])).toBeNull()
    expect(activeSinceLine('2027-02-02T13:00:00.000Z', now)).toBe(
      'matrícula ativa desde 2 de fevereiro',
    )
    expect(activeSinceLine('2026-11-20T13:00:00.000Z', now)).toBe(
      'matrícula ativa desde 20 de novembro de 2026',
    )
    expect(enrollmentLine(enrollment as never, now)).toBe(
      'Escola Ipê Amarelo · 5º ano B · professora Paula · matrícula ativa desde 2 de fevereiro',
    )
  })

  test('a atividade em texto: aberta com prazo e casa, encerrada com a data', () => {
    expect(activityTitle(activity)).toBe('A Chave do Farol · aula 3: A luz do farol')
    expect(activityState(activity)).toEqual({
      label: 'Aberta',
      tone: 'run',
      detail: 'Até 16/03 · pode continuar em casa',
    })
    expect(
      activityState({
        ...activity,
        status: 'encerrada',
        endedAt: '2027-02-27T18:00:00.000Z',
        mayContinueAtHome: false,
      }),
    ).toEqual({ label: 'Encerrada', tone: 'done', detail: 'Encerrada em 27/02' })
    expect(
      activityTitle({
        ...activity,
        kind: 'biblioteca_atividade',
        number: null,
        title: 'Pizzaria das frações',
        parentTitle: 'Biblioteca Escolar',
      }),
    ).toBe('Biblioteca Escolar · Pizzaria das frações')
  })

  test('quem desligou o Zappy, dito aos pais, sem travessão', () => {
    for (const reason of ['faixa', 'aula', 'turma', 'indisponivel', null] as const) {
      const line = schoolZappyParentLine(reason, 'Theo')
      expect(line.includes('—')).toBe(false)
      expect(line.length).toBeGreaterThan(20)
    }
    expect(schoolZappyParentLine('faixa', 'Theo')).toContain('Na faixa de Theo')
  })

  test('o bilhete no navegador: o código do QR, a data digitada e a ordem dos perfis', () => {
    expect(ticketCodeFromHash('#codigo=t4hx9rz2')).toBe('T4HX-9RZ2')
    expect(ticketCodeFromHash('#codigo=T4HX-9RZ2&x=1')).toBe('T4HX-9RZ2')
    expect(ticketCodeFromHash('#codigo=errado')).toBeNull()
    expect(ticketCodeFromHash('')).toBeNull()
    expect(maskBirthDate('14032016')).toBe('14/03/2016')
    expect(maskBirthDate('14/0')).toBe('14/0')
    expect(birthDateIso('14/03/2016')).toBe('2016-03-14')
    expect(birthDateIso('30/02/2016')).toBeNull()
    const options = orderProfileOptions(
      [
        { id: 'a', name: 'Sofia', nickname: null, age: 9, birthDate: '2017-05-01' },
        { id: 'b', name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' },
      ],
      '2016-03-14',
    )
    expect(options.map((o) => [o.id, o.sameBirthDate])).toEqual([
      ['b', true],
      ['a', false],
    ])
  })
})
