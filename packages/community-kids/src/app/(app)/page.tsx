import { courseJourneyState, kidsCreativeToolAvailability } from '@sistemazero/core/journey'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { kidsJourneyAccess } from '@sistemazero/member-shell/lib/kids-journey-access'
import { loadLiveTodayReadonly } from '@sistemazero/member-shell/server/live-today'
import { ArrowRight, BookOpen, Map as MapIcon, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { ChallengeCard } from '@/components/kids/challenge-card'
import { ChildGuide } from '@/components/kids/child-guide'
import {
  ChildPlanCards,
  childPlanGreeting,
  readsChildPlans,
} from '@/components/kids/child-plan-card'
import {
  ContinueHero,
  hasAnyCourseActivity,
  pickContinueCourse,
} from '@/components/kids/continue-hero'
import { CourseCard } from '@/components/kids/course-card'
import { CreatorJourneyCard } from '@/components/kids/creator-journey-card'
import { FamilyWatchNotice } from '@/components/kids/family-watch-notice'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { LiveTodayCard } from '@/components/kids/live-today-card'
import { KidsMascotAnimated } from '@/components/kids/mascot-animated'
import { MissionsPanel } from '@/components/kids/missions-panel'
import { showChallengeCard } from '@/lib/kids-walls-screens'
import { getMyWallsReadonly } from '@/server/hub'
import { readChildPlans } from '@/server/institution-enrollments'
import {
  checkChallengeAccessReadonly,
  getAvatarReadonly,
  getChallengeReadonly,
  getGamificationReadonly,
  getMissionsReadonly,
  listMyCourses,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'
import { ContinueActivityCard } from './bibliotecas/libraries-entry'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="kids" />
  const nativeCourses = requireStudyCourses(collection.body)
  const user = await getSession()
  // Numa sessão de PERFIL a saudação é para a CRIANÇA (nome do perfil ativo); o
  // token carrega o nome da CONTA, então o perfil tem prioridade.
  const greetName = user?.activeProfile?.name ?? user?.firstName
  // Só a criança (sessão de perfil) lê que os responsáveis acompanham; a conta e a equipe, não.
  const familyNotice = Boolean(user?.activeProfile)
  // Gamificação + missões são best-effort (401/gateway fora → seções somem). A
  // gamificação pede `withRanking: true` p/ casar a chave do React.cache com a do
  // layout (clients.ts memoiza por esse booleano) — uma ÚNICA ida ao gateway por
  // render nesta rota, a mais acessada. Missões antes vinham de um fetch client
  // pós-hidratação (waterfall); agora entram no Promise.all do servidor.
  const [
    { status },
    gam,
    missions,
    avatarRes,
    showcaseRes,
    challengeAccess,
    liveToday,
    walls,
    childPlans,
  ] = await Promise.all([
    Promise.resolve(collection),
    getGamificationReadonly({ withRanking: true }),
    getMissionsReadonly(),
    // Foto do avatar p/ a aura da Jornada do Criador (React.cache deduplica
    // com a busca do layout — segue 1 ida ao gateway por render).
    getAvatarReadonly(),
    // "Seus jogos já foram jogados N vezes" (Mural) — best-effort, linha some no erro.
    shell.hub.myShowcaseStatsReadonly().catch(() => null),
    // Desafio do mês: card SÓ com posse de Clube+Estúdio (produtos à parte).
    checkChallengeAccessReadonly().catch(() => null),
    // O encontro de HOJE de quem tem vaga (o cartão do alto). Melhor esforço: sem ele, nada muda.
    loadLiveTodayReadonly(shell.gateway),
    // Os murais da criança (lote 17): o desafio do mês é da prateleira do Mural dos Criadores, e
    // some para quem não lê o Mural pelo degrau da conta. Leitura falha = como hoje.
    getMyWallsReadonly(),
    // O plano combinado com a clínica ou o projeto (lote 19, regra adotada 106): só na sessão de
    // perfil, melhor esforço (falha ou prazo = nenhum cartão).
    readsChildPlans(user) ? readChildPlans().catch(() => null) : Promise.resolve(null),
  ])
  if (status !== 200) throw new Error('Falha ao carregar os cursos')
  const courses = nativeCourses
  // Home = superfície de AÇÃO: só cursos LIBERADOS pela jornada (os travados —
  // futuro/recompensa — vivem no Mapa da Jornada em /cursos). Ordenação
  // ação-primeiro: em andamento → não começados → concluídos (revisão) por último.
  const courseRank = (c: (typeof courses)[number]) => {
    const order = {
      publish: 0,
      continue: 1,
      start: 2,
      review: 3,
      'content-unavailable': 4,
      locked: 5,
    }
    return order[courseJourneyState(c)]
  }
  const unlocked = courses
    .filter((c) => c.careerLock?.locked !== true)
    .sort((a, b) => courseRank(a) - courseRank(b))
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  const missionsData = missions.status === 200 ? (missions.body ?? null) : null

  // Avatar é tri-state para o guia: presente, ausente ou desconhecido. Um erro do
  // members não pode virar "você ainda não criou", pois isso induziria uma ação
  // baseada em informação falsa. Outras superfícies seguem degradando a foto para null.
  const avatarState = avatarRes.status === 200 ? (avatarRes.body ?? null) : null
  const avatarPhotoUrl = avatarState?.photoUrl ?? null
  const showcaseStats = showcaseRes?.status === 200 ? (showcaseRes.body ?? null) : null
  const challengeEligible =
    kidsCreativeToolAvailability({
      tool: 'estudio-completo',
      owned: true,
      journey: kidsJourneyAccess(gamification),
    }).state === 'available' &&
    challengeAccess?.status === 200 &&
    challengeAccess.body?.access?.['clube-dos-criadores'] === true &&
    challengeAccess.body?.access?.['estudio-completo'] === true &&
    showChallengeCard(walls)
  const hasCourseActivity = hasAnyCourseActivity(courses)
  const startAvailable = pickContinueCourse(courses) !== null
  const childGuideEnabled = Boolean(user?.activeProfile && user.id)
  // Tema do mês só é buscado quando o card vai aparecer (best-effort).
  const challengeRes = challengeEligible ? await getChallengeReadonly().catch(() => null) : null
  const challengeData = challengeRes?.status === 200 ? (challengeRes.body ?? null) : null
  const planGreeting = childPlanGreeting(childPlans)
  const planCards = <ChildPlanCards plans={childPlans} courses={courses} className="mt-6" />

  // A saudação das telas-modelo (11/09/2026): o Zappy num ladrilho amarelo, o "Olá" em
  // Baloo e a frase. Com o guia ligado, o "Como funciona?" fica à direita dela.
  const saudacao = (
    <div className="flex items-center gap-4 md:gap-5">
      <span
        aria-hidden="true"
        className="grid size-16 shrink-0 place-items-center rounded-[1.25rem] bg-(--sz-kids-amarelo) md:size-[4.5rem] md:rounded-[1.375rem]"
      >
        {/* ⚠️ A home é quem PAGA o runtime do Rive (~676 KB) para o resto do app:
            toda criança passa por aqui, e a partir daqui o WASM está em cache por
            um dia (header em `next.config.ts`), o que torna de graça animar o
            Zappy nas outras telas. Mudo — saudação é presença, não evento. */}
        <KidsMascotAnimated
          expression={courses.length === 0 ? 'thinking' : 'happy'}
          className="size-12 md:size-14"
        />
      </span>
      <div className="min-w-0">
        <h1 className="sz-display text-[clamp(2rem,3.4vw,2.8125rem)]">
          Olá{greetName ? `, ${greetName}` : ''}!
        </h1>
        <p className="mt-1.5 font-medium text-[1.0625rem] text-muted-foreground">
          {/* Lote 19 (C5): com plano combinado, a saudação diz com quem. */}
          {planGreeting ?? 'Vamos dar o próximo passo na sua criação?'}
        </p>
      </div>
    </div>
  )

  return (
    <>
      {/* Re-sincroniza ranking/nível/foguinho ao voltar pra tela (sem deslogar). */}
      <FocusRefresh />
      <KidsBand tone="creme">
        {/* Tutorial guiado da CRIANÇA (fase 2): boas-vindas 1×, convite ao avatar e o
          aponte do "Começar" logo abaixo — tudo derivado do estado que a página já
          buscou (zero fetch novo). A home roda sempre em sessão de perfil (o proxy
          manda conta sem `pfl` p/ /perfis), então `user.id` é o PERFIL. */}
        {childGuideEnabled && user?.id ? (
          <ChildGuide
            profileKey={user.id}
            childName={greetName ?? null}
            hasAvatar={avatarState === null ? null : avatarPhotoUrl !== null}
            hasCourseActivity={hasCourseActivity}
            startAvailable={startAvailable}
            header={saudacao}
          >
            {liveToday ? <LiveTodayCard live={liveToday} /> : null}
            <ContinueHero courses={courses} />
            <ContinueActivityCard />
            {planCards}
          </ChildGuide>
        ) : (
          <>
            <div className="mb-6 md:mb-7">{saudacao}</div>
            {liveToday ? <LiveTodayCard live={liveToday} /> : null}
            <ContinueHero courses={courses} />
            <ContinueActivityCard />
            {planCards}
          </>
        )}

        {/* Gamificação fora → os cards mostram placeholder gentil (não somem em silêncio). */}
        {!startAvailable && courses.length > 0 ? (
          <section className="kids-carta mt-6 p-6 md:p-7">
            <h2 className="sz-display text-xl md:text-[1.625rem]">Espaço para sua próxima ideia</h2>
            <p className="mt-2 font-medium text-[0.9375rem] text-muted-foreground">
              Explore as ferramentas liberadas na sua oficina ou revisite um projeto dos cursos.
            </p>
            <Link href="/criar" prefetch={false} className="sz-btn-gradient mt-4 px-6">
              Abrir minha oficina
            </Link>
          </section>
        ) : null}
      </KidsBand>

      {/* O aviso de que os responsáveis acompanham (Famílias e Escolas, lote 3; tela C5) vem
          logo depois da Jornada, como na tela, e só numa sessão de criança. */}
      {courses.length > 0 || familyNotice ? (
        <KidsBand tone="menta">
          {courses.length > 0 ? (
            <CreatorJourneyCard
              courses={courses}
              gamification={gamification}
              avatarPhotoUrl={avatarPhotoUrl}
              name={greetName ?? null}
              showcaseStats={showcaseStats}
            />
          ) : null}
          {familyNotice ? (
            <FamilyWatchNotice className={courses.length > 0 ? 'mt-6' : undefined} />
          ) : null}
        </KidsBand>
      ) : null}

      {/* Desafio do mês (game jam, só com posse de Clube+Estúdio) e missões. A faixa
          só existe quando há o que pôr dentro dela: faixa vazia é uma tarja de cor
          sem conteúdo, que fica pior do que não ter faixa nenhuma. */}
      {challengeData || courses.length > 0 ? (
        <KidsBand tone="ceu">
          {challengeData ? <ChallengeCard data={challengeData} /> : null}
          {courses.length > 0 ? (
            <MissionsPanel initial={missionsData} className={challengeData ? 'mt-8' : undefined} />
          ) : null}
        </KidsBand>
      ) : null}

      <KidsBand tone="lilas">
        <section aria-labelledby="meus-cursos">
          <KidsSectionHeader
            id="meus-cursos"
            title="Meus cursos"
            actions={
              <Link
                href="/cursos"
                prefetch={false}
                className="sz-btn-gradient sz-btn-inverso h-10 gap-1.5 px-5 text-sm"
              >
                Ver o mapa da jornada <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
          {courses.length === 0 ? (
            <KidsEmptyState
              icon={BookOpen}
              title="Nenhum curso liberado ainda"
              description="Assim que sua compra for confirmada, seu acesso aparece aqui."
            />
          ) : unlocked.length === 0 ? (
            // Defensivo (tudo travado pela jornada): aponta o mapa em vez de sumir.
            <KidsEmptyState
              icon={MapIcon}
              title="Seus próximos cursos estão no mapa!"
              description="Abra o Mapa da Jornada para ver o que vem pela frente."
              action={
                <Link href="/cursos" prefetch={false} className="sz-btn-gradient px-6">
                  <Sparkles className="size-4" aria-hidden /> Abrir o mapa
                </Link>
              }
            />
          ) : (
            // Quatro colunas só a partir de 1280px: com o menu de 268px, a 1024 cada
            // cartão ficaria com 140px.
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {unlocked.map((course) => (
                <CourseCard key={course.courseSlug} course={course} />
              ))}
            </div>
          )}
        </section>
      </KidsBand>
    </>
  )
}
