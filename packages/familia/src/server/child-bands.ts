import 'server-only'
import { ParentChildBandsSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { cache } from 'react'
import { shell } from '@/server/shell-context'

// A moldura e a visão geral montam listas distintas. A chave usa os IDs individuais,
// na ordem do diretório. React compartilha a leitura somente nesta requisição.
export const readChildBands = cache(async (...ids: string[]) => {
  const bands = await shell.members
    .getChildBandsReadonly(ids)
    .then((response) =>
      response.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null,
    )
    .catch(() => null)
  return new Map(
    bands?.success ? bands.data.bands.map((fact) => [fact.profileId.toLowerCase(), fact.band]) : [],
  )
})
