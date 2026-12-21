'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useEffect } from 'react'
import { cn } from '../../../../lib/cn'
import { type Teclado, TecladoAula, type TemaAula } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'

/**
 * Peças comuns das experiências novas das aulas do Inventor, grupo 1 (I05 restos, I06 paridade,
 * I07 sinais, I08/I21 barras; protótipos `gen-aulas-inv/i05.py` … `i21.py`). As coordenadas são
 * as do quadro (1152 × 552): as do protótipo menos 24 e 112. O quadro, o plano, a previsão, o
 * “Por quê?”, o teclado e as lacunas são do kit comum (`./kit-aulas`); aqui ficam a lacuna com as
 * caixas à vista separadas dos algarismos que cabem, o teclado encolhido, os botões grandes e os
 * textos da cena.
 */

/** As animações dos protótipos que o kit não tem (pular, brilhar). */
export function N1Estilos() {
  return (
    <style>{`@keyframes n1-pula{0%{transform:scale(.6)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes n1-brilha{0%,100%{box-shadow:0 0 0 3px #ffc02e}50%{box-shadow:0 0 0 3px #ffc02e,0 0 0 12px rgba(255,192,46,.45)}}
@media (prefers-reduced-motion: reduce){.n1-anima,.n1-anima *{animation:none !important;transition:none !important}}`}</style>
  )
}
export const N1_PULA = 'n1-pula .4s ease-out both'
export const N1_BRILHA = 'n1-brilha 1.4s ease-in-out infinite'
/** Treme (o porquê no material). */
export const N1_TREME = 'fg-shake .35s ease 2'

/**
 * O momento já acertou o brinquedo: o servidor pediu o porquê, a revisão do Arquiteto ou a
 * fronteira do Visionário (ou a pessoa já começou um deles), ou a rodada passou (`passou`).
 */
export const acertouN1 = (
  marks: ReadonlySet<string>,
  play: Readonly<{
    porque?: number | null
    revisaoLinha?: number | null
    fronteiraCaso?: number | null
    situacaoMetodo?: number | null
  }>,
  passou: boolean,
) =>
  passou ||
  marks.has('porque') ||
  play.porque != null ||
  marks.has('revisao') ||
  play.revisaoLinha != null ||
  marks.has('fronteira') ||
  play.fronteiraCaso != null ||
  marks.has('situacao') ||
  play.situacaoMetodo != null

/** O número da lacuna `i` está na jogada e o servidor não o marcou errado. */
export const confirmadaN1 = (
  registro: readonly (number | null)[],
  i: number,
  marks: ReadonlySet<string>,
) => registro[i] != null && !marks.has(`lacuna-${i}`)

/** Abre no teclado a lacuna pedida (`alvo`) quando ela muda; fecha quando nenhuma é pedida. */
export function useLacunaN1(teclado: Teclado, alvo: string | null, max: number) {
  const { abre, fecha } = teclado
  useEffect(() => {
    if (alvo) abre(alvo, max)
    else fecha()
  }, [alvo, max, abre, fecha])
}

/** O índice da lacuna pelo alvo do teclado (`lacuna-2` → 2). */
export const indiceN1 = (alvo: string) => Number(alvo.replace('lacuna-', ''))

/** O teclado do kit, encolhido na `escala` para caber embaixo do que está à direita. */
export function TecladoN1({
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
 * Uma lacuna do registro com as caixas à vista (`caixas`, que crescem se a criança digitar mais)
 * separadas dos algarismos que cabem (`max`, o erro provável de 2 algarismos, como no protótipo).
 * O que está sendo tocado tem o cursor amarelo; o número que o servidor marcou errado (`errada`)
 * fica vermelho e treme até a criança digitar de novo; o certo (`certa`), verde.
 */
export function LacunaN1({
  teclado,
  alvo,
  caixas,
  max,
  valor,
  errada = false,
  certa = false,
  tema,
  left,
  top,
  largura = 54,
  altura = 70,
  tamanho = 44,
  disabled = false,
  rotulo = 'Lacuna',
}: Readonly<{
  teclado: Teclado
  alvo: string
  caixas: number
  max: number
  valor: number | null | undefined
  errada?: boolean
  certa?: boolean
  tema: TemaAula
  left: number
  top: number
  largura?: number
  altura?: number
  tamanho?: number
  disabled?: boolean
  rotulo?: string
}>) {
  const ativa = teclado.alvo === alvo
  const digitando = ativa && teclado.digitos !== ''
  const ruim = errada && !digitando && valor != null
  const fixa = certa && valor != null && !digitando
  const texto = digitando ? teclado.digitos : valor != null ? String(valor) : ''
  const vazia = ativa && !digitando && !ruim && valor == null
  const cursor = digitando ? texto.length : vazia ? 0 : -1
  const n = Math.max(caixas, texto.length)
  const parada = disabled || fixa
  return (
    <button
      type="button"
      aria-label={`${rotulo}: ${texto || 'vazia'}`}
      disabled={parada}
      onClick={() => teclado.abre(alvo, max)}
      className={cn('absolute flex border-0 bg-transparent p-0', ruim && 'fg-wrong')}
      style={{
        ...em(left, top),
        gap: 6,
        zIndex: 12,
        cursor: parada ? 'default' : 'pointer',
        pointerEvents: parada ? 'none' : undefined,
      }}
    >
      {Array.from({ length: n }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas de algarismo são fixas
          key={i}
          className="grid place-items-center"
          style={{
            ...BALOO,
            width: largura,
            height: altura,
            borderRadius: 14,
            fontSize: tamanho,
            color: tema.deep,
            background: ruim
              ? COR.vermelhoClaro
              : fixa
                ? COR.verdeClaro
                : ativa
                  ? '#fffbe9'
                  : '#ffffff',
            boxShadow: ruim
              ? `0 0 0 3px ${COR.vermelho}`
              : fixa
                ? `0 0 0 3px ${COR.verde}`
                : i === cursor
                  ? `0 0 0 4px ${COR.amarelo}`
                  : ativa
                    ? '0 0 0 3px #e8a317'
                    : `0 0 0 3px ${tema.edge}`,
          }}
        >
          {texto[i] ?? ''}
        </span>
      ))}
    </button>
  )
}

/** O botão grande do protótipo (`btn3d`): cheio na cor do tema, ou branco com anel. */
export function BotaoN1({
  children,
  rotulo,
  onClick,
  left,
  top,
  largura,
  altura = 84,
  tamanho = 30,
  cheio = true,
  anel,
  tema,
  disabled,
  treme,
  style,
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
  /** A cor do anel do botão branco (padrão: a borda do tema). */
  anel?: string
  tema: TemaAula
  disabled?: boolean
  treme?: boolean
  style?: CSSProperties
}>) {
  const cor = anel ?? tema.edge
  return (
    <button
      type="button"
      aria-label={rotulo}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center border-0 active:translate-y-1',
        treme && 'fg-wrong',
      )}
      style={{
        ...em(left, top, largura, altura),
        ...BALOO,
        borderRadius: 26,
        fontSize: tamanho,
        background: cheio ? tema.main : '#ffffff',
        color: cheio ? '#ffffff' : tema.deep,
        boxShadow: cheio ? `0 8px 0 ${tema.step}` : `0 0 0 3px ${cor}, 0 7px 0 3px ${cor}`,
        cursor: disabled ? 'default' : 'pointer',
        zIndex: 8,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** Um texto da cena em Baloo (o registro, as contas), sem receber toques. */
export function TextoN1({
  children,
  left,
  top,
  tamanho = 36,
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
      style={{
        ...em(left, top, largura, altura),
        ...BALOO,
        display: altura ? 'flex' : undefined,
        alignItems: altura ? 'center' : undefined,
        fontSize: tamanho,
        lineHeight: altura ? undefined : 1.1,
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

/** O rótulo pequeno (Nunito 900), como o “Registro” do protótipo. */
export function RotuloN1({
  children,
  left,
  top,
  largura,
  tamanho = 18,
  cor = '#46536e',
  style,
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  largura?: number
  tamanho?: number
  cor?: string
  style?: CSSProperties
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
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** A largura aproximada de um texto em Baloo (para pôr a lacuna logo depois dele). */
export const larguraN1 = (texto: string, tamanho: number) =>
  Math.round(texto.length * tamanho * 0.5)
