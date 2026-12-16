import type { AgeBand } from '@sistemazero/core/age-bands'
import { ParentChildBandsSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { ActivityLearningPanel } from '@sistemazero/member-shell/components/activity-library/activity-learning-panel'
import Link from 'next/link'
import { PageBody } from '@/components/community/page'
import { CabecalhoAprender } from '@/components/familia/aprender/cabecalho-aprender'
import { LibrariesClient } from '@/components/familia/learn/libraries/libraries-client'
import { LibraryOffers } from '@/components/familia/learn/libraries/library-offers'
import { LIBRARY_PROMISE } from '@/components/familia/learn/libraries/library-promise'
import { chosenLibraryChild, type LibraryChild } from '@/lib/activity-libraries'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { isOwnCheckoutSession } from '@/server/own-checkout'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { NEW_CHILD_HREF } from '../../minha-familia/parent-routes'

export const dynamic = 'force-dynamic'

/**
 * Aprender › Bibliotecas de atividades (proposta Família, Etapa 3): "Em cada biblioteca incluída ou
 * comprada: escolher o filho com direito, consultar o catálogo e sugerir uma atividade sem entrar na
 * conta da criança." As crianças vêm do diretório da guarda (Auth); a escolha (`?crianca=`) é só
 * navegação: o servidor confere guarda e licença em cada leitura e gravação.
 */
export default async function LibrariesPage({
  searchParams,
}: {
  searchParams: Promise<{ crianca?: string | string[] }>
}) {
  const session = await getSession()
  const parent = canViewParentArea(session)
  const viewerId = session?.id ?? null
  const directory = parent ? await readParentLearnerDirectory().catch(() => null) : null
  const children: LibraryChild[] =
    directory?.kind === 'ok'
      ? directory.value.map((entry) => ({
          id: parentDirectoryProfileId(entry),
          name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
        }))
      : []
  // Os nomes das áreas (editáveis no admin): as etiquetas "Matemática · Explorador" das atividades.
  // A faixa de cada criança dá a cor do chip "Olhando para" (melhor esforço: sem ela, o marinho).
  const [bands, childBands] = await Promise.all([
    parent ? shell.members.ageBandsReadonly().catch(() => null) : null,
    children.length ? readChildBands(children.map((kid) => kid.id)) : {},
  ])
  const areaNames = Object.fromEntries((bands?.areas ?? []).map((area) => [area.slug, area.name]))
  const requested = (await searchParams).crianca
  const child = chosenLibraryChild(children, typeof requested === 'string' ? requested : null)

  return (
    <>
      <CabecalhoAprender
        atual="bibliotecas"
        titulo="Bibliotecas de atividades"
        lead={`Atividades para fazer junto ou para a criança escolher no Kids. Sem XP, sem ranking e sem nota. ${LIBRARY_PROMISE}`}
        temCrianca={children.length > 0 || directory?.kind !== 'ok'}
      />
      <PageBody>
        {!parent || !viewerId ? (
          <section role="status" className="sz-card flex flex-col gap-2 p-6">
            <p>As bibliotecas de atividades são acompanhadas pela conta do próprio responsável.</p>
          </section>
        ) : directory?.kind !== 'ok' ? (
          <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Não deu para carregar as crianças da família agora.</p>
            <a href={FAMILIA_ROUTES.bibliotecas} className="sz-btn-outline min-h-11">
              Tentar novamente
            </a>
          </section>
        ) : !child ? (
          <section className="sz-card flex flex-col items-start gap-3 p-6">
            <h2 className="sz-h3">Nenhuma criança na família ainda</h2>
            <p className="text-muted-foreground">
              As atividades das bibliotecas são feitas pela criança, no Kids. Cadastre uma criança
              em Minha família para consultar o catálogo e sugerir atividades.
            </p>
            <Link href={NEW_CHILD_HREF} prefetch={false} className="sz-btn min-h-11">
              Cadastrar uma criança
            </Link>
          </section>
        ) : (
          <div className="flex flex-col gap-10">
            <LibrariesClient
              key={`${viewerId}:${child.id}`}
              viewerId={viewerId}
              kids={children}
              child={child}
              areaNames={areaNames}
              bands={childBands}
            />
            <ActivityLearningPanel
              endpoint={`/api/familia/children/${child.id}/bibliotecas/acompanhamento`}
              subjectKey={`${viewerId}:${child.id}`}
              viewerId={viewerId}
            />
            {/* A vitrine é da conta (a compra é da família): só a sessão regular própria compra. */}
            {isOwnCheckoutSession(session) ? <LibraryOffers viewerId={viewerId} /> : null}
          </div>
        )}
      </PageBody>
    </>
  )
}

/** A faixa de cada criança (`GET /members/parents/children-bands`), em melhor esforço. */
async function readChildBands(ids: string[]): Promise<Record<string, AgeBand | null>> {
  const response = await shell.members.getChildBandsReadonly(ids).catch(() => null)
  const parsed = response?.status === 200 ? ParentChildBandsSchema.safeParse(response.body) : null
  if (!parsed?.success) return {}
  const byId = new Map(parsed.data.bands.map((fact) => [fact.profileId.toLowerCase(), fact.band]))
  return Object.fromEntries(ids.map((id) => [id, byId.get(id.toLowerCase()) ?? null]))
}
