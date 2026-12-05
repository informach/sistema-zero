import { reportCsv, reportFileName } from '@/lib/school-report'
import { loadSchoolReport, readPeriod } from '@/server/report'
import { buildReportPdf } from '@/server/report-pdf'
import { errorResponse, escolaCaller, gatewayCall, isUuid, NO_STORE } from '@/server/space-bff'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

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
  if (!read.ok)
    return read.reason === 'turma'
      ? errorResponse('SCHOOL_NOT_FOUND', 'Esta turma não é desta escola.', 404)
      : errorResponse(
          'UPSTREAM_ERROR',
          'O relatório não saiu agora. Tente de novo em instantes.',
          502,
        )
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
