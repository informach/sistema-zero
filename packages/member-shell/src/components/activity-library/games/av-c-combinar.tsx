'use client'

import {
  FAISCA_THREE_ORDERS,
  faiscaAllCount,
  faiscaNumberWord,
} from '@sistemazero/core/activity-games'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  AcheiTodos,
  ANEL,
  Bloco,
  BotaoGrande,
  COR,
  capital,
  type Forma,
  Formas,
  formasDe,
  type ItemDeCasa,
  lugar,
  nomeDe,
  px,
  Raiz,
} from './av-c-comum'
import { type FaiscaAvGameProps, PlacaDoZappy, placaAberta } from './faisca-av-kit'
import { useFaiscaDrag } from './faisca-game-kit'

/**
 * 12 · Todas as bandeiras. `combinacoes` (bandeiras): pintar as duas listras e guardar; a tabela
 * mostra os buracos. `fotos`: a placa do Zappy e as fotos que faltam no álbum. `tocaaqui`: os
 * amigos em roda; cada toca-aqui vira uma linha.
 */

function useTreme() {
  const [treme, setTreme] = useState<string | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return [
    treme,
    (chave: string) => {
      setTreme(chave)
      timers.current.push(setTimeout(() => setTreme(null), 700))
    },
  ] as const
}

const BOTAO_BASE: CSSProperties = { border: 0, padding: 0, background: 'transparent' }

// ── Bandeiras ────────────────────────────────────────────────────────────────────────────

const LISTRA: Record<string, { cor: string; nome: string }> = {
  vermelha: { cor: '#e8443a', nome: 'vermelha' },
  azul: { cor: '#1b5cf3', nome: 'azul' },
  amarela: { cor: '#ffc02e', nome: 'amarela' },
  verde: { cor: '#0f9a55', nome: 'verde' },
  roxa: { cor: '#8b5cf6', nome: 'roxa' },
}
const corDaListra = (item: string | undefined) => (item ? (LISTRA[item]?.cor ?? '#ccc') : '#fff')

function MiniBandeira({
  cima,
  baixo,
  tamanho = 96,
}: Readonly<{ cima: string; baixo: string; tamanho?: number }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ width: px(tamanho), height: px(tamanho), display: 'block' }}
    >
      <rect x="10" y="6" width="7" height="90" rx="3" fill="#8a5a2b" />
      <rect x="17" y="10" width="74" height="30" fill={cima} stroke={COR.tinta} strokeWidth="4" />
      <rect x="17" y="40" width="74" height="30" fill={baixo} stroke={COR.tinta} strokeWidth="4" />
    </svg>
  )
}

export function BandeirasGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  round,
}: FaiscaAvGameProps<'combinacoes'>) {
  const travado = disabled || mode === 'still'
  const [cima, setCima] = useState<string | null>(null)
  const [baixo, setBaixo] = useState<string | null>(null)
  const [ativa, setAtiva] = useState<'cima' | 'baixo'>('cima')
  const [treme, tremer] = useTreme()
  const total = faiscaAllCount(config) ?? 0
  const cores = [...new Set([...config.rows, ...config.columns])]
  const feitas = play.photos
  const certas = feitas.filter(([r, c]) => r !== c)

  function pintar(cor: string) {
    if (ativa === 'cima') setCima(cor)
    else setBaixo(cor)
    setAtiva(ativa === 'cima' ? 'baixo' : 'cima')
  }

  function guardar() {
    if (!cima || !baixo) {
      onSay('Pinte as duas listras.')
      return
    }
    if (cima === baixo) {
      tremer('bandeira')
      onSay('As listras têm que ser diferentes.')
      return
    }
    const r = config.rows.indexOf(cima as (typeof config.rows)[number])
    const c = config.columns.indexOf(baixo as (typeof config.columns)[number])
    if (r < 0 || c < 0) return
    if (feitas.some(([a, b]) => a === r && b === c)) {
      tremer(`foto-${r}-${c}`)
      onSay('Essa já tem! Mude uma cor.')
      return
    }
    const novo = { ...play, photos: [...feitas, [r, c] as const] }
    const n = certas.length + 1
    if (n >= total) {
      ;(onDecide ?? onPlay)(novo)
      return
    }
    onPlay(novo)
    onSay(`Guardou! ${capital(faiscaNumberWord(n, true))} ${n === 1 ? 'bandeira' : 'bandeiras'}.`)
  }

  const usadasCima = new Set(feitas.map(([r]) => r))
  const usadasBaixo = new Set(feitas.map(([, c]) => c))
  const H0 = 96
  const W = 150
  const H = 130
  const G = 12
  // A tabela mostra só as cores já usadas, coladas aos cabeçalhos e centrada no seu espaço.
  const colunas = config.columns.flatMap((_, j) => (usadasBaixo.has(j) ? [j] : []))
  const linhas = config.rows.flatMap((_, i) => (usadasCima.has(i) ? [i] : []))
  const xCol = (j: number) => H0 + G + colunas.indexOf(j) * (W + G)
  const yLin = (i: number) => H0 + G + linhas.indexOf(i) * (H + G)
  const larguraTabela = H0 + colunas.length * (W + G)
  const tabela = lugar(
    470 + Math.round((1104 - 470 - larguraTabela) / 2),
    0,
    Math.round((600 - larguraTabela) / 2),
    446,
  )
  const desliza = 'left .3s ease, top .3s ease'
  const bandeira = lugar(8, 0, 20, 0, 400, 280)
  const listras = [
    { chave: 'cima' as const, cor: cima, y: 20 },
    { chave: 'baixo' as const, cor: baixo, y: 130 },
  ]

  return (
    <Raiz>
      <Bloco largura={1104} altura={540} estreito={{ largura: 600, altura: 980 }}>
        <div
          role="group"
          aria-label="A bandeira"
          className={cn(bandeira.className, treme === 'bandeira' && 'avc-treme')}
          style={bandeira.style}
        >
          <svg
            viewBox="0 0 60 280"
            aria-hidden="true"
            style={{ position: 'absolute', left: 0, top: 0, width: px(60), height: px(280) }}
          >
            <circle
              cx="24"
              cy="12"
              r="11"
              fill={COR.amarelo}
              stroke={COR.amareloEscuro}
              strokeWidth="3"
            />
            <rect x="16" y="20" width="16" height="258" rx="6" fill="#8a5a2b" />
          </svg>
          {listras.map((listra, i) => {
            const on = ativa === listra.chave
            const raio = i ? `0 0 ${px(16)} 0` : `0 ${px(16)} 0 0`
            return (
              <button
                key={listra.chave}
                type="button"
                aria-label={`Listra de ${listra.chave}${listra.cor ? `, ${LISTRA[listra.cor]?.nome}` : ', sem cor'}`}
                aria-pressed={on}
                disabled={travado}
                onClick={() => setAtiva(listra.chave)}
                style={{
                  ...BOTAO_BASE,
                  position: 'absolute',
                  left: px(34),
                  top: px(listra.y),
                  width: px(330),
                  height: px(110),
                  borderRadius: raio,
                  background: listra.cor
                    ? corDaListra(listra.cor)
                    : 'repeating-linear-gradient(45deg, #fff 0 14px, #eef2f7 14px 28px)',
                  boxShadow: on
                    ? `inset 0 0 0 4px ${COR.tinta}, 0 0 0 6px ${COR.amarelo}`
                    : `inset 0 0 0 4px ${COR.tinta}`,
                  zIndex: on ? 3 : 2,
                  transition: 'background .2s ease',
                }}
              />
            )
          })}
        </div>
        {cores.map((cor, k) => {
          const p = lugar(44 + k * 116, 300, 416, k * 110, 96, 96)
          return (
            <button
              key={cor}
              type="button"
              aria-label={`Cor ${LISTRA[cor]?.nome ?? cor}`}
              disabled={travado}
              onClick={() => pintar(cor)}
              className={cn('avc-btn3d', p.className)}
              style={{
                ...p.style,
                border: 0,
                borderRadius: '50%',
                background: corDaListra(cor),
                boxShadow: `0 0 0 5px #fff, 0 0 0 8px ${COR.linha}, 0 8px 0 8px ${COR.degrau}`,
              }}
            />
          )
        })}
        {mode === 'play' ? (
          <>
            <div
              className={lugar(20, 430, 20, 336).className}
              style={lugar(20, 430, 20, 336).style}
            >
              <BotaoGrande
                rotulo="Guardar bandeira"
                fonte={30}
                disabled={travado}
                onClick={guardar}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  style={{ width: px(40), height: px(40) }}
                >
                  <path
                    d="M5 4h14v16l-7-4-7 4z"
                    fill="#fff"
                    stroke={COR.tinta}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 7v6M9 10h6"
                    stroke={COR.ilha}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
                Guardar
              </BotaoGrande>
            </div>
            <div
              className={lugar(260, 430, 300, 336).className}
              style={lugar(260, 430, 300, 336).style}
            >
              <AcheiTodos round={round} play={play} disabled={travado} texto="Achei todas" />
            </div>
          </>
        ) : null}
        <div
          role="group"
          aria-label={`Álbum de bandeiras: ${certas.length} de ${total}`}
          className={tabela.className}
          style={{
            ...tabela.style,
            width: px(larguraTabela),
            height: px(H0 + G + 3 * (H + G)),
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: px(H0),
              height: px(H0),
              borderRadius: px(20),
              background: COR.ilha,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <MiniBandeira cima="#fff" baixo="#fff" tamanho={80} />
          </div>
          {config.columns.map((col, j) =>
            usadasBaixo.has(j) ? (
              <div
                key={`c-${col}`}
                aria-hidden="true"
                className="avc-aparece"
                style={{
                  position: 'absolute',
                  left: px(xCol(j)),
                  top: 0,
                  transition: desliza,
                  width: px(W),
                  height: px(H0),
                  borderRadius: px(20),
                  background: '#fff',
                  border: `3px solid ${COR.linha}`,
                  boxSizing: 'border-box',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <MiniBandeira cima={COR.fundo} baixo={corDaListra(col)} tamanho={80} />
              </div>
            ) : null,
          )}
          {config.rows.map((row, i) =>
            usadasCima.has(i) ? (
              <div key={`r-${row}`}>
                <div
                  aria-hidden="true"
                  className="avc-aparece"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: px(yLin(i)),
                    transition: desliza,
                    width: px(H0),
                    height: px(H),
                    borderRadius: px(20),
                    background: '#fff',
                    border: `3px solid ${COR.linha}`,
                    boxSizing: 'border-box',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <MiniBandeira cima={corDaListra(row)} baixo={COR.fundo} tamanho={80} />
                </div>
                {config.columns.map((col, j) => {
                  if (!usadasBaixo.has(j)) return null
                  const tem = feitas.some(([a, b]) => a === i && b === j)
                  const igual = row === col
                  const marcado = treme === `foto-${i}-${j}` || marks.has(`foto-${i}-${j}`)
                  return (
                    <div
                      key={`${row}-${col}`}
                      role="img"
                      aria-label={
                        igual
                          ? 'Não vale: as duas listras iguais'
                          : `Bandeira ${LISTRA[row]?.nome} e ${LISTRA[col]?.nome}${tem ? '' : ': falta'}`
                      }
                      className={cn(marcado ? 'avc-treme' : tem ? 'avc-aparece' : undefined)}
                      style={{
                        position: 'absolute',
                        left: px(xCol(j)),
                        top: px(yLin(i)),
                        transition: desliza,
                        width: px(W),
                        height: px(H),
                        borderRadius: px(20),
                        boxSizing: 'border-box',
                        background: igual ? '#eef2f7' : tem ? '#fff' : 'rgba(255,255,255,.5)',
                        border: igual
                          ? 0
                          : marcado
                            ? `4px solid ${COR.vermelho}`
                            : tem
                              ? `4px solid ${COR.verde}`
                              : `3px dashed ${COR.linha}`,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {igual ? (
                        <svg
                          viewBox="0 0 100 100"
                          aria-hidden="true"
                          style={{ width: px(80), height: px(80) }}
                        >
                          <path
                            d="M20 20L80 80M80 20L20 80"
                            stroke={COR.cinzaEscuro}
                            strokeWidth="10"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : tem ? (
                        <MiniBandeira cima={corDaListra(row)} baixo={corDaListra(col)} />
                      ) : (
                        <span style={{ fontWeight: 800, fontSize: px(44), color: COR.linha }}>
                          ?
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : null,
          )}
        </div>
      </Bloco>
    </Raiz>
  )
}

// ── Fotos ────────────────────────────────────────────────────────────────────────────────

const TINTA = COR.tinta
const cabeca = (f: string): Forma => ({
  d: 'M22 62a28 28 0 1 0 56 0a28 28 0 1 0-56 0z',
  f,
  s: TINTA,
  w: 4,
})
const OLHOS: Forma = { d: 'M38 58a4 4 0 1 0 .1 0zM62 58a4 4 0 1 0 .1 0z', f: TINTA, s: TINTA, w: 3 }
/** As cabeças das fotos (o desenho do jogo 12). */
const CABECA: Partial<Record<ItemDeCasa, Forma[]>> = {
  gato: [
    { d: 'M24 52L28 18L50 38Z', f: '#ff9f43', s: TINTA, w: 4 },
    { d: 'M76 52L72 18L50 38Z', f: '#ff9f43', s: TINTA, w: 4 },
    cabeca('#ff9f43'),
    OLHOS,
    { d: 'M45 68h10l-5 6z', f: '#f368a6', s: TINTA, w: 2 },
    { d: 'M18 66h16M18 74l16-3M82 66H66M82 74l-16-3', f: 'none', s: TINTA, w: 2.5 },
  ],
  cachorro: [
    cabeca('#d9a066'),
    { d: 'M16 44c0-18 20-18 22-6l-4 32c-10 4-18-8-18-26z', f: '#8a5a2b', s: TINTA, w: 4 },
    { d: 'M84 44c0-18-20-18-22-6l4 32c10 4 18-8 18-26z', f: '#8a5a2b', s: TINTA, w: 4 },
    OLHOS,
    { d: 'M43 70a7 5 0 1 0 14 0a7 5 0 1 0-14 0z', f: TINTA, s: TINTA, w: 2 },
    { d: 'M50 76v6', f: 'none', s: TINTA, w: 3 },
  ],
  coelho: [
    { d: 'M36 42c-10-20-8-38 2-38s10 20 6 38z', f: '#fff', s: TINTA, w: 4 },
    { d: 'M64 42c10-20 8-38-2-38s-10 20-6 38z', f: '#fff', s: TINTA, w: 4 },
    { d: 'M38 34c-4-12-3-22 1-22s4 12 3 22z', f: '#f7a1c4', s: 'none', w: 0 },
    { d: 'M62 34c4-12 3-22-1-22s-4 12-3 22z', f: '#f7a1c4', s: 'none', w: 0 },
    cabeca('#fff'),
    OLHOS,
    { d: 'M45 68h10l-5 6z', f: '#f368a6', s: TINTA, w: 2 },
  ],
}
const formasDaFoto = (item: ItemDeCasa) => CABECA[item] ?? formasDe(item)
const mesmaOrdem = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i])

export function FotosGameC({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'fotos'>) {
  const travado = disabled || mode === 'still' || placaAberta(config, round)
  const [pos, setPos] = useState<(number | null)[]>([null, null, null])
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTreme()
  const [flash, setFlash] = useState(0)
  const total = FAISCA_THREE_ORDERS.length - config.album.length
  const animais = config.animals as readonly ItemDeCasa[]
  const Nome = (a: number) => capital(nomeDe(animais[a] as ItemDeCasa))
  const fila = [0, 1, 2].map((k) => pos.indexOf(k))
  const arrumado = round.verdict === 'certo' || round.done >= 1

  function pronta() {
    if (placaAberta(config, round)) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return false
    }
    return true
  }
  function levar(a: number, k: number | null) {
    setPos((antes) => {
      const novo = [...antes]
      const dono = k === null ? -1 : novo.indexOf(k)
      if (dono >= 0 && dono !== a) novo[dono] = antes[a] ?? null
      novo[a] = k
      return novo
    })
    setSel(null)
  }
  function tocarBicho(a: number) {
    if (!pronta()) return
    if (sel === null) {
      setSel(a)
      onSay(`${Nome(a)}. Toque num lugar.`)
      return
    }
    if (sel === a) {
      setSel(null)
      return
    }
    // Dois bichos: trocam de lugar.
    setPos((antes) => {
      const novo = [...antes]
      novo[sel] = antes[a] ?? null
      novo[a] = antes[sel] ?? null
      return novo
    })
    setSel(null)
  }
  function tocarLugar(k: number) {
    if (!pronta()) return
    if (sel === null) {
      onSay('Toque num bicho e depois no lugar.')
      return
    }
    levar(sel, k)
  }
  const { bind, tap, dragging } = useFaiscaDrag((item, alvo) => {
    if (!alvo.startsWith('lugar-')) return
    levar(Number(item), Number(alvo.slice('lugar-'.length)))
  })

  function foto() {
    if (!pronta()) return
    if (fila.some((a) => a < 0)) {
      onSay('Ponha os três bichos nos lugares 1, 2 e 3.')
      return
    }
    const nova = fila as [number, number, number]
    const ja = [...config.album, ...play.orders].findIndex((ordem) => mesmaOrdem(ordem, nova))
    if (ja >= 0) {
      tremer(nova.join(''))
      onSay('Essa já tem no álbum! Troque dois de lugar.')
      return
    }
    setFlash((f) => f + 1)
    onPlay({ ...play, orders: [...play.orders, nova] })
    if (play.orders.length + 1 < total) onSay('Essa faltava! O Zappy esqueceu. Falta mais alguma?')
  }

  // O álbum: as fotos do Zappy e as novas; arrumado, uma fila para cada bicho na frente.
  const todas = [...config.album, ...play.orders]
  const album: ((typeof todas)[number] | null)[] = arrumado
    ? FAISCA_THREE_ORDERS.map((ordem) => todas.find((item) => mesmaOrdem(item, ordem)) ?? null)
    : [...todas, ...Array(6).fill(null)].slice(0, 6)
  const slot = (i: number) =>
    arrumado
      ? lugar(
          590 + (i % 2) * 200,
          Math.floor(i / 2) * 136,
          100 + (i % 2) * 200,
          430 + Math.floor(i / 2) * 136,
          184,
          112,
        )
      : lugar(
          490 + (i % 3) * 200,
          Math.floor(i / 3) * 136,
          8 + (i % 3) * 200,
          430 + Math.floor(i / 3) * 136,
          184,
          112,
        )
  const ondeBicho = (a: number) => {
    const k = pos[a] ?? null
    return k === null
      ? lugar(14 + a * 150, 184, 90 + a * 150, 184, 112, 112)
      : lugar(24 + k * 150, 12, 89 + k * 150, 12, 112, 112)
  }

  return (
    <Raiz gap={14}>
      <div style={{ width: '100%', maxWidth: 1104 }}>
        <PlacaDoZappy
          config={config}
          round={round}
          onSay={onSay}
          disabled={disabled || mode === 'still'}
          mostre="Mostre! Monte uma foto que falta e toque em Foto."
          entaoMostre="Então vamos ver! Arrumei o álbum por quem está na frente. Tem buraco?"
        />
      </div>
      <Bloco largura={1104} altura={512} estreito={{ largura: 600, altura: 940 }}>
        {[0, 1, 2].map((k) => {
          const p = lugar(10 + k * 150, 0, 75 + k * 150, 0, 140, 160)
          const livre = sel !== null && fila[k] === -1
          return (
            <button
              key={k}
              type="button"
              data-fg-drop={`lugar-${k}`}
              aria-label={`Lugar ${k + 1}${k === 0 ? ', na frente' : ''}${fila[k] !== undefined && fila[k] >= 0 ? `, com ${nomeDe(animais[fila[k] as number] as ItemDeCasa)}` : ''}`}
              disabled={travado}
              onClick={() => tocarLugar(k)}
              className={p.className}
              style={{
                ...p.style,
                border: 0,
                borderRadius: px(26),
                background: '#fff',
                boxShadow: livre
                  ? `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
                  : ANEL,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: px(50),
                  bottom: px(8),
                  width: px(40),
                  height: px(40),
                  borderRadius: '50%',
                  background: COR.ilha,
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: px(24),
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {k + 1}
              </span>
            </button>
          )
        })}
        <div
          aria-hidden="true"
          className={lugar(0, 180, 76, 180).className}
          style={{
            ...lugar(0, 180, 76, 180, 448, 120).style,
            borderRadius: px(26),
            background: 'rgba(255,255,255,.55)',
            boxShadow: `inset 0 0 0 3px ${COR.linha}`,
          }}
        />
        {animais.map((animal, a) => {
          const p = ondeBicho(a)
          const handlers = bind(String(a), travado)
          const k = pos[a] ?? null
          return (
            <span
              key={animal}
              className={p.className}
              style={{
                ...p.style,
                zIndex: dragging === String(a) ? 50 : 20,
                transition: dragging === String(a) ? 'none' : 'left .25s ease, top .25s ease',
              }}
            >
              <button
                type="button"
                aria-label={`${Nome(a)}${k === null ? ', esperando' : `, no lugar ${k + 1}`}`}
                aria-pressed={sel === a}
                disabled={travado}
                onClick={tap(() => tocarBicho(a))}
                onPointerDown={handlers.onPointerDown}
                onPointerMove={handlers.onPointerMove}
                onPointerUp={handlers.onPointerUp}
                onPointerCancel={handlers.onPointerCancel}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  border: 0,
                  padding: px(4),
                  borderRadius: px(28),
                  background: sel === a ? COR.amareloClaro : 'transparent',
                  boxShadow: sel === a ? `0 0 0 4px ${COR.amareloEscuro}` : 'none',
                  touchAction: 'none',
                  cursor: travado ? 'default' : 'grab',
                  ...handlers.style,
                }}
              >
                <Formas formas={formasDaFoto(animal as ItemDeCasa)} tamanho={104} />
              </button>
            </span>
          )
        })}
        {flash ? (
          <span
            key={flash}
            aria-hidden="true"
            className={cn('avc-flash', lugar(0, 0, 65, 0).className)}
            style={{
              ...lugar(0, 0, 65, 0, 460, 160).style,
              borderRadius: px(26),
              background: '#fff',
              pointerEvents: 'none',
              zIndex: 40,
              opacity: 0,
            }}
          />
        ) : null}
        {mode === 'play' ? (
          <>
            <div
              className={lugar(114, 318, 190, 318).className}
              style={lugar(114, 318, 190, 318).style}
            >
              <BotaoGrande rotulo="Foto" largura={220} fonte={32} disabled={travado} onClick={foto}>
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  style={{ width: px(40), height: px(40) }}
                >
                  <path
                    d="M4 8h3l2-3h6l2 3h3v11H4z"
                    fill="#fff"
                    stroke={COR.tinta}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="13"
                    r="3.6"
                    fill={COR.ilha}
                    stroke={COR.tinta}
                    strokeWidth="2"
                  />
                </svg>
                Foto
              </BotaoGrande>
            </div>
            <div
              className={lugar(860, 412, 340, 836).className}
              style={lugar(860, 412, 340, 836).style}
            >
              <AcheiTodos round={round} play={play} disabled={travado} texto="Achei todas" />
            </div>
          </>
        ) : null}
        {album.map((ordem, i) => {
          const p = slot(i)
          const nova = ordem !== null && play.orders.some((item) => mesmaOrdem(item, ordem))
          const chave = ordem ? ordem.join('') : `vazio-${i}`
          return (
            <div
              key={chave}
              role="img"
              aria-label={
                ordem
                  ? `Foto: ${ordem.map((a) => nomeDe(animais[a] as ItemDeCasa)).join(', ')}${nova ? ', nova' : ''}`
                  : 'Foto que falta'
              }
              className={cn(
                p.className,
                ordem && treme === chave ? 'avc-treme' : nova ? 'avc-aparece' : undefined,
              )}
              style={{
                ...p.style,
                borderRadius: px(20),
                boxSizing: 'border-box',
                background: ordem ? '#fff' : 'rgba(255,255,255,.5)',
                border: ordem
                  ? nova
                    ? `4px solid ${COR.verde}`
                    : `3px solid ${COR.linha}`
                  : `3px dashed ${COR.linha}`,
                transition: 'left .5s ease, top .5s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: px(2),
              }}
            >
              {ordem ? (
                ordem.map((a) => (
                  <Formas key={a} formas={formasDaFoto(animais[a] as ItemDeCasa)} tamanho={56} />
                ))
              ) : (
                <span style={{ fontWeight: 800, fontSize: px(44), color: COR.linha }}>?</span>
              )}
              {nova ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: px(-8),
                    top: px(-8),
                    width: px(34),
                    height: px(34),
                    borderRadius: '50%',
                    background: COR.verde,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <svg viewBox="0 0 24 24" style={{ width: px(20), height: px(20) }}>
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke="#fff"
                      strokeWidth="3.4"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              ) : null}
            </div>
          )
        })}
      </Bloco>
    </Raiz>
  )
}

// ── Toca-aqui ────────────────────────────────────────────────────────────────────────────

const AMIGOS = [
  ['#ff8a3d', '#3b2414'],
  ['#0f9a55', '#0f1a33'],
  ['#f368a6', '#8a5a2b'],
  ['#1b5cf3', '#c0582b'],
  ['#8b5cf6', '#3b2414'],
  ['#e8a317', '#0f1a33'],
] as const

function Amigo({ i, largura = 96 }: Readonly<{ i: number; largura?: number }>) {
  const [cor, cabelo] = AMIGOS[i % AMIGOS.length] ?? AMIGOS[0]
  return (
    <svg
      viewBox="0 0 56 72"
      aria-hidden="true"
      style={{ width: px(largura), height: px((largura * 72) / 56), display: 'block' }}
    >
      <circle cx="28" cy="18" r="14" fill="#f2c9a0" stroke={COR.tinta} strokeWidth="3" />
      <path d="M14 14 q14 -16 28 0" fill={cabelo} stroke={COR.tinta} strokeWidth="3" />
      <rect
        x="10"
        y="34"
        width="36"
        height="34"
        rx="14"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth="3"
      />
    </svg>
  )
}

const MAOS = (
  <>
    <path
      d="M30 96V40a8 8 0 0 1 16 0v20M46 36V20a8 8 0 0 1 16 0v40"
      stroke={COR.tinta}
      strokeWidth="6"
      fill="#f2c9a0"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M90 96V40a8 8 0 0 0-16 0v20M74 36V20a8 8 0 0 0-16 0v40"
      stroke={COR.tinta}
      strokeWidth="6"
      fill="#e0a878"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M54 6l6 8 6-8"
      stroke={COR.amarelo}
      strokeWidth="5"
      fill="none"
      strokeLinecap="round"
    />
  </>
)

/** As posições em roda (a primeira em cima, no sentido do relógio). */
function roda(n: number, cx: number, cy: number, r: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]
  })
}

export function TocaAquiGameC({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'tocaaqui'>) {
  const travado = disabled || mode === 'still'
  const n = config.people
  const total = (n * (n - 1)) / 2
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTreme()
  const pontos = roda(n, 300, 270, 190)

  function bater(a: number, b: number) {
    setSel(null)
    if (a === b) return
    const par = [Math.min(a, b), Math.max(a, b)] as const
    if (play.pairs.some(([x, y]) => x === par[0] && y === par[1])) {
      tremer(`${par[0]}-${par[1]}`)
      onSay('Esses já bateram!')
      return
    }
    const pairs = [...play.pairs, par]
    onPlay({ ...play, pairs })
    if (pairs.length >= total && mode === 'toy')
      onSay('Todos bateram! Conte as linhas e escolha no cartão.')
    else onSay(String(pairs.length))
  }
  function tocar(i: number) {
    if (sel === null) {
      setSel(i)
      return
    }
    bater(sel, i)
  }
  const { bind, tap, dragging } = useFaiscaDrag((item, alvo) => {
    if (alvo.startsWith('amigo-')) bater(Number(item), Number(alvo.slice('amigo-'.length)))
  })

  const contador = lugar(760, 120, 170, 570, 260, 300)
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={540}
        estreito={{ largura: 600, altura: mode === 'play' ? 980 : 880 }}
      >
        <svg
          viewBox="0 0 600 540"
          aria-hidden="true"
          className={lugar(0, 0, 0, 0).className}
          style={{ ...lugar(0, 0, 0, 0, 600, 540).style, pointerEvents: 'none', zIndex: 4 }}
        >
          <circle cx="300" cy="270" r="200" fill="#fff" opacity=".6" />
          {play.pairs.map(([a, b]) => {
            const pa = pontos[a]
            const pb = pontos[b]
            if (!pa || !pb) return null
            return (
              <path
                key={`${a}-${b}`}
                d={`M${pa[0]} ${pa[1]} L${pb[0]} ${pb[1]}`}
                stroke={treme === `${a}-${b}` ? COR.vermelho : COR.ilha}
                strokeWidth="10"
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        {pontos.map(([x, y], i) => {
          const p = lugar(x - 56, y - 66, x - 56, y - 66, 112, 132)
          const on = sel === i
          const ruim = treme?.split('-').includes(String(i)) ?? false
          const handlers = bind(String(i), travado)
          const bateu = play.pairs.filter(([a, b]) => a === i || b === i).length
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: o amigo é a posição na roda
              key={i}
              className={p.className}
              style={{ ...p.style, zIndex: dragging === String(i) ? 50 : 6 }}
            >
              <button
                type="button"
                data-fg-drop={`amigo-${i}`}
                aria-label={`Amigo ${i + 1}${on ? ', escolhido' : ''}, bateu ${bateu} ${bateu === 1 ? 'vez' : 'vezes'}`}
                aria-pressed={on}
                disabled={travado}
                onClick={tap(() => tocar(i))}
                onPointerDown={handlers.onPointerDown}
                onPointerMove={handlers.onPointerMove}
                onPointerUp={handlers.onPointerUp}
                onPointerCancel={handlers.onPointerCancel}
                className={ruim ? 'avc-treme' : undefined}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  border: 0,
                  padding: px(6),
                  borderRadius: px(28),
                  background: on ? COR.amareloClaro : '#fff',
                  boxShadow: on ? `0 0 0 5px ${COR.amareloEscuro}` : ANEL,
                  display: 'grid',
                  placeItems: 'center',
                  touchAction: 'none',
                  ...handlers.style,
                }}
              >
                <Amigo i={i} />
              </button>
            </span>
          )
        })}
        <div
          role="img"
          aria-label={`Toca-aqui contados: ${play.pairs.length}`}
          className={contador.className}
          style={{
            ...contador.style,
            borderRadius: px(32),
            background: '#fff',
            boxShadow: ANEL,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: px(6),
          }}
        >
          <svg viewBox="0 0 120 110" aria-hidden="true" style={{ width: px(120), height: px(110) }}>
            {MAOS}
          </svg>
          <span style={{ fontWeight: 800, fontSize: px(96), lineHeight: 1, color: COR.ilha }}>
            {play.pairs.length}
          </span>
        </div>
        {mode === 'play' ? (
          <div
            className={lugar(760, 450, 170, 890).className}
            style={lugar(760, 450, 170, 890).style}
          >
            <AcheiTodos round={round} play={play} disabled={travado} />
          </div>
        ) : null}
      </Bloco>
    </Raiz>
  )
}

/** A figura do cartão: os amigos em roda e um toca-aqui pontilhado. */
export function TocaAquiCartaoFigura({ people }: Readonly<{ people: number }>) {
  const pontos = roda(people, 552, 131, 82)
  const [a, b] = [pontos[0], pontos[1]] as [[number, number], [number, number]]
  const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const desenho = (
    <>
      <circle cx="552" cy="131" r="126" fill="#fff" />
      <path
        d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`}
        stroke={COR.ilha}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="2 12"
      />
      {pontos.map(([x, y], i) => {
        const [cor, cabelo] = AMIGOS[i % AMIGOS.length] ?? AMIGOS[0]
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: o amigo é a posição na roda
            key={i}
            transform={`translate(${x - 36} ${y - 47}) scale(1.3)`}
          >
            <circle cx="28" cy="18" r="14" fill="#f2c9a0" stroke={COR.tinta} strokeWidth="3" />
            <path d="M14 14 q14 -16 28 0" fill={cabelo} stroke={COR.tinta} strokeWidth="3" />
            <rect
              x="10"
              y="34"
              width="36"
              height="34"
              rx="14"
              fill={cor}
              stroke={COR.tinta}
              strokeWidth="3"
            />
          </g>
        )
      })}
      <g transform={`translate(${(meio[0] ?? 0) + 4} ${(meio[1] ?? 0) - 40})`}>
        <circle
          cx="25"
          cy="25"
          r="25"
          fill={COR.amarelo}
          stroke={COR.amareloEscuro}
          strokeWidth="4"
        />
        <path
          d="M13 37V20a4 4 0 0 1 8 0v6M21 18V13a4 4 0 0 1 8 0v12M38 37V20a4 4 0 0 0-8 0"
          stroke={COR.tinta}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </>
  )
  const rotulo = `${capital(faiscaNumberWord(people))} amigos em roda. Dois deles batem um toca-aqui.`
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={262}
        estreito={{ largura: 600, altura: 400 }}
        papel="img"
        rotulo={rotulo}
        style={{ borderRadius: px(22), background: COR.fundo }}
      >
        <svg
          viewBox="0 0 1104 262"
          aria-hidden="true"
          className="avc-so-largo"
          style={{ width: px(1104), height: px(262) }}
        >
          {desenho}
        </svg>
        <svg
          viewBox="402 -19 300 300"
          aria-hidden="true"
          className="avc-so-estreito"
          style={{ width: px(600), height: px(400) }}
        >
          {desenho}
        </svg>
      </Bloco>
    </Raiz>
  )
}
