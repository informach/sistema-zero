'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  viradaDiasDo,
  viradaNome,
  viradaSeguinte,
} from '@sistemazero/core/activity-games/explorador/i5'
import { diasdatasNome, diasdatasPulos } from '@sistemazero/core/activity-games/explorador/v5'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { em, extenso, maiuscula, Quadro, useRetrato } from './m1-pecas'
import { CartaM5, M5_ANEL_ERRO, M5_COR, M5_NUNITO, M5_TEXTO, Sapo } from './m5-pecas'
import { PlacaConferir } from './placa-conferir'
import { PainelPorque, porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'

/**
 * V17 · Dias e datas (protótipos `V17-DiasDatas` e `V17-DiasDatas-celular`). Objeto: a placa do
 * Dedé (“de 28 de abril a 3 de maio são 6 dias, porque são 6 datas”, Vale sempre / Não vale) e o
 * calendário de abril e maio com a bandeira da partida e a da chegada; o sapinho pula de dia em
 * dia (tocar no dia seguinte ou “Pular um dia”), com o arco e o número de cada pulo; na chegada,
 * as cartas; o certo abre o porquê. Desenho: a reta dos dias da virada do mês, “Pular até o fim
 * do mês” e “Pular até a chegada” (os dois arcos de “4 dias”) e as cartas. Brinquedo do cartão: o
 * mesmo calendário, do 29 de abril ao 2 de maio, sem placa.
 *
 * Dois desenhos, como no canvas: o largo (palco 1152 × 552) com os dois meses inteiros lado a
 * lado e os dias tocáveis; o em pé do celular (366 × 552) com só as duas semanas que importam de
 * cada mês, um em cima do outro: os dias são só desenho e o dia seguinte vira um alvo de 56 px.
 */

type Config = FaiscaGameConfigOf<'diasdatas'>
type Props = ExploradorGameProps<'diasdatas'>

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
const TINTA = M5_COR.tinta
const VERDE = '#0f9a55'
const VERDE_ARCO = '#2e9d57'
const LUZ = '#fff3c4'
const BALOO = M5_TEXTO
const NUNITO: CSSProperties = { fontFamily: M5_NUNITO, fontWeight: 900, lineHeight: 1.15 }

export function DiasdatasGame(props: Props) {
  return props.config.stage === 'desenho' ? <Reta {...props} /> : <Calendario {...props} />
}

/** A bandeirinha da partida (na cor do acampamento) e a da chegada (verde). */
function Bandeira({ cor, size }: Readonly<{ cor: string; size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="block">
      <path d="M5 2.5v19" stroke={TINTA} strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M6 3.5h13l-3.4 4.8 3.4 4.8H6z"
        stroke={TINTA}
        strokeWidth="1.6"
        strokeLinejoin="round"
        style={{ fill: cor }}
      />
    </svg>
  )
}

/** Um botão cheio do canvas (`btn3d`), na cor do acampamento. */
function BotaoCheio({
  label,
  onClick,
  disabled,
  style,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled: boolean
  style: CSSProperties
  children: ReactNode
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center border-0 p-0 text-white transition active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        borderRadius: 24,
        background: M5_COR.ilha,
        boxShadow: `0 8px 0 ${M5_COR.escura}`,
        cursor: disabled ? 'default' : 'pointer',
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** As cartas de algarismos: escolhida, o anel do acampamento; marcada, o anel vermelho. */
function Cartas({
  options,
  value,
  marks,
  disabled,
  onPick,
  left,
  top,
  w,
  h,
  gap,
  fontSize,
}: Readonly<{
  options: readonly number[]
  value: number | null
  marks: ReadonlySet<string>
  disabled: boolean
  onPick: (n: number) => void
  left: number
  top: number
  w: number
  h: number
  gap: number
  fontSize: number
}>) {
  return (
    <div className="flex flex-wrap" style={{ ...em(left, top), gap, zIndex: 30 }}>
      {options.map((n) => (
        <CartaM5
          key={n}
          label={`Carta ${n}`}
          chosen={value === n}
          wrong={value === n && marks.has(`carta-${n}`)}
          disabled={disabled}
          onPick={() => onPick(n)}
          width={w}
          height={h}
          fontSize={fontSize}
        >
          {n}
        </CartaM5>
      ))}
    </div>
  )
}

/** “30, 1 e 2”. */
const lista = (itens: readonly (string | number)[]) =>
  itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : String(itens[0] ?? '')

// ── O calendário do sapinho (objeto e brinquedo do cartão) ───────────────────────────────

/** As medidas de um desenho do calendário. */
type CalMedidas = Readonly<{
  W: number
  H: number
  cw: number
  ch: number
  gx: number
  gy: number
  sapo: number
  lift: number
  out: number
  fdx: number
  fdy: number
  /** Onde começa cada mês: o da partida e o seguinte. */
  meses: readonly [Readonly<{ x0: number; y0: number }>, Readonly<{ x0: number; y0: number }>]
}>

/** As medidas dos dois desenhos (as do protótipo, menos a margem do palco). */
const CAL: Readonly<{ largo: CalMedidas; retrato: CalMedidas }> = {
  largo: {
    W: 1152,
    H: 552,
    cw: 72,
    ch: 56,
    gx: 4,
    gy: 4,
    sapo: 36,
    lift: 28,
    out: 14,
    fdx: 34,
    fdy: 18,
    meses: [
      { x0: 28, y0: 74 },
      { x0: 596, y0: 74 },
    ],
  },
  retrato: {
    W: 366,
    H: 552,
    cw: 46,
    ch: 44,
    gx: 4,
    gy: 4,
    sapo: 26,
    lift: 20,
    out: 8,
    fdx: 19,
    fdy: 17,
    meses: [
      { x0: 10, y0: 74 },
      { x0: 10, y0: 178 },
    ],
  },
}

type Celula = Readonly<{ mes: 0 | 1; dia: number; offset: number; x: number; y: number }>

/** Os dias à vista: o mês da partida e o seguinte (no retrato, só as duas semanas que importam). */
function celulas(config: Config, retrato: boolean): Celula[] {
  const L = retrato ? CAL.retrato : CAL.largo
  const mesA = config.partida.month
  const diasA = viradaDiasDo(mesA)
  const inicioA = config.firstWeekday ?? 0
  const meses = [
    { dias: diasA, inicio: inicioA },
    { dias: viradaDiasDo(viradaSeguinte(mesA)), inicio: (inicioA + diasA) % 7 },
  ] as const
  const out: Celula[] = []
  meses.forEach((m, i) => {
    const linhas = Math.floor((m.inicio + m.dias - 1) / 7) + 1
    // No retrato: as duas últimas semanas do 1º mês e as duas primeiras do 2º.
    const r0 = retrato && i === 0 ? linhas - 2 : 0
    const n = retrato ? 2 : linhas
    const G = L.meses[i] ?? L.meses[0]
    for (let d = 1; d <= m.dias; d++) {
      const k = m.inicio + d - 1
      const row = Math.floor(k / 7) - r0
      if (row < 0 || row >= n) continue
      out.push({
        mes: i === 0 ? 0 : 1,
        dia: d,
        offset: i === 0 ? d - config.partida.day : diasA - config.partida.day + d,
        x: G.x0 + (k % 7) * (L.cw + L.gx),
        y: G.y0 + row * (L.ch + L.gy),
      })
    }
  })
  return out
}

function Calendario({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const [medida, retrato] = useRetrato()
  const [luz, setLuz] = useState<'prox' | 'chegada' | null>(null)
  const L = retrato ? CAL.retrato : CAL.largo
  const { partida, chegada } = config
  const mesA = partida.month
  const mesB = viradaSeguinte(mesA)
  const diasA = viradaDiasDo(mesA)
  const total = diasdatasPulos(partida, chegada)
  const pulos = Math.min(play.pulos, total)
  const decidir = onDecide ?? onPlay
  const bloqueado = disabled || mode === 'still'
  const brinquedo = config.stage === 'brinquedo'
  const placaAberta = Boolean(config.placa) && play.veredito === null
  const porqueVisivel = Boolean(config.porque) && porqueAberto(marks, play.porque)
  const chegou = pulos === total
  const verCartas =
    !brinquedo && !placaAberta && !porqueVisivel && chegou && Boolean(config.options)
  const verPular = !placaAberta && !porqueVisivel
  const nomeDe = (mes: 0 | 1, dia: number) => `${dia} de ${viradaNome(mes ? mesB : mesA)}`
  const lista0 = celulas(config, retrato)
  // Um mês de seis semanas empurra o que fica embaixo do calendário.
  const desce = retrato
    ? 0
    : Math.max(0, ...lista0.map((c) => c.y - (L.meses[0].y0 + 4 * (L.ch + L.gy))))

  const responder = (veredito: 'certo' | 'errado') => {
    if (bloqueado) return
    if (veredito === 'certo') {
      decidir({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay('Vamos ver. Pule de dia em dia, da partida até a chegada.')
  }
  const pular = () => {
    if (bloqueado) return
    if (placaAberta) {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (pulos >= total) {
      setLuz('chegada')
      onSay('Passou da chegada.')
      return
    }
    const vira = partida.day + pulos === diasA
    const p = pulos + 1
    setLuz(null)
    onPlay({ ...play, pulos: p })
    if (p === total && brinquedo) {
      const dias = Array.from({ length: total }, (_, i) => {
        const dia = partida.day + i + 1
        return dia > diasA ? dia - diasA : dia
      })
      const quantos = `${maiuscula(extenso(total))} ${total === 1 ? 'pulo' : 'pulos'}`
      onSay(`${quantos}: ${lista(dias)}! Volte ao cartão e escolha.`)
    } else if (p === total)
      onSay(`Pulo ${p}. Chegou no ${diasdatasNome(chegada)}! Quantos dias se passaram?`)
    else
      onSay(
        vira
          ? `${maiuscula(viradaNome(mesA))} acabou no ${diasA}. Agora é 1º de ${viradaNome(mesB)}! Pulo ${p}.`
          : `Pulo ${p}.`,
      )
  }
  const tocarDia = (offset: number) => {
    if (bloqueado) return
    if (placaAberta) {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (offset > total) {
      setLuz('chegada')
      onSay('Passou da chegada.')
      return
    }
    if (offset === pulos + 1) {
      pular()
      return
    }
    if (offset === pulos) {
      onSay('O sapinho está aqui. Pule para o dia seguinte.')
      return
    }
    setLuz('prox')
    onSay('Pule para o dia seguinte.')
  }
  const escolher = (n: number) => {
    if (bloqueado) return
    decidir({ ...play, answer: n, porque: null })
  }

  const porOffset = new Map(lista0.map((c) => [c.offset, c]))
  const dias = lista0.map((c) => {
    const { offset } = c
    const ini = offset === 0
    const fim = offset === total
    const aqui = offset === pulos
    const foi = offset > 0 && offset <= pulos
    const aceso =
      (marks.has('datas') && offset >= 0 && offset <= total) ||
      ((marks.has('chegada') || marks.has('ultimo') || luz === 'chegada') && fim) ||
      (luz === 'prox' && offset === pulos + 1) ||
      // Os porquês errados do calendário: “abril tem 31” acende o último dia do mês; “maio
      // começa no 1”, o dia 1.
      (marks.has('porque-0') && c.mes === 0 && c.dia === diasA) ||
      (marks.has('porque-2') && c.mes === 1 && c.dia === 1)
    const aria = `${nomeDe(c.mes, c.dia)}${ini ? ', partida' : ''}${fim ? ', chegada' : ''}${foi ? `, pulo ${offset}` : ''}`
    const estilo: CSSProperties = {
      ...em(c.x, c.y, L.cw, L.ch),
      borderRadius: retrato ? 10 : 14,
      background: aceso ? LUZ : aqui ? '#d7f5dc' : foi ? '#fff3e6' : '#fff',
      boxShadow: aceso
        ? '0 0 0 4px #ffc02e'
        : aqui
          ? `0 0 0 4px ${VERDE_ARCO}`
          : ini
            ? `0 0 0 3px ${M5_COR.ilha}`
            : fim
              ? `0 0 0 3px ${VERDE}`
              : '0 0 0 2px #e6d3dd',
    }
    const bandeira = retrato ? 14 : 20
    const selo = retrato ? 17 : 24
    const dentro = (
      <>
        <span
          style={{
            ...BALOO,
            ...em(retrato ? 5 : 8, 1),
            fontSize: retrato ? 18 : 26,
            lineHeight: 1.2,
            color: TINTA,
          }}
        >
          {c.dia}
        </span>
        {ini || fim ? (
          <span aria-hidden="true" style={{ position: 'absolute', right: 2, top: 2 }}>
            <Bandeira cor={ini ? M5_COR.ilha : VERDE} size={bandeira} />
          </span>
        ) : null}
        {foi && !aqui ? (
          <span
            aria-hidden="true"
            className="grid place-items-center rounded-full text-white"
            style={{
              ...BALOO,
              position: 'absolute',
              right: 3,
              bottom: 3,
              width: selo,
              height: selo,
              fontSize: retrato ? 11 : 15,
              background: M5_COR.laranja,
            }}
          >
            {offset}
          </span>
        ) : null}
      </>
    )
    return retrato ? (
      <span
        key={`${c.mes}-${c.dia}`}
        role="img"
        aria-label={aria}
        className={cn(aceso && 'fg-wrong')}
        style={estilo}
      >
        {dentro}
      </span>
    ) : (
      <button
        key={`${c.mes}-${c.dia}`}
        type="button"
        aria-label={aria}
        disabled={bloqueado}
        onClick={() => tocarDia(offset)}
        className={cn('border-0 p-0', aceso && 'fg-wrong')}
        style={{ ...estilo, cursor: bloqueado ? 'default' : 'pointer' }}
      >
        {dentro}
      </button>
    )
  })

  // Os arcos dos pulos: na virada de linha ou de mês, sai pela direita e entra pela esquerda.
  const arcos: string[] = []
  const h = L.cw / 2
  for (let a = 0; a < pulos; a++) {
    const A = porOffset.get(a)
    const B = porOffset.get(a + 1)
    if (!A || !B) continue
    if (A.y === B.y && B.x > A.x)
      arcos.push(`M${A.x + h} ${A.y} Q${(A.x + B.x) / 2 + h} ${A.y - L.lift} ${B.x + h} ${B.y}`)
    else {
      arcos.push(
        `M${A.x + h} ${A.y} Q${A.x + L.cw + L.out / 2} ${A.y - L.lift} ${A.x + L.cw + L.out} ${A.y + L.ch / 2}`,
      )
      arcos.push(
        `M${B.x - L.out} ${B.y + L.ch / 2} Q${B.x - L.out / 2} ${B.y - L.lift} ${B.x + h} ${B.y}`,
      )
    }
  }
  const P = porOffset.get(pulos)
  const N = porOffset.get(pulos + 1)
  const tremePulos = marks.has('ultimo') || marks.has('datas')
  const legP = `partida: ${diasdatasNome(partida)}`
  const legC = `chegada: ${diasdatasNome(chegada)}`
  const step = L.cw + L.gx

  const cabecalhos = retrato
    ? DIAS.map((dia, i) => (
        <span
          key={dia}
          aria-hidden="true"
          className="grid place-items-center text-white"
          style={{
            ...NUNITO,
            ...em(L.meses[0].x0 + i * step, L.meses[0].y0 - 22, L.cw, 18),
            borderRadius: 6,
            background: M5_COR.ilha,
            fontSize: 12,
          }}
        >
          {dia}
        </span>
      ))
    : L.meses.flatMap((G) =>
        DIAS.map((dia, i) => (
          <span
            key={`${G.x0}-${dia}`}
            aria-hidden="true"
            className="grid place-items-center text-white"
            style={{
              ...NUNITO,
              ...em(G.x0 + i * step, G.y0 - 30, L.cw, 26),
              borderRadius: 9,
              background: M5_COR.ilha,
              fontSize: 16,
            }}
          >
            {dia}
          </span>
        )),
      )

  /** No retrato, os nomes dos meses vão nas casas vazias (abril depois do 30; maio antes do 1). */
  const nomesRetrato = () => {
    const inicioA = config.firstWeekday ?? 0
    const ultimaCol = (inicioA + diasA - 1) % 7
    const inicioB = (inicioA + diasA) % 7
    const vagasA = 6 - ultimaCol
    const nome = (texto: string, x: number, y: number, casas: number) => (
      <span
        key={texto}
        className="grid place-items-center"
        style={{
          ...BALOO,
          ...em(x, y, casas * L.cw + (casas - 1) * L.gx, L.ch),
          fontSize: 22,
          color: M5_COR.funda,
        }}
      >
        {texto}
      </span>
    )
    return (
      <>
        {vagasA >= 2
          ? nome(
              viradaNome(mesA),
              L.meses[0].x0 + (ultimaCol + 1) * step,
              L.meses[0].y0 + L.ch + L.gy,
              vagasA,
            )
          : null}
        {inicioB >= 2 ? nome(viradaNome(mesB), L.meses[1].x0, L.meses[1].y0, inicioB) : null}
        <span
          aria-hidden="true"
          style={{
            ...em(10, L.meses[1].y0 - 8, 346, 3),
            borderRadius: 2,
            background: M5_COR.linha,
          }}
        />
      </>
    )
  }

  const painelPulos = (
    <div
      role="status"
      aria-label={`${pulos} ${pulos === 1 ? 'pulo' : 'pulos'}`}
      className={cn(
        'flex items-center justify-center bg-white',
        retrato ? 'gap-2' : 'flex-col',
        tremePulos && 'fg-wrong',
      )}
      style={{
        ...(retrato ? em(250, 2, 104, 46) : em(28, 382 + desce, 196, 154)),
        borderRadius: retrato ? 16 : 24,
        boxShadow: tremePulos ? M5_ANEL_ERRO : `0 0 0 3px ${M5_COR.linha}`,
      }}
    >
      <span style={{ ...NUNITO, fontSize: retrato ? 14 : 22, color: M5_COR.funda }}>Pulos</span>
      <span style={{ ...BALOO, fontSize: retrato ? 30 : 76, lineHeight: 1, color: M5_COR.ilha }}>
        {pulos}
      </span>
    </div>
  )

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={L.W} altura={L.H + desce} fundo="transparent" borda={false}>
        {retrato ? (
          <div className="flex flex-col gap-1" style={{ ...NUNITO, ...em(8, 2, 236) }}>
            {[
              { cor: M5_COR.ilha, texto: legP },
              { cor: VERDE, texto: legC },
            ].map(({ cor, texto }) => (
              <span
                key={texto}
                className="flex items-center gap-1.5"
                style={{ fontSize: 15, lineHeight: '20px', color: TINTA }}
              >
                <Bandeira cor={cor} size={18} />
                {texto}
              </span>
            ))}
          </div>
        ) : (
          [legP, legC].map((texto, m) => (
            <div
              key={texto}
              className="flex items-center gap-4"
              style={em(L.meses[m]?.x0 ?? 0, 2, 528, 40)}
            >
              <span style={{ ...BALOO, fontSize: 32, color: M5_COR.funda }}>
                {viradaNome(m ? mesB : mesA)}
              </span>
              <span
                className="flex items-center gap-2"
                style={{ ...NUNITO, fontSize: 20, color: TINTA }}
              >
                <Bandeira cor={m ? VERDE : M5_COR.ilha} size={26} />
                {texto}
              </span>
            </div>
          ))
        )}
        {cabecalhos}
        {retrato ? nomesRetrato() : null}
        {dias}
        <svg
          aria-hidden="true"
          width={L.W}
          height={L.H + desce}
          viewBox={`0 0 ${L.W} ${L.H + desce}`}
          className="pointer-events-none"
          style={{ position: 'absolute', left: 0, top: 0, zIndex: 15 }}
        >
          {arcos.map((d) => (
            <path
              key={d}
              d={d}
              stroke={VERDE_ARCO}
              strokeWidth={retrato ? 3 : 4}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {retrato && verPular && N && pulos < total ? (
          <button
            type="button"
            aria-label={`Pular para o dia ${nomeDe(N.mes, N.dia)}`}
            disabled={bloqueado}
            onClick={() => tocarDia(pulos + 1)}
            className="border-0 p-0"
            style={{
              ...em(N.x - 5, N.y - 6, 56, 56),
              borderRadius: 14,
              background: 'rgba(255,192,46,.18)',
              boxShadow: '0 0 0 4px #ffc02e, 0 5px 0 4px #b98100',
              cursor: bloqueado ? 'default' : 'pointer',
              zIndex: 18,
            }}
          />
        ) : null}
        {P ? (
          <span
            aria-hidden="true"
            className="pointer-events-none"
            style={{
              ...em(P.x + L.fdx, P.y + L.fdy, L.sapo, L.sapo),
              zIndex: 20,
              transition: 'left .3s ease, top .3s ease',
            }}
          >
            <Sapo size="100%" />
          </span>
        ) : null}
        {placaAberta ? null : painelPulos}
        {verPular ? (
          <BotaoCheio
            label="Pular um dia"
            onClick={pular}
            disabled={bloqueado}
            style={
              retrato
                ? { ...em(10, 282, 346, 72), fontSize: 26, gap: 10, borderRadius: 22 }
                : { ...em(240, 382 + desce, 316, 84), fontSize: 30, gap: 12, borderRadius: 26 }
            }
          >
            <span style={{ width: retrato ? 42 : 52, height: retrato ? 42 : 52 }}>
              <Sapo size="100%" />
            </span>
            Pular um dia
          </BotaoCheio>
        ) : null}
        {verCartas ? (
          <>
            <span
              style={{
                ...BALOO,
                ...(retrato ? em(8, 364, 350) : em(688, 392 + desce, 440)),
                fontSize: retrato ? 19 : 26,
                color: M5_COR.funda,
              }}
            >
              Quantos dias se passaram?
            </span>
            <Cartas
              options={config.options ?? []}
              value={play.answer}
              marks={marks}
              disabled={bloqueado}
              onPick={escolher}
              left={retrato ? 8 : 596}
              top={retrato ? 394 : 444 + desce}
              w={retrato ? 80 : 116}
              h={retrato ? 70 : 92}
              gap={retrato ? 10 : 14}
              fontSize={retrato ? 36 : 48}
            />
          </>
        ) : null}
        {placaAberta && config.placa ? (
          <div style={{ ...(retrato ? em(8, 282, 350) : em(24, 384 + desce, 1104)), zIndex: 35 }}>
            <PlacaConferir
              className="[&_button]:whitespace-nowrap"
              placa={config.placa}
              disabled={bloqueado}
              onResponder={responder}
            />
          </div>
        ) : null}
        {porqueVisivel && config.porque ? (
          <div
            className="flex flex-col"
            style={{
              ...(retrato ? em(0, 278, 366, 274) : em(0, 377 + desce, 1152, 175)),
              zIndex: 36,
            }}
          >
            <PainelPorque
              className="h-full"
              porque={config.porque}
              escolha={play.porque}
              marks={marks}
              disabled={bloqueado}
              onEscolher={(i) => decidir({ ...play, porque: i })}
            />
          </div>
        ) : null}
      </Quadro>
    </div>
  )
}

// ── A reta da virada do mês (desenho) ────────────────────────────────────────────────────

const RETA = {
  largo: {
    W: 1152,
    H: 552,
    x0: 72,
    u: 72,
    y1: 248,
    y2: 248,
    A: 110,
    fw: 48,
    fh: 42,
    pw: 120,
    ph: 36,
  },
  retrato: {
    W: 366,
    H: 552,
    x0: 28,
    u: 44,
    y1: 146,
    y2: 300,
    A: 60,
    fw: 34,
    fh: 30,
    pw: 84,
    ph: 24,
  },
} as const

function Reta({ config, play, disabled, marks, mode = 'play', onPlay, onDecide, onSay }: Props) {
  const [medida, retrato] = useRetrato()
  const R = retrato ? RETA.retrato : RETA.largo
  const { partida, chegada } = config
  const mesA = partida.month
  const mesB = viradaSeguinte(mesA)
  const diasA = viradaDiasDo(mesA)
  const decidir = onDecide ?? onPlay
  const bloqueado = disabled || mode === 'still'
  // Os pontos: três dias antes da partida até três depois da chegada.
  const inicio = Math.max(1, partida.day - 3)
  const dias = [
    ...Array.from({ length: diasA - inicio + 1 }, (_, i) => inicio + i),
    ...Array.from({ length: chegada.day + 3 }, (_, i) => i + 1),
  ]
  const iPart = partida.day - inicio
  const iFim = diasA - inicio
  const iCheg = iFim + chegada.day
  const etapa = play.etapa
  const n1 = diasA - partida.day
  const n2 = chegada.day

  /** O ponto `i` da reta: no retrato, o fim do mês abre também a 2ª linha (`seg`). */
  const pt = (i: number, seg: boolean) =>
    !retrato || i < iFim || (i === iFim && !seg)
      ? { x: R.x0 + i * R.u, y: R.y1 }
      : { x: R.x0 + (i - iFim) * R.u, y: R.y2 }
  const arco = (i: number, j: number, seg: boolean) => {
    const p = pt(i, seg)
    const q = pt(j, seg)
    const y0 = p.y - 12
    const cy = 2 * (p.y - R.A) - y0
    return {
      d: `M${p.x} ${y0} Q${(p.x + q.x) / 2} ${cy} ${q.x} ${y0}`,
      mx: (p.x + q.x) / 2,
      top: p.y - R.A,
      n: j - i,
    }
  }
  const arcos = [
    ...(etapa >= 1 ? [arco(iPart, iFim, false)] : []),
    ...(etapa >= 2 ? [arco(iFim, iCheg, true)] : []),
  ]
  const fi = [iPart, iFim, iCheg][etapa] ?? iPart
  const fp = pt(fi, etapa === 2)

  const avancar = () => {
    if (bloqueado || etapa >= 2) return
    onPlay({ ...play, etapa: etapa + 1 })
    onSay(
      etapa === 0
        ? `Do ${partida.day} ao ${diasA}: ${n1} dias. ${maiuscula(viradaNome(mesA))} acabou! Agora pule até a chegada.`
        : `Do ${diasA} de ${viradaNome(mesA)} ao ${diasdatasNome(chegada)}: mais ${n2} dias. Quantos dias ao todo?`,
    )
  }
  const escolher = (n: number) => {
    if (bloqueado) return
    decidir({ ...play, answer: n, porque: null })
  }

  const pontos = dias.flatMap((dia, i) =>
    retrato && i === iFim
      ? [
          { dia, i, seg: false },
          { dia, i, seg: true },
        ]
      : [{ dia, i, seg: i > iFim }],
  )
  const tremeMes = marks.has('mes')
  const nw = retrato ? 38 : 52
  const nh = retrato ? 26 : 36
  const x31 = R.x0 + iFim * R.u
  const pergunta = (
    <>
      Da <b style={{ color: M5_COR.ilha }}>partida, {diasdatasNome(partida)}</b>, até a{' '}
      <b style={{ color: VERDE }}>chegada, {diasdatasNome(chegada)}</b>: quantos dias?
    </>
  )
  const xPart = pt(iPart, false).x
  const pCheg = pt(iCheg, true)

  return (
    <div ref={medida} className="overflow-hidden">
      <Quadro largura={R.W} altura={R.H} fundo="transparent" borda={false}>
        <span
          style={{
            ...BALOO,
            ...(retrato ? em(8, 2, 350) : em(28, 8, 1096)),
            fontSize: retrato ? 18 : 30,
            lineHeight: 1.12,
            color: TINTA,
          }}
        >
          {pergunta}
        </span>
        {retrato ? (
          <>
            <span style={{ ...em(10, R.y1 - 2, 346, 4), borderRadius: 2, background: TINTA }} />
            <span style={{ ...em(10, R.y2 - 2, 346, 4), borderRadius: 2, background: TINTA }} />
            <span
              className={cn(tremeMes && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em(8, 86, 160),
                fontSize: 18,
                color: tremeMes ? M5_COR.vermelho : M5_COR.funda,
              }}
            >
              {viradaNome(mesA)} · {diasA} dias
            </span>
            <span
              className={cn(tremeMes && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em(238, 252, 118),
                textAlign: 'right',
                fontSize: 18,
                color: tremeMes ? M5_COR.vermelho : M5_COR.funda,
              }}
            >
              {viradaNome(mesB)}
            </span>
            <span
              style={{
                ...NUNITO,
                ...em(R.x0 - 30, R.y2 + 40, 60),
                textAlign: 'center',
                fontSize: 13,
                color: '#8a93a8',
              }}
            >
              de {viradaNome(mesA)}
            </span>
          </>
        ) : (
          <>
            <span style={{ ...em(42, R.y1 - 2, 1068, 5), borderRadius: 3, background: TINTA }} />
            <span
              aria-hidden="true"
              className={cn(tremeMes && 'fg-wrong')}
              style={{
                ...em(x31 + R.u / 2 - 1, 178, 0, 156),
                borderLeft: `3px dashed ${tremeMes ? M5_COR.vermelho : M5_COR.linha}`,
              }}
            />
            {[
              { x: 42, w: x31 + 30 - 42, texto: `${viradaNome(mesA)} tem ${diasA} dias` },
              { x: x31 + 42, w: 1110 - x31 - 42, texto: viradaNome(mesB) },
            ].map((b) => (
              <span key={b.texto}>
                <span
                  aria-hidden="true"
                  style={{
                    ...em(b.x, 332, b.w, 8),
                    border: `3px solid ${M5_COR.linha}`,
                    borderTop: 0,
                    borderRadius: '0 0 8px 8px',
                    boxSizing: 'border-box',
                  }}
                />
                <span
                  className={cn(tremeMes && 'fg-wrong')}
                  style={{
                    ...BALOO,
                    ...em(b.x, 342, b.w),
                    textAlign: 'center',
                    fontSize: 24,
                    color: tremeMes ? M5_COR.vermelho : M5_COR.funda,
                  }}
                >
                  {b.texto}
                </span>
              </span>
            ))}
          </>
        )}
        {pontos.map(({ dia, i, seg }) => {
          const p = pt(i, seg)
          const dup = retrato && i === iFim && seg
          const part = i === iPart
          const cheg = i === iCheg
          const aceso =
            !dup &&
            ((marks.has('datas') && i >= iPart && i <= iCheg) ||
              (marks.has('ultimo') && i === iFim))
          return (
            <span key={`${i}-${seg ? 1 : 0}`} style={{ opacity: dup ? 0.45 : 1 }}>
              <span
                aria-hidden="true"
                style={{ ...em(p.x - 2, p.y - 10, 4, 20), borderRadius: 2, background: TINTA }}
              />
              <span
                role="img"
                aria-label={`${dia} de ${viradaNome(seg ? mesB : mesA)}${part ? ', partida' : ''}${cheg ? ', chegada' : ''}`}
                className={cn('grid place-items-center', aceso && 'fg-wrong')}
                style={{
                  ...BALOO,
                  ...em(p.x - nw / 2, p.y + (retrato ? 10 : 16), nw, nh),
                  borderRadius: 10,
                  fontSize: retrato ? 19 : 26,
                  lineHeight: 1,
                  background: aceso ? LUZ : part ? M5_COR.ilha : cheg ? VERDE : 'transparent',
                  boxShadow: aceso ? '0 0 0 3px #ffc02e' : undefined,
                  color: part || cheg ? '#fff' : TINTA,
                }}
              >
                {dia}
              </span>
            </span>
          )
        })}
        <span
          style={{
            ...NUNITO,
            ...(retrato ? em(xPart - 34, R.y1 + 40, 68) : em(xPart - 50, R.y1 + 54, 100)),
            textAlign: 'center',
            fontSize: retrato ? 13 : 18,
            color: M5_COR.ilha,
          }}
        >
          partida
        </span>
        <span
          style={{
            ...NUNITO,
            ...(retrato ? em(pCheg.x - 34, R.y2 + 40, 68) : em(pCheg.x - 50, R.y1 + 54, 100)),
            textAlign: 'center',
            fontSize: retrato ? 13 : 18,
            color: VERDE,
          }}
        >
          chegada
        </span>
        <svg
          aria-hidden="true"
          width={R.W}
          height={R.H}
          viewBox={`0 0 ${R.W} ${R.H}`}
          className="pointer-events-none"
          style={{ position: 'absolute', left: 0, top: 0 }}
        >
          {arcos.map((a) => (
            <path
              key={a.d}
              d={a.d}
              stroke={VERDE_ARCO}
              strokeWidth={retrato ? 4 : 5}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {arcos.map((a) => (
          <span
            key={`p-${a.d}`}
            className="fg-pop grid place-items-center"
            style={{
              ...BALOO,
              ...em(a.mx - R.pw / 2, a.top - R.ph - 8, R.pw, R.ph),
              borderRadius: 999,
              background: '#d7f5dc',
              boxShadow: `0 0 0 3px ${VERDE_ARCO}`,
              fontSize: retrato ? 18 : 24,
              lineHeight: 1,
              color: '#0a6e3c',
            }}
          >
            {a.n} dias
          </span>
        ))}
        <span
          aria-hidden="true"
          className="pointer-events-none"
          style={{
            ...em(fp.x - R.fw / 2, fp.y - R.fh - 4, R.fw, R.fh),
            zIndex: 8,
            transition: 'left .4s ease, top .4s ease',
          }}
        >
          <Sapo size="100%" />
        </span>
        {etapa < 2 ? (
          <BotaoCheio
            label={etapa === 0 ? 'Pular até o fim do mês' : 'Pular até a chegada'}
            onClick={avancar}
            disabled={bloqueado}
            style={
              retrato
                ? { ...em(8, 384, 350, 72), fontSize: 24, borderRadius: 22 }
                : { ...em(28, 400, 440, 84), fontSize: 28, borderRadius: 26 }
            }
          >
            {etapa === 0 ? 'Pular até o fim do mês' : 'Pular até a chegada'}
          </BotaoCheio>
        ) : (
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            marks={marks}
            disabled={bloqueado}
            onPick={escolher}
            left={retrato ? 8 : 596}
            top={retrato ? 384 : 400}
            w={retrato ? 80 : 116}
            h={retrato ? 72 : 92}
            gap={retrato ? 10 : 14}
            fontSize={retrato ? 36 : 48}
          />
        )}
      </Quadro>
    </div>
  )
}

// ── A figura do cartão ───────────────────────────────────────────────────────────────────

function DiasdatasFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const { partida, chegada } = config
  const mesA = partida.month
  const mesB = viradaSeguinte(mesA)
  const diasA = viradaDiasDo(mesA)
  const inicioA = config.firstWeekday ?? 0
  const quem = config.evento ?? 'A festa'
  const q1 = `${quem} começou dia ${diasdatasNome(partida)} e acabou dia ${diasdatasNome(chegada)}.`
  const q2 = 'Quantos dias se passaram do começo ao fim?'
  const legenda = `começo: ${diasdatasNome(partida)} · fim: ${diasdatasNome(chegada)}`
  const label = `${q1} ${q2} O calendário do fim de ${viradaNome(mesA)} e do começo de ${viradaNome(mesB)}, com o ${diasdatasNome(partida)} e o ${diasdatasNome(chegada)} marcados.`
  const B = BALOO.fontFamily
  const meses = [
    { mes: 0, dias: diasA, inicio: inicioA },
    { mes: 1, dias: viradaDiasDo(mesB), inicio: (inicioA + diasA) % 7 },
  ] as const
  const M = retrato
    ? { cw: 44, ch: 22, g: 2, nfs: 14, hfs: 11, rx: 6, dx: 5, W: 342, H: 236 }
    : { cw: 64, ch: 40, g: 4, nfs: 22, hfs: 15, rx: 10, dx: 9, W: 1104, H: 262 }
  /** Onde fica o bloco de cada mês (x, y) e qual é a 1ª semana desenhada. */
  const bloco = (mes: 0 | 1, linhas: number) =>
    retrato
      ? { x: 11, y: mes ? 144 : 90, r0: mes ? 0 : linhas - 2 }
      : { x: mes ? 576 : 56, y: 130, r0: mes ? 0 : linhas - 2 }
  const celulasFig: ReactNode[] = []
  const nomes: ReactNode[] = []
  for (const m of meses) {
    const linhas = Math.floor((m.inicio + m.dias - 1) / 7) + 1
    const b = bloco(m.mes, linhas)
    for (let d = 1; d <= m.dias; d++) {
      const k = m.inicio + d - 1
      const row = Math.floor(k / 7) - b.r0
      if (row < 0 || row > 1) continue
      const x = b.x + (k % 7) * (M.cw + M.g)
      const y = b.y + row * (M.ch + M.g)
      const marc = (m.mes === 0 && d === partida.day) || (m.mes === 1 && d === chegada.day)
      celulasFig.push(
        <g key={`${m.mes}-${d}`}>
          <rect
            x={x}
            y={y}
            width={M.cw}
            height={M.ch}
            rx={M.rx}
            strokeWidth="2"
            style={{
              fill: marc ? M5_COR.ilha : '#fff',
              stroke: marc ? M5_COR.escura : '#e6d3dd',
            }}
          />
          <text
            x={x + M.dx}
            y={y + M.ch * 0.72}
            fontWeight="800"
            fontSize={M.nfs}
            fill={marc ? '#fff' : TINTA}
            style={{ fontFamily: B }}
          >
            {d}
          </text>
        </g>,
      )
    }
    // O nome do mês nas casas vazias (o 1º depois do último dia; o 2º antes do dia 1).
    const vagas = m.mes === 0 ? 6 - ((m.inicio + m.dias - 1) % 7) : m.inicio
    if (vagas >= 2) {
      const col0 = m.mes === 0 ? 7 - vagas : 0
      const row = m.mes === 0 ? 1 : 0
      nomes.push(
        <text
          key={`nome-${m.mes}`}
          x={b.x + col0 * (M.cw + M.g) + (vagas * M.cw + (vagas - 1) * M.g) / 2}
          y={b.y + row * (M.ch + M.g) + (retrato ? 16 : 28)}
          textAnchor="middle"
          fontWeight="800"
          fontSize={retrato ? 15 : 24}
          style={{ fontFamily: B, fill: M5_COR.funda }}
        >
          {viradaNome(m.mes ? mesB : mesA)}
        </text>,
      )
    }
  }
  const cabecalho = (retrato ? [11] : [56, 576]).flatMap((x0) =>
    DIAS.map((dia, i) => (
      <text
        key={`${x0}-${dia}`}
        x={x0 + i * (M.cw + M.g) + M.cw / 2}
        y={retrato ? 84 : 120}
        textAnchor="middle"
        fontWeight="900"
        fontSize={M.hfs}
        style={{ fontFamily: M5_NUNITO, fill: M5_COR.ilha }}
      >
        {dia}
      </text>
    )),
  )
  const linhasTexto: readonly { y: number; texto: string }[] = retrato
    ? [
        { y: 22, texto: `${quem} começou dia ${diasdatasNome(partida)}` },
        { y: 42, texto: `e acabou dia ${diasdatasNome(chegada)}. Quantos dias` },
        { y: 62, texto: 'se passaram do começo ao fim?' },
      ]
    : [
        { y: 40, texto: q1 },
        { y: 74, texto: q2 },
      ]
  return (
    <div ref={medida} className="overflow-hidden">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${M.W} ${M.H}`}
        className="mx-auto block h-auto w-full"
        style={{ maxWidth: M.W }}
      >
        <rect width={M.W} height={M.H} rx={retrato ? 18 : 22} style={{ fill: M5_COR.fundo }} />
        {linhasTexto.map(({ y, texto }) => (
          <text
            key={y}
            x={M.W / 2}
            y={y}
            textAnchor="middle"
            fontWeight="900"
            fontSize={retrato ? 15 : 26}
            fill={TINTA}
            style={{ fontFamily: M5_NUNITO }}
          >
            {texto}
          </text>
        ))}
        {cabecalho}
        {celulasFig}
        {nomes}
        <text
          x={M.W / 2}
          y={retrato ? 216 : 248}
          textAnchor="middle"
          fontWeight="800"
          fontSize={retrato ? 16 : 24}
          style={{ fontFamily: B, fill: M5_COR.funda }}
        >
          {legenda}
        </text>
      </svg>
    </div>
  )
}

/** A figura do cartão: o calendário com o começo e o fim marcados. */
export function diasdatasCartao(config: Config) {
  if (!config.card || config.stage !== 'brinquedo') return null
  return <DiasdatasFigura config={config} />
}
