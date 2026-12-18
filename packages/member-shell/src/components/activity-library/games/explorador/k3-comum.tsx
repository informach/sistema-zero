'use client'

import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { LacunaAula, type Teclado, type TemaAula, useTeclado } from './kit-aulas'
import { BALOO, em } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 11–15 do Construtor (grupo 3), com as medidas dos
 * protótipos `C11-Mediana` … `C15-Caixas`. As coordenadas são as do quadro (1152 × 552): as do
 * protótipo (tela 1200 × 800) menos (24, 112).
 *
 * O registro parcial: o teclado abre sozinho na lacuna do passo atual (`useK3Teclado`), os
 * algarismos aparecem dentro dela, e o ✓ põe o número na jogada e decide. O número que o servidor
 * marcou errado (`lacuna-<i>`) fica vermelho até o próximo toque, que o limpa (`k3Limpo`).
 */

/** As cores fixas dos protótipos (o tema da aula vem de `temaAula`). */
export const K3_COR = {
  tinta: '#0f1a33',
  cinza: '#46536e',
  apagado: '#9aa6bb',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloForte: '#e8a317',
  amareloEscuro: '#c98d00',
  creme: '#fff3c4',
  laranja: '#ff8a3d',
  laranjaEscuro: '#c95f17',
} as const

export const K3_ANEL_CERTO = `0 0 0 5px ${K3_COR.verde}, 0 7px 0 5px ${K3_COR.verdeEscuro}`
export const K3_ANEL_ERRADO = `0 0 0 5px ${K3_COR.vermelho}, 0 7px 0 5px ${K3_COR.vermelhoEscuro}`
export const k3Anel = (tema: TemaAula) => `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`
export const k3AnelEscolhido = (tema: TemaAula) =>
  `0 0 0 5px ${tema.main}, 0 7px 0 5px ${tema.step}`

/** As animações dos protótipos que o kit comum não tem. */
export function K3Estilos() {
  return (
    <style>{`@keyframes fg-k3-brilha{0%,100%{box-shadow:0 0 0 0 rgba(255,192,46,0)}50%{box-shadow:0 0 0 10px rgba(255,192,46,.55)}}
.fg-k3-brilha{animation:fg-k3-brilha 1.2s ease-in-out infinite}
@keyframes fg-k3-chega{0%{transform:scale(.3);opacity:.2}100%{transform:scale(1);opacity:1}}
.fg-k3-chega{animation:fg-k3-chega .3s ease-out both}
@keyframes fg-k3-cresce{0%{transform:scaleY(.2);opacity:.3}100%{transform:scaleY(1);opacity:1}}
.fg-k3-cresce{transform-origin:bottom;animation:fg-k3-cresce .3s ease-out both}
@media (prefers-reduced-motion: reduce){.fg-k3-brilha,.fg-k3-chega,.fg-k3-cresce{animation:none}}`}</style>
  )
}

/** O registro sem os números que o servidor marcou errados (a tela os limpa no toque seguinte). */
export function k3Limpo(
  registro: readonly (number | null)[],
  marks: ReadonlySet<string>,
): (number | null)[] {
  return registro.map((valor, i) => (marks.has(`lacuna-${i}`) ? null : valor))
}

const alvoDe = (indice: number) => `r${indice}`

/**
 * O teclado da aula, aberto sozinho na lacuna `aberta` (o índice no registro, ou `null` =
 * fechado). O ✓ chama `onPronto(indice, valor)`.
 */
export function useK3Teclado({
  aberta,
  max,
  onSay,
  onPronto,
}: Readonly<{
  aberta: number | null
  max: number
  onSay: (texto: string) => void
  onPronto: (indice: number, valor: number) => void
}>): Teclado {
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => onPronto(Number(alvo.slice(1)), valor),
  })
  const { abre, fecha } = teclado
  useEffect(() => {
    if (aberta === null) fecha()
    else abre(alvoDe(aberta), max)
  }, [aberta, max, abre, fecha])
  return teclado
}

/**
 * Uma lacuna dentro de uma linha do registro (no fluxo do texto). Só a lacuna aberta responde ao
 * toque; as outras ficam paradas (verdes quando certas).
 */
export function K3Lacuna({
  teclado,
  indice,
  max,
  valor,
  marks,
  aberta,
  tema,
}: Readonly<{
  teclado: Teclado
  indice: number
  max: number
  valor: number | null | undefined
  marks: ReadonlySet<string>
  aberta: boolean
  tema: TemaAula
}>) {
  const largura = max * 54 + (max - 1) * 6
  return (
    <span
      className="relative inline-block flex-none"
      style={{ width: largura, height: 70, verticalAlign: 'middle' }}
    >
      <LacunaAula
        teclado={teclado}
        alvo={alvoDe(indice)}
        max={max}
        valor={valor}
        errada={marks.has(`lacuna-${indice}`)}
        tema={tema}
        left={0}
        top={0}
        disabled={!aberta}
      />
    </span>
  )
}

/** Uma linha do registro: textos (`K3Texto`) e lacunas (`K3Lacuna`), em fila, no quadro. */
export function K3Linha({
  left,
  top,
  gap = 12,
  children,
}: Readonly<{ left: number; top: number; gap?: number; children: ReactNode }>) {
  return (
    <div
      className="flex items-center whitespace-nowrap"
      style={{ ...em(left, top), height: 72, gap, zIndex: 12 }}
    >
      {children}
    </div>
  )
}

/** Um texto de uma linha do registro (o pedaço entre as lacunas). */
export function K3Texto({
  children,
  tamanho = 36,
  cor,
  style,
}: Readonly<{ children: ReactNode; tamanho?: number; cor: string; style?: CSSProperties }>) {
  return <span style={{ ...BALOO, fontSize: tamanho, color: cor, ...style }}>{children}</span>
}

/** Um rótulo pequeno (Nunito 900), como o “Registro” dos protótipos. */
export function K3Rotulo({
  children,
  left,
  top,
  cor,
  tamanho = 18,
  style,
}: Readonly<{
  children: ReactNode
  left: number
  top: number
  cor: string
  tamanho?: number
  style?: CSSProperties
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...em(left, top),
        fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
        fontWeight: 900,
        fontSize: tamanho,
        lineHeight: 1.1,
        color: cor,
        zIndex: 6,
        ...style,
      }}
    >
      {children}
    </span>
  )
}
