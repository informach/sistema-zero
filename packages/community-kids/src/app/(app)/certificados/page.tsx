import { OwnCertificates } from '@sistemazero/member-shell/components/own-certificates'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import Link from 'next/link'
import { Certificados } from '@/components/kids/explorador/espaco/certificados'
import { EspacoTopo } from '@/components/kids/explorador/espaco/pecas'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { courseState, pickContinueCourse } from '@/lib/course-state'
import { getHomeCourseCollection } from '@/server/home-data'
import { bandTracksReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'

export const dynamic = 'force-dynamic'
export default async function CertificatesPage() {
  const { presentationBand: band } = await getKidsPlatformContext()
  const visual = bandVisual(band)
  if (visual === 'explorador') return <CertificadosDoExplorador />
  const young = band === 'faisca'
  const frase = young
    ? 'Veja os certificados do que você já fez. Você pode pedir ajuda para abrir ou guardar.'
    : 'Consulte os certificados disponíveis. Cada um registra a conclusão indicada; seus projetos e testes continuam no acervo.'
  if (visual)
    // Os certificados no jeito da faixa (redesenho por faixa, 11/12/2026): a volta ao Meu espaço,
    // o topo da faixa e a lista dentro do cartão.
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <Link
          href="/perfil"
          prefetch={false}
          className="fx-botao fx-botao--branco w-fit min-h-12 px-5 text-lg"
        >
          ‹ Meu espaço
        </Link>
        {jeitoDeProjeto(visual) ? (
          <ConstrutorTopo titulo="Certificados" frase={frase} />
        ) : (
          <FaiscaCabecalho titulo="Certificados" fala={['Meus certificados', frase]} />
        )}
        <section className="fx-carta p-5 md:p-6">
          <OwnCertificates skin="kids" />
        </section>
      </KidsBand>
    )
  return (
    <KidsBand tone="creme">
      <header className="py-6">
        <h1 className="sz-display text-3xl">Meus certificados</h1>
        <p className="mt-3 text-lg text-muted-foreground">{frase}</p>
      </header>
      <OwnCertificates skin="kids" copyLink={band === 'arquiteto'} />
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
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <EspacoTopo
        titulo="Meus certificados"
        fala={['Meus certificados', 'Cada curso que você termina vira um certificado.']}
        voltar={{ href: '/perfil', rotulo: 'Voltar para Meu espaço' }}
      />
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
    </KidsBand>
  )
}
