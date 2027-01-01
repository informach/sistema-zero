'use client'

import { Plus, RefreshCw, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { PendingRemovals } from '@/app/(app)/minha-familia/_components/learner-removal'
import { weekWithPractice } from '@/app/(app)/minha-familia/_components/use-children-stats'
import {
  childEditHref,
  childHref,
  FAZER_JUNTO_HREF,
  NEW_CHILD_HREF,
  RECADOS_DAS_CRIANCAS_HREF,
  RESPONSAVEIS_HREF,
} from '@/app/(app)/minha-familia/parent-routes'
import { BandLabel, ChildAvatar, ChildTone, useChildTone } from '@/components/familia/child-tone'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { ContinuarNoKids, PedidosKids } from '@/components/familia/home/acesso-kids'
import { PrecisaDeVoce } from '@/components/familia/home/precisa-de-voce'
import { ConvidadosParaJogar } from '@/components/familia/multiplayer/convidados'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { juntarNomes } from '@/lib/home-summary'
import {
  type AdultoDaCasa,
  cabeOutroAdulto,
  ehPrincipal,
  etiquetasDaCrianca,
  fraseDoAdulto,
  ladrilhosDaCrianca,
  linhaDaVaga,
  lugaresDosAdultos,
  tituloDaFamilia,
  type VisaoCrianca,
  type VisaoGeral,
} from '@/lib/minha-familia'
import { childAccessSummary } from '@/lib/study-access-view'
import { IdeiaEmFamilia, PrimeirosPassos } from './primeiros-passos'
import { TempoLivreDoArquipelago } from './tempo-livre'

/**
 * A visão geral de Minha família (Mesa da família, lote 3, 16/12/2026; pranchas Familia e a
 * visão geral de FamiliaCelular). Tudo vem lido do servidor (`server/minha-familia.ts`); só o tempo
 * livre do Arquipélago e as exclusões marcadas leem no navegador, como antes. A leitura que falhou
 * diz "Não deu para ler agora", nunca zero.
 */
export function VisaoGeralFamilia({ visao }: { visao: VisaoGeral }) {
  const { criancas } = visao
  if (!criancas.length) return <PrimeirosPassos vaga={visao.vaga} />
  const organizaveis = criancas.filter((c) => c.permissoes.organiza && !c.pendente).length
  const vaga = linhaDaVaga(visao.vaga)
  const adicionar = vaga.temVaga && !vaga.falhou
  return (
    <div className="sz-page flex flex-col gap-7 pt-6 pb-16 md:pt-8 max-md:gap-5">
      <Cabecalho criancas={criancas} adicionar={adicionar} />
      <PedidosKids compact />
      <ContinuarNoKids />
      <ChipsDasCriancas criancas={criancas} adicionar={adicionar} aluno={visao.aluno} />
      <Decisoes visao={visao} />
      <section aria-labelledby="criancas-da-casa" className="flex flex-col gap-3.5">
        <h2 id="criancas-da-casa" className="sz-h2">
          Crianças
        </h2>
        <ul className="grid list-none gap-5 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(27rem,100%),1fr))]">
          {criancas.map((crianca) => (
            <CartaoDaCrianca key={crianca.id} crianca={crianca} visao={visao} />
          ))}
        </ul>
        <LinhaDaVaga visao={visao} />
      </section>
      <IdeiaEmFamilia />
      {visao.multiplayer ? (
        <ConvidadosParaJogar criancas={criancas.map((crianca) => crianca.name)} />
      ) : null}
      <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(27rem,100%),1fr))]">
        <AdultosResumo visao={visao} />
        <div className="flex min-w-0 flex-col gap-5">
          <FazerJuntoResumo dupla={organizaveis >= 2} podeOrganizar={organizaveis > 0} />
          {visao.arquipelago ? (
            <TempoLivreDoArquipelago nomes={juntarNomes(criancas.map((item) => item.name))} />
          ) : null}
          <PendingRemovals />
          {criancas.some((c) => c.permissoes.lista.includes('communicate')) ? (
            <p className="px-1 text-[0.85rem] text-muted-foreground">
              As conversas das crianças com a equipe estão em{' '}
              <Link
                href={RECADOS_DAS_CRIANCAS_HREF}
                prefetch={false}
                className="font-bold text-(--link) underline-offset-4 hover:underline"
              >
                Recados das crianças
              </Link>
              .
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Cabecalho({
  criancas,
  adicionar,
}: {
  criancas: readonly VisaoCrianca[]
  adicionar: boolean
}) {
  const titulo = tituloDaFamilia(criancas)
  return (
    <section className="sz-band-tone sz-parte-familia flex flex-wrap items-end justify-between gap-5 max-md:bg-transparent max-md:p-0">
      <div className="flex min-w-0 flex-1 basis-[24rem] flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="sz-ico sz-ico-forte max-md:hidden">
            <Users aria-hidden />
          </span>
          <span className="sz-kicker">Minha família</span>
        </div>
        <h1 className="sz-h1 [overflow-wrap:anywhere] max-md:text-[1.45rem]">{titulo}</h1>
        <p className="sz-lead text-[0.95rem]">
          {criancas.every((c) => c.pendente)
            ? 'O cadastro já foi recebido. Quando o perfil estiver pronto, você poderá abrir o Kids por aqui.'
            : criancas.every((c) => c.permissoes.semana)
              ? 'Confira as descobertas da semana e veja as criações. Escolha uma delas para conversar sobre como a ideia nasceu.'
              : 'Abra um perfil para conferir o que você pode acompanhar e as permissões que recebeu.'}
        </p>
      </div>
      {adicionar ? (
        <Link
          href={NEW_CHILD_HREF}
          prefetch={false}
          className={cn('sz-btn-outline gap-2', criancas.length && 'max-md:hidden')}
        >
          <Plus className="size-4" aria-hidden />
          Adicionar uma criança
        </Link>
      ) : null}
    </section>
  )
}

/** No celular, cada criança vira um botão na cor da faixa (prancha FamiliaCelular). */
function ChipsDasCriancas({
  criancas,
  adicionar,
  aluno,
}: {
  criancas: readonly VisaoCrianca[]
  adicionar: boolean
  aluno?: string
}) {
  return (
    <nav aria-label="Abrir a página de uma criança" className="md:hidden">
      <ul className="flex list-none flex-wrap gap-2 p-0">
        {criancas.map((crianca) => (
          <li key={crianca.id}>
            <ChipDaCrianca crianca={crianca} aluno={aluno} />
          </li>
        ))}
        {adicionar ? (
          <li>
            <Link
              href={NEW_CHILD_HREF}
              prefetch={false}
              aria-label="Adicionar uma criança"
              className="sz-filtro min-w-11 justify-center"
            >
              <Plus className="size-4" aria-hidden />
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}

function ChipDaCrianca({ crianca, aluno }: { crianca: VisaoCrianca; aluno?: string }) {
  const tone = useChildTone(crianca.band)
  return (
    <Link
      href={childHref(crianca.id, undefined, aluno)}
      prefetch={false}
      style={tone}
      className="sz-filtro sz-crianca gap-2 border-(--parte) bg-(--parte-suave) pl-1.5 text-foreground"
    >
      <ChildAvatar name={crianca.name} band={crianca.band} photoUrl={crianca.photoUrl} size="sm" />
      {crianca.name}
    </Link>
  )
}

function Tentar({ children }: { children: ReactNode }) {
  const router = useRouter()
  // Com a frase, a falha da parte (prancha Estados); sem ela, só o botão (a frase já está na linha).
  if (children) return <FalhaParcial texto={children} />
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="sz-btn-outline min-h-11 px-4 text-[0.85rem] gap-2"
        onClick={() => router.refresh()}
      >
        <RefreshCw className="size-4" aria-hidden />
        Tentar de novo
      </button>
    </div>
  )
}

function Decisoes({ visao }: { visao: VisaoGeral }) {
  const { decisoes, criancas } = visao
  if (decisoes.state !== 'ok')
    return (
      <section aria-labelledby="precisa-de-voce" className="sz-card sz-parte-familia p-5">
        <h2 id="precisa-de-voce" className="sz-h2 mb-2 text-(--parte)">
          Precisa de você
        </h2>
        <Tentar>Não deu para ler as decisões agora.</Tentar>
      </section>
    )
  if (!decisoes.value.length)
    return (
      <p
        className="[body:has(#pedidos-kids)_&]:hidden [body:has([data-escolha-kids])_&]:hidden sz-linha-ok px-4 py-3 font-bold"
        role="status"
      >
        Nenhuma decisão esperando por você.
      </p>
    )
  return (
    <PrecisaDeVoce
      items={decisoes.value}
      criancas={criancas.map(({ id, band, photoUrl }) => ({ id, band, photoUrl }))}
    />
  )
}

const TOM_DA_ETIQUETA = {
  ok: 'sz-tag-ok',
  atencao: 'sz-tag-atencao',
  erro: 'sz-tag-erro',
  azul: 'sz-tag-azul',
  marinho: 'sz-tag-marinho',
  estrela: 'sz-tag-estrela',
} as const

function FraseDaSemana({ crianca }: { crianca: VisaoCrianca }) {
  if (!crianca.stats) return null
  if (crianca.stats.state !== 'ok') return <FalhaParcial parte="a semana" compacta />
  const frase = weekWithPractice(crianca.stats.value)
  return (
    <p>
      {frase
        ? `Nesta semana, ${frase.charAt(0).toLowerCase()}${frase.slice(1)}`
        : 'Ainda não há aulas concluídas, entregas ou conquistas nesta semana.'}
    </p>
  )
}

function CartaoDaCrianca({ crianca, visao }: { crianca: VisaoCrianca; visao: VisaoGeral }) {
  const etiquetas = etiquetasDaCrianca(crianca, visao.decisoes)
  const ladrilhos = ladrilhosDaCrianca(crianca, visao.decisoes)
  const aparelho =
    crianca.aparelhos?.state === 'ok'
      ? childAccessSummary(crianca.aparelhos.value, Date.now()).kind
      : null
  const titulo = `crianca-${crianca.id}`
  return (
    <li className="flex min-w-0">
      <ChildTone
        as="article"
        band={crianca.band}
        aria-labelledby={titulo}
        className="sz-card flex w-full min-w-0 flex-col overflow-hidden"
      >
        <div className="flex flex-wrap items-center gap-4 bg-(--parte-suave) p-5 max-md:gap-3 max-md:p-4">
          <ChildAvatar
            name={crianca.name}
            band={crianca.band}
            photoUrl={crianca.photoUrl}
            size="lg"
            className="max-md:size-12 max-md:text-[1.1rem]"
          />
          <div className="flex min-w-0 flex-1 basis-20 flex-col gap-1">
            <h3 id={titulo} className="sz-h2 [overflow-wrap:anywhere]">
              <Link
                href={childHref(crianca.id, undefined, visao.aluno)}
                prefetch={false}
                className="relative text-foreground before:absolute before:-inset-x-1 before:-inset-y-2 before:content-[''] hover:underline"
              >
                {crianca.name}
              </Link>
            </h3>
            {crianca.band ? (
              <BandLabel
                band={crianca.band}
                className="sz-tinta-parte-escura font-extrabold text-[0.85rem]"
              />
            ) : null}
          </div>
          {crianca.pendente ? null : (
            <KidsHandoffButton
              profileId={crianca.id}
              childName={crianca.name}
              next={visao.aluno}
              band={crianca.band}
              photoUrl={crianca.photoUrl}
              shortLabel="Abrir o Kids"
              className="sz-btn-outline min-h-11 gap-2 px-4 text-[0.85rem] max-md:px-3"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-3.5 p-5 max-md:p-4">
          {crianca.pendente ? null : <FraseDaSemana crianca={crianca} />}
          {crianca.pendente ? (
            <p className="text-[0.9rem]">
              O perfil de {crianca.name} está em preparação. Não é preciso repetir o cadastro.
            </p>
          ) : null}
          {crianca.identidadePendente ? (
            <Link
              href={childEditHref(crianca.id)}
              prefetch={false}
              className="text-[0.85rem] text-(--link) underline underline-offset-4"
            >
              Confirme o nome completo e o apelido público para os próximos certificados.
            </Link>
          ) : null}
          {etiquetas.length ? (
            <ul aria-label="Como está" className="flex list-none flex-wrap gap-2 p-0">
              {etiquetas.map((etiqueta) => (
                <li
                  key={etiqueta.texto}
                  className={cn('sz-tag whitespace-normal', TOM_DA_ETIQUETA[etiqueta.tom])}
                >
                  {etiqueta.texto}
                </li>
              ))}
            </ul>
          ) : null}
          {!crianca.pendente &&
          crianca.permissoes.organiza &&
          aparelho &&
          ['none', 'expired', 'expiring'].includes(aparelho) ? (
            <Link
              href={
                childHref(crianca.id, 'limites', visao.aluno) +
                (crianca.permissoes.decide ? '#tempo-e-aparelhos' : '')
              }
              prefetch={false}
              className="sz-btn-outline self-start min-h-11 text-[0.85rem]"
            >
              {aparelho === 'none' ? 'Autorizar outro aparelho' : 'Conferir aparelhos'}
            </Link>
          ) : null}
          {crianca.permissoes.lista.includes('communicate') && !crianca.pendente ? (
            <Link
              className="sz-link inline-flex min-h-11 items-center self-start text-[0.9rem]"
              href={`${RECADOS_DAS_CRIANCAS_HREF}?de=${encodeURIComponent(crianca.id)}`}
              prefetch={false}
            >
              Ver recados de {crianca.name}
            </Link>
          ) : null}
          <ul
            className={cn(
              'mt-auto grid list-none grid-cols-2 gap-2.5 p-0',
              visao.criancas.length === 1 &&
                (ladrilhos.length === 3
                  ? 'md:grid-cols-3'
                  : ladrilhos.length === 4
                    ? 'xl:grid-cols-4'
                    : ''),
            )}
          >
            {ladrilhos.map((ladrilho) => (
              <li key={ladrilho.aba} className="flex min-w-0">
                <Link
                  href={childHref(crianca.id, ladrilho.aba, visao.aluno)}
                  prefetch={false}
                  className="flex min-h-16 w-full min-w-0 flex-col gap-0.5 rounded-[14px] border border-border bg-card px-3.5 py-3 text-foreground max-[359px]:px-2.5 transition-colors hover:border-(--pen-tinta-suave)"
                >
                  <b className="break-words max-[359px]:text-[0.9rem]">{ladrilho.titulo}</b>
                  <span className="text-[0.85rem] text-muted-foreground">{ladrilho.apoio}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </ChildTone>
    </li>
  )
}

function LinhaDaVaga({ visao }: { visao: VisaoGeral }) {
  const linha = linhaDaVaga(visao.vaga)
  const lotado = visao.vaga.kind === 'pacote' && !linha.temVaga
  const semPlano = visao.vaga.kind === 'plano' && visao.vaga.allowance.kind === 'none'
  const consultar = visao.vaga.kind === 'cadastro'
  const porConvite = visao.adultos === null && consultar
  if (porConvite) return null
  return (
    <div className="sz-card-sm flex flex-wrap items-center justify-between gap-4 border-dashed bg-transparent p-5">
      <div className="sz-parte-familia flex min-w-0 flex-1 basis-72 items-center gap-3.5">
        <span className="sz-ico">
          <Plus aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <b>Vagas no Kids</b>
          <span className="text-[0.85rem] text-muted-foreground">{linha.texto}</span>
        </div>
      </div>
      {linha.temVaga ? null : linha.falhou ? (
        <Tentar>{null}</Tentar>
      ) : (
        <Link
          href={lotado ? FAMILIA_ROUTES.compras : semPlano ? FAMILIA_ROUTES.pacote : NEW_CHILD_HREF}
          prefetch={false}
          className="sz-btn-outline"
        >
          {lotado
            ? 'Ver vagas e compras'
            : semPlano
              ? 'Conhecer a assinatura'
              : consultar
                ? 'Conferir vagas no cadastro'
                : 'Ver como adicionar'}
        </Link>
      )}
    </div>
  )
}

function AdultosResumo({ visao }: { visao: VisaoGeral }) {
  const { adultos, criancas } = visao
  return (
    <section aria-labelledby="adultos-da-casa" className="sz-card flex flex-col gap-1 p-5">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="adultos-da-casa" className="sz-h2">
          Adultos da casa
        </h2>
        <Link
          href={RESPONSAVEIS_HREF}
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold text-(--link) hover:underline"
        >
          {adultos === null ? 'Ver minhas permissões' : 'Gerenciar acessos'}
        </Link>
      </div>
      {adultos === null ? (
        <p className="text-muted-foreground">
          Você acompanha {juntarNomes(criancas.map((item) => item.name))} a convite de outro adulto.
          Em Adultos da casa, confira as permissões que recebeu para cada perfil.
        </p>
      ) : adultos.state !== 'ok' ? (
        <Tentar>Não deu para ler os adultos agora.</Tentar>
      ) : (
        <>
          <ul className="flex list-none flex-col p-0">
            {adultos.value
              .filter((adulto) => adulto.criancas.some((item) => item.state !== 'revoked'))
              .map((adulto) => (
                <LinhaDoAdulto key={adulto.userId} adulto={adulto} />
              ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-border border-t pt-3">
            <span className="text-[0.85rem] text-muted-foreground">
              {criancas.some(
                (c) => c.formato === 'guarda' && c.permissoes.principal && c.permissoes.decide,
              )
                ? lugaresDosAdultos(adultos.value)
                : 'Cada adulto usa a própria conta. Confira os acessos disponíveis em Adultos da casa.'}
            </span>
            {cabeOutroAdulto(adultos.value) &&
            criancas.some(
              (c) => c.formato === 'guarda' && c.permissoes.principal && c.permissoes.decide,
            ) ? (
              <Link
                href={`${RESPONSAVEIS_HREF}#convidar`}
                prefetch={false}
                className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
              >
                Convidar outro adulto
              </Link>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}

function LinhaDoAdulto({ adulto }: { adulto: AdultoDaCasa }) {
  return (
    <li className="grid grid-cols-[2.45rem_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 border-border border-t py-3.5 first:border-t-0 sm:grid-cols-[2.45rem_minmax(0,1fr)_auto]">
      <span
        aria-hidden
        className={cn('sz-av', adulto.voce && 'bg-(--estrela) text-(--parte-conta)')}
      >
        {adulto.label.trim().charAt(0).toUpperCase()}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">
          {adulto.label}
          {adulto.voce ? ' · você' : ''}
        </b>
        <span className="text-[0.85rem] text-muted-foreground">{fraseDoAdulto(adulto)}</span>
      </div>
      {ehPrincipal(adulto) ? (
        <span className="sz-tag sz-tag-marinho col-start-2 justify-self-start sm:col-start-3">
          Principal
        </span>
      ) : (
        <Link
          href={RESPONSAVEIS_HREF}
          prefetch={false}
          className="sz-btn-outline min-h-11 px-4 text-[0.85rem] col-start-2 justify-self-start max-[359px]:col-span-2 max-[359px]:col-start-1 sm:col-start-3"
        >
          Mudar o que pode fazer
        </Link>
      )}
    </li>
  )
}

const PARTES_DO_FAZER_JUNTO = [
  {
    parte: 'sz-parte-aprender',
    titulo: 'Oficinas ao vivo',
    apoio: 'Consulte turmas e encontros',
    ancora: 'oficinas',
  },
  {
    parte: 'sz-parte-criar',
    titulo: 'Duplas',
    apoio: 'Uma atividade para duas crianças',
    ancora: 'duplas',
  },
  {
    parte: 'sz-parte-comunidade',
    titulo: 'Sugestões',
    apoio: 'Das bibliotecas, para cada criança',
    ancora: 'sugestoes',
  },
] as const

function FazerJuntoResumo({ podeOrganizar, dupla }: { podeOrganizar: boolean; dupla: boolean }) {
  return (
    <section aria-labelledby="fazer-junto" className="sz-card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="fazer-junto" className="sz-h2">
          Fazer junto
        </h2>
        <Link
          href={FAZER_JUNTO_HREF}
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold text-(--link) hover:underline"
        >
          Ver tudo
        </Link>
      </div>
      {podeOrganizar ? (
        <ul className="grid list-none gap-2.5 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(9rem,100%),1fr))]">
          {PARTES_DO_FAZER_JUNTO.filter((item) => dupla || item.ancora !== 'duplas').map((item) => (
            <li key={item.ancora} className={cn('flex min-w-0', item.parte)}>
              <Link
                href={`${FAZER_JUNTO_HREF}#${item.ancora}`}
                prefetch={false}
                className="flex min-h-[6.5rem] w-full min-w-0 flex-col gap-1 rounded-[14px] bg-(--parte-suave) p-3.5 text-foreground max-sm:min-h-0"
              >
                <b>{item.titulo}</b>
                <span className="text-[0.85rem] text-muted-foreground">{item.apoio}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.9rem]">
          Experimente uma atividade com a criança. Quem tem permissão para organizar atividades
          também pode enviar sugestões pelo Kids.
        </p>
      )}
    </section>
  )
}
