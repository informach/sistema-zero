'use client'

import { AttachmentList } from '@sistemazero/member-shell/components/attachment-list'
import {
  Botao,
  BotaoDeDesenho,
  Foto,
  quandoFoi,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Clock, Gamepad2, Play, Shield } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useMemo } from 'react'
import type { HubAttachmentView, HubJogoCitado, HubReaction } from '@/lib/types'
import { useCrianca } from '../moldura/faixa'
import { enderecoDeJogar } from '../mural/enderecos'
import { type AuthorItem, authorText } from '../space-author'
import { Fala } from './fala'
import { FimDaLista } from './fim-da-lista'
import { OuvirTexto, Rosto } from './quem-fez'
import { ReacoesDaMensagem } from './reacoes'
import type { AlvoNoHub, EstadoDoEspaco, Reagir } from './tipos'

/** O texto de uma pessoa sem os sinais de formatação, para o Ouvir. */
export const semMarcas = (texto: string) =>
  texto
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** O que a equipe ainda confere: só quem escreveu vê. */
export function SeloDaEquipe() {
  return (
    <Selo tipo="lembrete" icone={Clock}>
      A equipe está olhando
    </Selo>
  )
}

/**
 * Uma mensagem no Mural ou no Clube: o rosto, o nome, o texto com o Ouvir e o escudo para avisar a
 * equipe. A de quem está lendo fica à direita, em azul claro. Do Construtor em diante entram o dia,
 * o caminho para o espaço de quem escreveu e as reações.
 */
export function MensagemDaConversa({
  mensagem,
  texto,
  viewerId,
  alvo,
  onReagir,
  onIncomodou,
}: {
  mensagem: AuthorItem & {
    id: string
    pending: boolean
    createdAt: string
    reactions: HubReaction[]
    jogo?: HubJogoCitado
    attachments: HubAttachmentView[]
  }
  texto: string
  viewerId: string
  /** A mensagem que abriu a conversa é uma publicação (`threads`); as outras, respostas. */
  alvo: AlvoNoHub
  onReagir: Reagir
  onIncomodou: () => void
}) {
  const crianca = useCrianca()
  const minha = mensagem.authorId === viewerId
  const quem = authorText(mensagem, viewerId)
  const corpo = useMemo(() => renderUgcMarkdown(texto), [texto])
  return (
    <Fala
      minha={minha}
      rosto={<Rosto item={mensagem} viewerId={viewerId} />}
      nome={
        !crianca && !minha && mensagem.authorProfileId ? (
          <Link
            href={`/crianca/${encodeURIComponent(mensagem.authorProfileId)}`}
            prefetch={false}
            className="underline-offset-4 hover:underline"
          >
            {quem}
          </Link>
        ) : (
          quem
        )
      }
      quando={crianca ? null : quandoFoi(mensagem.createdAt)}
      lado={
        <>
          {crianca ? (
            <OuvirTexto texto={semMarcas(texto)} rotulo={`Ouvir a mensagem de ${quem}`} />
          ) : null}
          {minha ? null : (
            <BotaoDeDesenho
              menor
              icone={Shield}
              rotulo={`Algo me incomodou na mensagem de ${quem}`}
              onClick={onIncomodou}
            />
          )}
        </>
      }
    >
      <div className="lesson-prose kz-fala">{corpo}</div>
      {mensagem.jogo ? <JogoCitado jogo={mensagem.jogo} /> : null}
      <AttachmentList attachments={mensagem.attachments} />
      {mensagem.pending ? <SeloDaEquipe /> : null}
      {crianca || mensagem.pending ? null : (
        <ReacoesDaMensagem
          alvo={alvo}
          id={mensagem.id}
          reacoes={mensagem.reactions}
          onReagir={onReagir}
          quem={quem}
        />
      )}
    </Fala>
  )
}

/** Todas as mensagens de um jogo ou de uma conversa, com o "Ver mais" no fim. */
export function MensagensDaConversa({
  discussion,
  viewerId,
  children,
}: {
  discussion: EstadoDoEspaco['discussion']
  viewerId: string
  /** A mensagem que abriu a conversa. */
  children?: ReactNode
}) {
  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-[calc(var(--fx-vao)*.7)] p-0">
        {children}
        {discussion.comments.map((comentario) => (
          <MensagemDaConversa
            key={comentario.id}
            mensagem={comentario}
            texto={comentario.body}
            viewerId={viewerId}
            alvo="comments"
            onReagir={discussion.onReact}
            onIncomodou={() => discussion.onReport('comments', comentario.id)}
          />
        ))}
      </ul>
      <FimDaLista
        ha={discussion.commentsHasMore}
        buscando={discussion.loadingMoreComments}
        onMais={discussion.onLoadMoreComments}
      />
    </>
  )
}

/** O jogo do Mural que veio junto da mensagem. */
function JogoCitado({ jogo }: { jogo: HubJogoCitado }) {
  return (
    <span className="flex w-full max-w-80 flex-col gap-2">
      <Foto src={jogo.capa} icone={Gamepad2} className="aspect-[16/10]" />
      <b className="kz-nome">{jogo.titulo}</b>
      <Botao
        como="a"
        papel="outro"
        icone={Play}
        href={enderecoDeJogar(jogo.playId)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Jogar ${jogo.titulo}`}
      >
        Jogar
      </Botao>
    </span>
  )
}
