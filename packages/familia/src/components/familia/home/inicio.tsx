import { purposesForWelcomeAudience } from '@sistemazero/core/family-membership/nickname'
import { saudacaoDoInicio } from '@sistemazero/member-shell/lib/zappy-greeting'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { FamilySubscribeSetup } from '@/components/familia/account/subscribe/family-setup'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { ChildWeekSection } from '@/components/familia/home/child-week'
import { ComunidadeCard } from '@/components/familia/home/comunidade-card'
import { ContinueCard } from '@/components/familia/home/continue-card'
import { ComecarProjeto, JogoEmAndamento } from '@/components/familia/home/jogo-em-andamento'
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
import { BOAS_VINDAS_HREF, cursoHref, FAMILIA_ROUTES, MINHA_LISTA_HREF } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'
import { dataDoDia, homeSummary, saudacao } from '@/lib/home-summary'
import {
  cursoEmAndamento,
  cursosDaConta,
  minhaLista,
  nenhumaDecisao,
  paraVoce,
  proximosCursos,
  proximosDias,
  temDecisoes,
} from '@/lib/inicio'
import { concluido, focoAdulto, soCompras } from '@/lib/inicio-adulto'
import { ConviteAssinatura } from './convite-assinatura'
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
  const adulto = home.temCrianca ? null : focoAdulto(home)
  const summary = adulto?.resumo ?? homeSummary(resumo)
  // A legenda mantém os nomes. A narração pública só usa a posição do perfil.
  const paraOuvir =
    adulto?.resumo ??
    homeSummary({
      ...resumo,
      children: home.children.map((crianca, i) => ({
        ...crianca,
        name: home.children.length === 1 ? 'A criança' : `A criança ${i + 1}`,
      })),
    })

  return (
    <>
      <PageBand
        kicker={dataDoDia(now)}
        title={greeting}
        lead={summary}
        ouvir={[voz.texto, paraOuvir]}
        saudacao={voz.catalogo}
      >
        {home.temCrianca && !home.diretorioFalhou && viewerId ? (
          <AtalhosDaFamilia home={home} />
        ) : null}
        {adulto && !home.diretorioFalhou && viewerId ? (
          <div className="flex flex-wrap items-center gap-x-5 text-[0.85rem]">
            <Link
              href={BOAS_VINDAS_HREF}
              prefetch={false}
              className="inline-flex min-h-11 items-center font-bold text-(--link)"
            >
              {home.boasVindas ? 'Mudar minhas escolhas' : 'Personalizar meu Início'}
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
          </div>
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
                  Prepare o primeiro acesso ao Kids
                </h2>
                <p className="mt-1 text-muted-foreground">
                  Crie um perfil para que as atividades acompanhem a idade de quem vai aprender. Em
                  Minha família, você autoriza o aparelho e acompanha as descobertas.
                </p>
              </div>
              <div className="flex flex-col items-center max-sm:w-full">
                <Link
                  className="sz-btn max-sm:w-full"
                  prefetch={false}
                  href={FAMILIA_ROUTES.novaCrianca}
                >
                  Adicionar uma criança
                </Link>
                <Link
                  className="sz-link inline-flex items-center min-h-11 text-sm"
                  href={FAMILIA_ROUTES.minhaFamilia}
                  prefetch={false}
                >
                  Como funciona o acompanhamento
                </Link>
              </div>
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
        {adulto ? (
          <SemCrianca home={home} now={now} viewerId={viewerId} foco={adulto} />
        ) : (
          <ComCrianca home={home} now={now} playUrl={playUrl} />
        )}
      </PageBody>
    </>
  )
}

// Os pedidos das crianças mantêm sua posição. Os atalhos pessoais seguem a ordem salva
// pelo adulto, inclusive se ele cadastrou uma criança depois de começar a estudar.
function AtalhosDaFamilia({ home }: { home: HomeData }) {
  const escolhas = Array.from(purposesForWelcomeAudience(home.boasVindas, home.propositos))
  const item = cursoEmAndamento(home) ? home.nextCourse : null
  const destinos = {
    aprender: item
      ? [
          cursoHref(
            home.course?.slug ?? item.courseSlug,
            home.next?.lesson.locked ? null : (home.next?.lesson.id ?? item.continueLessonId),
          ),
          'Retomar meu curso',
        ]
      : [FAMILIA_ROUTES.aprender, 'Escolher um curso'],
    criar: [FAMILIA_ROUTES.criar, 'Ir para Criar'],
    acompanhar: [FAMILIA_ROUTES.minhaFamilia, 'Abrir Minha família'],
  } as const
  return (
    <nav aria-label="Minhas escolhas" className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
      {escolhas.map((opcao) => (
        <Link
          key={opcao}
          href={destinos[opcao][0]}
          prefetch={false}
          className="sz-btn-outline min-h-11 text-[0.85rem]"
        >
          {destinos[opcao][1]}
        </Link>
      ))}
      <Link
        href={BOAS_VINDAS_HREF}
        prefetch={false}
        className="sz-link inline-flex min-h-11 items-center text-[0.85rem]"
      >
        {escolhas.length ? 'Mudar minhas escolhas' : 'Personalizar meu Início'}
      </Link>
    </nav>
  )
}

/** O curso: "Continue de onde parou"  (em andamento) ou "Escolha o seu próximo curso". */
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
  const proximos = proximosCursos(home)
  const revisao = !proximos.length && home.myCourses.length > 0 && home.myCourses.every(concluido)
  return (
    <ProximoCurso
      cursos={home.myCourses}
      capas={revisao ? cursosDaConta(home).slice(0, 2) : proximos}
      revisao={revisao}
      avulso={soCompras(home.myCourses)}
    />
  )
}

function ComCrianca({ home, now, playUrl }: { home: HomeData; now: Date; playUrl: string | null }) {
  const decisoes = temDecisoes(home)
  const emAndamento = cursoEmAndamento(home)
  const only = home.children.length === 1 ? home.children[0] : null
  const game = only ? jogoMaisRecente(only) : null
  const capas = emAndamento ? paraVoce(home) : []
  const semana = (
    <ChildWeekSection
      criancas={home.children}
      aside={
        only && game ? <JogoPublicado child={only} game={game} playUrl={playUrl} now={now} /> : null
      }
    />
  )
  const rodape = (
    <>
      <RecadosCard recados={home.recados} now={now} />
      <ComunidadeCard community={home.community} now={now} />
    </>
  )

  return (
    <>
      {!decisoes ? semana : null}
      {decisoes && home.decisions.state === 'ok' ? (
        <div className="grid items-stretch gap-5 max-md:contents xl:grid-cols-2">
          <PrecisaDeVoce
            items={home.decisions.value.items}
            criancas={home.children.map(({ id, band, photoUrl }) => ({ id, band, photoUrl }))}
          />
          <div className="contents max-md:block max-md:order-1">
            <Curso home={home} now={now} variante="coluna" />
          </div>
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

      {decisoes ? semana : null}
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

/** A escolha das boas-vindas define a primeira ação. O curso em andamento e os recados continuam acessíveis. */
function SemCrianca({
  home,
  now,
  viewerId,
  foco,
}: {
  home: HomeData
  now: Date
  viewerId?: string
  foco: ReturnType<typeof focoAdulto>
}) {
  const { criar, jogo, avulso, retomada } = foco
  const lista = minhaLista(home)
  const proximos = retomada ? [] : proximosCursos(home)
  const alternativas = paraVoce(
    home,
    3,
    lista.map((c) => c.courseId),
  )
  const comprados = avulso
    ? cursosDaConta(home, retomada ? home.nextCourse?.courseId : undefined)
    : []
  const primeiroProjeto = criar && !avulso
  const projeto = jogo ? (
    <JogoEmAndamento criacao={jogo} now={now} />
  ) : primeiroProjeto ? (
    <ComecarProjeto />
  ) : null
  const curso =
    avulso && !retomada ? (
      <ProximoCurso capas={comprados} cursos={home.myCourses} avulso />
    ) : retomada || proximos.length || foco.fim ? (
      <Curso
        home={home}
        now={now}
        variante={projeto ? 'dupla' : 'largo'}
        etiqueta={avulso ? 'Curso avulso' : 'Seu curso'}
      />
    ) : null
  const junto = curso && projeto && retomada
  const oferta =
    avulso && !foco.agora && home.myCourses.some((c) => c.progress.completedLessons > 0)
  const sugestoes = !avulso && (retomada || !proximos.length) && alternativas.length > 0
  const esquerda =
    lista.length > 0 ||
    home.savedCourses.state === 'falhou' ||
    sugestoes ||
    oferta ||
    (retomada && comprados.length > 0)
  const mostrarVaga = home.vagaParaCrianca && !home.diretorioFalhou && !home.boasVindas
  return (
    <>
      {curso || projeto ? (
        <div
          className={
            junto
              ? primeiroProjeto
                ? 'grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]'
                : 'grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]'
              : 'grid min-w-0 grid-cols-1 gap-5'
          }
        >
          {primeiroProjeto ? projeto : curso}
          {primeiroProjeto ? curso : projeto}
        </div>
      ) : null}
      {!avulso ? (
        <PorOndeSeguir projetoEmDestaque={primeiroProjeto} comunidade={home.community} />
      ) : null}
      <div
        className={
          esquerda
            ? 'grid items-start gap-5 max-md:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(17.5rem,1fr)]'
            : 'grid min-w-0 grid-cols-1'
        }
      >
        {esquerda ? (
          <div className="flex min-w-0 flex-col gap-5 max-md:gap-4">
            {retomada && comprados.length ? (
              <ProximoCurso capas={comprados} cursos={home.myCourses} avulso />
            ) : null}
            <MinhaLista home={home} />
            {sugestoes ? <ParaVoce capas={alternativas} /> : null}
            {oferta ? <ConviteAssinatura /> : null}
          </div>
        ) : null}
        <div
          className={
            esquerda
              ? 'flex min-w-0 flex-col gap-5 max-md:gap-4'
              : 'grid min-w-0 gap-4 md:grid-cols-2'
          }
        >
          <RecadosCard recados={home.recados} now={now} />
          {avulso && home.community.state === 'ok' && home.community.value ? (
            <ComunidadeCard community={home.community} now={now} />
          ) : null}
          {home.mural && home.mural.state !== 'fechado' ? (
            <MuralCard mural={home.mural} now={now} />
          ) : null}
          {mostrarVaga ? <VagaParaCrianca key={viewerId} viewerId={viewerId} /> : null}
          <RitmoLinha rhythm={home.rhythm} cartao={!esquerda} />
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
