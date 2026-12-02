'use client'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import {
  CommerceCard,
  CommercePromotionList,
  selectPromotions,
  useCommercePromotions,
} from '@sistemazero/member-shell/components/commerce/commerce-card'

import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { BookOpen, ChevronRight, Info } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { EnrollmentAlert, FollowUpCard } from '@/lib/codigo-inscricao'
import {
  guideCourseDoneKey,
  guideCourseSeenKey,
  guideDismissedKey,
  guideWelcomeSeenKey,
  type ParentPurpose,
  parentWelcomeSteps,
  readGuideFlag,
  resolveParentGuideStep,
  writeGuideFlag,
} from '@/lib/guide'
import { trackOnboardingEvent } from '@/lib/onboarding-telemetry'
import { canAddProfile, type ProfileAllowance } from '@/lib/profile-allowance'
import { familyAccessReady } from '@/lib/study-access-view'
import type { CatalogCourseView, MyCourseView, ProfileView } from '@/lib/types'
import { FamilyAiCredits } from './_components/ai-credits-card'
import { AttentionList, attentionItems } from './_components/attention-list'
import { ChildSummaryRow } from './_components/child-card'
import { SkillOfTheWeekCard } from './_components/child-skills'
import { GuardedChildCard } from './_components/guarded-child-card'
import { InstitutionFollowUpSection } from './_components/institution-follow-up-card'
import { ParentShell } from './_components/parent-shell'
import {
  ParentPageTitle,
  ParentSection,
  PRIMARY_ACTION,
  SECONDARY_ACTION,
} from './_components/parent-ui'
import { useChildrenStats } from './_components/use-children-stats'
import { VoiceNewsCard } from './_components/voice-news-card'
import { lessonsChip, PARENT_COURSE_PAGES } from './cursos/parent-course-pages'
import {
  childHref,
  NEW_CHILD_HREF,
  PARENT_COURSES_HREF,
  parentCourseHref,
  studentEntryFor,
} from './parent-routes'

/**
 * O convite de antes, de reserva (revisão do Lote 6, 25/11/2026): no Início de quem comprou só um
 * curso para pais, quando não há destaque da Comunidade para mostrar (a promoção não está no ar ou
 * a leitura falhou), o lugar dos filhos não fica vazio.
 */
function FamilyInvite() {
  return (
    <section aria-labelledby="family-invite" className="kids-carta flex flex-col gap-3 p-5 sm:p-6">
      <h2 id="family-invite" className="sz-display text-[1.375rem] leading-tight">
        Seus filhos também podem criar
      </h2>
      <p className="max-w-2xl text-muted-foreground text-sm">
        Na Comunidade dos Criadores, crianças e adolescentes de 5 a 17 anos aprendem a criar os
        próprios jogos, com aulas, o Estúdio e a nossa equipe por perto. Quem assina também tem
        todos os cursos para pais.
      </p>
    </section>
  )
}

/** Um curso para pais fechado com a oferta de venda dele (a lateral do Início vende por ele). */
export interface ParentSaleCourse {
  course: CatalogCourseView
  offer: CommerceCatalogOffer
}

/**
 * O curso para pais à venda na lateral do Início (Canvas "pais-inicio", 25/11/2026): capa, selo,
 * "Para você", aulas, preço da oferta e o mini checkout, no lugar `pais-inicio`.
 */
function ParentSaleCourseCard({ sale }: { sale: ParentSaleCourse }) {
  const { course, offer } = sale
  const page = PARENT_COURSE_PAGES[course.courseSlug]
  const chips = [lessonsChip(course.lessonsCount), ...(page?.cardChips ?? [])].filter(
    (chip): chip is string => Boolean(chip),
  )
  return (
    <CommerceCard
      origin={{ kind: 'offer', offerRef: offer.slug }}
      mode="purchase"
      variant="course"
      offer={offer}
      title={course.title}
      description={course.subtitle ?? undefined}
      badge="Curso para pais"
      eyebrow="Para você"
      chips={chips}
      imageUrl={course.coverImageUrl ?? undefined}
      buttonLabel="Comprar o curso"
      place="pais-inicio"
      next={{
        href: parentCourseHref(course.courseSlug),
        label: 'Começar o curso',
        text: `${course.title} já está na área dos pais, em Cursos para pais.`,
      }}
    />
  )
}

/**
 * O curso para pais no Início: o que está em andamento continua; sem curso, o convite para
 * conhecer os cursos para pais.
 */
function ParentCourseCard({ course }: { course: MyCourseView | null }) {
  return (
    <section aria-labelledby="parent-course" className="kids-carta flex flex-col gap-3 p-5 sm:p-6">
      <span className="flex items-center gap-2 font-extrabold text-muted-foreground text-xs uppercase tracking-[0.12em]">
        <BookOpen className="size-4" aria-hidden="true" /> Seu curso
      </span>
      {course ? (
        <>
          <h2 id="parent-course" className="sz-display text-[1.375rem] leading-tight">
            {course.title}
          </h2>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-(--band-ceu)"
            role="progressbar"
            aria-valuenow={course.progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${course.progress.completedLessons} de ${course.progress.totalLessons} aulas concluídas`}
          >
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${course.progress.percent}%` }}
            />
          </div>
          <p className="text-muted-foreground text-sm">
            {course.progress.completedLessons} de {course.progress.totalLessons} aulas concluídas
          </p>
          <Link
            href={parentCourseHref(course.courseSlug, course.continueLessonId)}
            className={PRIMARY_ACTION}
          >
            {course.progress.percent > 0 ? 'Continuar de onde parei' : 'Começar o curso'}
          </Link>
        </>
      ) : (
        <>
          <h2 id="parent-course" className="sz-display text-[1.375rem] leading-tight">
            Cursos para pais
          </h2>
          <p className="text-muted-foreground text-sm">
            Seus filhos aprendem a criar jogos aqui, e estes cursos são para você: como ajudar sem
            fazer por eles e como transformar o que eles criam em conversa.
          </p>
          <Link href={PARENT_COURSES_HREF} className={SECONDARY_ACTION}>
            Conhecer os cursos
          </Link>
        </>
      )}
    </section>
  )
}

/**
 * O Início da área dos pais (redesenho de 14/11/2026; era a Família de 11/10/2026): o que pede
 * atenção primeiro, o resumo da semana de cada filho, o curso para pais e os créditos. No
 * primeiro acesso, o guia de como preparar a entrada. Os cartões completos dos filhos e as regras
 * do Arquipélago ficam na Família; o acesso e o progresso, na página de cada filho.
 */
export function ParentsClient({
  accountId,
  parentName,
  initialProfiles,
  guardedProfiles = [],
  avatarPhotoByProfile,
  profileAllowance,
  initialAccess = {},
  studentDestination,
  voiceAvailable = false,
  parentCourse = null,
  ownedParentCourseSlugs = [],
  parentLessonIds = {},
  saleCourse = null,
  purpose = 'filhos',
  enrollmentAlerts = [],
  followUps = [],
}: {
  accountId: string
  parentName?: string
  initialProfiles: ProfileView[]
  guardedProfiles?: readonly GuardedProfileSummary[]
  avatarPhotoByProfile: Record<string, string | null>
  profileAllowance: ProfileAllowance
  /** Autorizações de cada criança lidas no servidor; `null` = a consulta falhou. */
  initialAccess?: Record<string, StudyGrantView[] | null>
  /** A aula do link que trouxe o responsável: abre depois da troca para a criança. */
  studentDestination?: string
  /** A fala da criança está ligada no servidor (14/10/2026): mostra a novidade e o passo. */
  voiceAvailable?: boolean
  /** O curso para pais em andamento (ou o primeiro liberado); `null` convida a conhecer. */
  parentCourse?: MyCourseView | null
  /** Os cursos para pais que a família tem (a dica da habilidade diz "do seu curso"). */
  ownedParentCourseSlugs?: readonly string[]
  /** O id das aulas dos cursos para pais da família, por `<slug>:<número>` (a dica abre a aula). */
  parentLessonIds?: Readonly<Record<string, string>>
  /** Sem curso para pais liberado: um curso fechado com venda, para a lateral. */
  saleCourse?: ParentSaleCourse | null
  /** Para quem é esta área (`parentPurpose`): o guia e o miolo do Início seguem a compra. */
  purpose?: ParentPurpose
  /** As inscrições pelo código que esperam o responsável escolher a criança (lote 14). */
  enrollmentAlerts?: readonly EnrollmentAlert[]
  /** "Quem acompanha" (lote 19): as inscrições confirmadas de clínica e projeto (`followUpCards`). */
  followUps?: readonly FollowUpCard[]
}) {
  const soCurso = purpose === 'curso'
  // Uma leitura das promoções para os dois recortes (o destaque e a lateral).
  const promotions = useCommercePromotions()
  const community = promotions.unavailable
    ? []
    : selectPromotions(promotions.items, { only: 'community' })
  const communityHighlight = community.some((item) => item.decision.kind !== 'manage')
  // Quem já assina a Comunidade não recebe o convite para conhecê-la.
  const showFamilyInvite =
    promotions.loaded &&
    !communityHighlight &&
    !community.some((item) => item.decision.kind === 'manage')
  const profiles = initialProfiles
  const access = initialAccess
  const [guideOpen, setGuideOpen] = useState(false)
  const stats = useChildrenStats(profiles.length > 0)
  const usesLegacyAllowance = guardedProfiles.length === 0
  const canCreateProfile = usesLegacyAllowance && canAddProfile(profileAllowance, profiles.length)
  // O estado REAL da família (todas as crianças): criança sem leitura conta como "não sei".
  const accessReady = familyAccessReady(
    Object.fromEntries(profiles.map((profile) => [profile.id, access[profile.id] ?? null])),
  )
  const guideKey = guideDismissedKey(accountId)
  const guideStep = resolveParentGuideStep({
    profilesCount: profiles.length,
    canCreateProfile,
    accessReady: accessReady === true,
    dismissed: !guideOpen || !usesLegacyAllowance,
  })
  const steps = parentWelcomeSteps({
    profilesCount: profiles.length,
    canCreateProfile,
    voiceAvailable,
  })
  const studentEntry = studentEntryFor(studentDestination)
  const initial = useRef({
    profiles: initialProfiles.length,
    allowance: profileAllowance,
    ready: accessReady,
  })
  const welcomeKey = guideWelcomeSeenKey(accountId)
  useEffect(() => {
    if (!usesLegacyAllowance) return
    // Abre sozinho só quando há um passo a fazer: quem já preparou o acesso (ou quando não dá
    // para saber) não lê "Vamos preparar o acesso?".
    if (readGuideFlag(guideKey)) return
    const start = initial.current
    const actionable = start.profiles ? start.ready === false : canAddProfile(start.allowance, 0)
    if (actionable) {
      setGuideOpen(true)
      // O guia acompanha a família por várias páginas (Início, nova criança, página da
      // criança, Início de novo): a abertura conta UMA vez por conta neste navegador.
      if (!readGuideFlag(welcomeKey))
        trackOnboardingEvent({ audience: 'parent', action: 'welcome_opened', step: 'welcome' })
      writeGuideFlag(welcomeKey)
      return
    }
    // O acesso é preparado na página da criança. Quem começou o guia e voltou com o acesso
    // pronto lê "O acesso está preparado" uma vez, e o "Entendi" fecha o guia (tour_completed).
    if (start.ready === true && readGuideFlag(welcomeKey)) setGuideOpen(true)
  }, [guideKey, welcomeKey, usesLegacyAllowance])

  // Quem comprou só um curso para pais: "Seu curso está pronto", até começar ou fechar.
  const [courseGuideOpen, setCourseGuideOpen] = useState(false)
  const courseDoneKey = guideCourseDoneKey(accountId)
  const courseSeenKey = guideCourseSeenKey(accountId)
  const courseToStart = soCurso && parentCourse ? parentCourse : null
  useEffect(() => {
    if (!courseToStart || courseToStart.progress.percent > 0 || readGuideFlag(courseDoneKey)) return
    setCourseGuideOpen(true)
    if (!readGuideFlag(courseSeenKey))
      trackOnboardingEvent({ audience: 'parent', action: 'welcome_opened', step: 'course' })
    writeGuideFlag(courseSeenKey)
  }, [courseToStart, courseDoneKey, courseSeenKey])
  function closeCourseGuide(action: 'cta_clicked' | 'welcome_dismissed') {
    setCourseGuideOpen(false)
    writeGuideFlag(courseDoneKey)
    trackOnboardingEvent({ audience: 'parent', action, step: 'course' })
  }
  function dismissGuide() {
    setGuideOpen(false)
    writeGuideFlag(guideKey)
    trackOnboardingEvent(
      accessReady === true
        ? { audience: 'parent', action: 'tour_completed', step: 'access' }
        : accessReady === false || !profiles.length
          ? {
              audience: 'parent',
              action: 'tour_skipped',
              step: profiles.length ? 'access' : 'profile',
            }
          : { audience: 'parent', action: 'welcome_dismissed', step: 'welcome' },
    )
  }
  const allAttention = attentionItems(profiles, access)
  // A primeira criança sem aparelho: o guia leva direto à página dela. Enquanto ele está aberto,
  // o "sem aparelho" sai do "Precisa da sua atenção" (seria o mesmo pedido duas vezes seguidas).
  const firstWithoutAccess = allAttention.find((item) => item.kind === 'none')?.profile
  const attention =
    guideStep === 'access' ? allAttention.filter((item) => item.kind !== 'none') : allAttention
  return (
    <ParentShell
      active="inicio"
      parentName={parentName}
      studentDestination={studentEntry}
      semAreaDaCrianca={soCurso}
    >
      <ParentPageTitle
        title={parentName ? `Olá, ${parentName}` : 'Área dos pais'}
        text={
          soCurso
            ? 'Aqui ficam os seus cursos, as oficinas ao vivo e a sua conta.'
            : 'Veja o que precisa de você, como foi a semana dos seus filhos e continue o seu curso.'
        }
      />
      {/* O aviso manda clicar em "Ir para a área da criança", que não existe sem filho. */}
      {studentDestination && !soCurso ? (
        <section role="status" className="kids-carta flex gap-4 p-5">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-extrabold">Esse link abre na área da criança</h2>
            <p className="mt-1 text-muted-foreground text-sm">
              A aula do link é da criança, não do responsável. Confira se o acesso dela está
              preparado neste computador e clique em Ir para a área da criança: a criança escolhe o
              perfil e a aula abre em seguida.
            </p>
          </div>
        </section>
      ) : null}
      {courseGuideOpen && courseToStart ? (
        <section
          aria-labelledby="parents-course-guide"
          className="kids-carta flex flex-col gap-4 border-2 border-primary p-6"
        >
          <h2 id="parents-course-guide" className="sz-display text-[1.375rem]">
            Seu curso está pronto
          </h2>
          <p className="max-w-3xl text-sm">
            <strong>{courseToStart.title}</strong> já está liberado na sua conta. As aulas abrem
            aqui mesmo, na área dos pais, e quando você voltar o curso continua de onde parou.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={parentCourseHref(courseToStart.courseSlug, courseToStart.continueLessonId)}
              onClick={() => closeCourseGuide('cta_clicked')}
              className={PRIMARY_ACTION}
            >
              Começar o curso
            </Link>
            <button
              type="button"
              onClick={() => closeCourseGuide('welcome_dismissed')}
              className="min-h-11 px-3 font-bold text-sm underline underline-offset-4"
            >
              Fechar orientação
            </button>
          </div>
        </section>
      ) : null}
      {guideStep ? (
        <section
          aria-labelledby="parents-guide"
          className="kids-carta flex flex-col gap-5 border-2 border-primary p-6"
        >
          <h2 id="parents-guide" className="sz-display text-[1.375rem]">
            {guideStep === 'ready'
              ? 'O acesso está preparado'
              : profiles.length
                ? 'O perfil já está pronto. Vamos preparar o acesso?'
                : 'Vamos preparar a primeira entrada?'}
          </h2>
          {guideStep === 'ready' ? (
            <p className="max-w-3xl text-sm">
              No aparelho autorizado, a criança clica em <strong>Eu sou criador(a)</strong> e
              escolhe o próprio perfil, sem a sua senha. Se ela for usar este computador agora,
              clique em <strong>Ir para a área da criança</strong>: no computador, ele fica embaixo
              do menu; no celular, no alto da tela.
              {parentCourse ? (
                <>
                  {' '}
                  Os cursos para pais também estão liberados para você, em{' '}
                  <Link href={PARENT_COURSES_HREF} className="font-bold text-primary underline">
                    Cursos para pais
                  </Link>
                  .
                </>
              ) : null}
            </p>
          ) : (
            <ol className="grid gap-4 md:grid-cols-3">
              {steps.map((step) => (
                <li key={step.id} className="text-sm">
                  <strong className="block">{step.title}</strong>
                  <span className="text-muted-foreground">{step.text}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {guideStep === 'profile' ? (
              <Link href={NEW_CHILD_HREF} className={PRIMARY_ACTION}>
                Adicionar filho(a)
              </Link>
            ) : null}
            {guideStep === 'access' && firstWithoutAccess ? (
              <Link
                href={childHref(firstWithoutAccess.id, 'aparelhos', studentDestination)}
                className={PRIMARY_ACTION}
              >
                Preparar o acesso de {firstWithoutAccess.name}
              </Link>
            ) : null}
            {guideStep === 'ready' ? null : (
              <Link href="/pais/ajuda" className={SECONDARY_ACTION}>
                Ver o passo a passo
              </Link>
            )}
            <button
              type="button"
              onClick={dismissGuide}
              className="min-h-11 px-3 font-bold text-sm underline underline-offset-4"
            >
              {guideStep === 'ready' ? 'Entendi' : 'Fechar orientação'}
            </button>
          </div>
        </section>
      ) : null}
      {/* Com o guia aberto a família está no primeiro acesso: a fala aparece no formulário do
          perfil, e o aviso empilhado aqui seria a mesma orientação duas vezes. */}
      {voiceAvailable && !guideStep && profiles.length > 0 ? (
        <VoiceNewsCard accountId={accountId} profiles={profiles} />
      ) : null}
      <AttentionList
        items={attention}
        enrollments={enrollmentAlerts}
        photoByProfile={avatarPhotoByProfile}
        studentDestination={studentDestination}
      />
      {/* O destaque da Comunidade (Canvas "pais-inicio"): só para quem não assina. No Início de
          quem comprou só um curso para pais ele fica no lugar dos filhos, logo abaixo. */}
      {soCurso ? null : <CommercePromotionList state={promotions} only="community" skipManaged />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {soCurso ? (
          <div className="flex min-w-0 flex-col gap-6">
            {communityHighlight ? (
              <CommercePromotionList
                state={promotions}
                only="community"
                skipManaged
                showUnavailable={false}
              />
            ) : showFamilyInvite ? (
              <FamilyInvite />
            ) : null}
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-6">
            <ParentSection
              title="Seus filhos esta semana"
              id="children-title"
              action={
                <Link
                  href="/pais/familia"
                  className="inline-flex min-h-11 items-center gap-1 font-bold text-primary text-sm"
                >
                  Ver a família <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              }
            >
              {profiles.length || guardedProfiles.length ? (
                <ul className="kids-carta flex flex-col px-5 py-1 sm:px-6">
                  {profiles.map((profile) => (
                    <ChildSummaryRow
                      key={profile.id}
                      profile={profile}
                      photoUrl={avatarPhotoByProfile[profile.id] ?? null}
                      stats={stats}
                      studentDestination={studentDestination}
                    />
                  ))}
                  {guardedProfiles.map((profile) => (
                    <GuardedChildCard
                      key={profile.profileId}
                      profile={profile}
                      studentDestination={studentDestination}
                      compact
                    />
                  ))}
                </ul>
              ) : canCreateProfile ? (
                <div className="kids-carta flex flex-col items-start gap-3 p-5 sm:p-6">
                  <p className="text-muted-foreground text-sm">
                    Comece criando o perfil do seu filho ou da sua filha.
                  </p>
                  <Link href={NEW_CHILD_HREF} className={PRIMARY_ACTION}>
                    Adicionar filho(a)
                  </Link>
                </div>
              ) : null}
            </ParentSection>
            <SkillOfTheWeekCard
              profiles={profiles}
              stats={stats}
              ownedParentCourseSlugs={ownedParentCourseSlugs}
              parentLessonIds={parentLessonIds}
            />
            {/* Lote 19: depois da habilidade da semana, como na tela (`Tela-Pais.txt`). */}
            <InstitutionFollowUpSection cards={followUps} />
          </div>
        )}
        <aside className="flex flex-col gap-6">
          <CommercePromotionList state={promotions} only="others" showUnavailable={false} />
          {!parentCourse && saleCourse ? (
            <ParentSaleCourseCard sale={saleCourse} />
          ) : (
            <ParentCourseCard course={parentCourse} />
          )}
          {usesLegacyAllowance ? <FamilyAiCredits /> : null}
        </aside>
      </div>
    </ParentShell>
  )
}
