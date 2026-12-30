'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useEffect } from 'react'
import { ControleDoJogo } from '../faisca-game-kit'
import { type Teclado, TecladoAula, type TemaAula } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 1–5 do Construtor (grupo `k1`, protótipos `C01`…`C05`,
 * tema A). As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112. O quadro,
 * o plano, o teclado e as lacunas são do kit comum (`./kit-aulas`); aqui ficam os botões grandes,
 * os rótulos, o teclado encolhido (quando o do kit não cabe embaixo do brinquedo) e a regra da
 * lacuna aberta.
 */

/** As animações dos protótipos que o kit não tem (pulsar, brilhar, aparecer). */
export function K1Estilos() {
  return (
    <style>{`@keyframes k1-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
@keyframes k1-brilha{0%,100%{box-shadow:0 0 0 0 rgba(255,192,46,0)}50%{box-shadow:0 0 0 10px rgba(255,192,46,.55)}}
@keyframes k1-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
@media (prefers-reduced-motion: reduce){.k1-anima,.k1-anima *{animation:none !important;transition:none !important}}`}</style>
  )
}
export const K1_PULSA = 'k1-pulsa .6s ease-in-out 2'
export const K1_BRILHA = 'k1-brilha 1s ease-in-out 3'
export const K1_APARECE = 'k1-aparece .3s ease both'

/**
 * O teclado do kit, encolhido na `escala` (o do protótipo tinha teclas de 56 px de altura): fica
 * embaixo do brinquedo sem passar do quadro.
 */
export function TecladoK1({
  teclado,
  tema,
  disabled,
  left,
  top,
  escala = 1,
}: Readonly<{
  teclado: Teclado
  tema: TemaAula
  disabled?: boolean
  left: number
  top: number
  escala?: number
}>) {
  if (escala === 1)
    return <TecladoAula teclado={teclado} tema={tema} disabled={disabled} left={left} top={top} />
  return (
    <div
      style={{
        ...em(left, top),
        transform: `scale(${escala})`,
        transformOrigin: '0 0',
        zIndex: 35,
      }}
    >
      <TecladoAula teclado={teclado} tema={tema} disabled={disabled} left={0} top={0} />
    </div>
  )
}

/**
 * A lacuna que o teclado preenche agora: a primeira de `desde` até o fim que está vazia ou que o
 * servidor marcou errada (`lacuna-<i>`). Sem nenhuma assim, a última fica aberta até o momento
 * passar (o número dela ainda está sendo conferido). `null` = nenhuma (ou passou).
 */
export function lacunaAberta(
  registro: readonly (number | null)[],
  quantas: number,
  marks: ReadonlySet<string>,
  passou: boolean,
  desde = 0,
): number | null {
  if (passou || quantas === 0) return null
  for (let i = desde; i < quantas; i++)
    if (registro[i] == null || marks.has(`lacuna-${i}`)) return i
  return quantas - 1
}

/** Abre o teclado na lacuna `indice` (com `max` algarismos) quando ela muda; fecha sem lacuna. */
export function useAbreLacuna(teclado: Teclado, indice: number | null, max: number) {
  const { abre, fecha } = teclado
  useEffect(() => {
    if (indice === null) fecha()
    else abre(`lacuna-${indice}`, max)
  }, [indice, max, abre, fecha])
}

/** O índice da lacuna pelo alvo do teclado (`lacuna-2` → 2). */
export const indiceDoAlvo = (alvo: string) => Number(alvo.replace('lacuna-', ''))

/** O botão grande do protótipo (`btn3d`): cheio na cor do tema, ou branco com anel. */
export function BotaoK1({
  children,
  rotulo,
  onClick,
  left,
  top,
  largura,
  altura = 80,
  tamanho = 36,
  cheio = true,
  tema,
  disabled,
  treme,
}: Readonly<{
  children: ReactNode
  rotulo: string
  onClick: () => void
  left: number
  top: number
  largura: number
  altura?: number
  tamanho?: number
  cheio?: boolean
  tema: TemaAula
  disabled?: boolean
  treme?: boolean
}>) {
  return (
    <ControleDoJogo
      tom={cheio ? 'ilha' : 'contorno'}
      type="button"
      aria-label={rotulo}
      disabled={disabled}
      onClick={onClick}
      className={`border-0 active:translate-y-1${treme ? ' fg-wrong' : ''}`}
      style={{
        ...em(left, top, largura, altura),
        ...BALOO,
        borderRadius: 26,
        fontSize: tamanho,
        background: cheio ? tema.main : '#ffffff',
        color: cheio ? '#ffffff' : tema.deep,
        boxShadow: cheio
          ? `0 8px 0 ${tema.step}`
          : `0 0 0 4px ${tema.main}, 0 8px 0 4px ${tema.step}`,
        cursor: disabled ? 'default' : 'pointer',
        zIndex: 8,
      }}
    >
      {children}
    </ControleDoJogo>
  )
}

/** Um texto da cena em Baloo (o registro, as contas), sem receber toques. */
export function TextoK1({
  children,
  left,
  top,
  tamanho = 34,
  cor = COR.tinta,
  largura,
  altura,
  style,
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  tamanho?: number
  cor?: string
  largura?: number
  altura?: number
  style?: CSSProperties
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(left, top, largura, altura),
        ...BALOO,
        fontSize: tamanho,
        lineHeight: altura ? `${altura}px` : 1.1,
        color: cor,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        zIndex: 6,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** O rótulo pequeno (Nunito 900), como o “Registro” e o “fora” do protótipo. */
export function RotuloK1({
  children,
  left,
  top,
  largura,
  tamanho = 18,
  cor = '#46536e',
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  largura?: number
  tamanho?: number
  cor?: string
}>) {
  return (
    <span
      style={{
        ...em(left, top, largura),
        ...NUNITO,
        fontSize: tamanho,
        lineHeight: 1.3,
        color: cor,
        pointerEvents: 'none',
        zIndex: 6,
      }}
    >
      {children}
    </span>
  )
}
