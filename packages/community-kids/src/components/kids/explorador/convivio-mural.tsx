'use client'

import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { TeamGameBadge } from '@sistemazero/member-shell/components/mural-origin'
import {
  Copy,
  Heart,
  ImageIcon,
  Megaphone,
  MessagesSquare,
  Play,
  RotateCw,
  Send,
  Smile,
  Sparkles,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { KidsSpaceContentProps } from '@/components/kids/kids-space-content'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import type { MuralSort } from '@/components/kids/mural-sort'
import { authorText } from '@/components/kids/space-author'
import { cn } from '@/lib/cn'
import type { HubThreadView } from '@/lib/types'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { AvisosDaEquipe } from './convivio-avisos'
import { MensagemDaConversa } from './convivio-clube'
import { JanelaDaVersao, JanelaDaVersaoFechada, JanelaIncomodou } from './convivio-incomodo'
import { CapaDoJogo, EstadoDaLista, QuemFez } from './convivio-pecas'
import type { ConvivioExplorador } from './convivio-tipos'
import {
  CartaoDoJogo,
  JanelaDoPedido,
  JanelaNoAr,
  MeusPedidos,
  MostrarNoMural,
  pedidoPublicado,
  usePorNoMural,
} from './mural-mostrar'
import { ExploradorHeroi, Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * O Mural do Explorador (7 e 8 anos, proposta de 24/12/2026): mostrar um jogo com o sim de um
 * adulto, jogar o dos outros e dizer o que achou com três frases prontas (as reações de sempre, sem
 * caixa de texto; o Hub também recusa o comentário livre nesta faixa).
 */

const FRASES = [
  { emoji: '❤️', texto: 'Gostei', icone: Heart, cor: 'rosa' },
  { emoji: '⭐', texto: 'Ideia legal', icone: Sparkles, cor: 'criar' },
  { emoji: '😂', texto: 'Me fez rir', icone: Smile, cor: 'ajuda' },
] as const
const GOSTEI = FRASES[0].emoji

const ORDENS: readonly { valor: MuralSort; rotulo: string }[] = [
  { valor: 'recent', rotulo: 'Novos' },
  { valor: 'plays', rotulo: 'Mais jogados' },
]

const enderecoDeJogar = (playId: string) => `/jogar/${encodeURIComponent(playId)}`

type Reagir = KidsSpaceContentProps['discussion']['onReact']

export function ExploradorMural({
  conteudo,
  convivio,
  onRecarregar,
  onAbrirJogo,
}: {
  conteudo: KidsSpaceContentProps
  convivio: ConvivioExplorador
  /** Busca a lista de novo (depois de um jogo entrar no Mural). */
  onRecarregar: () => void
  onAbrirJogo: (playId: string) => void
}) {
  const { context, discussion, feed, report } = conteudo
  const { viewerId } = context
  const podeMostrar = context.space.canInteract && discussion.onRemix !== null
  const [mostrando, setMostrando] = useState(false)
  const direto = useEnvioDireto()
  const explicacao = direto
    ? 'Com a permissão da família, seu jogo aparece depois da checagem.'
    : ADULTO_OLHA
  const [pedidos, setPedidos] = useState(convivio.pedidos)
  const [feito, setFeito] = useState<PedidoMural | null>(null)
  useEffect(() => setPedidos(convivio.pedidos), [convivio.pedidos])
  const mural = usePorNoMural({
    viewerId,
    fonte: convivio.fonte,
    comAEquipe: convivio.comAEquipe,
    onPublicado: (pedido, jogo) => {
      setPedidos(
        (atual) =>
          atual?.map((item) => (item.id === pedido.id ? pedidoPublicado(item, jogo) : item)) ??
          atual,
      )
      onRecarregar()
    },
  })

  const janelas = (
    <>
      {feito ? <JanelaDoPedido pedido={feito} onFechar={() => setFeito(null)} /> : null}
      {mural.noAr ? (
        <JanelaNoAr
          jogo={mural.noAr}
          autor={convivio.autor}
          onFechar={mural.fecharNoAr}
          onVer={() => {
            const playId = mural.noAr?.playId
            mural.fecharNoAr()
            if (playId) onAbrirJogo(playId)
          }}
        />
      ) : null}
      {report.reportOpen ? (
        <JanelaIncomodou
          lugar="jogo"
          foi={report.reportFoi === true}
          ocupado={report.reportBusy}
          travado={report.reportReasonLocked === true}
          erro={report.reportErro ?? null}
          viewerId={viewerId}
          voz={convivio.voz}
          onEnviar={(motivo) => report.onSubmitReason?.(motivo)}
          onFechar={report.onCloseReport}
        />
      ) : null}
    </>
  )

  if (discussion.thread)
    return (
      <>
        <JogoDoMural
          key={discussion.thread.id}
          conteudo={conteudo}
          thread={discussion.thread}
          autor={convivio.autor}
        />
        {janelas}
      </>
    )

  if (mostrando)
    return (
      <MostrarNoMural
        viewerId={viewerId}
        fonte={convivio.fonte}
        criacoes={convivio.criacoes}
        onVoltar={() => setMostrando(false)}
        onPedido={(pedido) => {
          setPedidos((atual) => [pedido, ...(atual ?? []).filter((item) => item.id !== pedido.id)])
          setMostrando(false)
          setFeito(pedido)
        }}
      />
    )

  const pronto = feed.state === undefined || feed.state === 'ready'
  const vazio = pronto && feed.threads.length === 0
  const mostrar = (
    <button
      type="button"
      onClick={() => setMostrando(true)}
      className="fx-botao fx-botao--ex text-(--sz-ink)"
      style={tom('ajuda')}
    >
      <Send className="size-6" strokeWidth={2.4} aria-hidden />
      Mostrar uma criação
    </button>
  )
  return (
    <>
      <AltoDaPagina
        titulo="Mural"
        fala={[
          'Mural.',
          'Aqui você joga os jogos de outras crianças.',
          ...(podeMostrar ? ['Você também pode mostrar um jogo seu.'] : []),
        ]}
      >
        {
          <>
            <AvisosDaEquipe />
            {convivio.clube ? (
              <Link
                href="/clube-dos-criadores"
                prefetch={false}
                className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
              >
                <MessagesSquare className="size-5" strokeWidth={2.4} aria-hidden />
                Clube
              </Link>
            ) : null}
          </>
        }
      </AltoDaPagina>
      {vazio ? (
        <VazioDoMural podeMostrar={podeMostrar} mostrar={mostrar} />
      ) : podeMostrar && feed.state === 'unavailable' ? (
        <section
          aria-labelledby="mural-mostrar"
          className="fx-hero flex flex-wrap items-center gap-4 p-5 md:px-7"
          style={tom('rosa')}
        >
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[#c8246f]"
          >
            <Send className="size-7" strokeWidth={2.4} />
          </span>
          <h2 id="mural-mostrar" className="sz-display m-0 min-w-0 flex-[1_1_14rem] text-3xl">
            Mostre um jogo seu!
          </h2>
          <OuvirRedondo textos={['Mostre um jogo seu!', explicacao]} />
          {mostrar}
        </section>
      ) : podeMostrar ? (
        <ExploradorHeroi
          id="mural-mostrar"
          parte="rosa"
          titulo="Mostre um jogo seu!"
          sub={explicacao}
          arte="/ilustra/explorador/v-peixes.svg"
          ouvir={['Mostre um jogo seu!', explicacao]}
          acoes={mostrar}
          compacto
        />
      ) : null}
      {podeMostrar && !direto ? (
        <MeusPedidos
          pedidos={pedidos}
          comAEquipe={mural.comAEquipe}
          pondo={mural.pondo}
          erro={mural.erro}
          onPor={(pedido) => void mural.por(pedido)}
        />
      ) : null}
      {vazio ? null : <JogosParaJogar conteudo={conteudo} />}
      {janelas}
    </>
  )
}

const ADULTO_OLHA = 'Um adulto da sua família olha antes de aparecer aqui.'
const SEM_JOGOS = 'O Mural está esperando o primeiro jogo.'
const SEM_JOGOS_TEXTO = 'Pode ser o seu! Um adulto da sua família olha antes.'

function VazioDoMural({
  podeMostrar,
  mostrar,
}: {
  podeMostrar: boolean
  mostrar: React.ReactNode
}) {
  const direto = useEnvioDireto()
  return podeMostrar ? (
    <EstadoDaLista
      pose="speaking"
      grande
      titulo={SEM_JOGOS}
      texto={direto ? 'Pode ser o seu! Escolha um jogo para a gente conferir.' : SEM_JOGOS_TEXTO}
    >
      {mostrar}
    </EstadoDaLista>
  ) : (
    <EstadoDaLista
      pose="speaking"
      grande
      titulo={SEM_JOGOS}
      texto="Quando alguém mostrar um jogo, ele aparece aqui."
    />
  )
}

function JogosParaJogar({ conteudo }: { conteudo: KidsSpaceContentProps }) {
  const { context, discussion, feed } = conteudo
  const { challenge } = feed
  const prateleira = challenge
    ? feed.challengeThreads.length > 0
      ? feed.challengeThreads
      : feed.threads.filter((item) => item.challengeKey === challenge.key)
    : []
  const outros = challenge
    ? feed.threads.filter((item) => item.challengeKey !== challenge.key)
    : feed.threads
  const cartao = (item: HubThreadView) => (
    <CartaoDoMural
      key={item.id}
      thread={item}
      viewerId={context.viewerId}
      onAbrir={() => feed.onOpenThread(item)}
      onReagir={discussion.onReact}
    />
  )
  const grade = 'm-0 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3'
  return (
    <>
      {challenge && prateleira.length > 0 && feed.state === 'ready' ? (
        <section aria-labelledby="mural-tema" className="flex flex-col gap-4">
          <h2 id="mural-tema" className="sz-display text-3xl">
            Tema do mês: {challenge.title}
          </h2>
          <ul className={grade}>{prateleira.map(cartao)}</ul>
        </section>
      ) : null}
      <section aria-labelledby="mural-jogos" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mural-jogos" className="sz-display text-3xl">
            Jogos para jogar
          </h2>
          {feed.state === 'unavailable' ? null : (
            <div role="group" aria-label="Ordem dos jogos" className="cv-alterna">
              {ORDENS.map((ordem) => (
                <button
                  key={ordem.valor}
                  type="button"
                  aria-pressed={feed.sort === ordem.valor}
                  onClick={() => feed.onSortChange(ordem.valor)}
                >
                  {ordem.rotulo}
                </button>
              ))}
            </div>
          )}
        </div>
        {feed.state === 'loading' ? (
          <EsqueletoDeLinhas frase="Buscando os jogos" />
        ) : feed.state === 'unavailable' ? (
          <EstadoDaLista
            pose="thinking"
            titulo="Os jogos não vieram agora."
            texto="O resto da página funciona."
          >
            <button
              type="button"
              onClick={feed.onRetry}
              className="fx-botao fx-botao--ex"
              style={tom('rosa')}
            >
              <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
              Tentar de novo
            </button>
          </EstadoDaLista>
        ) : (
          <>
            <ul className={grade}>{outros.map(cartao)}</ul>
            {feed.threadsHasMore ? (
              <button
                type="button"
                onClick={feed.onLoadMoreThreads}
                disabled={feed.loadingMoreThreads}
                className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
              >
                {feed.loadingMoreThreads ? 'Buscando' : 'Ver mais jogos'}
              </button>
            ) : null}
          </>
        )}
      </section>
    </>
  )
}

function CartaoDoMural({
  thread,
  viewerId,
  onAbrir,
  onReagir,
}: {
  thread: HubThreadView
  viewerId: string
  onAbrir: () => void
  onReagir: Reagir
}) {
  const gostei = thread.reactions.find((reacao) => reacao.emoji === GOSTEI)
  const meu = gostei?.reactedByMe === true
  const total = gostei?.count ?? 0
  return (
    <li className="fx-carta relative flex min-w-0 flex-col gap-3 p-3">
      <div className="relative">
        <CapaDoJogo capa={thread.coverImageUrl} className="aspect-[16/10] w-full rounded-3xl" />
        {thread.playId ? (
          <a
            href={enderecoDeJogar(thread.playId)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Jogar ${thread.title}`}
            className="absolute right-3 bottom-3 z-10 grid size-14 place-items-center rounded-full bg-(--sz-yellow) text-(--sz-ink) shadow-[0_0_0_4px_#fff,0_5px_0_4px_#b98100] focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
          >
            <Play className="size-7" strokeWidth={2.8} aria-hidden />
          </a>
        ) : null}
      </div>
      <h3 className="sz-display m-0 px-1 text-2xl leading-tight">
        {/* O nome abre o jogo dentro do Mural, e o cartão inteiro responde ao toque nele. */}
        <button
          type="button"
          onClick={onAbrir}
          className="line-clamp-2 text-left outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-[1.75rem] focus-visible:after:outline-4 focus-visible:after:outline-(--sz-ink) focus-visible:after:outline-offset-4"
        >
          {thread.title}
        </button>
      </h3>
      <div className="mt-auto flex items-center justify-between gap-3 px-1 pb-1">
        <span className="min-w-0 text-lg">
          {thread.isTeamGame ? (
            <TeamGameBadge className="inline-flex items-center gap-1.5 font-extrabold text-base" />
          ) : (
            <span className="relative z-10 inline-flex max-w-full">
              <QuemFez item={thread} viewerId={viewerId} />
            </span>
          )}
        </span>
        {thread.gameOnly ? null : onReagir ? (
          <button
            type="button"
            aria-pressed={meu}
            aria-label={`Gostei: ${total}`}
            onClick={() => onReagir('threads', thread.id, GOSTEI, meu)}
            className="relative z-10 inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-white px-3.5 font-black text-lg shadow-[0_0_0_2px_var(--sz-line),0_3px_0_2px_var(--sz-card-step)] focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
          >
            <Heart
              className={cn('size-6 text-[#c8246f]', meu && 'fill-current')}
              strokeWidth={2.6}
              aria-hidden
            />
            <span aria-hidden>{total}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 font-black text-lg">
            <Heart className="size-6 text-[#c8246f]" strokeWidth={2.6} aria-hidden />
            <span className="sr-only">Gostei:</span> {total}
          </span>
        )}
      </div>
    </li>
  )
}

function JogoDoMural({
  conteudo,
  thread,
  autor,
}: {
  conteudo: KidsSpaceContentProps
  thread: HubThreadView
  autor: string | null
}) {
  const { context, discussion } = conteudo
  const { viewerId } = context
  const meu = thread.authorId === viewerId
  const [janela, setJanela] = useState<'versao' | 'cartao' | null>(null)
  const [fazendo, setFazendo] = useState(false)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  const lock = discussion.remixLockFor(thread)
  const onRemix = discussion.onRemix
  const reagir = discussion.onReact
  const playUrl = thread.playId ? enderecoDeJogar(thread.playId) : null
  const nomeDoAutor = thread.isTeamGame
    ? 'a equipe'
    : meu
      ? autor
      : thread.authorDisplayName?.trim() || null
  async function fazer() {
    if (!onRemix || fazendo) return
    setFazendo(true)
    await onRemix(thread)
    if (vivo.current) {
      setFazendo(false)
      setJanela(null)
    }
  }
  return (
    <>
      <AltoDaPagina
        titulo={thread.title}
        fala={['Toque em Jogar. Depois, diga o que achou.']}
        voltar={{ label: 'Voltar para o Mural', onClick: discussion.onBackFromThread }}
        levaOFoco
      >
        {thread.isTeamGame ? (
          <TeamGameBadge className="inline-flex items-center gap-1.5 font-extrabold text-lg" />
        ) : (
          <span className="text-xl">
            <QuemFez item={thread} viewerId={viewerId} tamanho="md" />
          </span>
        )}
      </AltoDaPagina>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="fx-carta relative overflow-hidden">
          <CapaDoJogo
            capa={thread.coverImageUrl}
            className="aspect-[4/3] w-full rounded-none lg:aspect-[16/11]"
          />
          {playUrl ? (
            <a
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fx-botao fx-botao--g absolute top-1/2 left-1/2 min-h-20 -translate-x-1/2 -translate-y-1/2 rounded-[1.75rem] text-(--sz-ink) text-3xl md:min-h-24"
              style={tom('ajuda')}
            >
              <Play className="size-9" strokeWidth={2.8} aria-hidden />
              Jogar
            </a>
          ) : null}
        </div>
        <aside className="flex flex-col gap-4">
          {thread.gameOnly ? null : (
            <section
              aria-labelledby="diga-o-que-achou"
              className="fx-carta flex flex-col gap-3 p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id="diga-o-que-achou" className="sz-display m-0 text-2xl">
                  {reagir ? 'Diga o que achou' : 'O que acharam'}
                </h2>
                <OuvirRedondo
                  textos={[
                    reagir ? 'Diga o que achou.' : 'O que acharam.',
                    ...FRASES.map((frase) => frase.texto),
                  ]}
                />
              </div>
              <div className="cv-rosa flex flex-col gap-3">
                {FRASES.map((frase) => {
                  const reacao = thread.reactions.find((item) => item.emoji === frase.emoji)
                  const minha = reacao?.reactedByMe === true
                  const conteudoDaFrase = (
                    <>
                      <Ladrilho
                        icone={frase.icone}
                        cor={frase.cor}
                        className="size-11 rounded-[0.875rem]"
                      />
                      <span className="min-w-0 flex-1 text-left font-black text-lg">
                        {frase.texto}
                      </span>
                      {reacao && reacao.count > 0 ? (
                        <span className="font-black text-(--sz-ink-muted) text-lg">
                          <span className="sr-only">Quantas vezes:</span> {reacao.count}
                        </span>
                      ) : null}
                    </>
                  )
                  return reagir ? (
                    <button
                      key={frase.emoji}
                      type="button"
                      aria-pressed={minha}
                      onClick={() => reagir('threads', thread.id, frase.emoji, minha)}
                      className="cv-opcao w-full"
                    >
                      {conteudoDaFrase}
                    </button>
                  ) : (
                    <p key={frase.emoji} className="m-0 flex items-center gap-3">
                      {conteudoDaFrase}
                    </p>
                  )
                })}
              </div>
            </section>
          )}
          {onRemix && playUrl ? (
            <button
              type="button"
              onClick={() => setJanela('versao')}
              className="fx-botao fx-botao--ex w-full"
              style={tom('estudio')}
            >
              <Copy className="size-6" strokeWidth={2.4} aria-hidden />
              Fazer a minha versão
            </button>
          ) : null}
          {meu && playUrl ? (
            <button
              type="button"
              onClick={() => setJanela('cartao')}
              className="fx-botao fx-botao--ex fx-botao--branco w-full"
            >
              <ImageIcon className="size-6" strokeWidth={2.4} aria-hidden />
              Fazer o cartão
            </button>
          ) : null}
          {meu || thread.gameOnly ? null : (
            <button
              type="button"
              onClick={() => discussion.onReport('threads', thread.id)}
              className="fx-botao fx-botao--ex fx-botao--branco min-h-13 w-full px-5 text-(--sz-ink-muted) text-lg"
            >
              <Megaphone className="size-5" strokeWidth={2.4} aria-hidden />
              Algo me incomodou
            </button>
          )}
        </aside>
      </div>
      {discussion.comments.length > 0 ? (
        <section aria-labelledby="mural-mensagens" className="flex flex-col gap-4">
          <h2 id="mural-mensagens" className="sz-display text-2xl">
            Mensagens neste jogo
          </h2>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {discussion.comments.map((comentario) => (
              <MensagemDaConversa
                key={comentario.id}
                mensagem={comentario}
                texto={comentario.body}
                viewerId={viewerId}
                onIncomodou={() => discussion.onReport('comments', comentario.id)}
              />
            ))}
          </ul>
          {discussion.commentsHasMore ? (
            <button
              type="button"
              onClick={discussion.onLoadMoreComments}
              disabled={discussion.loadingMoreComments}
              className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
            >
              {discussion.loadingMoreComments ? 'Buscando' : 'Ver mais mensagens'}
            </button>
          ) : null}
        </section>
      ) : null}
      {janela === 'versao' && playUrl ? (
        lock ? (
          <JanelaDaVersaoFechada lock={lock} playUrl={playUrl} onFechar={() => setJanela(null)} />
        ) : (
          <JanelaDaVersao
            titulo={thread.title}
            autor={nomeDoAutor}
            capa={thread.coverImageUrl}
            fazendo={fazendo}
            onFazer={() => void fazer()}
            onFechar={() => {
              if (!fazendo) setJanela(null)
            }}
          />
        )
      ) : null}
      {janela === 'cartao' && playUrl ? (
        <CartaoDoJogo
          titulo={thread.title}
          capa={thread.coverImageUrl}
          playUrl={playUrl}
          autor={autor ?? (meu ? thread.authorDisplayName : authorText(thread, viewerId))}
          onFechar={() => setJanela(null)}
        />
      ) : null}
    </>
  )
}
