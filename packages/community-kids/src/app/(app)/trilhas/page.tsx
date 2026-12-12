import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import { redirect } from 'next/navigation'
import { ArqFaixa, ArqStats } from '@/components/kids/arquiteto/arquiteto-parts'
import { ConstrutorTopo, ExploradorNumeros } from '@/components/kids/explorador/explorador-parts'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { AprenderLista, ComoAprender } from '@/components/kids/faixa/aprender-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { ParaFazerDestaque, type ParaFazerLook } from '@/components/kids/para-fazer/para-fazer'
import { bandName } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { ageBandsReadonly, bandTracksReadonly, getGamificationReadonly } from '@/server/members'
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
  // Os números no alto: o Explorador, o Construtor e o Inventor (`ExploradorNumeros`) e o Arquiteto.
  const comNumeros = (visual !== null && visual !== 'faisca') || tema === 'arquiteto'
  const [view, catalog, collection, paraFazer, gamification] = await Promise.all([
    bandTracksReadonly(),
    ageBandsReadonly(),
    shell.gateway
      .gatewayFetchReadonly<NativeCourseCollectionView>('/members/courses', {
        timeoutMs: 1500,
        query: { audience: 'kids' },
      })
      .catch(() => null),
    readKidsParaFazer({ withFamily: !adulto }).catch(() => null),
    comNumeros ? getGamificationReadonly({ withRanking: true }).catch(() => null) : null,
  ])
  if (!view) throw new Error('Não foi possível abrir as trilhas agora. Tente de novo.')
  const g = gamification?.status === 200 ? gamification.body : null
  const faixa = view.band.band
  const look: ParaFazerLook =
    tema === 'arquiteto'
      ? { kind: 'arquiteto' }
      : visual
        ? { kind: 'faixa', visual }
        : { kind: 'kids' }
  const courseSlugs = new Set(
    [...view.official, ...view.free, ...view.review]
      .flatMap((track) => track.items)
      .concat([...view.allAges, ...(view.challenges?.items ?? [])])
      .flatMap((item) => (item.slug ? [item.slug] : [])),
  )
  const study =
    collection?.status === 200 && collection.body?.viewMode === 'study' ? collection.body : null
  const extraCourses = study
    ? study.courses.filter((course) => !courseSlugs.has(course.courseSlug))
    : []
  // Os cursos da criança por id, para a aula da escola abrir em casa (o mesmo do "Para fazer").
  const cursosPorId = new Map(
    (study?.courses ?? []).map((course) => [course.courseId, course.courseSlug]),
  )
  const numeros = g ? (
    <ExploradorNumeros
      dias={g.streak.current}
      moedas={g.coins?.unlimited ? null : (g.coins?.balance ?? null)}
      xp={g.xp}
      mostrarDias={parentShowsStreak(g)}
    />
  ) : null
  const guia = kidsLearningGuidance(band)
  const frase = faixa
    ? `Trilhas da faixa ${bandName(faixa, catalog)}. Escolha e vá no seu ritmo.`
    : 'Trilhas com cursos e atividades. Escolha e vá no seu ritmo.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      {visual === 'faisca' || visual === 'explorador' ? (
        <FaiscaCabecalho
          titulo="Aprender"
          fala={['Aprender', 'Escolha uma trilha ou o que a escola e a família pediram.']}
          extra={visual === 'explorador' ? numeros : <FaiscaApoios />}
        />
      ) : jeitoDeProjeto(visual) ? (
        <ConstrutorTopo titulo="Aprender" frase={guia.title} extra={numeros} />
      ) : (
        <header className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h1 className="sz-display text-[2.375rem] leading-tight">Aprender</h1>
            <p className="m-0 font-bold text-(--sz-ink-muted) text-[1.0625rem]">{frase}</p>
          </div>
          {tema === 'arquiteto' ? (
            <div className="flex flex-col items-end gap-2">
              <ArqFaixa band="arquiteto" nome={bandName('arquiteto', catalog)} />
              <ArqStats gamification={g} />
            </div>
          ) : null}
        </header>
      )}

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
        cursos={extraCourses}
        cursosFalharam={collection === null || collection.status !== 200}
      />
    </KidsBand>
  )
}
