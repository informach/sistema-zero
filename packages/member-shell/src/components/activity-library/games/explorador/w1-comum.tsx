'use client'

import { useEffect, useRef, useState } from 'react'
import type { Teclado, TemaAula } from './kit-aulas'
import { LacunaN1 } from './n1-comum'

/**
 * Peças comuns das experiências novas das aulas do Visionário, grupo 1 (V08 valor e resto, V09 a
 * máquina do próximo termo, V10 o quadrado por camadas; protótipos `gen-aulas-vis/v08.py` …
 * `v10.py`). As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112. O
 * quadro, o plano, a previsão, a fronteira, o teclado e as lacunas são do kit comum
 * (`./kit-aulas`) e das peças do Inventor (`./n1-comum`); o “já acertou” e a lacuna aberta são os
 * do Arquiteto (`./q1-comum`). Aqui ficam a lacuna no meio de uma linha de texto e o tremor com a
 * duração do protótipo.
 */

/** O cinza do “?” e do que ainda não vale. */
export const W1_CINZA = '#9aa5b8'

/**
 * Uma lacuna do registro no meio de uma linha (flex): a caixa ocupa o seu lugar e cresce com os
 * algarismos tocados.
 */
export function LacunaLinhaW1({
  teclado,
  tema,
  indice,
  caixas,
  max,
  valor,
  errada,
  certa,
  disabled,
  rotulo,
  largura = 52,
  altura = 64,
  tamanho = 40,
}: Readonly<{
  teclado: Teclado
  tema: TemaAula
  indice: number
  caixas: number
  max: number
  valor: number | null | undefined
  errada: boolean
  certa: boolean
  disabled: boolean
  rotulo: string
  largura?: number
  altura?: number
  tamanho?: number
}>) {
  const alvo = `lacuna-${indice}`
  const digitando = teclado.alvo === alvo && teclado.digitos !== ''
  const n = Math.max(caixas, digitando ? teclado.digitos.length : String(valor ?? '').length)
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        flex: 'none',
        height: altura,
        width: n * (largura + 6) - 6,
      }}
    >
      <LacunaN1
        teclado={teclado}
        alvo={alvo}
        caixas={caixas}
        max={max}
        valor={valor}
        errada={errada}
        certa={certa}
        tema={tema}
        left={0}
        top={0}
        largura={largura}
        altura={altura}
        tamanho={tamanho}
        disabled={disabled}
        rotulo={rotulo}
      />
    </span>
  )
}

/**
 * O que treme (ou fica vermelho) por um instante quando a tela recusa um toque, com a duração do
 * protótipo (`ms`): a camada errada, o termo repetido, o cartão que não serve.
 */
export function useTremeW1(ms = 900) {
  const [treme, setTreme] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (item: string) => {
    if (timer.current) clearTimeout(timer.current)
    setTreme(item)
    timer.current = setTimeout(() => setTreme(null), ms)
  }
  return [treme, tremer] as const
}
