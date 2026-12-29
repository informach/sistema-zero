import { sessionRaw } from '@/server/raw-gateway'
import { errorResponse, escolaCaller, isUuid, NO_STORE, schoolPath } from '@/server/space-bff'

export const dynamic = 'force-dynamic'

/**
 * G7: a planilha das turmas do ano letivo (CSV), como o serviço das escolas gera
 * (`GET …/school/years/:yearId/export`, com a fórmula neutralizada). Gestão e coordenação.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!isUuid(id)) return errorResponse('NOT_FOUND', 'Página não encontrada.', 404)
  const caller = await escolaCaller(['gestao', 'coordenacao'])
  if (caller instanceof Response) return caller
  const res = await sessionRaw(schoolPath(caller, `/years/${id.toLowerCase()}/export`))
  if (res.status !== 200 || !(res.headers.get('content-type') ?? '').includes('text/csv'))
    return errorResponse(
      'EXPORT_UNAVAILABLE',
      'A planilha das turmas não saiu agora. Tente de novo em alguns instantes.',
      res.status === 200 ? 502 : res.status,
    )
  const disposition = res.headers.get('content-disposition')
  return new Response(await res.text(), {
    status: 200,
    headers: {
      ...NO_STORE,
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition':
        disposition && /^attachment; filename="[\w.-]{1,120}"$/.test(disposition)
          ? disposition
          : 'attachment; filename="turmas.csv"',
    },
  })
}
