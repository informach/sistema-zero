import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import { redirect } from 'next/navigation'
import { AprenderLista, ComoAprender } from '@/components/kids/faixa/aprender-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { ParaFazerDestaque, type ParaFazerLook } from '@/components/kids/para-fazer/para-fazer'
import { bandName } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto, jeitoPequeno } from '@/lib/band-visual'
import { ageBandsReadonly, bandTracksReadonly } from '@/server/members'
import { readKidsParaFazer } from '@/server/para-fazer'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Aprender (Marco C, C1, pranchas XX-1): uma coluna só, nas 7 faixas. O título (e, do Arquiteto em
 * diante, "Como aprender" recolhível), o "Para fazer" (até 3 e "Ver tudo"), as trilhas da faixa em
 * lista (a em andamento primeiro e maior, o desafio da faixa seguinte por último) e "Para
 * relembrar" no fim. A liga e as missões ficam no Início; o mapa, o "Caminho/Lista" e o recado
 * "Para o adulto" ficam na página da trilha. O que aparece é decidido no Members.
 */
export default async function TrilhasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const platform = await getKidsPlatformContext()
  const band = platform.presentationBand
  const adulto = band === 'realizador'
  const visual = bandVisual(band)
  const tema = bandTheme(band)
  const [view, catalog, collection, paraFazer] = await Promise.all([
    bandTracksReadonly(),
    ageBandsReadonly(),
    shell.gateway
      .gatewayFetchReadonly<NativeCourseCollectionView>('/members/courses', {
        timeoutMs: 1500,
        query: { audience: 'kids' },
      })
      .catch(() => null),
    readKidsParaFazer({ withFamily: !adulto }).catch(() => null),
  ])
  if (!view) throw new Error('Não foi possível abrir as trilhas agora. Tente de novo.')
  const faixa = view.band.band
  const look: ParaFazerLook =
    tema === 'arquiteto'
      ? { kind: 'arquiteto' }
      : visual
        ? { kind: 'faixa', visual }
        : { kind: 'kids' }
  // Curso só aparece dentro de trilha: a coleção serve apenas para a aula da escola abrir em casa.
  const study =
    collection?.status === 200 && collection.body?.viewMode === 'study' ? collection.body : null
  // Os cursos da criança por id, para a aula da escola abrir em casa (o mesmo do "Para fazer").
  const cursosPorId = new Map(
    (study?.courses ?? []).map((course) => [course.courseId, course.courseSlug]),
  )
  const guia = kidsLearningGuidance(band)
  const frase = jeitoPequeno(visual)
    ? 'Escolha uma trilha ou o que a escola e a família pediram.'
    : jeitoDeProjeto(visual)
      ? guia.title
      : faixa
        ? `Trilhas da faixa ${bandName(faixa, catalog)}. Escolha e vá no seu ritmo.`
        : 'Trilhas com cursos e atividades. Escolha e vá no seu ritmo.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <AltoDaPagina
        titulo="Aprender"
        frase={frase}
        fala={['Aprender', frase]}
        numeros={visual === 'explorador' ? null : <NumerosDaPagina />}
      />

      {!faixa ? (
        <p
          role="status"
          className={
            visual ? 'fx-carta-plana p-5 font-bold' : 'm-0 rounded-2xl bg-white px-5 py-4 font-bold'
          }
        >
          Não conseguimos identificar a faixa deste perfil. As propostas já disponíveis continuam
          aqui. Você pode pedir ajuda à equipe para conferir o cadastro.
        </p>
      ) : null}

      {tema ? <ComoAprender band={band} look={look} /> : null}

      <AprenderLista
        look={look}
        band={band}
        view={view}
        catalog={catalog}
        paraFazer={
          paraFazer ? (
            <ParaFazerDestaque
              view={paraFazer}
              look={look}
              adulto={adulto}
              courseSlugs={cursosPorId}
            />
          ) : null
        }
      />
    </KidsBand>
  )
}
