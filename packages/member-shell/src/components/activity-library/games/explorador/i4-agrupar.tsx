'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  agruparAlunos,
  agruparContei,
  agruparTotal,
} from '@sistemazero/core/activity-games/explorador/i4'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL4,
  arrastavel,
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
import type { ExploradorGameProps } from './tipos'

/**
 * I15 · Agrupar e repartir (protótipos `I15-Agrupar` e `I15-Agrupar-celular`). Sem Conferir: tudo
 * se decide nas cartas e no brinquedo. R1: tocar em cada caixa (e nos soltos) leva os biscoitos
 * para a mesa e o contador acende verde ao chegar a 29 (a etapa 1); depois tocar num prato vazio
 * põe 6 (ou arrastar da mesa); as cartas dizem quantos pratos ficam cheios. R2: o auditório,
 * tocar numa fileira conta de 8 em 8; “Sobram/Faltam” e a carta (confere com as duas). Brinquedo
 * do cartão: os alunos em barras de 10 e “Encher uma van” até não sobrar ninguém.
 */

type Config = FaiscaGameConfigOf<'agrupar'>

function Biscoito({ size }: Readonly<{ size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="block">
      <path
        d="M9 20h22l-4 17H13z"
        fill="#c98d4a"
        stroke="#7a5428"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M15 22l1 13M20 22v13M25 22l-1 13" stroke="#7a5428" strokeWidth="1.6" />
      <path
        d="M6 21c0-9 6-15 14-15s14 6 14 15z"
        fill="#f9a8cb"
        stroke="#b03a72"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="6" r="3.4" fill="#cf3f36" />
    </svg>
  )
}

function Cadeira({ size, cor }: Readonly<{ size: number; cor: string }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect
        x="7"
        y="3"
        width="18"
        height="14"
        rx="4"
        fill={cor}
        stroke="#7a2806"
        strokeWidth="2.4"
      />
      <rect
        x="4"
        y="16"
        width="24"
        height="6"
        rx="3"
        fill={cor}
        stroke="#7a2806"
        strokeWidth="2.4"
      />
      <path d="M8 22v8M24 22v8" stroke="#7a2806" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

const VAN_D = {
  corpo: 'M6 14q0-8 8-8h52q6 0 10 5l14 16q4 4 4 10v11q0 4-4 4H10q-4 0-4-4z',
  vidros: 'M16 14h18v14H16zM40 14h20v14H40zM66 14h4l12 14H66z',
}
function VanPaths() {
  return (
    <>
      <path
        d={VAN_D.corpo}
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d={VAN_D.vidros}
        fill="#cfe3ff"
        stroke="#0f1a33"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="52" r="8" fill="#0f1a33" />
      <circle cx="76" cy="52" r="8" fill="#0f1a33" />
      <circle cx="26" cy="52" r="3" fill="#fff" />
      <circle cx="76" cy="52" r="3" fill="#fff" />
    </>
  )
}
function Van({ w }: Readonly<{ w: number }>) {
  return (
    <svg
      width={w}
      height={Math.round(w * 0.62)}
      viewBox="0 0 100 62"
      aria-hidden="true"
      className="block"
    >
      <VanPaths />
    </svg>
  )
}

export function AgruparGame(props: ExploradorGameProps<'agrupar'>) {
  if (props.config.stage === 'desenho') return <AuditorioGame {...props} />
  if (props.config.stage === 'brinquedo') return <VansGame {...props} />
  return <PratosGame {...props} />
}

// ── R1: caixas, mesa e pratos ────────────────────────────────────────────────────────────────

function PratosGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'agrupar'>) {
  const [medida, retrato] = useRetrato()
  const caixas = config.caixas ?? 3
  const porCaixa = config.porCaixa ?? 8
  const soltos = config.soltos ?? 0
  const prato = config.prato ?? 6
  const total = agruparTotal(config)
  const contei = agruparContei(config, play)
  const nosPratos = play.pratos.reduce((a, b) => a + b, 0)
  const mesa = contei - nosPratos
  const etapa1 = contei === total
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const L = retrato
    ? {
        caixa: (i: number) => [8 + i * 90, 8, 80, 84] as const,
        cxFs: [34, 17, 13] as const,
        cont: [8, 104, 350, 44] as const,
        contFs: 20,
        luz: 18,
        mesa: [8, 158, 350, 92] as const,
        mcup: { s: 22, gx: 27, gy: 26, cols: 12, ox: 10, oy: 6 },
        mesaFs: 15,
        prato: (k: number) => [8 + (k % 3) * 121, 260 + Math.floor(k / 3) * 88, 108, 82] as const,
        pcup: { s: 22, gx: 24, ox: 18, oy: 14, gy: 26 },
        badge: [24, 15] as const,
        q: [10, 440] as const,
        qFs: 19,
        cartas: { x: 8, y: 468, w: 80, h: 80, size: 38, gap: 10, largura: 350 },
        H: 556,
      }
    : {
        caixa: (i: number) => [24 + i * 184, 18, 168, 120] as const,
        cxFs: [52, 24, 18] as const,
        cont: [760, 18, 368, 120] as const,
        contFs: 28,
        luz: 26,
        mesa: [24, 160, 704, 140] as const,
        mcup: { s: 36, gx: 44, gy: 50, cols: 15, ox: 18, oy: 20 },
        mesaFs: 19,
        prato: (k: number) => [24 + k * 119, 362, 108, 108] as const,
        pcup: { s: 30, gx: 28, ox: 12, oy: 24, gy: 32 },
        badge: [32, 20] as const,
        q: [760, 168] as const,
        qFs: 26,
        cartas: { x: 760, y: 218, w: 170, h: 100, size: 50, gap: 16, largura: 360 },
        H: PALCO.largo.H,
      }

  const falarContagem = (agora: number, pre: string) =>
    onSay(
      agora === total
        ? `${total} biscoitos na mesa! Agora encha pratos de ${prato}.`
        : `${pre}${agora}.`,
    )
  function abrir(i: number) {
    if (play.abertas.includes(i)) {
      onSay('Essa caixa já está aberta.')
      return
    }
    onPlay({ ...play, abertas: [...play.abertas, i] })
    falarContagem(contei + porCaixa, `Mais ${porCaixa}: `)
  }
  function abrirSoltos() {
    if (play.soltos) {
      onSay('Os soltos já estão na mesa.')
      return
    }
    onPlay({ ...play, soltos: true })
    falarContagem(contei + soltos, `Mais ${soltos}: `)
  }
  function encher(k: number) {
    if (!etapa1) {
      onSay('Primeiro abra as caixas e conte tudo.')
      return
    }
    const atual = play.pratos[k] ?? 0
    if (atual) {
      onPlay({ ...play, pratos: play.pratos.map((v, i) => (i === k ? 0 : v)) })
      onSay('Os biscoitos voltaram para a mesa.')
      return
    }
    if (!mesa) {
      onSay('A mesa está vazia.')
      return
    }
    const q = Math.min(prato, mesa)
    const pratos = play.pratos.map((v, i) => (i === k ? q : v))
    onPlay({ ...play, pratos })
    const cheios = pratos.filter((v) => v === prato).length
    onSay(
      q < prato
        ? `Esse prato ficou com ${q}: não está cheio.`
        : `${cheios} ${cheios === 1 ? 'prato cheio' : 'pratos cheios'}. Na mesa: ${mesa - q}.`,
    )
  }
  function tocarMesa() {
    if (!etapa1) {
      onSay('Primeiro abra as caixas e conte tudo.')
      return
    }
    const k = play.pratos.indexOf(0)
    if (k < 0) {
      onSay('Todos os pratos estão ocupados.')
      return
    }
    encher(k)
  }
  const drag = useFaiscaDrag(
    (_item, target) => {
      if (!target.startsWith('prato-')) return
      const k = Number(target.slice(6))
      if (play.pratos[k]) {
        onSay('Esse prato já tem biscoitos.')
        return
      }
      encher(k)
    },
    { pode: (_item, alvo) => !play.pratos[Number(alvo.slice(6))] },
  )
  const parcial = play.pratos.findIndex((v) => v > 0 && v < prato)

  return (
    <Palco4 medida={medida} largura={W} altura={L.H}>
      {Array.from({ length: caixas + (soltos ? 1 : 0) }, (_, i) => {
        const solto = i === caixas
        const aberta = solto ? play.soltos : play.abertas.includes(i)
        const [x, y, w, h] = L.caixa(i)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a caixa é a posição
            key={i}
            type="button"
            aria-label={
              solto
                ? aberta
                  ? `Os ${soltos} soltos já estão na mesa`
                  : `${soltos} biscoitos soltos: toque para pôr na mesa`
                : aberta
                  ? 'Caixa aberta, vazia'
                  : `Caixa com ${porCaixa} biscoitos: toque para abrir`
            }
            disabled={disabled}
            onClick={() => (solto ? abrirSoltos() : abrir(i))}
            className="transition active:translate-y-1"
            style={{
              ...em(x, y, w, h),
              padding: 0,
              borderRadius: 18,
              background: aberta ? '#f3e4c8' : solto ? '#b03a72' : '#c2410c',
              boxShadow: aberta
                ? 'inset 0 0 0 3px #c9a978'
                : `0 6px 0 ${solto ? '#7a1f4c' : '#7a2806'}`,
            }}
          >
            {aberta ? (
              <span
                style={{
                  ...BALOO4,
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '30%',
                  textAlign: 'center',
                  fontSize: L.cxFs[1],
                  lineHeight: 1,
                  color: I4.marrom,
                }}
              >
                vazia
              </span>
            ) : (
              <>
                <span
                  style={{
                    position: 'absolute',
                    left: '8%',
                    right: '8%',
                    top: '12%',
                    height: '18%',
                    borderRadius: 8,
                    background: '#e07a3f',
                    boxShadow: '0 0 0 2px #7a2806',
                  }}
                />
                <span
                  style={{
                    ...BALOO4,
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '34%',
                    textAlign: 'center',
                    fontSize: L.cxFs[0],
                    lineHeight: 1,
                    color: '#fff',
                  }}
                >
                  {solto ? soltos : porCaixa}
                </span>
              </>
            )}
            <span
              style={{
                ...NUNITO4,
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 6,
                textAlign: 'center',
                fontSize: L.cxFs[2],
                color: aberta ? I4.marrom : '#fff',
              }}
            >
              {aberta ? 'na mesa' : solto ? 'Soltos' : 'Caixa'}
            </span>
          </button>
        )
      })}
      <div
        aria-live="polite"
        className={cn('flex items-center', marks.has('contador') && 'fg-wrong')}
        style={{
          ...em(L.cont[0], L.cont[1], L.cont[2], L.cont[3]),
          gap: 10,
          padding: '0 14px',
          borderRadius: 22,
          background: etapa1 ? I4.verdeClaro : '#fff',
          boxShadow: etapa1 ? `0 0 0 4px ${I4.verde}` : `0 0 0 3px ${I4.linha}`,
        }}
      >
        <span
          className="shrink-0 rounded-full"
          style={{
            width: L.luz,
            height: L.luz,
            background: etapa1 ? I4.verde : '#e3e8f0',
            boxShadow: `0 0 0 3px #fff, 0 0 0 5px ${etapa1 ? I4.verdeEscuro : '#c9d3e3'}`,
          }}
        />
        <span style={{ ...BALOO4, fontSize: L.contFs, color: I4.funda }}>
          {etapa1 ? `Etapa 1 pronta: ${total} biscoitos!` : `Contei: ${contei}`}
        </span>
      </div>
      {(() => {
        const [x, y, w, h] = L.mesa
        const bound = arrastavel(drag.bind('mesa', disabled || !etapa1 || !mesa), {
          ...em(x, y, w, h),
          padding: 0,
          borderRadius: 20,
          background: '#f3e4c8',
          boxShadow: etapa1 && mesa ? ANEL4.escolhido : '0 0 0 3px #c9a978, 0 6px 0 3px #c9a978',
        })
        return (
          <button
            type="button"
            aria-label={`Mesa com ${mesa} biscoitos. Toque ou arraste para um prato.`}
            disabled={disabled}
            {...bound}
            onClick={drag.tap(tocarMesa)}
          >
            {Array.from({ length: mesa }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
                key={i}
                style={em(
                  L.mcup.ox + (i % L.mcup.cols) * L.mcup.gx,
                  L.mcup.oy + Math.floor(i / L.mcup.cols) * L.mcup.gy,
                )}
              >
                <Biscoito size={L.mcup.s} />
              </span>
            ))}
            <span
              style={{
                ...NUNITO4,
                position: 'absolute',
                right: 12,
                bottom: 6,
                fontSize: L.mesaFs,
                color: I4.marrom,
              }}
            >
              {`Mesa: ${mesa}`}
            </span>
          </button>
        )
      })()}
      {retrato ? null : (
        <span style={{ ...NUNITO4, ...em(26, 320), fontSize: 20, color: I4.marrom }}>
          {`Pratos de ${prato}: toque num prato vazio ou arraste da mesa.`}
        </span>
      )}
      {play.pratos.map((q, k) => {
        const [x, y, w, h] = L.prato(k)
        const cheio = q === prato
        const mostra = (marks.has('parcial') && k === parcial) || (marks.has('cheios') && cheio)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: o prato é a posição
            key={k}
            type="button"
            data-fg-drop={`prato-${k}`}
            aria-label={`Prato ${k + 1}${q ? ` com ${q}${cheio ? ', cheio' : ', não está cheio'}. Toque para devolver.` : `, vazio. Toque para pôr ${prato}.`}`}
            disabled={disabled}
            onClick={() => encher(k)}
            className={cn('transition active:translate-y-1', mostra && 'fg-wrong')}
            style={{
              ...em(x, y, w, h),
              padding: 0,
              borderRadius: '50%',
              background: '#fff',
              boxShadow: !q
                ? 'inset 0 0 0 3px #d6deea, 0 4px 0 0 #b9c6d9'
                : cheio
                  ? `0 0 0 4px ${I4.verde}, 0 4px 0 4px ${I4.verdeEscuro}`
                  : '0 0 0 4px #e8a317, 0 4px 0 4px #b98100',
            }}
          >
            <span
              style={{
                position: 'absolute',
                inset: '12% 10%',
                borderRadius: '50%',
                boxShadow: 'inset 0 0 0 2px #d6deea',
              }}
            />
            {Array.from({ length: q }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: biscoitos iguais
                key={i}
                style={em(
                  L.pcup.ox + (i % 3) * L.pcup.gx,
                  L.pcup.oy + Math.floor(i / 3) * L.pcup.gy,
                )}
              >
                <Biscoito size={L.pcup.s} />
              </span>
            ))}
            {q ? (
              <span
                className="grid place-items-center"
                style={{
                  ...BALOO4,
                  position: 'absolute',
                  right: -4,
                  top: -6,
                  minWidth: L.badge[0],
                  height: L.badge[0],
                  borderRadius: 999,
                  background: cheio ? I4.verde : '#e8a317',
                  color: '#fff',
                  fontSize: L.badge[1],
                  lineHeight: 1,
                }}
              >
                {q}
              </span>
            ) : null}
          </button>
        )
      })}
      <Texto x={L.q[0]} y={L.q[1]} w={retrato ? 350 : 360} size={L.qFs}>
        {`Quantos pratos ficam cheios?`}
      </Texto>
      <Cartas4
        options={config.options ?? []}
        escolha={play.resposta}
        marks={marks}
        disabled={disabled}
        onPick={(resposta) => (onDecide ?? onPlay)({ ...play, resposta })}
        {...L.cartas}
        legenda="Quantos pratos ficam cheios?"
      />
    </Palco4>
  )
}

// ── R2: o auditório ──────────────────────────────────────────────────────────────────────────

function AuditorioGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'agrupar'>) {
  const [medida, retrato] = useRetrato()
  const fileiras = config.fileiras ?? 6
  const porFileira = config.porFileira ?? 8
  const criancas = config.criancas ?? 50
  const comparar = marks.has('comparar')
  // No erro, o material mostra todas as fileiras contadas (48 contra 50).
  const contadas = comparar
    ? [
        ...play.contadas,
        ...Array.from({ length: fileiras }, (_, i) => i).filter((i) => !play.contadas.includes(i)),
      ]
    : play.contadas
  const n = contadas.length * porFileira
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const L = retrato
    ? {
        fil: (i: number) => [8, 46 + i * 59, 350, 56] as const,
        cad: 30,
        gap: 3,
        pad: 8,
        fs: 26,
        pal: [
          [8, 402, 170, 66],
          [188, 402, 170, 66],
        ] as const,
        palFs: 24,
        cartas: { x: 8, y: 478, w: 80, h: 68, size: 34, gap: 10, largura: 350 },
        H: 556,
      }
    : {
        fil: (i: number) => [24, 20 + i * 85, 600, 76] as const,
        cad: 46,
        gap: 8,
        pad: 14,
        fs: 36,
        pal: [
          [656, 220, 226, 80],
          [902, 220, 226, 80],
        ] as const,
        palFs: 32,
        cartas: { x: 654, y: 364, w: 108, h: 96, size: 48, gap: 14, largura: 480 },
        H: PALCO.largo.H,
      }
  function contar(i: number) {
    if (play.contadas.includes(i)) {
      onSay(`Essa fileira já foi contada: ${play.contadas.length * porFileira} até agora.`)
      return
    }
    const agora = (play.contadas.length + 1) * porFileira
    onPlay({ ...play, contadas: [...play.contadas, i] })
    onSay(
      agora === fileiras * porFileira
        ? `${agora} cadeiras! E vêm ${criancas} crianças.`
        : String(agora),
    )
  }
  function escolher(next: { palavra?: 'sobram' | 'faltam'; resposta?: number }) {
    const jogada = { ...play, ...next }
    if (jogada.palavra !== null && jogada.resposta !== null) (onDecide ?? onPlay)(jogada)
    else {
      onPlay(jogada)
      onSay(
        jogada.palavra === null
          ? 'Escolha também: sobram ou faltam?'
          : 'Agora escolha quantas nas cartas.',
      )
    }
  }
  const pill = (texto: string, live: boolean, fundo = '#fff', pisca = false) => (
    <span
      aria-live={live ? 'polite' : undefined}
      className={cn(pisca && 'fg-wrong')}
      style={{
        padding: retrato ? '2px 10px' : '2px 14px',
        borderRadius: retrato ? 12 : 14,
        background: fundo,
        boxShadow: retrato ? `0 0 0 2px ${I4.linha}` : undefined,
      }}
    >
      {texto}
    </span>
  )
  const cadeirasTxt = `${n}${comparar ? ` < ${criancas}` : ''}`
  const fundoCmp = comparar
    ? I4.vermelhoClaro
    : n === fileiras * porFileira
      ? I4.verdeClaro
      : '#fff'

  return (
    <Palco4 medida={medida} largura={W} altura={L.H}>
      {retrato ? (
        <div
          className="flex items-center"
          style={{ ...BALOO4, ...em(8, 6, 350, 36), gap: 8, fontSize: 18, color: I4.funda }}
        >
          {pill(`Vêm ${criancas} crianças`, false)}
          {pill(`Cadeiras: ${cadeirasTxt}`, true, fundoCmp, comparar)}
        </div>
      ) : (
        <>
          <div
            style={{
              ...BALOO4,
              ...em(652, 20, 476, 132),
              borderRadius: 26,
              background: '#fff',
              boxShadow: `0 0 0 3px ${I4.linha}`,
              padding: '14px 22px',
              color: I4.funda,
            }}
          >
            <span
              style={{ display: 'block', fontSize: 32, lineHeight: 1.2 }}
            >{`Vêm ${criancas} crianças.`}</span>
            <span style={{ display: 'inline-block', marginTop: 6, fontSize: 30, lineHeight: 1.2 }}>
              {pill(`Cadeiras contadas: ${cadeirasTxt}`, true, fundoCmp, comparar)}
            </span>
          </div>
          <Texto x={656} y={178} size={26}>
            Sobram ou faltam cadeiras?
          </Texto>
          <Texto x={656} y={322} size={26}>
            Quantas?
          </Texto>
        </>
      )}
      {Array.from({ length: fileiras }, (_, i) => {
        const ord = contadas.indexOf(i)
        const cont = ord >= 0
        const [x, y, w, h] = L.fil(i)
        const acende = marks.has('fila') && i === 0
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a fileira é a posição
            key={i}
            type="button"
            aria-label={`Fileira ${i + 1}, ${porFileira} cadeiras${cont ? `, contada: ${(ord + 1) * porFileira}` : '. Toque para contar.'}`}
            disabled={disabled}
            onClick={() => contar(i)}
            className={cn(
              'flex items-center transition active:translate-y-1',
              acende && 'fg-wrong',
            )}
            style={{
              ...em(x, y, w, h),
              gap: L.gap,
              padding: `0 ${L.pad}px`,
              borderRadius: 16,
              background: cont ? '#fff3e8' : '#fff',
              boxShadow: acende
                ? ANEL4.alerta
                : cont
                  ? `0 0 0 3px ${I4.borda}, 0 5px 0 3px ${I4.borda}`
                  : '0 0 0 3px #d6deea, 0 5px 0 3px #b9c6d9',
            }}
          >
            {Array.from({ length: porFileira }, (_, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: cadeiras iguais
              <Cadeira key={k} size={L.cad} cor={cont ? '#f6a26b' : '#fff'} />
            ))}
            <span
              style={{
                ...BALOO4,
                flex: 1,
                textAlign: 'right',
                fontSize: L.fs,
                lineHeight: 1,
                color: I4.funda,
              }}
            >
              {cont ? (ord + 1) * porFileira : ''}
            </span>
          </button>
        )
      })}
      {(
        [
          ['sobram', 'Sobram'],
          ['faltam', 'Faltam'],
        ] as const
      ).map(([p, texto], i) => {
        const on = play.palavra === p
        const ruim = on && marks.has('palavra')
        const [x, y, w, h] = L.pal[i] ?? L.pal[0]
        return (
          <button
            key={p}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => escolher({ palavra: p })}
            className={cn('transition active:translate-y-1', ruim && 'fg-wrong')}
            style={{
              ...BALOO4,
              ...em(x, y, w, h),
              borderRadius: 20,
              fontSize: L.palFs,
              color: I4.funda,
              background: ruim ? I4.vermelhoClaro : on ? I4.amareloClaro : '#fff',
              boxShadow: ruim ? ANEL4.errado : on ? ANEL4.escolhido : ANEL4.carta,
            }}
          >
            {texto}
          </button>
        )
      })}
      <Cartas4
        options={config.options ?? []}
        escolha={play.resposta}
        marks={marks}
        disabled={disabled}
        onPick={(resposta) => escolher({ resposta })}
        {...L.cartas}
        legenda="Quantas?"
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: as vans ───────────────────────────────────────────────────────────

function VansGame({ config, play, disabled, mode, onPlay, onSay }: ExploradorGameProps<'agrupar'>) {
  const [medida, retrato] = useRetrato()
  const alunos = agruparAlunos(config)
  const van = config.van ?? 10
  const levados = Math.min(alunos, play.vans * van)
  const restantes = alunos - levados
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  function encher() {
    if (!restantes) {
      onSay('Não sobrou ninguém.')
      return
    }
    const vans = play.vans + 1
    const rest = Math.max(0, alunos - vans * van)
    onPlay({ ...play, vans })
    onSay(
      !rest
        ? `Ninguém ficou de fora: ${vans} vans! Volte ao cartão e escolha.`
        : rest < van
          ? `${vans} vans cheias. Ainda faltam ${rest} alunos!`
          : `${vans} ${vans === 1 ? 'van' : 'vans'}. Esperando: ${rest}.`,
    )
  }
  const cheias = Math.floor(restantes / van)
  const resto = restantes % van
  const barras = [...Array<number>(cheias).fill(van), ...(resto ? [resto] : [])]
  const vagas = Math.min(Math.ceil(alunos / van), play.vans + (restantes ? 1 : 0))
  const B = retrato
    ? {
        x: (i: number) => 10 + (i % 2) * 176,
        y: (i: number) => 46 + Math.floor(i / 2) * 34,
        h: 14,
        g: 2,
        p: 3,
        d: 12,
      }
    : {
        x: (i: number) => 36 + (i % 2) * 240,
        y: (i: number) => 84 + Math.floor(i / 2) * 58,
        h: 22,
        g: 4,
        p: 4,
        d: 18,
      }
  const V = retrato
    ? {
        x: (i: number) => 8 + (i % 4) * 90,
        y: (i: number) => 228 + Math.floor(i / 4) * 86,
        w: 80,
        h: 76,
        vw: 64,
        vx: 8,
        vy: 4,
        fs: 18,
        nb: 4,
      }
    : {
        x: (i: number) => 536 + (i % 4) * 148,
        y: (i: number) => 78 + Math.floor(i / 4) * 136,
        w: 130,
        h: 118,
        vw: 104,
        vx: 13,
        vy: 8,
        fs: 26,
        nb: 8,
      }
  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 500 : 440}>
      <Texto x={retrato ? 10 : 36} y={retrato ? 8 : 20} size={retrato ? 19 : 28}>
        {`${config.turmas} turmas de ${config.porTurma}: `}
        <b aria-live="polite">{restantes ? `${restantes} esperando` : 'ninguém esperando'}</b>
      </Texto>
      <div role="img" aria-label={`${restantes} alunos esperando`}>
        {barras.map((q, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: barras iguais
            key={i}
            className="flex"
            style={{
              ...em(B.x(i), B.y(i)),
              height: B.h + 2 * B.p,
              gap: B.g,
              padding: B.p,
              borderRadius: 999,
              background: '#fff',
              boxShadow: `0 0 0 2px ${I4.borda}`,
            }}
          >
            {Array.from({ length: q }, (_, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: alunos iguais
                key={k}
                className="rounded-full"
                style={{ width: B.d, height: B.d, background: '#1b5cf3' }}
              />
            ))}
          </span>
        ))}
      </div>
      <Texto x={retrato ? 10 : 536} y={retrato ? 196 : 20} size={retrato ? 19 : 28}>
        {`Vans: ${play.vans} · cada uma leva ${van}`}
      </Texto>
      {Array.from({ length: vagas }, (_, i) => {
        const q = i < play.vans ? Math.min(van, alunos - i * van) : null
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a van é a posição
            key={i}
            role="img"
            aria-label={q === null ? 'Lugar de van vazio' : `Van ${i + 1} com ${q} alunos`}
            style={{
              ...em(V.x(i), V.y(i), V.w, V.h),
              borderRadius: 16,
              background: q === null ? 'transparent' : '#fff',
              boxShadow:
                q === null
                  ? `inset 0 0 0 3px ${I4.borda}`
                  : `0 0 0 3px ${q === van ? I4.verde : '#e8a317'}`,
            }}
          >
            {q === null ? null : (
              <>
                <span style={em(V.vx, V.vy)}>
                  <Van w={V.vw} />
                </span>
                <span
                  style={{
                    ...BALOO4,
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: V.nb,
                    textAlign: 'center',
                    fontSize: V.fs,
                    lineHeight: 1,
                    color: I4.funda,
                  }}
                >
                  {q}
                </span>
              </>
            )}
          </span>
        )
      })}
      <Botao4
        label="Encher uma van"
        primario
        disabled={disabled || mode === 'still'}
        onClick={encher}
        x={retrato ? 8 : 36}
        y={retrato ? 410 : 358}
        w={retrato ? 350 : 380}
        h={retrato ? 80 : 68}
        size={retrato ? 20 : 22}
      />
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function AgruparFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const turmas = config.turmas ?? 3
  const por = config.porTurma ?? 25
  const van = config.van ?? 10
  const q = `Uma escola tem ${turmas} turmas de ${por} alunos. Cada van leva ${van} alunos. Quantas vans, no mínimo, para levar todos?`
  const turma = (x: number, y: number, w: number, h: number, fs: number, i: number) => (
    <g key={i}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="12"
        fill="#fff"
        stroke={I4.borda}
        strokeWidth="3"
      />
      <TextoSvg x={x + w / 2} y={y + h * 0.45} size={fs} baloo cor={I4.funda}>
        {por}
      </TextoSvg>
      <TextoSvg x={x + w / 2} y={y + h * 0.82} size={Math.round(fs * 0.5)} cor={I4.cinza}>
        alunos
      </TextoSvg>
    </g>
  )
  return (
    <div ref={medida}>
      <FiguraI4 retrato={retrato} label={q}>
        {retrato ? (
          <>
            <TextoSvg x={171} y={26} size={16}>
              {`Uma escola tem ${turmas} turmas de ${por} alunos.`}
            </TextoSvg>
            <TextoSvg x={171} y={48} size={16}>
              {`Cada van leva ${van} alunos. Quantas vans,`}
            </TextoSvg>
            <TextoSvg x={171} y={70} size={16}>
              no mínimo, para levar todos?
            </TextoSvg>
            {Array.from({ length: turmas }, (_, i) => turma(14 + i * 70, 92, 62, 70, 30, i))}
            <g transform="translate(232 92) scale(.96)">
              <VanPaths />
            </g>
            <TextoSvg x={280} y={186} size={20} baloo cor={I4.funda}>
              {`leva ${van}`}
            </TextoSvg>
            <TextoSvg x={115} y={198} size={15} cor={I4.cinza}>
              {`${turmas} turmas`}
            </TextoSvg>
            <TextoSvg x={171} y={226} size={20} baloo>
              Quantas vans?
            </TextoSvg>
          </>
        ) : (
          <>
            <TextoSvg x={552} y={40} size={26}>
              {`Uma escola tem ${turmas} turmas de ${por} alunos. Cada van leva ${van} alunos.`}
            </TextoSvg>
            <TextoSvg x={552} y={76} size={26}>
              Quantas vans, no mínimo, para levar todos?
            </TextoSvg>
            {Array.from({ length: turmas }, (_, i) => turma(150 + i * 150, 104, 130, 130, 56, i))}
            <path
              d="M620 170h70M674 154l18 16-18 16"
              stroke="#c2410c"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g transform="translate(730 110) scale(1.6)">
              <VanPaths />
            </g>
            <TextoSvg x={1010} y={172} size={34} baloo cor={I4.funda}>
              {`leva ${van}`}
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function agruparCartao(config: Config) {
  return config.card ? <AgruparFigura config={config} /> : null
}
