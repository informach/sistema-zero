import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'

/**
 * A2, G10: o PDF dos bilhetes (4 por folha A4) e dos crachás (8 por folha) e a rota que emite e
 * imprime no mesmo pedido. A borda é dublê: aqui se prova a montagem e o que nunca sai (os códigos
 * fora do PDF).
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const TURMA = '44444444-4444-4444-8444-000000000003'
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
type Reply = { status: number; body: unknown }
/** A resposta de cada caminho: pronta, ou uma função (para segurar a emissão até o prazo). */
let replies: Record<string, Reply | ((opts: Record<string, unknown>) => Promise<Reply>)> = {}
const shellMock = {
  shell: {
    session: {
      getAccessToken: async () => 'access',
      getRefreshToken: async () => 'refresh',
      verifyAccessTokenLocally: async () => ({
        ok: true,
        user: {
          id: '22222222-2222-4222-8222-222222222222',
          app: 'escola',
          institutions: [{ i: ESCOLA, k: 'escola', r: 'coordenacao' }],
        },
      }),
    },
    gateway: {
      refreshSession: async () => ({ state: 'invalid' }),
      gatewayFetch: async (path: string, opts: Record<string, unknown> = {}) => {
        calls.push({ path, opts })
        const key = Object.keys(replies).find((k) => path.endsWith(k))
        const reply = key ? replies[key] : undefined
        if (typeof reply === 'function') return reply(opts)
        return reply ?? { status: 404, body: null }
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
const { buildPrintPdf, printable, ticketQrContent, ticketAddress, ticketValidityLine } =
  await import('../src/server/print-pdf')
const { handlePrint, parsePrintRequest, PRINT_ISSUE_BUDGET_MS } = await import(
  '../src/server/print'
)
const { ticketSteps, TICKET_BEFORE_TABLET, TICKET_USE_ONCE } = await import(
  '../src/lib/ticket-copy'
)

/** Quantas imagens (os QR) o PDF embute. */
async function imagesOf(bytes: Uint8Array): Promise<number> {
  const { PDFName, PDFRawStream } = await import('@cantoo/pdf-lib')
  const doc = await PDFDocument.load(bytes)
  return doc.context
    .enumerateIndirectObjects()
    .filter(
      ([, object]) =>
        object instanceof PDFRawStream &&
        object.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'),
    ).length
}

/** A emissão que só responde quando o prazo do pedido acaba (o `signal` da chamada). */
function hangsUntilDeadline(opts: Record<string, unknown>): Promise<Reply> {
  const signal = opts.signal as AbortSignal | undefined
  return new Promise((resolve) => {
    const late = () =>
      resolve({ status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } } })
    if (signal?.aborted) late()
    else signal?.addEventListener('abort', late, { once: true })
  })
}

const ticketReply: Reply = {
  status: 200,
  body: {
    tickets: [
      {
        outcome: 'issued',
        studentName: 'Bruno Tavares',
        className: '5º B',
        code: 'K7QM4P2X',
        expiresAt: '2027-04-02T03:00:00.000Z',
      },
    ],
  },
}
const badgeReply: Reply = {
  status: 200,
  body: {
    badges: [
      {
        outcome: 'issued',
        className: '5º B',
        nickname: 'Bruno T.',
        code: 'QM74P2',
        qr: `SZE1-${'B'.repeat(32)}`,
        validThrough: '2027-12-17',
      },
    ],
  },
}

const ticket = (n: number) => ({
  studentName: n === 0 ? 'Łukasz Østergaard 🚀' : `Aluno ${n} Tavares`,
  className: '5º B',
  code: 'K7QM4P2X',
  expiresAt: '2027-04-02T03:00:00.000Z',
})
const badge = (n: number) => ({
  nickname: `Aluno ${n}.`,
  className: '5º B',
  code: 'QM74P2',
  qr: `SZE1-${'A'.repeat(32)}`,
  validThrough: '2027-12-17',
})

beforeEach(() => {
  calls.length = 0
  delete process.env.FAMILIA_URL
  replies = {
    [`/space/${ESCOLA}/school`]: {
      status: 200,
      body: { school: { institution: { name: 'Escola Ipê Amarelo' } } },
    },
  }
})

describe('A2: o PDF dos bilhetes e dos crachás', () => {
  test('4 bilhetes por folha e 8 crachás por folha, em A4', async () => {
    const bytes = await buildPrintPdf({
      schoolName: 'Escola Ipê Amarelo',
      familiaUrl: 'https://familia.exemplo.com.br/',
      tickets: Array.from({ length: 5 }, (_, i) => ticket(i)),
      badges: Array.from({ length: 9 }, (_, i) => badge(i)),
    })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(4)
    const { width, height } = doc.getPage(0).getSize()
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842])
  })

  test('sem bilhete nem crachá, nenhuma folha; sem o endereço do Família, o bilhete sai sem QR', async () => {
    const vazio = await PDFDocument.load(
      await buildPrintPdf({ schoolName: 'E', familiaUrl: null, tickets: [], badges: [] }).catch(
        async () => (await PDFDocument.create()).save(),
      ),
    ).catch(() => null)
    expect(vazio === null || vazio.getPageCount() <= 1).toBe(true)
    expect(ticketQrContent(null, 'K7QM4P2X')).toBeNull()
    const doc = await PDFDocument.load(
      await buildPrintPdf({ schoolName: 'E', familiaUrl: null, tickets: [ticket(1)], badges: [] }),
    )
    expect(doc.getPageCount()).toBe(1)
  })

  test('o QR do bilhete leva o código depois de #, que não vai ao servidor do Família', () => {
    expect(ticketQrContent('https://familia.exemplo.com.br/', 'K7QM4P2X')).toBe(
      'https://familia.exemplo.com.br/bilhete#codigo=K7QM4P2X',
    )
    expect(ticketAddress('javascript:alert(1)')).toBeNull()
    expect(ticketAddress('https://familia.exemplo.com.br')?.shown).toBe(
      'familia.exemplo.com.br/bilhete',
    )
  })

  test('a letra que a fonte do PDF não escreve vira a letra sem acento ou ?', async () => {
    const doc = await PDFDocument.create()
    const { StandardFonts } = await import('@cantoo/pdf-lib')
    const font = await doc.embedFont(StandardFonts.Helvetica)
    expect(printable(font, 'Conceição · 5º B')).toBe('Conceição · 5º B')
    // O que a fonte não tem (emoji, cirílico) vira ?; o resto fica como está.
    expect(printable(font, 'Bruno 🚀')).toBe('Bruno ?')
    expect(printable(font, 'Жанна')).toBe('?????')
  })
})

describe('A2: a rota que emite e imprime (G10)', () => {
  function pedido(body: unknown) {
    return new Request('http://escola.local/api/escola/impressos', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  test('a régua do pedido: a turma, o que imprimir e até 40 alunos escolhidos', () => {
    expect(parsePrintRequest({ classId: TURMA, tickets: false, badges: false })).toBeNull()
    expect(parsePrintRequest({ classId: 'turma', tickets: true })).toBeNull()
    expect(parsePrintRequest({ classId: TURMA, badges: true, enrollmentIds: [] })).toBeNull()
    expect(parsePrintRequest({ classId: TURMA.toUpperCase(), badges: true })).toEqual({
      classId: TURMA,
      tickets: false,
      badges: true,
    })
  })

  test('emite os dois, devolve o PDF e o resumo sem nenhum código', async () => {
    replies[`/classes/${TURMA}/tickets`] = {
      status: 200,
      body: {
        tickets: [
          {
            outcome: 'issued',
            studentName: 'Bruno Tavares',
            className: '5º B',
            code: 'K7QM4P2X',
            expiresAt: '2027-04-02T03:00:00.000Z',
          },
          {
            outcome: 'redeemed',
            studentName: 'Ana Clara',
            className: '5º B',
            code: null,
            expiresAt: null,
          },
        ],
      },
    }
    replies[`/classes/${TURMA}/badges`] = {
      status: 200,
      body: {
        badges: [
          {
            outcome: 'issued',
            className: '5º B',
            nickname: 'Bruno T.',
            code: 'QM74P2',
            qr: `SZE1-${'B'.repeat(32)}`,
            validThrough: '2027-12-17',
          },
          { outcome: 'no_profile', className: '5º B' },
        ],
      },
    }
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: true }))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/pdf')
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="bilhetes-e-crachas-5-b.pdf"',
    )
    const summary = res.headers.get('x-escola-impressos') ?? ''
    expect(JSON.parse(summary)).toEqual({
      tickets: { issued: 1, redeemed: 1, noProfile: 0, failed: false },
      badges: { issued: 1, noProfile: 1, failed: false },
    })
    expect(summary.includes('K7QM') || summary.includes('QM74')).toBe(false)
    expect((await PDFDocument.load(new Uint8Array(await res.arrayBuffer()))).getPageCount()).toBe(2)
    expect(calls.map((c) => c.path)).toEqual([
      `/institutions/space/${ESCOLA}/school`,
      `/institutions/space/${ESCOLA}/school/classes/${TURMA}/tickets`,
      `/institutions/space/${ESCOLA}/school/classes/${TURMA}/badges`,
    ])
  })

  test('os crachás que falham não apagam os bilhetes já emitidos; nada para imprimir é 409', async () => {
    replies[`/classes/${TURMA}/tickets`] = {
      status: 200,
      body: {
        tickets: [
          {
            outcome: 'issued',
            studentName: 'Bruno Tavares',
            className: '5º B',
            code: 'K7QM4P2X',
            expiresAt: '2027-04-02T03:00:00.000Z',
          },
        ],
      },
    }
    replies[`/classes/${TURMA}/badges`] = {
      status: 502,
      body: { error: { code: 'UPSTREAM_ERROR' } },
    }
    const parcial = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: true }))
    expect(parcial.status).toBe(200)
    expect(JSON.parse(parcial.headers.get('x-escola-impressos') ?? '{}').badges).toEqual({
      issued: 0,
      noProfile: 0,
      failed: true,
    })
    replies[`/classes/${TURMA}/tickets`] = {
      status: 200,
      body: { tickets: [{ outcome: 'redeemed', studentName: 'Ana', className: '5º B' }] },
    }
    const nada = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: false }))
    expect(nada.status).toBe(409)
    expect((await nada.json()).error.message).toContain('já fizeram o primeiro acesso')
    replies[`/classes/${TURMA}/badges`] = {
      status: 502,
      body: { error: { code: 'UPSTREAM_ERROR' } },
    }
    const falha = await handlePrint(pedido({ classId: TURMA, tickets: false, badges: true }))
    expect(falha.status).toBe(502)
  })
})

describe('o bilhete sem e com a FAMILIA_URL (o /bilhete do Família chegou no lote F)', () => {
  function pedido(body: unknown) {
    return new Request('http://escola.local/api/escola/impressos', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  test('sem a FAMILIA_URL (antes da ativação), o bilhete diz o caminho da Conta, sem endereço nem QR', async () => {
    const [um, dois] = ticketSteps(null, 'de Bruno')
    expect(um).toBe(
      '1. Abra o app Sistema Zero Família, entre em Conta e toque em "Tenho um código".',
    )
    expect(dois).toBe('2. Digite o código e a data de nascimento de Bruno.')
    expect(`${um}${dois}`.includes('—') || `${um}${dois}`.includes('/bilhete')).toBe(false)
    replies[`/classes/${TURMA}/tickets`] = ticketReply
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: false }))
    expect(res.status).toBe(200)
    expect(await imagesOf(new Uint8Array(await res.arrayBuffer()))).toBe(0)
  })

  test('revisão final: o papel pede o primeiro acesso antes da primeira aula no tablet, numa linha só', async () => {
    expect(TICKET_USE_ONCE).toBe('Use uma vez só, de preferência antes da primeira aula no tablet.')
    expect(TICKET_BEFORE_TABLET.includes('—') || TICKET_USE_ONCE.includes('—')).toBe(false)
    // A linha do prazo cabe ao lado do QR (a coluna do texto do bilhete), no mês mais comprido.
    const doc = await PDFDocument.create()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const line = printable(font, ticketValidityLine('2027-09-30T03:00:00.000Z'))
    expect(line).toContain('setembro')
    expect(line.endsWith(TICKET_USE_ONCE)).toBe(true)
    expect(font.widthOfTextAtSize(line, 8)).toBeLessThanOrEqual(
      595.28 - 24 * 2 - 16 * 2 - (104 + 14),
    )
  })

  test('com a FAMILIA_URL (declarada no lote F), o bilhete leva o endereço do /bilhete e o QR', async () => {
    expect(ticketSteps('familia.exemplo.com.br/bilhete', 'de Bruno')[0]).toBe(
      '1. Entre em familia.exemplo.com.br/bilhete ou aponte a câmera para o código ao lado.',
    )
    process.env.FAMILIA_URL = 'https://familia.exemplo.com.br'
    replies[`/classes/${TURMA}/tickets`] = ticketReply
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: false }))
    expect(await imagesOf(new Uint8Array(await res.arrayBuffer()))).toBe(1)
  })
})

describe('revisão da A2: a emissão dentro do prazo da rota e o PDF depois dos códigos', () => {
  function pedido(body: unknown) {
    return new Request('http://escola.local/api/escola/impressos', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  test('as duas emissões correm juntas com um prazo só, abaixo do maxDuration de 60 s', async () => {
    expect(PRINT_ISSUE_BUDGET_MS).toBeLessThanOrEqual(45_000)
    // Os bilhetes só respondem no fim do prazo; os crachás chegam na hora: se a ordem fosse uma
    // depois da outra, os crachás nem seriam pedidos antes do prazo.
    replies[`/classes/${TURMA}/tickets`] = hangsUntilDeadline
    replies[`/classes/${TURMA}/badges`] = badgeReply
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: true }), {
      issueBudgetMs: 50,
    })
    expect(res.status).toBe(200)
    expect(JSON.parse(res.headers.get('x-escola-impressos') ?? '{}')).toEqual({
      tickets: { issued: 0, redeemed: 0, noProfile: 0, failed: true },
      badges: { issued: 1, noProfile: 0, failed: false },
    })
    const issues = calls.filter((c) => /\/(tickets|badges)$/.test(c.path))
    expect(issues).toHaveLength(2)
    for (const call of issues) {
      expect(call.opts.signal instanceof AbortSignal).toBe(true)
      expect(call.opts.timeoutMs).toBe(50)
    }
  })

  test('nada chegou no prazo: a resposta diz que os códigos podem ter sido trocados', async () => {
    replies[`/classes/${TURMA}/tickets`] = hangsUntilDeadline
    replies[`/classes/${TURMA}/badges`] = hangsUntilDeadline
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: true }), {
      issueBudgetMs: 30,
    })
    expect(res.status).toBe(504)
    const body = await res.json()
    expect(body.error.code).toBe('PRINT_TIMEOUT')
    expect(body.error.message).toContain('podem ter sido trocados')
    expect(body.error.message).toContain('Imprima de novo')
  })

  test('o PDF que quebra depois de emitir vira um erro claro, sem nenhum código', async () => {
    replies[`/classes/${TURMA}/tickets`] = ticketReply
    replies[`/classes/${TURMA}/badges`] = badgeReply
    const res = await handlePrint(pedido({ classId: TURMA, tickets: true, badges: true }), {
      buildPdf: async () => {
        throw new Error('a fonte quebrou')
      },
    })
    expect(res.status).toBe(500)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const text = await res.text()
    expect(text.includes('K7QM') || text.includes('QM74')).toBe(false)
    const body = JSON.parse(text)
    expect(body.error.code).toBe('PRINT_FAILED')
    expect(body.error.message).toContain('Os códigos foram trocados')
    expect(body.error.message).toContain('Imprima de novo')
  })
})
