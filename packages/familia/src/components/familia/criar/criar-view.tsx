import { Laptop, Lock, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageBand, PageBody } from '@/components/community/page'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import {
  type CriarDados,
  FERRAMENTA,
  FERRAMENTAS,
  ferramentasQueFalharam,
  juntarRecentes,
  novaCriacao,
} from '@/lib/criar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { Ferramentas } from './ferramentas'
import { Ideias } from './ideias'
import { MeusExperimentos } from './meus-experimentos'
import { MuralDaFamilia } from './mural-da-familia'
import { Recentes } from './recentes'

export function CriarView({
  dados,
  agora,
  children,
}: {
  dados: CriarDados
  agora: string
  children?: ReactNode
}) {
  const now = new Date(agora)
  const itens = juntarRecentes(dados.resumos)
  const ultimo = itens.find((item) => dados.acesso[item.ferramenta].kind === 'aberta')
  const abertas = novaCriacao(dados.acesso) !== null
  const porPlano = FERRAMENTAS.every(({ key }) => {
    const estado = dados.acesso[key]
    return estado.kind === 'fechada' && estado.motivo === 'plan'
  })
  const falharam = ferramentasQueFalharam(dados.resumos).map((ferramenta) => ferramenta.key)
  const falhaGeral = dados.acessoFalhou && falharam.length === FERRAMENTAS.length
  const comCriancas = dados.experimentos?.state === 'ok'
  const ideiasPrimeiro =
    falhaGeral || Boolean(dados.ideia) || (!ultimo && !dados.acessoFalhou && !dados.somenteLeitura)
  const ideias = (
    <Ideias
      key={dados.ideia ?? 'inicial'}
      acesso={dados.acesso}
      cursos={dados.cursos}
      inicial={dados.ideia}
      comCriancas={comCriancas}
    />
  )
  const recentes =
    !falhaGeral && (itens.length || falharam.length) ? (
      <Recentes itens={itens} acesso={dados.acesso} falharam={falharam} agora={agora} />
    ) : null
  const mural =
    dados.mural &&
    (!falhaGeral || dados.mural.state === 'ok') &&
    (dados.mural.state !== 'ok' || dados.mural.value.length > 0 || comCriancas)
  const lead = dados.somenteLeitura
    ? 'Você está em modo de consulta. A edição fica disponível na conta da pessoa.'
    : falhaGeral
      ? 'Escolha uma ideia para experimentar com papel e lápis.'
      : dados.acessoFalhou
        ? 'Confira seus projetos e tente consultar o acesso novamente.'
        : porPlano
          ? 'Experimente uma das ideias com papel e lápis. A assinatura inclui o uso livre das ferramentas digitais.'
          : dados.ideia
            ? 'Escolha como colocar a ideia em prática. Você pode trocar de proposta quando quiser.'
            : ultimo
              ? `Seu último projeto no ${FERRAMENTA[ultimo.ferramenta].nome} foi “${ultimo.nome}”.`
              : comCriancas
                ? 'Crie algo seu ou convide a família para inventar e testar uma ideia com você.'
                : 'Tire uma ideia do papel, ilustre uma rotina ou invente um jogo. Escolha por onde começar.'
  return (
    <>
      <PageBand
        tone="criar"
        icon={Sparkles}
        kicker="Suas ferramentas de criação"
        title="Criar"
        lead={<span className="[overflow-wrap:anywhere]">{lead}</span>}
        compact
        actions={
          <>
            {ultimo && !dados.ideia ? (
              <Link href={ultimo.href} prefetch={false} className="sz-btn min-h-11">
                Continuar no {FERRAMENTA[ultimo.ferramenta].nome}
              </Link>
            ) : null}
            {abertas ? (
              <a
                href="#ferramentas"
                className={ultimo || dados.ideia ? 'sz-btn-outline min-h-11' : 'sz-btn min-h-11'}
              >
                Ver ferramentas
              </a>
            ) : null}
            {porPlano ? (
              <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className="sz-btn min-h-11">
                Voltar a Aprender
              </Link>
            ) : null}
            {ultimo && !dados.ideia ? (
              <a href="#ideias" className="sz-btn-quiet min-h-11">
                Explorar ideias
              </a>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-6 pt-6">
        {falhaGeral ? (
          <FalhaParcial texto="Não foi possível carregar seus projetos e confirmar o acesso às ferramentas.">
            Você ainda pode explorar as ideias e ampliar os exemplos.
          </FalhaParcial>
        ) : dados.acessoFalhou ? (
          <FalhaParcial parte="o acesso às ferramentas" />
        ) : null}
        {ideiasPrimeiro ? ideias : recentes}
        <section aria-labelledby="ferramentas" className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="ferramentas" className="sz-h2 scroll-mt-5">
              Ferramentas
            </h2>
            <span className="flex items-center gap-2 text-[0.85rem] text-muted-foreground">
              <Laptop aria-hidden className="size-5 shrink-0" />
              Para criar, use o computador.
            </span>
          </div>
          <Ferramentas
            acesso={dados.acesso}
            resumos={dados.resumos}
            now={now}
            somenteLeitura={dados.somenteLeitura}
            porPlano={porPlano}
            falhaGeral={falhaGeral}
          />
        </section>
        {porPlano ? (
          <section className="sz-cartao-parte sz-parte-criar flex flex-col items-start gap-3 p-5 md:flex-row md:items-center md:gap-5">
            <Lock aria-hidden className="size-6 shrink-0 text-(--parte)" />
            <div className="flex-1">
              <h2 className="sz-h3">Quer criar com essas ferramentas?</h2>
              <p className="mt-1 text-[0.9rem]">
                A assinatura reúne as quatro ferramentas, todos os cursos do Família e a comunidade.
                Você pode começar sem cadastrar uma criança.
              </p>
            </div>
            <Link href={FAMILIA_ROUTES.pacote} className="sz-btn-outline min-h-11" prefetch={false}>
              Conhecer a assinatura
            </Link>
          </section>
        ) : null}
        {dados.muralDoCurso ? (
          <p className="sz-card p-4">
            Seu curso inclui acesso ao Mural.{' '}
            <Link
              href={FAMILIA_ROUTES.mural}
              prefetch={false}
              className="sz-link inline-block py-3"
            >
              Abrir o Mural do meu curso
            </Link>
          </p>
        ) : null}
        {ideiasPrimeiro ? recentes : ideias}
        <div className="grid items-start gap-5 md:grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))]">
          {dados.experimentos && (!falhaGeral || dados.experimentos.state === 'ok') ? (
            <MeusExperimentos experimentos={dados.experimentos} now={now} />
          ) : null}
          <section className="sz-cartao-parte sz-parte-aprender flex flex-col items-start gap-2 p-5">
            <h2 className="sz-h3 text-(--parte)">Guarde uma ideia para depois</h2>
            <p className="text-[0.9rem]">
              Na aula, use “Leve uma ideia para casa”. Em Seu percurso, você pode reler o que anotou
              e marcar o que já experimentou.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`${FAMILIA_ROUTES.percurso}#percurso-onde-parei`}
                className="sz-btn-outline min-h-11"
                prefetch={false}
              >
                Ver minhas anotações
              </Link>
              {dados.trilha ? (
                <Link href={dados.trilha.href} prefetch={false} className="sz-btn-quiet min-h-11">
                  Trilha Criação de Jogos
                </Link>
              ) : null}
            </div>
          </section>
        </div>
        {mural && dados.mural ? (
          <MuralDaFamilia jogos={dados.mural} comCriancas={comCriancas} />
        ) : null}
        {children}
      </PageBody>
    </>
  )
}
