'use client'

import { Porta } from '@sistemazero/member-shell/components/kids'
import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import {
  registerLessonMedia,
  requestLessonMediaFocus,
} from '@sistemazero/member-shell/lib/lesson-media-focus'
import { Route, Sparkles, UserRound } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef } from 'react'

const PORTAS = {
  aprender: { href: '/trilhas', nome: 'Aprender', cor: 'verde', icone: Route },
  criar: { href: '/criar', nome: 'Criar', cor: 'roxo', icone: Sparkles },
  espaco: { href: '/perfil', nome: 'Meu espaço', cor: 'laranja', icone: UserRound },
} as const

/** Quanto o dedo fica parado na porta para o Zappy dizer o nome dela. */
export const SEGURAR_PARA_OUVIR_MS = 550

/**
 * Uma das três portas do Início da Faísca. Tocar entra; segurar o dedo faz o Zappy dizer o nome sem
 * entrar: quem ainda não lê descobre antes de escolher.
 */
export function PortaQueFala({ lugar, arte }: { lugar: keyof typeof PORTAS; arte: ReactNode }) {
  const { nome, ...porta } = PORTAS[lugar]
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
    <Porta
      como={Link}
      {...porta}
      prefetch={false}
      nome={nome}
      comMao
      arte={arte}
      data-segurar-para-ouvir
      className="select-none [-webkit-touch-callout:none]"
      onPointerDown={() => {
        falou.current = false
        parar()
        relogio.current = window.setTimeout(() => {
          relogio.current = null
          if (!voz.temVoz) return
          falou.current = true
          void requestLessonMediaFocus(dono.current)
          voz.falar([nome])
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
    />
  )
}
