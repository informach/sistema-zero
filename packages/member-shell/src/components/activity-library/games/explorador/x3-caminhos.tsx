'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  aulaExpCaminhosConta,
  aulaExpCaminhosGaleria,
} from '@sistemazero/core/activity-games/explorador/x3'
import { useRef } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX3Arrasto,
  useX3Aviso,
  X3_COR,
  X3_ESTRELA,
  X3_ROXO,
  X3Cartas,
  X3Contador,
  X3Prancha,
  X3Rotulo,
} from './x3-comum'

/**
 * Aula 10 · Os caminhos da malha (protótipo `E10-Caminhos`). A malha de pontos, a partida embaixo
 * à esquerda e a estrela em cima à direita. Tocar no próximo ponto vizinho anda um passo (só para
 * a direita ou para cima; tocar no ponto anterior desfaz); arrastar o lápis também anda. O passo
 * que volta ou que pula um ponto é recusado na hora (o ponto treme e o Zappy diz o porquê). Cada
 * caminho que chega à estrela decide: no momento 1, o primeiro abre “quantos passos?” (`etapa-2`;
 * 3 e 5 piscam os números do caminho) e o acerto pede outro (`etapa-3`); o repetido faz a sua
 * miniatura da galeria tremer (`feito-N`) e sai no toque seguinte.
 */

type Props = ExploradorGameProps<'aula_exp_caminhos'>
type Play = FaiscaGamePlayOf<'aula_exp_caminhos'>
const T = X3_ROXO

/** Onde fica a malha (o canto de cima à esquerda) e a galeria, na área do protótipo. */
const X0 = 141
const PALETA = ['#6d3bf5', '#ff8a3d', '#0f9a55', '#1b5cf3', '#c2410c', '#a3195b']
const SETA_DIREITA = 'M5 12h12M12 6l6 6-6 6'
const SETA_CIMA = 'M12 19V7M6 12l6-6 6 6'
const LAPIS = (
  <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"
      fill="#ffc02e"
      stroke="#0f1a33"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M4 20l1.2-4.6 3.4 3.4z" fill="#0f1a33" />
  </svg>
)

type Ponto = readonly [number, number]

export function CaminhosGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const [ref, retrato] = useRetrato(740)
  const galX = retrato ? 44 : 616
  const galY = retrato ? 618 : 168
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { direita, cima } = config
  // Dê espaço ao número desenhado acima do trecho superior, abaixo do contador.
  const Y0 = retrato ? 152 : 118
  const G = Math.min(150, Math.floor((retrato ? 268 : 300) / Math.max(direita, cima)))
  const total = direita + cima
  const galeria = aulaExpCaminhosGaleria(play.feitos)
  const ultimo = play.feitos.at(-1)
  const repetiu = ultimo !== undefined && play.feitos.indexOf(ultimo) < play.feitos.length - 1
  // Momento 1: depois do primeiro caminho, a pergunta fica aberta até a carta certa (o número de
  // passos é público: os da direita mais os de cima).
  const pergunta = Boolean(config.cartas) && play.feitos.length >= 1 && play.resposta !== total
  const caminho = pergunta ? (play.feitos[0] ?? '') : play.atual
  const [ruim, acenderRuim] = useX3Aviso<string>()
  /** O caminho em andamento mais recente (o lápis pode andar duas casas antes de a tela voltar). */
  const atualRef = useRef(play.atual)
  atualRef.current = play.atual

  const pontoDe = (passos: string): Ponto => {
    const conta = aulaExpCaminhosConta(passos)
    return [conta.direita, cima - conta.cima]
  }
  const px = ([i, j]: Ponto) => [X0 + i * G, Y0 + j * G] as const
  const pontos = (passos: string): Ponto[] =>
    Array.from({ length: passos.length + 1 }, (_, k) => pontoDe(passos.slice(0, k)))
  const trilha = pontos(caminho)
  const fim = trilha.at(-1) ?? [0, cima]

  /** A jogada sem o caminho repetido (a tela o tira no toque seguinte; os outros ficam). */
  const limpa = (): Play => (repetiu ? { ...play, feitos: play.feitos.slice(0, -1) } : play)

  function tocar(i: number, j: number, arrasto = false) {
    if (parado) return
    if (pergunta) {
      if (!arrasto) onSay('Primeiro responda: quantos passos?')
      return
    }
    const atual = atualRef.current
    const [fx, fy] = pontoDe(atual)
    if (i === fx && j === fy) {
      if (!arrasto) onSay('Toque num ponto ao lado: para a direita ou para cima.')
      return
    }
    if (atual.length && !arrasto) {
      const [ax, ay] = pontoDe(atual.slice(0, -1))
      if (ax === i && ay === j) {
        desfazer()
        return
      }
    }
    const dx = i - fx
    const dy = j - fy
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      if (!arrasto) {
        acenderRuim(`${i}-${j}`)
        onSay('Um passo de cada vez: toque num ponto vizinho.')
      }
      return
    }
    if (dx < 0 || dy > 0) {
      if (!arrasto) {
        acenderRuim(`${i}-${j}`)
        onSay('Esse passo volta. Só vale para a direita ou para cima.')
      }
      return
    }
    const novo = `${atual}${dx === 1 ? 'R' : 'U'}`
    atualRef.current = novo
    const base = limpa()
    if (novo.length === total) {
      atualRef.current = ''
      decide({ ...base, feitos: [...base.feitos, novo], atual: '' })
      return
    }
    onPlay({ ...base, atual: novo })
    if (novo.length === 1 && !arrasto) onSay('Isso. E o próximo passo?')
  }
  function desfazer() {
    if (parado) return
    if (pergunta) {
      onSay('Primeiro responda: quantos passos?')
      return
    }
    if (!play.atual) {
      onSay('O caminho ainda não começou.')
      return
    }
    atualRef.current = play.atual.slice(0, -1)
    onPlay({ ...limpa(), atual: atualRef.current })
  }

  // O lápis: anda quando o dedo passa por um ponto vizinho permitido. Enquanto o dedo arrasta, ele
  // segue o dedo a partir de onde estava quando o arraste começou.
  const [lx, ly] = px(fim)
  const origemLapis = useRef<readonly [number, number] | null>(null)
  const drag = useX3Arrasto(
    () => {
      origemLapis.current = null
    },
    (_item, dx, dy) => {
      origemLapis.current ??= [lx, ly]
      const cx = origemLapis.current[0] + dx
      const cy = origemLapis.current[1] + dy
      for (let j = 0; j <= cima; j++)
        for (let i = 0; i <= direita; i++) {
          const [qx, qy] = px([i, j])
          if ((cx - qx) ** 2 + (cy - qy) ** 2 < 48 * 48) tocar(i, j, true)
        }
    },
  )
  const arrastando = drag.arrasto?.item === 'lapis'
  if (!arrastando) origemLapis.current = null
  const [tx, ty] = arrastando && origemLapis.current ? origemLapis.current : [lx, ly]

  const andando = !pergunta && !parado
  const numeros = trilha.slice(1).map((p, k) => {
    const [ax, ay] = px(trilha[k] ?? p)
    const [bx, by] = px(p)
    const deitado = ay === by
    return {
      x: (ax + bx) / 2 - 22 + (deitado ? 0 : 34),
      y: (ay + by) / 2 - 22 - (deitado ? 34 : 0),
      t: k + 1,
    }
  })
  const vagas = config.meta
  const mostraGaleria = !pergunta
  const sp = 72 / Math.max(direita, cima)
  const mini = (passos: string | null) => {
    const q = ([i, j]: Ponto) => `${36 + i * sp} ${17 + j * sp}`
    let grade = ''
    for (let j = 0; j <= cima; j++) grade += `M${q([0, j])}L${q([direita, j])}`
    for (let i = 0; i <= direita; i++) grade += `M${q([i, 0])}L${q([i, cima])}`
    const d =
      passos === null
        ? ''
        : pontos(passos)
            .map((p, k) => `${k ? 'L' : 'M'}${q(p)}`)
            .join('')
    return { grade, d }
  }

  return (
    <div className="w-full min-w-0" ref={ref}>
      <X3Prancha
        tema={T}
        largura={retrato ? 576 : undefined}
        altura={retrato ? (pergunta ? 770 : config.meta > 3 ? 894 : 764) : undefined}
      >
        <svg
          aria-hidden="true"
          width={retrato ? 576 : 1152}
          height="552"
          viewBox={retrato ? '0 0 576 552' : '0 0 1152 552'}
          style={{ ...em(0, 0), zIndex: 1 }}
        >
          {Array.from({ length: direita * cima }, (_, k) => {
            const i = k % direita
            const j = Math.floor(k / direita)
            return (
              <rect
                key={`q-${i}-${j}`}
                x={X0 + i * G + 16}
                y={Y0 + j * G + 16}
                width={G - 32}
                height={G - 32}
                rx="16"
                fill={T.light}
                opacity=".55"
              />
            )
          })}
          {Array.from({ length: cima + 1 }, (_, j) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha são fixas
              key={`h-${j}`}
              d={`M${X0} ${Y0 + j * G}H${X0 + direita * G}`}
              stroke={T.edge}
              strokeWidth="10"
              strokeLinecap="round"
            />
          ))}
          {Array.from({ length: direita + 1 }, (_, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as colunas da malha são fixas
              key={`v-${i}`}
              d={`M${X0 + i * G} ${Y0}V${Y0 + cima * G}`}
              stroke={T.edge}
              strokeWidth="10"
              strokeLinecap="round"
            />
          ))}
          <path
            d={retrato ? 'M28 520H548' : 'M576 30 V520'}
            stroke={T.edge}
            strokeWidth="3"
            strokeDasharray="8 8"
          />
          {trilha.length > 1 ? (
            <path
              d={trilha.map((p, k) => `${k ? 'L' : 'M'}${px(p).join(' ')}`).join(' ')}
              stroke={T.main}
              strokeWidth="16"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </svg>
        <X3Rotulo x={X0 - 44} y={Y0 + cima * G + 52} tamanho={retrato ? 28 : 20} cor={T.deep}>
          partida
        </X3Rotulo>
        <div
          className="flex items-center gap-[10px]"
          style={{ ...em(retrato ? 25 : 56, 18), zIndex: 2 }}
        >
          <span style={{ ...BALOO, fontSize: 24, color: T.deep }}>só vale</span>
          {[SETA_DIREITA, SETA_CIMA].map((d) => (
            <span
              key={d}
              aria-hidden="true"
              className="grid place-items-center"
              style={{ width: 52, height: 52, borderRadius: 14, background: X3_COR.verde }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d={d}
                  stroke="#fff"
                  strokeWidth="3.2"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          ))}
        </div>

        {Array.from({ length: (direita + 1) * (cima + 1) }, (_, k) => {
          const i = k % (direita + 1)
          const j = Math.floor(k / (direita + 1))
          const [cx, cy] = px([i, j])
          const noCaminho = trilha.some(([a, b]) => a === i && b === j)
          const prox =
            andando && ((i === fim[0] + 1 && j === fim[1]) || (i === fim[0] && j === fim[1] - 1))
          const meta = i === direita && j === 0
          const partida = i === 0 && j === cima
          const errado = ruim === `${i}-${j}`
          const nome = meta
            ? 'Estrela'
            : partida
              ? 'Partida'
              : `Ponto ${i} à direita e ${cima - j} acima`
          return (
            <button
              key={`p-${i}-${j}`}
              type="button"
              aria-label={`${nome}${noCaminho ? ', no caminho' : prox ? ', pode ir' : ''}`}
              disabled={parado}
              onClick={() => tocar(i, j)}
              className={cn('rounded-full border-0 p-0', errado && 'fg-wrong')}
              style={{
                ...em(cx - 38, cy - 38, 76, 76),
                zIndex: 8,
                cursor: parado ? 'default' : 'pointer',
                background: errado
                  ? X3_COR.vermelhoClaro
                  : noCaminho
                    ? T.main
                    : meta
                      ? X3_COR.creme
                      : '#fff',
                boxShadow: errado
                  ? `0 0 0 5px ${X3_COR.vermelho}`
                  : prox
                    ? `0 0 0 6px ${X3_COR.amarelo}`
                    : noCaminho
                      ? `0 0 0 4px ${T.deep}`
                      : `0 0 0 4px ${T.edge}`,
              }}
            />
          )
        })}
        <svg
          aria-hidden="true"
          width="56"
          height="56"
          viewBox="0 0 24 24"
          className="pointer-events-none"
          style={{ ...em(X0 + direita * G - 28, Y0 - 28), zIndex: 9 }}
        >
          <path
            d={X3_ESTRELA}
            fill={X3_COR.amarelo}
            stroke={X3_COR.amareloEscuro}
            strokeWidth="1.2"
          />
        </svg>
        {numeros.map((n) => (
          <span
            key={n.t}
            aria-hidden="true"
            className={cn(
              'pointer-events-none grid place-items-center rounded-full',
              marks.has('numeros') && 'fg-x3-pulsa',
            )}
            style={{
              ...em(n.x, n.y, 44, 44),
              ...BALOO,
              background: X3_COR.tinta,
              color: '#fff',
              fontSize: 26,
              zIndex: 9,
            }}
          >
            {n.t}
          </span>
        ))}
        {!pergunta && (
          <button
            type="button"
            aria-label="Lápis. Arraste até o próximo ponto."
            disabled={parado}
            {...drag.bind('lapis', parado || pergunta)}
            onClick={drag.toque(() =>
              onSay(
                pergunta
                  ? 'Primeiro responda: quantos passos?'
                  : 'Toque no ponto ao lado, ou arraste o lápis até ele.',
              ),
            )}
            className="grid place-items-center rounded-full border-0 bg-white p-0"
            style={{
              ...em(tx - 32 + (drag.arrasto?.dx ?? 0), ty - 32 + (drag.arrasto?.dy ?? 0), 64, 64),
              boxShadow: `0 0 0 5px ${T.main}, 0 6px 0 5px ${T.step}`,
              cursor: 'grab',
              touchAction: 'none',
              zIndex: 12,
              transform: arrastando ? 'scale(1.12)' : undefined,
              transition: arrastando ? 'none' : 'left .25s ease, top .25s ease',
            }}
          >
            {LAPIS}
          </button>
        )}

        <X3Contador
          rotulo="passos"
          valor={pergunta ? '?' : String(play.atual.length)}
          x={retrato ? 320 : 608}
          y={retrato ? 12 : 24}
          w={retrato ? 232 : 250}
          h={retrato ? 70 : 92}
          tema={T}
          deitado
        />
        <button
          type="button"
          aria-label="Desfazer"
          disabled={parado}
          onClick={desfazer}
          className="flex items-center justify-center gap-[10px] border-0 bg-white active:translate-y-1"
          style={{
            ...em(retrato ? 322 : 880, retrato ? 535 : 28, retrato ? 224 : 240, retrato ? 64 : 84),
            ...BALOO,
            borderRadius: 24,
            fontSize: 28,
            color: X3_COR.tinta,
            boxShadow: `0 0 0 3px ${T.edge}, 0 7px 0 3px ${T.edge}`,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 10,
          }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 7L4 12l5 5"
              stroke="#0f1a33"
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 12h10a6 6 0 0 1 0 12h-2"
              stroke="#0f1a33"
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
              transform="translate(0 -4)"
            />
          </svg>
          Desfazer
        </button>

        {(!retrato || mostraGaleria) && (
          <X3Rotulo x={galX - 4} y={retrato ? 549 : 132} tamanho={retrato ? 28 : 24} cor={T.deep}>
            {config.cartas ? 'caminhos feitos' : 'galeria'}
          </X3Rotulo>
        )}
        {Array.from({ length: retrato && pergunta ? 0 : vagas }, (_, k) => {
          const feito = mostraGaleria ? (galeria[k] ?? null) : null
          const tremer = marks.has('repetido') && marks.has(`feito-${k}`) && feito !== null
          const m = mini(feito)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as vagas da galeria são fixas
              key={k}
              role="img"
              aria-label={feito ? `Caminho ${k + 1} guardado` : `Vaga ${k + 1} vazia`}
              className={cn(tremer ? 'fg-wrong' : feito ? 'fg-x3-chega' : undefined)}
              style={{
                ...em(galX + (k % 3) * 166, galY + Math.floor(k / 3) * 128, 150, 112),
                boxSizing: 'border-box',
                borderRadius: 20,
                background: feito ? '#fff' : 'rgba(255,255,255,.55)',
                border: feito
                  ? `4px solid ${tremer ? X3_COR.vermelho : X3_COR.verde}`
                  : `3px dashed ${T.edge}`,
                zIndex: 5,
              }}
            >
              {feito ? (
                <svg
                  width="144"
                  height="106"
                  viewBox="0 0 144 106"
                  aria-hidden="true"
                  style={em(0, 0)}
                >
                  <path
                    d={m.grade}
                    stroke={T.edge}
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d={m.d}
                    stroke={PALETA[k % PALETA.length]}
                    strokeWidth="7"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 grid place-items-center"
                  style={{ ...BALOO, fontSize: 44, color: T.edge }}
                >
                  ?
                </span>
              )}
            </span>
          )
        })}

        {pergunta && config.cartas ? (
          <>
            <X3Rotulo x={retrato ? 28 : 612} y={retrato ? 549 : 292} cor={T.deep}>
              Quantos passos?
            </X3Rotulo>
            <X3Cartas
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={false}
              disabled={parado}
              onPick={(resposta) => decide({ ...play, resposta })}
              tema={T}
              x={retrato ? 75 : 616}
              y={retrato ? 623 : 340}
              rotulo="Quantos passos?"
            />
          </>
        ) : null}
      </X3Prancha>
    </div>
  )
}
