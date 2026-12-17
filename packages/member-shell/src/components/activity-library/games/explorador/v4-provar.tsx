'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  PROVAR_FORMA_NOME,
  provarCachorros,
  provarDerruba,
  provarNovoMax,
  provarPatas,
} from '@sistemazero/core/activity-games/explorador/v4'
import { useId } from 'react'
import { cn } from '../../../../lib/cn'
import {
  BALOO4,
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
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { PorqueV4, TituloV4 } from './v4-comum'

/**
 * V14 · Pistas que se provam (protótipos `V14-Pistas` e `V14-Pistas-celular`). R1 o quintal: 5
 * lugares que começam com galinhas; tocar troca galinha e cachorro; as patas aparecem em pares e
 * o Conferir decide. Com 14 patas a tabela toma o lugar do quintal (0 a 5 cachorros, tocar abre
 * as patas); cheia, a linha do 14 acende e sobe o porquê. R2 os 8 cartões virados e a frase da
 * Debinha: tocar vira; o triângulo liso derruba (“Achei”) e sobe o porquê. Brinquedo do cartão: as
 * barras das idades, com um controle só (o mais velho é sempre o mais novo mais 4).
 */

type Config = FaiscaGameConfigOf<'provar'>

const TINTA = '#0f1a33'

export function Galinha({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" aria-hidden="true" className="block">
      <path
        d="M44 78L41 94M58 78L61 94M36 94h10M56 94h10"
        stroke="#e8a317"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <ellipse cx="48" cy="58" rx="30" ry="23" fill="#fff" stroke={TINTA} strokeWidth="3.5" />
      <path
        d="M22 50q-10-14 2-20q4 10 10 14z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M38 56q10 14 24 2"
        fill="none"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="72" cy="34" r="14" fill="#fff" stroke={TINTA} strokeWidth="3.5" />
      <path
        d="M64 22q2-10 8-6q3-8 8-2q6-2 4 6z"
        fill="#e8443a"
        stroke={TINTA}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M85 32l10 4-10 4z"
        fill="#e8a317"
        stroke={TINTA}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="75" cy="31" r="2.6" fill={TINTA} />
      <path
        d="M70 46q2 8-3 10"
        fill="none"
        stroke="#e8443a"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Cachorro({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 100 100" aria-hidden="true" className="block">
      <path
        d="M16 50q-12-10-6-22"
        fill="none"
        stroke={TINTA}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M24 66v26M36 68v24M60 68v24M71 66v26"
        stroke="#8a5a2b"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect
        x="14"
        y="44"
        width="64"
        height="30"
        rx="15"
        fill="#c98d4a"
        stroke={TINTA}
        strokeWidth="3.5"
      />
      <circle cx="76" cy="38" r="16" fill="#c98d4a" stroke={TINTA} strokeWidth="3.5" />
      <path
        d="M66 26q-8 4-6 18q8-4 10-14z"
        fill="#7a5428"
        stroke={TINTA}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse cx="90" cy="42" rx="6" ry="5" fill="#f3e4c8" stroke={TINTA} strokeWidth="2.5" />
      <circle cx="94" cy="40" r="2.6" fill={TINTA} />
      <circle cx="80" cy="33" r="2.6" fill={TINTA} />
    </svg>
  )
}

/** Um par de patas (desenho, não é alvo). */
function ParPatas({ w, h }: Readonly<{ w: number; h: number }>) {
  const pata = (x: number) => (
    <g key={x}>
      <ellipse cx={x} cy="16" rx="6.5" ry="6" fill="#7a5428" />
      <circle cx={x - 6} cy="7" r="2.6" fill="#7a5428" />
      <circle cx={x} cy="5" r="2.6" fill="#7a5428" />
      <circle cx={x + 6} cy="7" r="2.6" fill="#7a5428" />
    </g>
  )
  return (
    <svg width={w} height={h} viewBox="0 0 40 24" aria-hidden="true" className="block">
      {pata(10)}
      {pata(30)}
    </svg>
  )
}

export function ProvarGame(props: ExploradorGameProps<'provar'>) {
  if (props.config.stage === 'objeto') return <QuintalR1 {...props} />
  if (props.config.stage === 'desenho') return <CartoesR2 {...props} />
  return <IdadesBrinquedo {...props} />
}

// ── R1: prova (galinhas e cachorros, e a tabela) ─────────────────────────────────────────────

function QuintalR1({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'provar'>) {
  const [medida, retrato] = useRetrato()
  const caes = play.caes ?? []
  const visto = play.visto ?? []
  const alvo = config.patas ?? 0
  const p = provarPatas(caes)
  const tabela = p === alvo && (marks.has('tabela') || visto.some(Boolean))
  const cheia = visto.length > 0 && visto.every(Boolean)
  const certa = provarCachorros(config)
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const linha = (i: number) =>
    `${i} ${i === 1 ? 'cachorro' : 'cachorros'}: ${2 * (config.animais ?? 0) + 2 * i} patas.`

  function trocar(i: number) {
    if (disabled) return
    if (tabela) {
      onSay('Agora a tabela: toque em cada número de patas.')
      return
    }
    onPlay({ ...play, caes: caes.map((cao, k) => (k === i ? !cao : cao)) })
  }
  function verLinha(i: number) {
    if (disabled || !tabela) return
    if (cheia) {
      onSay(linha(i))
      return
    }
    const next = visto.map((v, k) => v || k === i)
    if (next.every(Boolean)) {
      ;(onDecide ?? onPlay)({ ...play, visto: next })
      return
    }
    onPlay({ ...play, visto: next })
    onSay(linha(i))
  }

  const L = retrato
    ? {
        lugar: (i: number) =>
          i < 3 ? em(20 + i * 115, 66, 96, 96) : em(77 + (i - 3) * 115, 172, 96, 96),
        bicho: 80,
        par: (i: number) => em(18 + i * 32, 342),
        parW: 30,
        col: (i: number) => ({ x: 8 + i * 59, y1: 80, h1: 56, y2: 168, h2: 64, w: 56 }),
        cfs: 28,
        pfs: 26,
      }
    : {
        lugar: (i: number) => em(66 + i * 210, 88, 170, 170),
        bicho: 150,
        par: (i: number) => em(276 + i * 72, 335),
        parW: 60,
        col: (i: number) => ({ x: 216 + i * 150, y1: 72, h1: 80, y2: 168, h2: 100, w: 136 }),
        cfs: 48,
        pfs: 44,
      }
  const pares = (tabela ? alvo : p) / 2

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <TituloV4 retrato={retrato}>
        {`${config.animais} animais e ${alvo} patas. Quantos cachorros?`}
      </TituloV4>
      {tabela ? (
        <>
          {retrato ? (
            <>
              <Texto x={10} y={54} size={17} cor={I4.marrom}>
                Cachorros
              </Texto>
              <Texto x={10} y={142} size={17} cor={I4.marrom}>
                Patas: toque em cada uma
              </Texto>
            </>
          ) : (
            <>
              <Texto x={36} y={94} size={28} cor={I4.marrom}>
                Cachorros
              </Texto>
              <Texto x={36} y={188} size={28} cor={I4.marrom}>
                Patas
              </Texto>
              <span style={{ ...NUNITO4, ...em(36, 224), fontSize: 17, color: I4.cinza }}>
                toque em cada
              </span>
            </>
          )}
          {visto.map((vis, i) => {
            const c = L.col(i)
            const verde = cheia && i === certa
            const patas = 2 * (config.animais ?? 0) + 2 * i
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a linha é a quantidade de cachorros
              <span key={i}>
                <span
                  className="grid place-items-center"
                  style={{
                    ...BALOO4,
                    ...em(c.x, c.y1, c.w, c.h1),
                    borderRadius: 14,
                    background: verde ? I4.verdeClaro : '#fff',
                    boxShadow: `0 0 0 3px ${I4.linha}`,
                    fontSize: L.cfs,
                    color: I4.funda,
                  }}
                >
                  {i}
                </span>
                <button
                  type="button"
                  aria-label={`${i} ${i === 1 ? 'cachorro' : 'cachorros'}: ${vis ? `${patas} patas` : 'toque para ver as patas'}`}
                  disabled={disabled}
                  onClick={() => verLinha(i)}
                  className="transition active:translate-y-1 disabled:opacity-60"
                  style={{
                    ...BALOO4,
                    ...em(c.x, c.y2, c.w, c.h2),
                    padding: 0,
                    borderRadius: 14,
                    background: verde ? I4.verdeClaro : vis ? '#fff' : I4.claro,
                    boxShadow: verde
                      ? `0 0 0 4px ${I4.verde}, 0 6px 0 4px ${I4.verdeEscuro}`
                      : `0 0 0 3px ${I4.borda}, 0 6px 0 3px ${I4.borda}`,
                    fontSize: L.pfs,
                    color: I4.ilha,
                  }}
                >
                  {vis ? patas : '?'}
                </button>
              </span>
            )
          })}
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            style={{
              ...(retrato ? em(8, 54, 350, 226) : em(24, 68, 1104, 210)),
              borderRadius: retrato ? 20 : 28,
              background: '#e6f4d8',
              boxShadow: 'inset 0 0 0 3px #bfe3a8',
            }}
          />
          {caes.map((cao, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: o lugar é a posição
              key={i}
              type="button"
              aria-label={`Lugar ${i + 1}: ${cao ? 'cachorro' : 'galinha'}. Toque para trocar.`}
              disabled={disabled}
              onClick={() => trocar(i)}
              className="grid place-items-center transition active:translate-y-1 disabled:opacity-60"
              style={{
                ...L.lugar(i),
                padding: 0,
                borderRadius: 20,
                background: '#fff',
                boxShadow: cao
                  ? '0 0 0 4px #c98d4a, 0 6px 0 4px #8a5a2b'
                  : '0 0 0 3px #bfe3a8, 0 6px 0 3px #9cc884',
              }}
            >
              {cao ? <Cachorro s={L.bicho} /> : <Galinha s={L.bicho} />}
            </button>
          ))}
        </>
      )}
      <div
        className={cn(marks.has('patas') && 'fg-wrong')}
        style={{
          ...(retrato ? em(8, 292, 350, 104) : em(24, 298, 1104, 110)),
          borderRadius: retrato ? 20 : 28,
          background: '#fff',
          boxShadow: `0 0 0 3px ${marks.has('patas') ? I4.vermelho : I4.linha}`,
        }}
      />
      <Texto x={retrato ? 22 : 48} y={retrato ? 300 : 328} size={retrato ? 24 : 34} live>
        {`Patas: ${tabela ? alvo : p}`}
      </Texto>
      <div role="img" aria-label={`${pares} pares de patas`}>
        {Array.from({ length: pares }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: pares iguais
          <span key={i} style={L.par(i)}>
            <ParPatas w={L.parW} h={(L.parW * 3) / 5} />
          </span>
        ))}
      </div>
      <PorqueV4
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        retrato={retrato}
        top={{ largo: 272, retrato: 262 }}
        onEscolher={(i) => (onDecide ?? onPlay)({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── R2: contraexemplo (os cartões virados) ───────────────────────────────────────────────────

const FORMA_D = { triangulo: 'M50 12L92 86H8Z', circulo: 'M50 10a40 40 0 1 0 .1 0z' } as const

function CartoesR2({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'provar'>) {
  const [medida, retrato] = useRetrato()
  const lis = `v14lis-${useId().replace(/:/g, '')}`
  const decide = onDecide ?? onPlay
  const cartoes = config.cartoes ?? []
  const regra = config.regra ?? { forma: 'triangulo' as const, listrado: true }
  const virados = play.virados ?? []
  const achado = virados.find((i) => provarDerruba(config, i))
  const fase = play.veredito == null ? 'placa' : achado !== undefined ? 'porque' : 'virar'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const nome = PROVAR_FORMA_NOME[regra.forma]

  function virar(i: number) {
    if (disabled) return
    if (fase === 'placa') {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (fase === 'porque') {
      onSay('Você já achou o caso. O que ele mostra?')
      return
    }
    const k = cartoes[i]
    if (!k) return
    const next = virados.includes(i) ? virados : [...virados, i]
    if (provarDerruba(config, i)) {
      decide({ ...play, virados: next })
      return
    }
    if (next !== virados) onPlay({ ...play, virados: next })
    if (k.forma !== regra.forma) {
      const outro = PROVAR_FORMA_NOME[k.forma].um
      onSay(
        `${outro.charAt(0).toUpperCase()}${outro.slice(1)} não ajuda: a frase fala de ${nome.v}.`,
      )
    } else onSay('Esse combina com a frase. Procure outro.')
  }
  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    if (veredito === 'certo') {
      decide({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay('Então procure: vire os cartões e ache o caso.')
  }

  const carta = (i: number) =>
    retrato
      ? { x: 8 + (i % 4) * 90, y: i < 4 ? 46 : 158, w: 80, h: 100, s: 64 }
      : { x: 40 + i * 136, y: 72, w: 120, h: 150, s: 96 }
  const achadoCartao = achado === undefined ? undefined : cartoes[achado]

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <pattern
            id={lis}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="16" height="16" fill="#fff" />
            <rect width="8" height="16" fill="#c2410c" />
          </pattern>
        </defs>
      </svg>
      {achadoCartao ? (
        <div
          aria-live="polite"
          className="flex items-center"
          style={{
            ...BALOO4,
            ...(retrato ? em(8, 2, 350, 40) : em(36, 10, 560, 52)),
            borderRadius: retrato ? 20 : 26,
            background: '#fff3c4',
            boxShadow: '0 0 0 3px #e8a317',
            padding: retrato ? '0 14px' : '0 22px',
            fontSize: retrato ? 18 : 28,
            color: I4.funda,
          }}
        >
          {`Achei: este ${PROVAR_FORMA_NOME[achadoCartao.forma].um} é ${achadoCartao.listrado ? 'listrado' : 'liso'}!`}
        </div>
      ) : (
        <TituloV4 retrato={retrato}>Procure um caso que derruba a frase.</TituloV4>
      )}
      {cartoes.map((k, i) => {
        const R = carta(i)
        const vir = virados.includes(i)
        const destaque = i === achado
        const forma = PROVAR_FORMA_NOME[k.forma].um
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: o cartão é a posição na mesa
            key={i}
            type="button"
            aria-label={
              vir
                ? `Cartão ${i + 1}: ${forma} ${k.listrado ? 'listrado' : 'liso'}`
                : `Cartão ${i + 1} virado para baixo. Toque para virar.`
            }
            disabled={disabled}
            onClick={() => virar(i)}
            className={cn(
              'grid place-items-center transition active:translate-y-1 disabled:opacity-60',
              destaque && 'fg-hop',
            )}
            style={{
              ...em(R.x, R.y, R.w, R.h),
              padding: 0,
              borderRadius: 16,
              background: vir ? '#fff' : '#c2410c',
              boxShadow: destaque
                ? '0 0 0 6px #e8a317, 0 6px 0 6px #b98100'
                : vir
                  ? '0 0 0 3px #d6deea, 0 5px 0 3px #b9c6d9'
                  : '0 0 0 3px #8f2f08, 0 5px 0 3px #7a2806',
            }}
          >
            {vir ? (
              <svg
                width={R.s}
                height={R.s}
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="block"
              >
                <path
                  d={FORMA_D[k.forma]}
                  fill={k.listrado ? `url(#${lis})` : '#fde8d6'}
                  stroke={TINTA}
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <span
                style={{ ...BALOO4, fontSize: retrato ? 44 : 64, color: '#fff', opacity: 0.85 }}
              >
                ?
              </span>
            )}
          </button>
        )
      })}
      {fase === 'placa' && config.placa ? (
        <div style={{ ...(retrato ? em(8, 272, 350) : em(24, 248, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={responder}
            className="[&_button]:whitespace-nowrap"
          />
        </div>
      ) : null}
      <PorqueV4
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        retrato={retrato}
        top={{ largo: 272, retrato: 262 }}
        onEscolher={(i) => decide({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: as barras das idades ──────────────────────────────────────────────

function IdadesBrinquedo({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'provar'>) {
  const [medida, retrato] = useRetrato()
  const total = config.total ?? 12
  const dif = config.diferenca ?? 4
  const max = provarNovoMax(config)
  const n = play.novo ?? 1
  const v = n + dif
  const travado = disabled || mode === 'still'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function mudar(d: number) {
    if (travado) return
    const novo = Math.max(0, Math.min(max, n + d))
    if (novo === n) {
      onSay(d > 0 ? `Assim passa muito de ${total}.` : 'O mais novo não pode ter menos que zero.')
      return
    }
    onPlay({ ...play, novo })
    const j = 2 * novo + dif
    onSay(
      j === total
        ? `${novo} e ${novo + dif}: somam ${total} e a diferença é ${dif}! Volte ao cartão e escolha.`
        : `${novo} e ${novo + dif}: juntos ${j}.`,
    )
  }

  const L = retrato
    ? { u: 20, x0: 8, ys: [72, 148, 224], bh: 40 }
    : { u: 48, x0: 256, ys: [72, 148, 224], bh: 56 }
  const NOVO = '#fbe6d8'
  const VELHO = '#f6cdb3'
  const RISCOS = 'repeating-linear-gradient(45deg, rgba(194,65,12,.45) 0 5px, transparent 5px 10px)'
  const blocos: { x: number; y: number; cor: string; riscos: boolean }[] = []
  const bloco = (k: number, y: number, cor: string, riscos: boolean) =>
    blocos.push({ x: L.x0 + k * L.u, y, cor, riscos })
  for (let k = 0; k < n; k++) bloco(k, L.ys[0] ?? 0, NOVO, false)
  for (let k = 0; k < v; k++) bloco(k, L.ys[1] ?? 0, VELHO, k >= n)
  for (let k = 0; k < n + v; k++) bloco(k, L.ys[2] ?? 0, k < n ? NOVO : VELHO, k >= 2 * n)
  const marcaX = L.x0 + total * L.u

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 380 : 450}>
      <TituloV4 retrato={retrato}>
        {`Juntos ${total} anos. O mais velho tem ${dif} a mais.`}
      </TituloV4>
      {retrato ? (
        <>
          <Texto x={10} y={48} size={17} cor={I4.marrom}>
            Mais novo
          </Texto>
          <Texto x={10} y={124} size={17} cor={I4.marrom}>
            {`Mais velho: ${dif} a mais`}
          </Texto>
          <Texto x={10} y={200} size={17} cor={I4.marrom}>
            Juntos
          </Texto>
        </>
      ) : (
        <>
          <Texto x={36} y={84} w={210} size={26} cor={I4.marrom}>
            Mais novo
          </Texto>
          <Texto x={36} y={150} w={210} size={26} cor={I4.marrom}>
            {`Mais velho (${dif} a mais)`}
          </Texto>
          <Texto x={36} y={236} w={210} size={26} cor={I4.marrom}>
            Juntos
          </Texto>
        </>
      )}
      <div role="img" aria-label={`Mais novo ${n}, mais velho ${v}: juntos ${n + v}`}>
        {blocos.map((b) => (
          <span
            key={`${b.x}-${b.y}`}
            style={{
              ...em(b.x, b.y, L.u, L.bh),
              boxSizing: 'border-box',
              borderRadius: 6,
              background: b.cor,
              backgroundImage: b.riscos ? RISCOS : 'none',
              boxShadow: `inset 0 0 0 2px ${TINTA}`,
            }}
          />
        ))}
      </div>
      {retrato ? (
        <>
          <span
            aria-hidden="true"
            style={{ ...em(marcaX - 1, 216, 0, 56), borderLeft: `4px dashed ${I4.funda}` }}
          />
          <Texto x={marcaX - 24} y={194} w={50} size={20} style={{ textAlign: 'center' }}>
            {String(total)}
          </Texto>
          <Texto x={138} y={196} size={17} cor={I4.ilha} live>
            {`= ${n + v}`}
          </Texto>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            style={{ ...em(marcaX - 2, 214, 0, 76), borderLeft: `5px dashed ${I4.funda}` }}
          />
          <Texto x={marcaX + 14} y={292} size={26}>
            {`${total} anos`}
          </Texto>
          <Texto x={36} y={292} size={26} cor={I4.ilha} live>
            {`Juntos: ${n + v}`}
          </Texto>
        </>
      )}
      <div
        className="flex items-center"
        style={{
          ...(retrato ? em(8, 296, 350, 72) : em(256, 334, 600, 104)),
          boxSizing: 'border-box',
          borderRadius: retrato ? 22 : 28,
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.linha}`,
          gap: retrato ? 10 : 18,
          padding: retrato ? '0 4px 0 14px' : '0 24px',
        }}
      >
        <span style={{ ...BALOO4, flex: 1, fontSize: retrato ? 19 : 30, color: I4.marrom }}>
          Mais novo
        </span>
        <MaisMenos4
          sinal="-"
          label="Mais novo: um ano a menos"
          disabled={travado}
          onClick={() => mudar(-1)}
          size={retrato ? 64 : 84}
        />
        <span
          aria-live="polite"
          className="grid shrink-0 place-items-center"
          style={{
            ...BALOO4,
            width: retrato ? 76 : 112,
            height: retrato ? 60 : 84,
            borderRadius: retrato ? 18 : 24,
            background: I4.claro,
            fontSize: retrato ? 38 : 56,
            color: I4.ilha,
          }}
        >
          {n}
        </span>
        <MaisMenos4
          sinal="+"
          label="Mais novo: um ano a mais"
          disabled={travado}
          onClick={() => mudar(1)}
          size={retrato ? 64 : 84}
        />
      </div>
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function ProvarFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const fig = `v14fig-${useId().replace(/:/g, '')}`
  const total = config.total ?? 12
  const dif = config.diferenca ?? 4
  const q = `Dois irmãos têm juntos ${total} anos. Um tem ${dif} anos a mais que o outro. Quantos anos tem o mais novo?`
  const label = `${q} Duas barras: a do mais novo e a do mais velho, que tem um pedaço de ${dif} a mais. Juntas dão ${total}.`
  const defs = (
    <defs>
      <pattern
        id={fig}
        width="12"
        height="12"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="12" height="12" fill="#f6cdb3" />
        <rect width="6" height="12" fill="#eab08d" />
      </pattern>
    </defs>
  )
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={label}>
        {defs}
        {retrato ? (
          <>
            <TextoSvg x={171} y={26} size={16}>
              {`Dois irmãos têm juntos ${total} anos.`}
            </TextoSvg>
            <TextoSvg x={171} y={48} size={16}>
              {`Um tem ${dif} anos a mais que o outro.`}
            </TextoSvg>
            <TextoSvg x={171} y={70} size={16}>
              Quantos anos tem o mais novo?
            </TextoSvg>
            <TextoSvg x={14} y={116} size={16} anchor="start" baloo cor={I4.marrom}>
              novo
            </TextoSvg>
            <rect
              x="66"
              y="94"
              width="120"
              height="34"
              rx="8"
              fill="#fbe6d8"
              stroke={TINTA}
              strokeWidth="3"
            />
            <TextoSvg x={126} y={119} size={22} baloo cor="#c2410c">
              ?
            </TextoSvg>
            <TextoSvg x={14} y={166} size={16} anchor="start" baloo cor={I4.marrom}>
              velho
            </TextoSvg>
            <rect
              x="66"
              y="144"
              width="120"
              height="34"
              rx="8"
              fill="#fbe6d8"
              stroke={TINTA}
              strokeWidth="3"
            />
            <rect
              x="186"
              y="144"
              width="70"
              height="34"
              rx="8"
              fill={`url(#${fig})`}
              stroke={TINTA}
              strokeWidth="3"
            />
            <TextoSvg x={221} y={200} size={15} baloo cor={I4.marrom}>
              {`${dif} a mais`}
            </TextoSvg>
            <path
              d="M270 94q12 0 12 12v24l8 8-8 8v24q0 12-12 12"
              fill="none"
              stroke={TINTA}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <TextoSvg x={296} y={146} size={26} anchor="start" baloo>
              {String(total)}
            </TextoSvg>
          </>
        ) : (
          <>
            <TextoSvg x={552} y={40} size={25}>
              {`Dois irmãos têm juntos ${total} anos. Um tem ${dif} anos a mais que o outro.`}
            </TextoSvg>
            <TextoSvg x={552} y={74} size={25}>
              Quantos anos tem o mais novo?
            </TextoSvg>
            <TextoSvg x={210} y={140} size={26} anchor="end" baloo cor={I4.marrom}>
              mais novo
            </TextoSvg>
            <rect
              x="230"
              y="104"
              width="300"
              height="52"
              rx="12"
              fill="#fbe6d8"
              stroke={TINTA}
              strokeWidth="4"
            />
            <TextoSvg x={380} y={142} size={36} baloo cor="#c2410c">
              ?
            </TextoSvg>
            <TextoSvg x={210} y={206} size={26} anchor="end" baloo cor={I4.marrom}>
              mais velho
            </TextoSvg>
            <rect
              x="230"
              y="170"
              width="300"
              height="52"
              rx="12"
              fill="#fbe6d8"
              stroke={TINTA}
              strokeWidth="4"
            />
            <rect
              x="530"
              y="170"
              width="170"
              height="52"
              rx="12"
              fill={`url(#${fig})`}
              stroke={TINTA}
              strokeWidth="4"
            />
            <TextoSvg x={615} y={250} size={24} baloo cor={I4.marrom}>
              {`${dif} a mais`}
            </TextoSvg>
            <path
              d="M730 104q18 0 18 18v29l12 12-12 12v29q0 18-18 18"
              fill="none"
              stroke={TINTA}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <TextoSvg x={780} y={176} size={40} anchor="start" baloo>
              {`juntos: ${total}`}
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function provarCartao(config: Config) {
  return config.card ? <ProvarFigura config={config} /> : null
}
