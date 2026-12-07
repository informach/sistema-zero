import { creativeToolState } from '@sistemazero/core/creator-tools'
import { courseJourneyState } from '@sistemazero/core/journey'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { loadLiveTodayReadonly } from '@sistemazero/member-shell/server/live-today'
import Link from 'next/link'
import { BandChip } from '@/components/kids/band-tracks/track-parts'
import { ChallengeCard } from '@/components/kids/challenge-card'
import { ChildGuide } from '@/components/kids/child-guide'
import {
  ContinueHero,
  hasAnyCourseActivity,
  pickContinueCourse,
} from '@/components/kids/continue-hero'
import { CourseCard } from '@/components/kids/course-card'
import { FamilyWatchNotice } from '@/components/kids/family-watch-notice'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { FaiscaHome } from '@/components/kids/home/faisca-home'
import {
  ChallengeInviteCard,
  CurrentTrackCard,
  MyTracksList,
  MyWeekCard,
} from '@/components/kids/home/track-home-cards'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { LiveTodayCard } from '@/components/kids/live-today-card'
import { KidsMascotAnimated } from '@/components/kids/mascot-animated'
import { MissionsPanel } from '@/components/kids/missions-panel'
import { rankingShownFor } from '@/lib/gamification-label'
import { showChallengeCard } from '@/lib/kids-walls-screens'
import { getCreativeTools } from '@/server/creative-tools'
import { getMyWallsReadonly } from '@/server/hub'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  checkChallengeAccessReadonly,
  getAvatarReadonly,
  getChallengeReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getMissionsReadonly,
  getRankingReadonly,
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
    challengeAccess,
    liveToday,
    walls,
    tracks,
    bandsCatalog,
    creative,
  ] = await Promise.all([
    Promise.resolve(collection),
    getGamificationReadonly({ withRanking: true }),
    getMissionsReadonly(),
    // Foto do avatar para o guia da criança (React.cache deduplica com a busca do layout).
    getAvatarReadonly(),
    // Tema do mês: card SÓ com posse de Clube+Estúdio (produtos à parte).
    checkChallengeAccessReadonly().catch(() => null),
    // O encontro de HOJE de quem tem vaga (o cartão do alto). Melhor esforço: sem ele, nada muda.
    loadLiveTodayReadonly(shell.gateway),
    // Os murais da criança (lote 17): o Tema do mês é da prateleira do Mural dos Criadores, e some
    // para quem não lê o Mural pelo degrau da conta. Leitura falha = como hoje.
    getMyWallsReadonly(),
    // Trilhas por faixa (U1): as trilhas da criança e as faixas como as telas mostram. Melhor
    // esforço: sem a leitura, os cartões das trilhas somem e o resto do Início segue.
    bandTracksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
    // A posse das ferramentas (a mesma do menu, deduplicada): o "Desenhar" da Faísca só com o Pinta.
    getCreativeTools().catch(() => null),
  ])
  if (status !== 200) throw new Error('Falha ao carregar os cursos')
  const courses = nativeCourses
  // Ordenação ação-primeiro: em andamento → não começados → concluídos (revisão) por último.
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
  const gamification = gam.status === 200 ? (gam.body ?? null) : null
  const pintaAvailable = creative?.tools.find((tool) => tool.id === 'pinta')?.state === 'available'
  const missionsData = missions.status === 200 ? (missions.body ?? null) : null

  // Avatar é tri-state para o guia: presente, ausente ou desconhecido. Um erro do
  // members não pode virar "você ainda não criou", pois isso induziria uma ação
  // baseada em informação falsa. Outras superfícies seguem degradando a foto para null.
  const avatarState = avatarRes.status === 200 ? (avatarRes.body ?? null) : null
  const avatarPhotoUrl = avatarState?.photoUrl ?? null
  const challengeEligible =
    creativeToolState({
      tool: 'estudio-completo',
      owned: true,
      tools: learnerTools(gamification),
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

  // Trilhas por faixa (U1): a faixa da criança, o placar (só para quem está no ranking: a chave
  // dos pais, com o padrão da faixa) e o fogo (que os pais podem esconder).
  const band = gamification?.ageBand?.band ?? tracks?.band.band ?? null
  // A mesma régua do menu, do perfil e das festas (a chave dos pais, o padrão da faixa e o acesso).
  const rankingShown = band !== null && rankingShownFor(gamification)
  const [league, ranking] = rankingShown
    ? await Promise.all([
        getLeagueReadonly().catch(() => null),
        getRankingReadonly({ limit: 1 }).catch(() => null),
      ])
    : [null, null]
  const leagueData = league?.status === 200 ? (league.body ?? null) : null
  const monthPosition = ranking?.status === 200 ? (ranking.body?.me?.position ?? null) : null
  const streak =
    gamification && parentShowsStreak(gamification)
      ? { current: gamification.streak.current, activeToday: gamification.streak.activeToday }
      : null
  // Os cursos que não estão em nenhuma trilha que a criança vê (um curso comprado à parte, por
  // exemplo) seguem acessíveis no Início: as trilhas não podem esconder um curso dela.
  const inTracks = new Set(
    tracks
      ? [
          ...[...tracks.official, ...tracks.free, ...tracks.review].flatMap((track) => track.items),
          ...tracks.allAges,
          ...(tracks.challenges?.items ?? []),
        ].flatMap((item) => (item.kind === 'course' && item.slug ? [item.slug] : []))
      : [],
  )
  const otherCourses = tracks
    ? courses
        .filter((course) => !inTracks.has(course.courseSlug))
        .sort((a, b) => courseRank(a) - courseRank(b))
    : []

  // A saudação das telas-modelo (11/09/2026): o Zappy num ladrilho amarelo, o "Olá" em
  // Baloo e a frase. Com o guia ligado, o "Como funciona?" fica à direita dela.
  const saudacao = (
    <div className="flex flex-wrap items-center gap-4 md:gap-5">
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
          Vamos dar o próximo passo na sua criação?
        </p>
      </div>
      {band ? (
        <div className="ml-auto self-start">
          <BandChip band={band} catalog={bandsCatalog} large />
        </div>
      ) : null}
    </div>
  )

  const continueCards = (
    <>
      {liveToday ? <LiveTodayCard live={liveToday} /> : null}
      <ContinueHero courses={courses} />
      {user?.id ? <ContinueActivityCard subjectKey={user.id} /> : null}
    </>
  )
  // Em todas as faixas, inclusive a Faísca: as trilhas não podem esconder um curso dela.
  const otherCoursesSection =
    otherCourses.length > 0 ? (
      <section aria-labelledby="outros-cursos">
        <KidsSectionHeader id="outros-cursos" title="Outros cursos" />
        {/* Quatro colunas só a partir de 1280px: com o menu de 268px, a 1024 cada cartão
            ficaria com 140px. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {otherCourses.map((course) => (
            <CourseCard key={course.courseSlug} course={course} />
          ))}
        </div>
      </section>
    ) : null

  // A faixa Faísca (prancha Kids-Faísca e K4): pouco texto, botões grandes e o "Ouvir".
  if (band === 'faisca')
    return (
      <>
        <FocusRefresh />
        <KidsBand tone="creme">
          <FaiscaHome
            greetName={greetName ?? null}
            view={tracks}
            gamification={gamification}
            missions={missionsData}
            continueSlot={
              // O tutorial de boas-vindas vale em todas as faixas (na Faísca, sem o cabeçalho: a
              // saudação é a da própria tela).
              childGuideEnabled && user?.id ? (
                <ChildGuide
                  profileKey={user.id}
                  childName={greetName ?? null}
                  hasAvatar={avatarState === null ? null : avatarPhotoUrl !== null}
                  hasCourseActivity={hasCourseActivity}
                  startAvailable={startAvailable}
                >
                  {continueCards}
                </ChildGuide>
              ) : (
                continueCards
              )
            }
            pintaAvailable={pintaAvailable}
          />
          {otherCoursesSection ? <div className="mt-6">{otherCoursesSection}</div> : null}
        </KidsBand>
        {familyNotice ? (
          <KidsBand tone="menta">
            <FamilyWatchNotice />
          </KidsBand>
        ) : null}
        <KidsBand tone="ceu">
          <MissionsPanel initial={missionsData} />
        </KidsBand>
      </>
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
            {user?.id ? <ContinueActivityCard subjectKey={user.id} /> : null}
          </ChildGuide>
        ) : (
          <>
            <div className="mb-6 md:mb-7">{saudacao}</div>
            {liveToday ? <LiveTodayCard live={liveToday} /> : null}
            <ContinueHero courses={courses} />
            {user?.id ? <ContinueActivityCard subjectKey={user.id} /> : null}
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

      {/* Trilhas por faixa (U1, pranchas do Início): Minha semana, Sua trilha agora e o desafio,
          Minhas trilhas, as missões, o Tema do mês e o aviso de que os responsáveis acompanham,
          numa coluna só sobre o fundo claro, como nas pranchas. */}
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-0">
        {tracks && rankingShown && (leagueData || monthPosition || streak) ? (
          <MyWeekCard
            league={leagueData}
            monthPosition={monthPosition}
            streak={streak}
            name={greetName ?? null}
            photoUrl={avatarPhotoUrl}
          />
        ) : null}
        {tracks ? (
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21.25rem),1fr))]">
            <CurrentTrackCard view={tracks} catalog={bandsCatalog} withReward={rankingShown} />
            <ChallengeInviteCard view={tracks} />
          </div>
        ) : null}
        {tracks ? <MyTracksList view={tracks} /> : null}
        {courses.length > 0 ? <MissionsPanel initial={missionsData} /> : null}
        {challengeData ? <ChallengeCard data={challengeData} /> : null}
        {otherCoursesSection}
        {familyNotice ? <FamilyWatchNotice /> : null}
      </KidsBand>
    </>
  )
}
