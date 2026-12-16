import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { ActivityLearningPanel } from '@sistemazero/member-shell/components/activity-library/activity-learning-panel'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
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
  const bands = parent ? await shell.members.ageBandsReadonly().catch(() => null) : null
  const areaNames = Object.fromEntries((bands?.areas ?? []).map((area) => [area.slug, area.name]))
  const requested = (await searchParams).crianca
  const child = chosenLibraryChild(children, typeof requested === 'string' ? requested : null)

  return (
    <>
      <PageBand
        tone="aprender"
        icon={BookOpen}
        kicker="Aprender"
        title="Bibliotecas de atividades"
        lead={`Atividades em que a criança constrói ou completa parte de um jogo antes de jogar. ${LIBRARY_PROMISE} Aqui você consulta o guia e sugere uma atividade.`}
      >
        <LearnTabs current="bibliotecas" />
      </PageBand>
      <PageBody>
        {!parent || !viewerId ? (
          <section role="status" className="sz-card flex flex-col gap-2 p-6">
            <p>As bibliotecas de atividades são acompanhadas pela conta do próprio responsável.</p>
          </section>
        ) : directory?.kind !== 'ok' ? (
          <section role="alert" className="sz-card flex flex-col items-start gap-3 p-6">
            <p>Não deu para carregar as crianças da família agora.</p>
            <a href={FAMILIA_ROUTES.bibliotecas} className="sz-btn-outline">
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
            <Link href={NEW_CHILD_HREF} prefetch={false} className="sz-btn">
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
