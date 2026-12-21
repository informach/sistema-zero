'use client'

import {
  reaBalanca,
  reaBalancaFala,
  reaBalancaLado,
  reaBalancaMaximos,
  reaBalancaPecas,
  reaBalancaRecusa,
  reaBalancaValor,
} from '@sistemazero/core/activity-games/explorador/y3'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useTremeW1 } from './w1-comum'
import { useX2Arrasto } from './x2-comum'

/**
 * Realizador · Aula 9 · A balança (protótipo `R09-Balanca`). Caixas iguais “?” e pesos de 1 kg à
 * esquerda contra pesos de 1 kg à direita. Tocar num peso (ou arrastá-lo para fora do prato) o tira;
 * o braço inclina quando os pratos ficam diferentes e o status diz “igual” ou “inclinada”. A caixa
 * não sai, e do prato mais leve também não (a peça treme, com o porquê). Momento 1: com só as caixas,
 * o registro “12 − 2 = ☐☐” e “☐☐ ÷ 2 = ☐”. Momento 2: o teclado já aberto em “cada caixa = ☐”, que
 * pode vir de cabeça. No acerto, os pesos que ficaram se repartem em montes, um para cada caixa
 * (Conferir). As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

const PIV_X = 416
const PIV_Y = 120
const BRACO = 230
const QUEDA = 214
const PW = 300
const FORA_Y = 420
const CUBO = 56
const CAIXA = 90

type Item = Readonly<{
  peca: number
  x: number
  y: number
  w: number
  h: number
  caixa: boolean
  lado: 'esquerda' | 'direita'
}>

export function ReaBalancaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_balanca'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const maximos = reaBalancaMaximos(config)
  const valor = reaBalancaValor(config)
  const sobra = config.direita - config.junto
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const [treme, tremer] = useTremeW1(450)

  // No acerto, a balança mostra a conferência: só as caixas contra os pesos que valem por elas.
  const pecas = reaBalancaPecas(config)
  const fora = acertou ? foraConferido() : play.fora
  function foraConferido() {
    const out: number[] = []
    for (let p = config.caixas; p < config.caixas + config.junto; p++) out.push(p)
    const direita = Array.from({ length: config.direita }, (_, k) => pecas - 1 - k)
    const tirados = play.fora.filter((p) => reaBalancaLado(config, p) === 'direita')
    for (const p of [...tirados, ...direita])
      if (out.length < 2 * config.junto && !out.includes(p)) out.push(p)
    return out
  }
  const agora = reaBalanca(config, fora)
  const dif = agora.esquerda - agora.direita
  const ang = dif === 0 ? 0 : -Math.sign(dif) * Math.min(9, 4 + Math.abs(dif) * 1.2)
  const dy = BRACO * Math.sin((ang * Math.PI) / 180)
  const trayL = PIV_Y - dy + QUEDA
  const trayR = PIV_Y + dy + QUEDA
  const cxL = PIV_X - BRACO
  const cxR = PIV_X + BRACO

  const aberta =
    parado || acertou
      ? null
      : m1 && !agora.pronto
        ? null
        : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function tira(peca: number) {
    if (parado || acertou) return
    const recusa = reaBalancaRecusa(config, play.fora, peca)
    if (recusa === 'pronto') return onSay(reaBalancaFala.pronto(config))
    if (recusa === 'fora') return
    if (recusa) {
      tremer(`peca-${peca}`)
      return onSay(recusa === 'caixa' ? reaBalancaFala.caixa : reaBalancaFala.leve)
    }
    const novo = [...play.fora, peca]
    // Um número que o servidor marcou errado sai do registro: a lacuna volta a esperar.
    const registro = marks.has('lacuna-0') ? [] : play.registro
    const jogada = { ...play, fora: novo, registro }
    if (reaBalanca(config, novo).pronto) return decide(jogada)
    onPlay(jogada)
    onSay(reaBalancaFala.depois(config, novo))
  }

  const arrasto = useX2Arrasto((item, dx, dy2) => {
    const peca = Number(item.replace('peca-', ''))
    const q = layout().find((x) => x.peca === peca)
    if (!q) return
    const cx = q.x + dx + q.w / 2
    const cy = q.y + dy2 + q.h / 2
    const px = q.lado === 'esquerda' ? cxL : cxR
    const ty = q.lado === 'esquerda' ? trayL : trayR
    const dentro = Math.abs(cx - px) < 160 && cy > ty - 230 && cy < ty + 30
    if (!dentro) tira(peca)
  })

  function layout(): Item[] {
    const it: Item[] = []
    const fica = (p: number) => !fora.includes(p)
    const caixas = Array.from({ length: config.caixas }, (_, k) => k).filter(fica)
    const esquerda = Array.from({ length: config.junto }, (_, k) => config.caixas + k).filter(fica)
    const direita = Array.from(
      { length: config.direita },
      (_, k) => config.caixas + config.junto + k,
    ).filter(fica)
    const largura = caixas.length * (CAIXA + 12) - 12
    caixas.forEach((peca, k) => {
      it.push({
        peca,
        x: cxL - largura / 2 + k * (CAIXA + 12),
        y: trayL - 92,
        w: CAIXA,
        h: CAIXA,
        caixa: true,
        lado: 'esquerda',
      })
    })
    esquerda.forEach((peca, k) => {
      it.push({
        peca,
        x: cxL - (esquerda.length * 60 - 4) / 2 + k * 60,
        y: trayL - 92 - 58,
        w: CUBO,
        h: CUBO,
        caixa: false,
        lado: 'esquerda',
      })
    })
    if (acertou) {
      const m = direita.length / config.caixas
      direita.forEach((peca, k) => {
        const h = Math.floor(k / m)
        const j = k % m
        it.push({
          peca,
          x: cxR - 136 + h * (config.caixas === 2 ? 152 : 100) + (j % 2) * 60,
          y: trayR - 58 * (Math.floor(j / 2) + 1),
          w: CUBO,
          h: CUBO,
          caixa: false,
          lado: 'direita',
        })
      })
    } else
      direita.forEach((peca, k) => {
        it.push({
          peca,
          x: cxR - 120 + (k % 4) * 60,
          y: trayR - 58 * (Math.floor(k / 4) + 1),
          w: CUBO,
          h: CUBO,
          caixa: false,
          lado: 'direita',
        })
      })
    return it
  }

  const itens = layout()
  const piscaDireita = marks.has('lacuna-0') || marks.has('lacuna-1')
  const tirando = !agora.pronto && !acertou
  const arrastando = arrasto.arrasto
  const confirmada = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const passo = acertou ? 2 : m1 ? (confirmada(0) ? 1 : 0) : agora.pronto ? 1 : 0
  const tirados = (lado: 'esquerda' | 'direita') =>
    fora.filter((p) => reaBalancaLado(config, p) === lado).length
  const valores = (i: number) => (acertou ? (m1 ? [sobra, valor] : [valor])[i] : play.registro[i])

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
      {/* O pé da balança */}
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
        style={{ zIndex: 2 }}
      >
        <path
          d={`M${PIV_X} ${PIV_Y} V 504`}
          stroke={tema.step}
          strokeWidth={20}
          strokeLinecap="round"
        />
        <path
          d={`M${PIV_X - 70} 538 H ${PIV_X + 70} L ${PIV_X + 40} 502 H ${PIV_X - 40} Z`}
          fill={tema.step}
        />
      </svg>
      {/* As caixas “fora” */}
      {(['esquerda', 'direita'] as const).map((lado) => {
        const x = (lado === 'esquerda' ? cxL : cxR) - 110
        return (
          <div
            key={lado}
            role="group"
            aria-label={`Fora do prato da ${lado}: ${tirados(lado)} kg`}
            style={{
              ...em(x, FORA_Y, 220, 100),
              borderRadius: 22,
              background: '#ffffff',
              boxShadow: `inset 0 0 0 3px ${tema.light}`,
              zIndex: 2,
            }}
          >
            <span
              style={{
                ...em(14, 6),
                ...NUNITO,
                fontSize: 18,
                color: COR.cinzaTexto,
              }}
            >
              fora
            </span>
            {Array.from({ length: tirados(lado) }, (_, j) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os pesos tirados são iguais
                key={j}
                style={{
                  ...em(16 + j * 44, 40, 34, 34),
                  borderRadius: 7,
                  background: COR.amarelo,
                  boxShadow: `0 0 0 2px ${COR.tinta}`,
                  animation: N1_PULA,
                }}
              />
            ))}
          </div>
        )
      })}
      {/* Os pratos */}
      {[
        { x: cxL - PW / 2, y: trayL - QUEDA },
        { x: cxR - PW / 2, y: trayR - QUEDA },
      ].map((p) => (
        <div
          key={p.x}
          className="pointer-events-none"
          style={{
            ...em(p.x, p.y, PW, QUEDA + 26),
            transition: 'top .4s ease',
            zIndex: 3,
          }}
        >
          <svg
            aria-hidden="true"
            width={PW}
            height={QUEDA + 26}
            viewBox={`0 0 ${PW} ${QUEDA + 26}`}
          >
            <path
              d={`M${PW / 2} 0 L 12 ${QUEDA} M${PW / 2} 0 L ${PW - 12} ${QUEDA}`}
              stroke={tema.deep}
              strokeWidth={4}
            />
            <path d={`M0 ${QUEDA} Q ${PW / 2} ${QUEDA + 40} ${PW} ${QUEDA} Z`} fill={tema.light} />
            <path
              d={`M0 ${QUEDA} L ${PW} ${QUEDA}`}
              stroke={tema.step}
              strokeWidth={7}
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
      {/* O braço e o pino */}
      <div
        aria-hidden="true"
        style={{
          ...em(PIV_X - BRACO - 10, PIV_Y - 9, 2 * BRACO + 20, 18),
          borderRadius: 9,
          background: tema.main,
          boxShadow: `inset 0 -5px 0 ${tema.step}`,
          transform: `rotate(${ang.toFixed(1)}deg)`,
          transition: 'transform .4s ease',
          zIndex: 4,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...em(PIV_X - 14, PIV_Y - 14, 28, 28),
          borderRadius: '50%',
          background: COR.amarelo,
          border: `4px solid ${COR.amareloEscuro}`,
          boxSizing: 'border-box',
          zIndex: 5,
        }}
      />
      <span
        aria-live="polite"
        data-status="balanca"
        style={{
          ...em(PIV_X - 110, 68, 220),
          ...BALOO,
          textAlign: 'center',
          fontSize: 26,
          lineHeight: '32px',
          color: agora.igual ? COR.verdeEscuro : COR.vermelho,
          zIndex: 5,
        }}
      >
        {agora.igual ? 'igual' : 'inclinada'}
      </span>
      {/* A legenda */}
      <div
        className="flex items-center"
        style={{
          ...em(616, 72),
          height: 36,
          padding: '0 12px 0 8px',
          gap: 8,
          borderRadius: 12,
          background: '#ffffff',
          boxShadow: `0 0 0 2px ${tema.light}`,
          ...NUNITO,
          fontSize: 17,
          color: COR.cinzaTexto,
          zIndex: 5,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 22,
            height: 22,
            borderRadius: 5,
            background: COR.amarelo,
            boxShadow: `0 0 0 2px ${COR.tinta}`,
          }}
        />
        = 1 kg
      </div>

      {/* As peças: tocar ou arrastar para fora tira */}
      {itens.map((q) => {
        const bind = arrasto.bind(`peca-${q.peca}`, parado || acertou || q.caixa || !tirando)
        const movendo = arrastando?.item === `peca-${q.peca}`
        const tremendo = treme === `peca-${q.peca}`
        const pisca = piscaDireita && !q.caixa && q.lado === 'direita'
        return (
          <button
            key={q.peca}
            type="button"
            aria-label={`${q.caixa ? 'Caixa' : 'Peso de 1 kg'}, prato da ${q.lado}${!q.caixa && tirando ? '. Toque para tirar.' : ''}`}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => tira(q.peca))}
            className={cn('border-0 bg-transparent p-0', tremendo && 'fg-wrong')}
            style={{
              ...em(
                q.x + (movendo ? (arrastando?.dx ?? 0) : 0),
                q.y + (movendo ? (arrastando?.dy ?? 0) : 0),
                q.w,
                q.h,
              ),
              borderRadius: 16,
              cursor: parado ? 'default' : movendo ? 'grabbing' : 'grab',
              touchAction: 'none',
              transform: movendo ? 'scale(1.08)' : undefined,
              transition: movendo ? 'none' : 'left .4s ease, top .4s ease',
              animation: pisca ? 'n1-pula .6s ease-in-out 2' : 'none',
              zIndex: movendo ? 50 : 20,
            }}
          >
            {q.caixa ? (
              <svg
                aria-hidden="true"
                width="100%"
                height="100%"
                viewBox="0 0 90 90"
                className="absolute inset-0"
              >
                <rect
                  x="4"
                  y="18"
                  width="82"
                  height="68"
                  rx="8"
                  fill="#d9a066"
                  stroke="#7a4f22"
                  strokeWidth="3.5"
                />
                <path d="M4 30 H 86" stroke="#7a4f22" strokeWidth="3.5" />
                <path d="M30 18 V 30 M60 18 V 30" stroke="#7a4f22" strokeWidth="3" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                width="100%"
                height="100%"
                viewBox="0 0 56 56"
                className="absolute inset-0"
              >
                <rect
                  x="3"
                  y="3"
                  width="50"
                  height="50"
                  rx="9"
                  fill={COR.amarelo}
                  stroke={COR.tinta}
                  strokeWidth="3"
                />
                <path
                  d="M10 14 H 34"
                  stroke="#ffffff"
                  strokeWidth="4"
                  strokeLinecap="round"
                  opacity=".7"
                />
              </svg>
            )}
            {q.caixa ? (
              <span
                aria-hidden="true"
                style={{
                  ...em(0, 34, q.w),
                  ...BALOO,
                  textAlign: 'center',
                  fontSize: 42,
                  color: '#ffffff',
                  textShadow: `0 2px 0 ${COR.tinta}`,
                  pointerEvents: 'none',
                }}
              >
                {acertou ? String(valor) : '?'}
              </span>
            ) : null}
          </button>
        )
      })}
      {acertou
        ? Array.from({ length: config.caixas }, (_, h) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: um monte por caixa
              key={h}
              data-monte={h}
              className="grid place-items-center"
              style={{
                ...em(cxR - 136 + h * (config.caixas === 2 ? 152 : 100) + 30, trayR + 28, 56, 44),
                ...BALOO,
                borderRadius: 14,
                background: COR.verde,
                color: '#ffffff',
                fontSize: 30,
                animation: N1_PULA,
                zIndex: 9,
              }}
            >
              {valor}
            </span>
          ))
        : null}

      {/* O registro */}
      <RotuloN1 left={844} top={74} cor={tema.deep}>
        {m1 ? 'Registro' : 'Quanto pesa cada caixa?'}
      </RotuloN1>
      {m1 ? (
        <>
          <TextoN1 left={844} top={104} altura={70} tamanho={38}>
            {`${config.direita} − ${config.junto} =`}
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={2}
            max={2}
            valor={valores(0)}
            errada={marks.has('lacuna-0')}
            certa={confirmada(0)}
            tema={tema}
            left={1006}
            top={104}
            disabled={parado || aberta !== 0}
            rotulo="O que sobra"
          />
          <LacunaN1
            teclado={teclado}
            alvo="copia"
            caixas={2}
            max={2}
            valor={confirmada(0) ? sobra : null}
            certa={confirmada(0)}
            tema={tema}
            left={844}
            top={188}
            disabled
            rotulo="O peso das caixas"
          />
          <TextoN1
            left={966}
            top={188}
            altura={70}
            tamanho={38}
            cor={confirmada(0) ? COR.tinta : '#9aa6bb'}
          >
            {`÷ ${config.caixas} =`}
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-1"
            caixas={1}
            max={2}
            valor={valores(1)}
            errada={marks.has('lacuna-1')}
            certa={acertou}
            tema={tema}
            left={1080}
            top={188}
            disabled={parado || aberta !== 1}
            rotulo="Cada caixa"
          />
        </>
      ) : (
        <>
          <TextoN1 left={844} top={104} tamanho={32} largura={290}>
            {`${config.caixas} caixas + ${config.junto} = ${config.direita}`}
          </TextoN1>
          <TextoN1 left={844} top={188} altura={70} tamanho={36}>
            cada caixa =
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={1}
            max={2}
            valor={valores(0)}
            errada={marks.has('lacuna-0')}
            certa={acertou}
            tema={tema}
            left={1072}
            top={188}
            disabled={parado || aberta !== 0}
            rotulo="Cada caixa"
          />
        </>
      )}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.8}
      />
    </QuadroAula>
  )
}
