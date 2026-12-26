'use client'

import {
  type AulaExpOlhar,
  type AulaExpSeta,
  aulaExpDireitaDele,
  aulaExpDireitaPosicao,
} from '@sistemazero/core/activity-games/explorador/x2'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX2Treme,
  X2_ANEL_BRANCO,
  X2_ANEL_CERTO,
  X2_ANEL_ERRADO,
  X2_COR,
  X2_DESFAZER,
  X2_ESTRELA,
  X2_NUNITO,
  X2_PISCA,
  X2_SETAS,
  X2_TREME,
  X2_VERDE,
  X2Area,
  X2Cartas,
} from './x2-comum'

/**
 * Aula 6 · A direita de quem anda (protótipo `E06-Direita`). M1: a malha 6 × 4, a Debinha na
 * partida (marcada com a bandeirinha) e a estrela 4 para a direita e 2 para cima. As setas → e ↑
 * movem um passo e deixam o rastro numerado; “desfazer” volta um. O passo que sai da malha ou
 * passa da estrela é recusado (a Debinha treme). Ao chegar, “quantos passos?” nas cartas.
 * M2: o Dedé no cruzamento, com a seta no chão de para onde ele olha. Ele vira para a direita
 * DELE: tocar numa das 4 setas. De frente para nós, a certa é a da esquerda da tela; depois, de
 * costas, a da direita. O erro de lado mostra a mão direita dele.
 */

const T = X2_VERDE
const CEL = 104
const GX = 32
const GY = 38
const DEBINHA = '/ilustra/debinha-flat.webp'
const DEDE = '/ilustra/dede-flat.webp'
const DEDE_DE_COSTAS = '/ilustra/dede-flat-costas.webp'
const AZUL = '#1b5cf3'

export function DireitaGame(props: ExploradorGameProps<'aula_exp_direita'>) {
  return props.config.momento === 1 ? <DireitaMalha {...props} /> : <DireitaDede {...props} />
}

function Seta({ d, cor, size }: Readonly<{ d: string; cor: string; size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={d}
        stroke={cor}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function DireitaMalha({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_direita'>) {
  const decide = onDecide ?? onPlay
  const [ref, retrato] = useRetrato(660)
  const parado = disabled || mode === 'still'
  const colunas = config.colunas ?? 6
  const linhas = config.linhas ?? 4
  const alvo = { dir: config.direita ?? 4, cima: config.cima ?? 2 }
  const agora = aulaExpDireitaPosicao(play.passos)
  const chegou = agora.dir === alvo.dir && agora.cima === alvo.cima
  const certo = alvo.dir + alvo.cima
  const passou = disabled && play.resposta === certo
  const [treme, tremer] = useX2Treme()
  const centro = (c: number, l: number) => ({
    x: GX + c * CEL + CEL / 2,
    y: GY + l * CEL + CEL / 2,
  })
  const partida = { c: 0, l: linhas - 1 }
  const aqui = centro(agora.dir, linhas - 1 - agora.cima)
  const estrela = centro(alvo.dir, linhas - 1 - alvo.cima)

  // O caminho e o rastro numerado.
  const pontos = [centro(partida.c, partida.l)]
  let c = 0
  let l = partida.l
  const rastro = play.passos.map((passo, i) => {
    if (passo === 'dir') c++
    else l--
    const q = centro(c, l)
    pontos.push(q)
    const pisca =
      marks.has('passos') ||
      (marks.has('cima') && passo === 'cima') ||
      (marks.has('dir') && passo === 'dir')
    return { ...q, n: i + 1, passo, pisca }
  })

  function passo(k: 'dir' | 'cima') {
    if (parado) return
    if (chegou) {
      onSay('Ela já chegou. Quantos passos ela deu?')
      return
    }
    const dir = agora.dir + (k === 'dir' ? 1 : 0)
    const cima = agora.cima + (k === 'cima' ? 1 : 0)
    if (dir > alvo.dir || cima > alvo.cima) {
      tremer('debinha')
      onSay('Esse passo afasta da estrela.')
      return
    }
    const passos = [...play.passos, k]
    onPlay({ ...play, passos, resposta: null })
    onSay(
      dir === alvo.dir && cima === alvo.cima
        ? 'Chegou! Quantos passos ela deu?'
        : passos.length === 1
          ? 'Um passo. Continue.'
          : 'Mais um passo.',
    )
  }
  function desfazer() {
    if (parado) return
    if (!play.passos.length) {
      onSay('Ela ainda está na partida.')
      return
    }
    onPlay({ ...play, passos: play.passos.slice(0, -1), resposta: null })
    onSay('Voltou um passo.')
  }

  const botoes = [
    { k: 'dir' as const, x: 696, w: 126, txt: 'direita', nome: 'Um passo para a direita' },
    { k: 'cima' as const, x: 836, w: 126, txt: 'para cima', nome: 'Um passo para cima' },
  ]

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area
        largura={retrato ? 668 : undefined}
        altura={retrato ? (chegou ? 866 : 722) : undefined}
        tema={T}
        label="A malha e a estrela"
      >
        <svg
          aria-hidden="true"
          width="1152"
          height="552"
          viewBox="0 0 1152 552"
          style={{ ...em(0, 0), pointerEvents: 'none' }}
        >
          {Array.from({ length: linhas * colunas }, (_, k) => (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: as casas da malha são fixas
              key={k}
              x={GX + (k % colunas) * CEL}
              y={GY + Math.floor(k / colunas) * CEL}
              width={CEL}
              height={CEL}
              fill="#fff"
              stroke="#9cd1b5"
              strokeWidth="3"
            />
          ))}
          <rect
            x={GX + 4}
            y={GY + partida.l * CEL + 4}
            width={CEL - 8}
            height={CEL - 8}
            rx="10"
            fill="#bfe3cf"
          />
          <path
            d={`M${GX + 18} ${GY + partida.l * CEL + 92} V${GY + partida.l * CEL + 14}`}
            stroke="#5f4a2e"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d={`M${GX + 20} ${GY + partida.l * CEL + 14} L${GX + 46} ${GY + partida.l * CEL + 22} L${GX + 20} ${GY + partida.l * CEL + 32} Z`}
            fill="#0f9a55"
          />
          <g transform={`translate(${estrela.x - 38} ${estrela.y - 38}) scale(3.2)`}>
            <path
              d={X2_ESTRELA}
              fill="#ffc02e"
              stroke="#b98100"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </g>
          <path
            d={`M${pontos.map((q) => `${q.x} ${q.y}`).join(' L')}`}
            stroke="#ffc02e"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity=".85"
          />
        </svg>
        {rastro.map((q) => (
          <span
            key={q.n}
            aria-hidden="true"
            className="grid place-items-center rounded-full"
            style={{
              ...BALOO,
              ...em(q.x + 8, q.y - 48, 40, 40),
              background: q.passo === 'cima' ? AZUL : T.main,
              color: '#fff',
              fontSize: 24,
              zIndex: 5,
              animation: q.pisca ? X2_PISCA : 'x2-aparece .3s ease both',
            }}
          >
            {q.n}
          </span>
        ))}
        <img
          src={DEBINHA}
          alt="Debinha"
          draggable={false}
          style={{
            ...em(aqui.x - 35, aqui.y - 50, 70, 100),
            objectFit: 'contain',
            objectPosition: 'bottom',
            zIndex: 6,
            pointerEvents: 'none',
            transition: 'left .3s ease, top .3s ease',
            animation: treme === 'debinha' ? X2_TREME : undefined,
          }}
        />
        {botoes.map((b) => (
          <button
            key={b.k}
            type="button"
            aria-label={b.nome}
            disabled={parado}
            onClick={() => passo(b.k)}
            className="flex flex-col items-center justify-center border-0 p-0 active:translate-y-1"
            style={{
              ...X2_NUNITO,
              ...em(
                retrato ? (b.k === 'dir' ? 40 : 239) : b.x,
                retrato ? 481 : 38,
                retrato ? 183 : b.w,
                112,
              ),
              borderRadius: 28,
              background: T.main,
              color: '#fff',
              boxShadow: `0 7px 0 ${T.deep}`,
              fontSize: retrato ? 26 : 18,
              opacity: chegou ? 0.45 : 1,
            }}
          >
            <Seta d={X2_SETAS[b.k]} cor="#fff" size={58} />
            {b.txt}
          </button>
        ))}
        <button
          type="button"
          aria-label="Desfazer o último passo"
          disabled={parado}
          onClick={desfazer}
          className="flex flex-col items-center justify-center border-0 p-0 active:translate-y-1"
          style={{
            ...X2_NUNITO,
            ...em(retrato ? 438 : 976, retrato ? 481 : 38, retrato ? 183 : 150, 112),
            borderRadius: 28,
            background: '#fff',
            color: COR.tinta,
            boxShadow: X2_ANEL_BRANCO,
            fontSize: retrato ? 26 : 18,
          }}
        >
          <Seta d={X2_DESFAZER} cor={COR.tinta} size={58} />
          desfazer
        </button>
        <div
          role="img"
          aria-label={`Os passos dados: ${play.passos.length}`}
          className="flex items-center"
          style={{
            ...em(retrato ? 40 : 696, retrato ? 615 : 184, retrato ? 581 : 432, 92),
            gap: 6,
            padding: '0 12px',
            boxSizing: 'border-box',
            borderRadius: 24,
            background: '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
          }}
        >
          <span style={{ ...X2_NUNITO, fontSize: retrato ? 26 : 18, marginRight: 2 }}>passos</span>
          {rastro.map((q) => (
            <span
              key={q.n}
              className="flex flex-col items-center justify-center"
              style={{
                width: retrato ? 66 : 50,
                height: 64,
                borderRadius: 14,
                background: q.passo === 'cima' ? '#dde7fb' : '#d9efe4',
                boxShadow: q.pisca ? '0 0 0 4px #ffc02e' : undefined,
                animation: q.pisca ? X2_PISCA : undefined,
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={X2_SETAS[q.passo]}
                  stroke={T.deep}
                  strokeWidth="3.2"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span style={{ ...BALOO, fontSize: retrato ? 30 : 20, color: T.deep }}>{q.n}</span>
            </span>
          ))}
        </div>
        {chegou ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(retrato ? 24 : 698, retrato ? 758 : 302),
                fontSize: 26,
                color: T.deep,
              }}
            >
              Quantos passos?
            </span>
            <X2Cartas
              opcoes={config.cartas ?? []}
              escolha={play.resposta}
              marks={marks}
              certa={passou}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              largura={retrato ? 110 : 130}
              style={{ left: retrato ? 259 : 698, top: retrato ? 728 : 352 }}
            />
          </>
        ) : null}
      </X2Area>
    </div>
  )
}

// ── M2 · o Dedé no cruzamento ──
const CX = 576
const RY = 338
const DH = 176
const DW = Math.round((DH * 360) / 869)
const DTOP = 182
/** Onde ficam as 4 setas (na área). */
const POS: Readonly<Record<AulaExpSeta, readonly [number, number]>> = {
  cima: [521, 4],
  baixo: [521, 448],
  esq: [276, 290],
  dir: [766, 290],
}
const NOME_SETA: Readonly<Record<AulaExpSeta, string>> = {
  cima: 'Seta para cima',
  baixo: 'Seta para baixo',
  esq: 'Seta para a esquerda da tela',
  dir: 'Seta para a direita da tela',
}

/** A seta amarela pintada no chão, para onde o Dedé olha. */
function SetaNoChao({ olhar }: Readonly<{ olhar: AulaExpOlhar }>) {
  const cy = olhar === 'frente' ? 394 : 141
  const d =
    olhar === 'frente'
      ? `M${CX} ${cy - 26} V${cy + 18} M${CX - 22} ${cy - 2} L${CX} ${cy + 22} L${CX + 22} ${cy - 2}`
      : `M${CX} ${cy + 26} V${cy - 18} M${CX - 22} ${cy + 2} L${CX} ${cy - 22} L${CX + 22} ${cy + 2}`
  return (
    <path
      d={d}
      stroke="#ffc02e"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  )
}

function DireitaDede({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
}: ExploradorGameProps<'aula_exp_direita'>) {
  const decide = onDecide ?? onPlay
  const [ref, retrato] = useRetrato(660)
  const parado = disabled || mode === 'still'
  const pedidos = config.pedidos ?? ['frente']
  const certaDe = (i: number) => aulaExpDireitaDele(pedidos[i] ?? 'frente')
  const ultima = play.setas.length - 1
  const ultimaCerta = ultima >= 0 && play.setas[ultima] === certaDe(ultima)
  // O pedido da vez: o seguinte ao último certo, ou o mesmo, se a seta dele está errada.
  const atual = ultima < 0 ? 0 : ultimaCerta ? ultima + 1 : ultima
  const fim = atual >= pedidos.length
  const i = Math.min(atual, pedidos.length - 1)
  const olhar = pedidos[i] ?? 'frente'
  const escolha = fim ? play.setas[i] : (play.setas[atual] ?? null)
  const feitos = fim ? pedidos.length : atual
  const costas = olhar === 'costas'
  const verMao = marks.has('mao')
  const mao = costas ? { x: 571, y: 269, tx: 644, ty: 216 } : { x: 525, y: 269, tx: 368, ty: 216 }

  function virar(k: AulaExpSeta) {
    if (parado || fim) return
    decide({ ...play, setas: [...play.setas.slice(0, atual), k] })
  }

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area
        largura={retrato ? 640 : undefined}
        altura={retrato ? 580 : undefined}
        tema={T}
        label="O Dedé no cruzamento"
      >
        <div style={{ ...em(retrato ? -256 : 0, retrato ? 12 : 0, 1152, 552) }}>
          <svg
            aria-hidden="true"
            width="1152"
            height="552"
            viewBox="0 0 1152 552"
            style={{ ...em(0, 0), pointerEvents: 'none' }}
          >
            <rect x="0" y={RY - 56} width="1152" height="112" fill="#9aa6b8" />
            <rect x={CX - 56} y="0" width="112" height="552" fill="#9aa6b8" />
            <path
              d={`M0 ${RY} H${CX - 70} M${CX + 70} ${RY} H1152 M${CX} 0 V${RY - 70} M${CX} ${RY + 70} V552`}
              stroke="#fff"
              strokeWidth="5"
              strokeDasharray="22 18"
            />
            <ellipse cx={CX} cy={RY + 8} rx="62" ry="22" fill="rgba(15,26,51,.18)" />
            <SetaNoChao olhar={olhar} />
            {fim ? (
              <path
                d={costas ? `M${CX} ${RY} H${CX + 180}` : `M${CX} ${RY} H${CX - 180}`}
                stroke="#0f9a55"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray="4 16"
              />
            ) : null}
          </svg>
          <link rel="preload" as="image" href={DEDE_DE_COSTAS} />
          <img
            key={olhar}
            src={costas ? DEDE_DE_COSTAS : DEDE}
            loading="eager"
            alt={costas ? 'Dedé, de costas para nós' : 'Dedé, de frente para nós'}
            draggable={false}
            style={{
              ...em(CX - Math.floor(DW / 2), DTOP, DW, DH),
              objectFit: 'contain',
              zIndex: 6,
              pointerEvents: 'none',
            }}
          />
          {verMao ? (
            <>
              <span
                aria-hidden="true"
                className="rounded-full"
                style={{
                  ...em(mao.x, mao.y, 56, 56),
                  boxShadow: '0 0 0 6px #ffc02e, 0 0 0 10px rgba(255,192,46,.35)',
                  zIndex: 7,
                  animation: 'x2-pulsa .8s ease-in-out 3',
                }}
              />
              <span
                style={{
                  ...BALOO,
                  ...em(mao.tx, mao.ty, 140),
                  textAlign: 'center',
                  background: '#ffc02e',
                  color: COR.tinta,
                  borderRadius: 14,
                  padding: '4px 0',
                  fontSize: 24,
                  zIndex: 7,
                }}
              >
                direita dele
              </span>
            </>
          ) : null}
          <div
            style={{
              ...em(retrato ? 271 : 28, 22, 230),
              borderRadius: 24,
              background: '#fff',
              boxShadow: `0 0 0 3px ${T.edge}, 0 6px 0 3px ${T.edge}`,
              padding: '12px 14px',
              boxSizing: 'border-box',
              zIndex: 8,
            }}
          >
            <div style={{ ...BALOO, fontSize: 28, lineHeight: 1.05, color: T.deep }}>
              vira à direita DELE
            </div>
            <div className="flex" style={{ gap: 8, marginTop: 10 }}>
              {pedidos.map((_, k) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: os pedidos são fixos
                  key={k}
                  className="grid place-items-center rounded-full"
                  style={{
                    ...BALOO,
                    width: 40,
                    height: 40,
                    background:
                      k < feitos ? X2_COR.certo : k === atual ? X2_COR.ouroClaro : '#eef2f7',
                    color: k < feitos ? '#fff' : COR.tinta,
                    boxShadow: k === atual && !fim ? '0 0 0 3px #ffc02e' : undefined,
                    fontSize: 22,
                  }}
                >
                  {k + 1}
                </span>
              ))}
            </div>
          </div>
          {(['cima', 'esq', 'dir', 'baixo'] as const).map((k) => {
            const on = escolha === k
            const ruim = on && marks.has(`seta-${k}`)
            const ok = on && fim
            const [x, y] = POS[k]
            return (
              <button
                key={k}
                type="button"
                aria-label={NOME_SETA[k]}
                aria-pressed={on}
                disabled={parado}
                onClick={() => virar(k)}
                className="grid place-items-center border-0 p-0 active:translate-y-1"
                style={{
                  ...em(x, y, 110, 96),
                  borderRadius: 28,
                  background: ok ? X2_COR.certoClaro : ruim ? COR.vermelhoClaro : '#fff',
                  boxShadow: ok ? X2_ANEL_CERTO : ruim ? X2_ANEL_ERRADO : X2_ANEL_BRANCO,
                  zIndex: 8,
                  animation: ruim ? X2_TREME : undefined,
                }}
              >
                <Seta
                  d={X2_SETAS[k]}
                  cor={ok ? X2_COR.certoEscuro : ruim ? COR.vermelho : COR.tinta}
                  size={62}
                />
              </button>
            )
          })}
        </div>
      </X2Area>
    </div>
  )
}
