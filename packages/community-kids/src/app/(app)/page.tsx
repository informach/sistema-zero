import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { loadLiveTodayReadonly } from '@sistemazero/member-shell/server/live-today'
import { Suspense } from 'react'
import { BandChip } from '@/components/kids/band-tracks/track-parts'
import { ChallengeCard } from '@/components/kids/challenge-card'
import { CourseCard } from '@/components/kids/course-card'
import { FamilyWatchNotice } from '@/components/kids/family-watch-notice'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { FaiscaHome } from '@/components/kids/home/faisca-home'
import { HomeEntry } from '@/components/kids/home/home-entry'
import {
  ChallengeInviteCard,
  CurrentTrackCard,
  MyTracksList,
} from '@/components/kids/home/track-home-cards'
import { KidsBand } from '@/components/kids/kids-band'
import { LiveTodayCard } from '@/components/kids/live-today-card'
import { KidsMascot } from '@/components/kids/mascot'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { COURSE_STATE_RANK, courseState } from '@/lib/course-state'
import { homeModel } from '@/lib/home-model'
import { showChallengeCard } from '@/lib/kids-walls-screens'
import { getHomeCourseCollection, getHomeLearningData } from '@/server/home-data'
import { getMyWallsReadonly } from '@/server/hub'
import {
  ageBandsReadonly,
  checkChallengeAccessReadonly,
  getChallengeReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Informações opcionais são transmitidas depois da ação principal e não atrasam seu uso. */
async function CommunitySuggestion({ allowed }: { allowed: boolean }) {
  if (!allowed) return null
  const [walls, access] = await Promise.all([
    getMyWallsReadonly(),
    checkChallengeAccessReadonly().catch(() => null),
  ])
  if (
    !showChallengeCard(walls) ||
    access?.status !== 200 ||
    access.body?.access?.['clube-dos-criadores'] !== true ||
    access.body?.access?.['estudio-completo'] !== true
  )
    return null
  const result = await getChallengeReadonly().catch(() => null)
  return result?.status === 200 && result.body ? (
    <KidsBand tone="creme">
      <ChallengeCard data={result.body} />
    </KidsBand>
  ) : null
}

async function PersonalBandChip({
  band,
}: {
  band: NonNullable<Awaited<ReturnType<typeof getKidsPlatformContext>>['presentationBand']>
}) {
  const catalog = await ageBandsReadonly().catch(() => null)
  return <BandChip band={band} catalog={catalog} large />
}

export default async function HomePage() {
  const collection = await getHomeCourseCollection()
  if (collection?.status === 200 && collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="kids" />
  if (collection?.status !== 200) {
    const learning = await getHomeLearningData(collection)
    return (
      <KidsBand tone="creme">
        <HomeEntry band={null} model={homeModel(learning.sources)} />
      </KidsBand>
    )
  }
  const [learning, user, platform, liveToday] = await Promise.all([
    getHomeLearningData(collection),
    getSession(),
    getKidsPlatformContext(),
    loadLiveTodayReadonly(shell.gateway),
  ])
  const band = platform.presentationBand
  const presentation = kidsPlatformPresentation(band)
  const model = homeModel(learning.sources, learning.preference?.goal)
  const greetName = user?.activeProfile?.name ?? user?.firstName ?? null
  const courses = learning.collection?.viewMode === 'study' ? learning.collection.courses : []
  const tracks = learning.sources.tracks
  const tools = learning.creative?.tools ?? []
  const pintaAvailable = tools.some((tool) => tool.id === 'pinta' && tool.state === 'available')
  const bandBadge = band ? (
    <Suspense fallback={<BandChip band={band} catalog={null} large />}>
      <PersonalBandChip band={band} />
    </Suspense>
  ) : null
  const primary = (
    <>
      {liveToday ? <LiveTodayCard live={liveToday} /> : null}
      <HomeEntry band={band} model={model} />
    </>
  )
  const inTracks = new Set(
    tracks
      ? [...tracks.official, ...tracks.free, ...tracks.review]
          .flatMap((track) => track.items)
          .concat([...tracks.allAges, ...(tracks.challenges?.items ?? [])])
          .flatMap((item) => (item.kind === 'course' && item.slug ? [item.slug] : []))
      : [],
  )
  const otherCourses = courses
    .filter((course) => !inTracks.has(course.courseSlug))
    .sort((a, b) => COURSE_STATE_RANK[courseState(a)] - COURSE_STATE_RANK[courseState(b)])
  return (
    <>
      <FocusRefresh />
      <KidsBand tone="creme">
        <Suspense fallback={null}>
          <OwnContinuationNotice />
        </Suspense>
        {band === 'faisca' ? (
          <FaiscaHome
            greetName={greetName}
            model={model}
            creations={learning.sources.creations
              .flatMap((read) => read.items)
              .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
            liveSlot={liveToday ? <LiveTodayCard live={liveToday} /> : null}
            pintaAvailable={pintaAvailable}
          />
        ) : (
          <>
            <header className="mb-6 flex flex-wrap items-center gap-4">
              <span
                aria-hidden
                className="grid size-16 place-items-center rounded-2xl bg-(--sz-kids-amarelo)"
              >
                <KidsMascot expression="happy" className="size-12" />
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="sz-display text-3xl md:text-4xl">
                  Olá{greetName ? `, ${greetName}` : ''}!
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                  {model.state === 'resume'
                    ? presentation.resumeTitle
                    : presentation.startDescription}
                </p>
              </div>
              {bandBadge}
            </header>
            {primary}
          </>
        )}
        {otherCourses.length ? (
          <details className="kids-carta mt-6 p-5">
            <summary className="min-h-11 cursor-pointer font-bold">
              Outros cursos disponíveis
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {otherCourses.map((course) => (
                <CourseCard key={course.courseSlug} course={course} />
              ))}
            </div>
          </details>
        ) : null}
      </KidsBand>
      {tracks && band !== 'faisca' && model.state !== 'start' ? (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-0">
          <CurrentTrackCard view={tracks} catalog={null} withReward={false} />
          <ChallengeInviteCard view={tracks} />
          <details className="kids-carta p-5">
            <summary className="min-h-11 cursor-pointer font-bold">
              Explorar outros percursos
            </summary>
            <MyTracksList view={tracks} />
          </details>
        </KidsBand>
      ) : null}
      <Suspense fallback={null}>
        <CommunitySuggestion
          allowed={
            band !== null &&
            !['faisca', 'explorador'].includes(band) &&
            tools.some(
              (tool) =>
                tool.id === 'estudio-completo' &&
                tool.state === 'available' &&
                tool.studioCurriculum === 'ready',
            )
          }
        />
      </Suspense>
      {user?.activeProfile && band !== 'realizador' ? (
        <KidsBand tone="menta">
          <FamilyWatchNotice />
        </KidsBand>
      ) : null}
    </>
  )
}
