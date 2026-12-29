'use client'

import {
  type TABELA_MOLDURAS,
  type TABELA_SIMBOLOS,
  tabelaCasa,
  tabelaContas,
  tabelaFalaPronta,
} from '@sistemazero/core/activity-games/explorador/k2'
import { useState } from 'react'
import {
  K2_APAGADO,
  K2_TINTA,
  K2Estilos,
  LacunaK2,
  RotuloK2,
  TextoK2,
  Treme,
  useAviso,
  useRegistroK2,
} from './k2-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 9 · A tabela dos pares (protótipo `C09-Tabela`; base E07). Linhas = símbolos, colunas =
 * molduras; a casa do X com cadeado é o par proibido. Tocar no símbolo enche a linha (pula o
 * proibido); tocar numa casa põe só aquele par. Com a tabela cheia, o registro das `contas`:
 * todos os pares (“2 × 5 = ☐☐”) e os que podem (“10 − 1 = ☐☐”), ou só os que podem.
 * O porquê acende no material: o número de casas de cada linha (`contas-todas`), o número de pares
 * permitidos de cada linha (`contas`), o X que pisca (`proibido`).
 *
 * Opções do Realizador (desligadas por padrão): a 6ª moldura, o pentágono (R18: casas mais
 * estreitas, 100 × 84, e o registro abaixo da 3ª linha); o 5º símbolo, o raio (R30: linhas mais
 * baixas, 68); e a tabela sem par proibido (`proibido: null`, R30): o registro “5 × 3 = ☐☐” vai à
 * direita da tabela, com “cada símbolo com cada moldura” (protótipo `R30-Tabela`).
 */

type Simbolo = (typeof TABELA_SIMBOLOS)[number]
type Moldura = (typeof TABELA_MOLDURAS)[number]

const SIMBOLO: Readonly<Record<Simbolo, { d: string; f: string; s: string; nome: string }>> = {
  estrela: {
    d: 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z',
    f: '#ffc02e',
    s: '#b98100',
    nome: 'estrela',
  },
  lua: {
    d: 'M15 2.5a9.5 9.5 0 1 0 6.5 15.5A7.8 7.8 0 0 1 15 2.5z',
    f: '#7b5cf0',
    s: '#4b22c9',
    nome: 'lua',
  },
  coracao: {
    d: 'M12 21s-8.5-5.3-8.5-11.2A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8.5 2.5C20.5 15.7 12 21 12 21z',
    f: '#f0525f',
    s: '#a8222e',
    nome: 'coração',
  },
  gota: {
    d: 'M12 2.5s-7 8-7 12.7a7 7 0 0 0 14 0C19 10.5 12 2.5 12 2.5z',
    f: '#2a9fd8',
    s: '#14628a',
    nome: 'gota',
  },
  raio: {
    d: 'M13.5 2 L4.5 13.5 H11 L9.5 22 L19.5 9.5 H13 Z',
    f: '#ff8a3d',
    s: '#c95f17',
    nome: 'raio',
  },
}
/** A moldura: o nome e onde o símbolo cabe dentro dela (centro e tamanho, na caixa de 60). */
const MOLDURA: Readonly<Record<Moldura, { nome: string; cx: number; cy: number; t: number }>> = {
  circulo: { nome: 'círculo', cx: 30, cy: 30, t: 31 },
  quadrado: { nome: 'quadrado', cx: 30, cy: 30, t: 33 },
  triangulo: { nome: 'triângulo', cx: 30, cy: 37, t: 23 },
  losango: { nome: 'losango', cx: 30, cy: 30, t: 26 },
  hexagono: { nome: 'hexágono', cx: 30, cy: 30, t: 30 },
  pentagono: { nome: 'pentágono', cx: 30, cy: 33, t: 26 },
}

function FormaMoldura({ m, cor, w }: Readonly<{ m: Moldura; cor: string; w: number }>) {
  const comum = { fill: '#fff', stroke: cor, strokeWidth: w, strokeLinejoin: 'round' as const }
  if (m === 'circulo') return <circle cx="30" cy="30" r="25" {...comum} />
  if (m === 'quadrado') return <rect x="6" y="6" width="48" height="48" rx="5" {...comum} />
  if (m === 'triangulo') return <path d="M30 4 L56 53 H4 Z" {...comum} />
  if (m === 'losango') return <path d="M30 3 L57 30 L30 57 L3 30 Z" {...comum} />
  if (m === 'pentagono') return <path d="M30 4 L56 23 L46 55 H14 L4 23 Z" {...comum} />
  return <path d="M30 4 L53 17 V43 L30 56 L7 43 V17 Z" {...comum} />
}

function FormaSimbolo({ s }: Readonly<{ s: Simbolo }>) {
  const { d, f, s: borda } = SIMBOLO[s]
  return <path d={d} fill={f} stroke={borda} strokeWidth="1.3" strokeLinejoin="round" />
}

/** O par (moldura com o símbolo dentro), na caixa de 60. */
function Par({ s, m, cor }: Readonly<{ s: Simbolo; m: Moldura; cor: string }>) {
  const { cx, cy, t } = MOLDURA[m]
  return (
    <>
      <FormaMoldura m={m} cor={cor} w={4} />
      <g transform={`translate(${cx - t / 2} ${cy - t / 2}) scale(${t / 24})`}>
        <FormaSimbolo s={s} />
      </g>
    </>
  )
}

/** A geometria da tabela (coordenadas do quadro). */
const G = { x0: 32, top: 80, cw: 110, sw: 104, hh: 64, gap: 8 } as const
/**
 * A geometria de cada tabela: 5 símbolos (R30) têm linhas de 68 e o cabeçalho de 56; 6 molduras
 * (R18), casas de 100 × 84; as outras, como sempre (100 de altura com 2 símbolos; 80 com mais).
 */
function geometria(simbolos: number, molduras: number, embaixo = false) {
  // 5 símbolos com o registro embaixo (o Inventor 14, 5 × 4 com um proibido): linhas de 56 e
  // cabeçalho de 48, para o registro caber no quadro (com 68, ele passava da borda de baixo).
  if (simbolos > 4 && embaixo) return { ...G, top: 78, hh: 48, ch: 56, gap: 6 }
  // 5 símbolos e 5 molduras (o Visionário 12): casas de 88 de largura, para a última coluna (e o
  // número que acende ao lado dela) não chegar ao registro da direita, em 676.
  if (simbolos > 4 && molduras > 4) return { ...G, top: 78, hh: 56, ch: 68, cw: 88 }
  if (simbolos > 4) return { ...G, top: 78, hh: 56, ch: 68 }
  if (molduras > 5) return { ...G, cw: 100, ch: 84 }
  return { ...G, ch: simbolos <= 2 ? 100 : 80 }
}
/** O registro da direita, na tabela sem proibido (R30). */
const REG_X = 580

export function TabelaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_tabela'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { simbolos, molduras, contas } = config
  const semProibido = !config.proibido
  /** O registro vai embaixo da tabela (momento 1 ou duas contas com um proibido). */
  const embaixo = !semProibido && (config.momento === 1 || contas.length > 1)
  const g = geometria(simbolos.length, molduras.length, embaixo)
  const { ch } = g
  const { todas, permitidos } = tabelaContas(config)
  const [pi, pj] = config.proibido ?? [-1, -1]
  const casas = new Set(play.casas)
  const cheia = play.casas.length >= permitidos
  const registro = play.registro
  const [ultimo, setUltimo] = useState<number | null>(null)
  const [treme, setTreme] = useAviso<number>(450)

  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado,
    onSay,
    onDigitou: (i, valor) =>
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) }),
    aberta: (feita) => {
      if (!cheia) return null
      const i = contas.findIndex((_, k) => !feita(k))
      return i < 0 ? null : i
    },
  })
  const ultima = contas.length - 1
  const comTodos = contas.includes('todos')
  const passo = reg.feita(ultima)
    ? 2
    : comTodos && !semProibido
      ? reg.feita(0)
        ? 1
        : 0
      : cheia
        ? 1
        : 0
  /** Contar: os pares permitidos se numeram quando a rodada termina com o registro certo. */
  const numerar = config.momento === 1 && disabled && reg.feita(ultima)

  const x = (j: number) => g.x0 + g.sw + g.gap + j * (g.cw + g.gap)
  const y = (i: number) => g.top + g.hh + g.gap + i * (ch + g.gap)
  /** O registro de baixo: 34 abaixo da última linha (394 na tabela 2 × 5). */
  const REG_Y = y(simbolos.length - 1) + ch + 34
  const proibido = (i: number, j: number) => i === pi && j === pj

  function marca(lista: readonly (readonly [number, number])[]) {
    const novas = lista.map(([i, j]) => tabelaCasa(config, i, j))
    const casasDepois = [...play.casas, ...novas]
    const ultimaCasa = lista.at(-1)
    if (!ultimaCasa) return
    const [i, j] = ultimaCasa
    setUltimo(tabelaCasa(config, i, j))
    onPlay({ ...play, casas: casasDepois })
    if (casasDepois.length >= permitidos) {
      onSay(tabelaFalaPronta(config))
      return
    }
    const s = SIMBOLO[simbolos[i] ?? 'estrela'].nome
    const nomeS = s.charAt(0).toUpperCase() + s.slice(1)
    onSay(
      lista.length > 1
        ? `${nomeS} com cada moldura. Agora outro símbolo.`
        : `${nomeS} no ${MOLDURA[molduras[j] ?? 'circulo'].nome}.`,
    )
  }
  function tocaCasa(i: number, j: number) {
    if (parado) return
    const k = tabelaCasa(config, i, j)
    if (proibido(i, j)) {
      onSay('Esse par é proibido. Ele não entra.')
      setTreme(k)
      return
    }
    if (casas.has(k)) {
      onSay('Esse par já está na tabela.')
      setTreme(k)
      return
    }
    marca([[i, j]])
  }
  function tocaLinha(i: number) {
    if (parado) return
    const falta = molduras
      .map((_, j) => [i, j] as const)
      .filter(([a, b]) => !proibido(a, b) && !casas.has(tabelaCasa(config, a, b)))
    if (!falta.length) {
      onSay('Essa linha já está completa.')
      return
    }
    marca(falta)
  }

  const badge = marks.has('contas-todas') ? 'todas' : marks.has('contas') ? 'permitidos' : null
  const piscaX = marks.has('proibido')
  const pz = Math.min(ch - 16, 66)
  const numeros = new Map<number, number>()
  if (numerar)
    for (const [i] of simbolos.entries())
      for (const [j] of molduras.entries())
        if (!proibido(i, j)) numeros.set(tabelaCasa(config, i, j), numeros.size + 1)

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K2Estilos />
      {molduras.map((m, j) => (
        <div
          key={m}
          role="img"
          aria-label={`Moldura ${MOLDURA[m].nome}`}
          className="grid place-items-center"
          style={{
            ...em(x(j), g.top, g.cw, g.hh),
            borderRadius: '18px 18px 8px 8px',
            background: tema.light,
          }}
        >
          <svg width="48" height="48" viewBox="0 0 60 60" aria-hidden="true">
            <FormaMoldura m={m} cor={tema.deep} w={5} />
          </svg>
        </div>
      ))}
      {simbolos.map((s, i) => {
        const linhaCheia = molduras.every(
          (_, j) => proibido(i, j) || casas.has(tabelaCasa(config, i, j)),
        )
        const t = Math.min(60, ch - 16)
        return (
          <div key={s}>
            <button
              type="button"
              aria-label={`Símbolo ${SIMBOLO[s].nome}: testar cada moldura`}
              disabled={parado}
              onClick={() => tocaLinha(i)}
              className="grid place-items-center border-0 p-0"
              style={{
                ...em(g.x0, y(i), g.sw, ch),
                borderRadius: '18px 8px 8px 18px',
                background: linhaCheia ? '#d9efe4' : '#fff',
                boxShadow: `0 0 0 3px ${tema.edge}, 0 5px 0 3px ${tema.edge}`,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 5,
              }}
            >
              <svg width={t} height={t} viewBox="0 0 24 24" aria-hidden="true">
                <FormaSimbolo s={s} />
              </svg>
            </button>
            {molduras.map((m, j) => {
              const k = tabelaCasa(config, i, j)
              const on = casas.has(k)
              const ehProibido = proibido(i, j)
              const anel =
                ultimo === k
                  ? '0 0 0 4px #ffc02e'
                  : ehProibido
                    ? '0 0 0 3px #e9a39d'
                    : on
                      ? '0 0 0 3px #9cd1b5'
                      : 'inset 0 0 0 3px #d6deea'
              const nome = `${SIMBOLO[s].nome} no ${MOLDURA[m].nome}`
              return (
                <Treme key={m} on={treme === k}>
                  <button
                    type="button"
                    aria-label={ehProibido ? `Par proibido: ${nome}` : nome}
                    aria-pressed={ehProibido ? undefined : on}
                    disabled={parado}
                    onClick={() => tocaCasa(i, j)}
                    className="grid place-items-center border-0 p-0"
                    style={{
                      ...em(x(j), y(i), g.cw, ch),
                      borderRadius: 12,
                      background: ehProibido ? '#fde8e6' : on ? '#f2faf6' : '#fff',
                      boxShadow: anel,
                      cursor: parado ? 'default' : 'pointer',
                      zIndex: 4,
                      animation: ehProibido && piscaX ? 'k2-pulsa .6s ease-in-out 3' : undefined,
                    }}
                  >
                    {ehProibido ? (
                      <svg
                        width={g.cw - 8}
                        height={ch - 8}
                        viewBox={`0 0 ${g.cw - 8} ${ch - 8}`}
                        aria-hidden="true"
                      >
                        <g
                          opacity=".45"
                          transform={`translate(${(g.cw - 8 - pz) / 2} ${(ch - 8 - pz) / 2}) scale(${pz / 60})`}
                        >
                          <Par s={s} m={m} cor={tema.deep} />
                        </g>
                        <path
                          d={`M16 12 L${g.cw - 24} ${ch - 20} M${g.cw - 24} 12 L16 ${ch - 20}`}
                          stroke={COR.vermelho}
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                        <g transform={`translate(${g.cw - 40} ${ch - 42})`}>
                          <rect
                            x="2"
                            y="12"
                            width="26"
                            height="20"
                            rx="4"
                            fill="#ffc02e"
                            stroke={K2_TINTA}
                            strokeWidth="2.5"
                          />
                          <path
                            d="M8 12 V8 a7 7 0 0 1 14 0 V12"
                            stroke={K2_TINTA}
                            strokeWidth="3"
                            fill="none"
                          />
                        </g>
                      </svg>
                    ) : on ? (
                      <svg
                        width={pz}
                        height={pz}
                        viewBox="0 0 60 60"
                        aria-hidden="true"
                        style={{ animation: 'k2-aparece .3s ease both' }}
                      >
                        <Par s={s} m={m} cor={tema.deep} />
                      </svg>
                    ) : null}
                  </button>
                  {numeros.has(k) ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute grid place-items-center"
                      style={{
                        ...BALOO,
                        ...em(x(j) + 4, y(i) + 4, 34, 34),
                        borderRadius: '50%',
                        background: tema.main,
                        color: '#fff',
                        fontSize: 20,
                        zIndex: 8,
                        animation: `k2-aparece .3s ease both ${((numeros.get(k) ?? 1) - 1) * 0.15}s`,
                      }}
                    >
                      {numeros.get(k)}
                    </span>
                  ) : null}
                </Treme>
              )
            })}
            {badge ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute grid place-items-center"
                style={{
                  ...BALOO,
                  ...em(x(molduras.length) + 2, y(i) + (ch - 48) / 2, 48, 48),
                  borderRadius: '50%',
                  background: '#ffc02e',
                  color: K2_TINTA,
                  fontSize: 28,
                  zIndex: 6,
                  animation: `k2-pulsa .6s ease-in-out ${(i * 0.25).toFixed(2)}s 2`,
                }}
              >
                {badge === 'todas' ? molduras.length : molduras.length - (i === pi ? 1 : 0)}
              </span>
            ) : null}
          </div>
        )
      })}

      {semProibido ? (
        <>
          <RotuloK2 left={REG_X} top={84} cor={tema.deep}>
            Registro
          </RotuloK2>
          <RotuloK2 left={REG_X} top={112} largura={240} tamanho={17} cor={COR.cinzaTexto}>
            cada símbolo com cada moldura
          </RotuloK2>
          <TextoK2
            left={REG_X}
            top={170}
            altura={50}
            tamanho={44}
            cor={cheia || reg.feita(0) ? K2_TINTA : K2_APAGADO}
          >
            {`${simbolos.length} × ${molduras.length} =`}
          </TextoK2>
          <LacunaK2
            i={0}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={REG_X}
            top={234}
            disabled={parado || !cheia}
            rotulo={`Pares ao todo: ${registro[0] ?? 'vazia'}`}
          />
        </>
      ) : embaixo ? (
        <>
          <RotuloK2 left={32} top={REG_Y - 4} cor={tema.deep}>
            Registro
          </RotuloK2>
          {contas.map((conta, i) => {
            const left = i === 0 ? 136 : 446
            const liberada = cheia && (i === 0 || reg.feita(i - 1))
            return (
              <div key={conta}>
                <TextoK2
                  left={left}
                  top={REG_Y + 10}
                  altura={50}
                  tamanho={40}
                  cor={liberada || reg.feita(i) ? K2_TINTA : K2_APAGADO}
                >
                  {conta === 'todos'
                    ? `${simbolos.length} × ${molduras.length} =`
                    : comTodos
                      ? // O total só aparece depois de registrado: antes, ele respondia a 1ª lacuna.
                        `${reg.feita(0) ? todas : '__'} − 1 =`
                      : 'podem ='}
                </TextoK2>
                <LacunaK2
                  i={i}
                  teclado={reg.teclado}
                  registro={registro}
                  algarismos={config.registro}
                  errada={reg.errada}
                  marks={marks}
                  tema={tema}
                  left={i === 0 ? 282 : 608}
                  top={REG_Y}
                  disabled={parado || !liberada}
                  rotulo={`${conta === 'todos' ? 'Pares ao todo' : 'Pares que podem'}: ${registro[i] ?? 'vazia'}`}
                />
              </div>
            )
          })}
        </>
      ) : (
        <>
          <RotuloK2 left={676} top={84} largura={170} tamanho={20} cor={tema.deep}>
            pares que podem ser feitos
          </RotuloK2>
          <LacunaK2
            i={0}
            teclado={reg.teclado}
            registro={registro}
            algarismos={config.registro}
            errada={reg.errada}
            marks={marks}
            tema={tema}
            left={676}
            top={166}
            disabled={parado || !cheia}
            rotulo={`Pares que podem ser feitos: ${registro[0] ?? 'vazia'}`}
          />
        </>
      )}
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={856} top={150} />
    </QuadroAula>
  )
}
