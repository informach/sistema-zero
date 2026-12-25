'use client'

import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { ArrowRight, ChevronDown, Medal, RefreshCw, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import { Fragment, useEffect, useState } from 'react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { cn } from '@/lib/cn'
import { LEAGUE_TIERS, nextTier, tierInfo } from '@/lib/league-info'
import type { LeagueMeView, RankingEntryView, RankingLeaderboardView } from '@/lib/types'
import { AvatarWithAura } from '../../avatar-with-aura'
import { FaiscaBotao, ZappyFala } from '../../faisca/faisca-parts'
import { KidsBand } from '../../kids-band'
import { useRankingDoMes } from '../../use-ranking-do-mes'
import { ExploradorRecado, Ladrilho, OuvirRedondo, tom } from '../pagina'

type Aba = 'liga' | 'mes'
const VOLTAR = voltarPara('/perfil')
/** Quantas linhas aparecem antes do "Ver todos". */
const LINHAS_DA_LIGA = 9

/** "Tentar de novo" recarrega a página (o placar vem do servidor), e a aba viaja no endereço. */
function recarregar(aba: Aba) {
  window.history.replaceState(null, '', aba === 'mes' ? '#mes' : '#liga')
  window.location.reload()
}

/**
 * Minha liga e Ranking do mês do Explorador (pranchas Liga, RankingMes e LigaDesligada). A liga vem
 * primeiro, com a linha de quem sobe desenhada na lista; a chave da família desliga as duas.
 */
export function LigaDoExplorador({
  estado,
  ranking,
  liga,
  podePublicar,
}: {
  estado: 'ok' | 'desligada' | 'fora' | 'conferir'
  ranking: RankingLeaderboardView | null
  liga: LeagueMeView | null
  /** Pode pôr jogo no Mural: só assim ele é dito como fonte de XP. */
  podePublicar: boolean
}) {
  const [aba, setAba] = useState<Aba>('liga')
  // Lido depois da montagem: no estado inicial divergiria do HTML do servidor.
  useEffect(() => {
    if (window.location.hash === '#mes') setAba('mes')
  }, [])

  if (estado !== 'ok') return <SemLiga estado={estado} />
  const titulo =
    aba === 'mes' ? 'Ranking do mês' : liga ? `Liga ${tierInfo(liga.tier).labelPt}` : 'Minha liga'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
        titulo={titulo}
        fala={[
          titulo,
          aba === 'mes'
            ? 'O ranking começa de novo todo mês.'
            : 'Veja quem está na sua liga nesta semana.',
        ]}
        voltar={VOLTAR}
      >
        <div
          role="group"
          aria-label="Mostrar"
          className="flex gap-1.5 rounded-[1.25rem] bg-(--sz-ground-alt) p-1.5"
        >
          {(
            [
              ['liga', 'Minha liga'],
              ['mes', 'Ranking do mês'],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={aba === id}
              onClick={() => setAba(id)}
              className="min-h-12 rounded-[0.9375rem] px-3.5 font-black text-(--sz-ink) aria-pressed:bg-white md:px-5 md:text-lg"
            >
              {nome}
            </button>
          ))}
        </div>
      </AltoDaPagina>
      {aba === 'liga' ? (
        liga ? (
          <Liga liga={liga} podePublicar={podePublicar} />
        ) : (
          <NaoVeio frase="A sua liga não veio agora." aba="liga" />
        )
      ) : ranking ? (
        <RankingDoMes ranking={ranking} />
      ) : (
        <NaoVeio frase="O ranking não veio agora." aba="mes" />
      )}
    </KidsBand>
  )
}

function Liga({ liga, podePublicar }: { liga: LeagueMeView; podePublicar: boolean }) {
  const [todos, setTodos] = useState(false)
  const acima = nextTier(liga.tier)
  const sobem = acima ? liga.promotionCount : 0
  const linhas = todos ? liga.entries : liga.entries.slice(0, LINHAS_DA_LIGA)
  const euEscondido = todos
    ? null
    : (liga.entries.slice(LINHAS_DA_LIGA).find((entry) => entry.isMe) ?? null)
  const frase = !acima
    ? 'Esta é a liga mais alta. Acaba no domingo.'
    : sobem === 0
      ? 'Tem pouca gente nesta semana. Acaba no domingo.'
      : sobem === 1
        ? `O primeiro sobe para a ${tierInfo(acima).labelPt}. Acaba no domingo.`
        : `Os ${sobem} primeiros sobem para a ${tierInfo(acima).labelPt}. Acaba no domingo.`
  const comoGanhar = podePublicar
    ? 'Aula, atividade e jogo no Mural dão XP. Faça no seu tempo!'
    : 'Aula e atividade dão XP. Faça no seu tempo!'
  return (
    <>
      <section
        aria-labelledby="minha-liga"
        className="fx-hero flex flex-wrap items-center gap-x-7 gap-y-4 p-5 md:px-8.5 md:py-7"
        style={tom('#8a4b16')}
      >
        <Ladrilho icone={Trophy} cor="ajuda" className="size-20 md:size-30 md:rounded-[2rem]" />
        <div className="min-w-0 flex-1 basis-52">
          <h2 id="minha-liga" className="sz-display m-0 text-3xl leading-tight md:text-[2.75rem]">
            {liga.myPosition > 0 ? `Você está em ${liga.myPosition}º!` : 'A sua semana começou!'}
          </h2>
          <p className="m-0 mt-1 font-extrabold text-lg leading-snug md:text-[1.3125rem]">
            {frase}
          </p>
        </div>
        <OuvirRedondo textos={[frase]} />
      </section>
      <ol
        aria-label="As ligas"
        className="m-0 flex list-none flex-wrap gap-3 p-0 lg:grid lg:grid-cols-5"
      >
        {LEAGUE_TIERS.map((tier) => {
          const info = tierInfo(tier)
          const atual = tier === liga.tier
          return (
            <li
              key={tier}
              aria-current={atual ? 'step' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-[1.375rem] bg-card px-3.5 py-3 font-black text-lg',
                atual ? 'shadow-[0_0_0_4px_var(--sz-yellow)]' : 'shadow-[0_0_0_2px_var(--sz-line)]',
              )}
            >
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-[0.875rem] text-[#0f1a33] md:size-11.5"
                style={{ background: info.color }}
              >
                <Trophy className="size-6" strokeWidth={2.4} />
              </span>
              {info.labelPt}
            </li>
          )
        })}
      </ol>
      <section aria-label="Quem está na liga" className="fx-carta p-3 md:p-5">
        <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
          {linhas.map((entry, indice) => {
            const ultimoQueSobe =
              acima !== null &&
              sobem > 0 &&
              entry.position <= sobem &&
              (liga.entries[indice + 1]?.position ?? Number.POSITIVE_INFINITY) > sobem
            return (
              // A lista é do servidor, sem reordenar aqui, e as posições empatam.
              // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
              <Fragment key={indice}>
                <Linha entry={entry} xp={entry.weeklyXp} divisao={entry.division ?? liga.tier} />
                {ultimoQueSobe ? (
                  <li className="flex items-center gap-3 px-4 py-1.5 font-black text-(--sz-green) text-lg">
                    <ArrowRight className="size-5.5 -rotate-90" strokeWidth={3} aria-hidden />
                    Sobem para a {tierInfo(acima).labelPt} até aqui
                    <span aria-hidden className="h-1 flex-1 rounded-full bg-current opacity-35" />
                  </li>
                ) : null}
              </Fragment>
            )
          })}
          {euEscondido ? (
            <>
              <Reticencias />
              <Linha
                entry={euEscondido}
                xp={euEscondido.weeklyXp}
                divisao={euEscondido.division ?? liga.tier}
              />
            </>
          ) : null}
        </ol>
        {!todos && liga.entries.length > LINHAS_DA_LIGA ? (
          <div className="flex justify-center pt-4">
            <BotaoDoExplorador icone={ChevronDown} onClick={() => setTodos(true)}>
              Ver todos
            </BotaoDoExplorador>
          </div>
        ) : null}
      </section>
      <ZappyFala texto={comoGanhar} pose="happy" />
    </>
  )
}

/** Só a figura: a linha seguinte já diz a posição. */
function Reticencias() {
  return (
    <li aria-hidden className="text-center font-black text-(--sz-ink-muted) text-2xl leading-none">
      ···
    </li>
  )
}

interface Pessoa {
  position: number
  isMe: boolean
  firstName?: string | null
  photoUrl?: string | null
  profileId?: string
}

function Nome({ entry, className }: { entry: Pessoa; className?: string }) {
  const nome = entry.firstName ?? (entry.isMe ? 'Você' : 'Colega')
  const texto = entry.isMe && entry.firstName ? `${nome} (você)` : nome
  // Só o colega público (escolha da família dele) leva ao perfil.
  return entry.profileId ? (
    <Link
      href={`/crianca/${entry.profileId}`}
      prefetch={false}
      className={cn('inline-flex min-h-11 items-center hover:underline', className)}
    >
      {texto}
    </Link>
  ) : (
    <span className={className}>{texto}</span>
  )
}

function Linha({
  entry,
  xp,
  divisao,
}: {
  entry: Pessoa
  xp: number
  divisao?: string | null | undefined
}) {
  return (
    <li
      className={cn(
        'flex min-h-16 items-center gap-3 rounded-[1.25rem] px-2.5 py-2 md:gap-4.5 md:px-4.5 md:py-3',
        entry.isMe && 'bg-[#eef3ff] shadow-[inset_0_0_0_4px_#1b5cf3]',
      )}
    >
      <span className="sz-display w-10 shrink-0 text-center text-2xl md:w-11 md:text-[1.75rem]">
        {entry.position}º
      </span>
      <AvatarWithAura
        photoUrl={entry.photoUrl ?? null}
        name={entry.firstName ?? null}
        division={divisao ?? null}
        size="md"
        className="size-11 md:size-13.5"
        label={entry.isMe ? 'Seu personagem' : `Personagem de ${entry.firstName ?? 'um colega'}`}
      />
      <span className="min-w-0 flex-1 font-black text-lg [overflow-wrap:anywhere] md:text-[1.3125rem]">
        <Nome entry={entry} />
      </span>
      <span className="flex shrink-0 items-center gap-1.5 font-black text-(--sz-action-step) text-lg tabular-nums">
        <Zap className="size-5.5" strokeWidth={2.6} aria-hidden />
        {xp.toLocaleString('pt-BR')}
        <span className="sr-only"> XP</span>
      </span>
    </li>
  )
}

/** O degrau de cada lugar: a cor e a altura saem da POSIÇÃO, porque o ranking empata. */
const DEGRAU: Record<number, { cor: string; altura: string }> = {
  1: { cor: '#ffc02e', altura: 'h-28 md:h-40' },
  2: { cor: '#c9d3e2', altura: 'h-20 md:h-27.5' },
  3: { cor: '#e0a26b', altura: 'h-16 md:h-21' },
}
const ORDEM_NO_PODIO = ['order-2', 'order-1', 'order-3'] as const

function RankingDoMes({ ranking }: { ranking: RankingLeaderboardView }) {
  const { items, hasMore, loadingMore, restarting, loadMore } = useRankingDoMes(ranking, () =>
    recarregar('mes'),
  )
  const [aberto, setAberto] = useState(false)
  if (restarting) return <NaoVeio frase="O ranking mudou agora." aba="mes" />
  if (!items.length)
    return (
      <ExploradorRecado
        id="ranking-vazio"
        titulo="O ranking está só começando."
        texto="Termine uma aula para ganhar XP e aparecer aqui."
      >
        <FaiscaBotao href="/trilhas" amarelo className="fx-botao--ex">
          Ir para Aprender
        </FaiscaBotao>
      </ExploradorRecado>
    )
  const resto = items.slice(3)
  const visiveis = aberto ? resto : resto.slice(0, 2)
  const eu: RankingEntryView | null = ranking.me
  const euNaTela = [...items.slice(0, 3), ...visiveis].some((entry) => entry.isMe)
  const temMais = aberto ? hasMore : resto.length > visiveis.length || hasMore
  return (
    <>
      <section
        aria-label="Os três primeiros"
        className="fx-carta mx-auto w-full max-w-[51.25rem] overflow-hidden px-3 pt-6 md:px-5"
      >
        <ol className="m-0 grid list-none grid-cols-3 items-end gap-2.5 p-0 md:gap-4.5">
          {items.slice(0, 3).map((entry, indice) => {
            const degrau = DEGRAU[entry.position] ?? { cor: '#e0a26b', altura: 'h-16 md:h-21' }
            const primeiro = entry.position === 1
            return (
              <li
                // Só os três primeiros, na ordem do servidor.
                // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
                key={indice}
                className={cn(
                  'flex min-w-0 flex-col items-center gap-2 text-center',
                  ORDEM_NO_PODIO[indice],
                  items.length === 1 && 'col-start-2',
                )}
              >
                <span className="rounded-full" style={{ boxShadow: `0 0 0 6px ${degrau.cor}` }}>
                  <AvatarWithAura
                    photoUrl={entry.photoUrl}
                    name={entry.firstName}
                    size="xl"
                    className={primeiro ? 'size-18 md:size-28' : 'size-15 md:size-23'}
                    label={
                      entry.isMe
                        ? 'Seu personagem'
                        : `Personagem de ${entry.firstName ?? 'um colega'}`
                    }
                  />
                </span>
                <span className="sz-display mt-1 max-w-full text-lg leading-tight [overflow-wrap:anywhere] md:text-[1.5625rem]">
                  <Nome entry={entry} />
                </span>
                <span className="font-black text-(--sz-ink-muted) tabular-nums md:text-lg">
                  {entry.xp.toLocaleString('pt-BR')} XP
                </span>
                <span
                  className={cn(
                    'sz-display grid w-full place-items-center rounded-t-[1.375rem] text-3xl text-[#0f1a33] md:text-[2.875rem]',
                    degrau.altura,
                  )}
                  style={{ background: degrau.cor }}
                >
                  {entry.position}º
                </span>
              </li>
            )
          })}
        </ol>
      </section>
      {visiveis.length || (eu && !euNaTela) || temMais ? (
        <section aria-label="Os outros lugares" className="fx-carta p-3 md:p-5">
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {visiveis.map((entry, indice) => (
              // A lista só cresce no fim e não tem id público.
              // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
              <Linha key={indice} entry={entry} xp={entry.xp} divisao={entry.division} />
            ))}
            {eu && !euNaTela ? (
              <>
                <Reticencias />
                <Linha entry={eu} xp={eu.xp} divisao={eu.division} />
              </>
            ) : null}
          </ol>
          {temMais ? (
            <div className="flex justify-center pt-4">
              <BotaoDoExplorador
                icone={ChevronDown}
                disabled={loadingMore}
                onClick={() => (aberto ? void loadMore() : setAberto(true))}
              >
                Ver mais
              </BotaoDoExplorador>
            </div>
          ) : null}
        </section>
      ) : null}
      {eu ? null : (
        <p className="fx-carta m-0 p-5 font-extrabold text-lg">
          Ganhe o seu primeiro XP do mês para entrar no ranking.
        </p>
      )}
      <ZappyFala texto="O ranking começa de novo todo mês. Todo mundo sai do zero!" pose="happy" />
    </>
  )
}

function NaoVeio({ frase, aba }: { frase: string; aba: Aba }) {
  return (
    <ExploradorRecado
      id="liga-nao-veio"
      pose="thinking"
      titulo={frase}
      texto="O seu XP está guardado. Tente de novo."
    >
      <BotaoDoExplorador cor="amarelo" icone={RefreshCw} onClick={() => recarregar(aba)}>
        Tentar de novo
      </BotaoDoExplorador>
    </ExploradorRecado>
  )
}

const RECADO = {
  desligada: {
    titulo: 'A liga está desligada para você agora.',
    texto: 'Foi uma escolha da sua família. Seu XP continua contando.',
  },
  fora: {
    titulo: 'A liga não faz parte deste espaço.',
    texto: 'Seu XP continua contando em cada aula e atividade.',
  },
  conferir: {
    titulo: 'A equipe precisa conferir a sua liga.',
    texto: 'Peça para um adulto da sua família falar com a equipe. Seu XP continua contando.',
  },
} as const

/** Sem liga por escolha da família, pelo acesso da conta ou por conferência: nunca é falha. */
function SemLiga({ estado }: { estado: keyof typeof RECADO }) {
  const { titulo, texto } = RECADO[estado]
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina titulo="Minha liga" fala={['Minha liga']} voltar={VOLTAR} />
      <ExploradorRecado id="sem-liga" pose="happy" titulo={titulo} texto={texto}>
        <FaiscaBotao
          href="/perfil/conquistas"
          amarelo
          className="fx-botao--ex"
          icone={<Medal className="size-6" strokeWidth={2.6} aria-hidden />}
        >
          Ver minhas conquistas
        </FaiscaBotao>
      </ExploradorRecado>
    </KidsBand>
  )
}
