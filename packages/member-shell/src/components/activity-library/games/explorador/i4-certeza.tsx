'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  CERTEZA_PLURAL,
  type CertezaCor,
  certezaAzar,
  certezaEspalha,
  certezaTotal,
} from '@sistemazero/core/activity-games/explorador/i4'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  BALOO4,
  Botao4,
  Cartas4,
  FiguraI4,
  I4,
  MaisMenos4,
  NUNITO4,
  PALCO,
  Palco4,
  Texto,
  TextoSvg,
} from './i4-comum'
import { em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I13 · Certeza com azar (protótipos `I13-Certeza` e `I13-Certeza-celular`). R1 o saco: − e +
 * escolhem quantas tirar, “Tirar com azar” mostra o pior caso (todas as outras cores primeiro) e o
 * Conferir decide. R2 as três caixas: tocar põe uma bola (a 4ª numa caixa volta: “Espalhe!”); com
 * 9 bolas (3, 3, 3) aparecem as cartas da próxima bola. Brinquedo do cartão: as cinco caixas,
 * “Espalhar com azar” (3 em cada) e “Mais uma bola” (vai para a mais vazia).
 */

type Config = FaiscaGameConfigOf<'certeza'>

const COR: Record<CertezaCor, readonly [string, string]> = {
  vermelha: ['#e8443a', '#9e2a22'],
  azul: ['#1b5cf3', '#0a2a7a'],
  verde: ['#0f9a55', '#0a6e3c'],
  amarela: ['#ffc02e', '#b98100'],
}
/** As cores das bolas das caixas (rodando), como no protótipo. */
const CORES_CAIXA: readonly CertezaCor[] = ['vermelha', 'azul', 'verde', 'amarela']
const EXTENSO = [
  'Zero',
  'Uma',
  'Duas',
  'Três',
  'Quatro',
  'Cinco',
  'Seis',
  'Sete',
  'Oito',
  'Nove',
  'Dez',
  'Onze',
  'Doze',
  'Treze',
  'Catorze',
  'Quinze',
  'Dezesseis',
  'Dezessete',
  'Dezoito',
  'Dezenove',
  'Vinte',
]
const maiuscula = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)}`

export function Bola({ cor, size }: Readonly<{ cor: CertezaCor; size: number }>) {
  const [fill, stroke] = COR[cor]
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="block">
      <circle cx="50" cy="50" r="42" fill={fill} stroke={stroke} strokeWidth="7" />
      <path
        d="M28 36q8-15 25-17"
        stroke="#fff"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
        opacity=".5"
      />
    </svg>
  )
}

function Saco() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 340 300" aria-hidden="true">
      <path
        d="M120 70C80 90 40 150 44 210C48 268 100 290 170 290C240 290 292 268 296 210C300 150 260 90 220 70Z"
        fill="#c98d4a"
        stroke="#7a5428"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M120 46C140 66 200 66 220 46L228 72H112Z"
        fill="#b9793a"
        stroke="#7a5428"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M150 60C160 40 180 40 190 60"
        stroke="#cf3f36"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <text
        x="170"
        y="228"
        textAnchor="middle"
        fontWeight="800"
        fontSize="120"
        style={{ fontFamily: BALOO4.fontFamily, fill: '#7a5428' }}
        opacity=".5"
      >
        ?
      </text>
    </svg>
  )
}

export function CertezaGame(props: ExploradorGameProps<'certeza'>) {
  if (props.config.stage === 'objeto') return <SacoGame {...props} />
  return <CaixasGame {...props} />
}

// ── R1: o saco ───────────────────────────────────────────────────────────────────────────────

function SacoGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'certeza'>) {
  const [medida, retrato] = useRetrato()
  const azar = certezaAzar(config)
  const total = certezaTotal(config)
  const quer = config.quer ?? { cor: 'azul' as const, n: 2 }
  const n = play.n
  const mostra = play.azar || marks.size > 0
  const tir = mostra ? n : 0
  const k = azar.slice(0, tir).filter((cor) => cor === quer.cor).length
  const plural = CERTEZA_PLURAL[quer.cor]
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function mudar(delta: number) {
    const next = Math.min(total, Math.max(1, n + delta))
    if (next === n) {
      onSay(delta > 0 ? `No saco só há ${total} bolas.` : 'Tire pelo menos uma.')
      return
    }
    onPlay({ ...play, n: next })
  }
  function tirar() {
    const saiu = azar.slice(0, n)
    const kk = saiu.filter((cor) => cor === quer.cor).length
    const outras = [...new Set(saiu.filter((cor) => cor !== quer.cor))]
    const ordem = saiu.flatMap((cor, i) => (cor === quer.cor ? [`${i + 1}ª`] : []))
    let fala: string
    if (kk === 0)
      fala =
        outras.length === 1
          ? `Com azar, saíram ${n === 1 ? `uma ${outras[0]}` : `${n} ${CERTEZA_PLURAL[outras[0] ?? 'vermelha']}`}. Nenhuma ${quer.cor}.`
          : `Com azar, saíram ${outras.map((cor) => CERTEZA_PLURAL[cor]).join(' e ')}. Nenhuma ${quer.cor} ainda.`
    else if (kk < quer.n)
      fala = `Com azar, só a ${ordem[0]} é ${quer.cor}. ${EXTENSO[kk]} ${kk === 1 ? quer.cor : plural} só.`
    else
      fala = `Com azar, a ${ordem.slice(0, quer.n).join(' e a ')} são ${plural}. ${EXTENSO[quer.n]} ${plural}!`
    onPlay({ ...play, azar: true })
    onSay(fala)
  }

  // As bolas de dentro do saco: as que saíram ficam apagadas.
  const dentro = (config.saco ?? []).flatMap((item, gi) => {
    const saiu = azar.slice(0, tir).filter((cor) => cor === item.cor).length
    return Array.from({ length: item.n }, (_, i) => ({ cor: item.cor, gi, i, fora: i < saiu }))
  })
  const L = retrato
    ? {
        saco: em(8, 8, 160, 140),
        dentro: (gi: number, i: number) => em(184 + i * 36, 32 + gi * 38),
        bolaDentro: 30,
        sairam: { x: 8, y: 150, w: 350, h: 150 },
        slot: (i: number) => em(12 + (i % 5) * 66, 32 + Math.floor(i / 5) * 58, 54, 56),
        bolaSlot: 36,
        azuis: { x: 8, y: 306, w: 350, h: 46 },
      }
    : {
        saco: em(46, 16, 300, 265),
        dentro: (gi: number, i: number) => em(50 + i * 48, 344 + gi * 56),
        bolaDentro: 44,
        sairam: { x: 416, y: 150, w: 712, h: 172 },
        slot: (i: number) => em(22 + i * 76, 50, 68, 104),
        bolaSlot: 56,
        azuis: { x: 416, y: 340, w: 712, h: 92 },
      }
  const azuisTxt = !mostra ? '?' : k > quer.n ? `${k}: uma a mais` : `${k} de ${quer.n}`
  const azuisRuim = marks.has('azuis')
  const fs = retrato ? 19 : 30

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 538 : PALCO.largo.H}>
      <div style={L.saco}>
        <Saco />
      </div>
      {retrato ? (
        <span style={{ ...NUNITO4, ...em(184, 8), fontSize: 15, color: I4.marrom }}>
          Dentro do saco:
        </span>
      ) : (
        <div
          style={{
            ...em(32, 298, 340, 236),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${I4.linha}`,
          }}
        >
          <span style={{ ...BALOO4, ...em(18, 10), fontSize: 22, color: I4.marrom }}>
            Dentro do saco:
          </span>
          {(config.saco ?? []).map((item, gi) => (
            <span
              key={item.cor}
              style={{ ...NUNITO4, ...em(230, 56 + gi * 56), fontSize: 18, color: I4.cinza }}
            >
              {`${item.n} ${item.n === 1 ? item.cor : CERTEZA_PLURAL[item.cor]}`}
            </span>
          ))}
        </div>
      )}
      <div
        role="img"
        aria-label={`Dentro do saco: ${(config.saco ?? []).map((item) => `${item.n} ${CERTEZA_PLURAL[item.cor]}`).join(', ')}`}
      >
        {dentro.map((b) => (
          <span
            key={`${b.cor}-${b.i}`}
            style={{ ...L.dentro(b.gi, b.i), opacity: b.fora ? 0.18 : 1 }}
          >
            <Bola cor={b.cor} size={L.bolaDentro} />
          </span>
        ))}
      </div>

      {retrato ? null : (
        <div
          style={{
            ...em(416, 24, 712, 108),
            borderRadius: 28,
            background: '#fff',
            boxShadow: `0 0 0 3px ${I4.linha}`,
          }}
        />
      )}
      <div
        className="flex items-center"
        style={retrato ? { ...em(8, 360, 350, 82), gap: 8 } : { ...em(440, 24, 664, 108), gap: 18 }}
      >
        <span style={{ ...BALOO4, flex: 1, fontSize: retrato ? 20 : 34, color: I4.marrom }}>
          Quantas tirar?
        </span>
        <MaisMenos4
          sinal="-"
          label="Tirar uma a menos"
          disabled={disabled}
          onClick={() => mudar(-1)}
          size={retrato ? 78 : 84}
        />
        <span
          role="status"
          aria-label={`Tirar ${n}`}
          className="grid place-items-center"
          style={{
            ...BALOO4,
            width: retrato ? 76 : 112,
            height: retrato ? 78 : 84,
            borderRadius: retrato ? 20 : 24,
            background: I4.claro,
            fontSize: retrato ? 46 : 60,
            color: I4.ilha,
          }}
        >
          {n}
        </span>
        <MaisMenos4
          sinal="+"
          label="Tirar uma a mais"
          disabled={disabled}
          onClick={() => mudar(1)}
          size={retrato ? 78 : 84}
        />
      </div>

      <div
        role="group"
        aria-label="O que saiu"
        style={{
          ...em(L.sairam.x, L.sairam.y, L.sairam.w, L.sairam.h),
          borderRadius: retrato ? 20 : 28,
          background: 'rgba(255,255,255,.8)',
          boxShadow: `inset 0 0 0 3px ${I4.linha}`,
        }}
      >
        <span
          style={{
            ...BALOO4,
            ...em(retrato ? 12 : 22, retrato ? 6 : 10),
            fontSize: retrato ? 17 : 24,
            color: I4.marrom,
          }}
        >
          Saíram:
        </span>
        {azar.map((cor, i) => {
          const cheio = i < tir
          const extra = marks.has('extra') && i === tir - 1
          const ruim = azuisRuim && cheio && cor !== quer.cor
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem do azar é a identidade
              key={i}
              role="img"
              aria-label={cheio ? `${i + 1}ª: ${cor}` : `${i + 1}ª: vazia`}
              className={cn((extra || ruim) && 'fg-wrong')}
              style={{
                ...L.slot(i),
                borderRadius: retrato ? 14 : 18,
                background: cheio ? '#fff' : 'transparent',
                boxShadow: extra
                  ? '0 0 0 4px #e8a317'
                  : ruim
                    ? `0 0 0 3px ${I4.vermelho}`
                    : cheio
                      ? `0 0 0 2px ${I4.linha}`
                      : `inset 0 0 0 2px ${I4.borda}`,
              }}
            >
              {cheio ? (
                <span style={em(retrato ? 9 : 6, retrato ? 2 : 8)}>
                  <Bola cor={cor} size={L.bolaSlot} />
                </span>
              ) : null}
              <span
                style={{
                  ...BALOO4,
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: retrato ? 0 : 6,
                  textAlign: 'center',
                  fontSize: retrato ? 14 : 20,
                  lineHeight: 1,
                  color: I4.cinza,
                }}
              >
                {`${i + 1}ª`}
              </span>
            </span>
          )
        })}
      </div>

      <div
        role="img"
        aria-label={`${maiuscula(plural)} que saíram: ${azuisTxt}`}
        className="flex items-center"
        style={{
          ...em(L.azuis.x, L.azuis.y, L.azuis.w, L.azuis.h),
          borderRadius: retrato ? 25 : 28,
          gap: retrato ? 10 : 16,
          padding: retrato ? '0 14px' : '0 24px',
          background: !mostra
            ? '#fff'
            : k >= quer.n
              ? I4.verdeClaro
              : azuisRuim
                ? I4.vermelhoClaro
                : '#fff',
        }}
      >
        <span style={{ ...BALOO4, fontSize: fs, color: I4.funda }}>
          {`${maiuscula(plural)} que saíram:`}
        </span>
        {Array.from({ length: quer.n }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: vagas iguais
            key={i}
            className={cn(azuisRuim && i >= k && 'fg-wrong')}
            style={{
              width: retrato ? 34 : 56,
              height: retrato ? 34 : 56,
              borderRadius: '50%',
              border: `${retrato ? 4 : 5}px dashed ${COR[quer.cor][0]}`,
              background: i < k ? COR[quer.cor][0] : 'transparent',
            }}
          />
        ))}
        <span style={{ ...BALOO4, fontSize: fs, color: I4.funda }}>{azuisTxt}</span>
      </div>

      <Botao4
        label="Tirar com azar"
        disabled={disabled}
        onClick={tirar}
        x={retrato ? 8 : 416}
        y={retrato ? 452 : 454}
        w={retrato ? 350 : 300}
        h={retrato ? 80 : 68}
        size={retrato ? 20 : 22}
      />
    </Palco4>
  )
}

// ── R2 e o brinquedo: as caixas ──────────────────────────────────────────────────────────────

type Geo = {
  x: number
  y: number
  w: number
  h: number
  bw: number
  g: number
  ox: number
  oy: number
}

function Caixa({
  index,
  bolas,
  geo,
  quatro,
  tocavel,
  disabled,
  piscar,
  fs,
  onTap,
}: Readonly<{
  index: number
  bolas: number
  geo: Geo
  quatro: boolean
  tocavel: boolean
  disabled: boolean
  piscar: boolean
  fs: number
  onTap: () => void
}>) {
  const conteudo = (
    <>
      <span style={{ ...em(6, 6), right: 6, height: 14, borderRadius: 8, background: '#c99a5a' }} />
      {Array.from({ length: Math.min(bolas, 4) }, (_, j) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: bolas iguais
          key={j}
          className={cn(j === 3 && 'fg-wrong')}
          style={em(
            geo.ox + (j % 2) * (geo.bw + geo.g),
            geo.oy + Math.floor(j / 2) * (geo.bw + geo.g),
          )}
        >
          <Bola cor={CORES_CAIXA[(index + j) % 4] ?? 'azul'} size={geo.bw} />
        </span>
      ))}
      <span
        style={{
          ...BALOO4,
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 4,
          textAlign: 'center',
          fontSize: fs,
          lineHeight: 1,
          color: I4.marrom,
        }}
      >
        {bolas}
      </span>
    </>
  )
  const style = {
    ...em(geo.x, geo.y, geo.w, geo.h),
    borderRadius: 16,
    background: '#e8c48f',
    boxShadow: quatro
      ? `0 0 0 5px ${I4.vermelho}, 0 6px 0 5px ${I4.vermelhoEscuro}`
      : '0 0 0 3px #b98a4a, 0 6px 0 3px #8f6a35',
  }
  const nome = `Caixa ${index + 1} com ${bolas} ${bolas === 1 ? 'bola' : 'bolas'}`
  if (!tocavel)
    return (
      <div role="img" aria-label={nome} className={cn(piscar && 'fg-wrong')} style={style}>
        {conteudo}
      </div>
    )
  return (
    <button
      type="button"
      aria-label={`${nome}. Toque para pôr uma bola.`}
      disabled={disabled}
      onClick={onTap}
      className={cn('transition active:translate-y-1', piscar && 'fg-wrong')}
      style={{ ...style, padding: 0 }}
    >
      {conteudo}
    </button>
  )
}

function CaixasGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'certeza'>) {
  const [medida, retrato] = useRetrato()
  const [extra, setExtra] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const limite = config.limite ?? 4
  const espalha = certezaEspalha(config)
  const caixas = play.caixas
  const total = caixas.reduce((a, b) => a + b, 0)
  const brinquedo = config.stage === 'brinquedo'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function porBola(k: number) {
    if (total >= espalha) {
      onSay(
        `${EXTENSO[espalha]} bolas, ${limite - 1} em cada caixa. E a próxima bola? Escolha nas cartas.`,
      )
      return
    }
    if ((caixas[k] ?? 0) >= limite - 1) {
      setExtra(k)
      onSay(`Essa ficou com ${limite}. Espalhe!`)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setExtra(null), 1100)
      return
    }
    const next = caixas.map((v, i) => (i === k ? v + 1 : v))
    onPlay({ ...play, caixas: next })
    if (total + 1 === espalha)
      onSay(
        `${EXTENSO[espalha]} bolas e nenhuma caixa com ${limite}. E a próxima bola? Com quantas bolas é certo uma caixa ficar com ${limite}?`,
      )
  }
  function espalhar() {
    if (caixas.some((v) => v >= limite)) return
    onPlay({ ...play, caixas: caixas.map(() => limite - 1) })
    onSay(
      `Com azar, ${limite - 1} em cada caixa: ${espalha} bolas e nenhuma com ${limite}. E mais uma?`,
    )
  }
  function maisUma() {
    if (caixas.some((v) => v >= limite)) return
    let k = 0
    caixas.forEach((v, i) => {
      if (v < (caixas[k] ?? 0)) k = i
    })
    const next = caixas.map((v, i) => (i === k ? v + 1 : v))
    const tot = total + 1
    onPlay({ ...play, caixas: next })
    if ((next[k] ?? 0) >= limite)
      onSay(
        `${EXTENSO[tot] ?? tot} bolas: uma caixa ficou com ${limite}! Volte ao cartão e escolha.`,
      )
    else if (tot % caixas.length === 0) onSay(`${tot} bolas e nenhuma caixa com ${limite}.`)
  }

  const geo = (i: number): Geo => {
    if (!brinquedo)
      return retrato
        ? { x: 8 + i * 117, y: 72, w: 108, h: 190, bw: 44, g: 8, ox: 6, oy: 34 }
        : { x: 36 + i * 280, y: 88, w: 250, h: 330, bw: 92, g: 14, ox: 26, oy: 50 }
    return retrato
      ? {
          x: i < 3 ? 8 + i * 117 : 66 + (i - 3) * 117,
          y: i < 3 ? 62 : 200,
          w: 108,
          h: 130,
          bw: 36,
          g: 6,
          ox: 15,
          oy: 24,
        }
      : { x: 36 + i * 216, y: 88, w: 196, h: 280, bw: 72, g: 12, ox: 20, oy: 50 }
  }
  const verCartas = !brinquedo && total >= espalha
  const pill = (x: number, y: number, w: number, h: number, size: number) => (
    <span
      aria-live="polite"
      className="grid place-items-center"
      style={{
        ...BALOO4,
        ...em(x, y, w, h),
        borderRadius: 18,
        background: '#fff',
        boxShadow: `0 0 0 3px ${I4.linha}`,
        fontSize: size,
        color: I4.ilha,
      }}
    >
      {`Bolas: ${total + (extra !== null ? 1 : 0)}`}
    </span>
  )

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? (brinquedo ? 536 : 436) : PALCO.largo.H}>
      {brinquedo ? (
        retrato ? (
          <>
            <Texto x={10} y={12} size={20}>
              {`${caixas.length} caixas`}
            </Texto>
            {pill(224, 6, 134, 52, 22)}
          </>
        ) : (
          <>
            <Texto x={36} y={24} size={30}>
              {`${caixas.length} caixas. Quantas bolas garantem uma caixa com ${limite}?`}
            </Texto>
            {pill(936, 18, 180, 60, 28)}
          </>
        )
      ) : retrato ? (
        <>
          <Texto x={10} y={8} w={230} size={19}>
            {`Ponha o máximo de bolas sem caixa com ${limite}.`}
          </Texto>
          {pill(250, 6, 108, 52, 22)}
        </>
      ) : (
        <>
          <Texto x={36} y={24} size={30}>
            {`Ponha o máximo de bolas sem nenhuma caixa ficar com ${limite}.`}
          </Texto>
          {pill(36, 474, 180, 60, 28)}
        </>
      )}
      {caixas.map((q, i) => {
        const bolas = q + (extra === i ? 1 : 0)
        return (
          <Caixa
            // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
            key={i}
            index={i}
            bolas={bolas}
            geo={geo(i)}
            quatro={bolas >= limite}
            tocavel={!brinquedo}
            disabled={disabled}
            piscar={marks.has('caixas')}
            fs={brinquedo ? (retrato ? 18 : 24) : retrato ? 26 : 36}
            onTap={() => porBola(i)}
          />
        )
      })}
      {verCartas ? (
        <>
          <Texto
            x={retrato ? 10 : 876}
            y={retrato ? 280 : 88}
            w={retrato ? 346 : 250}
            size={retrato ? 20 : 26}
          >
            {`E a próxima bola? Quantas bolas garantem uma caixa com ${limite}?`}
          </Texto>
          <Cartas4
            options={config.options ?? []}
            escolha={play.resposta}
            marks={marks}
            disabled={disabled}
            onPick={(resposta) => (onDecide ?? onPlay)({ ...play, resposta })}
            x={retrato ? 8 : 876}
            y={retrato ? 346 : 268}
            w={retrato ? 80 : 114}
            h={retrato ? 80 : 96}
            size={retrato ? 40 : 48}
            gap={retrato ? 10 : 16}
            largura={retrato ? 350 : 250}
            legenda="Cartas com números"
          />
        </>
      ) : null}
      {brinquedo ? (
        <>
          <Botao4
            label="Espalhar com azar"
            disabled={disabled || mode === 'still'}
            onClick={espalhar}
            x={retrato ? 8 : 36}
            y={retrato ? 344 : 408}
            w={retrato ? 350 : 320}
            h={retrato ? 84 : 68}
            size={retrato ? 20 : 22}
          />
          <Botao4
            label="Mais uma bola"
            primario
            disabled={disabled || mode === 'still'}
            onClick={maisUma}
            x={retrato ? 8 : 376}
            y={retrato ? 442 : 408}
            w={retrato ? 350 : 300}
            h={retrato ? 84 : 68}
            size={retrato ? 20 : 22}
          />
        </>
      ) : null}
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function CertezaFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const n = config.caixas ?? 5
  const limite = config.limite ?? 4
  const q = `Com ${n} caixas, quantas bolas garantem que alguma caixa fique com pelo menos ${limite}?`
  const caixa = (x: number, y: number, w: number, h: number, key: number) => (
    <g key={key}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="10"
        fill="#e8c48f"
        stroke="#b98a4a"
        strokeWidth="4"
      />
      <rect x={x + 5} y={y + 5} width={w - 10} height="10" rx="5" fill="#c99a5a" />
    </g>
  )
  const bola = (x: number, y: number, r: number, i: number) => {
    const [fill, stroke] = COR[CORES_CAIXA[i % 4] ?? 'azul']
    return (
      <g key={`b${i}`}>
        <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth={Math.max(2, r / 6)} />
        <path
          d={`M${x - r * 0.5} ${y - r * 0.2}q${r * 0.2} ${-r * 0.35} ${r * 0.6} ${-r * 0.4}`}
          stroke="#fff"
          strokeWidth={Math.max(2, r / 5)}
          fill="none"
          strokeLinecap="round"
          opacity=".5"
        />
      </g>
    )
  }
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={`${q} ${n} caixas vazias e um monte de bolas.`}>
        {retrato ? (
          <>
            <TextoSvg x={171} y={28} size={17}>
              {`Com ${n} caixas, quantas bolas garantem`}
            </TextoSvg>
            <TextoSvg x={171} y={50} size={17}>
              que alguma caixa fique com
            </TextoSvg>
            <TextoSvg x={171} y={72} size={17}>
              {`pelo menos ${limite}?`}
            </TextoSvg>
            {Array.from({ length: n }, (_, i) => caixa(14 + i * 66, 104, 56, 46, i))}
            <rect
              x="40"
              y="172"
              width="262"
              height="58"
              rx="29"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="3"
              strokeDasharray="9 7"
            />
            {Array.from({ length: 18 }, (_, i) =>
              bola(60 + (i % 9) * 28, 192 + Math.floor(i / 9) * 24, 11, i),
            )}
          </>
        ) : (
          <>
            <TextoSvg x={552} y={44} size={27}>
              {q}
            </TextoSvg>
            {Array.from({ length: n }, (_, i) => caixa(60 + i * 120, 96, 100, 80, i))}
            <TextoSvg x={340} y={218} size={26} baloo cor={I4.marrom}>
              {`${n} caixas`}
            </TextoSvg>
            <rect
              x="690"
              y="80"
              width="340"
              height="140"
              rx="40"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="4"
              strokeDasharray="12 10"
            />
            {Array.from({ length: 24 }, (_, i) =>
              bola(720 + (i % 8) * 40, 108 + Math.floor(i / 8) * 38, 16, i),
            )}
            <TextoSvg x={860} y={248} size={24} baloo cor={I4.marrom}>
              quantas bolas?
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function certezaCartao(config: Config) {
  return config.card ? <CertezaFigura config={config} /> : null
}
