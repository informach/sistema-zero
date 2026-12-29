'use client'

import type { CSSProperties, ReactNode, Ref } from 'react'
import { em, I3_COR, I3Cena, I3Quadro } from './i3-pecas'
import { PainelPorque, porqueAberto } from './porque'

/**
 * Peças comuns do acampamento 3 do Explorador Avançado (V09–V12, roxo). Cada jogo desenha o palco
 * do protótipo do canvas “Matemática · Explorador · Avançado” em medida fixa: o largo (palco
 * 1152 × 552, as coordenadas da página menos 24, 112) ou o em pé (palco 366 × 552 do celular, as
 * coordenadas menos 12, 104). O quadro encolhe inteiro, na proporção, quando falta largura.
 * Cores, textos, cartas e botões vêm das peças do Intermediário (`i3-pecas`, o mesmo roxo).
 */

export const V3_LARGO = 1152
export const V3_RETRATO = 366
export const V3_ALTURA = 552

/** As cores do protótipo que não estão nas peças do Intermediário. */
export const V3_COR = {
  ...I3_COR,
  rosa: '#f368a6',
  ouro: '#ffc02e',
  ouroEscuro: '#b98100',
  laranja: '#e8a317',
  marrom: '#7a5200',
  lilasClaro: '#d4caf3',
} as const

/** O palco do protótipo (o fundo e a borda) com o desenho de medida fixa dentro. */
export function V3Palco({
  medida,
  emPe,
  fundo = '#f6f3ff',
  children,
}: Readonly<{
  medida: Ref<HTMLDivElement>
  emPe: boolean
  fundo?: string
  children: ReactNode
}>) {
  const largura = emPe ? V3_RETRATO : V3_LARGO
  return (
    <div ref={medida} className="w-full">
      <I3Cena retrato={emPe}>
        <I3Quadro largura={largura} altura={V3_ALTURA}>
          <div
            aria-hidden="true"
            style={{
              ...em(0, 0, largura, V3_ALTURA),
              borderRadius: emPe ? 22 : 32,
              background: fundo,
              boxShadow: `inset 0 0 0 3px ${I3_COR.linha}`,
            }}
          />
          {children}
        </I3Quadro>
      </I3Cena>
    </div>
  )
}

/** A foto do Dedé ou da Debinha com o nome ao lado (o rótulo dos potes e das barras). */
export function V3Rotulo({
  quem,
  x,
  y,
  w,
  foto,
  fonte,
}: Readonly<{
  quem: 'dede' | 'debinha'
  x: number
  y: number
  w: number
  foto: number
  fonte: number
}>) {
  const nome = quem === 'dede' ? 'Dedé' : 'Debinha'
  return (
    <div
      style={{
        ...em(x, y, w),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          flex: 'none',
          width: foto,
          height: foto,
          borderRadius: Math.floor(foto / 3),
          background: I3_COR.clara,
          overflow: 'hidden',
          display: 'block',
        }}
      >
        <img
          src={`/ilustra/${quem}-flat.webp`}
          alt={nome}
          draggable={false}
          style={{
            width: '100%',
            height: Math.round(foto * 1.9),
            objectFit: 'cover',
            objectPosition: 'top',
          }}
        />
      </span>
      <span
        aria-hidden="true"
        style={{
          fontFamily: "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)",
          fontWeight: 800,
          fontSize: fonte,
          color: I3_COR.funda,
        }}
      >
        {nome}
      </span>
    </div>
  )
}

/** Uma camada posicionada acima do material (a placa, o painel do porquê). */
export function V3Camada({
  x,
  y,
  w,
  z = 30,
  children,
  style,
}: Readonly<{
  x: number
  y: number
  w: number
  z?: number
  children: ReactNode
  style?: CSSProperties
}>) {
  return <div style={{ ...em(x, y, w), zIndex: z, ...style }}>{children}</div>
}

/**
 * O painel do porquê na parte de baixo do palco (como o `porque_html` do protótipo): preso ao fim
 * do palco, cobre só a parte de baixo e deixa à vista o material que prova a resposta. No celular
 * em pé os cartões empilham e o painel fica mais justo. Abre quando a conferência pede o porquê
 * (marca `porque`) ou depois que a criança escolheu um.
 */
export function V3Porque({
  porque,
  escolha,
  marks,
  emPe,
  disabled,
  onEscolher,
}: Readonly<{
  porque: Readonly<{ pergunta: string; itens: readonly string[] }> | undefined
  escolha: number | null
  marks: ReadonlySet<string>
  emPe: boolean
  disabled: boolean
  onEscolher: (indice: number) => void
}>) {
  if (!porque || !porqueAberto(marks, escolha)) return null
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: emPe ? V3_RETRATO : V3_LARGO,
        zIndex: 36,
      }}
    >
      <PainelPorque
        porque={porque}
        escolha={escolha}
        marks={marks}
        disabled={disabled}
        onEscolher={onEscolher}
        className={emPe ? 'gap-2 rounded-b-[22px] p-2.5' : 'rounded-b-[32px]'}
      />
    </div>
  )
}
