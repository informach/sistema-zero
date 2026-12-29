import 'server-only'
import {
  PensaBoardListSchema,
  type PensaProjectListItem,
  PensaProjectListSchema,
} from '@sistemazero/core/pensa'
import type { z } from 'zod'
import type { GatewayModule } from './gateway'

export type PensaBoardListReadonly = z.infer<typeof PensaBoardListSchema>

/**
 * Mesa da família, lote 5: as leituras do Pensa para Server Components (sem refresh de sessão),
 * as mesmas rotas do `pensa-client.ts`. O Criar do Família mostra "N planos · Último: …" com elas.
 * A resposta passa pelo contrato do Core; status diferente de 200 (a rede fora vira 503 no gateway)
 * ou corpo fora do contrato = `null` (a tela só não mostra o resumo).
 */
export function createPensaReadonlyClient(
  gw: Pick<GatewayModule, 'gatewayFetchReadonly'>,
  audience: 'kids' | 'adult' = 'kids',
) {
  const base = `/members/${audience === 'adult' ? 'adult/' : ''}pensa`
  return {
    async listPensaProjectsReadonly(): Promise<PensaProjectListItem[] | null> {
      const res = await gw.gatewayFetchReadonly(`${base}/projects`, {
        query: { status: 'active' },
      })
      if (res.status !== 200) return null
      const parsed = PensaProjectListSchema.safeParse(res.body)
      return parsed.success ? parsed.data : null
    },
    async listPensaBoardsReadonly(): Promise<PensaBoardListReadonly | null> {
      const res = await gw.gatewayFetchReadonly(`${base}/boards`)
      if (res.status !== 200) return null
      const parsed = PensaBoardListSchema.safeParse(res.body)
      return parsed.success ? parsed.data : null
    },
  }
}
