'use client'

import {
  maqConta,
  maqEstados,
  maqInversa,
  maqTexto,
} from '@sistemazero/core/activity-games/explorador/n3'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import { indiceDe, LacunaEmLinha, N3_COR, RotuloN3, TREME_N3, useLacunaAberta } from './n3-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 28 · A máquina (protótipo `I28-Maquina`). A entrada “?”, as duas caixas da máquina em fila
 * (1º passo → 2º passo) e a saída; embaixo de cada caixa, o botão que a desfaz (“desfazer + 5
 * (− 5)”); a tabela de estados (entrada · depois do 1º passo · saída) e a linha do registro. Desfazer
 * o 1º passo antes do último treme, com o porquê. Momento 1: cada desfeito abre a sua conta
 * (“17 − 5 = ☐☐”, “12 ÷ 2 = ☐”) e depois conferir para a frente (“6 × 2 + 5 = ☐☐”). Momento 2:
 * desfeitos os dois, só “entrada = ☐☐”.
 */

const BX = [196, 476] as const
const MY = 196

function Seta({ x1, x2, y, cor }: Readonly<{ x1: number; x2: number; y: number; cor: string }>) {
  return (
    <path
      d={`M${x1} ${y} H${x2 - 4} M${x2 - 16} ${y - 12} L${x2 - 4} ${y} L${x2 - 16} ${y + 12}`}
      stroke={cor}
      strokeWidth="6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

const ENGRENAGEM = (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7zM10.5 2h3l.5 2.6 1.9.8 2.2-1.5 2.1 2.1-1.5 2.2.8 1.9 2.5.4v3l-2.6.5-.8 1.9 1.5 2.2-2.1 2.1-2.2-1.5-1.9.8-.4 2.5h-3l-.5-2.6-1.9-.8-2.2 1.5-2.1-2.1 1.5-2.2-.8-1.9L2 13.5v-3l2.6-.5.8-1.9-1.5-2.2 2.1-2.1 2.2 1.5 1.9-.8z"
      fill="#ffffff"
      fillOpacity=".45"
      fillRule="evenodd"
    />
  </svg>
)

export function MaquinaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_maquina'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const [primeiro, segundo] = config.passos
  const { entrada, meio, saida } = maqEstados(config)
  const tres = config.lacunas.length === 3
  const feito = [play.desfeitos.includes(0), play.desfeitos.includes(1)] as const
  const reg = play.registro
  const okMeio = tres && reg[0] === meio
  const okEnt = tres ? reg[1] === entrada : reg[0] === entrada
  const okConf = tres && reg[2] === saida
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()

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
  /** A lacuna que a jogada pede agora (o teclado abre nela). */
  const pedida = parado
    ? null
    : tres
      ? feito[1] && !okMeio
        ? 0
        : feito[0] && !okEnt
          ? 1
          : okEnt && !okConf
            ? 2
            : null
      : feito[0] && feito[1] && !okEnt
        ? 0
        : null
  useLacunaAberta(teclado, pedida, pedida === null ? 0 : (config.lacunas[pedida] ?? 2))
  const passo = tres ? (!okMeio ? 0 : !okEnt ? 1 : 2) : !feito[1] ? 0 : !feito[0] ? 1 : 2

  function tremer(k: number) {
    setTreme(k)
    timers.limpar()
    timers.depois(() => setTreme(null), 800)
  }
  function desfazer(k: 0 | 1) {
    if (parado) return
    if (pedida !== null) return onSay('Primeiro complete o registro com o teclado.')
    const passoK = k === 0 ? primeiro : segundo
    if (feito[k]) return onSay(`O ${maqTexto(passoK)} já foi desfeito.`)
    if (k === 0 && !feito[1]) {
      onSay(`Desfaça do fim para o começo: o último passo foi ${maqTexto(segundo)}.`)
      return tremer(0)
    }
    decide({ ...play, desfeitos: [...play.desfeitos, k] })
  }

  // A linha do registro: a conta da lacuna aberta (ou a última, certa).
  const mostra = tres
    ? pedida === 0
      ? 0
      : pedida === 1
        ? 1
        : pedida === 2 || okConf
          ? 2
          : null
    : pedida === 0 || okEnt
      ? 0
      : null
  const linhas = tres
    ? [
        ['Registro', `${saida} ${maqTexto(maqInversa(segundo))} =`],
        ['Registro', `${meio} ${maqTexto(maqInversa(primeiro))} =`],
        ['Conferir', `${maqConta(config, entrada ?? '?')} =`],
      ]
    : [['A entrada', 'entrada =']]
  const [regRot, regTxt] = mostra === null ? ['', ''] : (linhas[mostra] ?? ['', ''])
  const meioVisto = tres ? okMeio : okEnt
  const celulas = [
    { cab: 'entrada', v: okEnt ? entrada : null },
    { cab: `depois do ${maqTexto(primeiro)}`, v: meioVisto ? meio : null },
    { cab: 'saída', v: saida },
  ]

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
        <Seta x1={144} x2={BX[0] - 24} y={MY + 60 - 112} cor={tema.edge} />
        <Seta x1={BX[0] + 144} x2={BX[1] - 24} y={MY + 60 - 112} cor={tema.edge} />
        <Seta x1={BX[1] + 140} x2={644} y={MY + 60 - 112} cor={tema.edge} />
      </svg>

      <div
        role="status"
        aria-label={`Entrada: ${okEnt ? entrada : '?'}`}
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(44, MY, 120, 120),
          boxSizing: 'border-box',
          borderRadius: 24,
          zIndex: 6,
          background: okEnt ? N3_COR.verdeClaro : '#ffffff',
          boxShadow: okEnt ? `0 0 0 3px ${N3_COR.verde}` : `0 0 0 3px ${tema.edge}`,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 17, color: N3_COR.cinza }}>entrada</span>
        <span style={{ ...BALOO, fontSize: 56, lineHeight: 1.05, color: tema.deep }}>
          {okEnt ? entrada : '?'}
        </span>
      </div>
      <div
        role="img"
        aria-label={`Saída: ${saida}`}
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(668, MY, 120, 120),
          boxSizing: 'border-box',
          borderRadius: 24,
          zIndex: 6,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.main}`,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 17, color: N3_COR.cinza }}>saída</span>
        <span style={{ ...BALOO, fontSize: 56, lineHeight: 1.05, color: tema.deep }}>{saida}</span>
      </div>

      {config.passos.map((passoK, k) => {
        const f = feito[k]
        const tr = treme === k
        const ordem = k === 0 ? '1º passo' : '2º passo'
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: as duas caixas da máquina são fixas
            key={k}
            role="img"
            aria-label={`${ordem}: ${maqTexto(passoK)}${f ? ', desfeito' : ''}`}
            style={{
              ...pos(BX[k] ?? 0, MY, 160, 120),
              boxSizing: 'border-box',
              borderRadius: 24,
              zIndex: 6,
              background: f ? tema.light : tema.main,
              boxShadow: tr
                ? `0 0 0 5px ${N3_COR.vermelho}`
                : f
                  ? `0 0 0 3px ${tema.edge}`
                  : `0 8px 0 ${tema.step}`,
              animation: tr ? TREME_N3 : undefined,
            }}
          >
            <span
              className="absolute"
              style={{ ...NUNITO, left: 14, top: 9, fontSize: 15, color: f ? tema.deep : '#fff' }}
            >
              {ordem}
            </span>
            {f ? null : (
              <span className="absolute" style={{ right: 10, top: 8 }}>
                {ENGRENAGEM}
              </span>
            )}
            <span
              className="absolute text-center"
              style={{
                ...BALOO,
                left: 0,
                right: 0,
                top: 34,
                fontSize: 54,
                lineHeight: 1.1,
                color: f ? tema.deep : '#fff',
                whiteSpace: 'nowrap',
              }}
            >
              {maqTexto(passoK)}
            </span>
          </div>
        )
      })}

      {config.passos.map((passoK, k) => {
        const f = feito[k]
        const tr = treme === k
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os dois botões da máquina são fixos
            key={k}
            type="button"
            aria-label={`Desfazer ${maqTexto(passoK)}`}
            disabled={parado}
            onClick={() => desfazer(k === 0 ? 0 : 1)}
            className="flex flex-col items-center justify-center border-0 p-0 active:translate-y-1"
            style={{
              ...pos((BX[k] ?? 0) - 10, 334, 180, 88),
              borderRadius: 22,
              cursor: 'pointer',
              zIndex: 6,
              background: tr ? N3_COR.vermelhoClaro : f ? N3_COR.verdeClaro : '#ffffff',
              boxShadow: tr
                ? `0 0 0 4px ${N3_COR.vermelho}, 0 7px 0 4px ${N3_COR.vermelhoEscuro}`
                : f
                  ? `0 0 0 3px ${N3_COR.verde}`
                  : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              animation: tr ? TREME_N3 : undefined,
            }}
          >
            <span style={{ ...NUNITO, fontSize: 18, color: N3_COR.tinta, whiteSpace: 'nowrap' }}>
              {f ? 'desfeito' : `desfazer ${maqTexto(passoK)}`}
            </span>
            <span
              style={{
                ...BALOO,
                fontSize: 30,
                lineHeight: 1.1,
                color: f ? N3_COR.verdeEscuro : tema.main,
                whiteSpace: 'nowrap',
              }}
            >
              ({maqTexto(maqInversa(passoK))})
            </span>
          </button>
        )
      })}

      <div
        role="group"
        aria-label="Tabela de estados"
        className="flex overflow-hidden"
        style={{
          ...pos(44, 440, 744, 112),
          boxSizing: 'border-box',
          borderRadius: 22,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        {celulas.map((c, i) => {
          const visto = c.v != null
          const saidaCol = i === 2
          return (
            <div
              key={c.cab}
              role="group"
              aria-label={`${c.cab}: ${visto ? c.v : '?'}`}
              className="flex flex-1 flex-col"
              style={{ borderLeft: i ? `3px solid ${tema.light}` : 'none' }}
            >
              <span
                className="grid place-items-center"
                style={{
                  ...NUNITO,
                  height: 38,
                  background: tema.bg,
                  fontSize: 18,
                  color: tema.deep,
                }}
              >
                {c.cab}
              </span>
              <span
                className="grid flex-1 place-items-center"
                style={{
                  ...BALOO,
                  fontSize: 44,
                  background: visto && !saidaCol ? N3_COR.verdeClaro : '#ffffff',
                  color: saidaCol ? tema.deep : visto ? N3_COR.verdeEscuro : N3_COR.apagado,
                }}
              >
                {visto ? c.v : '?'}
              </span>
            </div>
          )
        })}
      </div>

      {mostra !== null ? (
        <div
          className="flex items-center justify-center whitespace-nowrap"
          style={{
            ...pos(44, 566, 744, 76),
            ...BALOO,
            gap: 14,
            fontSize: 40,
            color: N3_COR.tinta,
            zIndex: 6,
          }}
        >
          <RotuloN3 cor={tema.deep}>{regRot}</RotuloN3>
          {regTxt}
          <LacunaEmLinha
            teclado={teclado}
            indice={mostra}
            max={config.lacunas[mostra] ?? 2}
            valor={reg[mostra]}
            errada={marks.has(`lacuna-${mostra}`)}
            certa={(mostra === 2 ? okConf : !tres || mostra === 1 ? okEnt : okMeio) || disabled}
            tema={tema}
            disabled={parado || pedida !== mostra}
            rotulo={`Lacuna: ${regTxt}`}
            largura={52}
            altura={68}
            tamanho={42}
          />
        </div>
      ) : null}

      <div
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(868, 196, 288, 88),
          boxSizing: 'border-box',
          borderRadius: 22,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 16, color: N3_COR.cinza }}>a máquina faz</span>
        <span
          style={{
            ...BALOO,
            fontSize: 32,
            lineHeight: 1.15,
            color: tema.deep,
            whiteSpace: 'nowrap',
          }}
        >
          {maqConta(config, '?')} = {saida}
        </span>
      </div>
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} left={844} top={188} />
    </QuadroAula>
  )
}
