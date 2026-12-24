import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isLessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import { loadLiveTodayReadonly } from '@sistemazero/member-shell/server/live-today'
import { Suspense } from 'react'
import {
  type ArqRetomada,
  type ArqSemana,
  ArquitetoHome,
  ParaRetomar,
  ParaRetomarItem,
} from '@/components/kids/arquiteto/arquiteto-home'
import { jaProgramouDe } from '@/components/kids/arquiteto/ja-programou-resposta'
import { BandChip } from '@/components/kids/band-tracks/track-parts'
import { ChallengeCard } from '@/components/kids/challenge-card'
import { ExploradorHome } from '@/components/kids/explorador/explorador-home'
import {
  ExploradorInicio,
  type ExploradorInicioProps,
} from '@/components/kids/explorador/explorador-inicio'
import { partesDaAula } from '@/components/kids/explorador/explorador-parts'
import { FamilyWatchNotice } from '@/components/kids/family-watch-notice'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { FaiscaHome } from '@/components/kids/home/faisca-home'
import { HomeEntry } from '@/components/kids/home/home-entry'
import {
  ChallengeInviteCard,
  CurrentTrackCard,
  MyTracksList,
} from '@/components/kids/home/track-home-cards'
import { UltimosLancamentos } from '@/components/kids/home/ultimos-lancamentos'
import { KidsAvatar } from '@/components/kids/kids-avatar'
import { KidsBand } from '@/components/kids/kids-band'
import { LiveTodayCard } from '@/components/kids/live-today-card'
import { KidsMascot } from '@/components/kids/mascot'
import type { ParaFazerLook } from '@/components/kids/para-fazer/para-fazer'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { bandName, challengeGroups, mainTrack } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { rankingShownFor } from '@/lib/gamification-label'
import { homeModel } from '@/lib/home-model'
import { showChallengeCard } from '@/lib/kids-walls-screens'
import { metaDoDia } from '@/lib/meta-do-dia'
import { cursoDoDestaque, ultimosLancamentos } from '@/lib/ultimos-lancamentos'
import { getHomeCourseCollection, getHomeLearningData } from '@/server/home-data'
import { getMyWallsReadonly } from '@/server/hub'
import {
  ageBandsReadonly,
  checkChallengeAccessReadonly,
  getAvatarReadonly,
  getChallengeReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getMissionsReadonly,
} from '@/server/members'
import { partesDaRetomada } from '@/server/partes-da-aula'
import { getPensaOpenQuestions } from '@/server/pensa-open-questions'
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

/** O dia da semana em São Paulo: 0 = segunda … 6 = domingo (a semana dos dias seguidos). */
function hojeNaSemana(now = new Date()): number {
  const dia = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
  }).format(now)
  return Math.max(0, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(dia))
}

/**
 * A aula de retomada do Arquiteto: o nome, as partes e a parte de agora com o objetivo que a
 * autora escreveu ("Próxima parte: Compare. Escolha o pulo..."). Best-effort: sem a leitura, o
 * herói mostra o curso.
 */
async function retomadaDaAula(href: string | undefined): Promise<ArqRetomada> {
  const vazia: ArqRetomada = { aula: null, partes: [], proxima: null }
  const match = href?.match(/^\/cursos\/([^/?#]+)\/aulas\/([^/?#]+)/)
  if (!match) return vazia
  const lesson = await shell.gateway
    .gatewayFetchReadonly<{
      title?: string
      sections?: Array<{ id: string; title: string; objective?: string }>
      sectionProgress?: Parameters<typeof partesDaAula>[0]
    }>(`/members/courses/${match[1]}/lessons/${match[2]}`, {
      timeoutMs: 1500,
      query: { audience: 'kids' },
    })
    .catch(() => null)
  if (lesson?.status !== 200 || !lesson.body) return vazia
  const progress = lesson.body.sectionProgress
  const agora = progress?.sections.find((secao) => secao.status !== 'completed') ?? null
  const secao = agora ? lesson.body.sections?.find((item) => item.id === agora.id) : null
  return {
    aula: lesson.body.title ?? null,
    partes: partesDaAula(progress),
    proxima: agora ? { titulo: agora.title, objetivo: secao?.objective ?? null } : null,
  }
}

async function PersonalBandChip({
  band,
}: {
  band: NonNullable<Awaited<ReturnType<typeof getKidsPlatformContext>>['presentationBand']>
}) {
  const catalog = await ageBandsReadonly().catch(() => null)
  return <BandChip band={band} catalog={catalog} large />
}

async function FaiscaAvatarDoPerfil() {
  const avatar = await getAvatarReadonly().catch(() => null)
  return (
    <KidsAvatar
      photoUrl={avatar?.status === 200 ? avatar.body?.photoUrl : null}
      className="size-full"
    />
  )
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
  const visual = bandVisual(band)
  const presentation = kidsPlatformPresentation(band)
  const arquiteto = bandTheme(band) === 'arquiteto'
  const model = homeModel(
    learning.sources,
    learning.preference?.goal,
    (visual === 'explorador' || jeitoDeProjeto(visual) || arquiteto) &&
      learning.preference?.priorBlocks === true,
  )
  const greetName = user?.activeProfile?.name ?? user?.firstName ?? null
  const saudacao = saudacaoDoInicio('Olá', greetName)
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
  const look: ParaFazerLook = arquiteto
    ? { kind: 'arquiteto' }
    : visual
      ? { kind: 'faixa', visual }
      : { kind: 'kids' }
  // Os cursos mais novos da faixa, fora o que já está no destaque "Continuar".
  const lancamentos = ultimosLancamentos(courses, {
    band,
    excluirSlug: cursoDoDestaque(model.primary),
  })
  // O Início da Faísca (15/12/2026) e o do Explorador (24/12/2026) levam a novidade e o aviso da
  // família DENTRO deles; as outras faixas seguem com a lista de lançamentos e a faixa do aviso.
  const faiscaInicio =
    !arquiteto && visual !== 'explorador' && !jeitoDeProjeto(visual) && band === 'faisca'
  const novidadeDentro = faiscaInicio || visual === 'explorador'
  const mostraAvisoFamilia = Boolean(user?.activeProfile) && band !== 'realizador'
  return (
    <>
      <FocusRefresh />
      <KidsBand tone="creme" larga={faiscaInicio}>
        <Suspense fallback={null}>
          <OwnContinuationNotice />
        </Suspense>
        {arquiteto ? (
          <ArquitetoInicio
            greetName={greetName}
            model={model}
            creations={learning.sources.creations
              .flatMap((read) => read.items)
              .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
            liveSlot={liveToday ? <LiveTodayCard live={liveToday} /> : null}
            trilha={tracks ? mainTrack(tracks) : null}
            desafio={
              tracks
                ? (challengeGroups(tracks)
                    .flatMap((group) => group.items)
                    .find((item) => !item.done) ?? null)
                : null
            }
            viewerId={user?.id ?? null}
            jaProgramou={jaProgramouDe(learning.preference)}
          />
        ) : visual === 'explorador' ? (
          <InicioDoExplorador
            greetName={greetName}
            model={model}
            creations={learning.sources.creations
              .flatMap((read) => read.items)
              .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
            criacoesFalharam={learning.sources.creations.some((read) => !read.complete)}
            live={liveToday}
            pintaAvailable={pintaAvailable}
            viewerId={user?.id ?? null}
            priorBlocks={learning.preference?.priorBlocks}
            novidade={lancamentos[0] ?? null}
            avisoFamilia={mostraAvisoFamilia}
          />
        ) : jeitoDeProjeto(visual) ? (
          <ProjetoInicio
            faixa={visual}
            pensaAvailable={tools.some((tool) => tool.id === 'pensa' && tool.state === 'available')}
            greetName={greetName}
            model={model}
            creations={learning.sources.creations
              .flatMap((read) => read.items)
              .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
            liveSlot={liveToday ? <LiveTodayCard live={liveToday} /> : null}
            pintaAvailable={pintaAvailable}
            viewerId={user?.id ?? null}
            priorBlocks={learning.preference?.priorBlocks}
            priorCode={learning.preference?.priorCode}
            projectTheme={learning.preference?.projectTheme}
          />
        ) : band === 'faisca' ? (
          <FaiscaHome
            greetName={greetName}
            avatar={user?.activeProfile ? <FaiscaAvatarDoPerfil /> : null}
            model={model}
            creations={learning.sources.creations
              .flatMap((read) => read.items)
              .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
            liveSlot={liveToday ? <LiveTodayCard live={liveToday} /> : null}
            pintaAvailable={pintaAvailable}
            novidade={lancamentos[0] ?? null}
            avisoFamilia={mostraAvisoFamilia ? <FamilyWatchNotice variante="faisca" /> : null}
          />
        ) : (
          <>
            <header className="mb-6 flex flex-wrap items-center gap-4">
              {/* Marco C (C5): o Realizador não tem mascote nas páginas. */}
              {band === 'realizador' ? null : (
                <span
                  aria-hidden
                  className="grid size-16 place-items-center rounded-2xl bg-(--sz-kids-amarelo)"
                >
                  <KidsMascot expression="happy" className="size-12" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="sz-display text-3xl md:text-4xl">{saudacao.titulo}</h1>
                  <ZappyOuvirButton
                    textos={[saudacao.texto]}
                    saudacao={saudacao.catalogo}
                    compacto
                    rotulo="Ouvir a saudação"
                  />
                </div>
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
        {novidadeDentro ? null : <UltimosLancamentos courses={lancamentos} look={look} />}
      </KidsBand>
      {/* As faixas da proposta visual levam a trilha para o Aprender; o Início fica no projeto. */}
      {tracks && !visual && !arquiteto && model.state !== 'start' ? (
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
      {mostraAvisoFamilia && !novidadeDentro ? (
        <KidsBand tone="menta">
          <FamilyWatchNotice />
        </KidsBand>
      ) : null}
    </>
  )
}

type DoServidor = 'partes' | 'numeros' | 'missoes' | 'liga' | 'rankingShown'

/** Os números, as missões, a liga e as partes da aula do Início (todos best-effort). */
async function lerNumerosDoInicio(
  model: ReturnType<typeof homeModel>,
): Promise<Pick<ExploradorInicioProps, DoServidor>> {
  const [gamification, missions, league, partes] = await Promise.all([
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getMissionsReadonly().catch(() => null),
    getLeagueReadonly().catch(() => null),
    model.primary?.kind === 'course' ? partesDaRetomada(model.primary.href) : Promise.resolve([]),
  ])
  const g = gamification?.status === 200 ? gamification.body : null
  return {
    partes,
    numeros: g
      ? {
          dias: g.streak.current,
          semana: g.streak.weekDays,
          hoje: hojeNaSemana(),
          moedas: g.coins?.unlimited ? null : (g.coins?.balance ?? null),
          xp: g.xp,
          mostrarDias: parentShowsStreak(g),
          meta: metaDoDia(g.streak.xpToday),
        }
      : null,
    missoes: missions?.status === 200 ? (missions.body?.daily ?? []) : [],
    liga: league?.status === 200 ? league.body : null,
    rankingShown: rankingShownFor(g),
  }
}

/** O Início do Explorador com o que é lido aqui. */
async function InicioDoExplorador(props: Omit<ExploradorInicioProps, DoServidor>) {
  return <ExploradorInicio {...props} {...(await lerNumerosDoInicio(props.model))} />
}

/** O Início do Construtor e do Inventor com o que é lido aqui. */
async function ProjetoInicio(props: Omit<Parameters<typeof ExploradorHome>[0], DoServidor>) {
  return <ExploradorHome {...props} {...(await lerNumerosDoInicio(props.model))} />
}

/** O Início do Arquiteto com a semana, a liga e a aula de retomada (lidas aqui, best-effort). */
async function ArquitetoInicio(
  props: Omit<
    Parameters<typeof ArquitetoHome>[0],
    | 'bandName'
    | 'gamification'
    | 'semana'
    | 'liga'
    | 'rankingShown'
    | 'missoes'
    | 'retomada'
    | 'paraRetomar'
  >,
) {
  const [gamification, league, missions, catalog, retomada, duvidas, testes] = await Promise.all([
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getLeagueReadonly().catch(() => null),
    getMissionsReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
    props.model.primary?.kind === 'course'
      ? retomadaDaAula(props.model.primary.href)
      : Promise.resolve<ArqRetomada>({ aula: null, partes: [], proxima: null }),
    getPensaOpenQuestions(),
    shell.members
      .getFailingStudentTestRunsReadonly()
      .then((r) => (r.status === 200 && Array.isArray(r.body) ? r.body : []))
      .catch(() => []),
  ])
  // Os testes que falharam no Estúdio livre (os da aula abrem pela própria aula).
  const falharam = testes.filter((run) => !isLessonStudioProjectId(run.projectId)).slice(0, 2)
  const paraRetomar =
    duvidas.length || falharam.length ? (
      <ParaRetomar>
        {falharam.map((run) => (
          <ParaRetomarItem
            key={`teste:${run.projectId}`}
            href={`/estudio?projeto=${encodeURIComponent(run.projectId)}`}
            tipo="teste"
            titulo={`Caso "${run.firstFailed ?? 'um teste'}" falhou`}
            detalhe={`${run.projectName} · Estúdio · ${run.passed} de ${run.total} passaram`}
          />
        ))}
        {duvidas.slice(0, 3 - falharam.length).map((duvida) => (
          <ParaRetomarItem
            key={`${duvida.boardId}:${duvida.nodeId}`}
            href={`/pensa?quadro=${encodeURIComponent(duvida.boardId)}`}
            tipo="duvida"
            titulo={duvida.text.length > 90 ? `${duvida.text.slice(0, 89)}…` : duvida.text}
            detalhe={`Dúvida aberta · ${duvida.boardTitle} · Pensa`}
          />
        ))}
      </ParaRetomar>
    ) : null
  const g = gamification?.status === 200 ? (gamification.body ?? null) : null
  const liga = league?.status === 200 ? (league.body ?? null) : null
  const semana: ArqSemana | null = g
    ? {
        xpSemana: liga?.entries.find((entry) => entry.isMe)?.weeklyXp ?? null,
        diasSeguidos: g.streak.current,
        dias: g.streak.weekDays,
        hoje: hojeNaSemana(),
        mostrarDias: parentShowsStreak(g),
      }
    : null
  return (
    <ArquitetoHome
      {...props}
      bandName={bandName('arquiteto', catalog)}
      gamification={g}
      semana={semana}
      liga={liga}
      rankingShown={rankingShownFor(g)}
      missoes={missions?.status === 200 ? (missions.body?.daily ?? []) : []}
      retomada={retomada}
      paraRetomar={paraRetomar}
    />
  )
}
