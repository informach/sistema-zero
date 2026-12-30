'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo } from '../faisca-game-kit'
import { pos } from './a3-comum'
import { type Teclado, TecladoAula, type TemaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'

/**
 * Peças comuns das experiências novas das aulas do Inventor, grupo 2 (protótipos `I10-Malha`,
 * `I13-Piramide`, `I16-Urna`). Os protótipos desenham numa página de 1200 × 800 com o quadro do
 * brinquedo em (24, 112): `pos` (de `a3-comum`) e `N2_DENTRO` convertem as medidas de lá para
 * dentro do quadro. O quadro, o plano, a previsão, o “Por quê?”, o teclado e as lacunas são do kit
 * (`./kit-aulas`); as lacunas com caixas separadas dos algarismos, do grupo `k5` (`LacunaK5`).
 */

export const N2_COR = {
  tinta: '#0f1a33',
  cinza: '#46536e',
  apagado: '#9aa6bb',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  laranja: '#e8a317',
  marrom: '#8a5a00',
} as const

/** O grupo do SVG que desenha nas medidas da página do protótipo. */
export const N2_DENTRO = 'translate(-24 -112)'

/** As animações dos protótipos que o kit não tem (brilhar, o fio de areia). */
export function N2Estilos() {
  return (
    <style>{`@keyframes n2-brilha{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes n2-anel{0%,100%{box-shadow:0 0 0 4px rgba(255,192,46,1)}50%{box-shadow:0 0 0 10px rgba(255,192,46,.35)}}
@keyframes n2-pula{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion: reduce){.n2-anima,.n2-anima *{animation:none !important;transition:none !important}}`}</style>
  )
}
export const N2_BRILHA = 'n2-brilha 1s ease-in-out 2'
export const N2_ANEL = 'n2-anel 1s ease-in-out 2'
export const N2_PULA = 'n2-pula .3s ease-out both'

/** O teclado do kit, encolhido na `escala`, numa medida da página do protótipo. */
export function TecladoN2({
  teclado,
  tema,
  disabled,
  x,
  y,
  escala = 1,
}: Readonly<{
  teclado: Teclado
  tema: TemaAula
  disabled?: boolean
  x: number
  y: number
  escala?: number
}>) {
  return (
    <div
      style={{
        ...pos(x, y),
        transform: escala === 1 ? undefined : `scale(${escala})`,
        transformOrigin: '0 0',
        zIndex: 35,
      }}
    >
      <TecladoAula teclado={teclado} tema={tema} disabled={disabled} left={0} top={0} />
    </div>
  )
}

/** O botão grande do protótipo (`btn3d`): cheio na cor do tema, ou branco com anel. */
export function BotaoN2({
  children,
  rotulo,
  onClick,
  x,
  y,
  w,
  h = 84,
  tamanho = 30,
  cheio = true,
  tema,
  disabled,
  treme,
  style,
}: Readonly<{
  children: ReactNode
  rotulo: string
  onClick: () => void
  x: number
  y: number
  w: number
  h?: number
  tamanho?: number
  cheio?: boolean
  tema: TemaAula
  disabled?: boolean
  treme?: boolean
  style?: CSSProperties
}>) {
  return (
    <ControleDoJogo
      tom={cheio ? 'ilha' : 'contorno'}
      type="button"
      aria-label={rotulo}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center border-0 active:translate-y-1',
        treme && 'fg-wrong',
      )}
      style={{
        ...pos(x, y, w, h),
        ...BALOO,
        gap: 10,
        borderRadius: 26,
        fontSize: tamanho,
        background: cheio ? tema.main : '#ffffff',
        color: cheio ? '#ffffff' : tema.deep,
        boxShadow: cheio
          ? `0 8px 0 ${tema.step}`
          : `0 0 0 3px ${tema.edge}, 0 8px 0 3px ${tema.edge}`,
        cursor: disabled ? 'default' : 'pointer',
        zIndex: 8,
        ...style,
      }}
    >
      {children}
    </ControleDoJogo>
  )
}

/** O rótulo pequeno (Nunito 900), como o “Registro” do protótipo. */
export function RotuloN2({
  children,
  x,
  y,
  w,
  tamanho = 18,
  cor = N2_COR.cinza,
  style,
}: Readonly<{
  children: ReactNode
  x: number
  y: number
  w?: number
  tamanho?: number
  cor?: string
  style?: CSSProperties
}>) {
  return (
    <span
      style={{
        ...pos(x, y, w),
        ...NUNITO,
        fontSize: tamanho,
        lineHeight: 1.3,
        color: cor,
        pointerEvents: 'none',
        zIndex: 6,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/**
 * A lacuna que o teclado preenche agora, entre `0` e `quantas - 1`: a primeira vazia ou que o
 * servidor marcou errada (`lacuna-<i>`); sem nenhuma assim, a última fica aberta até o momento
 * passar (o número dela ainda está sendo conferido).
 */
export function lacunaDoRegistro(
  registro: readonly (number | null)[],
  quantas: number,
  marks: ReadonlySet<string>,
  desde = 0,
): number {
  for (let i = desde; i < quantas; i++)
    if (registro[i] == null || marks.has(`lacuna-${i}`)) return i
  return quantas - 1
}

/**
 * O “Por quê?”, a revisão do Arquiteto, a fronteira do Visionário ou a situação do Realizador está
 * aberto (o kit cobre o brinquedo): o teclado fecha.
 */
export const porqueAberto = (
  config: Readonly<{
    porque?: unknown
    revisao?: unknown
    fronteira?: unknown
    situacao?: unknown
  }>,
  play: Readonly<{
    porque?: number | null
    revisaoLinha?: number | null
    fronteiraCaso?: number | null
    situacaoMetodo?: number | null
  }>,
  marks: ReadonlySet<string>,
) =>
  (Boolean(config.porque) && (marks.has('porque') || play.porque != null)) ||
  (Boolean(config.revisao) && (marks.has('revisao') || play.revisaoLinha != null)) ||
  (Boolean(config.fronteira) && (marks.has('fronteira') || play.fronteiraCaso != null)) ||
  (Boolean(config.situacao) && (marks.has('situacao') || play.situacaoMetodo != null))
