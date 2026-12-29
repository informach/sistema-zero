import 'server-only'
import { type AgeBandsCatalog, AgeBandsCatalogSchema } from '@sistemazero/core/band-authoring'
import { cache } from 'react'
import { shell } from './shell-context'

/**
 * Trilhas por faixa (U3): as faixas como a autoria editou (o nome, a cor e as idades), a mesma
 * leitura do Kids e do Família (`GET /members/age-bands`, qualquer conta ativa, sem dado de pessoa).
 * Sem a leitura (`null`), as telas usam os padrões do core: a página nunca fica sem nome.
 */
export const readBandCatalog = cache(async (): Promise<AgeBandsCatalog | null> => {
  try {
    const res = await shell.gateway.gatewayFetchReadonly<unknown>('/members/age-bands')
    if (res.status !== 200) return null
    const parsed = AgeBandsCatalogSchema.safeParse(res.body)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
})
