import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { CourseContentPreview } from '@sistemazero/member-shell/components/course-content-preview'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { courseAccessPeriodText } from '@sistemazero/member-shell/lib/course-view'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArquitetoCurso } from '@/components/kids/arquiteto/arquiteto-curso'
import { KidsBackButton } from '@/components/kids/back-button'
import { CourseList } from '@/components/kids/course-list'
import { CourseTrail } from '@/components/kids/course-trail'
import { CursoDoExplorador, JogoNoMural } from '@/components/kids/explorador/curso-do-explorador'
import { aulasDoCurso, ExploradorCurso } from '@/components/kids/explorador/explorador-curso'
import type { ParteDaAula } from '@/components/kids/explorador/explorador-parts'
import { FaiscaCursoHeroi } from '@/components/kids/faisca/faisca-curso-heroi'
import { FaiscaAulasDoCurso } from '@/components/kids/faixa/curso-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import { LearningView } from '@/components/kids/learning-view'
import { PublicationStatus } from '@/components/kids/publication-status'
import { nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { coursePublicationLesson } from '@/lib/course-badge'
import { resolveCourseBack } from '@/lib/course-return'
import { courseMuralHref } from '@/lib/kids-walls-screens'
import type { StudyCourseDetailView } from '@/lib/types'
import { getMyWallsReadonly } from '@/server/hub'
import { bandTrackReadonly, bandTracksReadonly, getMyCourse } from '@/server/members'
import { lerPartesDaAula } from '@/server/partes-da-aula'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  // `?de=` guarda de onde a criança veio (a home ou uma trilha). Ausente → Trilhas.
  searchParams: Promise<{ de?: string }>
}) {
  const [{ slug }, { de }] = await Promise.all([params, searchParams])
  const { status, body } = await getMyCourse(slug)
  if (status === 404 || status === 403) notFound()
  if (status !== 200 || !body) throw new Error('Falha ao carregar o curso')
  const course = body
  if (course.viewMode === 'content_preview')
    return (
      <KidsBand tone="creme">
        <CourseContentPreview skin="kids" course={course} />
      </KidsBand>
    )
  if (course.viewMode !== 'study') throw new Error('Resposta de curso inválida.')

  const [platform, preferences, session] = await Promise.all([
    getKidsPlatformContext(),
    getPlatformPreferences(),
    getSession(),
  ])
  if (!session) throw new Error('Sessão indisponível. Abra a página novamente.')
  const accessPeriod = courseAccessPeriodText(course.accessPeriod)
  // A aula do projeto do Mural quando a publicação está pendente (lote FC1: vale para todo curso).
  const publicationLessonId = coursePublicationLesson(course)
  const pendingPublication = publicationLessonId !== null
  const delivery =
    pendingPublication && course.id
      ? await shell.hub.myShowcaseDeliveryReadonly(course.id).catch(() => null)
      : null
  const deliveryState = delivery?.status === 200 ? delivery.body?.state : null
  // O "Abrir o Mural" do aviso de publicação (lote 17): some para quem não lê o Mural dos
  // Criadores pelo degrau da conta. Só lido com o aviso na tela.
  const muralHref =
    deliveryState === 'pending' || deliveryState === 'delivered'
      ? courseMuralHref(await getMyWallsReadonly())
      : undefined
  const back = resolveCourseBack(de)
  // A Faísca abre o curso com o herói da cena; o Explorador, com o herói das partes, as aulas em
  // cartões e o que o curso dá (24/12/2026).
  const visual = bandVisual(platform.presentationBand)
  const faisca = visual === 'faisca'
  // O Construtor usa o Curso do Explorador um passo menor (prancha P4 da proposta dele).
  const explorador = visual === 'explorador' || jeitoDeProjeto(visual)
  // O Inventor vê "Antes de começar" com as trilhas para relembrar que o Members já oferece.
  const relembrar =
    visual === 'inventor'
      ? ((await bandTracksReadonly().catch(() => null))?.review ?? []).map((track) => ({
          id: track.id,
          title: track.name,
        }))
      : []
  const arquiteto = bandTheme(platform.presentationBand) === 'arquiteto'
  return (
    <>
      {arquiteto ? (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-6 md:pt-8">
          <ArquitetoCurso
            course={course}
            voltar={back}
            posicao={await posicaoNaTrilha(de, course.slug)}
            caminho={<CourseTrail course={course} />}
            viewerId={session.id}
            initialView={preferences?.trackView}
            readOnly={isReadonlyImpersonation(session)}
          />
        </KidsBand>
      ) : visual === 'explorador' ? (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-6 md:pt-8">
          <CursoDoExplorador
            course={course}
            voltar={back}
            posicao={await posicaoNaTrilha(de, course.slug, true)}
            partes={await partesDaAulaDeAgora(course)}
          />
        </KidsBand>
      ) : jeitoDeProjeto(visual) ? (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-6 md:pt-8">
          <KidsBackButton href={back.href} label={back.label} showLabel className="shrink-0" />
          <ExploradorCurso course={course} faixa={visual} antesDeComecar={relembrar} />
        </KidsBand>
      ) : faisca ? (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6 pt-6 pb-2 md:pt-8">
          <KidsBackButton href={back.href} label={back.label} showLabel className="shrink-0" />
          <FaiscaCursoHeroi
            titulo={course.title}
            frase={course.subtitle}
            capa={course.coverImageUrl}
            concluidas={course.progress.completedLessons}
            total={course.progress.totalLessons}
          />
        </KidsBand>
      ) : (
        <KidsBand tone="creme" innerClassName="pt-6 pb-2 md:pt-8 md:pb-2">
          <div className="mx-auto flex w-full max-w-[40rem] items-center justify-start gap-4">
            <KidsBackButton href={back.href} label={back.label} showLabel className="shrink-0" />
            <h1 className="sz-display min-w-0 text-left text-[clamp(1.125rem,3vw,1.75rem)] leading-tight [overflow-wrap:anywhere]">
              {course.title}
            </h1>
          </div>
        </KidsBand>
      )}

      {faisca || explorador || arquiteto ? null : (
        <KidsBand tone="creme">
          <LearningOrientation band={platform.presentationBand} />
        </KidsBand>
      )}
      {accessPeriod ? (
        <KidsBand tone="creme">
          <p
            className={
              visual ? 'fx-carta-plana px-5 py-3 font-bold' : 'mb-5 text-sm text-muted-foreground'
            }
          >
            {accessPeriod}
          </p>
        </KidsBand>
      ) : null}

      {/* A régua saiu: quem separa as partes agora é a troca de FAIXA. */}
      {pendingPublication && (deliveryState === 'pending' || deliveryState === 'delivered') ? (
        <KidsBand tone="amarelo">
          <PublicationStatus state={deliveryState} muralHref={muralHref} />
        </KidsBand>
      ) : pendingPublication && visual === 'explorador' && publicationLessonId ? (
        <KidsBand tone="creme">
          <JogoNoMural
            href={`/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(publicationLessonId)}`}
            conferindo={deliveryState == null}
          />
        </KidsBand>
      ) : pendingPublication ? (
        <KidsBand tone={visual ? 'creme' : 'amarelo'}>
          <section
            id="publicar"
            className={
              visual
                ? 'fx-carta scroll-mt-20 p-6 shadow-[0_0_0_3px_#ffc02e,0_5px_0_3px_#b98100] md:p-7'
                : 'kids-carta scroll-mt-20 p-6 md:p-7'
            }
          >
            <p className="font-extrabold text-primary text-xs uppercase tracking-[0.12em]">
              Aulas concluídas · publicação pendente
            </p>
            <h2 className="sz-display mt-2 text-xl md:text-[1.625rem]">
              Seu projeto também faz parte da conquista
            </h2>
            {deliveryState == null ? (
              <p role="status" className="mt-3 text-sm text-muted-foreground">
                Se você acabou de compartilhar, a confirmação pode estar a caminho. Ainda não
                conseguimos consultar a publicação; você pode conferir seu jogo no Mural.
              </p>
            ) : null}
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Abra a aula do projeto, confira a versão que você criou e use Compartilhar no Estúdio.
              Depois que a publicação for confirmada, o seu jogo aparece no Mural para a turma
              jogar.
            </p>
            {publicationLessonId ? (
              <Link
                href={`/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(publicationLessonId)}`}
                className="sz-btn-gradient mt-5 px-6"
              >
                Abrir projeto para publicar
              </Link>
            ) : null}
          </section>
        </KidsBand>
      ) : null}

      {/* O cabeçalho e a trilha dividem a mesma régua estreita. No Explorador as aulas já estão
          nos cartões do curso. */}
      {faisca ? (
        <KidsBand tone="creme" innerClassName="pt-2">
          <FaiscaAulasDoCurso course={course} />
        </KidsBand>
      ) : explorador || arquiteto ? null : (
        <KidsBand tone="ceu" innerClassName="pt-8 md:pt-10">
          <LearningView
            key={`${session.id}:${course.id}`}
            viewerId={session.id}
            readOnly={isReadonlyImpersonation(session)}
            initialView={
              preferences?.trackView ?? kidsLearningGuidance(platform.presentationBand).view
            }
            path={<CourseTrail course={course} />}
            list={<CourseList course={course} />}
          />
        </KidsBand>
      )}
    </>
  )
}

/** As partes da aula em que a criança está (o herói do Explorador); vazias com o curso terminado. */
async function partesDaAulaDeAgora(course: StudyCourseDetailView): Promise<ParteDaAula[]> {
  const agora = aulasDoCurso(course).find((aula) => aula.estado === 'agora')
  return agora ? lerPartesDaAula(course.slug, agora.id) : []
}

/**
 * "Curso 4 de 9" quando a criança veio de uma trilha (`?de=trilha-<id>`); `null` sem ela. Com o
 * nome da trilha, "Criação de Jogos · curso 4 de 9".
 */
async function posicaoNaTrilha(
  de: string | undefined,
  slug: string,
  comNome = false,
): Promise<string | null> {
  const id = de?.startsWith('trilha-') ? de.slice('trilha-'.length) : null
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const track = await bandTrackReadonly(id).catch(() => null)
  if (!track || track === 'not-found') return null
  const index = track.items.findIndex((item) => item.kind === 'course' && item.slug === slug)
  if (index < 0) return null
  const posicao = `${index + 1} de ${track.items.length}`
  return comNome ? `${nomeCurtoDaTrilha(track.name)} · curso ${posicao}` : `Curso ${posicao}`
}
