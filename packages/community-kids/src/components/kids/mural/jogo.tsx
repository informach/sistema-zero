'use client'

import {
  Botao,
  Cartao,
  Foto,
  passo,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { showcaseUpdatedLabel } from '@sistemazero/member-shell/lib/showcase-updated'
import { Copy, Gamepad2, Image, Lock, RefreshCw, Shield } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { HubThreadView } from '@/lib/types'
import { nomeDeQuem, OuvirTexto, Rosto } from '../convivio/quem-fez'
import type { Enviado, EstadoDoEspaco, MensagemNova } from '../convivio/tipos'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { authorText } from '../space-author'
import { SeloDaCasa } from './cartao'
import { Comentarios, SobreOJogo } from './comentarios'
import { CopiarLink } from './copiar-link'
import { enderecoDeJogar } from './enderecos'
import { CartaoDoJogo, JanelaDaVersao, JanelaDaVersaoFechada } from './janelas'
import { GosteiDaFaisca, MensagensNoJogo, OQueAchou } from './recadinho'

/**
 * Um jogo aberto no Mural: jogar, dizer o que achou e, do Explorador em diante, fazer a própria
 * versão. Do Construtor em diante entram os comentários, o que quem fez contou e o link do jogo.
 */
export function JogoDoMural({
  estado,
  thread,
  autor,
  onResponder,
}: {
  estado: EstadoDoEspaco
  thread: HubThreadView
  /** O nome público de quem está lendo, para o cartão do próprio jogo. */
  autor: string | null
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
}) {
  const { context, discussion } = estado
  const { viewerId } = context
  const faixa = useFaixa()
  const crianca = useCrianca()
  const faisca = faixa === 'faisca'
  const meu = thread.authorId === viewerId
  const [janela, setJanela] = useState<'versao' | 'cartao' | null>(null)
  const { fazendo, fazer } = useMinhaVersao(discussion.onRemix, () => setJanela(null))
  const playUrl = thread.playId ? enderecoDeJogar(thread.playId) : null
  const lock = discussion.remixLockFor(thread)
  const comVersao = !faisca && discussion.onRemix !== null && playUrl !== null

  return (
    <>
      <AltoDaPagina
        titulo={thread.title}
        fala={[
          discussion.onReact ? 'Toque em Jogar. Depois, diga o que achou.' : 'Toque em Jogar.',
        ]}
        voltar={{ label: 'Voltar para o Mural', onClick: discussion.onBackFromThread }}
        levaOFoco
      />
      <Cartao className="grid items-center gap-(--fx-vao) md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Foto
          src={thread.coverImageUrl}
          icone={Gamepad2}
          className={passo(faixa ?? 'construtor', {
            faisca: 'aspect-[16/11]',
            construtor: 'aspect-[16/10]',
            arquiteto: 'aspect-video',
          })}
        />
        <div className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.6)]">
          <QuemFez thread={thread} viewerId={viewerId} />
          {crianca ? null : <Numeros thread={thread} />}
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
          {faisca ? <GosteiDaFaisca thread={thread} onReagir={discussion.onReact} /> : null}
          {comVersao ? (
            <div className="flex flex-col gap-1 text-center">
              <Botao
                papel="outro"
                icone={lock ? Lock : Copy}
                cheio
                onClick={() => setJanela('versao')}
              >
                Fazer a minha versão
              </Botao>
              {lock?.bandName ? <span className="kz-apoio">na faixa {lock.bandName}</span> : null}
            </div>
          ) : null}
          {crianca ? (
            meu && playUrl ? (
              <Botao papel="outro" icone={Image} cheio onClick={() => setJanela('cartao')}>
                Fazer o cartão
              </Botao>
            ) : null
          ) : playUrl ? (
            <div className="flex flex-wrap items-center gap-3">
              <CopiarLink titulo={thread.title} playUrl={playUrl} />
              <Botao papel="outro" icone={Image} onClick={() => setJanela('cartao')}>
                Cartão
              </Botao>
            </div>
          ) : null}
        </div>
      </Cartao>
      {crianca ? (
        <>
          <OQueAchou thread={thread} onReagir={discussion.onReact} />
          <MensagensNoJogo discussion={discussion} viewerId={viewerId} />
        </>
      ) : (
        <div className="grid items-start gap-(--fx-vao) lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {thread.gameOnly ? null : (
            <Comentarios estado={estado} thread={thread} onResponder={onResponder} />
          )}
          <SobreOJogo thread={thread} />
        </div>
      )}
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
function useMinhaVersao(onRemix: EstadoDoEspaco['discussion']['onRemix'], onPronto: () => void) {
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
  const crianca = useCrianca()
  if (thread.isTeamGame) return <SeloDaCasa />
  const quem = authorText(thread, viewerId)
  const espaco =
    thread.authorProfileId && thread.authorId !== viewerId
      ? { href: `/crianca/${encodeURIComponent(thread.authorProfileId)}`, prefetch: false }
      : null
  return (
    <div className="flex flex-col items-start gap-[calc(var(--fx-vao)*.4)]">
      <div className="flex w-full items-center gap-[calc(var(--fx-vao)*.5)]">
        <Rosto item={thread} viewerId={viewerId} className="size-[calc(var(--fx-toque-g)*1.2)]" />
        <div className="min-w-0 flex-1">
          <TituloDaParte ouvir={null}>Feito por {quem}</TituloDaParte>
          {!crianca && espaco ? (
            <Link
              {...espaco}
              className="inline-flex min-h-11 items-center font-extrabold text-(--sz-action) underline-offset-4 hover:underline"
            >
              Ver o espaço de {quem}
            </Link>
          ) : null}
        </div>
        {crianca ? <OuvirTexto texto={`Feito por ${quem}`} rotulo="Ouvir quem fez" /> : null}
      </div>
      {crianca && espaco ? (
        <Botao como={Link} papel="outro" icone={null} {...espaco}>
          Ver o espaço de {quem}
        </Botao>
      ) : null}
    </div>
  )
}

/** Quantas vezes jogaram e quando o jogo mudou. Sem jogadas, não anuncia zero. */
function Numeros({ thread }: { thread: HubThreadView }) {
  const jogadas = thread.playsCount ?? 0
  const atualizado = showcaseUpdatedLabel(thread)
  if (jogadas === 0 && !atualizado) return null
  return (
    <p className="kz-apoio m-0 flex flex-wrap gap-x-4 gap-y-1">
      {jogadas > 0 ? (
        <span className="flex items-center gap-1.5">
          <Gamepad2 className="size-5" aria-hidden />
          {jogadas === 1 ? '1 jogada' : `${jogadas} jogadas`}
        </span>
      ) : null}
      {atualizado ? (
        <span className="flex items-center gap-1.5">
          <RefreshCw className="size-5" aria-hidden />
          {atualizado}
        </span>
      ) : null}
    </p>
  )
}
