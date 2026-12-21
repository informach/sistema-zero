import 'server-only'
import { ParentConsentOverviewSchema, ParentSupportViewsSchema } from '@sistemazero/core/consents'
import type { HelpCollectionView, HelpTutorialEntry } from '@sistemazero/core/help'
import type { CustomerTicketPage } from '@sistemazero/member-shell/lib/customer-helpdesk'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { parentDirectoryGroups } from '@/app/(app)/minha-familia/parent-directory-presentation'
import { type AjudaLeitura, estadoDoSuporte, type SuporteDaCrianca } from '@/lib/ajuda'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readFrameChildren } from '@/server/family-children'
import { gatewayFetchReadonly } from '@/server/gateway'
import { familyConsentOverview, familySupportViews } from '@/server/guardian-management'
import { homeRequest } from '@/server/home'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { lerRota, type RotaDaCrianca } from '@/server/pending-decisions'
import { shell } from '@/server/shell-context'

/**
 * Ajuda (Mesa da família, lote 6, 16/12/2026): os chamados, o Como fazer e, para cada criança, se
 * a equipe pode ver a tela dela (`support_access`) e a última entrada. Tudo em paralelo, cada parte
 * um `Read<T>`; a chave de cada criança só com `manage_consents` (o perfil de antes tem tudo).
 */

const autorizacoesDaRota: RotaDaCrianca = (request, context) =>
  familyConsentOverview.GET(request, context)
const visitasDaRota: RotaDaCrianca = (request, context) => familySupportViews.GET(request, context)

async function ler<T>(
  call: () => Promise<{ status: number; body?: unknown }>,
  pick: (body: unknown) => T | null,
): Promise<Read<T>> {
  try {
    const reply = await call()
    if (reply.status !== 200) return FALHOU
    const value = pick(reply.body)
    return value === null ? FALHOU : lido(value)
  } catch {
    return FALHOU
  }
}

async function readSuporteDasCriancas(session: SessionUser): Promise<Read<SuporteDaCrianca[]>> {
  if (!canViewParentArea(session)) return lido([])
  const [directory, frame] = await Promise.all([
    readParentLearnerDirectory().catch(() => null),
    readFrameChildren(session).catch(() => null),
  ])
  if (directory?.kind !== 'ok') return FALHOU
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const bands = new Map(
    (frame?.criancas ?? []).map((child) => [child.id.toLowerCase(), child.band] as const),
  )
  const criancas = [
    ...legacy.map((profile) => ({ id: profile.id, name: profile.name, decide: true })),
    ...guarded.map((profile) => ({
      id: profile.profileId,
      name: profile.label,
      decide: profile.guardian.permissions.includes('manage_consents'),
    })),
  ]
  if (!criancas.length) return lido([])
  const request = await homeRequest(session)
  return lido(
    await Promise.all(
      criancas.map(async ({ decide, ...child }): Promise<SuporteDaCrianca> => {
        const crianca = { ...child, band: bands.get(child.id.toLowerCase()) ?? null }
        if (!decide) return { crianca, estado: 'sem-permissao', ultimaVisita: null }
        const [autorizacoes, visitas] = await Promise.all([
          lerRota(request, autorizacoesDaRota, child, 'consents/overview'),
          lerRota(request, visitasDaRota, child, 'suporte/visitas'),
        ])
        const overview = ParentConsentOverviewSchema.safeParse(autorizacoes)
        const views = ParentSupportViewsSchema.safeParse(visitas)
        return {
          crianca,
          estado: overview.success ? estadoDoSuporte(overview.data) : 'falhou',
          // A visita é complemento: sem a leitura, a linha só não diz quando a equipe olhou.
          ultimaVisita: views.success ? (views.data.views[0] ?? null) : null,
        }
      }),
    ),
  )
}

const isArray = <T>(value: unknown): value is T[] => Array.isArray(value)

export async function readAjuda(session: SessionUser): Promise<AjudaLeitura> {
  // RSC é somente leitura: o access vencido não tenta gravar cookie aqui. O portal relê pelo BFF.
  const [chamados, colecoes, tutoriais, criancas] = await Promise.all([
    ler<CustomerTicketPage>(
      () =>
        gatewayFetchReadonly<CustomerTicketPage>('/helpdesk/portal/tickets', {
          query: { limit: 50 },
        }),
      (body) => {
        const page = body as CustomerTicketPage | null
        return page && isArray(page.items) ? page : null
      },
    ),
    ler<HelpCollectionView[]>(
      () => shell.members.listHelpCollectionsReadonly(),
      (body) => {
        const value = (body as { collections?: unknown } | null)?.collections
        return isArray<HelpCollectionView>(value) ? value : null
      },
    ),
    ler<HelpTutorialEntry[]>(
      () => shell.members.listHelpTutorialsReadonly(),
      (body) => {
        const value = (body as { tutorials?: unknown } | null)?.tutorials
        return isArray<HelpTutorialEntry>(value) ? value : null
      },
    ),
    readSuporteDasCriancas(session).catch(() => FALHOU),
  ])
  return { lidoEm: new Date().toISOString(), chamados, colecoes, tutoriais, criancas }
}
