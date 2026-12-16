import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { PageBand, PageBody } from '@/components/community/page'
import { ChildWeekSection } from '@/components/familia/home/child-week'
import { ComunidadeCard } from '@/components/familia/home/comunidade-card'
import { ContinueCard } from '@/components/familia/home/continue-card'
import { JogoPublicado, jogoMaisRecente } from '@/components/familia/home/jogo-publicado'
import { ParaVoce } from '@/components/familia/home/para-voce'
import { PorOndeSeguir, VagaParaCrianca } from '@/components/familia/home/por-onde-seguir'
import { PrecisaDeVoce } from '@/components/familia/home/precisa-de-voce'
import { ProximoCurso } from '@/components/familia/home/proximo-curso'
import { ProximosDias } from '@/components/familia/home/proximos-dias'
import { RecadosCard } from '@/components/familia/home/recados-card'
import { RitmoLinha } from '@/components/familia/home/ritmo-linha'
import { SavedShelf } from '@/components/familia/home/saved-shelf'
import { SchoolOnlyHome } from '@/components/familia/school/school-only-home'
import { type HomeData, valorOu } from '@/lib/home-data'
import { dataDoDia, homeSummary, saudacao } from '@/lib/home-summary'
import {
  cursoEmAndamento,
  nenhumaDecisao,
  paraVoce,
  proximosCursos,
  proximosDias,
  temDecisoes,
} from '@/lib/inicio'
import { homeRequest, readHome } from '@/server/home'
import { kidsBaseUrl } from '@/server/kids-url'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * O Início do Família (Mesa da família, lote 2). Tudo é lido no servidor (`readHome`) e cada
 * parte decide sozinha se aparece; aqui só a montagem, na ordem das pranchas:
 * 1. o cabeçalho (a data, a saudação, a frase-resumo e "Ouvir esta página");
 * 2. com decisões: "Precisa de você" e o curso em coluna; sem decisões: o curso largo e "Nos
 *    próximos dias" (o bloco "Precisa de você" não existe). Sem curso em andamento, "Escolha o seu
 *    próximo curso" no lugar do curso;
 * 3. a semana das crianças (com uma criança, o jogo publicado ao lado);
 * 4. "Para você" e o rodapé (Recados, Na comunidade e a linha do ritmo).
 */
export default async function HomePage() {
  const user = await getSession()
  const now = new Date()
  const home = await readHome(() => homeRequest(user), user, now)
  if (home.kind === 'cursos-falharam')
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (home.kind === 'previa') return <CourseCollectionPreview courses={home.courses} skin="adult" />

  const greeting = saudacao(now, user?.firstName)
  // Lote F (F7): a família que só tem o acesso da escola vê o Início da escola.
  if (home.escola) return <SchoolOnlyHome greeting={greeting} items={home.escola} />

  const summary = homeSummary({
    decisions: home.decisions.state === 'ok' ? home.decisions.value.count : null,
    children: home.children,
    course: { hasNextLesson: Boolean(home.next), courseCount: home.myCourses.length },
  })

  return (
    <>
      <PageBand
        kicker={dataDoDia(now)}
        title={greeting}
        lead={summary}
        ouvir={[greeting, summary]}
      />
      <PageBody className="gap-6">
        {home.temCrianca ? (
          <ComCrianca home={home} now={now} />
        ) : (
          <SemCrianca home={home} now={now} />
        )}
      </PageBody>
    </>
  )
}

/** O curso: "Continue de onde parou" (em andamento) ou "Escolha o seu próximo curso". */
function Curso({
  home,
  now,
  variante,
}: {
  home: HomeData
  now: Date
  variante: 'largo' | 'coluna'
}) {
  if (cursoEmAndamento(home) && home.nextCourse)
    return (
      <ContinueCard
        variante={variante}
        item={home.nextCourse}
        course={home.course}
        next={home.next}
        nextStep={home.nextStep}
        nextStepNote={home.nextStepNote}
        now={now}
      />
    )
  return <ProximoCurso capas={proximosCursos(home)} />
}

function ComCrianca({ home, now }: { home: HomeData; now: Date }) {
  const decisoes = temDecisoes(home)
  const emAndamento = cursoEmAndamento(home)
  const only = home.children.length === 1 ? home.children[0] : null
  const game = only ? jogoMaisRecente(only) : null
  const origin = kidsBaseUrl()?.origin ?? null
  const playUrl =
    game?.playId && origin
      ? new URL(`/jogar/${encodeURIComponent(game.playId)}`, origin).toString()
      : null
  const capas = emAndamento ? paraVoce(home) : []
  const rodape = (
    <>
      <RecadosCard recados={home.recados} now={now} />
      <ComunidadeCard community={home.community} now={now} />
    </>
  )

  return (
    <>
      {decisoes && home.decisions.state === 'ok' ? (
        <div className="grid items-stretch gap-5 xl:grid-cols-2">
          <PrecisaDeVoce
            items={home.decisions.value.items}
            criancas={home.children.map(({ id, band, photoUrl }) => ({ id, band, photoUrl }))}
          />
          <Curso home={home} now={now} variante="coluna" />
        </div>
      ) : (
        <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(19rem,1fr)]">
          <Curso home={home} now={now} variante="largo" />
          <ProximosDias
            itens={proximosDias({
              workshops: home.workshops,
              reportPrefs: home.reportPrefs,
              children: home.children,
              now,
            })}
            semDecisoes={nenhumaDecisao(home)}
            agendaFalhou={home.workshops?.state === 'falhou'}
          />
        </div>
      )}

      <ChildWeekSection
        criancas={home.children}
        aside={
          only && game ? (
            <JogoPublicado child={only} game={game} playUrl={playUrl} now={now} />
          ) : null
        }
      />

      {capas.length ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
          <ParaVoce capas={capas} />
          <div className="flex flex-col gap-5">
            {rodape}
            <RitmoLinha rhythm={home.rhythm} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">{rodape}</div>
          <RitmoLinha rhythm={home.rhythm} />
        </div>
      )}
    </>
  )
}

/**
 * Sem perfil de criança: tudo é da pessoa (o curso, os recados, a comunidade, o ritmo, "Por onde
 * seguir", a lista e "Para você"). Com vaga no plano, o cartão de cadastrar uma criança. A prancha
 * InicioSemCrianca entra depois (lote 2, segunda parte).
 */
function SemCrianca({ home, now }: { home: HomeData; now: Date }) {
  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(17rem,1fr)]">
        <Curso home={home} now={now} variante="largo" />
        <div className="flex flex-col gap-5">
          <RecadosCard recados={home.recados} now={now} />
          <ComunidadeCard community={home.community} now={now} />
          <RitmoLinha rhythm={home.rhythm} />
        </div>
      </div>
      {home.vagaParaCrianca ? <VagaParaCrianca /> : null}
      <PorOndeSeguir />
      <SavedShelf courses={valorOu(home.savedCourses, [])} />
      {cursoEmAndamento(home) ? <ParaVoce capas={paraVoce(home)} /> : null}
    </>
  )
}
