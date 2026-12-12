import 'server-only'
import {
  type AdultPublicIdentityView,
  AdultPublicIdentityViewSchema,
} from '@sistemazero/core/family-membership'
import { shell } from '@/server/shell-context'

/**
 * O apelido público e a resposta das boas-vindas da conta logada (Auth, `GET
 * /auth/me/public-identity`). Somente leitura e sem esperar muito: com o Auth fora, `null`, e quem
 * chama segue sem decidir nada por ele (o layout não manda para as boas-vindas, o Início não
 * esconde nada).
 */
export async function readPublicIdentityReadonly(): Promise<AdultPublicIdentityView | null> {
  const result = await shell.gateway
    .gatewayFetchReadonly<unknown>('/auth/me/public-identity', {
      learningScope: 'account',
      signal: AbortSignal.timeout(2500),
    })
    .catch(() => null)
  if (result?.status !== 200) return null
  const parsed = AdultPublicIdentityViewSchema.safeParse(result.body)
  return parsed.success ? parsed.data : null
}
