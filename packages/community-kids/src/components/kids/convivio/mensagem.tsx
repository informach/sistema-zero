'use client'

import { AttachmentList } from '@sistemazero/member-shell/components/attachment-list'
import {
  Botao,
  BotaoDeDesenho,
  Cartao,
  Foto,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Clock, Gamepad2, Play, Shield } from 'lucide-react'
import { useMemo } from 'react'
import { cn } from '@/lib/cn'
import type { HubAttachmentView, HubJogoCitado } from '@/lib/types'
import { enderecoDeJogar } from '../mural/enderecos'
import { type AuthorItem, authorText } from '../space-author'
import { OuvirTexto, Rosto } from './quem-fez'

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
 * equipe. A de quem está lendo fica à direita, em azul claro.
 */
export function MensagemDaConversa({
  mensagem,
  texto,
  viewerId,
  onIncomodou,
}: {
  mensagem: AuthorItem & {
    pending: boolean
    jogo?: HubJogoCitado
    attachments: HubAttachmentView[]
  }
  texto: string
  viewerId: string
  onIncomodou: () => void
}) {
  const minha = mensagem.authorId === viewerId
  const quem = authorText(mensagem, viewerId)
  const corpo = useMemo(() => renderUgcMarkdown(texto), [texto])
  return (
    <li className={cn('flex items-start gap-3', minha && 'flex-row-reverse')}>
      <Rosto item={mensagem} viewerId={viewerId} />
      <Cartao
        className={cn(
          'flex min-w-0 max-w-[78%] flex-col items-start gap-2',
          minha && 'bg-(--kz-acao-suave)',
        )}
      >
        <span className="flex w-full flex-wrap items-center gap-2">
          <b className="kz-nome min-w-0">{quem}</b>
          <span className="ms-auto flex gap-2">
            <OuvirTexto texto={semMarcas(texto)} rotulo={`Ouvir a mensagem de ${quem}`} />
            {minha ? null : (
              <BotaoDeDesenho
                menor
                icone={Shield}
                rotulo={`Algo me incomodou na mensagem de ${quem}`}
                onClick={onIncomodou}
              />
            )}
          </span>
        </span>
        <div className="lesson-prose kz-fala">{corpo}</div>
        {mensagem.jogo ? <JogoCitado jogo={mensagem.jogo} /> : null}
        <AttachmentList attachments={mensagem.attachments} />
        {mensagem.pending ? <SeloDaEquipe /> : null}
      </Cartao>
    </li>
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
