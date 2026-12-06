import 'server-only'
import type { SchoolUnitView } from '@sistemazero/core/institutions'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { type BadgePrintItem, buildPrintPdf, type TicketPrintItem } from './print-pdf'
import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isRecord,
  isUuid,
  NO_STORE,
  readBody,
  relay,
  schoolPath,
} from './space-bff'

/**
 * G10: os bilhetes e os crachás da turma, emitidos e impressos no mesmo pedido. O serviço das
 * escolas emite (cada um troca o anterior do aluno) e devolve os códigos só nesta resposta; o PDF
 * sai daqui direto para o navegador, e nada com código fica guardado no app.
 *
 * Revisão da A2: tudo o que pode recusar vem antes de emitir; as duas emissões correm juntas com um
 * prazo só (`PRINT_ISSUE_BUDGET_MS`, dentro do `maxDuration` da rota); o PDF fica pronto inteiro
 * antes da resposta; e a falha depois de emitir diz que os códigos foram trocados e que é preciso
 * imprimir de novo.
 */

interface TicketRow {
  outcome?: string
  studentName?: string
  className?: string
  code?: string | null
  expiresAt?: string | null
}
interface BadgeRow {
  outcome?: string
  className?: string
  nickname?: string | null
  code?: string | null
  qr?: string | null
  validThrough?: string | null
}

/** O resumo que volta no cabeçalho `x-escola-impressos` (só as contagens, nunca um código). */
export interface PrintSummary {
  tickets: { issued: number; redeemed: number; noProfile: number; failed: boolean } | null
  badges: { issued: number; noProfile: number; failed: boolean } | null
}

export interface PrintRequest {
  classId: string
  tickets: boolean
  badges: boolean
  enrollmentIds?: string[]
}

export function parsePrintRequest(raw: unknown): PrintRequest | null {
  if (!isRecord(raw) || !isUuid(raw.classId)) return null
  const tickets = raw.tickets === true
  const badges = raw.badges === true
  if (!tickets && !badges) return null
  let enrollmentIds: string[] | undefined
  if (raw.enrollmentIds !== undefined) {
    if (
      !Array.isArray(raw.enrollmentIds) ||
      raw.enrollmentIds.length === 0 ||
      raw.enrollmentIds.length > 40 ||
      !raw.enrollmentIds.every(isUuid)
    )
      return null
    enrollmentIds = [...new Set(raw.enrollmentIds.map((id) => id.toLowerCase()))]
  }
  return {
    classId: raw.classId.toLowerCase(),
    tickets,
    badges,
    ...(enrollmentIds ? { enrollmentIds } : {}),
  }
}

/**
 * A base do Família no QR do bilhete (env `FAMILIA_URL`, a URL pública do Família, que tem o
 * `/bilhete` desde o lote F). Declarada no `escola` em `.railway/variables.ts`, entra na ativação;
 * torta ou ausente, o bilhete sai sem QR e diz o caminho da Conta no app (`lib/ticket-copy.ts`).
 */
export function familiaUrl(): string | null {
  const raw = process.env.FAMILIA_URL?.trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

function slug(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'turma'
  )
}

/**
 * O teto das duas emissões juntas (bilhetes e crachás correm ao mesmo tempo). A rota tem
 * `maxDuration = 60`: a emissão fica com 40 s, e o PDF (até 80 QR, poucos segundos) com o resto.
 */
export const PRINT_ISSUE_BUDGET_MS = 40_000

/** A emissão passou do prazo: o serviço pode ter trocado os códigos sem que o PDF os receba. */
const PRINT_TIMEOUT_MESSAGE =
  'A emissão demorou demais e os códigos podem ter sido trocados. Imprima de novo para gerar códigos novos.'

/** Os códigos foram emitidos (os anteriores deixaram de valer), mas o PDF não saiu. */
const PRINT_FAILED_MESSAGE =
  'Os códigos foram trocados, mas o PDF não ficou pronto. Imprima de novo para gerar códigos novos. Os bilhetes e crachás impressos antes não valem mais.'

export interface PrintOptions {
  /** O teto das emissões (o teste encurta). */
  issueBudgetMs?: number
  /** Quem monta o PDF (o teste troca para provar a falha depois de emitir). */
  buildPdf?: typeof buildPrintPdf
}

interface Issued<T> {
  result: GatewayResponse<T>
  /** A resposta chegou depois do prazo (a chamada foi cortada). */
  late: boolean
}

export async function handlePrint(request: Request, options: PrintOptions = {}): Promise<Response> {
  const budget = options.issueBudgetMs ?? PRINT_ISSUE_BUDGET_MS
  const buildPdf = options.buildPdf ?? buildPrintPdf
  // 1. Tudo o que pode recusar vem antes de emitir: quem pede, o pedido e a escola.
  const caller = await escolaCaller(['gestao', 'coordenacao'])
  if (caller instanceof Response) return caller
  const read = await readBody(request, 8 * 1024)
  if (!read.ok) return read.response
  const input = parsePrintRequest(read.body)
  if (!input)
    return errorResponse(
      'INVALID_INPUT',
      'Escolha a turma e o que imprimir: bilhetes, crachás ou os dois.',
      400,
    )

  const unit = await gatewayCall<{ school?: SchoolUnitView }>(schoolPath(caller))
  const schoolName = unit.status === 200 ? unit.body?.school?.institution.name : undefined
  if (!schoolName) return relay(unit.status === 200 ? { status: 502, body: null } : unit)
  const familia = familiaUrl()

  // 2. As emissões, juntas e com um prazo só. Cada uma troca o código anterior de cada aluno.
  const body = input.enrollmentIds ? { enrollmentIds: input.enrollmentIds } : {}
  const classPath = schoolPath(caller, `/classes/${input.classId}`)
  const deadline = AbortSignal.timeout(budget)
  const issue = async <T>(what: 'tickets' | 'badges'): Promise<Issued<T>> => {
    try {
      const result = await gatewayCall<T>(`${classPath}/${what}`, {
        method: 'POST',
        body,
        timeoutMs: budget,
        signal: deadline,
      })
      return { result, late: deadline.aborted && result.status !== 200 }
    } catch {
      return { result: { status: 503, body: null as T }, late: deadline.aborted }
    }
  }
  const [ticketIssue, badgeIssue] = await Promise.all([
    input.tickets ? issue<{ tickets?: TicketRow[] }>('tickets') : null,
    input.badges ? issue<{ badges?: BadgeRow[] }>('badges') : null,
  ])

  // 3. Daqui em diante os códigos já foram trocados: qualquer falha diz para imprimir de novo.
  try {
    return await printIssued({
      input,
      schoolName,
      familia,
      ticketIssue,
      badgeIssue,
      buildPdf,
    })
  } catch {
    // Sem detalhe no log: a mensagem de um erro do PDF pode carregar o texto de um bilhete.
    console.error('escola.impressos: o PDF não saiu depois da emissão')
    return errorResponse('PRINT_FAILED', PRINT_FAILED_MESSAGE, 500)
  }
}

async function printIssued({
  input,
  schoolName,
  familia,
  ticketIssue,
  badgeIssue,
  buildPdf,
}: {
  input: PrintRequest
  schoolName: string
  familia: string | null
  ticketIssue: Issued<{ tickets?: TicketRow[] }> | null
  badgeIssue: Issued<{ badges?: BadgeRow[] }> | null
  buildPdf: typeof buildPrintPdf
}): Promise<Response> {
  const summary: PrintSummary = { tickets: null, badges: null }
  const tickets: TicketPrintItem[] = []
  const badges: BadgePrintItem[] = []
  let firstRefusal: Response | null = null
  let className = ''

  if (ticketIssue) {
    const { result } = ticketIssue
    const rows =
      result.status === 200 && Array.isArray(result.body?.tickets) ? result.body.tickets : null
    if (!rows) {
      firstRefusal = relay(result)
      summary.tickets = { issued: 0, redeemed: 0, noProfile: 0, failed: true }
    } else {
      summary.tickets = { issued: 0, redeemed: 0, noProfile: 0, failed: false }
      for (const row of rows) {
        className ||= row.className ?? ''
        if (row.outcome === 'issued' && row.code && row.expiresAt && row.studentName) {
          summary.tickets.issued += 1
          tickets.push({
            studentName: row.studentName,
            className: row.className ?? '',
            code: row.code,
            expiresAt: row.expiresAt,
          })
        } else if (row.outcome === 'redeemed') summary.tickets.redeemed += 1
        else summary.tickets.noProfile += 1
      }
    }
  }
  if (badgeIssue) {
    const { result } = badgeIssue
    const rows =
      result.status === 200 && Array.isArray(result.body?.badges) ? result.body.badges : null
    if (!rows) {
      firstRefusal ??= relay(result)
      summary.badges = { issued: 0, noProfile: 0, failed: true }
    } else {
      summary.badges = { issued: 0, noProfile: 0, failed: false }
      for (const row of rows) {
        className ||= row.className ?? ''
        if (row.outcome === 'issued' && row.code && row.qr && row.nickname && row.validThrough) {
          summary.badges.issued += 1
          badges.push({
            nickname: row.nickname,
            className: row.className ?? '',
            code: row.code,
            qr: row.qr,
            validThrough: row.validThrough,
          })
        } else summary.badges.noProfile += 1
      }
    }
  }

  if (tickets.length === 0 && badges.length === 0) {
    if (ticketIssue?.late || badgeIssue?.late)
      return errorResponse('PRINT_TIMEOUT', PRINT_TIMEOUT_MESSAGE, 504)
    if (firstRefusal) return firstRefusal
    return Response.json(
      {
        error: {
          code: 'NOTHING_TO_PRINT',
          message:
            summary.tickets && summary.tickets.redeemed > 0 && !input.badges
              ? 'Todas as famílias desta turma já fizeram o primeiro acesso. Não há bilhete para imprimir.'
              : 'Não há bilhete nem crachá para imprimir nesta turma. Confira se os alunos estão com o acesso aberto.',
        },
        summary,
      },
      { status: 409, headers: NO_STORE },
    )
  }
  // O PDF fica pronto inteiro antes da resposta: nada sai pela metade.
  const pdf = await buildPdf({ schoolName, familiaUrl: familia, tickets, badges })
  return new Response(new Uint8Array(pdf), {
    status: 200,
    headers: {
      ...NO_STORE,
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="bilhetes-e-crachas-${slug(className)}.pdf"`,
      'x-escola-impressos': JSON.stringify(summary),
    },
  })
}
