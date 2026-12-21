'use client'

import {
  REA_VISTAS,
  REA_VISTAS_MAXIMO,
  REA_VISTAS_NOME,
  type ReaVista,
  reaVistasFala,
  reaVistasMaisAlta,
  reaVistasTotal,
} from '@sistemazero/core/activity-games/explorador/y1'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, LacunaN1, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useTremeY1, Y1_BRILHA, Y1_PULA, Y1Estilos } from './y1-comum'

/**
 * Realizador · Aula 3 · As vistas das colunas (protótipo `R03-Vistas`; brinquedo novo, ideia do
 * E03). Três colunas de cubinhos num painel com 3 vistas fixas, por botões (“em 3D”, “de cima”,
 * “de frente”), sem câmera livre nem arrasto. De cima, só os 3 topos (tocar num topo explica que a
 * altura não aparece); de frente, tocar em cada coluna conta seus cubinhos (números e o selo da
 * altura). Momento 1: o registro “? + ? + ? =” se preenche com as alturas contadas e, com as 3, o
 * teclado pede o total. Momento 2: o teclado já pede o total. O que o servidor acende no material:
 * `cima` (a vista de cima e os topos piscam), `alta` (a coluna mais alta fica vermelha) e `cheias`
 * (os cubinhos tracejados que não existem); os outros erros mostram a vista de frente.
 *
 * As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

const TOPO = '#ffd666'
const FRENTE = '#7fb0ff'
const LADO = '#f8b4cf'
const INK = COR.tinta
/** O painel das vistas. */
const PX = 20
const PY = 72
const PW = 640
const PH = 470
/** O cubinho na vista de frente e o passo entre as colunas. */
const H = 56
const STEP = H + 40
/** O x da 1ª coluna e a linha da mesa. */
const FX = PX + (PW - 2 * STEP - H) / 2
const MESA = PY + PH - 36
/** O quadrado da vista de cima e a sua altura. */
const CG = 84
const CIMA_Y = PY + 190
/** Os botões das vistas e o registro. */
const BOTAO_X = 688
const REG_X = 688
const MARROM_MESA = '#a8743f'

type Cubo = readonly [number, number, number]

/** Os cubinhos das colunas em diagonal: a mais baixa na frente, a mais alta atrás. */
const colunasIso = (alturas: readonly number[]): Cubo[] =>
  alturas.flatMap((h, k) => Array.from({ length: h }, (_, z) => [2 * k, 4 - 2 * k, z] as const))

/** Os cubos em perspectiva isométrica: só as faces que não encostam em outro cubo. */
function Iso({ cubos, a, ox, oy }: Readonly<{ cubos: Cubo[]; a: number; ox: number; oy: number }>) {
  const c = a * 0.866
  const sv = a * 0.5
  const ocupado = new Set(cubos.map((q) => q.join()))
  const tem = (x: number, y: number, z: number) => ocupado.has([x, y, z].join())
  const P = (px: number, py: number, pz: number) =>
    `${(ox + (px - py) * c).toFixed(1)},${(oy + (px + py) * sv - pz * a).toFixed(1)}`
  const ordem = [...cubos].sort((p, q) => p[2] - q[2] || p[0] + p[1] - (q[0] + q[1]))
  const face = (chave: string, pontos: string, cor: string) => (
    <polygon
      key={chave}
      points={pontos}
      fill={cor}
      stroke={INK}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  )
  return (
    <>
      {ordem.flatMap(([x, y, z]) => [
        tem(x, y, z + 1)
          ? null
          : face(
              `t${x}-${y}-${z}`,
              `${P(x, y, z + 1)} ${P(x + 1, y, z + 1)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
              TOPO,
            ),
        tem(x, y + 1, z)
          ? null
          : face(
              `f${x}-${y}-${z}`,
              `${P(x, y + 1, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x, y + 1, z + 1)}`,
              FRENTE,
            ),
        tem(x + 1, y, z)
          ? null
          : face(
              `l${x}-${y}-${z}`,
              `${P(x + 1, y, z)} ${P(x + 1, y + 1, z)} ${P(x + 1, y + 1, z + 1)} ${P(x + 1, y, z + 1)}`,
              LADO,
            ),
      ])}
    </>
  )
}

export function ReaVistasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_vistas'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.parcelas
  const alturas = config.alturas
  const total = reaVistasTotal(config)
  const max = reaVistasMaisAlta(config)
  const passou = disabled && play.registro[0] != null
  const acertou = acertouQ1(marks, play, passou)
  const [topoAceso, acendeTopo] = useTremeY1(900)
  const contadas = acertou ? [0, 1, 2] : play.contadas
  const todas = contadas.length >= 3

  // A vista à mostra: o que o servidor acende manda; depois do acerto, de frente.
  const errou = marks.has('lacuna-0')
  const vista: ReaVista = marks.has('cima') ? 'cima' : errou || acertou ? 'frente' : play.vista
  const alta = marks.has('alta')
  const cheias = marks.has('cheias')

  const registroAberto = !m1 || todas
  const aberta = parado || acertou || !registroAberto ? null : abertaQ1(play.registro, 1, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 1) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, REA_VISTAS_MAXIMO)

  /** O número que o servidor marcou errado sai da lacuna (como no protótipo, ela limpa). */
  const registro = errou ? [null] : play.registro
  function ver(v: ReaVista) {
    if (parado || acertou) return
    onPlay({ ...play, registro, vista: v, viuFrente: play.viuFrente || v === 'frente' })
    onSay(reaVistasFala.vista(config, v, play.contadas.length))
  }
  function tocaTopo(k: number) {
    if (parado || acertou) return
    acendeTopo(`topo-${k}`)
    onSay(reaVistasFala.topo)
  }
  function tocaColuna(k: number) {
    if (parado || acertou || vista !== 'frente') return
    const novas = play.contadas.includes(k) ? play.contadas : [...play.contadas, k]
    onPlay({ ...play, registro, vista: 'frente', viuFrente: true, contadas: novas })
    if (m1 && novas.length === 3 && play.contadas.length < 3)
      return onSay(reaVistasFala.contadas(config))
    onSay(reaVistasFala.coluna(config, alturas[k] ?? 0))
  }

  const viu = play.viuFrente
  const passo = acertou
    ? (config.plano?.length ?? 3)
    : m1
      ? play.contadas.length >= 3
        ? 2
        : viu
          ? 1
          : 0
      : viu
        ? 1
        : 0
  const ok = acertou || confirmadaN1(play.registro, 0, marks)
  const parcelas = alturas.map((h, k) => (contadas.includes(k) ? String(h) : '?'))
  const contTxt = acertou
    ? ''
    : vista !== 'frente'
      ? 'Qual vista mostra a altura?'
      : m1 && contadas.length < 3
        ? `colunas contadas: ${contadas.length} de 3`
        : ''

  // A vista de frente: as colunas (botões), os números, os selos e os tracejados.
  const colX = (k: number) => FX + k * STEP
  const frenteW = 2 * STEP + H + 120
  const frenteH = 6 * H + 16
  const frenteLeft = FX - 60
  const frenteTop = MESA - 6 * H - 3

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
      <Y1Estilos />
      <div className="y1-anima">
        {/* O painel das vistas */}
        <div
          aria-hidden="true"
          style={{
            ...em(PX, PY, PW, PH),
            borderRadius: 28,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${tema.light}`,
            zIndex: 2,
          }}
        />
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(PX + 24, PY + 12),
            fontSize: 26,
            color: tema.deep,
            zIndex: 5,
          }}
        >
          {`Vista ${REA_VISTAS_NOME[vista]}`}
        </span>

        {vista === '3d' ? (
          <svg
            role="img"
            aria-label="As colunas em 3D"
            width="480"
            height="400"
            viewBox="0 0 480 400"
            style={{ ...em(PX + 80, PY + 52), zIndex: 4, animation: Y1_PULA }}
          >
            <Iso cubos={colunasIso(alturas)} a={50} ox={238} oy={230} />
            <path d="M18 384 H462" stroke={MARROM_MESA} strokeWidth="8" strokeLinecap="round" />
          </svg>
        ) : null}

        {vista === 'cima' ? (
          <>
            <svg
              aria-hidden="true"
              width={2 * STEP + CG + 6}
              height={CG + 6}
              viewBox={`0 0 ${2 * STEP + CG + 6} ${CG + 6}`}
              style={{ ...em(FX - 14, CIMA_Y), zIndex: 4, animation: Y1_PULA }}
            >
              {[0, 1, 2].map((k) => (
                <rect
                  key={k}
                  x={3 + k * STEP}
                  y="3"
                  width={CG}
                  height={CG}
                  fill={TOPO}
                  stroke={INK}
                  strokeWidth="3"
                />
              ))}
            </svg>
            {[0, 1, 2].map((k) => {
              const aceso = marks.has('cima') || topoAceso === `topo-${k}`
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={`Topo da coluna ${k + 1}`}
                  disabled={parado}
                  onClick={() => tocaTopo(k)}
                  className="border-0 p-0"
                  style={{
                    ...em(FX - 14 + k * STEP, CIMA_Y, CG + 6, CG + 6),
                    borderRadius: 6,
                    background: 'transparent',
                    boxShadow: aceso ? `0 0 0 6px ${COR.amarelo}` : 'none',
                    cursor: parado ? 'default' : 'pointer',
                    zIndex: 6,
                    animation: aceso ? Y1_BRILHA : undefined,
                  }}
                />
              )
            })}
          </>
        ) : null}

        {vista === 'frente' ? (
          <>
            <svg
              aria-hidden="true"
              width={frenteW}
              height={frenteH}
              viewBox={`0 0 ${frenteW} ${frenteH}`}
              style={{ ...em(frenteLeft, frenteTop), zIndex: 4, animation: Y1_PULA }}
            >
              {alturas.flatMap((h, k) =>
                Array.from({ length: h }, (_, z) => (
                  <rect
                    // biome-ignore lint/suspicious/noArrayIndexKey: os cubinhos de uma coluna são fixos
                    key={`${k}-${z}`}
                    x={60 + k * STEP + 3}
                    y={(6 - z - 1) * H + 3}
                    width={H}
                    height={H}
                    fill={FRENTE}
                    stroke={INK}
                    strokeWidth="3"
                  />
                )),
              )}
              <path
                d={`M6 ${6 * H + 9} H${frenteW - 6}`}
                stroke={MARROM_MESA}
                strokeWidth="8"
                strokeLinecap="round"
              />
            </svg>
            {alturas.map((h, k) => {
              const x = colX(k)
              const top = MESA - h * H
              const on = contadas.includes(k)
              const vermelha = alta && h === max
              const seloY = (cheias ? MESA - max * H : top) - 52
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: as 3 colunas são fixas
                <div key={k}>
                  {cheias && h < max
                    ? Array.from({ length: max - h }, (_, i) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: os tracejados são fixos
                          key={i}
                          aria-hidden="true"
                          data-fantasma={k}
                          style={{
                            ...em(x + 3, MESA - (h + i + 1) * H + 3, H, H),
                            boxSizing: 'border-box',
                            border: `4px dashed ${COR.vermelho}`,
                            borderRadius: 4,
                            background: 'rgba(207,63,54,.08)',
                            zIndex: 7,
                            animation: Y1_PULA,
                          }}
                        />
                      ))
                    : null}
                  <button
                    type="button"
                    aria-label={`Coluna ${k + 1}. Toque para contar.`}
                    aria-pressed={on}
                    disabled={parado}
                    onClick={() => tocaColuna(k)}
                    className={vermelha ? 'fg-wrong border-0 p-0' : 'border-0 p-0'}
                    style={{
                      ...em(x, top, H + 6, h * H + 6),
                      borderRadius: 8,
                      background: 'transparent',
                      boxShadow: vermelha
                        ? `0 0 0 5px ${COR.vermelho}`
                        : on
                          ? `0 0 0 4px ${COR.verde}`
                          : 'none',
                      cursor: parado ? 'default' : 'pointer',
                      zIndex: 6,
                    }}
                  />
                  {on
                    ? Array.from({ length: h }, (_, z) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: os números de uma coluna são fixos
                          key={z}
                          aria-hidden="true"
                          className="pointer-events-none grid place-items-center"
                          style={{
                            ...BALOO,
                            ...em(x + H / 2 + 3 - 20, MESA - z * H - H / 2 + 3 - 20, 40, 40),
                            borderRadius: '50%',
                            background: '#ffffff',
                            boxShadow: `0 0 0 3px ${COR.verde}`,
                            color: INK,
                            fontSize: 24,
                            zIndex: 8,
                            animation: Y1_PULA,
                            animationDelay: `${(z * 0.12).toFixed(2)}s`,
                          }}
                        >
                          {z + 1}
                        </span>
                      ))
                    : null}
                  {on || vermelha ? (
                    <span
                      data-selo={k}
                      aria-hidden="true"
                      className="pointer-events-none grid place-items-center"
                      style={{
                        ...BALOO,
                        ...em(x + H / 2 + 3 - 32, seloY, 64, 44),
                        borderRadius: 14,
                        background: vermelha ? COR.vermelho : COR.verde,
                        color: '#ffffff',
                        fontSize: 30,
                        zIndex: 8,
                        animation: Y1_PULA,
                      }}
                    >
                      {h}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </>
        ) : null}

        {/* Os botões das vistas */}
        {REA_VISTAS.map((v, i) => {
          const on = vista === v
          const tinta = v === '3d' ? '#ffffff' : v === 'cima' ? TOPO : FRENTE
          const brilha = m1 && passo === 0 && !acertou && v === 'frente'
          return (
            <button
              key={v}
              type="button"
              aria-label={`Ver ${REA_VISTAS_NOME[v]}`}
              aria-pressed={on}
              disabled={parado}
              onClick={() => ver(v)}
              className="flex items-center justify-center border-0 p-0 active:translate-y-1"
              style={{
                ...BALOO,
                ...em(BOTAO_X + i * 152, 80, 146, 64),
                gap: 8,
                borderRadius: 22,
                background: on ? tema.main : '#ffffff',
                color: on ? '#ffffff' : tema.deep,
                boxShadow: on
                  ? `0 7px 0 ${tema.step}`
                  : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                fontSize: 22,
                whiteSpace: 'nowrap',
                cursor: parado ? 'default' : 'pointer',
                zIndex: 8,
                animation: brilha ? Y1_BRILHA : undefined,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 7,
                  background: tinta,
                  boxShadow: `inset 0 0 0 3px ${INK}`,
                }}
              />
              {REA_VISTAS_NOME[v]}
            </button>
          )
        })}

        {/* O registro */}
        <span
          style={{
            ...NUNITO,
            ...em(REG_X, 172),
            fontSize: 18,
            color: tema.deep,
            zIndex: 6,
          }}
        >
          {m1 ? 'Registro' : 'Quantos cubinhos há?'}
        </span>
        <span
          role="status"
          aria-label="Registro"
          style={{
            ...BALOO,
            ...em(REG_X, 196),
            height: 70,
            fontSize: 40,
            lineHeight: '70px',
            color: INK,
            whiteSpace: 'nowrap',
            zIndex: 6,
          }}
        >
          {m1 ? `${parcelas.join(' + ')} =` : 'total ='}
        </span>
        {registroAberto || acertou ? (
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={2}
            max={REA_VISTAS_MAXIMO}
            valor={acertou ? total : play.registro[0]}
            errada={errou}
            certa={ok}
            tema={tema}
            left={934}
            top={196}
            disabled={parado || aberta !== 0}
            rotulo="Total de cubinhos"
          />
        ) : null}
        <span
          aria-live="polite"
          style={{
            ...NUNITO,
            ...em(REG_X, 292, 150),
            fontSize: 19,
            lineHeight: 1.3,
            color: COR.cinzaTexto,
            zIndex: 6,
          }}
        >
          {contTxt}
        </span>
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={280}
        escala={0.88}
      />
    </QuadroAula>
  )
}
