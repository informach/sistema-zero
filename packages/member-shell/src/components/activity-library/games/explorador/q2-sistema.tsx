'use client'

import {
  ARQ_SISTEMA_MAXIMOS,
  arqSistema,
  arqSistemaFala,
} from '@sistemazero/core/activity-games/explorador/q2'
import { useState } from 'react'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import {
  BotaoN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1_TREME,
  N1Estilos,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { acertouQ2, Q2_APAGADO } from './q2-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Arquiteto · Aula 28 · Duas relações em barras (protótipo `A28-Sistema`). 1ª barra = inteiro +
 * inteiro + reduzido; 2ª barra = inteiro + reduzido, em escala. A criança tira a 2ª da 1ª (arrasta
 * a 2ª até a 1ª, toca na 2ª e depois na 1ª, ou “Tirar a 2ª da 1ª”): a 2ª vai para baixo da parte
 * igual da 1ª, que apaga; sobra 1 inteiro com “?”. “Repartir 28 em 3” é recusado. Momento 1:
 * “28 − 17 = ☐☐” e “reduzido = 17 − 11 = ☐”. Momento 2: “inteiro = ☐☐” e “reduzido = ☐”. No fim,
 * a conferência nas duas relações.
 */

const LX = 24
const BX = 108
const Y1 = 88
const Y2 = 178
const BH = 66
const Y3 = 272
const RY = 358

type Bloco = Readonly<{
  w: number
  inteiro: boolean
  txt: string
  op?: number
  anel?: string
  treme?: boolean
}>

export function ArqSistemaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_sistema'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { inteiro: I, reduzido: R } = config
  const { s1: S1, s2: S2 } = arqSistema(config)
  const u = Math.floor(560 / S1)
  const passou = disabled && play.registro[1] != null
  const acertou = acertouQ2(marks, play, passou)
  const tirou = play.tirou || acertou
  const [sel, setSel] = useState(false)
  const [treme, tremer] = useX2Treme()

  const ok0 = acertou || confirmadaN1(play.registro, 0, marks)
  const ok1 = acertou || confirmadaN1(play.registro, 1, marks)
  const aberta = parado || acertou || !play.tirou ? null : !ok0 ? 0 : !ok1 ? 1 : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, ARQ_SISTEMA_MAXIMOS.length),
      }),
  })
  useLacunaN1(
    teclado,
    aberta === null ? null : `lacuna-${aberta}`,
    ARQ_SISTEMA_MAXIMOS[aberta ?? 0] ?? 2,
  )

  const livre = !parado && !acertou
  function tira() {
    if (!livre || play.tirou) return
    setSel(false)
    decide({ ...play, tirou: true })
  }
  function tocaB2() {
    if (!livre) return
    if (play.tirou) return onSay(arqSistemaFala.jaTirou)
    setSel(true)
    onSay(arqSistemaFala.escolheuB2)
  }
  function tocaB1() {
    if (!livre) return
    if (play.tirou) return onSay(arqSistemaFala.sobrou)
    if (sel) return tira()
    onSay(arqSistemaFala.b1Antes)
  }
  function repartir() {
    if (!livre || play.tirou) return
    tremer('b1')
    onSay(arqSistemaFala.repartir(config))
  }
  const arrasto = useX2Arrasto((_item, _dx, dy) => {
    if (!livre || play.tirou) return
    if (Y2 + dy < Y2 - 40) tira()
    else onSay(arqSistemaFala.longe)
  })

  const tremeB1 = treme === 'b1' || marks.has('b1')
  const tremeB2 = marks.has('b2')
  const tremeSobra = marks.has('sobra')
  const vA = ok0 ? I : null
  const vB = acertou ? R : null
  const bI = (extra: Partial<Bloco> = {}): Bloco => ({
    w: I * u,
    inteiro: true,
    txt: vA !== null ? String(I) : 'inteiro',
    ...extra,
  })
  const bR = (extra: Partial<Bloco> = {}): Bloco => ({
    w: R * u,
    inteiro: false,
    txt: vB !== null ? String(R) : 'reduzido',
    ...extra,
  })
  const blocos1 = tirou
    ? [
        bI({ anel: COR.amarelo, txt: vA !== null ? String(I) : '?', treme: tremeSobra }),
        bI({ op: 0.32 }),
        bR({ op: 0.32 }),
      ]
    : [bI(), bI(), bR()]
  const blocos2 = [bI(), bR()]
  const w1 = S1 * u + 8
  const w2 = S2 * u + 4
  const arrastando = arrasto.arrasto !== null
  const b2x = (tirou ? BX + I * u + 4 : BX) + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0)
  const b2y = Y2 + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0)
  const bind = arrasto.bind('b2', !livre || play.tirou)
  const passo = acertou ? (config.plano?.length ?? 3) : !play.tirou ? 0 : m1 ? (ok0 ? 2 : 1) : 1
  const cor = (on: boolean) => (on ? COR.tinta : Q2_APAGADO)
  const linhas = m1
    ? [
        { txt: `${S1} − ${S2} =`, on: tirou, caixas: 2, rotulo: 'O inteiro' },
        {
          txt: `reduzido = ${S2} − ${vA ?? '__'} =`,
          on: vA !== null,
          caixas: 1,
          rotulo: 'O reduzido',
        },
      ]
    : [
        { txt: 'inteiro =', on: tirou, caixas: 2, rotulo: 'O inteiro' },
        { txt: 'reduzido =', on: vA !== null, caixas: 1, rotulo: 'O reduzido' },
      ]
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      {(
        [
          [Y1, '1ª'],
          [Y2, '2ª'],
        ] as const
      ).map(([y, nome]) => (
        <TextoN1 key={nome} left={LX} top={y} altura={BH} tamanho={30} cor={tema.deep}>
          {nome}
        </TextoN1>
      ))}

      <button
        type="button"
        aria-label={`1ª barra: 2 inteiros e 1 reduzido, ${S1}`}
        disabled={parado}
        onClick={tocaB1}
        className="flex border-0 bg-transparent p-0"
        style={{
          ...em(BX, Y1, w1, BH),
          gap: 4,
          borderRadius: 14,
          boxShadow: sel ? '0 0 0 4px #e8a317' : 'none',
          cursor: parado ? 'default' : 'pointer',
          animation: tremeB1 ? N1_TREME : undefined,
          zIndex: 6,
        }}
      >
        {blocos1.map((b, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: os blocos da barra são fixos
          <BlocoBarra key={i} bloco={b} tema={tema} />
        ))}
      </button>
      <TextoN1 left={BX + w1 + 12} top={Y1} altura={BH} tamanho={40}>
        {`= ${S1}`}
      </TextoN1>

      <button
        type="button"
        aria-label={`2ª barra: 1 inteiro e 1 reduzido, ${S2}${tirou ? ', embaixo da parte igual da 1ª' : '. Arraste até a 1ª, ou toque nela e depois na 1ª.'}`}
        aria-pressed={sel}
        disabled={parado}
        onPointerDown={bind.onPointerDown}
        onPointerMove={bind.onPointerMove}
        onPointerUp={bind.onPointerUp}
        onPointerCancel={bind.onPointerCancel}
        onClick={arrasto.toque(tocaB2)}
        className="flex border-0 bg-transparent p-0"
        style={{
          ...em(b2x, b2y, w2, BH),
          gap: 4,
          borderRadius: 14,
          boxShadow: sel
            ? `0 0 0 5px ${COR.tinta}`
            : tremeB2
              ? `0 0 0 5px ${COR.vermelho}`
              : 'none',
          cursor: livre && !play.tirou ? 'grab' : 'default',
          touchAction: 'none',
          transform: arrastando ? 'scale(1.03) rotate(-1deg)' : undefined,
          transition: arrastando ? 'none' : 'left .3s ease',
          animation: tremeB2 ? N1_TREME : undefined,
          zIndex: arrastando ? 50 : 9,
        }}
      >
        {blocos2.map((b, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: os blocos da barra são fixos
          <BlocoBarra key={i} bloco={b} tema={tema} />
        ))}
      </button>
      <TextoN1 left={b2x + w2 + 12} top={b2y} altura={BH} tamanho={40}>
        {`= ${S2}`}
      </TextoN1>

      {tirou ? null : (
        <>
          <BotaoN1
            rotulo="Tirar a 2ª da 1ª"
            onClick={tira}
            left={LX}
            top={Y3}
            largura={250}
            altura={68}
            tamanho={24}
            tema={tema}
            disabled={parado}
          >
            Tirar a 2ª da 1ª
          </BotaoN1>
          <BotaoN1
            rotulo={`Repartir ${S1} em 3`}
            onClick={repartir}
            left={LX + 266}
            top={Y3}
            largura={250}
            altura={68}
            tamanho={24}
            cheio={false}
            tema={tema}
            disabled={parado}
          >
            {`Repartir ${S1} em 3`}
          </BotaoN1>
        </>
      )}
      {acertou ? (
        <TextoN1
          left={LX}
          top={Y3}
          altura={68}
          tamanho={30}
          cor={COR.verdeEscuro}
          style={{ animation: N1_PULA, zIndex: 7 }}
        >
          {`2 × ${I} + ${R} = ${S1} ✓    ${I} + ${R} = ${S2} ✓`}
        </TextoN1>
      ) : null}

      {linhas.map((l, i) => (
        <div
          key={l.rotulo}
          className="flex items-center"
          style={{ ...em(LX, RY + i * 76), height: 70, gap: 12, zIndex: 12 }}
        >
          <span style={{ ...BALOO, fontSize: 36, color: cor(l.on), whiteSpace: 'nowrap' }}>
            {l.txt}
          </span>
          <span
            style={{
              position: 'relative',
              display: 'block',
              height: 66,
              width: Math.max(l.caixas, digitos(i)) * 60 - 6,
            }}
          >
            <LacunaN1
              teclado={teclado}
              alvo={`lacuna-${i}`}
              caixas={l.caixas}
              max={ARQ_SISTEMA_MAXIMOS[i] ?? 2}
              valor={acertou ? [I, R][i] : play.registro[i]}
              errada={marks.has(`lacuna-${i}`)}
              certa={i === 0 ? ok0 : ok1}
              tema={tema}
              left={0}
              top={0}
              altura={66}
              tamanho={42}
              disabled={parado || aberta !== i}
              rotulo={l.rotulo}
            />
          </span>
        </div>
      ))}
      <span role="status" className="sr-only">
        {tirou
          ? `A 2ª barra saiu da 1ª: sobrou 1 inteiro${vA !== null ? `, ${I}` : ''}.`
          : `1ª barra: 2 inteiros e 1 reduzido, ${S1}. 2ª barra: 1 inteiro e 1 reduzido, ${S2}.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={240}
        escala={0.95}
      />
    </QuadroAula>
  )

  /** Os algarismos à vista na lacuna `i` (a caixa cresce se a criança digitar mais). */
  function digitos(i: number) {
    if (teclado.alvo === `lacuna-${i}` && teclado.digitos !== '') return teclado.digitos.length
    return String(play.registro[i] ?? '').length
  }
}

/** Um bloco da barra: o inteiro (cheio, na cor do tema) ou o reduzido (claro, mais curto). */
function BlocoBarra({ bloco, tema }: Readonly<{ bloco: Bloco; tema: TemaAula }>) {
  const numero = /^\d+$/.test(bloco.txt) || bloco.txt === '?'
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center"
      style={{
        ...BALOO,
        width: bloco.w,
        height: BH,
        boxSizing: 'border-box',
        borderRadius: 12,
        background: bloco.inteiro ? tema.main : tema.light,
        boxShadow: bloco.anel
          ? `0 0 0 5px ${bloco.anel}`
          : `0 0 0 3px ${bloco.inteiro ? tema.step : tema.edge}`,
        opacity: bloco.op ?? 1,
        fontSize: numero ? 36 : bloco.inteiro ? 22 : 20,
        color: bloco.inteiro ? '#ffffff' : tema.deep,
        animation: bloco.treme ? N1_TREME : undefined,
      }}
    >
      {bloco.txt}
    </span>
  )
}
