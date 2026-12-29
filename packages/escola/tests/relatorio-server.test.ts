import { describe, expect, mock, test } from 'bun:test'

/** A2, G12: a leitura do relatório pelo espaço da escola e pelo Members (dublê da borda). */
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => ({ shell: {} }))
mock.module('../src/server/shell-context', () => ({ shell: {} }))
const { loadSchoolReport, readPeriod, REPORT_ACTIVITY_PAGES } = await import('../src/server/report')
const { reportCsv, reportNotice } = await import('../src/lib/school-report')
const { buildReportPdf } = await import('../src/server/report-pdf')
const data = await import('./fixtures/escola-data')

/** O texto escrito no PDF: as páginas descomprimidas e as cadeias hexadecimais (WinAnsi). */
async function pdfText(bytes: Uint8Array): Promise<string> {
  const { inflateSync } = await import('node:zlib')
  const { PDFDocument, PDFRawStream } = await import('@cantoo/pdf-lib')
  const doc = await PDFDocument.load(bytes)
  let out = ''
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue
    let content: string
    try {
      content = inflateSync(object.contents).toString('latin1')
    } catch {
      continue
    }
    for (const match of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g))
      out += `${Buffer.from(match[1] ?? '', 'hex').toString('latin1')}\n`
  }
  return out
}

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

  // Revisão da A2: o serviço devolve as atividades das mais novas para as mais antigas, em páginas.
  // A leitura segue o cursor (com teto), fica com as 30 mais recentes do período e avisa.
  const activity = (n: number) => ({
    ...data.activities[0]!,
    id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(1000 + n).padStart(12, '0')}`,
    // Uma por dia, a partir de 1º de fevereiro.
    openedAt: new Date(Date.UTC(2027, 1, 1 + n, 15)).toISOString(),
  })
  function pagedFetcher(
    pageOf: (cursor: string | undefined) => { items: unknown[]; next: string | null },
  ) {
    const { fetcher: inner, calls } = fetcherWith()
    const fetcher = async (path: string, opts?: Record<string, unknown>) => {
      const query = (opts?.query ?? {}) as Record<string, unknown>
      if (path === `${BASE}/activities` && query.state === 'abertas') {
        calls.push({ path, opts })
        const page = pageOf(query.cursor as string | undefined)
        return { status: 200, body: { items: page.items, nextCursor: page.next } }
      }
      return (inner as (p: string, o?: Record<string, unknown>) => Promise<unknown>)(path, opts)
    }
    return { fetcher: fetcher as never, calls }
  }

  test('revisão da A2: segue o cursor e fica com as 30 atividades mais recentes do período', async () => {
    const all = Array.from({ length: 45 }, (_, n) => activity(n))
    const newestFirst = [...all].reverse()
    const pages: Record<string, { items: unknown[]; next: string | null }> = {
      '': { items: newestFirst.slice(0, 20), next: 'p2' },
      p2: { items: newestFirst.slice(20, 40), next: 'p3' },
      p3: { items: newestFirst.slice(40), next: null },
    }
    const { fetcher, calls } = pagedFetcher((cursor) => pages[cursor ?? ''] as never)
    const read = await loadSchoolReport(fetcher, data.ESCOLA, {
      classId: data.T4A,
      from: '2027-02-01',
      to: '2027-03-31',
    })
    expect(read.ok).toBe(true)
    if (!read.ok) return
    const cursors = calls
      .filter((c) => (c.opts?.query as { state?: string } | undefined)?.state === 'abertas')
      .map((c) => (c.opts?.query as { cursor?: string }).cursor ?? null)
    expect(cursors).toEqual([null, 'p2', 'p3'])
    // As 30 mais recentes (da 16ª à 45ª), na ordem do calendário.
    expect(read.report.activities.map((a) => a.id)).toEqual(all.slice(15).map((a) => a.id))
    expect(read.report.truncated).toBe(true)
    expect(reportNotice(read.report)).toBe('Mostrando as 30 atividades mais recentes do período.')
    expect(reportCsv(read.report)).toContain('Mostrando as 30 atividades mais recentes do período.')
    expect(await pdfText(await buildReportPdf(read.report))).toContain(
      'Mostrando as 30 atividades mais recentes do período.',
    )
  })

  test('revisão da A2: o teto de páginas segura um período sem fim, e o aviso aparece', async () => {
    let n = 0
    const { fetcher, calls } = pagedFetcher(() => ({
      items: Array.from({ length: 5 }, () => activity(n++ % 40)).map((a, i) => ({
        ...a,
        id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(5000 + n * 10 + i).padStart(12, '0')}`,
      })),
      next: 'mais',
    }))
    const read = await loadSchoolReport(fetcher, data.ESCOLA, {
      classId: data.T4A,
      from: '2027-02-01',
      to: '2027-03-31',
    })
    const abertas = calls.filter(
      (c) => (c.opts?.query as { state?: string } | undefined)?.state === 'abertas',
    )
    expect(abertas.length).toBe(REPORT_ACTIVITY_PAGES)
    expect(read.ok && read.report.truncated).toBe(true)
  })

  test('revisão da A2: o período que cabe inteiro não tem aviso', async () => {
    const read = await loadSchoolReport(fetcherWith().fetcher, data.ESCOLA, {
      classId: data.T4A,
      from: '2027-03-01',
      to: '2027-03-10',
    })
    expect(read.ok && read.report.truncated).toBe(false)
    expect(read.ok ? reportNotice(read.report) : 'erro').toBeNull()
  })

  test('o período pedido: dias que existem, em ordem, até 400 dias', () => {
    expect(readPeriod('2027-02-01', '2027-03-12')).toEqual({ from: '2027-02-01', to: '2027-03-12' })
    expect(readPeriod('2027-02-31', '2027-03-12')).toBeNull()
    expect(readPeriod('2027-03-12', '2027-02-01')).toBeNull()
    expect(readPeriod('2025-01-01', '2027-01-01')).toBeNull()
    expect(readPeriod(null, '2027-01-01')).toBeNull()
  })
})
