import 'server-only'
import type { InstitutionSpaceSummaryView } from '@sistemazero/core/institutions'
import { isUuid } from '@sistemazero/member-shell/lib/institution-space'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { shell } from './shell'

/**
 * A leitura da instituição da área (lote 19), uma vez por render: a moldura
 * (`instituicao/[institutionId]/layout.tsx`) e a página pedem a mesma vista, e o `cache` do React
 * junta as duas numa ida só à borda.
 */
export const readAreaSpace = cache((institutionId: string) =>
  shell.institutionSpace.readSpace(institutionId),
)

/**
 * A instituição de uma página da área. Id que não é uuid = 404. Sem a vista (recusa, falha), `null`:
 * quem mostra a frase é a moldura, e a página não desenha nada.
 */
export async function areaPageSpace(
  params: Promise<{ institutionId: string }>,
): Promise<InstitutionSpaceSummaryView | null> {
  const { institutionId } = await params
  if (!isUuid(institutionId)) notFound()
  const read = await readAreaSpace(institutionId)
  return read.kind === 'ok' ? read.value : null
}
