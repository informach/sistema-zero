import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { ChildWeekSection } from '@/components/familia/home/child-week'
import { ComunidadeCard } from '@/components/familia/home/comunidade-card'
import { ContinueCard } from '@/components/familia/home/continue-card'
import { JogoEmAndamento } from '@/components/familia/home/jogo-em-andamento'
import { JogoPublicado, jogoMaisRecente } from '@/components/familia/home/jogo-publicado'
import { MuralCard } from '@/components/familia/home/mural-card'
import { CabecalhoDeCapas, CapasDeCurso, ParaVoce } from '@/components/familia/home/para-voce'
import { PorOndeSeguir } from '@/components/familia/home/por-onde-seguir'
import { PrecisaDeVoce } from '@/components/familia/home/precisa-de-voce'
import { ProximoCurso } from '@/components/familia/home/proximo-curso'
import { ProximosDias } from '@/components/familia/home/proximos-dias'
import { RecadosCard } from '@/components/familia/home/recados-card'
import { RitmoLinha } from '@/components/familia/home/ritmo-linha'
import { VagaParaCrianca } from '@/components/familia/home/vaga-para-crianca'
import { greetingFor } from '@/lib/course-levels'
import { BOAS_VINDAS_HREF, FAMILIA_ROUTES, MINHA_LISTA_HREF } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'
import { dataDoDia, homeSummary, saudacao } from '@/lib/home-summary'
import {
  cursoEmAndamento,
  minhaLista,
  nenhumaDecisao,
  paraVoce,
  proximosCursos,
  proximosDias,
  temDecisoes,
} from '@/lib/inicio'
import { welcomePurposesLine } from '@/lib/welcome-purposes'
import { SemanaEmFamilia } from './semana-em-familia'

/**
 * O Início do Família (Mesa da família, lote 2), já com tudo lido (`readHome`): o cabeçalho e o
 * corpo, cada parte decidindo sozinha se aparece. Sem nada do servidor aqui (a página e a prova de
 * navegador montam o mesmo componente). A variação:
 * - com criança e decisão esperando: "Precisa de você" e o curso em coluna (prancha Inicio);
 * - com criança e nada esperando: o curso largo e "Nos próximos dias" com a linha verde
 *   (InicioEmDia); o bloco "Precisa de você" não existe;
 * - com uma criança, o jogo publicado ao lado da semana (InicioUmaCrianca); sem curso em
 *   andamento, "Escolha o seu próximo curso" (InicioSemCurso); a semana que não carregou diz
 *   "Não deu para ler agora" (InicioIncompleto);
 * - sem perfil de criança, tudo é da pessoa (InicioSemCrianca).
 * No celular (menos de 768 px), a mesma ordem das pranchas InicioCelular e InicioCelularEmDia.
 */
export function Inicio({
  home,
  viewerId,
  now,
  apelido,
  playUrl,
}: {
  home: HomeData
  viewerId?: string
  now: Date
  /** O nome da saudação ("Boa tarde, Mariana"). */
  apelido: string | null | undefined
  /** O endereço absoluto do jogo publicado no Kids (uma criança); sem ele, só o nome. */
  playUrl: string | null
}) {
  const greeting = saudacao(now, apelido)
  const voz = saudacaoDoInicio(greetingFor(now), apelido ?? null)
  const resumo = {
    decisions: home.decisions.state === 'ok' ? home.decisions.value.count : null,
    children: home.children,
    course: {
      hasNextLesson: Boolean(home.next) && cursoEmAndamento(home),
      courseCount: home.myCourses.length,
      incomplete: home.cursosParaPaisFalharam,
    },
  }
  const summary = homeSummary(resumo)
  // A legenda mantém os nomes. A narração pública só usa a posição do perfil.
  const paraOuvir = homeSummary({
    ...resumo,
    children: home.children.map((crianca, i) => ({
      ...crianca,
      name: home.children.length === 1 ? 'A criança' : `A criança ${i + 1}`,
    })),
  })
  const primeiro = home.temCrianca ? null : welcomePurposesLine(home.boasVindas, home.propositos)
  return (
    <>
      <PageBand
        kicker={dataDoDia(now)}
        title={greeting}
        lead={summary}
        ouvir={[voz.texto, paraOuvir]}
        saudacao={voz.catalogo}
      >
        {primeiro ? (
          <p className="flex flex-wrap items-center gap-x-4 text-[0.85rem] text-muted-foreground">
            <span>Primeiro: {primeiro}</span>
            <Link
              href={BOAS_VINDAS_HREF}
              prefetch={false}
              className="inline-flex min-h-11 items-center font-bold text-(--link)"
            >
              Mudar o que aparece primeiro
            </Link>
            {home.boasVindas === 'child_later' ? (
              <Link
                href={FAMILIA_ROUTES.minhaFamilia}
                prefetch={false}
                className="inline-flex min-h-11 items-center font-bold text-(--link)"
              >
                Minha família
              </Link>
            ) : null}
          </p>
        ) : null}
      </PageBand>
      <PageBody className="gap-6 max-md:gap-4 max-md:pt-5">
        {home.temCrianca && home.decisions.state === 'falhou' ? (
          <FalhaParcial parte="as decisões da sua família" />
        ) : null}
        {home.cursosParaPaisFalharam ? <FalhaParcial parte="os cursos para responsáveis" /> : null}
        {home.diretorioFalhou ? (
          <FalhaParcial parte="os perfis da sua família" />
        ) : !home.temCrianca && viewerId && home.boasVindas === 'me_and_child_now' ? (
          home.vagaParaCrianca ? (
            <section
              className="sz-card flex flex-wrap items-center justify-between gap-4 p-5"
              aria-labelledby="adicionar-agora"
            >
              <div className="min-w-0 flex-1 basis-72">
                <h2 className="sz-h2" id="adicionar-agora">
                  Sua família no Kids
                </h2>
                <p className="mt-1 text-muted-foreground">
                  Você tem vaga para cadastrar uma criança. Cada uma terá o próprio perfil e você
                  acompanha o progresso em Minha família.
                </p>
              </div>
              <Link
                className="sz-btn max-sm:w-full"
                prefetch={false}
                href={FAMILIA_ROUTES.novaCrianca}
              >
                Adicionar uma criança
              </Link>
            </section>
          ) : (
            <FamilySubscribeSetup viewerId={viewerId} trial>
              <SemanaEmFamilia viewerId={viewerId} perfis={[]} convidar={resumo.decisions === 0} />
            </FamilySubscribeSetup>
          )
        ) : home.children.length ? (
          <SemanaEmFamilia
            viewerId={viewerId}
            perfis={home.children.map(({ id, name, band }) => ({ id, name, band }))}
            convidar={resumo.decisions === 0}
          />
        ) : null}
        {home.temCrianca ? (
          <ComCrianca home={home} now={now} playUrl={playUrl} />
        ) : (
          <SemCrianca home={home} now={now} viewerId={viewerId} />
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
  etiqueta,
}: {
  home: HomeData
  now: Date
  variante: 'largo' | 'coluna' | 'dupla'
  etiqueta?: string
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
        etiqueta={etiqueta}
      />
    )
  return (
    <ProximoCurso
      capas={proximosCursos(home)}
      avulso={
        home.myCourses.length > 0 &&
        home.myCourses.every((item) => item.accessReason === 'direct-purchase')
      }
    />
  )
}

function ComCrianca({ home, now, playUrl }: { home: HomeData; now: Date; playUrl: string | null }) {
  const decisoes = temDecisoes(home)
  const emAndamento = cursoEmAndamento(home)
  const only = home.children.length === 1 ? home.children[0] : null
  const game = only ? jogoMaisRecente(only) : null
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
        <div className="grid items-stretch gap-5 max-md:gap-4 xl:grid-cols-2">
          <PrecisaDeVoce
            items={home.decisions.value.items}
            criancas={home.children.map(({ id, band, photoUrl }) => ({ id, band, photoUrl }))}
          />
          <Curso home={home} now={now} variante="coluna" />
        </div>
      ) : (
        // No celular, "Nos próximos dias" desce para depois das crianças (InicioCelularEmDia).
        <div className="grid items-stretch gap-5 max-md:contents lg:grid-cols-[minmax(0,1.75fr)_minmax(19rem,1fr)]">
          <Curso home={home} now={now} variante="largo" />
          <ProximosDias
            className="max-md:order-1"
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
        <div className="grid items-start gap-5 max-md:order-2 max-md:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)]">
          <ParaVoce capas={capas} />
          <div className="flex flex-col gap-5 max-md:gap-4">
            {rodape}
            <RitmoLinha rhythm={home.rhythm} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-md:order-2">
          <div className="grid items-start gap-5 max-md:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rodape}
            {home.mural ? <MuralCard mural={home.mural} now={now} /> : null}
          </div>
          <RitmoLinha rhythm={home.rhythm} />
        </div>
      )}
    </>
  )
}

/**
 * Sem perfil de criança (prancha InicioSemCrianca): tudo é da pessoa. O curso e "Seu jogo em
 * andamento" lado a lado, "Por onde seguir" nos tons das partes, "Minha lista" e "Para você" com,
 * ao lado, Recados, "No Mural", o cartão da vaga do plano (quando há) e a linha do ritmo.
 */
function SemCrianca({ home, now, viewerId }: { home: HomeData; now: Date; viewerId?: string }) {
  const emAndamento = cursoEmAndamento(home)
  const criacao = home.criacao?.state === 'ok' ? home.criacao.value : null
  const proximos = emAndamento ? [] : proximosCursos(home)
  const temCurso = emAndamento ? Boolean(home.nextCourse) : proximos.length > 0
  const etiqueta =
    home.propositos?.includes('aprender') || (!home.propositos && home.boasVindas)
      ? 'Aprender para mim'
      : undefined
  const lista = minhaLista(home)
  const capas = paraVoce(home, 3, [
    ...lista.map((capa) => capa.courseId),
    ...proximos.map((capa) => capa.courseId),
  ])

  return (
    <>
      {temCurso || criacao ? (
        <div
          className={
            temCurso && criacao
              ? 'grid items-stretch gap-5 max-md:gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]'
              : 'grid'
          }
        >
          {temCurso ? (
            <Curso
              home={home}
              now={now}
              variante={criacao ? 'dupla' : 'largo'}
              etiqueta={etiqueta}
            />
          ) : null}
          {criacao ? <JogoEmAndamento criacao={criacao} now={now} /> : null}
        </div>
      ) : null}

      <PorOndeSeguir />

      <div className="grid items-start gap-5 max-md:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(17.5rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-6 max-md:gap-4">
          <MinhaLista home={home} />
          {emAndamento || !proximos.length ? <ParaVoce capas={capas} /> : null}
        </div>
        <div className="flex flex-col gap-5 max-md:gap-4">
          <RecadosCard recados={home.recados} now={now} />
          {home.mural ? <MuralCard mural={home.mural} now={now} /> : null}
          {home.vagaParaCrianca &&
          !home.diretorioFalhou &&
          (home.boasVindas === 'just_me' || !home.boasVindas) ? (
            <VagaParaCrianca key={viewerId} viewerId={viewerId} />
          ) : null}
          <RitmoLinha rhythm={home.rhythm} />
        </div>
      </div>
    </>
  )
}

/** "Minha lista": as capas dos cursos guardados. A leitura que falhou diz isso; vazia, sai. */
function MinhaLista({ home }: { home: HomeData }) {
  const capas = minhaLista(home)
  if (home.savedCourses.state === 'ok' && !capas.length) return null
  return (
    <section aria-labelledby="minha-lista" className="flex min-w-0 flex-col gap-3.5 max-md:gap-2.5">
      <CabecalhoDeCapas
        id="minha-lista"
        titulo="Minha lista"
        link={
          <Link
            href={MINHA_LISTA_HREF}
            prefetch={false}
            className="inline-flex min-h-11 items-center font-bold text-(--link)"
          >
            Ver tudo
          </Link>
        }
      />
      {capas.length ? (
        <CapasDeCurso
          capas={capas}
          tons={['sz-parte-aprender', 'sz-parte-conta', 'sz-parte-familia']}
          faixa
        />
      ) : (
        <FalhaParcial parte="a sua lista" />
      )}
    </section>
  )
}
