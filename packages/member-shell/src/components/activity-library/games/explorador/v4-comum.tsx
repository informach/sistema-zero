'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { PALCO, Texto } from './i4-comum'
import { em } from './m1-pecas'
import { PainelPorque, porqueAberto } from './porque'

/**
 * Peças comuns do Explorador Avançado · acampamento 4 (V13–V16, laranja, tema D do canvas). Os
 * desenhos usam as peças do Intermediário do mesmo acampamento (`i4-comum.tsx`: o palco do
 * protótipo, 1152 × 552 no computador e 366 × 552 no celular em pé, os botões e as cartas).
 */

/** O título do palco (Baloo 28 no computador, 18 no celular, como nos protótipos). */
export function TituloV4({
  retrato,
  w,
  children,
}: Readonly<{ retrato: boolean; w?: number; children: string }>) {
  return retrato ? (
    <Texto x={8} y={6} w={w ?? 350} size={18}>
      {children}
    </Texto>
  ) : (
    <Texto x={36} y={18} w={w ?? 1080} size={28}>
      {children}
    </Texto>
  )
}

/**
 * O painel do porquê, como o `porque_html` do protótipo: cobre o palco do `top` para baixo (o
 * material que prova a resposta continua visível em cima). No celular os cartões empilham.
 */
export function PorqueV4({
  porque,
  escolha,
  marks,
  disabled,
  retrato,
  top,
  onEscolher,
}: Readonly<{
  porque: Readonly<{ pergunta: string; itens: readonly string[] }> | undefined
  escolha: number | null | undefined
  marks: ReadonlySet<string>
  disabled: boolean
  retrato: boolean
  /** Onde o painel começa (coordenada do palco), por formato. */
  top: Readonly<{ largo: number; retrato: number }>
  onEscolher: (indice: number) => void
}>) {
  if (!porque || !porqueAberto(marks, escolha)) return null
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const y = retrato ? top.retrato : top.largo
  return (
    <div style={{ ...em(0, y, W, PALCO.largo.H - y), zIndex: 36 }}>
      <PainelPorque
        porque={porque}
        escolha={escolha}
        marks={marks}
        disabled={disabled}
        onEscolher={onEscolher}
        className={cn('h-full', retrato && '!gap-2 !p-2 [&>div]:!gap-2')}
      />
    </div>
  )
}

/** Um destaque que some sozinho (a bolinha que volta, a fala que pisca): `mostrar(k)` por 1,1 s. */
export function useMomento<T>(ms = 1100) {
  const [valor, setValor] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const mostrar = (k: T, duracao = ms) => {
    setValor(k)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setValor(null), duracao)
  }
  return [valor, mostrar] as const
}
