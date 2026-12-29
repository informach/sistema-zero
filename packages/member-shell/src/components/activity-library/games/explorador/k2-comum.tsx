'use client'

import { type ReactNode, useEffect, useState } from 'react'
import { LacunaAula, type Teclado, type TemaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'

/**
 * Peças comuns das telas do grupo 2 do Construtor (aulas 6–10, `k2-*.tsx`), em volta do kit
 * (`kit-aulas.tsx`): a lacuna errada que o servidor marcou, o teclado que abre sozinho na lacuna
 * da vez (como o `digitado` do protótipo) e a lacuna que treme.
 *
 * Como o registro anda: no ✓ a tela põe o número na jogada e decide; o teclado já passa para a
 * próxima lacuna (ou fecha). Se o servidor devolve `lacuna-<i>`, a lacuna `i` fica errada (até a
 * criança digitar de novo nela), treme e o teclado volta para ela, limpa. A lacuna com número e
 * sem erro conta como feita (`feita`): é o que libera o passo seguinte da tela.
 */

export const K2_TINTA = '#0f1a33'
export const K2_CINZA = '#46536e'
export const K2_APAGADO = '#9aa6bb'

/** As animações que o kit comum não tem (as do protótipo). */
export function K2Estilos() {
  return (
    <style>{`@keyframes k2-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
@keyframes k2-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes k2-brilha{0%,100%{opacity:1}50%{opacity:.55}}
@media (prefers-reduced-motion: reduce){.k2-anima,.k2-anima *{animation:none !important}}`}</style>
  )
}

/** O índice da lacuna que o servidor marcou como errada (`lacuna-<i>`), guardado na tela. */
export function useLacunaErrada(marks: ReadonlySet<string>) {
  const [errada, setErrada] = useState<number | null>(null)
  const chave = [...marks].join(' ')
  useEffect(() => {
    const marca = chave.split(' ').find((m) => /^lacuna-\d+$/.test(m))
    if (marca) setErrada(Number(marca.slice('lacuna-'.length)))
  }, [chave])
  return [errada, setErrada] as const
}

/**
 * O registro parcial da tela: a lacuna errada, o que já está feito e o teclado. `aberta(feita)` diz
 * qual lacuna o teclado abre agora (ou `null`); `onDigitou(i, valor)` põe o número na jogada e
 * decide.
 */
export function useRegistroK2({
  marks,
  registro,
  algarismos,
  disabled,
  onSay,
  onDigitou,
  aberta,
}: Readonly<{
  marks: ReadonlySet<string>
  registro: readonly (number | null)[]
  algarismos: readonly number[]
  disabled: boolean
  onSay: (texto: string) => void
  onDigitou: (indice: number, valor: number) => void
  aberta: (feita: (i: number) => boolean, errada: number | null) => number | null
}>) {
  const [errada, setErrada] = useLacunaErrada(marks)
  const feita = (i: number) => registro[i] != null && errada !== i
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      const i = Number(alvo.slice(1))
      if (errada === i) setErrada(null)
      onDigitou(i, valor)
    },
  })
  const agora = disabled ? null : aberta(feita, errada)
  const alvo = agora === null ? null : `l${agora}`
  const max = agora === null ? 0 : (algarismos[agora] ?? 2)
  const { abre, fecha } = teclado
  useEffect(() => {
    if (alvo === null) fecha()
    else abre(alvo, max)
  }, [alvo, max, abre, fecha])
  return { teclado, errada, feita, aberta: agora }
}

/** Treme o que está dentro (a lacuna errada, a peça do erro), sem mudar a posição. */
export function Treme({ on, children }: Readonly<{ on: boolean; children: ReactNode }>) {
  return (
    <div
      className={on ? 'fg-wrong' : undefined}
      style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
    >
      {children}
    </div>
  )
}

/** A lacuna `i` do registro (o alvo do teclado é `l<i>`), que treme quando o servidor a marca. */
export function LacunaK2({
  i,
  teclado,
  registro,
  algarismos,
  errada,
  marks,
  tema,
  left,
  top,
  disabled,
  rotulo,
  largura,
  altura,
  tamanho,
}: Readonly<{
  i: number
  teclado: Teclado
  registro: readonly (number | null)[]
  algarismos: readonly number[]
  errada: number | null
  marks: ReadonlySet<string>
  tema: TemaAula
  left: number
  top: number
  disabled?: boolean
  rotulo?: string
  largura?: number
  altura?: number
  tamanho?: number
}>) {
  return (
    <Treme on={marks.has(`lacuna-${i}`)}>
      <LacunaAula
        teclado={teclado}
        alvo={`l${i}`}
        max={algarismos[i] ?? 2}
        valor={registro[i] ?? null}
        errada={errada === i}
        tema={tema}
        left={left}
        top={top}
        disabled={disabled}
        rotulo={rotulo}
        largura={largura}
        altura={altura}
        tamanho={tamanho}
      />
    </Treme>
  )
}

/** Um texto em Baloo, posição absoluta (rótulos do registro e do material). */
export function TextoK2({
  children,
  left,
  top,
  tamanho = 28,
  cor = K2_TINTA,
  largura,
  alinhar,
  altura,
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  tamanho?: number
  cor?: string
  largura?: number
  alinhar?: 'left' | 'center' | 'right'
  altura?: number
}>) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute whitespace-nowrap"
      style={{
        ...BALOO,
        left,
        top,
        width: largura,
        height: altura,
        lineHeight: altura ? `${altura}px` : 1.1,
        textAlign: alinhar,
        fontSize: tamanho,
        color: cor,
        zIndex: 6,
      }}
    >
      {children}
    </span>
  )
}

/** O rótulo pequeno (Nunito 900), como “Registro” e “a peça agora:”. */
export function RotuloK2({
  children,
  left,
  top,
  cor,
  tamanho = 18,
  largura,
  alinhar,
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  cor: string
  tamanho?: number
  largura?: number
  alinhar?: 'left' | 'center' | 'right'
}>) {
  return (
    <span
      className="pointer-events-none absolute"
      style={{
        ...NUNITO,
        left,
        top,
        width: largura,
        textAlign: alinhar,
        fontSize: tamanho,
        lineHeight: 1.25,
        color: cor,
        zIndex: 6,
      }}
    >
      {children}
    </span>
  )
}

/** Um destaque que some sozinho (o que pisca depois de um toque recusado). */
export function useAviso<T>(ms = 700) {
  const [valor, setValor] = useState<T | null>(null)
  useEffect(() => {
    if (valor === null) return
    const timer = setTimeout(() => setValor(null), ms)
    return () => clearTimeout(timer)
  }, [valor, ms])
  return [valor, setValor] as const
}
