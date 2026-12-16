'use client'

import { Spinner } from '@sistemazero/ui/spinner'
import { RefreshCw, Sparkles, Trophy } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsTabs } from '@/components/kids/kids-tabs'
import { LeagueBoard } from '@/components/kids/league-board'
import { type ApiError, apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { LeagueMeView, RankingEntryView, RankingLeaderboardView } from '@/lib/types'
import { xpSources } from '@/lib/xp-sources'

const PAGE_SIZE = 20

/** A aba da liga no hash: é o que sobrevive ao "Tentar de novo", que recarrega a página. */
const ABA_LIGA = 'liga'

function recarregarNaAba(tab: 'general' | 'league') {
  window.history.replaceState(
    null,
    '',
    tab === 'league' ? `#${ABA_LIGA}` : window.location.pathname,
  )
  window.location.reload()
}

/**
 * O pódio da prancha GK-Ranking (proposta de gamificação de 06/12/2026): três cartões brancos, o 2º
 * à esquerda, o 1º no meio (mais alto e com o avatar maior) e o 3º à direita. A cor em volta do
 * avatar é a divisão da liga de cada um.
 *
 * ⚠️ O destaque sai da POSIÇÃO, não do índice: o ranking empata ("1, 1, 3"), e dois primeiros
 * lugares levam os dois o mesmo destaque.
 */
const ORDEM_NO_PODIO = ['order-2', 'order-1', 'order-3'] as const

export function RankingHub({
  header,
  initialRanking,
  league,
  rankingReview = false,
  leagueReview = false,
  rankingOutside = false,
  leagueOutside = false,
  hiddenByParent = false,
  canPublish = false,
  bandLabel = null,
  divisoes = false,
  descida = false,
}: {
  /** O cabeçalho da página (vem do servidor, que é dono do texto). As abas moram logo
   *  abaixo dele, na mesma faixa creme, como nas telas-modelo. */
  header?: ReactNode
  initialRanking: RankingLeaderboardView | null
  league: LeagueMeView | null
  /**
   * O placar geral não faz parte do acesso desta conta (Famílias e Escolas, lote 12): não é
   * falha, então a tela mostra um recado neutro, sem "Tentar de novo". Nunca fala de plano nem
   * de compra com a criança.
   */
  rankingReview?: boolean
  leagueReview?: boolean
  rankingOutside?: boolean
  leagueOutside?: boolean
  /**
   * Os pais desligaram "Deixar <nome> aparecer no ranking" (lote 12): a chave vale para o ranking
   * geral e para a liga. Recado neutro, sem "Tentar de novo" e sem tom de castigo.
   */
  hiddenByParent?: boolean
  /** Pode abrir o Estúdio livre (posse + ferramentas): só assim o jogo publicado vira fonte. */
  canPublish?: boolean
  /** O nome da faixa do placar ("Explorador"); `null` sem a faixa. */
  bandLabel?: string | null
  /** A fila das divisões da liga (o Explorador). */
  divisoes?: boolean
  /** O Construtor: a linha de quem desce na liga (ver `LeagueBoard`). */
  descida?: boolean
}) {
  const [tab, setTab] = useState<'general' | 'league'>('general')
  // O "Tentar de novo" RECARREGA a página (o placar vem do servidor), e a aba viajava junto:
  // quem estava na liga voltava no geral. Ela vai no hash, lido DEPOIS da montagem — ler
  // `location` no estado inicial diverge do HTML do servidor (full review de 11/09/2026).
  useEffect(() => {
    if (window.location.hash === `#${ABA_LIGA}`) setTab('league')
  }, [])
  const [items, setItems] = useState(initialRanking?.items ?? [])
  const [nextCursor, setNextCursor] = useState(initialRanking?.nextCursor ?? null)
  const [total, setTotal] = useState(initialRanking?.total ?? 0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [restarting, setRestarting] = useState(false)

  async function loadMore() {
    if (!nextCursor || loadingMore || restarting) return
    setLoadingMore(true)
    try {
      const page = await apiGet<RankingLeaderboardView>(
        `/api/members/gamification/ranking?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(nextCursor)}`,
      )
      if (page.band !== initialRanking?.band || page.monthKey !== initialRanking?.monthKey) {
        setRestarting(true)
        recarregarNaAba('general')
        return
      }
      setItems((current) => [...current, ...page.items])
      setNextCursor(page.nextCursor)
      setTotal(page.total)
    } catch (error) {
      if (
        (error as ApiError).code === 'RANKING_COHORT_CHANGED' ||
        [401, 403].includes((error as ApiError).status)
      ) {
        setRestarting(true)
        setItems([])
        setNextCursor(null)
        setTotal(0)
        recarregarNaAba('general')
        return
      }
      toast.error('Não foi possível carregar mais posições. Tente de novo.')
    } finally {
      setLoadingMore(false)
    }
  }

  if (restarting)
    return (
      <KidsBand tone="creme">
        <section role="status" className="kids-carta space-y-4 p-6">
          <p className="sz-display text-xl">Atualizando seu placar…</p>
          <button
            type="button"
            className="sz-btn-gradient min-h-11"
            onClick={() => recarregarNaAba('general')}
          >
            Reabrir ranking
          </button>
        </section>
      </KidsBand>
    )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <div>
        {header}
        <KidsTabs
          label="Qual placar mostrar"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'general', label: 'Ranking do mês' },
            { value: 'league', label: 'Minha liga' },
          ]}
          className={header ? 'mt-7' : undefined}
        />
      </div>
      {tab === 'general' ? (
        rankingOutside ? (
          <OutsideThisSpace title="O ranking geral não faz parte deste espaço" />
        ) : hiddenByParent ? (
          <OutsideThisSpace
            title="O ranking está desligado para você agora"
            description={RANKING_OFF_DESCRIPTION}
          />
        ) : rankingReview ? (
          <ScoreboardReview title="O ranking do mês precisa de uma conferência" />
        ) : (
          <GeneralRanking
            available={initialRanking !== null}
            items={items}
            me={initialRanking?.me ?? null}
            total={total}
            hasMore={nextCursor !== null}
            loadingMore={loadingMore}
            onLoadMore={loadMore}
          />
        )
      ) : leagueOutside ? (
        <OutsideThisSpace title="A liga da semana não faz parte deste espaço" />
      ) : hiddenByParent ? (
        <OutsideThisSpace
          title="A liga da semana está desligada para você agora"
          description={RANKING_OFF_DESCRIPTION}
        />
      ) : leagueReview ? (
        <ScoreboardReview title="A liga da semana precisa de uma conferência" />
      ) : league ? (
        <LeagueBoard league={league} bandLabel={bandLabel} divisoes={divisoes} descida={descida} />
      ) : (
        <Unavailable
          message="Sua liga não pôde ser carregada agora."
          onRetry={() => recarregarNaAba('league')}
        />
      )}
      {/* O quadro fala de subir no placar: some quando QUALQUER das leituras diz que a criança
          está fora (do acesso da conta ou desligada pelos pais), e na liga (a prancha só o põe
          no ranking do mês). */}
      {rankingReview ||
      rankingOutside ||
      leagueOutside ||
      hiddenByParent ||
      tab !== 'general' ? null : (
        <HowToClimb canPublish={canPublish} />
      )}
    </KidsBand>
  )
}

function GeneralRanking({
  available,
  items,
  me,
  total,
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  available: boolean
  items: RankingEntryView[]
  me: RankingEntryView | null
  total: number
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
}) {
  if (!available) {
    return (
      <Unavailable
        message="O ranking geral não pôde ser carregado agora."
        onRetry={() => recarregarNaAba('general')}
      />
    )
  }
  if (items.length === 0) {
    return (
      <KidsEmptyState
        icon={Sparkles}
        titleAs="h2"
        title="O placar está só começando!"
        description="Conclua uma aula ou passe num quiz para ganhar XP e aparecer aqui junto com os outros criadores."
      />
    )
  }

  const meIsLoaded = items.some((entry) => entry.isMe)
  return (
    <section aria-label="Ranking do mês da sua faixa" className="flex flex-col gap-6">
      <Podium entries={items.slice(0, 3)} />
      <div className="rounded-[1.75rem] bg-card px-4 py-6 md:px-7 md:py-7">
        {items.length > 3 ? (
          <ol className="space-y-2">
            {items.slice(3).map((entry, index) => (
              <li
                // A lista só cresce por append; os campos públicos não formam uma chave
                // única sem reintroduzir o id privado do perfil.
                // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
                key={index + 3}
              >
                <RankingRow entry={entry} />
              </li>
            ))}
          </ol>
        ) : null}

        {!meIsLoaded ? (
          me ? (
            // Quem ainda não apareceu na página carregada vê a própria linha presa no pé
            // da tela, para não precisar rolar o placar inteiro atrás de si.
            <div className="sticky bottom-20 z-10 mt-4 rounded-[1.25rem] bg-card p-2 shadow-[0_10px_30px_-18px_rgb(12_30_62/0.45)] md:bottom-4">
              <p className="px-2 pt-1 pb-2 font-extrabold text-primary text-xs uppercase tracking-[0.12em]">
                Sua posição
              </p>
              <RankingRow entry={me} />
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-background px-4 py-3 text-center font-bold text-[0.9375rem]">
              Ganhe seu primeiro XP para entrar no ranking! 🚀
            </p>
          )
        ) : null}

        {hasMore ? (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={onLoadMore}
              disabled={loadingMore}
              className="sz-btn-gradient sz-btn-contorno h-10 gap-2 px-5 text-sm disabled:opacity-60"
            >
              {loadingMore ? <Spinner /> : null}
              Ver mais
            </button>
          </div>
        ) : (
          <p className="mt-6 text-center font-semibold text-muted-foreground text-sm">
            Você chegou ao fim do ranking: {total} {total === 1 ? 'criador' : 'criadores'} com XP.
          </p>
        )}
      </div>
    </section>
  )
}

function Podium({ entries }: { entries: RankingEntryView[] }) {
  return (
    <ol className="grid grid-cols-3 items-end gap-3 md:gap-4">
      {entries.map((entry, index) => {
        const first = entry.position === 1
        return (
          <li
            // O pódio preserva a ordem da primeira página e nunca é reordenado no cliente.
            // biome-ignore lint/suspicious/noArrayIndexKey: os dados públicos não têm id único
            key={index}
            className={cn(
              'kids-carta flex min-w-0 flex-col items-center px-3 text-center',
              first ? 'py-7 md:py-8' : 'py-5 md:py-6',
              ORDEM_NO_PODIO[index],
              // Com um só no placar, ele fica no meio (e com dois, o 2º à esquerda dele).
              entries.length === 1 && 'col-start-2',
            )}
          >
            {/* A posição é DITA aqui: o `<ol>` conta pela ordem no DOM, e o placar é por
                competição (dois empatados em 1º levam o 3º ao terceiro lugar), então a
                contagem da lista divergiria do que está na tela. */}
            <span className="sr-only">{entry.position}º lugar</span>
            <AvatarWithAura
              photoUrl={entry.photoUrl}
              name={entry.firstName ?? (entry.isMe ? 'Você' : null)}
              division={entry.division}
              size="lg"
              className={first ? 'size-16 md:size-[4.5rem]' : 'size-12 md:size-[3.75rem]'}
              label={entry.isMe ? 'Seu avatar' : `Avatar de ${entry.firstName ?? 'colega'}`}
            />
            <div className="mt-3 flex max-w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
              <ParticipantName
                entry={entry}
                className={cn(
                  'max-w-full truncate font-extrabold',
                  first ? 'text-lg md:text-xl' : 'text-base md:text-lg',
                )}
              />
            </div>
            <span className="mt-1.5 font-medium text-muted-foreground text-sm tabular-nums">
              {/* O número já foi dito lá em cima ("Nº lugar"): aqui ele é só desenho. */}
              <span aria-hidden="true">{entry.position}º · </span>
              {entry.xp.toLocaleString('pt-BR')} XP
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function RankingRow({ entry }: { entry: RankingEntryView }) {
  return (
    <div
      className={cn(
        'flex min-h-[3.75rem] items-center gap-3 rounded-2xl px-3.5 py-2 md:gap-4 md:px-[1.125rem]',
        // A própria linha ganha o contorno azul da marca (o "você está aqui" da prancha); as
        // outras ficam no cinza-claro do fundo do app.
        entry.isMe ? 'bg-(--band-ceu) ring-2 ring-primary ring-inset' : 'bg-background',
      )}
    >
      <span className="sz-display w-8 shrink-0 text-lg tabular-nums md:w-9">{entry.position}</span>
      <AvatarWithAura
        photoUrl={entry.photoUrl}
        name={entry.firstName ?? (entry.isMe ? 'Você' : null)}
        division={entry.division}
        size="sm"
        className="size-9"
        label={entry.isMe ? 'Seu avatar' : `Avatar de ${entry.firstName ?? 'colega'}`}
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
        <ParticipantName entry={entry} className="truncate font-extrabold text-base" />
      </div>
      <span className="shrink-0 font-extrabold text-[0.9375rem] tabular-nums">
        {entry.xp.toLocaleString('pt-BR')} XP
      </span>
    </div>
  )
}

/**
 * O nome no placar, com a pílula azul "você" na própria criança (o desenho das
 * telas-modelo). O nome vira link para o perfil público só quando o colega é público
 * (opt-in dos pais). Sem o primeiro nome, a própria criança é "Você" (e aí a pílula
 * sobraria) e o colega é "Colega".
 */
function ParticipantName({ entry, className }: { entry: RankingEntryView; className?: string }) {
  const name = entry.firstName ?? (entry.isMe ? 'Você' : 'Colega')
  return (
    <>
      {entry.profileId ? (
        <Link href={`/crianca/${entry.profileId}`} className={cn(className, 'hover:underline')}>
          {name}
        </Link>
      ) : (
        <span className={className}>{name}</span>
      )}
      {entry.isMe && entry.firstName ? (
        <span className="shrink-0 font-extrabold text-primary text-sm">você</span>
      ) : null}
    </>
  )
}

/**
 * "Placar em pausa": o servidor não respondeu. Não é placar vazio, então o círculo é o
 * creme do tom `pausa` (o amarelo é o de festejar), e o botão recarrega a página: o
 * placar vem do servidor, e um `router.refresh()` não refaria o estado já montado aqui.
 */
function Unavailable({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <KidsEmptyState
      tone="pausa"
      icon={Trophy}
      // O recado É a parte da faixa (vem logo abaixo do h1 da página).
      titleAs="h2"
      title="Placar em pausa"
      description={`${message} Tente novamente em instantes.`}
      action={
        <button type="button" onClick={onRetry} className="sz-btn-gradient gap-2.5 px-6">
          <RefreshCw className="size-[1.125rem]" aria-hidden />
          Tentar de novo
        </button>
      }
    />
  )
}

/**
 * O ranking desligado pelos pais (lote 12): diz de quem é a escolha sem soar como castigo, e o XP
 * continua valendo.
 */
const RANKING_OFF_DESCRIPTION =
  'O ranking fica desligado para você agora, pela sua faixa ou por escolha da sua família. Você continua ganhando XP em cada aula e atividade.'

/**
 * O placar geral fora do acesso desta conta ou desligado pelos pais (lote 12): recado neutro, sem
 * botão de tentar de novo (não é falha) e sem falar de plano nem de compra com a criança. O XP
 * continua valendo e fica no perfil.
 */
function ScoreboardReview({ title }: { title: string }) {
  return (
    <OutsideThisSpace
      title={title}
      description="Peça a um responsável para avisar o suporte do Sistema Zero. Você pode continuar criando e fazendo suas aulas."
    />
  )
}
function OutsideThisSpace({
  title,
  description = 'Você continua ganhando XP em cada aula e atividade, e ele fica no seu perfil.',
}: {
  title: string
  description?: string
}) {
  return <KidsEmptyState icon={Trophy} titleAs="h2" title={title} description={description} />
}

/** O fim da página: quanto vale cada coisa, com os números do servidor (prancha GK-Ranking). */
function HowToClimb({ canPublish }: { canPublish: boolean }) {
  const fontes = xpSources({ canPublish })
  return (
    <section
      aria-labelledby="como-subir-no-placar"
      className="rounded-[1.75rem] bg-card px-5 py-6 md:px-7 md:py-7"
    >
      <h2 id="como-subir-no-placar" className="sz-display text-xl md:text-[1.375rem]">
        XP é o que move o placar
      </h2>
      <ul
        className={cn(
          'mt-4 grid gap-3 sm:grid-cols-2',
          fontes.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
        )}
      >
        {fontes.map((fonte) => (
          <li key={fonte.id} className="rounded-[1.25rem] bg-background p-4 md:p-5">
            <p className="sz-display text-[1.75rem] leading-none tabular-nums">{fonte.value}</p>
            <p className="mt-3 font-medium text-[0.875rem] text-muted-foreground leading-snug">
              {fonte.label}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-medium text-muted-foreground text-xs leading-relaxed">
        O seu XP de todos os tempos fica no seu perfil. Moedas não contam aqui: gastar moedas nunca
        tira você do lugar.
      </p>
    </section>
  )
}
