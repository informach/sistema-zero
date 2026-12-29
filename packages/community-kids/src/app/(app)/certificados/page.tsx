import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { MeusCertificados } from '@/components/kids/espaco/certificados'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { courseState, pickContinueCourse } from '@/lib/course-state'
import { getHomeCourseCollection } from '@/server/home-data'
import { bandTracksReadonly } from '@/server/members'

export const dynamic = 'force-dynamic'
const FRASE = 'Um para cada curso que você terminou.'

export default async function CertificatesPage() {
  const [colecao, trilhas] = await Promise.all([
    getHomeCourseCollection().catch(() => null),
    bandTracksReadonly().catch(() => null),
  ])
  const cursos = (colecao?.status === 200 ? studyCoursesOf(colecao.body) : null) ?? []
  const curso = pickContinueCourse(cursos, trilhas)
  const faltam = curso ? curso.progress.totalLessons - curso.progress.completedLessons : 0
  const comecado = curso ? courseState(curso) === 'continue' : false
  const pagina = curso ? `/cursos/${encodeURIComponent(curso.courseSlug)}` : ''
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Meus certificados"
        frase={FRASE}
        fala={['Meus certificados', FRASE]}
        voltar={voltarPara('/perfil')}
      />
      <MeusCertificados
        capas={Object.fromEntries(
          cursos.flatMap(({ title, coverImageUrl }) =>
            coverImageUrl ? [[title, coverImageUrl]] : [],
          ),
        )}
        proximo={
          curso && faltam > 0
            ? {
                titulo: curso.title,
                capa: curso.coverImageUrl ?? null,
                faltam,
                href:
                  comecado && curso.continueLessonId
                    ? `${pagina}/aulas/${encodeURIComponent(curso.continueLessonId)}`
                    : pagina,
                comecado,
              }
            : null
        }
      />
    </KidsBand>
  )
}
