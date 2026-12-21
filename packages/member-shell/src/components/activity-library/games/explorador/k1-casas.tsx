'use client'

import { CASAS_NOMES } from '@sistemazero/core/activity-games/explorador/x1'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import {
  indiceDoAlvo,
  K1Estilos,
  lacunaAberta,
  RotuloK1,
  TecladoK1,
  TextoK1,
  useAbreLacuna,
} from './k1-comum'
import { LacunaAula, QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Construtor · Aula 1 · As casas do número (protótipo `C01-Casas`, base E01). As casas centenas,
 * dezenas e unidades e os três cartões embaixo; forma-se o maior número. Levar = arrastar o
 * cartão até a casa, ou tocar nele e depois na casa. Momento 1: cada cartão confere na casa (o
 * errado volta, `volta-c`, e a casa treme, `casa-c`); montado, o registro “400 + 30 + 0 = ☐☐☐” pelo
 * teclado. Momento 2: sem registro; com as três casas cheias o servidor confere (no erro, os cartões
 * tremem e voltam; a centena certa fica).
 */

const CASA_X = [40, 220, 400] as const
const CASA_Y = 194
const BANDEJA = [
  [60, 388],
  [220, 388],
  [380, 388],
] as const
const CARTAO = 110
const CASA_FALA = [
  'Centenas: cada uma vale cem.',
  'Dezenas: cada uma vale dez.',
  'Unidades: cada uma vale um.',
] as const

/** “0, 4 e 5”: os cartões em ordem, para o pedido do momento 2. */
const listaCartas = (cartas: readonly number[]) =>
  [...cartas]
    .sort((a, b) => a - b)
    .join(', ')
    .replace(/, (\d)$/, ' e $1')

function Placa({ s = 44 }: Readonly<{ s?: number }>) {
  const cel = s / 10
  return (
    <g>
      <rect width={s} height={s} rx="5" fill="#ff8a3d" stroke="#c95f17" strokeWidth="2" />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
          key={i}
          d={`M${cel * (i + 1)} 0 V${s}M0 ${cel * (i + 1)} H${s}`}
          stroke="#ffffff"
          strokeOpacity=".55"
          strokeWidth="1"
        />
      ))}
    </g>
  )
}
function Barra() {
  return (
    <g>
      <rect x="14" width="16" height="44" rx="4" fill="#1b5cf3" stroke="#1343b8" strokeWidth="2" />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da barra, fixas
          key={i}
          d={`M14 ${4.4 * (i + 1)} H30`}
          stroke="#ffffff"
          strokeOpacity=".6"
          strokeWidth="1"
        />
      ))}
    </g>
  )
}
function Cabeca({ casa }: Readonly<{ casa: number }>) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
      {casa === 0 ? (
        <Placa />
      ) : casa === 1 ? (
        <Barra />
      ) : (
        <rect
          x="13"
          y="13"
          width="18"
          height="18"
          rx="4"
          fill={COR.verde}
          stroke={COR.verdeEscuro}
          strokeWidth="2"
        />
      )}
    </svg>
  )
}

export function ConCasasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_casas'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const [sel, setSel] = useState<number | null>(null)
  // O erro do momento 2 (o número que não é o maior): os cartões tremem antes de voltar.
  const treme = marks.has('treme')
  const chave = [...marks].join(' ')
  const [voltou, setVoltou] = useState(!treme)
  const timers = useTemporizadores()
  useEffect(() => {
    timers.limpar()
    if (!chave.includes('treme')) {
      setVoltou(true)
      return
    }
    setVoltou(false)
    timers.depois(() => setVoltou(true), 2600)
  }, [chave, timers])

  /** As casas de onde a criança continua: o que a conferência mandou voltar já saiu. */
  const base = play.casas.map((cartao, c) => (marks.has(`volta-${c}`) ? null : cartao))
  /** O que a tela mostra: no erro que treme, os cartões ainda ficam um pouco nas casas. */
  const vistas = voltou ? base : play.casas
  const casaDe = (cartao: number) => vistas.indexOf(cartao)
  const valorNa = (c: number) => {
    const cartao = vistas[c]
    return cartao == null ? null : (config.cartas[cartao] ?? null)
  }
  const numero = [0, 1, 2].map((c) => valorNa(c) ?? '_').join(' ')
  const cheias = base.filter((cartao) => cartao !== null).length
  const quantas = config.lacunas?.length ?? 0
  /** O registro do momento 1: aberto com o número montado (os cartões ficam). */
  const registrando = quantas > 0 && cheias === 3
  const aberta = registrando ? lacunaAberta(play.registro, quantas, marks, parado) : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({ ...play, registro: registroCom(play.registro, indiceDoAlvo(alvo), valor, quantas) }),
  })
  useAbreLacuna(teclado, aberta, config.lacunas?.[aberta ?? 0] ?? 3)

  function coloca(cartao: number, casa: number) {
    if (parado || registrando) return
    setSel(null)
    const casas = base.map((k) => (k === cartao ? null : k))
    casas[casa] = cartao
    const next = { ...play, casas: [casas[0] ?? null, casas[1] ?? null, casas[2] ?? null] as const }
    const cheio = casas.every((k) => k !== null)
    const zero = casa === 0 && config.cartas[cartao] === 0
    if (config.momento === 1 || cheio || zero) return decide(next)
    onPlay(next)
    onSay('E os outros cartões?')
  }
  function tocarCartao(cartao: number) {
    if (parado || registrando) return
    setSel(cartao)
    onSay('Agora toque numa casa.')
  }
  function tocarCasa(casa: number) {
    if (parado || registrando) return
    if (sel === null) return onSay(`${CASA_FALA[casa]} Escolha um cartão.`)
    coloca(sel, casa)
  }
  const drag = useFaiscaDrag((item, target) => {
    const casa = /^casa-(\d)$/.exec(target)?.[1]
    if (casa !== undefined) coloca(Number(item.replace('cartao-', '')), Number(casa))
  })
  const parcelas =
    cheias === 3
      ? `${(valorNa(0) ?? 0) * 100} + ${(valorNa(1) ?? 0) * 10} + ${valorNa(2) ?? 0}`
      : '___ + __ + _'
  const passo = registrando ? 2 : Math.min(cheias, 2)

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
      <K1Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        style={{ ...em(0, 0), pointerEvents: 'none' }}
      >
        <path d="M604 72 V530" stroke={tema.light} strokeWidth="3" strokeDasharray="8 8" />
      </svg>
      {CASAS_NOMES.map((nome, c) => (
        <button
          key={nome}
          type="button"
          aria-label={nome}
          disabled={parado}
          onClick={() => tocarCasa(c)}
          className="flex flex-col items-center border-0"
          style={{
            ...em(CASA_X[c] ?? 0, 78, 130, 104),
            padding: '8px 0 0',
            gap: 4,
            borderRadius: '24px 24px 12px 12px',
            background: '#fff',
            boxShadow: `0 0 0 3px ${tema.light}`,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 6,
          }}
        >
          <Cabeca casa={c} />
          <span style={{ ...BALOO, fontSize: 20, color: tema.deep }}>{nome}</span>
        </button>
      ))}
      {CASAS_NOMES.map((nome, c) => {
        const cheia = vistas[c] !== null
        const quer = sel !== null && !cheia
        return (
          <button
            key={nome}
            type="button"
            data-fg-drop={`casa-${c}`}
            aria-label={`Casa das ${nome}${cheia ? ', com cartão' : ', vazia'}`}
            disabled={parado}
            onClick={() => tocarCasa(c)}
            className={cn('border-0 p-0', marks.has(`casa-${c}`) && 'fg-wrong')}
            style={{
              ...em(CASA_X[c] ?? 0, CASA_Y, 130, 130),
              borderRadius: 26,
              background: quer ? COR.amareloClaro : '#fff',
              boxShadow: quer ? `0 0 0 4px ${COR.amarelo}` : `0 0 0 3px ${tema.light}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
            }}
          >
            <svg width="130" height="130" viewBox="0 0 130 130" aria-hidden="true">
              <rect
                x="9"
                y="9"
                width="112"
                height="112"
                rx="20"
                fill="none"
                stroke={quer ? '#e8a317' : tema.edge}
                strokeWidth="4"
                strokeDasharray="11 8"
              />
            </svg>
          </button>
        )
      })}
      <div
        className="flex items-center justify-center"
        style={{ ...em(40, 334, 490, 44), gap: 10, zIndex: 5 }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: COR.cinzaTexto }}>o número:</span>
        <span
          aria-live="polite"
          style={{ ...BALOO, fontSize: 34, letterSpacing: '.08em', color: tema.deep }}
        >
          {numero}
        </span>
      </div>
      {config.cartas.map((valor, cartao) => {
        const casa = casaDe(cartao)
        const [x, y] =
          casa >= 0 ? [(CASA_X[casa] ?? 0) + 10, CASA_Y + 10] : (BANDEJA[cartao] ?? [0, 0])
        const escolhido = sel === cartao
        const bound = drag.bind(`cartao-${cartao}`, parado || registrando)
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os cartões são fixos, pela posição na bandeja
            key={cartao}
            className="transition-[left,top] duration-200"
            style={{ ...em(x, y, CARTAO, CARTAO), zIndex: 20 }}
          >
            <button
              type="button"
              aria-label={`Cartão ${valor}`}
              aria-pressed={escolhido}
              disabled={parado}
              onPointerDown={bound.onPointerDown}
              onPointerMove={bound.onPointerMove}
              onPointerUp={bound.onPointerUp}
              onPointerCancel={bound.onPointerCancel}
              onClick={drag.tap(() => tocarCartao(cartao))}
              className={cn('border-0 p-0', treme && !voltou && casa >= 0 && 'fg-wrong')}
              style={{
                ...BALOO,
                width: CARTAO,
                height: CARTAO,
                borderRadius: 24,
                background: '#fff',
                fontSize: 64,
                color: tema.deep,
                touchAction: 'none',
                cursor: parado || registrando ? 'default' : 'grab',
                boxShadow: escolhido
                  ? `0 0 0 5px ${COR.tinta}, 0 7px 0 5px ${COR.tinta}`
                  : casa >= 0
                    ? `0 0 0 4px ${tema.main}, 0 7px 0 4px ${tema.step}`
                    : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                ...bound.style,
              }}
            >
              {valor}
            </button>
          </div>
        )
      })}
      {quantas > 0 ? (
        <>
          <RotuloK1 left={632} top={78} cor={tema.deep}>
            Registro
          </RotuloK1>
          <TextoK1 left={632} top={106} tamanho={34}>
            {parcelas}
          </TextoK1>
          <TextoK1 left={632} top={188} tamanho={40}>
            =
          </TextoK1>
          {registrando ? (
            <LacunaAula
              teclado={teclado}
              alvo="lacuna-0"
              max={config.lacunas?.[0] ?? 3}
              valor={play.registro[0]}
              errada={marks.has('lacuna-0')}
              certa={aberta === 0 && !parado ? false : undefined}
              tema={tema}
              left={676}
              top={180}
              disabled={parado}
              rotulo="O número do registro"
            />
          ) : null}
        </>
      ) : (
        <>
          <TextoK1 left={632} top={84} tamanho={34} cor={tema.deep}>
            o maior número
          </TextoK1>
          <RotuloK1 left={632} top={130} tamanho={20}>
            {`com ${listaCartas(config.cartas)}, cada cartão uma vez`}
          </RotuloK1>
        </>
      )}
      <TecladoK1 teclado={teclado} tema={tema} disabled={parado} left={844} top={218} />
    </QuadroAula>
  )
}
