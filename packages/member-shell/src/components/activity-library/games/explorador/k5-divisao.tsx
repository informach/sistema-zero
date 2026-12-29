'use client'

import { aulaDivisaoEtapas, aulaDivisaoResta } from '@sistemazero/core/activity-games/explorador/k5'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import {
  alvoDe,
  indiceDe,
  K5_COR,
  LacunaK5,
  milhar,
  PainelK5,
  TextoK5,
  TREME_K5,
  useLacunaAberta,
} from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 21 · Dividir em etapas (protótipo `C21-Divisao`). O estoque com o número grande e as fichas
 * por ordem (mil, cem, dez, um), três botões (100, 10 e 1 grupo do divisor), os contadores
 * “grupos” e “restam” e a lista das etapas, cada uma reconstruindo o dividendo (“1.125 − 700 =
 * 425”). Só o maior grupo que cabe: os outros tremem com o porquê. Momento 1: o registro
 * “1.125 = 7 × ☐☐☐ + ☐” abre quando nenhum grupo cabe mais. Momento 2: só o resto, que dá para
 * tocar e digitar a qualquer hora. Com `semAntecipar` (o Arquiteto) e o registro dos grupos, o
 * contador mostra quantas tiradas houve de cada tamanho até a lacuna dos grupos ficar certa: o total
 * de grupos é a criança que compõe (o zero de uma etapa vazia fica à vista).
 */

const BW = 168
const BG = 8
const GRUPOS = [100, 10, 1] as const
const ORDENS = ['mil', 'cem', 'dez', 'um'] as const

export function DivisaoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_divisao'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const d = config.divisor
  const etapas = aulaDivisaoEtapas(config.dividendo, d)
  const resta = aulaDivisaoResta(config, play.tiradas)
  const grupos = play.tiradas.reduce<number>((a, b) => a + b, 0)
  const acabou = play.tiradas.length >= etapas.length
  const comGrupos = config.lacunas.length === 2
  const q = Math.floor(config.dividendo / d)
  const restoIdx = config.lacunas.length - 1
  const gruposOk = comGrupos && play.registro[0] === q
  // Com `semAntecipar`, o contador não diz o total antes do registro dos grupos.
  const porEtapa = Boolean(config.semAntecipar) && comGrupos && !gruposOk
  const deCada = GRUPOS.map((g) => play.tiradas.filter((t) => t === g).length)
  const [treme, setTreme] = useState<{ botao: number | null; resta: boolean }>({
    botao: null,
    resta: false,
  })
  const timers = useTemporizadores()
  // O plano tem três passos. Sem grupo de 100 que caiba, o primeiro é o de 10.
  const maiorGrupo = config.dividendo >= 100 * d ? 100 : 10
  const passo = resta < d ? 2 : resta < maiorGrupo * d ? 1 : 0

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      if (parado) return
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDe(alvo), valor, config.lacunas.length),
      })
    },
  })
  const pedida = parado || !acabou ? null : comGrupos && !gruposOk ? 0 : restoIdx
  useLacunaAberta(
    teclado,
    pedida === null ? null : alvoDe(pedida),
    pedida === null ? 0 : (config.lacunas[pedida]?.max ?? 1),
  )

  function tremer(botao: number, restaTambem: boolean) {
    setTreme({ botao, resta: restaTambem })
    timers.depois(() => setTreme({ botao: null, resta: false }), 900)
  }
  function tirar(k: number) {
    if (parado) return
    const g = GRUPOS[k] ?? 1
    const usa = g * d
    if (resta < d) {
      onSay(`${resta} é menos que ${d}: não cabe nem um grupo.`)
      tremer(k, true)
      return
    }
    if (usa > resta) {
      onSay(`Só restam ${resta}: ${usa} não cabe.`)
      tremer(k, true)
      return
    }
    const maior = k > 0 ? (GRUPOS[k - 1] ?? 100) : 0
    if (k > 0 && resta >= maior * d) {
      onSay(`Ainda cabem ${maior} grupos de uma vez. Comece pelos maiores.`)
      tremer(k, false)
      return
    }
    const agora = resta - usa
    // Só o resto (momento 2): um número digitado antes fica para trás quando o estoque muda.
    const next = {
      ...play,
      tiradas: [...play.tiradas, g],
      registro: comGrupos ? play.registro : play.registro.map(() => null),
    }
    if (!comGrupos) teclado.fecha()
    if (agora < d) return decide(next)
    onPlay(next)
    onSay(
      agora < 100 * d && resta >= 100 * d
        ? `100 grupos de ${d} usam ${usa}. Restam ${agora}. Agora grupos menores.`
        : `Restam ${agora}.`,
    )
  }

  const digitos = String(resta).padStart(4, '0').split('').map(Number)
  const cores = ['#7a3ff2', '#1b5cf3', '#0b7a54', '#e8a317']
  const lead = String(resta).length
  const etapasVistas = play.tiradas
    .map((g, i) => {
      const antes = aulaDivisaoResta(config, play.tiradas.slice(0, i))
      return { g, txt: `${milhar(antes)} − ${milhar(g * d)} = ${milhar(antes - g * d)}` }
    })
    .slice(-7)
  const regIni = comGrupos
    ? `${milhar(config.dividendo)} = ${d} ×`
    : `${milhar(config.dividendo)} ÷ ${d}: resto`
  const restoX = comGrupos ? 1012 : 846
  const restaRuim = treme.resta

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
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        <path d="M546 72 V530" stroke={tema.light} strokeWidth="3" strokeDasharray="8 8" />
      </svg>

      <div
        role="img"
        aria-label={`Estoque: ${resta}`}
        style={{
          ...pos(44, 188, 516, 150),
          boxSizing: 'border-box',
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          zIndex: 5,
        }}
      >
        <span
          className="absolute"
          style={{ ...NUNITO, left: 22, top: 12, fontSize: 18, color: tema.deep }}
        >
          estoque
        </span>
        <span
          className="absolute"
          style={{
            ...BALOO,
            left: 18,
            top: resta >= 1000 ? 42 : 36,
            width: 176,
            fontSize: resta >= 1000 ? 64 : 72,
            lineHeight: 1.2,
          }}
        >
          {milhar(resta)}
        </span>
        <div className="absolute flex" style={{ left: 196, top: 14, gap: 2 }}>
          {ORDENS.map((lab, i) => (
            <div
              key={lab}
              className="flex flex-col items-center"
              style={{ width: 78, gap: 6 }}
              data-ordem={lab}
            >
              <span style={{ ...NUNITO, fontSize: 18, color: K5_COR.cinza }}>{lab}</span>
              <span style={{ ...BALOO, fontSize: 26, color: cores[i] }}>
                {4 - i <= lead ? digitos[i] : ''}
              </span>
              <div className="flex flex-wrap justify-center" style={{ width: 74, gap: 3 }}>
                {Array.from({ length: digitos[i] ?? 0 }, (_, j) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: as fichas de uma ordem são iguais
                    key={j}
                    data-ficha={lab}
                    style={{ width: 12, height: 12, borderRadius: '50%', background: cores[i] }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {GRUPOS.map((g, k) => {
        const usa = g * d
        const cabe = usa <= resta
        const ruim = treme.botao === k
        const nome = `${g} ${g === 1 ? 'grupo' : 'grupos'} de ${d}`
        return (
          <button
            key={g}
            type="button"
            aria-label={`${nome}, usa ${usa}`}
            disabled={parado}
            onClick={() => tirar(k)}
            className="flex flex-col items-center justify-center border-0 p-0 active:translate-y-1"
            style={{
              ...pos(44 + k * (BW + BG), 356, BW, 92),
              gap: 2,
              borderRadius: 22,
              cursor: 'pointer',
              zIndex: 6,
              background: ruim ? K5_COR.vermelhoClaro : cabe ? '#ffffff' : '#f2f4f8',
              boxShadow: ruim
                ? `0 0 0 4px ${K5_COR.vermelho}, 0 7px 0 4px ${K5_COR.vermelhoEscuro}`
                : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              animation: ruim ? TREME_K5 : undefined,
            }}
          >
            <span style={{ ...NUNITO, fontSize: 18, color: K5_COR.tinta }}>{nome}</span>
            <span style={{ ...BALOO, fontSize: 30, color: tema.main }}>({milhar(usa)})</span>
          </button>
        )
      })}

      <div
        role="status"
        aria-label={
          porEtapa
            ? `Grupos por etapa: ${GRUPOS.map((g, k) => `${deCada[k]} de ${g}`).join(', ')}`
            : `Grupos: ${grupos}`
        }
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(44, 468, 250, 100),
          borderRadius: 22,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          zIndex: 5,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>
          {porEtapa ? 'tiradas de cada' : 'grupos'}
        </span>
        {porEtapa ? (
          <span
            className="flex"
            style={{ ...BALOO, fontSize: 22, lineHeight: 1.2, color: K5_COR.tinta, gap: 10 }}
          >
            {GRUPOS.map((g, k) => (
              <span key={g} data-etapa={g}>
                {g}: {deCada[k]}
              </span>
            ))}
          </span>
        ) : (
          <span style={{ ...BALOO, fontSize: 50, lineHeight: 1.1, color: K5_COR.tinta }}>
            {grupos}
          </span>
        )}
      </div>
      <div
        role="status"
        aria-label={`Restam: ${resta}`}
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(310, 468, 250, 100),
          borderRadius: 22,
          zIndex: 5,
          background: restaRuim ? K5_COR.vermelhoClaro : acabou ? K5_COR.verdeClaro : '#fff',
          boxShadow: restaRuim
            ? `0 0 0 4px ${K5_COR.vermelho}`
            : acabou
              ? `0 0 0 3px ${K5_COR.verde}`
              : `0 0 0 3px ${tema.edge}`,
          animation: restaRuim ? TREME_K5 : undefined,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>restam</span>
        <span style={{ ...BALOO, fontSize: 50, lineHeight: 1.1, color: K5_COR.tinta }}>
          {milhar(resta)}
        </span>
      </div>

      <PainelK5 x={574} y={188} w={280} h={362} tema={tema} rotulo="etapas" />
      <ol
        aria-label="Etapas"
        className="absolute m-0 list-none p-0"
        style={{ ...pos(588, 222, 260), zIndex: 5 }}
      >
        {etapasVistas.map((e, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: as etapas só crescem, na ordem
            key={i}
            className="flex items-center"
            style={{ height: 40, gap: 8 }}
          >
            <span
              className="grid flex-none place-items-center"
              style={{
                ...NUNITO,
                minWidth: 48,
                height: 30,
                padding: '0 6px',
                boxSizing: 'border-box',
                borderRadius: 10,
                background: tema.bg,
                color: tema.deep,
                fontSize: 17,
              }}
            >
              +{e.g}
            </span>
            <span style={{ ...BALOO, fontSize: 23, color: K5_COR.tinta, whiteSpace: 'nowrap' }}>
              {e.txt}
            </span>
          </li>
        ))}
      </ol>

      <TextoK5 x={576} y={572} h={70} tamanho={38} cor={K5_COR.tinta}>
        {regIni}
      </TextoK5>
      {comGrupos ? (
        <>
          <LacunaK5
            teclado={teclado}
            alvo={alvoDe(0)}
            caixas={config.lacunas[0]?.caixas ?? 3}
            max={config.lacunas[0]?.max ?? 3}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={gruposOk || disabled}
            tema={tema}
            left={790}
            top={572}
            disabled={parado || !acabou}
            rotulo="Lacuna dos grupos"
          />
          <TextoK5 x={976} y={572} h={70} tamanho={38} cor={K5_COR.tinta}>
            +
          </TextoK5>
        </>
      ) : null}
      <LacunaK5
        teclado={teclado}
        alvo={alvoDe(restoIdx)}
        caixas={config.lacunas[restoIdx]?.caixas ?? 1}
        max={config.lacunas[restoIdx]?.max ?? 2}
        valor={play.registro[restoIdx]}
        errada={marks.has(`lacuna-${restoIdx}`)}
        certa={disabled}
        tema={tema}
        left={restoX}
        top={572}
        disabled={parado || (comGrupos && !gruposOk)}
        rotulo="Lacuna do resto"
      />
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
