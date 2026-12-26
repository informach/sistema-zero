import 'server-only'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { PensaBoardListSchema, type PensaProjectListItem } from '@sistemazero/core/pensa'
import { FERRAMENTAS_DO_ACERVO, PaginaDoAcervo } from '@/lib/acervo-explorador'
import { creationThumb } from '@/lib/creation-thumb'
import type { CriacaoCurta, CriacoesPorFerramenta } from '@/lib/criacoes-por-ferramenta'
import { criacoesDaPagina } from '@/lib/criacoes-por-ferramenta'
import { listOwnCreationIndex } from './own-creation-index'
import { getSession } from './session'
import { shell } from './shell-context'

/**
 * O que está guardado na conta em cada ferramenta e, com o Pensa da faixa, os planos. Cada leitura
 * que falha só tira a parte dela.
 */
export async function getCriacoesPorFerramenta(
  abertas: readonly CreativeToolId[],
  comPlanos: boolean,
): Promise<CriacoesPorFerramenta> {
  const [session, paginas, quadros, planos] = await Promise.all([
    getSession(),
    Promise.all(
      FERRAMENTAS_DO_ACERVO.map(async ({ id, rota }) => {
        const lida = await listOwnCreationIndex(rota, 24).catch(() => null)
        const pagina = PaginaDoAcervo.safeParse(lida?.status === 200 ? lida.body : null)
        return {
          id,
          itens: pagina.success ? criacoesDaPagina(pagina.data) : null,
          cursor: (pagina.success && pagina.data.nextCursor) || null,
        }
      }),
    ),
    shell.gateway
      .gatewayFetchReadonly('/members/pensa/boards', { timeoutMs: 1500 })
      .catch(() => null),
    comPlanos
      ? shell.gateway
          .gatewayFetchReadonly<PensaProjectListItem[]>('/members/pensa/projects', {
            timeoutMs: 1500,
            query: { status: 'active' },
          })
          .catch(() => null)
      : null,
  ])
  const lidos = PensaBoardListSchema.safeParse(quadros?.status === 200 ? quadros.body : null)
  const ideias: CriacaoCurta[] | null = lidos.success
    ? lidos.data.map(({ id, title, thumb }) => ({ id, nome: title, capa: creationThumb(thumb) }))
    : null
  return {
    viewerId: session?.id ?? '',
    partes: [...paginas, { id: 'pensa' as const, itens: ideias, cursor: null }].map((parte) => ({
      ...parte,
      abre: abertas.includes(parte.id),
    })),
    planos: !comPlanos
      ? undefined
      : planos?.status === 200 && planos.body
        ? planos.body.slice(0, 4).map(({ project, completedMissions, totalMissions }) => ({
            id: project.id,
            nome: project.name,
            feitas: completedMissions,
            total: totalMissions,
          }))
        : null,
  }
}
