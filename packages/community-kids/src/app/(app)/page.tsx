import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { loadLiveTodayReadonly } from '@sistemazero/member-shell/server/live-today'
import { Suspense } from 'react'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { TemaDoMes } from '@/components/kids/inicio/avisos'
import { SeuDia } from '@/components/kids/inicio/seu-dia'
import { Inicio } from '@/components/kids/inicio/tela'
import { KidsAvatar } from '@/components/kids/kids-avatar'
import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { OwnContinuationNotice } from '@/components/kids/platform-frame'
import { homeModel } from '@/lib/home-model'
import type { DadosDoInicio } from '@/lib/inicio'
import { showChallengeCard } from '@/lib/kids-walls-screens'
import { cursoDoDestaque, ultimosLancamentos } from '@/lib/ultimos-lancamentos'
import { getHomeCourseCollection, getHomeLearningData } from '@/server/home-data'
import { getMyWallsReadonly } from '@/server/hub'
import {
  completarDiaComLiga,
  lerAulaDeAgora,
  lerDiaDoInicio,
  lerParaRetomar,
} from '@/server/inicio'
import {
  checkChallengeAccessReadonly,
  getAvatarReadonly,
  getChallengeReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** O Tema do mês chega depois do destaque e não atrasa o uso da página. */
async function TemaDoMesDoClube() {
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
  return result?.status === 200 && result.body ? <TemaDoMes data={result.body} /> : null
}

async function AvatarDoPerfil() {
  const avatar = await getAvatarReadonly().catch(() => null)
  return (
    <KidsAvatar
      photoUrl={avatar?.status === 200 ? avatar.body?.photoUrl : null}
      className="size-full"
    />
  )
}

async function DiaComLiga({ faixa, dia }: Pick<DadosDoInicio, 'faixa' | 'dia'>) {
  return <SeuDia faixa={faixa} dia={await completarDiaComLiga(dia)} />
}

export default async function HomePage() {
  const collection = await getHomeCourseCollection()
  if (collection?.status === 200 && collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="kids" />
  const [learning, user, platform, encontro] = await Promise.all([
    getHomeLearningData(collection),
    getSession(),
    getKidsPlatformContext(),
    loadLiveTodayReadonly(shell.gateway),
  ])
  // Sem faixa conhecida, a tela é a do meio.
  const faixa = platform.presentationBand ?? 'construtor'
  const { sources, preference } = learning
  const model = homeModel(
    sources,
    preference?.goal,
    faixa !== 'faisca' && preference?.priorBlocks === true,
  )
  const [dia, aula, paraRetomar] = await Promise.all([
    lerDiaDoInicio(faixa),
    lerAulaDeAgora(model.primary?.kind === 'course' ? model.primary.href : undefined),
    lerParaRetomar(faixa),
  ])
  const cursos = learning.collection?.viewMode === 'study' ? learning.collection.courses : []
  const tools = learning.creative?.tools ?? []
  const abre = (id: string) => tools.some((tool) => tool.id === id && tool.state === 'available')
  const comTema =
    faixa !== 'faisca' &&
    faixa !== 'explorador' &&
    tools.some(
      ({ id, state, studioCurriculum }) =>
        id === 'estudio-completo' && state === 'available' && studioCurriculum === 'ready',
    )
  return (
    <>
      <FocusRefresh />
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <Suspense fallback={null}>
          <OwnContinuationNotice />
        </Suspense>
        <Inicio
          faixa={faixa}
          nome={user?.activeProfile?.name ?? user?.firstName ?? null}
          viewerId={user?.id ?? null}
          model={model}
          aula={aula}
          dia={dia}
          quadroDoDia={
            <Suspense fallback={<SeuDia faixa={faixa} dia={dia} />}>
              <DiaComLiga faixa={faixa} dia={dia} />
            </Suspense>
          }
          criacoes={sources.creations
            .flatMap((read) => read.items)
            .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))}
          criacoesFalharam={sources.creations.some((read) => !read.complete)}
          paraRetomar={paraRetomar}
          trilhas={sources.tracks}
          // Os cursos mais novos da faixa, fora o que já está no destaque.
          cursosNovos={ultimosLancamentos(cursos, {
            band: platform.presentationBand,
            excluirSlug: cursoDoDestaque(model.primary),
          })}
          encontro={encontro}
          preferencias={{
            priorBlocks: preference?.priorBlocks,
            priorCode: preference?.priorCode,
            projectTheme: preference?.projectTheme,
          }}
          temPinta={abre('pinta')}
          temPensa={abre('pensa')}
          avisoDaFamilia={Boolean(user?.activeProfile) && faixa !== 'realizador'}
          numeros={<NumerosDaPagina />}
          avatar={
            <Suspense fallback={<KidsAvatar className="size-full" />}>
              {user?.activeProfile ? <AvatarDoPerfil /> : <KidsAvatar className="size-full" />}
            </Suspense>
          }
          temaDoMes={
            comTema ? (
              <Suspense fallback={null}>
                <TemaDoMesDoClube />
              </Suspense>
            ) : null
          }
        />
      </KidsBand>
    </>
  )
}
