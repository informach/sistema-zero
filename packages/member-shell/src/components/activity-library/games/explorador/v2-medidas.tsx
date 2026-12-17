'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_MEDIDAS_ACHADOS,
  exploradorMedidasFecha,
} from '@sistemazero/core/activity-games/explorador/v2'
import { cn } from '../../../../lib/cn'
import { useRetratoI2 } from './i2-comum'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import {
  AcaoV,
  BALOO,
  CartasV,
  COR_V,
  type em,
  FichaAchado,
  maiuscula,
  NUNITO,
  noPalco,
  Palco,
  PorqueNoPalco,
  palavra,
  Rotulo,
  SvgPagina,
  TINTA,
  VERDE,
} from './v2-comum'

/**
 * V05 · Medidas que não brigam (protótipos `V05-Medidas` e `V05-Medidas-celular`).
 * - Objeto (contraexemplo): a mesa de 120 cm e a placa do Dedé (“números diferentes, um dos dois
 *   errou”). Depois da placa, as caixas de peças de 10 e de 15 enchem as duas trilhas (tocar na
 *   caixa põe a próxima peça encostada; tocar na última a tira). Com as duas cheias, o porquê.
 * - Desenho (inventar): a mesa como reta de 0 a 120; cada carta desenha as peças daquela medida.
 *   Duas peças diferentes que medem a mesa certinho fecham a rodada.
 * - Brinquedo do cartão: a porta com 8 palmos do Dedé; “Palmo do pai” cobre dois de cada vez.
 * No celular a mesa, a reta e a porta ficam em pé.
 */

const TRILHA = [
  { nome: 'amarela', cor: COR_V.amarelo, borda: COR_V.amareloEscuro },
  { nome: 'azul', cor: COR_V.azul, borda: COR_V.azulEscuro },
] as const
const MAD = ['#d9a066', '#8a5a2b'] as const

type Props = ExploradorGameProps<'medidas'> & { retrato: boolean }

export function MedidasJogo(props: ExploradorGameProps<'medidas'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.stage === 'objeto' ? (
        <Mesa {...props} retrato={retrato} />
      ) : config.stage === 'desenho' ? (
        <Reta {...props} retrato={retrato} />
      ) : (
        <Porta {...props} retrato={retrato} />
      )}
    </div>
  )
}

/** A mão aberta (o palmo), desenho do protótipo, no canto (x, y) com o tamanho s. */
function Mao({
  x,
  y,
  s,
  cor = '#f3c9a0',
  borda = '#7a5a2b',
}: Readonly<{ x: number; y: number; s: number; cor?: string; borda?: string }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${(s / 24).toFixed(3)})`}>
      <path
        d="M7 21 C4.5 18 4 14 5 11 L5 6.5 C5 5 7.4 5 7.4 6.5 L7.4 11 L7.6 4 C7.6 2.4 10 2.4 10 4 L10 10.5 L10.4 3 C10.4 1.4 12.8 1.4 12.8 3 L12.8 10.5 L13.4 4.6 C13.4 3 15.8 3 15.8 4.6 L15.6 12.5 L17.6 10 C18.6 8.8 20.6 10 19.6 11.4 L16 17.4 C14.8 19.6 13.4 21 11 21 Z"
        fill={cor}
        stroke={borda}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </g>
  )
}

function MaoSvg({ s, cor, borda }: Readonly<{ s: number; cor?: string; borda?: string }>) {
  return (
    <svg
      width={s}
      height={s}
      viewBox={`0 0 ${s} ${s}`}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <Mao x={0} y={0} s={s} cor={cor} borda={borda} />
    </svg>
  )
}

/** Uma peça desenhada (na trilha ou na reta); a que passa da mesa fica vermelha e pisca. */
function Peca({
  at,
  txt,
  cor,
  borda,
  passa,
  fs,
}: Readonly<{
  at: ReturnType<typeof em>
  txt: string
  cor: string
  borda: string
  passa: boolean
  fs: number
}>) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid place-items-center', passa && 'animate-pulse')}
      style={{
        ...at,
        boxSizing: 'border-box',
        borderRadius: 5,
        background: passa ? COR_V.passa : cor,
        boxShadow: `inset 0 0 0 3px ${passa ? COR_V.ruim : borda}`,
        fontFamily: BALOO,
        fontWeight: 800,
        fontSize: fs,
        color: TINTA,
      }}
    >
      {txt}
    </span>
  )
}

// ── Objeto: a mesa e as duas trilhas ──

type Caixa = readonly [number, number, number, number]
const L1: Record<'largo' | 'emPe', { cont: Caixa[]; caixa: Caixa[]; porque: number }> = {
  largo: {
    cont: [
      [40, 214, 116, 70],
      [40, 304, 116, 70],
    ],
    caixa: [
      [180, 470, 340, 88],
      [560, 470, 340, 88],
    ],
    porque: 300,
  },
  emPe: {
    cont: [
      [200, 254, 170, 56],
      [200, 318, 170, 56],
    ],
    caixa: [
      [200, 392, 170, 72],
      [200, 476, 170, 72],
    ],
    porque: 306,
  },
}
const NADA: Caixa = [0, 0, 0, 0]

function MesaDesenho({ retrato, mesa }: Readonly<{ retrato: boolean; mesa: number }>) {
  const marcas = Array.from({ length: Math.floor(mesa / 10) + 1 }, (_, i) => i * 10)
  if (!retrato) {
    const k = 840 / mesa
    return (
      <SvgPagina retrato={false}>
        <rect x={190} y={388} width={26} height={54} rx={4} fill={MAD[1]} />
        <rect x={938} y={388} width={26} height={54} rx={4} fill={MAD[1]} />
        <rect
          x={170}
          y={196}
          width={860}
          height={196}
          rx={14}
          fill={MAD[0]}
          stroke={MAD[1]}
          strokeWidth={4}
        />
        {[214, 304].map((y) => (
          <rect
            key={y}
            x={180}
            y={y}
            width={840}
            height={70}
            rx={6}
            fill="#f3dcb8"
            stroke="#b98a5a"
            strokeWidth={2}
            strokeDasharray="8 6"
          />
        ))}
        <path
          d={marcas.map((c) => `M${180 + c * k} 380 V392`).join(' ')}
          stroke="#5c3a17"
          strokeWidth={2}
        />
        <path d="M1020 186 V404" stroke={TINTA} strokeWidth={4} strokeDasharray="10 7" />
        <text
          x={180}
          y={428}
          textAnchor="middle"
          fontFamily={BALOO}
          fontWeight={800}
          fontSize={24}
          fill={TINTA}
        >
          0
        </text>
        <text
          x={1020}
          y={428}
          textAnchor="middle"
          fontFamily={BALOO}
          fontWeight={800}
          fontSize={24}
          fill={TINTA}
        >
          {mesa} cm
        </text>
      </SvgPagina>
    )
  }
  const k = 480 / mesa
  return (
    <SvgPagina retrato>
      <rect
        x={20}
        y={152}
        width={172}
        height={500}
        rx={12}
        fill={MAD[0]}
        stroke={MAD[1]}
        strokeWidth={3}
      />
      {[32, 112].map((x) => (
        <rect
          key={x}
          x={x}
          y={164}
          width={68}
          height={480}
          rx={5}
          fill="#f3dcb8"
          stroke="#b98a5a"
          strokeWidth={2}
          strokeDasharray="7 5"
        />
      ))}
      <path
        d={marcas.map((c) => `M20 ${644 - c * k} h8`).join(' ')}
        stroke="#5c3a17"
        strokeWidth={2}
      />
      <path d="M14 164 H198" stroke={TINTA} strokeWidth={3} strokeDasharray="8 6" />
      <text x={200} y={170} fontFamily={BALOO} fontWeight={800} fontSize={17} fill={TINTA}>
        {mesa} cm
      </text>
      <text x={200} y={650} fontFamily={BALOO} fontWeight={800} fontSize={17} fill={TINTA}>
        0
      </text>
    </SvgPagina>
  )
}

function Mesa({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const L = retrato ? L1.emPe : L1.largo
  const mesa = config.mesa ?? 120
  const pecas = config.pecas ?? [10, 15]
  const trilhas = play.trilhas ?? [0, 0]
  const liberado = play.veredito != null
  const cheias = trilhas.every((n, i) => n * (pecas[i] ?? 1) === mesa)
  const decide = onDecide ?? onPlay
  const k = retrato ? 480 / mesa : 840 / mesa

  function porPeca(i: number) {
    if (disabled) return
    if (!liberado) {
      onSay('Primeiro responda: o que o Dedé diz vale sempre?')
      return
    }
    if (cheias) {
      onSay('Agora escolha o porquê.')
      return
    }
    const tam = pecas[i] ?? 1
    const n = trilhas[i] ?? 0
    if (n * tam > mesa) {
      onSay('Passou da mesa: tire a última.')
      return
    }
    const novo = n + 1
    const next = trilhas.map((m, j) => (j === i ? novo : m))
    if (novo * tam > mesa) {
      decide({ ...play, trilhas: next })
      return
    }
    if (novo * tam === mesa) {
      const outro = 1 - i
      if ((next[outro] ?? 0) * (pecas[outro] ?? 1) === mesa) {
        decide({ ...play, trilhas: next })
        return
      }
      onPlay({ ...play, trilhas: next })
      onSay(`${novo} peças de ${tam} chegaram ao fim da mesa. Agora a outra trilha.`)
      return
    }
    onPlay({ ...play, trilhas: next })
  }
  function tirar(i: number) {
    const n = trilhas[i] ?? 0
    if (disabled || !n) return
    if (cheias) {
      onSay('Agora escolha o porquê.')
      return
    }
    onPlay({ ...play, trilhas: trilhas.map((m, j) => (j === i ? n - 1 : m)) })
    onSay(`Tirou a última ${TRILHA[i]?.nome ?? ''}. Agora são ${n - 1}.`)
  }

  const desenhos = trilhas.flatMap((n, i) => {
    const tam = pecas[i] ?? 1
    const visual = TRILHA[i] ?? TRILHA[0]
    return Array.from({ length: n }, (_, p) => {
      const ini = p * tam
      const R = retrato
        ? { x: i === 0 ? 32 : 112, y: 644 - (ini + tam) * k, w: 68, h: tam * k }
        : { x: 180 + ini * k, y: i === 0 ? 214 : 304, w: tam * k, h: 70 }
      return { i, p, n, R, tam, visual, passa: (p + 1) * tam > mesa }
    })
  })
  const solto = liberado && !cheias

  return (
    <Palco retrato={retrato}>
      {retrato ? (
        <Rotulo at={P(200, 182)} largura={172} tamanho={18}>
          Dedé: {mesa / (pecas[0] ?? 1)} de {pecas[0]}
          <br />
          Debinha: {mesa / (pecas[1] ?? 1)} de {pecas[1]}
        </Rotulo>
      ) : (
        <Rotulo at={P(60, 124)} tamanho={28}>
          Dedé: {mesa / (pecas[0] ?? 1)} peças de {pecas[0]}. Debinha: {mesa / (pecas[1] ?? 1)}{' '}
          peças de {pecas[1]}.
        </Rotulo>
      )}
      <MesaDesenho retrato={retrato} mesa={mesa} />
      {desenhos.map((d) => (
        <Peca
          key={`${d.i}-${d.p}`}
          at={P(d.R.x, d.R.y, d.R.w, d.R.h)}
          txt={String(d.tam)}
          cor={d.visual.cor}
          borda={d.visual.borda}
          passa={d.passa}
          fs={retrato ? 15 : 22}
        />
      ))}
      {solto
        ? desenhos
            .filter((d) => d.p === d.n - 1)
            .map((d) => {
              const hh = Math.max(56, d.R.h)
              return (
                <button
                  key={`tirar-${d.i}`}
                  type="button"
                  aria-label={`Última peça ${d.visual.nome}: toque para tirar`}
                  disabled={disabled}
                  onClick={() => tirar(d.i)}
                  style={{
                    ...P(d.R.x, d.R.y + d.R.h / 2 - hh / 2, d.R.w, hh),
                    zIndex: 22,
                    border: 0,
                    padding: 0,
                    borderRadius: 8,
                    background: 'transparent',
                    boxShadow: 'inset 0 0 0 3px rgba(15,26,51,.35)',
                  }}
                />
              )
            })
        : null}
      {trilhas.map((n, i) => {
        const visual = TRILHA[i] ?? TRILHA[0]
        const [bx, by, bw, bh] = L.cont[i] ?? NADA
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as duas trilhas, fixas
            key={i}
            aria-label={`${n} peças de ${pecas[i]}`}
            role="img"
            style={{
              ...P(bx, by, bw, bh),
              boxSizing: 'border-box',
              borderRadius: 16,
              background: '#fff',
              boxShadow: `0 0 0 3px ${visual.borda}`,
              display: 'flex',
              fontFamily: BALOO,
              fontWeight: 800,
              color: VERDE.texto,
              ...(retrato
                ? { alignItems: 'center', gap: 8, padding: '0 10px' }
                : {
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderLeft: `14px solid ${visual.cor}`,
                  }),
            }}
          >
            {retrato ? (
              <>
                <span
                  style={{
                    flex: 'none',
                    width: 36,
                    height: 26,
                    borderRadius: 5,
                    background: visual.cor,
                    boxShadow: `inset 0 0 0 2px ${visual.borda}`,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 14,
                    color: TINTA,
                  }}
                >
                  {pecas[i]}
                </span>
                <b style={{ fontSize: 30, lineHeight: 1 }}>{n}</b>
                <span style={{ fontSize: 16 }}>peças</span>
              </>
            ) : (
              <>
                <b style={{ fontSize: 34, lineHeight: 1 }}>{n}</b>
                <span style={{ fontSize: 15, lineHeight: 1.1 }}>peças de {pecas[i]}</span>
              </>
            )}
          </span>
        )
      })}
      {solto
        ? pecas.map((tam, i) => {
            const visual = TRILHA[i] ?? TRILHA[0]
            const [bx, by, bw, bh] = L.caixa[i] ?? NADA
            return (
              <button
                key={tam}
                type="button"
                aria-label={`Caixa de peças de ${tam} centímetros: toque para pôr uma peça`}
                disabled={disabled}
                onClick={() => porPeca(i)}
                className="flex items-center transition active:translate-y-1"
                style={{
                  ...P(bx, by, bw, bh),
                  zIndex: 20,
                  border: 0,
                  borderRadius: retrato ? 20 : 24,
                  background: '#fff',
                  boxShadow: `0 0 0 3px ${VERDE.linha}, 0 ${retrato ? 6 : 7}px 0 3px ${VERDE.linha}`,
                  justifyContent: retrato ? 'flex-start' : 'center',
                  gap: retrato ? 10 : 14,
                  padding: retrato ? '0 12px' : 0,
                  textAlign: 'left',
                  fontFamily: BALOO,
                  fontWeight: 800,
                  fontSize: retrato ? 19 : 26,
                  lineHeight: 1.05,
                  color: VERDE.texto,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    flex: 'none',
                    width: retrato ? 40 : tam * 4,
                    height: retrato ? 30 : 34,
                    borderRadius: 6,
                    background: visual.cor,
                    boxShadow: `inset 0 0 0 3px ${visual.borda}`,
                  }}
                />
                {retrato ? (
                  <span>
                    Peça de
                    <br />
                    {tam} cm
                  </span>
                ) : (
                  `Peças de ${tam} cm`
                )}
              </button>
            )
          })
        : null}
      {!liberado && config.placa ? (
        <div style={{ ...(retrato ? P(16, 500, 358) : P(48, 466, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={(veredito) => {
              if (veredito === 'certo') {
                decide({ ...play, veredito })
                return
              }
              onPlay({ ...play, veredito })
              onSay('Vamos medir. Toque nas caixas para pôr as peças na mesa.')
            }}
          />
        </div>
      ) : null}
      <PorqueNoPalco
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        onEscolher={(porque) => decide({ ...play, porque })}
        topo={L.porque}
        retrato={retrato}
      />
    </Palco>
  )
}

// ── Desenho: inventar a peça que mede a mesa ──

function RetaDesenho({ retrato, mesa }: Readonly<{ retrato: boolean; mesa: number }>) {
  const marcas = Array.from({ length: Math.floor(mesa / 10) + 1 }, (_, i) => i * 10)
  if (!retrato) {
    const x0 = 150
    const k = 840 / mesa
    const y = 306
    const fim = x0 + mesa * k
    return (
      <SvgPagina retrato={false}>
        <rect
          x={x0}
          y={214}
          width={mesa * k}
          height={14}
          rx={4}
          fill={MAD[0]}
          stroke={MAD[1]}
          strokeWidth={2}
        />
        <text
          x={fim + 12}
          y={228}
          fontFamily={NUNITO}
          fontWeight={900}
          fontSize={20}
          fill={COR_V.cinza}
        >
          mesa: {mesa} cm
        </text>
        <path d={`M${x0} ${y} H${fim}`} stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
        <path
          d={`M${fim} ${y} H${x0 + (mesa + 20) * k}`}
          stroke="#9aa6bd"
          strokeWidth={4}
          strokeDasharray="10 8"
        />
        {marcas.map((c) => {
          const big = c === 0 || c === mesa
          return (
            <g key={c}>
              <path
                d={`M${x0 + c * k} ${y - 12} V${y + 12}`}
                stroke={TINTA}
                strokeWidth={big ? 4 : 3}
              />
              <text
                x={x0 + c * k}
                y={y + 40}
                textAnchor="middle"
                fontFamily={BALOO}
                fontWeight={800}
                fontSize={big ? 26 : 20}
                fill={big ? VERDE.main : TINTA}
              >
                {c}
              </text>
            </g>
          )
        })}
        <path d={`M${fim} 200 V${y + 14}`} stroke={TINTA} strokeWidth={3} strokeDasharray="8 6" />
      </SvgPagina>
    )
  }
  const x = 64
  const y0 = 470
  const k = 300 / mesa
  const Y = (c: number) => y0 - c * k
  return (
    <SvgPagina retrato>
      <path d={`M${x} ${Y(0)} V${Y(mesa)}`} stroke={TINTA} strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M${x} ${Y(mesa)} V${Y(mesa + 20)}`}
        stroke="#9aa6bd"
        strokeWidth={3}
        strokeDasharray="7 6"
      />
      {marcas.map((c) => {
        const big = c % 20 === 0
        const ponta = c === 0 || c === mesa
        return (
          <g key={c}>
            <path
              d={`M${x - (big ? 9 : 5)} ${Y(c)} H${x + 5}`}
              stroke={TINTA}
              strokeWidth={big ? 3 : 2}
            />
            {big ? (
              <text
                x={x - 14}
                y={Y(c) + 6}
                textAnchor="end"
                fontFamily={BALOO}
                fontWeight={800}
                fontSize={ponta ? 18 : 15}
                fill={ponta ? VERDE.main : TINTA}
              >
                {c}
              </text>
            ) : null}
          </g>
        )
      })}
      <path d={`M30 ${Y(mesa)} H140`} stroke={TINTA} strokeWidth={3} strokeDasharray="7 5" />
    </SvgPagina>
  )
}

function Reta({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const mesa = config.mesa ?? 120
  const achados = (play.achados ?? []).map(Number)
  const n = play.escolha ?? null
  const decide = onDecide ?? onPlay

  function escolher(carta: number) {
    if (disabled) return
    if (!exploradorMedidasFecha(mesa, carta)) {
      decide({ ...play, escolha: carta })
      return
    }
    if (achados.includes(carta)) {
      onPlay({ ...play, escolha: carta })
      onSay('Essa você já achou.')
      return
    }
    const next = [...(play.achados ?? []), String(carta)]
    if (next.length >= EXPLORADOR_MEDIDAS_ACHADOS) {
      decide({ ...play, escolha: carta, achados: next })
      return
    }
    onPlay({ ...play, escolha: carta, achados: next })
    onSay(`Peça de ${carta}: ${mesa / carta} peças. Ache outra peça que também dê certo.`)
  }

  const k = retrato ? 300 / mesa : 840 / mesa
  const pecas = n
    ? Array.from({ length: Math.ceil(mesa / n) }, (_, i) => {
        const ini = i * n
        const passa = (i + 1) * n > mesa
        const R = retrato
          ? { x: 74, y: 470 - (ini + n) * k, w: 60, h: n * k }
          : { x: 150 + ini * k, y: 240, w: n * k, h: 60 }
        return { i, R, passa }
      })
    : []
  const chip = retrato
    ? (i: number) => P(150, 266 + i * 62, 220, 52)
    : (i: number) => P(270 + i * 306, 378, 290, 52)

  return (
    <Palco retrato={retrato}>
      {retrato ? (
        <>
          <Rotulo at={P(150, 116)} largura={222} tamanho={19}>
            Invente uma peça que meça a mesa certinho, sem sobrar.
          </Rotulo>
          <Rotulo at={P(150, 192)} tamanho={16} nunito cor={COR_V.cinza}>
            A mesa mede {mesa} cm.
          </Rotulo>
          <Rotulo at={P(150, 236)} tamanho={17} nunito>
            Achados:
          </Rotulo>
        </>
      ) : (
        <>
          <Rotulo at={P(60, 124)} tamanho={28}>
            Invente uma peça que meça a mesa certinho, sem sobrar.
          </Rotulo>
          <Rotulo at={P(150, 384)} tamanho={22} nunito>
            Achados:
          </Rotulo>
        </>
      )}
      <RetaDesenho retrato={retrato} mesa={mesa} />
      {pecas.map(({ i, R, passa }) => (
        <Peca
          key={i}
          at={P(R.x, R.y, R.w, R.h)}
          txt={String(n)}
          cor={i % 2 ? COR_V.verdeMeio : COR_V.verdeClaro}
          borda={COR_V.verdeMain}
          passa={passa}
          fs={retrato ? 15 : 22}
        />
      ))}
      {achados.map((a, i) => (
        <FichaAchado key={a} at={chip(i)} tamanho={retrato ? 18 : 22}>
          Peça de {a}: {mesa / a} peças
        </FichaAchado>
      ))}
      <CartasV
        options={config.options ?? []}
        disabled={disabled}
        onPick={escolher}
        tom={(carta) => {
          const on = carta === n
          if (on && (!exploradorMedidasFecha(mesa, carta) || marks.has(`carta-${carta}`)))
            return 'ruim'
          if (on) return 'ok'
          return achados.includes(carta) ? 'achou' : 'nada'
        }}
        {...(retrato
          ? { at: P(20, 486), w: 110, h: 72, fs: 36, gap: 10, colunas: 3 }
          : { at: P(150, 452), w: 150, h: 100, fs: 50, gap: 18 })}
      />
    </Palco>
  )
}

// ── Brinquedo do cartão: os palmos do pai cobrem a porta ──

function Porta({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const { palmos, vezes } = config.porta ?? { palmos: 8, vezes: 2 }
  const total = palmos / vezes
  const pai = play.pai ?? 0
  const D = retrato ? { x: 130, y: 140, w: 100, h: 440 } : { x: 460, y: 160, w: 160, h: 456 }
  const dx = retrato ? 70 : 380
  const dw = retrato ? 54 : 70
  const px = retrato ? 238 : 630
  const pw = retrato ? 92 : 100
  const pal = D.h / palmos
  const pode = pai < total

  function cobrir() {
    if (disabled || !pode) return
    const agora = pai + 1
    onPlay({ ...play, pai: agora })
    if (agora === total)
      onSay(
        `${maiuscula(palavra(vezes))} do Dedé = um do pai. ${palmos} viram ${total}. Volte ao cartão e escolha.`,
      )
    else
      onSay(
        `${agora} ${agora === 1 ? 'palmo do pai cobre' : 'palmos do pai cobrem'} ${agora * vezes} do Dedé.`,
      )
  }

  return (
    <Palco retrato={retrato}>
      <span
        aria-hidden="true"
        style={{
          ...P(D.x, D.y, D.w, D.h),
          boxSizing: 'border-box',
          borderRadius: '10px 10px 0 0',
          background: '#b87a45',
          boxShadow: 'inset 0 0 0 4px #6e431d',
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...P(D.x + D.w - 26, D.y + D.h / 2, 14, 14),
          borderRadius: '50%',
          background: COR_V.amarelo,
          boxShadow: '0 0 0 2px #6e431d',
        }}
      />
      {Array.from({ length: palmos }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os palmos fixos da porta
          key={i}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...P(dx, D.y + D.h - (i + 1) * pal + 1, dw, pal - 2),
            boxSizing: 'border-box',
            borderRadius: 6,
            background: i % 2 ? '#fde7c8' : '#f8d3a6',
            boxShadow: 'inset 0 0 0 2px #7a5a2b',
          }}
        >
          <MaoSvg s={retrato ? 26 : 34} />
        </span>
      ))}
      {Array.from({ length: pai }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: os palmos do pai, em ordem
          key={i}
          aria-hidden="true"
          className="flex flex-col items-center justify-center"
          style={{
            ...P(px, D.y + D.h - (i + 1) * vezes * pal + 1, pw, vezes * pal - 2),
            boxSizing: 'border-box',
            borderRadius: 8,
            background: '#bfe3cf',
            boxShadow: `inset 0 0 0 3px ${VERDE.main}`,
            fontFamily: BALOO,
            fontWeight: 800,
            fontSize: retrato ? 20 : 26,
            color: VERDE.texto,
          }}
        >
          <MaoSvg s={retrato ? 40 : 56} cor="#e8b48a" borda="#5c3a17" />
          {i + 1}
        </span>
      ))}
      <Rotulo at={retrato ? P(66, 112) : P(380, 128)} tamanho={retrato ? 16 : 20} nunito>
        Dedé
      </Rotulo>
      <Rotulo at={retrato ? P(244, 112) : P(640, 128)} tamanho={retrato ? 16 : 20} nunito>
        pai
      </Rotulo>
      {retrato ? (
        <Rotulo at={P(266, 600)} tamanho={24} vivo>
          Pai: {pai}
        </Rotulo>
      ) : (
        <>
          <Rotulo at={P(800, 150)} largura={350} tamanho={26}>
            A porta mede {palmos} palmos do Dedé.
          </Rotulo>
          <Rotulo at={P(800, 250)} tamanho={28} vivo>
            Palmos do pai: {pai}
          </Rotulo>
        </>
      )}
      {pode ? (
        <AcaoV
          label="Palmo do pai"
          primario
          disabled={disabled}
          onClick={cobrir}
          tamanho={retrato ? 20 : 22}
          at={retrato ? P(24, 590, 230, 60) : P(800, 320, 300, 68)}
        />
      ) : null}
    </Palco>
  )
}

// ── A figura do cartão (R3) ──

export function MedidasCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'medidas'> }>) {
  const [ref, retrato] = useRetratoI2()
  const porta = config.porta
  if (!porta) return null
  const { palmos, vezes } = porta
  const q = `A porta mede ${palmos} palmos do Dedé. O palmo do pai é o dobro do palmo do Dedé. Quantos palmos do pai mede a porta?`
  const aria = `${q} Desenho: a porta com ${palmos} palmos pequenos marcados e um palmo grande ao lado.`
  const desenho = (
    px: number,
    py: number,
    pw: number,
    ph: number,
    mx: number,
    mw: number,
    gx: number,
  ) => {
    const pal = ph / palmos
    const big = pal * vezes
    return (
      <g>
        <rect
          x={px}
          y={py}
          width={pw}
          height={ph}
          rx={6}
          fill="#b87a45"
          stroke="#6e431d"
          strokeWidth={3}
        />
        <circle
          cx={px + pw - 12}
          cy={py + ph / 2}
          r={5}
          fill={COR_V.amarelo}
          stroke="#6e431d"
          strokeWidth={2}
        />
        {Array.from({ length: palmos }, (_, i) => {
          const y = py + i * pal
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: os palmos fixos da porta
            <g key={i}>
              <rect
                x={mx}
                y={y + 1}
                width={mw}
                height={pal - 2}
                rx={3}
                fill={i % 2 ? '#fde7c8' : '#f8d3a6'}
                stroke="#7a5a2b"
                strokeWidth={1.5}
              />
              <Mao x={mx + (mw - pal + 2) / 2} y={y + 1} s={pal - 2} />
            </g>
          )
        })}
        <rect
          x={gx}
          y={py + ph - big}
          width={mw + 8}
          height={big}
          rx={5}
          fill="#bfe3cf"
          stroke={COR_V.verdeMain}
          strokeWidth={2.5}
        />
        <Mao
          x={gx + (mw + 8 - big + 4) / 2}
          y={py + ph - big + 2}
          s={big - 4}
          cor="#e8b48a"
          borda="#5c3a17"
        />
      </g>
    )
  }
  const linha = (x: number, y: number, fs: number, txt: string) => (
    <text
      key={txt}
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={TINTA}
    >
      {txt}
    </text>
  )
  const legenda = (
    x: number,
    y: number,
    fs: number,
    txt: string,
    anchor: 'middle' | 'end' | 'start',
  ) => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={COR_V.cinza}
    >
      {txt}
    </text>
  )
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={aria}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill="#f2f8f4" />
          {linha(171, 22, 16, `A porta mede ${palmos} palmos do Dedé.`)}
          {linha(171, 42, 16, 'O palmo do pai é o dobro do palmo')}
          {linha(171, 62, 16, 'do Dedé. Quantos palmos do pai')}
          {linha(171, 82, 16, 'mede a porta?')}
          {desenho(150, 92, 54, 120, 108, 36, 222)}
          {legenda(126, 228, 12, 'Dedé', 'middle')}
          {legenda(244, 228, 12, 'pai', 'middle')}
        </svg>
      ) : (
        <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill="#f2f8f4" />
          {linha(
            552,
            38,
            24,
            `A porta mede ${palmos} palmos do Dedé. O palmo do pai é o dobro do palmo do Dedé.`,
          )}
          {linha(552, 70, 24, 'Quantos palmos do pai mede a porta?')}
          {desenho(520, 86, 110, 168, 466, 46, 650)}
          {legenda(420, 176, 20, 'palmos do Dedé', 'end')}
          {legenda(716, 220, 20, 'palmo do pai', 'start')}
        </svg>
      )}
    </div>
  )
}
