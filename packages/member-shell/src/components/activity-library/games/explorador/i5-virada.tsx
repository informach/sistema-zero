'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  viradaDiasDo,
  viradaHora,
  viradaMaxPulos,
  viradaNome,
  viradaPosicao,
  viradaSeguinte,
} from '@sistemazero/core/activity-games/explorador/i5'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { em, Quadro, useRetrato } from './m1-pecas'
import { M5_ANEL_ERRO, M5_COR, M5_NUNITO, M5_TEXTO, Sapo } from './m5-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I17 · Virar o mês, passar da hora (protótipos `I17-Virada` e `I17-Virada-celular`). Objeto: o
 * calendário de abril com o sapo em “hoje”; “Pular um dia” (ou, no computador, tocar no dia
 * seguinte) e o contador de pulos; depois do último dia a folha vira para o mês seguinte. “A
 * viagem é aqui!” (ou tocar noutro dia) responde e confere. Desenho: o relógio com os dois arcos
 * (a 1ª e a 2ª hora), a marca da hora que acende, “Passaram” e “Agora”, −5/+5/+15 min; Conferir.
 * Brinquedo do cartão: o mesmo relógio, até o fim do enunciado (não confere: o Zappy comenta).
 *
 * Dois desenhos, como no canvas: o largo (palco 1152 × 552) e o em pé do celular (material em
 * cima, botões embaixo; os dias são só desenho e a resposta é pelo botão).
 */

type Config = FaiscaGameConfigOf<'virada'>

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
const TINTA = M5_COR.tinta
const VERDE = '#0f9a55'
const BALOO = M5_TEXTO
const NUNITO: CSSProperties = { fontFamily: M5_NUNITO, fontWeight: 900, lineHeight: 1.15 }
const SOMBRA_BRANCO = `0 0 0 3px ${M5_COR.linha}, 0 7px 0 3px ${M5_COR.linha}`
const SOMBRA_CHEIO = `0 7px 0 ${M5_COR.escura}`
const SOMBRA_AMARELO = '0 6px 0 #b98100'
const maiusculo = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function ViradaGame(props: ExploradorGameProps<'virada'>) {
  return props.config.clock ? <Relogio {...props} /> : <Calendario {...props} />
}

/** Um botão do canvas (`btn3d`): branco com borda, cheio na cor do acampamento ou amarelo. */
function Botao({
  label,
  onClick,
  disabled,
  tom,
  style,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled: boolean
  tom: 'branco' | 'cheio' | 'amarelo'
  style: CSSProperties
  children: ReactNode
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center border-0 p-0 transition active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        borderRadius: 22,
        cursor: disabled ? 'default' : 'pointer',
        background: tom === 'cheio' ? M5_COR.ilha : tom === 'amarelo' ? '#ffc02e' : '#fff',
        color: tom === 'cheio' ? '#fff' : tom === 'amarelo' ? TINTA : M5_COR.funda,
        boxShadow:
          tom === 'cheio' ? SOMBRA_CHEIO : tom === 'amarelo' ? SOMBRA_AMARELO : SOMBRA_BRANCO,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

// ── O calendário que vira o mês ────────────────────────────────────────────────────────────

/** As medidas dos dois desenhos (o largo é o do canvas, no palco 1152 × 552). */
const CAL = {
  largo: { W: 1152, H: 552, x0: 28, y0: 94, cw: 80, ch: 64, gx: 6, gy: 6, sapo: 50 },
  retrato: { W: 336, H: 436, x0: 2, y0: 62, cw: 44, ch: 36, gx: 4, gy: 4, sapo: 32 },
} as const

function Calendario({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'virada'>) {
  const [medida, retrato] = useRetrato()
  const mes = config.calendar
  if (!mes) return null
  const L = retrato ? CAL.retrato : CAL.largo
  const dias0 = viradaDiasDo(mes.month)
  const proximo = viradaSeguinte(mes.month)
  const pos = viradaPosicao(mes, play.jumps)
  const folha = pos.sheet
  const nomeMes = viradaNome(folha ? proximo : mes.month)
  const diasMes = folha ? viradaDiasDo(proximo) : dias0
  const inicio = folha ? (mes.firstWeekday + dias0) % 7 : mes.firstWeekday
  const max = viradaMaxPulos(mes)
  const decidir = onDecide ?? onPlay
  const evento = mes.event

  const pular = () => {
    if (disabled) return
    if (play.jumps >= max) {
      onSay(`${maiusculo(viradaNome(proximo))} acabou. Volte uns dias.`)
      return
    }
    const p = play.jumps + 1
    const vira = folha === 0 && pos.day === dias0
    onPlay({ ...play, jumps: p, pick: null })
    onSay(
      vira
        ? `${maiusculo(viradaNome(mes.month))} acabou no ${dias0}. A folha virou: 1º de ${viradaNome(proximo)}! Pulo ${p}.`
        : `Pulo ${p}.`,
    )
  }
  const voltar = () => {
    if (disabled) return
    if (!play.jumps) {
      onSay(`O sapo está no dia de hoje, ${mes.today} de ${viradaNome(mes.month)}.`)
      return
    }
    onPlay({ ...play, jumps: play.jumps - 1, pick: null })
  }
  const responder = (day: number) => {
    if (disabled) return
    decidir({ ...play, pick: { sheet: folha, day } })
  }
  const tocarDia = (day: number) => {
    if (day === pos.day + 1) pular()
    else responder(day)
  }

  /** O número do pulo de cada dia visitado da folha à vista. */
  const pulo = (d: number) =>
    folha === 0
      ? d > mes.today && d <= pos.day
        ? d - mes.today
        : 0
      : d <= pos.day
        ? dias0 - mes.today + d
        : 0
  const xy = (d: number) => {
    const k = inicio + d - 1
    return { x: L.x0 + (k % 7) * (L.cw + L.gx), y: L.y0 + Math.floor(k / 7) * (L.ch + L.gy) }
  }
  const noAbril = folha === 0 ? play.jumps : dias0 - mes.today
  const noMaio = folha === 1 ? pos.day : 0
  const conta = (nome: string, n: number) => `${nome}: ${n} ${n === 1 ? 'pulo' : 'pulos'}`
  const erroMes = marks.has('mes')
  const erroPulos = marks.has('pulos')

  const dias = Array.from({ length: diasMes }, (_, i) => {
    const d = i + 1
    const p = xy(d)
    const b = pulo(d)
    const sapo = d === pos.day
    const hoje = folha === 0 && d === mes.today
    const errado = marks.has(`dia-${folha}-${d}`)
    const aria = `${d} de ${nomeMes}${hoje ? ', hoje' : ''}${b ? `, pulo ${b}` : ''}${sapo ? ', o sapo está aqui' : ''}`
    const estilo: CSSProperties = {
      ...em(p.x, p.y, L.cw, L.ch),
      borderRadius: retrato ? 10 : 14,
      background: errado ? M5_COR.vermelhoClaro : sapo ? '#d7f5dc' : b ? '#fff3e6' : '#fff',
      boxShadow: errado
        ? `0 0 0 4px ${M5_COR.vermelho}`
        : hoje
          ? `0 0 0 3px ${M5_COR.ilha}`
          : sapo
            ? '0 0 0 3px #2e9d57'
            : '0 0 0 2px #e6d3dd',
    }
    const dentro = (
      <>
        <span
          style={{
            ...BALOO,
            ...em(retrato ? 4 : 8, retrato ? 2 : 4),
            fontSize: retrato ? 17 : 26,
            color: TINTA,
          }}
        >
          {d}
        </span>
        {b && !sapo ? (
          <span
            aria-hidden="true"
            className="grid place-items-center rounded-full text-white"
            style={{
              ...BALOO,
              ...(retrato ? em(L.cw - 21, L.ch - 21, 19, 19) : em(L.cw - 31, L.ch - 31, 26, 26)),
              fontSize: retrato ? 12 : 16,
              background: M5_COR.laranja,
            }}
          >
            {b}
          </span>
        ) : null}
        {hoje ? (
          <span
            aria-hidden="true"
            style={{
              ...NUNITO,
              ...em(retrato ? 3 : 8, L.ch - (retrato ? 13 : 19)),
              fontSize: retrato ? 10 : 14,
              color: M5_COR.ilha,
            }}
          >
            hoje
          </span>
        ) : null}
      </>
    )
    return retrato ? (
      <span
        key={`${folha}-${d}`}
        role="img"
        aria-label={aria}
        className={cn(errado && 'fg-wrong')}
        style={estilo}
      >
        {dentro}
      </span>
    ) : (
      <button
        key={`${folha}-${d}`}
        type="button"
        aria-label={aria}
        disabled={disabled}
        onClick={() => tocarDia(d)}
        className={cn('border-0 p-0', errado && 'fg-wrong')}
        style={{ ...estilo, cursor: disabled ? 'default' : 'pointer' }}
      >
        {dentro}
      </button>
    )
  })
  const ps = xy(pos.day)
  const sapo = (
    <span
      aria-hidden="true"
      className="pointer-events-none"
      style={{
        ...em(
          ps.x + L.cw - L.sapo + (retrato ? 3 : 0),
          ps.y + L.ch - L.sapo + (retrato ? 3 : 0),
          L.sapo,
          L.sapo,
        ),
        zIndex: 20,
        transition: 'left .3s ease, top .3s ease',
      }}
    >
      <Sapo size="100%" />
    </span>
  )
  const cabecalho = DIAS.map((dia, i) => (
    <span
      key={dia}
      aria-hidden="true"
      className="grid place-items-center text-white"
      style={{
        ...NUNITO,
        ...em(L.x0 + i * (L.cw + L.gx), L.y0 - (retrato ? 26 : 38), L.cw, retrato ? 22 : 32),
        borderRadius: retrato ? 8 : 10,
        background: M5_COR.ilha,
        fontSize: retrato ? 13 : 18,
      }}
    >
      {dia}
    </span>
  ))
  const nomeDoMes = (
    <span
      key={`mes-${folha}`}
      className={cn('fg-pop', erroMes && 'fg-wrong')}
      style={{
        ...BALOO,
        ...em(retrato ? 8 : 28, retrato ? 0 : 8),
        fontSize: retrato ? 28 : 36,
        color: erroMes ? M5_COR.vermelho : M5_COR.funda,
      }}
    >
      {nomeMes}
    </span>
  )
  const daqui = (
    <>
      {evento} é daqui a <b style={{ color: M5_COR.ilha }}>{mes.jumps} dias</b>.
    </>
  )
  const painelPulos = (estilo: CSSProperties, grande: boolean) => (
    <div
      role="status"
      aria-label={`${play.jumps} ${play.jumps === 1 ? 'pulo' : 'pulos'}`}
      className={cn('flex flex-col items-center justify-center bg-white', erroPulos && 'fg-wrong')}
      style={{
        ...estilo,
        borderRadius: grande ? 24 : 20,
        boxShadow: erroPulos ? M5_ANEL_ERRO : `0 0 0 3px ${M5_COR.linha}`,
      }}
    >
      <span style={{ ...NUNITO, fontSize: grande ? 20 : 15, color: M5_COR.funda }}>Pulos</span>
      <span style={{ ...BALOO, fontSize: grande ? 64 : 46, lineHeight: 1, color: M5_COR.ilha }}>
        {play.jumps}
      </span>
      {grande ? null : (
        <span
          className="text-center"
          style={{ ...NUNITO, fontWeight: 800, fontSize: 12, lineHeight: 1.25, color: '#46536e' }}
        >
          {conta(viradaNome(mes.month), noAbril)}
          <br />
          {conta(viradaNome(proximo), noMaio)}
        </span>
      )}
    </div>
  )
  const textoPular = (tam: number) => (
    <>
      <span style={{ width: tam, height: tam }}>
        <Sapo size="100%" />
      </span>
      Pular um dia
    </>
  )

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H} fundo="transparent" borda={false}>
        {nomeDoMes}
        {retrato ? (
          <span
            style={{
              ...BALOO,
              ...em(110, 6, 224),
              textAlign: 'right',
              fontSize: 16,
              color: TINTA,
            }}
          >
            {daqui}
          </span>
        ) : (
          <span
            style={{ ...BALOO, ...em(666, 22, 460), fontSize: 30, lineHeight: 1.12, color: TINTA }}
          >
            {daqui} {config.ask}
          </span>
        )}
        {cabecalho}
        {dias}
        {sapo}
        {retrato ? (
          <>
            {painelPulos(em(2, 306, 104, 128), false)}
            <Botao
              label="Pular um dia"
              onClick={pular}
              disabled={disabled}
              tom="cheio"
              style={{ ...em(114, 306, 222, 64), fontSize: 24, gap: 8 }}
            >
              {textoPular(38)}
            </Botao>
            <Botao
              label="Voltar um dia"
              onClick={voltar}
              disabled={disabled}
              tom="branco"
              style={{ ...em(114, 376, 102, 58), fontSize: 18, lineHeight: 1 }}
            >
              Voltar
              <br />
              um dia
            </Botao>
            <Botao
              label={`${evento} é aqui!`}
              onClick={() => responder(pos.day)}
              disabled={disabled}
              tom="amarelo"
              style={{ ...em(224, 376, 112, 58), fontSize: 18, lineHeight: 1 }}
            >
              {evento}
              <br />é aqui!
            </Botao>
          </>
        ) : (
          <>
            {painelPulos(em(666, 124, 210, 140), true)}
            <Botao
              label="Pular um dia"
              onClick={pular}
              disabled={disabled}
              tom="cheio"
              style={{
                ...em(896, 124, 230, 140),
                fontSize: 28,
                flexDirection: 'column',
                gap: 6,
                borderRadius: 26,
              }}
            >
              {textoPular(52)}
            </Botao>
            <div className="flex gap-3" style={em(666, 286, 460)}>
              {[conta(viradaNome(mes.month), noAbril), conta(viradaNome(proximo), noMaio)].map(
                (texto) => (
                  <span
                    key={texto}
                    className="grid flex-1 place-items-center bg-white"
                    style={{
                      ...NUNITO,
                      height: 44,
                      borderRadius: 14,
                      boxShadow: `inset 0 0 0 2px ${M5_COR.linha}`,
                      fontSize: 19,
                      color: '#46536e',
                    }}
                  >
                    {texto}
                  </span>
                ),
              )}
            </div>
            <Botao
              label="Voltar um dia"
              onClick={voltar}
              disabled={disabled}
              tom="branco"
              style={{ ...em(666, 354, 210, 80), fontSize: 24, borderRadius: 24 }}
            >
              Voltar um dia
            </Botao>
            <Botao
              label={`${evento} é aqui!`}
              onClick={() => responder(pos.day)}
              disabled={disabled}
              tom="amarelo"
              style={{ ...em(896, 354, 230, 80), fontSize: 24, borderRadius: 24 }}
            >
              {evento} é aqui!
            </Botao>
          </>
        )}
      </Quadro>
    </div>
  )
}

// ── O relógio que passa da hora ──────────────────────────────────────────────────────────

const rad = (graus: number) => (graus * Math.PI) / 180
const ponto = (r: number, a: number) =>
  `${(150 + r * Math.sin(rad(a))).toFixed(1)} ${(150 - r * Math.cos(rad(a))).toFixed(1)}`
/** O anel do tempo que passou, de `a0` a `a1` graus, entre os raios `r1` e `r2`. */
function setor(r1: number, r2: number, a0: number, a1Raw: number): string {
  if (a1Raw - a0 < 0.01) return ''
  const a1 = a1Raw - a0 >= 360 ? a0 + 359.9 : a1Raw
  const g = a1 - a0 > 180 ? 1 : 0
  return `M${ponto(r2, a0)}A${r2} ${r2} 0 ${g} 1 ${ponto(r2, a1)}L${ponto(r1, a1)}A${r1} ${r1} 0 ${g} 0 ${ponto(r1, a0)}Z`
}
const MARCAS = Array.from({ length: 60 }, (_, i) => {
  const r0 = 134 - (i % 5 === 0 ? 14 : 7)
  return { d: `M${ponto(r0, i * 6)}L${ponto(134, i * 6)}`, w: i % 5 === 0 ? 3 : 1.5 }
})
const NUMEROS = Array.from({ length: 12 }, (_, i) => {
  const h = i + 1
  return {
    h,
    x: (150 + 70 * Math.sin(rad(h * 30))).toFixed(1),
    y: (150 - 70 * Math.cos(rad(h * 30)) + 8).toFixed(1),
  }
})

/** O relógio do canvas (viewBox 300): os dois arcos, as marcas, os números e os ponteiros. */
function Mostrador({
  inicio,
  minutos,
  errado,
  tamanho,
}: Readonly<{ inicio: number; minutos: number; errado: boolean; tamanho: number }>) {
  const agora = inicio + minutos
  const a0 = (inicio % 60) * 6
  const a1 = Math.min(minutos, 60)
  const a2 = Math.max(0, minutos - 60)
  return (
    <svg
      role="img"
      aria-label={`Relógio marcando ${viradaHora(agora)}. Passaram ${minutos} minutos.`}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 300 300"
      className={cn('block', errado && 'fg-wrong')}
    >
      <circle cx="150" cy="150" r="148" style={{ fill: errado ? M5_COR.vermelho : M5_COR.ilha }} />
      <circle cx="150" cy="150" r="140" fill="#fff" />
      {a1 > 0 ? <path d={setor(116, 138, a0, a0 + a1 * 6)} fill="#ffd84a" opacity={0.85} /> : null}
      {a2 > 0 ? (
        <path
          d={setor(92, 114, a0 + 360, a0 + 360 + Math.min(a2, 60) * 6)}
          fill="#ff9fc6"
          opacity={0.85}
        />
      ) : null}
      {MARCAS.map((marca) => (
        <path
          key={marca.d}
          d={marca.d}
          stroke={TINTA}
          strokeWidth={marca.w}
          strokeLinecap="round"
        />
      ))}
      {NUMEROS.map((n) => (
        <text
          key={n.h}
          x={n.x}
          y={n.y}
          textAnchor="middle"
          fontWeight="800"
          fontSize="22"
          fill={TINTA}
          style={{ fontFamily: BALOO.fontFamily }}
        >
          {n.h}
        </text>
      ))}
      <g transform={`rotate(${(((agora / 60) % 12) * 30).toFixed(1)} 150 150)`}>
        <path d="M150 156V86" stroke={TINTA} strokeWidth="10" strokeLinecap="round" />
      </g>
      <g transform={`rotate(${(agora % 60) * 6} 150 150)`}>
        <path
          d="M150 160V26"
          strokeWidth="6"
          strokeLinecap="round"
          style={{ stroke: M5_COR.ilha }}
        />
      </g>
      <circle cx="150" cy="150" r="8" fill={TINTA} />
    </svg>
  )
}

function Relogio({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'virada'>) {
  const [medida, retrato] = useRetrato()
  const relogio = config.clock
  if (!relogio) return null
  const toy = mode === 'toy'
  const still = mode === 'still'
  const inicio = relogio.hour * 60 + relogio.minute
  const fim = relogio.end ? relogio.end.hour * 60 + relogio.end.minute : null
  const m = play.minutes
  const agora = inicio + m
  const errado = marks.has('arco')
  const prox = Math.floor(inicio / 60) + 1
  const cruzou = Math.floor(agora / 60) >= prox
  const marcaHora = cruzou ? Math.floor(agora / 60) : prox

  const andar = (dm: number) => {
    if (disabled) return
    const min = Math.max(0, Math.min(relogio.max, m + dm))
    if (min === m) {
      onSay(dm < 0 ? 'O relógio já está no começo.' : 'Chega! Volte um pouco.')
      return
    }
    onPlay({ ...play, minutes: min })
    const antes = Math.floor((inicio + m) / 60)
    const depois = Math.floor((inicio + min) / 60)
    const alvo = fim === null ? null : fim - inicio
    if (toy && min === alvo) onSay(`${min} minutos! Volte ao cartão e escolha.`)
    else if (depois > antes)
      onSay(`Passou das ${depois}h! Até as ${depois}h foram ${depois * 60 - inicio} minutos.`)
    else if (toy && alvo !== null && min > alvo) onSay(`Passou das ${viradaHora(fim ?? 0)}: volte.`)
    else onSay(`Passaram ${min} minutos. Agora são ${viradaHora(inicio + min)}.`)
  }

  const W = retrato ? 336 : 1152
  const H = retrato ? 436 : 552
  const tam = retrato ? 236 : 440
  const cx = retrato ? (W - tam) / 2 : 66
  const cy = retrato ? 62 : 38
  const caixa = (estilo: CSSProperties, children: ReactNode, label: string) => (
    <div
      role="status"
      aria-label={label}
      className={cn('flex flex-1 items-center justify-center bg-white', errado && 'fg-wrong')}
      style={{
        ...estilo,
        gap: retrato ? 6 : 10,
        borderRadius: retrato ? 18 : 24,
        boxShadow: errado ? M5_ANEL_ERRO : `0 0 0 3px ${M5_COR.linha}`,
      }}
    >
      {children}
    </div>
  )
  const rotulo = (texto: string) => (
    <span style={{ ...NUNITO, fontSize: retrato ? 14 : 20, color: M5_COR.funda }}>{texto}</span>
  )
  const numero = (texto: string, cor: string) => (
    <span style={{ ...BALOO, fontSize: retrato ? 28 : 50, lineHeight: 1, color: cor }}>
      {texto}
    </span>
  )
  const botoes = [
    { label: 'Voltar 5 minutos', texto: '−5 min', dm: -5, tom: 'branco' as const },
    { label: 'Andar 5 minutos', texto: '+5 min', dm: 5, tom: 'cheio' as const },
    { label: 'Andar 15 minutos', texto: '+15 min', dm: 15, tom: 'cheio' as const },
  ]

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={W} altura={H} fundo="transparent" borda={false}>
        <p
          className="m-0"
          style={{
            ...BALOO,
            ...(retrato ? em(10, 0, 322) : em(596, 24, 530)),
            fontSize: retrato ? 16 : 30,
            lineHeight: 1.12,
            color: TINTA,
          }}
        >
          {config.question}
          {config.ask ? (
            <>
              <br />
              <b style={{ color: M5_COR.ilha }}>{config.ask}</b>
            </>
          ) : null}
        </p>
        <div style={em(cx, cy, tam, tam)}>
          <Mostrador inicio={inicio} minutos={m} errado={errado} tamanho={tam} />
        </div>
        <span
          key={marcaHora}
          role="img"
          aria-label={cruzou ? `Passou das ${marcaHora}h` : `A marca das ${marcaHora}h`}
          className={cn('grid place-items-center', cruzou && 'fg-pop')}
          style={{
            ...BALOO,
            ...em(cx + tam / 2 - 36, cy - (retrato ? 14 : 18), 72, 30),
            borderRadius: 999,
            zIndex: 3,
            fontSize: 19,
            background: cruzou ? '#d5f2e1' : '#fff',
            color: cruzou ? '#0a6e3c' : '#46536e',
            boxShadow: `0 0 0 3px ${cruzou ? VERDE : '#d6deea'}`,
          }}
        >
          {marcaHora}h
        </span>
        <div
          className="flex"
          style={{ ...(retrato ? em(2, 308, 332) : em(596, 150, 530)), gap: retrato ? 10 : 16 }}
        >
          {caixa(
            { height: retrato ? 56 : 104 },
            <>
              <span
                style={{
                  width: retrato ? 16 : 26,
                  height: retrato ? 16 : 26,
                  borderRadius: retrato ? 5 : 8,
                  background: '#ffd84a',
                }}
              />
              {rotulo('Passaram')}
              {numero(String(m), M5_COR.ilha)}
              {rotulo('min')}
            </>,
            `Passaram ${m} minutos`,
          )}
          {caixa(
            { height: retrato ? 56 : 104 },
            <>
              {rotulo('Agora')}
              {numero(viradaHora(agora), TINTA)}
            </>,
            `Agora são ${viradaHora(agora)}`,
          )}
        </div>
        {still
          ? null
          : botoes.map((b, i) => (
              <Botao
                key={b.label}
                label={b.label}
                onClick={() => andar(b.dm)}
                disabled={disabled}
                tom={b.tom}
                style={{
                  ...(retrato ? em(2 + i * 113, 372, 106, 64) : em(596 + i * 182, 298, 166, 100)),
                  fontSize: retrato ? 24 : 34,
                  borderRadius: retrato ? 22 : 28,
                }}
              >
                {b.texto}
              </Botao>
            ))}
      </Quadro>
    </div>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────

function RelogioFig({
  cx,
  cy,
  r,
  total,
}: Readonly<{ cx: number; cy: number; r: number; total: number }>) {
  const h = Math.floor(total / 60)
  const m = total % 60
  const am = m * 6
  const ah = ((h % 12) + m / 60) * 30
  const p = (raio: number, a: number) =>
    `${(cx + raio * Math.sin(rad(a))).toFixed(1)} ${(cy - raio * Math.cos(rad(a))).toFixed(1)}`
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} style={{ fill: M5_COR.ilha }} />
      <circle cx={cx} cy={cy} r={r - 6} fill="#fff" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as marcas das horas, na ordem
          key={i}
          d={`M${p(r * 0.84, i * 30)}L${p(r * 0.95, i * 30)}`}
          stroke={TINTA}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      {[12, 3, 6, 9].map((k) => (
        <text
          key={k}
          x={(cx + r * 0.66 * Math.sin(rad(k * 30))).toFixed(1)}
          y={(cy - r * 0.66 * Math.cos(rad(k * 30)) + r * 0.08).toFixed(1)}
          textAnchor="middle"
          fontWeight="800"
          fontSize={Math.round(r * 0.22)}
          fill={TINTA}
          style={{ fontFamily: BALOO.fontFamily }}
        >
          {k}
        </text>
      ))}
      <path
        d={`M${cx} ${cy}L${p(r * 0.45, ah)}`}
        stroke={TINTA}
        strokeWidth={(r * 0.09).toFixed(1)}
        strokeLinecap="round"
      />
      <path
        d={`M${cx} ${cy}L${p(r * 0.78, am)}`}
        strokeWidth={(r * 0.055).toFixed(1)}
        strokeLinecap="round"
        style={{ stroke: M5_COR.ilha }}
      />
      <circle cx={cx} cy={cy} r={(r * 0.06).toFixed(1)} fill={TINTA} />
    </g>
  )
}

function ViradaFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const relogio = config.clock
  if (!relogio?.end) return null
  const inicio = relogio.hour * 60 + relogio.minute
  const fim = relogio.end.hour * 60 + relogio.end.minute
  const quem = relogio.event ?? 'Ela'
  const linha1 = `${quem} começa às ${viradaHora(inicio)} e termina`
  const linha2 = `às ${viradaHora(fim)}. Quantos minutos ela dura?`
  const pergunta = `${linha1} ${linha2}`
  const label = `${pergunta} Dois relógios: um marca ${viradaHora(inicio)} e o outro ${viradaHora(fim)}.`
  const texto = (x: number, y: number, size: number, children: ReactNode, fonte = M5_NUNITO) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontWeight={fonte === M5_NUNITO ? 900 : 800}
      fontSize={size}
      style={{ fontFamily: fonte, fill: fonte === M5_NUNITO ? TINTA : M5_COR.funda }}
    >
      {children}
    </text>
  )
  const B = BALOO.fontFamily
  return (
    <div ref={medida} className="overflow-hidden">
      {retrato ? (
        <svg
          role="img"
          aria-label={label}
          viewBox="0 0 342 236"
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: 342 }}
        >
          <rect width="342" height="236" rx="18" style={{ fill: M5_COR.fundo }} />
          {texto(171, 28, 17, linha1)}
          {texto(171, 50, 17, linha2)}
          <RelogioFig cx={86} cy={128} r={58} total={inicio} />
          <RelogioFig cx={256} cy={128} r={58} total={fim} />
          <path d="M156 128 h30" stroke="#46536e" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M180 120 l9 8 -9 8"
            fill="none"
            stroke="#46536e"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {texto(86, 224, 20, `começa ${viradaHora(inicio)}`, B)}
          {texto(256, 224, 20, `termina ${viradaHora(fim)}`, B)}
        </svg>
      ) : (
        <svg
          role="img"
          aria-label={label}
          viewBox="0 0 1104 262"
          className="mx-auto block h-auto w-full"
          style={{ maxWidth: 1104 }}
        >
          <rect width="1104" height="262" rx="22" style={{ fill: M5_COR.fundo }} />
          {texto(552, 42, 28, pergunta)}
          <RelogioFig cx={400} cy={150} r={88} total={inicio} />
          <RelogioFig cx={704} cy={150} r={88} total={fim} />
          <path d="M512 150 h70" stroke="#46536e" strokeWidth="5" strokeLinecap="round" />
          <path
            d="M572 138 l14 12 -14 12"
            fill="none"
            stroke="#46536e"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {texto(240, 140, 28, 'começa', B)}
          {texto(240, 178, 34, viradaHora(inicio), B)}
          {texto(870, 140, 28, 'termina', B)}
          {texto(870, 178, 34, viradaHora(fim), B)}
        </svg>
      )}
    </div>
  )
}

/** A figura do cartão: os dois relógios, o começo e o fim. */
export function viradaCartao(config: Config) {
  if (!config.card || !config.clock?.end) return null
  return <ViradaFigura config={config} />
}
