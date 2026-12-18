'use client'

import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { CORES } from './a3-comum'
import { LacunaAula, type Teclado, type TemaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'

/**
 * Peças comuns das experiências novas do grupo 3 do Inventor (protótipos `I18-Invariante`,
 * `I27-Magico`, `I28-Maquina`). Os protótipos desenham numa página de 1200 × 800 com o quadro do
 * brinquedo em (24, 112): `pos` (de `a3-comum`) converte as medidas de lá para dentro do quadro.
 */

export const N3_COR = {
  ...CORES,
  tinta: '#0f1a33',
  cinza: '#46536e',
  cinzaClaro: '#5b6880',
  apagado: '#9aa5b8',
  amareloEscuro: '#b98100',
  amareloBorda: '#e8a317',
} as const

/** Treme (o porquê no material). */
export const TREME_N3 = 'fg-shake .35s ease 2'

/** O lugar da lacuna `i` (os alvos do teclado são `l0`, `l1`, …). */
export const alvoDe = (i: number) => `l${i}`
export const indiceDe = (alvo: string) => Number(alvo.slice(1))

/**
 * Abre no teclado a lacuna que a jogada pede agora (`indice`), e fecha quando nenhuma é pedida.
 * Só reage quando a lacuna pedida muda.
 */
export function useLacunaAberta(teclado: Teclado, indice: number | null, max: number) {
  const { abre, fecha } = teclado
  useEffect(() => {
    if (indice === null) fecha()
    else abre(alvoDe(indice), max)
  }, [indice, max, abre, fecha])
}

/**
 * Uma lacuna do registro dentro de uma linha de texto (como `caixas_inline` do protótipo): ocupa o
 * lugar das caixas no fluxo e desenha a `LacunaAula` do kit por cima.
 */
export function LacunaEmLinha({
  teclado,
  indice,
  max,
  valor,
  errada,
  certa,
  tema,
  disabled,
  rotulo,
  largura = 54,
  altura = 70,
  tamanho = 44,
}: Readonly<{
  teclado: Teclado
  indice: number
  max: number
  valor: number | null | undefined
  errada: boolean
  certa: boolean
  tema: TemaAula
  disabled: boolean
  rotulo: string
  largura?: number
  altura?: number
  tamanho?: number
}>) {
  const ativa = teclado.alvo === alvoDe(indice)
  const texto = ativa && teclado.digitos ? teclado.digitos : valor != null ? String(valor) : ''
  const caixas = Math.max(max, texto.length)
  return (
    <span
      className="relative inline-block flex-none"
      style={{ width: caixas * largura + (caixas - 1) * 6, height: altura }}
    >
      <LacunaAula
        teclado={teclado}
        alvo={alvoDe(indice)}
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
        rotulo={`${rotulo}: ${texto || 'vazia'}`}
      />
    </span>
  )
}

/** Uma linha do registro (Baloo), com as lacunas no meio, numa medida do protótipo. */
export function LinhaN3({
  children,
  tamanho,
  cor = N3_COR.tinta,
  style,
}: Readonly<{ children: ReactNode; tamanho: number; cor?: string; style?: CSSProperties }>) {
  return (
    <div
      className="flex items-center whitespace-nowrap"
      style={{ ...BALOO, gap: 10, fontSize: tamanho, color: cor, ...style }}
    >
      {children}
    </div>
  )
}

/** O rótulo curto de um painel (Nunito 900). */
export function RotuloN3({
  children,
  cor,
  tamanho = 18,
  style,
}: Readonly<{ children: ReactNode; cor: string; tamanho?: number; style?: CSSProperties }>) {
  return (
    <span style={{ ...NUNITO, display: 'block', fontSize: tamanho, color: cor, ...style }}>
      {children}
    </span>
  )
}
