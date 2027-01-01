import type { AgeBand } from '@sistemazero/core/age-bands'
import { CourseContentPreview } from '@sistemazero/member-shell/components/course-content-preview'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { requirePurchaseEntry } from '@sistemazero/member-shell/server/previous-course'
import { notFound } from 'next/navigation'
import { EsperandoOMural } from '@/components/kids/curso/esperando-o-mural'
import { CursoNaoAbre } from '@/components/kids/curso/nao-abre'
import { FaltaMostrar } from '@/components/kids/curso/no-mural'
import { Curso, type LugarNaTrilha } from '@/components/kids/curso/tela'
import { KidsBand } from '@/components/kids/kids-band'
import { nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { coursePublicationLesson } from '@/lib/course-badge'
import { type CourseBackTarget, resolveCourseBack } from '@/lib/course-return'
import { modulosDoCurso, oQueVaiAoMural } from '@/lib/curso'
import { courseMuralHref } from '@/lib/kids-walls-screens'
import type { StudyCourseDetailView } from '@/lib/types'
import { familiaHref } from '@/server/familia-url'
import { getMyWallsReadonly } from '@/server/hub'
import { bandTrackReadonly, bandTracksReadonly, getMyCourse } from '@/server/members'
import { lerPartesDaAula } from '@/server/partes-da-aula'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** Um curso: lê o que a tela mostra e o que ele deve ao Mural. */
export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  // `?de=` guarda de onde a pessoa veio (o Início ou uma trilha). Ausente → Aprender.
  searchParams: Promise<{ de?: string }>
}) {
  const [{ slug }, { de }] = await Promise.all([params, searchParams])
  // O contexto já é lido na moldura. Só a consulta da trilha e dos blocos usa o curso.
  const [{ status, body: course }, plataforma, preferencias, session] = await Promise.all([
    getMyCourse(slug),
    getKidsPlatformContext(),
    getPlatformPreferences(),
    getSession(),
  ])
  if (status === 403)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <CursoNaoAbre semAcesso voltar={resolveCourseBack(de)} />
      </KidsBand>
    )
  if (status === 404) notFound()
  if (status !== 200 || !course) throw new Error('Falha ao carregar o curso')
  if (course.viewMode === 'content_preview')
    return (
      <KidsBand tone="creme">
        <CourseContentPreview skin="kids" course={course} />
      </KidsBand>
    )
  if (course.viewMode !== 'study') throw new Error('Resposta de curso inválida.')

  await requirePurchaseEntry(course, session, familiaHref('/conta/compras') ?? '/pais/conta/planos')
  if (!session) throw new Error('Sessão indisponível. Abra a página novamente.')
  // Sem faixa conhecida, a tela é a do meio.
  const faixa = plataforma.presentationBand ?? 'construtor'
  const voltar = resolveCourseBack(de)
  const posicao = lugarNaTrilha(de, course.slug)
  const [partes, relembrar, naTrilha, noMural] = await Promise.all([
    partesDaAulaDeAgora(faixa, course),
    trilhasParaRelembrar(faixa),
    posicao,
    posicao.then((lugar) =>
      noMuralDoCurso({ course, faixa, voltar, areaSlug: lugar?.areaSlug ?? null }),
    ),
  ])
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Curso
        key={`${session.id}:${course.slug}`}
        faixa={faixa}
        course={course}
        voltar={voltar}
        naTrilha={naTrilha}
        partes={partes}
        relembrar={relembrar}
        viewerId={session.id}
        vista={preferencias?.trackView}
        readOnly={isReadonlyImpersonation(session)}
        noMural={noMural}
      />
    </KidsBand>
  )
}

/** Até o Explorador, em que parte a criança está. Vazias com o curso terminado. */
async function partesDaAulaDeAgora(faixa: AgeBand, course: StudyCourseDetailView) {
  if (faixa !== 'faisca' && faixa !== 'explorador') return []
  const agora = modulosDoCurso(course)
    .flatMap((modulo) => modulo.aulas)
    .find((aula) => aula.estado === 'agora')
  return agora ? lerPartesDaAula(course.slug, agora.id) : []
}

/** O Inventor vê, antes de começar, as trilhas de antes que o Members já oferece. */
async function trilhasParaRelembrar(faixa: AgeBand) {
  if (faixa !== 'inventor') return []
  const trilhas = await bandTracksReadonly().catch(() => null)
  return (trilhas?.review ?? []).map(({ id, name }) => ({ id, title: name }))
}

/** A posição do curso quando a pessoa veio de uma trilha (`?de=trilha-<id>`); `null` sem ela. */
async function lugarNaTrilha(de: string | undefined, slug: string): Promise<LugarNaTrilha | null> {
  const id = de?.startsWith('trilha-') ? de.slice('trilha-'.length) : null
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const track = await bandTrackReadonly(id).catch(() => null)
  if (!track || track === 'not-found') return null
  const index = track.items.findIndex((item) => item.kind === 'course' && item.slug === slug)
  return index < 0
    ? null
    : {
        nome: nomeCurtoDaTrilha(track.name),
        areaSlug: track.areaSlug,
        curso: index + 1,
        total: track.items.length,
      }
}

/**
 * O que falta para o projeto do curso chegar ao Mural: mostrar, esperar a confirmação, ou nada
 * (`coursePublicationLesson` diz quando há o que mostrar).
 */
async function noMuralDoCurso({
  course,
  faixa,
  voltar,
  areaSlug,
}: {
  course: StudyCourseDetailView
  faixa: AgeBand
  voltar: CourseBackTarget
  areaSlug: string | null
}) {
  const aula = coursePublicationLesson(course)
  if (!aula) return null
  const entrega = course.id
    ? await shell.hub.myShowcaseDeliveryReadonly(course.id).catch(() => null)
    : null
  const estado = entrega?.status === 200 ? entrega.body?.state : null
  const coisa = oQueVaiAoMural(faixa, areaSlug)
  if (estado === 'pending' || estado === 'delivered')
    return (
      <EsperandoOMural
        faixa={faixa}
        coisa={coisa}
        confirmado={estado === 'delivered'}
        voltar={voltar}
        // Some para quem não lê o Mural dos Criadores pelo degrau da conta.
        mural={courseMuralHref(await getMyWallsReadonly()) ?? null}
      />
    )
  return (
    <FaltaMostrar
      faixa={faixa}
      coisa={coisa}
      href={`/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(aula)}`}
      conferindo={estado == null}
    />
  )
}
