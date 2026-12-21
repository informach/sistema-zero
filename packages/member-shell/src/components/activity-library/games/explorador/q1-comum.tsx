'use client'

import type { CSSProperties } from 'react'
import type { Teclado, TemaAula } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import { LacunaN1 } from './n1-comum'

/**
 * Peças comuns das experiências novas das aulas do Arquiteto, grupo 1 (A10 candidatos, A13
 * regras, A15 semelhança, A16 Pitágoras; protótipos `gen-aulas-arq/a10.py` … `a16.py`). As
 * coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112. O quadro, o plano, a
 * previsão, a revisão, o teclado e as lacunas são do kit comum (`./kit-aulas`) e das peças do
 * Inventor (`./n1-comum`); aqui ficam o “já acertou” do Arquiteto e a linha do registro.
 */

/** O cinza do texto do registro que ainda não vale (o passo não chegou). */
export const Q1_CINZA = '#9aa6bb'
/** A cor do texto do registro: tinta quando o passo chegou, cinza antes. */
export const corQ1 = (ligado: boolean) => (ligado ? COR.tinta : Q1_CINZA)

/**
 * O momento já acertou o brinquedo: o servidor pediu a revisão ou a fronteira do Visionário (ou uma
 * linha ou um caso já foi tocado), ou a rodada passou (`passou`).
 */
export const acertouQ1 = (
  marks: ReadonlySet<string>,
  play: Readonly<{
    revisaoLinha?: number | null
    fronteiraCaso?: number | null
    situacaoMetodo?: number | null
  }>,
  passou: boolean,
) =>
  passou ||
  marks.has('revisao') ||
  play.revisaoLinha != null ||
  marks.has('fronteira') ||
  play.fronteiraCaso != null ||
  marks.has('situacao') ||
  play.situacaoMetodo != null

/**
 * A primeira lacuna que ainda não está confirmada (vazia, ou com o número que o servidor marcou
 * errado), ou `null` quando todas estão.
 */
export function abertaQ1(
  registro: readonly (number | null)[],
  quantas: number,
  marks: ReadonlySet<string>,
) {
  for (let i = 0; i < quantas; i++) if (registro[i] == null || marks.has(`lacuna-${i}`)) return i
  return null
}

/**
 * Uma linha do registro: o texto (`texto`) e, logo depois, a lacuna `indice` (as caixas crescem se
 * a criança digitar mais algarismos).
 */
export function LinhaQ1({
  teclado,
  tema,
  left,
  top,
  texto,
  cor,
  tamanho = 32,
  indice,
  caixas,
  max,
  valor,
  errada,
  certa,
  disabled,
  rotulo,
  largura = 50,
  altura = 58,
  style,
}: Readonly<{
  teclado: Teclado
  tema: TemaAula
  left: number
  top: number
  texto: string
  cor: string
  tamanho?: number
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
  style?: CSSProperties
}>) {
  const alvo = `lacuna-${indice}`
  const digitando = teclado.alvo === alvo && teclado.digitos !== ''
  const n = Math.max(caixas, digitando ? teclado.digitos.length : String(valor ?? '').length)
  return (
    <div
      className="flex items-center"
      style={{ ...em(left, top), height: altura + 2, gap: 10, zIndex: 12, ...style }}
    >
      <span style={{ ...BALOO, fontSize: tamanho, color: cor, whiteSpace: 'nowrap' }}>{texto}</span>
      <span
        style={{
          position: 'relative',
          display: 'block',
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
          tamanho={38}
          disabled={disabled}
          rotulo={rotulo}
        />
      </span>
    </div>
  )
}
