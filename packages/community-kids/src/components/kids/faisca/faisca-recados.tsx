'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Mail, MessageCircle, Tablet } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { KidsMascot } from '../mascot'
import { TentarDeNovo } from './faisca-estados'
import { corDa } from './faisca-parts'

/**
 * O retorno do pedido de ajuda nos Recados, no jeito da Faísca (canvas "Estados da Faísca, parte
 * 2", 16/12/2026): um cartão com figura, frase grande e o Ouvir, no lugar da linha de 14 px.
 * ⚠️ O Ouvir só lê as frases fixas daqui; o texto da criança nunca vai ao serviço de voz.
 */

export const PEDIDO_ENVIADO = 'Seu pedido foi enviado'
export const PEDIDO_ENVIADO_DETALHE = 'A resposta chega aqui, nos Recados.'
export const PEDIDO_GUARDADO = 'Seu pedido está guardado aqui'
export const PEDIDO_GUARDADO_DETALHE =
  'Ainda não foi enviado. Um adulto da sua família consegue ver.'
export const PEDIDO_NAO_FOI = 'Não foi agora'
export const PEDIDO_TEXTO_CONTINUA = 'Seu texto continua aqui.'
export const PEDIDO_CANCELADO = 'Pedido cancelado'
export const PEDIDOS_NAO_VIERAM = 'Seus pedidos guardados não vieram agora'
export const SELO_PEDIDO_GUARDADO = 'Guardado'
export const SELO_PEDIDO_ENVIANDO = 'Enviando'

export type RetornoDoPedido =
  | Readonly<{ tipo: 'enviado'; href?: string }>
  | Readonly<{ tipo: 'guardado' }>
  | Readonly<{ tipo: 'cancelado' }>
  /** "Quero contar algo": a frase inteira de hoje, com o Ouvir. */
  | Readonly<{ tipo: 'relato'; frase: string }>
  | Readonly<{ tipo: 'falhou'; detalhe: string | null; tentarDeNovo?: () => void }>

function Figura({ fundo, children }: { fundo: string; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn('grid size-16 shrink-0 place-items-center rounded-[1.25rem]', fundo)}
    >
      {children}
    </span>
  )
}

export function FaiscaRetornoDoPedido({ retorno }: { retorno: RetornoDoPedido }) {
  const falhou = retorno.tipo === 'falhou'
  const [titulo, detalhe]: [string, string | null] =
    retorno.tipo === 'enviado'
      ? [PEDIDO_ENVIADO, PEDIDO_ENVIADO_DETALHE]
      : retorno.tipo === 'guardado'
        ? [PEDIDO_GUARDADO, PEDIDO_GUARDADO_DETALHE]
        : retorno.tipo === 'cancelado'
          ? [PEDIDO_CANCELADO, null]
          : retorno.tipo === 'relato'
            ? [retorno.frase, null]
            : [PEDIDO_NAO_FOI, retorno.detalhe]
  const figura =
    retorno.tipo === 'enviado' ? (
      <Figura fundo="bg-[#e6f6ec]">
        <Mail className="size-9 text-[#1f7a45]" strokeWidth={2.2} />
      </Figura>
    ) : retorno.tipo === 'guardado' || retorno.tipo === 'cancelado' ? (
      <Figura fundo="bg-[#f1f3f7]">
        <Tablet className="size-9 text-(--sz-ink-muted)" strokeWidth={2.2} />
      </Figura>
    ) : (
      <KidsMascot expression={falhou ? 'thinking' : 'happy'} className="size-16 shrink-0" />
    )
  return (
    <div
      role={falhou ? 'alert' : 'status'}
      data-faisca-pedido={retorno.tipo}
      className={cn(
        'flex flex-wrap items-center gap-4 rounded-3xl p-4 md:px-5',
        falhou ? 'bg-[#fff4e5] shadow-[0_0_0_2px_#f3c98b]' : 'bg-white shadow-[0_0_0_2px_#d6deea]',
      )}
    >
      {figura}
      <div className="min-w-0 flex-1 basis-56">
        <p
          className={cn(
            'sz-display leading-tight',
            retorno.tipo === 'relato' ? 'text-2xl' : 'text-[1.75rem]',
          )}
        >
          {titulo}
        </p>
        {detalhe ? (
          <p className="mt-0.5 font-bold text-(--sz-ink-muted) text-lg">{detalhe}</p>
        ) : null}
      </div>
      <ZappyOuvirButton
        textos={detalhe ? [titulo, detalhe] : [titulo]}
        compacto
        className="fx-ouvir"
      />
      {retorno.tipo === 'enviado' && retorno.href ? (
        <Link href={retorno.href} className="fx-botao" style={corDa('aprender')}>
          <MessageCircle className="size-7" strokeWidth={2.5} aria-hidden />
          Abrir o recado
        </Link>
      ) : null}
      {retorno.tipo === 'falhou' && retorno.tentarDeNovo ? (
        <TentarDeNovo grande={false} onClick={retorno.tentarDeNovo} />
      ) : null}
    </div>
  )
}

/** O estado de um pedido guardado vira selo ("Guardado", "Enviando"). */
export function SeloDoPedido({ enviando }: { enviando: boolean }) {
  return (
    <span
      data-faisca-selo-pedido={enviando ? 'enviando' : 'guardado'}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-extrabold text-lg',
        enviando ? 'bg-[#e8efff] text-[#1343b8]' : 'bg-[#f1f3f7] text-(--sz-ink)',
      )}
    >
      {enviando ? (
        <Mail className="size-5" strokeWidth={2.5} aria-hidden />
      ) : (
        <Tablet className="size-5" strokeWidth={2.5} aria-hidden />
      )}
      {enviando ? SELO_PEDIDO_ENVIANDO : SELO_PEDIDO_GUARDADO}
    </span>
  )
}
