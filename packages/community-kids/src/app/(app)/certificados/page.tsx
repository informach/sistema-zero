import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { Certificados } from '@/components/kids/explorador/espaco/certificados'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { bandVisual } from '@/lib/band-visual'
import { courseState, pickContinueCourse } from '@/lib/course-state'
import { getHomeCourseCollection } from '@/server/home-data'
import { bandTracksReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'
const FRASE = 'Um para cada curso que você terminou.'

export default async function CertificatesPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo="Meus certificados"
        frase={FRASE}
        fala={['Meus certificados', FRASE]}
        voltar={voltarPara('/perfil')}
      />
      {band === 'explorador' ? (
        <CertificadosDoExplorador />
      ) : bandVisual(band) ? (
        <section className="fx-carta p-5 md:p-6">
          <OwnCertificates skin="kids" />
        </section>
      ) : (
        <OwnCertificates skin="kids" copyLink={band === 'arquiteto'} />
      )}
    </KidsBand>
  )
}

/** O Explorador (proposta de 24/12/2026): os certificados com a capa do curso e o próximo. */
async function CertificadosDoExplorador() {
  const [colecao, trilhas] = await Promise.all([
    getHomeCourseCollection().catch(() => null),
    bandTracksReadonly().catch(() => null),
  ])
  const cursos = (colecao?.status === 200 ? studyCoursesOf(colecao.body) : null) ?? []
  const proximo = pickContinueCourse(cursos, trilhas)
  const faltam = proximo ? proximo.progress.totalLessons - proximo.progress.completedLessons : 0
  return (
    <Certificados
      capas={Object.fromEntries(
        cursos.flatMap((curso) =>
          curso.coverImageUrl ? [[curso.title, curso.coverImageUrl]] : [],
        ),
      )}
      proximo={
        proximo && faltam > 0
          ? {
              titulo: proximo.title,
              faltam,
              href:
                courseState(proximo) === 'continue' && proximo.continueLessonId
                  ? `/cursos/${encodeURIComponent(proximo.courseSlug)}/aulas/${encodeURIComponent(proximo.continueLessonId)}`
                  : `/cursos/${encodeURIComponent(proximo.courseSlug)}`,
            }
          : null
      }
    />
  )
}
