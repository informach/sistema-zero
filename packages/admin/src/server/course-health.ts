import 'server-only'
import { courseHealthViewSchema } from '@sistemazero/core/course-health'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)

/** Saúde do curso (melhoria do admin, Lote 11): a leitura passa pelo contrato estrito do core. */
export async function getCourseHealth(courseId: string): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(courseId))
    return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } } }
  const result = await gatewayFetch(`/members/admin/course-health/${courseId}`)
  if (result.status >= 400) return result
  const parsed = courseHealthViewSchema.safeParse(result.body)
  return parsed.success
    ? { status: result.status, body: parsed.data }
    : {
        status: 502,
        body: {
          error: {
            code: 'UPSTREAM_CONTRACT',
            message: 'A resposta da Saúde do curso veio fora do contrato.',
          },
        },
      }
}
