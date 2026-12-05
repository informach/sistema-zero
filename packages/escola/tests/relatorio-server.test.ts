import { describe, expect, mock, test } from 'bun:test'

/** A2, G12: a leitura do relatório pelo espaço da escola e pelo Members (dublê da borda). */
mock.module('server-only', () => ({}))
mock.module('@/server/shell', () => ({ shell: {} }))
mock.module('../src/server/shell', () => ({ shell: {} }))
const { loadSchoolReport, readPeriod } = await import('../src/server/report')
const data = await import('./fixtures/escola-data')

const BASE = `/institutions/space/${data.ESCOLA}/school`

function fetcherWith(over: Record<string, { status: number; body: unknown }> = {}) {
  const calls: Array<{ path: string; opts?: Record<string, unknown> }> = []
  const fetcher = async (path: string, opts?: Record<string, unknown>) => {
    calls.push({ path, opts })
    const query = (opts?.query ?? {}) as Record<string, unknown>
    const key = `${path}${query.state ? `?${query.state}` : ''}`
    if (over[key]) return over[key]
    if (path === BASE)
      return { status: 200, body: { school: { institution: { name: 'Escola Ipê Amarelo' } } } }
    if (path === `${BASE}/classes`) return { status: 200, body: { classes: data.classes } }
    if (key === `${BASE}/activities?abertas`)
      return { status: 200, body: { items: data.activities, nextCursor: null } }
    if (key === `${BASE}/activities?encerradas`)
      return { status: 200, body: { items: [], nextCursor: null } }
    if (path.endsWith('/results'))
      return {
        status: 200,
        body: {
          rows: [
            { enrollmentId: 'a', progress: 'concluiu' },
            { enrollmentId: 'b', progress: 'nao_comecou' },
          ],
          nextCursor: null,
          progressUnavailable: false,
        },
      }
    if (path === '/members/school/curriculum-refs')
      return {
        status: 200,
        body: {
          lessons: [
            {
              lessonId: data.activities[0]?.content.id,
              refs: [{ code: 'EF04CO01', text: 'Sequências.', position: 0 }],
            },
          ],
        },
      }
    return { status: 404, body: null }
  }
  return { fetcher: fetcher as never, calls }
}

describe('A2: o relatório da turma no servidor', () => {
  test('lê as atividades do período, o resultado de cada uma e a BNCC das aulas', async () => {
    const { fetcher, calls } = fetcherWith()
    const read = await loadSchoolReport(fetcher, data.ESCOLA, {
      classId: data.T4A,
      from: '2027-03-01',
      to: '2027-03-10',
    })
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.report).toMatchObject({ className: '4º A', students: 24, withRecord: 1 })
    expect(read.report.refs.map((r) => `${r.code}:${r.withRecord}`)).toEqual(['EF04CO01:1'])
    expect(calls.find((c) => c.path === '/members/school/curriculum-refs')?.opts).toEqual({
      method: 'POST',
      body: { lessonIds: [data.activities[0]?.content.id] },
    })
  })

  test('fora do período não entra; turma de outra escola é recusada; serviço fora é erro', async () => {
    const fora = await loadSchoolReport(fetcherWith().fetcher, data.ESCOLA, {
      classId: data.T4A,
      from: '2027-01-01',
      to: '2027-01-31',
    })
    expect(fora.ok && fora.report.activities.length).toBe(0)
    const outra = await loadSchoolReport(fetcherWith().fetcher, data.ESCOLA, {
      classId: '99999999-9999-4999-8999-999999999999',
      from: '2027-01-01',
      to: '2027-12-31',
    })
    expect(outra).toEqual({ ok: false, reason: 'turma', status: 404 })
    const caiu = await loadSchoolReport(
      fetcherWith({ [`${BASE}/classes`]: { status: 503, body: null } }).fetcher,
      data.ESCOLA,
      { classId: data.T4A, from: '2027-01-01', to: '2027-12-31' },
    )
    expect(caiu).toMatchObject({ ok: false, reason: 'servico' })
    const semBncc = await loadSchoolReport(
      fetcherWith({ '/members/school/curriculum-refs': { status: 503, body: null } }).fetcher,
      data.ESCOLA,
      { classId: data.T4A, from: '2027-03-01', to: '2027-03-10' },
    )
    expect(semBncc.ok && semBncc.report.refsUnavailable).toBe(true)
  })

  test('o período pedido: dias que existem, em ordem, até 400 dias', () => {
    expect(readPeriod('2027-02-01', '2027-03-12')).toEqual({ from: '2027-02-01', to: '2027-03-12' })
    expect(readPeriod('2027-02-31', '2027-03-12')).toBeNull()
    expect(readPeriod('2027-03-12', '2027-02-01')).toBeNull()
    expect(readPeriod('2025-01-01', '2027-01-01')).toBeNull()
    expect(readPeriod(null, '2027-01-01')).toBeNull()
  })
})
