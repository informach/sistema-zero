import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { Laptop, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import {
  AdultCreatorNextStep,
  AdultCreatorStepper,
  AdultMasteriesOpen,
} from '@/components/community/journey/creator'
import { PageBand, PageBody } from '@/components/community/page'
import { ChildJourney } from '@/components/familia/criar/child-journey'
import { JourneySwitch } from '@/components/familia/criar/journey-switch'
import { CriarTabs } from '@/components/familia/criar-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readFamilyChildren } from '@/server/family-children'
import { listCatalog, listMyCourses } from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

const TITLE = 'Criar jogos'
const LEAD = 'Aprenda a criar seus próprios jogos, passo a passo, no seu ritmo.'

/**
 * Criar jogos → Jornada (proposta Família, tela "Criar jogos: Jornada do adulto"): o mapa dos
 * postos, do Faísca à Lenda, o próximo passo e as Maestrias abertas. O progresso é o da própria
 * pessoa (cada adulto tem a sua Jornada). Com filhos na família, "Minha Jornada | Acompanhar X"
 * (`?acompanhar=<perfil>`) troca o corpo pelo mapa da criança, só leitura; perfil fora da família
 * cai na Jornada do próprio adulto.
 */
export default async function JornadaPage({
  searchParams,
}: {
  searchParams: Promise<{ acompanhar?: string | string[] }>
}) {
  // A coleção antes de tudo: na prévia de conteúdo (equipe) nenhuma leitura pessoal acontece,
  // nem a das crianças.
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar sua Jornada. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return (
      <>
        <PageBand title={TITLE} lead={LEAD}>
          <CriarTabs current="jornada" />
        </PageBand>
        <PageBody>
          <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
        </PageBody>
      </>
    )
  const [query, session] = await Promise.all([searchParams, getSession()])
  const kids = await readFamilyChildren(session, { photos: false })
  const asked = typeof query.acompanhar === 'string' ? query.acompanhar : null
  const following = kids.find((kid) => kid.id === asked) ?? null
  const band = (
    <PageBand
      title={TITLE}
      lead={LEAD}
      actions={<JourneySwitch kids={kids} current={following?.id ?? null} />}
    >
      <CriarTabs current="jornada" />
    </PageBand>
  )
  if (following)
    return (
      <>
        {band}
        <PageBody>
          <ChildJourney child={following} />
        </PageBody>
      </>
    )
  const mine = requireStudyCourses(collection.body)
  const [catalog, gamification] = await Promise.all([
    listCatalog(),
    shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
  ])
  // A equipe abre todas as etapas da régua; numa sessão de suporte o papel é o da pessoa.
  const staff = isPrivilegedRole(session?.role)
  const curriculum =
    gamification?.status === 200 ? gamification.body?.journey?.curriculum : undefined
  const courses = catalog.status === 200 ? (catalog.body?.courses ?? []) : []

  return (
    <>
      {band}
      <PageBody>
        {curriculum ? (
          <section aria-labelledby="jornada-do-criador" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="jornada-do-criador" className="sz-h3">
                Jornada do Criador
              </h2>
              <Link
                href="/progresso"
                prefetch={false}
                className="sz-link inline-flex min-h-11 items-center"
              >
                Ver seu progresso
              </Link>
            </div>
            <AdultCreatorStepper view={curriculum} staff={staff} />
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
              <AdultCreatorNextStep view={curriculum} catalog={courses} mine={mine} />
              <BeforeYouStart />
            </div>
            <AdultMasteriesOpen view={curriculum} />
          </section>
        ) : (
          <section className="sz-card flex flex-col gap-3 p-6">
            <h2 className="sz-h3">Sua Jornada ainda não abriu</h2>
            <p className="m-0 text-muted-foreground">
              Enquanto isso, os cursos e as ferramentas continuam à mão.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className="sz-btn">
                Ver os cursos
              </Link>
              <Link href={FAMILIA_ROUTES.ferramentas} prefetch={false} className="sz-btn-outline">
                Abrir as ferramentas
              </Link>
            </div>
          </section>
        )}
      </PageBody>
    </>
  )
}

/** "Antes de começar": o que a criação pede do aparelho (a proposta pede avisar antes). */
function BeforeYouStart() {
  return (
    <aside aria-labelledby="antes-de-comecar" className="sz-card flex flex-col gap-3 p-5">
      <h2 id="antes-de-comecar" className="sz-h4">
        Antes de começar
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        <li className="flex items-center gap-3">
          <Laptop className="size-5 shrink-0" aria-hidden />
          Computador com teclado e mouse
        </li>
        <li className="flex items-center gap-3">
          <ShieldCheck className="size-5 shrink-0" aria-hidden />
          Seus projetos ficam só com você até você publicar
        </li>
      </ul>
    </aside>
  )
}
