'use client'

import {
  visTabelaCasa,
  visTabelaCertos,
  visTabelaDaSoma,
  visTabelaFaces,
  visTabelaFala,
  visTabelaLado,
  visTabelaMaximos,
  visTabelaNomes,
  visTabelaSemCara,
  visTabelaSomaDe,
  visTabelaTotal,
} from '@sistemazero/core/activity-games/explorador/w4'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, LacunaN1, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Visionário · Aula 20 · A tabela das moedas (protótipo `V20-Moeda`; base A04, a tabela dos
 * pares). Momento 1, moedas: a tabela 2 × 2 (1ª moeda × 2ª moeda); tocar numa face da 1ª preenche
 * a linha, tocar numa casa põe só aquele par; coroa-coroa entra com o X “sem cara”. Com a tabela
 * cheia, o registro “2 × 2 = ☐” e “4 − 1 = ☐”; o painel mostra a chance de ao menos uma cara
 * (?/? → ?/4 → 3/4) e, no acerto, os 3 casos com cara se numeram. Momento 2, dados: a tabela 6 × 6;
 * tocar num número do 1º dado preenche a linha com as somas. Cheia, a pessoa marca as casas da
 * soma (outra soma treme, com a conta) e digita o b de “1/☐”. O que o servidor acende no material:
 * `contas-todas` e `contas` (o número de casas, ou de casas com cara, de cada linha), `sem-cara`
 * (o X pisca) e `soma` (as casas marcadas piscam). Tudo por toque: não há arrasto.
 *
 * As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 *
 * Com `eventos` (só nas moedas, o Realizador 45): os nomes e as saídas do dia a dia (“1º cliente”,
 * “Pix”, “cartão”) no lugar das moedas; cada saída vira uma ficha dourada com a inicial, e “sem
 * cara” vira “sem <1ª saída>”. Sem o campo, a tela de sempre.
 */

/** A geometria de cada tabela: moedas e dados. */
const G = {
  moedas: { x0: 32, top: 80, sw: 128, hh: 64, cw: 150, ch: 104, gap: 8 },
  dados: { x0: 20, top: 78, sw: 70, hh: 52, cw: 76, ch: 60, gap: 6 },
} as const
/** A linha do registro das moedas (abaixo da tabela). */
const REG_Y = 398
const OURO = '#ffc02e'
const OURO_ESCURO = '#b98100'
const MARROM = '#5c3d00'

function Estilos() {
  return (
    <style>{`@keyframes w4-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes w4-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
@media (prefers-reduced-motion: reduce){.w4-anima,.w4-anima *{animation:none !important}}`}</style>
  )
}
const PULSA = 'w4-pulsa .6s ease-in-out 3'
const APARECE = 'w4-aparece .3s ease both'

/**
 * Uma moeda (cara com rosto, coroa com coroa) no quadro 24 × 24, escalada para `s`. Com `letra`
 * (as saídas do dia a dia, `eventos`), a ficha dourada mostra a inicial no lugar do desenho.
 */
function Moeda({
  face,
  letra,
  x = 0,
  y = 0,
  s = 24,
}: Readonly<{ face: string; letra?: string; x?: number; y?: number; s?: number }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${(s / 24).toFixed(4)})`}>
      <circle cx="12" cy="12" r="10.6" fill={OURO} stroke={OURO_ESCURO} strokeWidth="1.6" />
      <circle
        cx="12"
        cy="12"
        r="8.4"
        fill="none"
        stroke={OURO_ESCURO}
        strokeWidth=".8"
        strokeOpacity=".6"
      />
      {letra !== undefined ? (
        <text
          x="12"
          y="16.4"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill={MARROM}
          fontFamily="var(--font-nunito, Nunito), var(--font-sans, sans-serif)"
        >
          {letra}
        </text>
      ) : face === 'cara' ? (
        <>
          <circle cx="9" cy="10.5" r="1.4" fill={MARROM} />
          <circle cx="15" cy="10.5" r="1.4" fill={MARROM} />
          <path
            d="M8 14.6 Q12 18.4 16 14.6"
            stroke={MARROM}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        </>
      ) : (
        <path
          d="M6.6 16 L7 8.6 L10 11.8 L12 7.4 L14 11.8 L17 8.6 L17.4 16 Z"
          fill={MARROM}
          strokeLinejoin="round"
        />
      )}
    </g>
  )
}

const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[12, 12]],
  2: [
    [7, 7],
    [17, 17],
  ],
  3: [
    [7, 7],
    [12, 12],
    [17, 17],
  ],
  4: [
    [7, 7],
    [17, 7],
    [7, 17],
    [17, 17],
  ],
  5: [
    [7, 7],
    [17, 7],
    [12, 12],
    [7, 17],
    [17, 17],
  ],
  6: [
    [7, 6.5],
    [17, 6.5],
    [7, 12],
    [17, 12],
    [7, 17.5],
    [17, 17.5],
  ],
}

/** A face de um dado com `n` pontos. */
function Dado({ n, s }: Readonly<{ n: number; s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="4.5"
        fill="#ffffff"
        stroke={COR.tinta}
        strokeWidth="1.6"
      />
      {(PIPS[n] ?? []).map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill={COR.tinta} />
      ))}
    </svg>
  )
}

/** O que treme por um instante quando a tela recusa um toque (a casa repetida, a outra soma). */
function useTreme(ms = 450) {
  const [treme, setTreme] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (k: number) => {
    if (timer.current) clearTimeout(timer.current)
    setTreme(k)
    timer.current = setTimeout(() => setTreme(null), ms)
  }
  return [treme, tremer] as const
}

export function VisTabelaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_tabela_casos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const moedas = config.objeto === 'moedas'
  /** As saídas e os nomes: as faces das moedas, ou os do dia a dia (`eventos`). */
  const faces = visTabelaFaces(config)
  const nomes = visTabelaNomes(config)
  const dia = config.eventos !== undefined
  const alvo = dia ? (faces[0] ?? '') : 'cara'
  const letra = (face: string) => (dia ? face.charAt(0).toUpperCase() : undefined)
  const g = G[config.objeto]
  const lado = visTabelaLado(config)
  const total = visTabelaTotal(config)
  const daSoma = visTabelaDaSoma(config)
  const soma = config.soma ?? 7
  const certos = visTabelaCertos(config)
  const maximos = visTabelaMaximos(config)
  const casas = new Set(play.casas)
  const marcadas = new Set(play.marcadas)
  const cheia = play.casas.length >= total
  const marcou = !moedas && cheia && play.marcadas.length >= daSoma.length
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const [ultimo, setUltimo] = useState<number | null>(null)
  const [treme, tremer] = useTreme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)

  /** O registro abre com a tabela cheia (moedas) ou com as casas da soma marcadas (dados). */
  const registroAberto = moedas ? cheia : marcou
  const aberta =
    parado || acertou || !registroAberto ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 1)

  const x = (j: number) => g.x0 + g.sw + g.gap + j * (g.cw + g.gap)
  const y = (i: number) => g.top + g.hh + g.gap + i * (g.ch + g.gap)
  const linhas = Array.from({ length: lado }, (_, i) => i)

  function marca(lista: readonly (readonly [number, number])[]) {
    const fim = lista.at(-1)
    if (!fim) return
    const novas = lista.map(([i, j]) => visTabelaCasa(config, i, j))
    const depois = [...play.casas, ...novas]
    setUltimo(visTabelaCasa(config, fim[0], fim[1]))
    onPlay({ ...play, casas: depois })
    if (depois.length >= total) return onSay(visTabelaFala.pronta(config))
    if (moedas && lista.some(([i, j]) => visTabelaSemCara(config, i, j)))
      return onSay(visTabelaFala.semAlvo(config))
    if (lista.length > 1) return onSay(visTabelaFala.linha(config, fim[0], total - depois.length))
    onSay(visTabelaFala.casa(config, fim[0], fim[1]))
  }
  function tocaCasa(i: number, j: number) {
    if (parado || acertou) return
    const k = visTabelaCasa(config, i, j)
    if (!moedas && cheia && !marcou) {
      if (visTabelaSomaDe(i, j) !== soma) {
        onSay(visTabelaFala.outraSoma(config, i, j))
        return tremer(k)
      }
      if (marcadas.has(k)) {
        onSay(visTabelaFala.jaMarcada)
        return tremer(k)
      }
      const depois = [...play.marcadas, k]
      setUltimo(k)
      onPlay({ ...play, marcadas: depois })
      onSay(
        depois.length >= daSoma.length
          ? visTabelaFala.marcadas(config)
          : visTabelaFala.marcou(config, i, j, depois.length),
      )
      return
    }
    if (cheia) return onSay(visTabelaFala.teclado(aberta !== null))
    if (casas.has(k)) {
      onSay(visTabelaFala.repetida)
      return tremer(k)
    }
    marca([[i, j]])
  }
  function tocaLinha(i: number) {
    if (parado || acertou) return
    if (!moedas && cheia && !marcou) return onSay(visTabelaFala.marcar(config))
    if (cheia) return onSay(visTabelaFala.teclado(true))
    const falta = linhas
      .map((j) => [i, j] as const)
      .filter(([a, b]) => !casas.has(visTabelaCasa(config, a, b)))
    if (!falta.length) return onSay(visTabelaFala.linhaCheia)
    marca(falta)
  }

  const passo = acertou ? 3 : moedas ? (ok(0) ? 1 : 0) : marcou ? 2 : cheia ? 1 : 0
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const lacuna = (i: number, left: number, top: number, caixas: number, rotulo: string) => (
    <LacunaN1
      teclado={teclado}
      alvo={`lacuna-${i}`}
      caixas={caixas}
      max={maximos[i] ?? 1}
      valor={valor(i)}
      errada={marks.has(`lacuna-${i}`)}
      certa={ok(i)}
      tema={tema}
      left={left}
      top={top}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
    />
  )

  // O que acende no material: os números de cada linha, o X, as casas da soma.
  const contas = moedas
    ? marks.has('contas-todas')
      ? 'todas'
      : marks.has('contas')
        ? 'cara'
        : null
    : null
  const piscaX = marks.has('sem-cara')
  const piscaSoma = marks.has('soma')
  // Contar: no acerto, os casos com cara se numeram.
  const numeros = new Map<number, number>()
  if (moedas && acertou)
    for (const i of linhas)
      for (const j of linhas)
        if (!visTabelaSemCara(config, i, j))
          numeros.set(visTabelaCasa(config, i, j), numeros.size + 1)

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
      <Estilos />
      <div className="w4-anima">
        {/* O canto: as duas entradas da tabela */}
        <div
          aria-hidden="true"
          className="flex flex-col justify-center"
          style={{
            ...NUNITO,
            ...em(g.x0, g.top, g.sw, g.hh),
            fontSize: 15,
            lineHeight: moedas ? 1.2 : 1.15,
            color: tema.deep,
          }}
        >
          <span style={{ alignSelf: 'flex-end' }}>{moedas ? `${nomes[1]} →` : '2º →'}</span>
          <span>{moedas ? `${nomes[0]} ↓` : '1º ↓'}</span>
        </div>

        {/* As colunas: as faces da 2ª moeda, ou o 2º dado */}
        {linhas.map((j) =>
          moedas ? (
            <div
              key={j}
              role="img"
              aria-label={`${nomes[1]}: ${faces[j]}`}
              className="flex items-center justify-center"
              style={{
                ...em(x(j), g.top, g.cw, g.hh),
                gap: 8,
                borderRadius: '18px 18px 8px 8px',
                background: tema.light,
              }}
            >
              <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
                <Moeda face={faces[j] ?? 'cara'} letra={letra(faces[j] ?? '')} />
              </svg>
              <span style={{ ...BALOO, fontSize: 22, color: tema.deep }}>{faces[j]}</span>
            </div>
          ) : (
            <div
              key={j}
              role="img"
              aria-label={`2º dado: ${j + 1}`}
              className="grid place-items-center"
              style={{
                ...em(x(j), g.top, g.cw, g.hh),
                borderRadius: '14px 14px 6px 6px',
                background: tema.light,
              }}
            >
              <Dado n={j + 1} s={38} />
            </div>
          ),
        )}

        {/* As linhas: a face da 1ª moeda, ou o 1º dado; e as casas */}
        {linhas.map((i) => {
          const linhaCheia = linhas.every((j) => casas.has(visTabelaCasa(config, i, j)))
          const face = faces[i] ?? 'cara'
          return (
            <div key={i}>
              <button
                type="button"
                aria-label={
                  !moedas
                    ? `1º dado: ${i + 1}. Preencher a linha`
                    : dia
                      ? `${nomes[0]}: ${face}. Testar os do ${nomes[1]}`
                      : `1ª moeda: ${face}. Testar as faces da 2ª`
                }
                disabled={parado}
                onClick={() => tocaLinha(i)}
                className="flex flex-col items-center justify-center border-0 p-0 active:translate-y-1"
                style={{
                  ...em(g.x0, y(i), g.sw, g.ch),
                  gap: 2,
                  borderRadius: moedas ? '18px 8px 8px 18px' : '14px 6px 6px 14px',
                  background: linhaCheia ? tema.bg : '#ffffff',
                  boxShadow: `0 0 0 3px ${tema.edge}, 0 ${moedas ? 5 : 4}px 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 5,
                }}
              >
                {moedas ? (
                  <>
                    <svg width="52" height="52" viewBox="0 0 24 24" aria-hidden="true">
                      <Moeda face={face} letra={letra(face)} />
                    </svg>
                    <span style={{ ...BALOO, fontSize: 20, color: tema.deep }}>{face}</span>
                  </>
                ) : (
                  <Dado n={i + 1} s={42} />
                )}
              </button>
              {linhas.map((j) => {
                const k = visTabelaCasa(config, i, j)
                const on = casas.has(k)
                const sem = visTabelaSemCara(config, i, j)
                const sete = marcadas.has(k)
                const anel = sete
                  ? '0 0 0 4px #e0a100'
                  : ultimo === k
                    ? `0 0 0 4px ${OURO}`
                    : sem && on
                      ? '0 0 0 3px #e9a39d'
                      : on
                        ? `0 0 0 3px ${tema.edge}`
                        : `inset 0 0 0 3px ${COR.borda}`
                const fundo = sete
                  ? '#ffe28a'
                  : sem && on
                    ? COR.vermelhoClaro
                    : on
                      ? tema.board
                      : '#ffffff'
                const pisca = (sem && on && piscaX) || (sete && piscaSoma)
                const outra = moedas ? (faces[j] ?? 'cara') : ''
                return (
                  <button
                    key={j}
                    type="button"
                    aria-label={
                      !moedas
                        ? `${i + 1} e ${j + 1}`
                        : dia
                          ? `${face} no ${nomes[0]}, ${outra} no ${nomes[1]}`
                          : `${face} na 1ª, ${outra} na 2ª`
                    }
                    aria-pressed={moedas || !cheia ? on : sete}
                    data-casa={k}
                    disabled={parado}
                    onClick={() => tocaCasa(i, j)}
                    className={cn(
                      'grid place-items-center border-0 p-0',
                      treme === k && 'fg-wrong',
                    )}
                    style={{
                      ...em(x(j), y(i), g.cw, g.ch),
                      borderRadius: moedas ? 12 : 10,
                      background: fundo,
                      boxShadow: anel,
                      cursor: parado ? 'default' : 'pointer',
                      zIndex: 4,
                      animation: pisca ? PULSA : undefined,
                    }}
                  >
                    {moedas && on ? (
                      <svg
                        width="112"
                        height="56"
                        viewBox="0 0 52 26"
                        aria-hidden="true"
                        style={{ opacity: sem ? 0.45 : 1, animation: APARECE }}
                      >
                        <Moeda face={face} letra={letra(face)} x={0} y={1} />
                        <Moeda face={outra} letra={letra(outra)} x={27} y={1} />
                      </svg>
                    ) : null}
                    {moedas && sem && on ? (
                      <>
                        <svg
                          width={g.cw}
                          height={g.ch}
                          viewBox={`0 0 ${g.cw} ${g.ch}`}
                          aria-hidden="true"
                          className="absolute"
                          style={{ left: 0, top: 0 }}
                        >
                          <path
                            d={`M30 18 L${g.cw - 30} ${g.ch - 18} M${g.cw - 30} 18 L30 ${g.ch - 18}`}
                            stroke={COR.vermelho}
                            strokeWidth="8"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span
                          className="absolute text-center"
                          style={{
                            ...NUNITO,
                            left: 0,
                            right: 0,
                            bottom: 4,
                            fontSize: 15,
                            color: '#a8222e',
                          }}
                        >
                          sem {alvo}
                        </span>
                      </>
                    ) : null}
                    {!moedas && on ? (
                      <span style={{ ...BALOO, fontSize: 30, color: sete ? MARROM : COR.tinta }}>
                        {visTabelaSomaDe(i, j)}
                      </span>
                    ) : null}
                  </button>
                )
              })}
              {contas ? (
                <span
                  aria-hidden="true"
                  data-conta={i}
                  className="pointer-events-none absolute grid place-items-center"
                  style={{
                    ...BALOO,
                    ...em(x(lado) + 2, y(i) + (g.ch - 48) / 2, 48, 48),
                    borderRadius: '50%',
                    background: OURO,
                    color: COR.tinta,
                    fontSize: 28,
                    zIndex: 6,
                    animation: `w4-pulsa .6s ease-in-out ${(i * 0.25).toFixed(2)}s 2`,
                  }}
                >
                  {contas === 'todas'
                    ? lado
                    : linhas.filter((j) => !visTabelaSemCara(config, i, j)).length}
                </span>
              ) : null}
            </div>
          )
        })}
        {[...numeros].map(([k, n]) => {
          const i = Math.floor(k / lado)
          const j = k % lado
          return (
            <span
              key={k}
              aria-hidden="true"
              data-numero={n}
              className="pointer-events-none absolute grid place-items-center"
              style={{
                ...BALOO,
                ...em(x(j) + 6, y(i) + 6, 34, 34),
                borderRadius: '50%',
                background: tema.main,
                color: '#ffffff',
                fontSize: 20,
                zIndex: 8,
                animation: `w4-aparece .3s ease both ${((n - 1) * 0.2).toFixed(2)}s`,
              }}
            >
              {n}
            </span>
          )
        })}
      </div>

      {moedas ? (
        <>
          {/* O registro: todos os casos e os que têm cara */}
          <span
            className="absolute"
            style={{
              ...NUNITO,
              left: 32,
              top: REG_Y - 4,
              fontSize: 18,
              color: tema.deep,
              zIndex: 6,
            }}
          >
            Registro
          </span>
          <span
            aria-hidden="true"
            className="absolute whitespace-nowrap"
            style={{
              ...BALOO,
              left: 126,
              top: REG_Y + 10,
              fontSize: 40,
              lineHeight: '50px',
              color: COR.tinta,
              zIndex: 6,
            }}
          >
            {`${lado} × ${lado} =`}
          </span>
          {lacuna(0, 268, REG_Y, 1, 'Todos os casos')}
          <span
            aria-hidden="true"
            className="absolute whitespace-nowrap"
            style={{
              ...BALOO,
              left: 376,
              top: REG_Y + 10,
              fontSize: 40,
              lineHeight: '50px',
              color: ok(0) ? COR.tinta : '#9aa6bb',
              zIndex: 6,
            }}
          >
            {`${total} − 1 =`}
          </span>
          {lacuna(1, 518, REG_Y, 1, `Casos com ${alvo}`)}

          {/* A chance de ao menos uma cara */}
          <div
            role="group"
            aria-label={dia ? `A chance de ao menos um ${alvo}` : 'A chance de ao menos uma cara'}
            style={{
              ...em(548, 84, 290, 250),
              boxSizing: 'border-box',
              padding: '16px 20px',
              borderRadius: 26,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${tema.light}`,
              zIndex: 5,
            }}
          >
            <span
              style={{
                ...NUNITO,
                display: 'block',
                fontSize: 19,
                lineHeight: 1.25,
                color: tema.deep,
              }}
            >
              a chance de
              <br />
              {dia ? `ao menos um ${alvo}` : 'ao menos uma cara'}
            </span>
            <div
              aria-live="polite"
              className="flex items-center justify-center"
              style={{ ...BALOO, marginTop: 18, gap: 14, color: COR.tinta }}
            >
              <span style={{ fontSize: 76, color: ok(1) ? tema.deep : '#c3ccda' }}>
                {ok(1) ? certos[1] : '?'}
              </span>
              <span style={{ fontSize: 60, color: '#9aa6bb' }}>/</span>
              <span style={{ fontSize: 76, color: ok(0) ? tema.deep : '#c3ccda' }}>
                {ok(0) ? certos[0] : '?'}
              </span>
            </div>
            <span
              className="block text-center"
              style={{
                ...NUNITO,
                marginTop: 14,
                fontWeight: 800,
                fontSize: 17,
                color: COR.cinzaTexto,
              }}
            >
              {ok(1)
                ? `${certos[1]} casos com ${alvo}, de ${certos[0]}`
                : ok(0)
                  ? `casos com ${alvo}, de ${certos[0]}`
                  : `casos com ${alvo}, de todos`}
            </span>
          </div>
        </>
      ) : (
        <>
          {/* O painel: os pares na tabela, depois as casas da soma */}
          <div
            role="group"
            aria-label={cheia ? `Casas com soma ${soma}` : 'Pares na tabela'}
            style={{
              ...em(624, 84, 212, 172),
              boxSizing: 'border-box',
              padding: '14px 16px',
              borderRadius: 24,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${tema.light}`,
              zIndex: 5,
            }}
          >
            <span
              style={{
                ...NUNITO,
                display: 'block',
                fontSize: 18,
                lineHeight: 1.25,
                color: tema.deep,
              }}
            >
              {cheia ? `casas com soma ${soma}` : 'pares na tabela'}
            </span>
            <span
              aria-live="polite"
              style={{
                ...BALOO,
                display: 'block',
                marginTop: 10,
                fontSize: 52,
                lineHeight: 1.1,
                color: COR.tinta,
                whiteSpace: 'nowrap',
              }}
            >
              {`${cheia ? play.marcadas.length : play.casas.length} de ${total}`}
            </span>
          </div>
          {marcou || acertou ? (
            <>
              <span
                className="absolute"
                style={{
                  ...NUNITO,
                  ...em(624, 280, 212),
                  fontSize: 18,
                  lineHeight: 1.25,
                  color: tema.deep,
                  zIndex: 6,
                }}
              >
                {`chance da soma ${soma}`}
              </span>
              <span
                aria-hidden="true"
                className="absolute"
                style={{
                  ...BALOO,
                  left: 624,
                  top: 326,
                  fontSize: 44,
                  lineHeight: '70px',
                  color: COR.tinta,
                  zIndex: 6,
                }}
              >
                1 /
              </span>
              {lacuna(0, 698, 326, 2, `Chance da soma ${soma}: 1 em`)}
            </>
          ) : null}
        </>
      )}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={150}
      />
    </QuadroAula>
  )
}
