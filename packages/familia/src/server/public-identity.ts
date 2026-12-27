import 'server-only'
import {
  type AdultPublicIdentityView,
  AdultPublicIdentityViewSchema,
} from '@sistemazero/core/family-membership'
import { cache } from 'react'
import { shell } from '@/server/shell-context'

/**
 * O apelido público e a resposta das boas-vindas da conta logada (Auth, `GET
 * /auth/me/public-identity`). Somente leitura e sem esperar muito: com o Auth fora, `null`, e quem
 * chama segue sem decidir nada por ele (o layout não manda para as boas-vindas, o Início não
 * esconde nada).
 */
async function readPublicIdentity(): Promise<AdultPublicIdentityView | null> {
  const result = await shell.gateway
    .gatewayFetchReadonly<unknown>('/auth/me/public-identity', {
      signal: AbortSignal.timeout(2500),
    })
    .catch(() => null)
  if (result?.status !== 200) return null
  const parsed = AdultPublicIdentityViewSchema.safeParse(result.body)
  return parsed.success ? parsed.data : null
}

// Layout e Início sem filhos leem a mesma identidade. React descarta o resultado ao fim
// da requisição, inclusive quando o Auth falha. Não compartilhar dados entre contas.
export const readPublicIdentityReadonly = cache(readPublicIdentity)
