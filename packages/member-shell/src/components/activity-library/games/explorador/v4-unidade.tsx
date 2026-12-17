'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  unidadeEquilibra,
  unidadeLonge,
  unidadeMax,
  unidadePacote,
  unidadePrimeiraErro,
} from '@sistemazero/core/activity-games/explorador/v4'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  ANEL4,
  BALOO4,
  Botao4,
  Cartas4,
  FiguraI4,
  I4,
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
 * V16 · Unidade grande, número pequeno (protótipos `V16-Unidade` e `V16-Unidade-celular`). R1 a
 * fita e as duas réguas (deitadas no computador, em pé no celular): “Medir com pequenos” (12) e
 * “Medir com grandes” (6); tocar num grande abre em dois pequenos; a carta 2 passa direto à outra
 * fita (10 grandes), e 20 enche a régua dos pequenos. R2 as jarras e a placa da Debinha: tocar em
 * cada caneca da jarra B despeja 3 copinhos; com as 5 (15 contra 8), o porquê. Brinquedo do
 * cartão: a balança, “Pôr um peso” e “Tirar um” (até 5 pesos de 200 g).
 */

type Config = FaiscaGameConfigOf<'unidade'>

const AZUL = '#4fa3f7'
const AZUL_B = '#1b5cf3'
const LAR = '#f6a26b'
const LAR_B = '#c2410c'
const TINTA = '#0f1a33'

function Copinho({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 40 46" aria-hidden="true" className="block">
      <path
        d="M6 6H34L30 42H10Z"
        fill="#fff"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M9 16H31L28 40H12Z" fill="#8fc8f7" />
    </svg>
  )
}

function Caneca({ s }: Readonly<{ s: number }>) {
  return (
    <svg width={s} height={s} viewBox="0 0 60 60" aria-hidden="true" className="block">
      <path
        d="M44 20q12 0 12 12t-12 12"
        fill="none"
        stroke={TINTA}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="8" y="10" width="38" height="44" rx="8" fill="#fff" stroke={TINTA} strokeWidth="4" />
      <rect x="12" y="20" width="30" height="30" rx="5" fill="#8fc8f7" />
    </svg>
  )
}

/** A jarra cheia (desenho, não é alvo): a estreita e alta ou a larga. */
function Jarra({
  nome,
  w,
  h,
  larga,
}: Readonly<{ nome: string; w: number; h: number; larga: boolean }>) {
  const d = larga
    ? {
        vb: '0 0 150 150',
        corpo: 'M16 26H120V132Q120 146 106 146H30Q16 146 16 132Z',
        agua: 'M19 42H117V131Q117 143 105 143H31Q19 143 19 131Z',
        alca: 'M120 48Q144 48 144 72V96Q144 120 120 120',
        tx: 68,
      }
    : {
        vb: '0 0 100 150',
        corpo: 'M18 34H74V132Q74 146 60 146H32Q18 146 18 132Z',
        agua: 'M21 50H71V131Q71 143 59 143H33Q21 143 21 131Z',
        alca: 'M74 56Q94 56 94 76V100Q94 120 74 120',
        tx: 46,
      }
  return (
    <svg width={w} height={h} viewBox={d.vb} aria-hidden="true" className="block">
      <path d={d.alca} fill="none" stroke={TINTA} strokeWidth="6" strokeLinecap="round" />
      <path d={d.corpo} fill="#f4fbff" stroke={TINTA} strokeWidth="4" strokeLinejoin="round" />
      <path d={d.agua} fill="#8fc8f7" />
      <text
        x={d.tx}
        y="104"
        textAnchor="middle"
        fontWeight="800"
        fontSize="40"
        style={{ fontFamily: BALOO4.fontFamily, fill: '#0a2a7a' }}
      >
        {nome}
      </text>
    </svg>
  )
}

function Peso({ w, h, gramas }: Readonly<{ w: number; h: number; gramas: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 60 52" aria-hidden="true" className="block">
      <path
        d="M4 50L12 17H48L56 50Z"
        fill="#8b6cf0"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M22 17V11a8 6 0 0 1 16 0V17" fill="none" stroke={TINTA} strokeWidth="3.5" />
      <text
        x="30"
        y="44"
        textAnchor="middle"
        fontWeight="800"
        fontSize="17"
        style={{ fontFamily: BALOO4.fontFamily, fill: '#fff' }}
      >
        {gramas}
      </text>
    </svg>
  )
}

function Pacote() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 104 84" aria-hidden="true" className="block">
      <path
        d="M10 18L52 6L94 18V78H10Z"
        fill="#f3e4c8"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M10 18H94" stroke={TINTA} strokeWidth="3" />
      <rect
        x="22"
        y="30"
        width="60"
        height="38"
        rx="8"
        fill="#fff"
        stroke="#c2410c"
        strokeWidth="3"
      />
      <text
        x="52"
        y="57"
        textAnchor="middle"
        fontWeight="800"
        fontSize="20"
        style={{ fontFamily: BALOO4.fontFamily, fill: '#7a2806' }}
      >
        pacote
      </text>
    </svg>
  )
}

export function UnidadeGame(props: ExploradorGameProps<'unidade'>) {
  if (props.config.stage === 'objeto') return <FitaR1 {...props} />
  if (props.config.stage === 'desenho') return <JarrasR2 {...props} />
  return <BalancaBrinquedo {...props} />
}

// ── R1: vale sempre (a fita e as duas réguas) ────────────────────────────────────────────────

const EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco']

function FitaR1({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'unidade'>) {
  const [medida, retrato] = useRetrato()
  const [abertos, setAbertos] = useState<readonly number[]>([])
  const razao = config.razao ?? 2
  const pequenos = config.pequenos ?? 12
  const longe = config.longe ?? 10
  const e1 = play.primeira == null || play.primeira !== razao
  const nP = e1 ? pequenos : unidadeLonge(config)
  const nG = nP / razao
  const medP = Boolean(play.medP)
  const medG = Boolean(play.medG)
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function medir(q: 'p' | 'g') {
    if (disabled || !e1) return
    const ambos = (q === 'p' || medP) && (q === 'g' || medG)
    onPlay({ ...play, ...(q === 'p' ? { medP: true } : { medG: true }) })
    onSay(
      `${q === 'p' ? `${pequenos} blocos pequenos.` : `${pequenos / razao} blocos grandes.`}${ambos ? ' Um bloco grande vale quantos pequenos?' : ''}`,
    )
  }
  function abrir(k: number) {
    if (disabled || !e1) return
    setAbertos(abertos.includes(k) ? abertos.filter((i) => i !== k) : [...abertos, k])
    onSay(`Este grande abre em ${EXTENSO[razao] ?? razao} pequenos.`)
  }
  function escolher1(n: number) {
    if (disabled) return
    onPlay({ ...play, primeira: n })
    const erro = unidadePrimeiraErro(config, n)
    if (erro) {
      onSay(erro.text)
      return
    }
    setAbertos([])
    onSay(
      `Um grande cobre ${EXTENSO[razao] ?? razao} pequenos! Outra fita mede ${longe} grandes. Quantos pequenos ela mede?`,
    )
  }

  const erro1 = e1 ? unidadePrimeiraErro(config, play.primeira) : null
  const marcas = new Set(marks)
  if (erro1) {
    if (erro1.marca) marcas.add(erro1.marca)
    marcas.add(`carta-${play.primeira}`)
  }
  const marcaP = marcas.has('pequenos') || marcas.has('ambos')
  const marcaG = marcas.has('grandes') || marcas.has('ambos')

  const u = e1 ? (retrato ? 28 : 72) : retrato ? 16 : 43
  const o = retrato ? 54 : 216
  const faixa = (k: 'fita' | 'p' | 'g'): { x: number; w: number } | { y: number; h: number } =>
    retrato
      ? { x: k === 'fita' ? 8 : k === 'p' ? 64 : 140, w: k === 'fita' ? 40 : 60 }
      : { y: k === 'fita' ? 72 : k === 'p' ? 148 : 232, h: k === 'fita' ? 56 : 64 }
  const caixa = (k: 'fita' | 'p' | 'g', inicio: number, tam: number) => {
    const f = faixa(k)
    return f.x !== undefined
      ? em(f.x, o + inicio * u, f.w, tam * u)
      : em(o + inicio * u, f.y, tam * u, f.h)
  }
  const verP = e1 ? medP : play.resposta === unidadeLonge(config)
  const verG = e1 ? medG : true
  const verCartas = e1 ? medP && medG : true
  const contaP = verP ? String(nP) : '?'
  const contaG = verG ? String(nG) : '?'

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 480 : PALCO.largo.H}>
      <TituloV4 retrato={retrato}>
        {e1
          ? retrato
            ? 'Meça a fita com os blocos.'
            : 'Meça a fita com blocos pequenos e com blocos grandes.'
          : retrato
            ? `Outra fita: mede ${longe} grandes.`
            : `Outra fita mede ${longe} grandes. Quantos pequenos ela mede?`}
      </TituloV4>
      {(['p', 'g'] as const).map((k) => {
        const aceso = k === 'p' ? marcaP : marcaG
        return (
          <span
            key={k}
            style={{
              ...caixa(k, 0, nP),
              boxSizing: 'border-box',
              borderRadius: 8,
              background: 'rgba(255,255,255,.7)',
              boxShadow: aceso ? '0 0 0 4px #e8a317' : `inset 0 0 0 2px ${I4.borda}`,
            }}
          />
        )
      })}
      <div
        role="img"
        aria-label={e1 ? 'Fita a medir' : `Outra fita, que mede ${longe} blocos grandes`}
        style={{
          ...caixa('fita', 0, nP),
          borderRadius: 8,
          background: `repeating-linear-gradient(${retrato ? '0deg' : '90deg'}, #e8443a 0 10px, #f2655c 10px 20px)`,
          boxShadow: 'inset 0 0 0 3px #9e2a22',
        }}
      />
      {verP
        ? Array.from({ length: nP }, (_, k) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais
              key={k}
              className={cn(marcaP && 'fg-wrong')}
              style={{
                ...caixa('p', k, 1),
                boxSizing: 'border-box',
                borderRadius: 5,
                background: AZUL,
                boxShadow: 'inset 0 0 0 2px #0a2a7a',
              }}
            />
          ))
        : null}
      {verG
        ? Array.from({ length: nG }, (_, k) => {
            const R = caixa('g', k * razao, razao)
            if (!e1)
              return (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais
                  key={k}
                  style={{
                    ...R,
                    boxSizing: 'border-box',
                    borderRadius: 6,
                    background: LAR,
                    boxShadow: 'inset 0 0 0 2px #7a2806',
                  }}
                />
              )
            const aberto = abertos.includes(k)
            const w = Number(R.width)
            const h = Number(R.height)
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais
                key={k}
                type="button"
                aria-label={`Bloco grande ${k + 1}${aberto ? `, aberto em ${EXTENSO[razao] ?? razao} pequenos` : '. Toque para abrir em pequenos.'}`}
                disabled={disabled}
                onClick={() => abrir(k)}
                className={cn('transition active:translate-y-1', marcaG && 'fg-wrong')}
                style={{
                  ...R,
                  padding: 0,
                  boxSizing: 'border-box',
                  borderRadius: 7,
                  background: aberto ? I4.claro : LAR,
                  boxShadow: 'inset 0 0 0 3px #7a2806',
                }}
              >
                {aberto
                  ? Array.from({ length: razao - 1 }, (_, j) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: marcas iguais
                        key={j}
                        style={
                          retrato
                            ? {
                                ...em(4, ((j + 1) * h) / razao - 2, w - 8, 4),
                                background: '#0a2a7a',
                              }
                            : {
                                ...em(((j + 1) * w) / razao - 2, 4, 4, h - 8),
                                background: '#0a2a7a',
                              }
                        }
                      />
                    ))
                  : null}
              </button>
            )
          })
        : null}
      {retrato ? (
        <>
          <Texto x={218} y={140} size={19} cor={AZUL_B} live>
            {`Pequenos: ${contaP}`}
          </Texto>
          <Texto x={218} y={264} size={19} cor={LAR_B} live>
            {`Grandes: ${contaG}`}
          </Texto>
        </>
      ) : (
        <>
          <Texto x={24} y={82} w={184} size={24}>
            Fita
          </Texto>
          <Texto x={24} y={162} w={184} size={24} cor={AZUL_B} live>
            {`Pequenos: ${contaP}`}
          </Texto>
          <Texto x={24} y={246} w={184} size={24} cor={LAR_B} live>
            {`Grandes: ${contaG}`}
          </Texto>
        </>
      )}
      {e1 ? (
        <>
          <Botao4
            label="Medir com pequenos"
            disabled={disabled}
            onClick={() => medir('p')}
            x={retrato ? 216 : 36}
            y={retrato ? 54 : 320}
            w={retrato ? 142 : 330}
            h={retrato ? 80 : 68}
            size={retrato ? 20 : 22}
            style={{ lineHeight: 1.05 }}
          >
            {retrato ? (
              <span>
                Medir com
                <br />
                pequenos
              </span>
            ) : undefined}
          </Botao4>
          <Botao4
            label="Medir com grandes"
            disabled={disabled}
            onClick={() => medir('g')}
            x={retrato ? 216 : 386}
            y={retrato ? 178 : 320}
            w={retrato ? 142 : 330}
            h={retrato ? 80 : 68}
            size={retrato ? 20 : 22}
            style={{ lineHeight: 1.05 }}
          >
            {retrato ? (
              <span>
                Medir com
                <br />
                grandes
              </span>
            ) : undefined}
          </Botao4>
        </>
      ) : null}
      {verCartas ? (
        <>
          <Texto
            x={retrato ? 218 : 36}
            y={retrato ? 300 : 414}
            w={retrato ? 140 : 390}
            size={retrato ? 18 : 26}
          >
            {e1
              ? 'Um bloco grande vale quantos pequenos?'
              : retrato
                ? `${longe} grandes: quantos pequenos?`
                : 'Quantos pequenos?'}
          </Texto>
          <Cartas4
            key={e1 ? 'primeira' : 'final'}
            options={(e1 ? config.primeira?.options : config.options) ?? []}
            escolha={(e1 ? play.primeira : play.resposta) ?? null}
            marks={marcas}
            disabled={disabled}
            onPick={(n) => (e1 ? escolher1(n) : (onDecide ?? onPlay)({ ...play, resposta: n }))}
            x={retrato ? 8 : 446}
            y={retrato ? 402 : 408}
            w={retrato ? 80 : 150}
            h={retrato ? 72 : 100}
            size={retrato ? 40 : 50}
            gap={retrato ? 10 : 16}
            largura={retrato ? 350 : 680}
            legenda="Cartas com números"
          />
        </>
      ) : null}
    </Palco4>
  )
}

// ── R2: contraexemplo (as jarras) ────────────────────────────────────────────────────────────

function JarrasR2({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'unidade'>) {
  const [medida, retrato] = useRetrato()
  const decide = onDecide ?? onPlay
  const copinhos = config.copinhos ?? 8
  const canecas = config.canecas ?? 5
  const por = config.porCaneca ?? 3
  const despejadas = play.despejadas ?? []
  const nd = despejadas.length
  const fase = play.veredito == null ? 'placa' : nd >= canecas ? 'porque' : 'despejar'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function despejar(i: number) {
    if (disabled) return
    if (fase === 'placa') {
      onSay('Primeiro diga: vale sempre ou não vale?')
      return
    }
    if (despejadas.includes(i)) {
      onSay(`Essa caneca já virou ${por} copinhos.`)
      return
    }
    const next = [...despejadas, i]
    if (next.length === canecas) {
      decide({ ...play, despejadas: next })
      return
    }
    onPlay({ ...play, despejadas: next })
    onSay(`Uma caneca são ${por} copinhos. Já são ${next.length * por}.`)
  }
  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    if (veredito === 'certo') {
      decide({ ...play, veredito })
      return
    }
    onPlay({ ...play, veredito })
    onSay('Então compare: despeje cada caneca da jarra B em copinhos.')
  }

  const L = retrato
    ? {
        copoA: (i: number) => em(12 + i * 19, 194),
        copoB: (i: number) => em(186 + (i % 8) * 21, 194 + Math.floor(i / 8) * 22),
        cw: 18,
        ch: 20,
        caneca: (i: number) => ({ x: 10 + i * 70, y: 316, s: 64 }),
        cs: 52,
      }
    : {
        copoA: (i: number) => em(76 + i * 36, 272),
        copoB: (i: number) => em(416 + (i % 8) * 36, 272 + Math.floor(i / 8) * 36),
        cw: 30,
        ch: 34,
        caneca: (i: number) => ({
          x: 796 + (i % 3) * 98,
          y: i < 3 ? 254 : 350,
          s: 88,
        }),
        cs: 70,
      }
  const bTxt = nd === 0 ? `${canecas} canecas` : `${nd * por} copinhos`
  const piscar = marks.has('canecas')

  return (
    <Palco4 medida={medida} largura={W} altura={PALCO.largo.H}>
      <TituloV4 retrato={retrato}>
        {retrato
          ? 'Qual jarra é maior?'
          : `A jarra A leva ${copinhos} copinhos. A jarra B leva ${canecas} canecas. Qual é maior?`}
      </TituloV4>
      <span style={retrato ? em(32, 36) : em(126, 58)}>
        <Jarra nome="A" w={retrato ? 100 : 134} h={retrato ? 150 : 200} larga={false} />
      </span>
      <span style={retrato ? em(196, 36) : em(446, 58)}>
        <Jarra nome="B" w={retrato ? 150 : 200} h={retrato ? 150 : 200} larga />
      </span>
      <div role="img" aria-label={`Jarra A: ${copinhos} copinhos`}>
        {Array.from({ length: copinhos }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: copinhos iguais
          <span key={i} style={L.copoA(i)}>
            <Copinho w={L.cw} h={L.ch} />
          </span>
        ))}
      </div>
      <div role="img" aria-label={`Jarra B: ${bTxt}`}>
        {Array.from({ length: nd * por }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: copinhos iguais
            key={i}
            className={cn(fase === 'despejar' && i >= nd * por - por && 'fg-pop')}
            style={L.copoB(i)}
          >
            <Copinho w={L.cw} h={L.ch} />
          </span>
        ))}
      </div>
      {retrato ? (
        <>
          <Texto x={12} y={240} size={16} live>
            {`A: ${copinhos} copinhos`}
          </Texto>
          <Texto x={186} y={240} size={16} live>
            {`B: ${bTxt}`}
          </Texto>
          <div
            className="flex items-center"
            style={{
              ...BALOO4,
              ...em(8, 268),
              height: 32,
              gap: 6,
              fontSize: 17,
              color: I4.marrom,
            }}
          >
            1 <Caneca s={28} /> = {por}
            {Array.from({ length: por }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: copinhos iguais
              <Copinho key={i} w={20} h={23} />
            ))}
          </div>
        </>
      ) : (
        <>
          <div
            className="flex items-center"
            style={{
              ...BALOO4,
              ...em(776, 58),
              height: 60,
              boxSizing: 'border-box',
              padding: '0 16px',
              borderRadius: 20,
              background: '#fff',
              boxShadow: `0 0 0 3px ${I4.linha}`,
              gap: 8,
              fontSize: 26,
              color: I4.marrom,
            }}
          >
            1 <Caneca s={44} /> = {por}
            {Array.from({ length: por }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: copinhos iguais
              <Copinho key={i} w={30} h={34} />
            ))}
          </div>
          <Texto x={776} y={136} size={28} live>
            {`A: ${copinhos} copinhos`}
          </Texto>
          <Texto x={776} y={176} size={28} live>
            {`B: ${bTxt}`}
          </Texto>
          <span style={{ ...NUNITO4, ...em(776, 220), fontSize: 18, color: I4.marrom }}>
            Canecas da jarra B:
          </span>
        </>
      )}
      {Array.from({ length: canecas }, (_, i) => {
        const R = L.caneca(i)
        const feita = despejadas.includes(i)
        const livre = fase === 'despejar' && !feita
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a caneca é a posição
            key={i}
            type="button"
            aria-label={`Caneca ${i + 1} da jarra B${feita ? `: já virou ${por} copinhos` : ': toque para despejar em copinhos'}`}
            disabled={disabled}
            onClick={() => despejar(i)}
            className={cn(
              'grid place-items-center transition active:translate-y-1',
              livre && piscar && 'fg-wrong',
            )}
            style={{
              ...em(R.x, R.y, R.s, R.s),
              padding: 0,
              borderRadius: 18,
              background: feita ? '#eef2f7' : '#fff',
              opacity: feita ? 0.45 : 1,
              boxShadow: livre ? ANEL4.escolhido : ANEL4.carta,
            }}
          >
            <Caneca s={L.cs} />
          </button>
        )
      })}
      {fase === 'placa' && config.placa ? (
        <div style={{ ...(retrato ? em(8, 310, 350) : em(24, 444, 1104)), zIndex: 35 }}>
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
        top={{ largo: 344, retrato: 300 }}
        onEscolher={(i) => decide({ ...play, porque: i })}
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: a balança ─────────────────────────────────────────────────────────

function BalancaBrinquedo({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'unidade'>) {
  const [medida, retrato] = useRetrato()
  const peso = config.peso ?? 200
  const antes = config.pesoAntes ?? 100
  const quantos = config.quantos ?? 6
  const pacote = unidadePacote(config)
  const certo = unidadeEquilibra(config)
  const max = unidadeMax(config)
  const n = play.n ?? 0
  const travado = disabled || mode === 'still'
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  function falar(k: number) {
    const g = k * peso
    if (k === certo)
      onSay(
        `${k} de ${peso} são ${pacote} gramas, o mesmo que ${quantos} de ${antes}! Volte ao cartão e escolha.`,
      )
    else if (k === 0) onSay('O prato está vazio.')
    else if (k === 1 && g < pacote) onSay(`${peso} gramas: o pacote ainda pesa mais.`)
    else if (g < pacote) onSay(`${k} de ${peso} g são ${g} g: faltam ${pacote - g}.`)
    else onSay(`${k} de ${peso} g são ${g} g: ${g - pacote > peso ? 'passou muito' : 'passou'}.`)
  }
  function por() {
    if (travado) return
    if (n >= max) {
      onSay(`Já são ${max} pesos: passou muito.`)
      return
    }
    onPlay({ ...play, n: n + 1 })
    falar(n + 1)
  }
  function tirar() {
    if (travado) return
    if (!n) {
      onSay('O prato está vazio.')
      return
    }
    onPlay({ ...play, n: n - 1 })
    falar(n - 1)
  }

  const L = retrato
    ? {
        px: 183,
        py: 158,
        half: 110,
        S: 40,
        pw: 130,
        ph: 10,
        bh: 12,
        pk: { w: 96, h: 76 },
        pz: { w: 38, h: 32, cols: 3 },
      }
    : {
        px: 576,
        py: 178,
        half: 260,
        S: 50,
        pw: 300,
        ph: 14,
        bh: 16,
        pk: { w: 150, h: 120 },
        pz: { w: 66, h: 56, cols: 4 },
      }
  const g = n * peso
  const ang = Math.max(-10, Math.min(10, ((g - pacote) / peso) * 5))
  const a = (ang * Math.PI) / 180
  const lx = L.px - L.half * Math.cos(a)
  const ly = L.py - L.half * Math.sin(a)
  const rx = L.px + L.half * Math.cos(a)
  const ry = L.py + L.half * Math.sin(a)
  const larg = L.pz.cols * (L.pz.w + 4) - 4
  const trans = 'top .35s ease, left .35s ease'

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 460 : 530}>
      <TituloV4 retrato={retrato}>
        {`O pacote equilibra ${quantos} pesos de ${antes} g. E com pesos de ${peso} g?`}
      </TituloV4>
      <span
        style={{
          ...(retrato ? em(177, 158, 12, 140) : em(568, 178, 16, 182)),
          borderRadius: 4,
          background: '#6b4f2a',
        }}
      />
      <span
        style={{
          ...(retrato ? em(123, 296, 120, 12) : em(486, 358, 180, 16)),
          borderRadius: 8,
          background: '#6b4f2a',
        }}
      />
      <div
        role="img"
        aria-label={
          g === pacote
            ? 'A balança está reta'
            : g < pacote
              ? 'O lado do pacote está mais baixo'
              : 'O lado dos pesos está mais baixo'
        }
        style={{
          ...em(L.px - L.half, L.py - L.bh / 2, 2 * L.half, L.bh),
          borderRadius: 8,
          background: '#8f6a3c',
          boxShadow: 'inset 0 -4px 0 #6b4f2a',
          transform: `rotate(${ang}deg)`,
          transition: 'transform .35s ease',
          zIndex: 3,
        }}
      />
      <span
        style={{
          ...em(L.px - 12, L.py - 12, 24, 24),
          borderRadius: '50%',
          background: '#ffc02e',
          border: '4px solid #b98100',
          boxSizing: 'border-box',
          zIndex: 4,
        }}
      />
      {[
        [lx, ly],
        [rx, ry],
      ].map(([x = 0, y = 0], i) => (
        <span key={i === 0 ? 'esq' : 'dir'}>
          <span
            style={{
              ...em(Math.round(x - 3), Math.round(y), 6, L.S),
              background: '#6b4f2a',
              transition: trans,
              zIndex: 2,
            }}
          />
          <span
            style={{
              ...em(Math.round(x - L.pw / 2), Math.round(y + L.S), L.pw, L.ph),
              borderRadius: 6,
              background: '#b98a4e',
              boxShadow: '0 0 0 2px #6b4f2a',
              transition: trans,
              zIndex: 5,
            }}
          />
        </span>
      ))}
      <span
        role="img"
        aria-label="Pacote"
        style={{
          ...em(Math.round(lx - L.pk.w / 2), Math.round(ly + L.S - L.pk.h), L.pk.w, L.pk.h),
          transition: trans,
          zIndex: 6,
        }}
      >
        <Pacote />
      </span>
      {Array.from({ length: n }, (_, k) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: pesos iguais
          key={k}
          style={{
            ...em(
              Math.round(rx - larg / 2 + (k % L.pz.cols) * (L.pz.w + 4)),
              Math.round(ry + L.S - (Math.floor(k / L.pz.cols) + 1) * (L.pz.h + 2)),
            ),
            transition: trans,
            zIndex: 6,
          }}
        >
          <Peso w={L.pz.w} h={L.pz.h} gramas={peso} />
        </span>
      ))}
      {retrato ? (
        <>
          <Botao4
            label={`Pôr um peso de ${peso} g`}
            primario
            disabled={travado}
            onClick={por}
            x={8}
            y={332}
            w={166}
            h={80}
            size={19}
            style={{ lineHeight: 1.05, padding: '0 8px' }}
          >
            <Peso w={40} h={35} gramas={peso} />
            <span>
              Pôr um
              <br />
              peso
            </span>
          </Botao4>
          <Botao4
            label="Tirar um"
            disabled={travado}
            onClick={tirar}
            x={192}
            y={332}
            w={166}
            h={80}
            size={20}
          />
          <Texto x={8} y={426} size={19} live>
            {`Pesos de ${peso} g: ${n} · ${g} g`}
          </Texto>
        </>
      ) : (
        <>
          <Botao4
            label={`Pôr um peso de ${peso} g`}
            primario
            disabled={travado}
            onClick={por}
            x={276}
            y={400}
            w={320}
            h={68}
          />
          <Botao4
            label="Tirar um"
            disabled={travado}
            onClick={tirar}
            x={626}
            y={400}
            w={220}
            h={68}
          />
          <Texto x={276} y={488} size={26} live>
            {`Pesos de ${peso} g: ${n} · ${g} gramas`}
          </Texto>
        </>
      )}
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function pesoFig(x: number, y: number, s: number, gramas: number, key: string) {
  return (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M4 50L12 17H48L56 50Z"
        fill="#ffc02e"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M22 17V11a8 6 0 0 1 16 0V17" fill="none" stroke={TINTA} strokeWidth="3.5" />
      <text
        x="30"
        y="44"
        textAnchor="middle"
        fontWeight="800"
        fontSize="17"
        style={{ fontFamily: BALOO4.fontFamily, fill: TINTA }}
      >
        {gramas}
      </text>
    </g>
  )
}

function balancaFig(
  cx: number,
  by: number,
  half: number,
  pw: number,
  sPac: number,
  sPeso: number,
  cols: number,
  quantos: number,
  gramas: number,
) {
  return (
    <>
      <rect x={cx - 6} y={by} width="12" height={Math.round(half * 0.55)} rx="4" fill="#6b4f2a" />
      <rect x={cx - half} y={by - 6} width={2 * half} height="12" rx="6" fill="#8f6a3c" />
      <circle cx={cx} cy={by} r="10" fill="#ffc02e" stroke="#b98100" strokeWidth="4" />
      <path d={`M${cx - half} ${by} v30M${cx + half} ${by} v30`} stroke="#6b4f2a" strokeWidth="4" />
      {[cx - half, cx + half].map((x) => (
        <rect
          key={x}
          x={Math.round(x - pw / 2)}
          y={by + 30}
          width={pw}
          height="10"
          rx="5"
          fill="#b98a4e"
          stroke="#6b4f2a"
          strokeWidth="2"
        />
      ))}
      <g
        transform={`translate(${Math.round(cx - half - 52 * sPac)} ${Math.round(by + 30 - 84 * sPac)}) scale(${sPac})`}
      >
        <path
          d="M10 18L52 6L94 18V78H10Z"
          fill="#f3e4c8"
          stroke={TINTA}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M10 18H94" stroke={TINTA} strokeWidth="3" />
        <rect
          x="22"
          y="30"
          width="60"
          height="38"
          rx="8"
          fill="#fff"
          stroke="#c2410c"
          strokeWidth="3"
        />
        <text
          x="52"
          y="57"
          textAnchor="middle"
          fontWeight="800"
          fontSize="20"
          style={{ fontFamily: BALOO4.fontFamily, fill: '#7a2806' }}
        >
          pacote
        </text>
      </g>
      {Array.from({ length: quantos }, (_, i) =>
        pesoFig(
          Math.round(cx + half - pw / 2 + 6 + (i % cols) * (60 * sPeso + 4)),
          Math.round(by + 30 - (Math.floor(i / cols) + 1) * (52 * sPeso + 2)),
          sPeso,
          gramas,
          `p${i}`,
        ),
      )}
    </>
  )
}

function UnidadeFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const quantos = config.quantos ?? 6
  const antes = config.pesoAntes ?? 100
  const peso = config.peso ?? 200
  const q = `Um pacote equilibra ${quantos} pesos de ${antes} gramas. Com pesos de ${peso} gramas, quantos equilibram o pacote?`
  const label = `${q} A balança equilibrada: o pacote de um lado e ${quantos} pesos de ${antes} gramas do outro.`
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={label}>
        {retrato ? (
          <>
            <TextoSvg x={171} y={24} size={16}>
              {`Um pacote equilibra ${quantos} pesos de ${antes} g.`}
            </TextoSvg>
            <TextoSvg x={171} y={46} size={16}>
              {`Com pesos de ${peso} g, quantos`}
            </TextoSvg>
            <TextoSvg x={171} y={68} size={16}>
              equilibram o pacote?
            </TextoSvg>
            {balancaFig(171, 160, 100, 120, 0.9, 0.6, 3, quantos, antes)}
          </>
        ) : (
          <>
            <TextoSvg x={552} y={38} size={25}>
              {`Um pacote equilibra ${quantos} pesos de ${antes} gramas.`}
            </TextoSvg>
            <TextoSvg x={552} y={70} size={25}>
              {`Com pesos de ${peso} gramas, quantos equilibram o pacote?`}
            </TextoSvg>
            {balancaFig(552, 190, 230, 240, 1.3, 1.0, 3, quantos, antes)}
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function unidadeCartao(config: Config) {
  return config.card ? <UnidadeFigura config={config} /> : null
}
