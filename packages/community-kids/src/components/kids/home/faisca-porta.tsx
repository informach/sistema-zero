'use client'

import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import {
  registerLessonMedia,
  requestLessonMediaFocus,
} from '@sistemazero/member-shell/lib/lesson-media-focus'
import { Volume2 } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'

/** Quanto o dedo fica parado na porta para o Zappy dizer o nome dela. */
export const SEGURAR_PARA_OUVIR_MS = 550

/**
 * Uma das três portas do Início da Faísca (Aprender, Criar, Meu espaço), redesenho de 15/12/2026.
 * O nome fica em cima, grande; a figura embaixo (no celular, ao lado). Tocar entra; SEGURAR o dedo
 * na porta faz o Zappy dizer o nome sem entrar (quem ainda não lê descobre antes de escolher). Sem
 * a mãozinha de antes, que parecia outro botão.
 */
export function FaiscaPorta({
  href,
  parte,
  titulo,
  desenho,
}: {
  href: string
  parte: FaiscaParte
  titulo: string
  desenho: ReactNode
}) {
  const relogio = useRef<number | null>(null)
  const falou = useRef(false)
  const voz = useNarracaoZappy()
  const dono = useRef(Symbol('porta'))
  useEffect(() => registerLessonMedia(dono.current, voz.parar, { tipo: 'fala' }), [voz.parar])
  const parar = () => {
    if (relogio.current !== null) window.clearTimeout(relogio.current)
    relogio.current = null
  }
  // Ao sair da tela, o relógio do segurar não pode falar depois.
  useEffect(
    () => () => {
      if (relogio.current !== null) window.clearTimeout(relogio.current)
    },
    [],
  )
  return (
    <Link
      href={href}
      prefetch={false}
      data-segurar-para-ouvir
      className={cn(
        'fx-bloco min-h-32 select-none flex-row items-center md:min-h-72 md:flex-col md:items-stretch',
        '[-webkit-touch-callout:none]',
      )}
      style={corDa(parte)}
      onPointerDown={() => {
        falou.current = false
        parar()
        relogio.current = window.setTimeout(() => {
          relogio.current = null
          if (!voz.temVoz) return
          falou.current = true
          void requestLessonMediaFocus(dono.current)
          voz.falar([titulo])
        }, SEGURAR_PARA_OUVIR_MS)
      }}
      onPointerUp={parar}
      onPointerLeave={parar}
      onPointerCancel={parar}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        // O dedo que ficou parado para ouvir não entra: a criança só quis saber o que é.
        if (falou.current) {
          event.preventDefault()
          falou.current = false
        }
      }}
    >
      <span className="sz-display min-w-0 flex-1 break-words py-5 pl-5 text-2xl min-[400px]:text-3xl md:flex-none md:px-6 md:pt-6 md:pb-0 lg:px-7 lg:pt-7 lg:text-4xl">
        {titulo}
        {/* A pista do segurar para ouvir, só no computador (onde cabe ao lado do nome). */}
        <Volume2
          aria-hidden
          className="ml-3 hidden size-7 align-middle opacity-75 xl:inline-block"
          strokeWidth={2.6}
        />
      </span>
      <span
        aria-hidden
        className="grid shrink-0 place-items-center py-4 pr-3 pl-2 [zoom:0.42] min-[400px]:[zoom:0.55] md:flex-1 md:px-4 md:pt-4 md:pb-6 md:[zoom:0.72] lg:px-5 lg:[zoom:1]"
      >
        {desenho}
      </span>
    </Link>
  )
}
