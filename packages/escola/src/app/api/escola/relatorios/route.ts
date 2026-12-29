import { reportCsv, reportFileName } from '@/lib/school-report'
import { loadSchoolReport, readPeriod } from '@/server/report'
import { buildReportPdf } from '@/server/report-pdf'
import { errorResponse, escolaCaller, gatewayCall, isUuid, NO_STORE } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Revisão da A2: a recusa do serviço volta com o próprio status e a frase dela (a tela baixa com
 * `fetch` e mostra a frase); só o resto vira o 502 de "não saiu agora".
 */
const REFUSALS: Record<number, { code: string; message: string }> = {
  401: {
    code: 'UNAUTHORIZED',
    message: 'A sua sessão terminou. Entre de novo no Escola para baixar o relatório.',
  },
  403: {
    code: 'FORBIDDEN',
    message:
      'Os relatórios são da gestão e da coordenação desta escola. Se você ainda faz parte da equipe, entre de novo no Escola.',
  },
  404: {
    code: 'SCHOOL_NOT_FOUND',
    message:
      'A escola ou a turma não foi encontrada. Recarregue a página e escolha a turma de novo.',
  },
}

/**
 * G12: o relatório da turma para baixar, como planilha (`formato=csv`) ou PDF (`formato=pdf`), com
 * `turma`, `de` e `ate` (dias `AAAA-MM-DD`). Gestão e coordenação.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const classId = url.searchParams.get('turma')
  const period = readPeriod(url.searchParams.get('de'), url.searchParams.get('ate'))
  const format = url.searchParams.get('formato')
  if (!isUuid(classId) || !period || (format !== 'csv' && format !== 'pdf'))
    return errorResponse('INVALID_INPUT', 'Escolha a turma e um período de até 400 dias.', 400)
  const caller = await escolaCaller(['gestao', 'coordenacao'])
  if (caller instanceof Response) return caller
  const read = await loadSchoolReport(gatewayCall, caller.institutionId, {
    classId: classId.toLowerCase(),
    ...period,
  })
  if (!read.ok) {
    if (read.reason === 'turma')
      return errorResponse('SCHOOL_NOT_FOUND', 'Esta turma não é desta escola.', 404)
    const refusal = REFUSALS[read.status]
    return refusal
      ? errorResponse(refusal.code, refusal.message, read.status)
      : errorResponse(
          'UPSTREAM_ERROR',
          'O relatório não saiu agora. Tente de novo em instantes.',
          502,
        )
  }
  const name = reportFileName(read.report)
  if (format === 'csv')
    return new Response(reportCsv(read.report), {
      headers: {
        ...NO_STORE,
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="${name}.csv"`,
      },
    })
  const pdf = await buildReportPdf(read.report)
  return new Response(new Uint8Array(pdf), {
    headers: {
      ...NO_STORE,
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="${name}.pdf"`,
    },
  })
}
