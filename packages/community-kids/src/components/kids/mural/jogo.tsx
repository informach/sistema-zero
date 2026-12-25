'use client'

import { type FraseDoMural, frasesDoMural } from '@sistemazero/core/mural/frases'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  Escolhas,
  Foto,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import {
  ChevronDown,
  Copy,
  Gamepad2,
  Heart,
  Image,
  type LucideIcon,
  Shield,
  Smile,
  Sparkles,
  Star,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { HubThreadView } from '@/lib/types'
import { MensagemDaConversa } from '../convivio/mensagem'
import { nomeDeQuem, OuvirTexto, Rosto } from '../convivio/quem-fez'
import type { KidsSpaceContentProps } from '../kids-space-content'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { authorText } from '../space-author'
import { type Reagir, SeloDaCasa } from './cartao'
import { enderecoDeJogar } from './enderecos'
import { CartaoDoJogo, JanelaDaVersao, JanelaDaVersaoFechada } from './janelas'

type FiguraDaFrase = { icone: LucideIcon; cor: CorDeFuncao }

const FIGURA: Readonly<Record<string, FiguraDaFrase>> = {
  gostei: { icone: Heart, cor: 'rosa' },
  amei: { icone: Heart, cor: 'rosa' },
  ideia: { icone: Sparkles, cor: 'roxo' },
  rir: { icone: Smile, cor: 'amarelo' },
  lindo: { icone: Star, cor: 'amarelo' },
  diverti: { icone: Smile, cor: 'laranja' },
}

/** Um jogo aberto no Mural: jogar, dizer o que achou e, no Explorador, fazer a própria versão. */
export function JogoDoMural({
  conteudo,
  thread,
  autor,
}: {
  conteudo: KidsSpaceContentProps
  thread: HubThreadView
  /** O nome público de quem está lendo, para o cartão do próprio jogo. */
  autor: string | null
}) {
  const { context, discussion } = conteudo
  const { viewerId } = context
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  const meu = thread.authorId === viewerId
  const [janela, setJanela] = useState<'versao' | 'cartao' | null>(null)
  const { fazendo, fazer } = useMinhaVersao(discussion.onRemix, () => setJanela(null))
  const playUrl = thread.playId ? enderecoDeJogar(thread.playId) : null
  const lock = discussion.remixLockFor(thread)
  const frases = thread.gameOnly ? [] : (frasesDoMural(faixa) ?? [])
  // Na Faísca o "Gostei!" fica junto do Jogar e as outras frases viram o recadinho.
  const gostei = faisca ? frases[0] : undefined
  const recadinhos = faisca ? frases.slice(1) : frases
  const comVersao = !faisca && discussion.onRemix !== null && playUrl !== null

  return (
    <>
      <AltoDaPagina
        titulo={thread.title}
        fala={['Toque em Jogar. Depois, diga o que achou.']}
        voltar={{ label: 'Voltar para o Mural', onClick: discussion.onBackFromThread }}
        levaOFoco
      />
      <Cartao className="grid items-center gap-(--fx-vao) md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Foto src={thread.coverImageUrl} icone={Gamepad2} className="aspect-[16/11]" />
        <div className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.6)]">
          <QuemFez thread={thread} viewerId={viewerId} />
          {playUrl ? (
            <Botao
              como="a"
              papel="seguir"
              grande
              cheio
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Jogar
            </Botao>
          ) : null}
          {gostei ? (
            <GosteiDaFaisca thread={thread} frase={gostei} onReagir={discussion.onReact} />
          ) : null}
          {comVersao ? (
            <Botao papel="outro" icone={Copy} cheio onClick={() => setJanela('versao')}>
              Fazer a minha versão
            </Botao>
          ) : null}
          {meu && playUrl ? (
            <Botao papel="outro" icone={Image} cheio onClick={() => setJanela('cartao')}>
              Fazer o cartão
            </Botao>
          ) : null}
        </div>
      </Cartao>
      {recadinhos.length > 0 ? (
        <OQueAchou
          thread={thread}
          frases={recadinhos}
          faisca={faisca}
          onReagir={discussion.onReact}
        />
      ) : null}
      <Mensagens discussion={discussion} viewerId={viewerId} />
      {meu || thread.gameOnly ? null : (
        <Botao
          papel="outro"
          icone={Shield}
          className="self-center"
          onClick={() => discussion.onReport('threads', thread.id)}
        >
          Algo me incomodou
        </Botao>
      )}
      {janela === 'versao' && playUrl ? (
        lock ? (
          <JanelaDaVersaoFechada lock={lock} playUrl={playUrl} onFechar={() => setJanela(null)} />
        ) : (
          <JanelaDaVersao
            thread={thread}
            viewerId={viewerId}
            autor={thread.isTeamGame ? 'a equipe' : meu ? autor : nomeDeQuem(thread)}
            fazendo={fazendo}
            onFazer={() => void fazer(thread)}
            onFechar={() => setJanela(null)}
          />
        )
      ) : null}
      {janela === 'cartao' && playUrl ? (
        <CartaoDoJogo
          titulo={thread.title}
          capa={thread.coverImageUrl}
          playUrl={playUrl}
          autor={autor ?? nomeDeQuem(thread)}
          onFechar={() => setJanela(null)}
        />
      ) : null}
    </>
  )
}

/** A cópia do jogo vai para o Estúdio; a página pode ter saído da tela quando ela termina. */
function useMinhaVersao(
  onRemix: KidsSpaceContentProps['discussion']['onRemix'],
  onPronto: () => void,
) {
  const [fazendo, setFazendo] = useState(false)
  const viva = useRef(true)
  useEffect(() => {
    viva.current = true
    return () => {
      viva.current = false
    }
  }, [])
  async function fazer(thread: HubThreadView) {
    if (!onRemix || fazendo) return
    setFazendo(true)
    await onRemix(thread)
    if (!viva.current) return
    setFazendo(false)
    onPronto()
  }
  return { fazendo, fazer }
}

/** "Feito por Beto", com o caminho para o espaço dele quando a família deixou o perfil visível. */
function QuemFez({ thread, viewerId }: { thread: HubThreadView; viewerId: string }) {
  if (thread.isTeamGame) return <SeloDaCasa />
  const quem = authorText(thread, viewerId)
  const visivel = thread.authorProfileId && thread.authorId !== viewerId
  return (
    <div className="flex flex-col items-start gap-[calc(var(--fx-vao)*.4)]">
      <div className="flex w-full items-center gap-[calc(var(--fx-vao)*.5)]">
        <Rosto item={thread} viewerId={viewerId} className="size-[calc(var(--fx-toque-g)*1.2)]" />
        <p className="kz-secao m-0 min-w-0 flex-1">Feito por {quem}</p>
        <OuvirTexto texto={`Feito por ${quem}`} rotulo="Ouvir quem fez" />
      </div>
      {visivel ? (
        <Botao
          como={Link}
          papel="outro"
          icone={null}
          href={`/crianca/${encodeURIComponent(thread.authorProfileId ?? '')}`}
          prefetch={false}
        >
          Ver o espaço de {quem}
        </Botao>
      ) : null}
    </div>
  )
}

const reacaoDe = (thread: HubThreadView, frase: FraseDoMural) =>
  thread.reactions.find(({ emoji }) => emoji === frase.emoji)

function GosteiDaFaisca({
  thread,
  frase,
  onReagir,
}: {
  thread: HubThreadView
  frase: FraseDoMural
  onReagir: Reagir
}) {
  if (!onReagir) return null
  const meu = reacaoDe(thread, frase)?.reactedByMe === true
  return (
    <Botao
      papel="outro"
      icone={Heart}
      cheio
      aria-pressed={meu}
      onClick={() => onReagir('threads', thread.id, frase.emoji, meu)}
    >
      {frase.texto}
    </Botao>
  )
}

/** As frases prontas. Tocar de novo tira. Sem poder reagir, o Explorador ainda vê os números. */
function OQueAchou({
  thread,
  frases,
  faisca,
  onReagir,
}: {
  thread: HubThreadView
  frases: readonly FraseDoMural[]
  faisca: boolean
  onReagir: Reagir
}) {
  if (!onReagir && faisca) return null
  const titulo = faisca ? 'Mande um recadinho' : onReagir ? 'Diga o que achou' : 'O que acharam'
  return (
    <Cartao
      como="section"
      aria-labelledby="o-que-achou"
      className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
    >
      <TituloDaParte id="o-que-achou" ouvir={[`${titulo}.`, ...frases.map(({ texto }) => texto)]}>
        {titulo}
      </TituloDaParte>
      <Escolhas
        rotulo={titulo}
        emLinha={!faisca}
        className={cn(faisca && 'grid-cols-3')}
        desligada={!onReagir}
        opcoes={frases.map((frase) => {
          const total = reacaoDe(thread, frase)?.count ?? 0
          return {
            id: frase.id,
            texto:
              faisca || total === 0 ? (
                frase.texto
              ) : (
                <>
                  {frase.texto} <span className="kz-apoio">{total}</span>
                </>
              ),
            figura: FIGURA[frase.id],
          }
        })}
        escolhidas={frases
          .filter((frase) => reacaoDe(thread, frase)?.reactedByMe)
          .map(({ id }) => id)}
        onEscolher={(id) => {
          const frase = frases.find((item) => item.id === id)
          if (!frase) return
          const minha = reacaoDe(thread, frase)?.reactedByMe === true
          onReagir?.('threads', thread.id, frase.emoji, minha)
        }}
      />
    </Cartao>
  )
}

/** As mensagens que outras faixas ou a equipe escreveram neste jogo. */
function Mensagens({
  discussion,
  viewerId,
}: {
  discussion: KidsSpaceContentProps['discussion']
  viewerId: string
}) {
  if (discussion.comments.length === 0) return null
  const titulo = 'Mensagens neste jogo'
  return (
    <section
      aria-labelledby="mural-mensagens"
      className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
    >
      <TituloDaParte id="mural-mensagens" ouvir={[`${titulo}.`]}>
        {titulo}
      </TituloDaParte>
      <ul className="m-0 flex list-none flex-col gap-(--fx-vao) p-0">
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
        <Botao
          papel="outro"
          icone={ChevronDown}
          ocupado={discussion.loadingMoreComments && 'Buscando'}
          onClick={discussion.onLoadMoreComments}
          className="self-center"
        >
          Ver mais
        </Botao>
      ) : null}
    </section>
  )
}
