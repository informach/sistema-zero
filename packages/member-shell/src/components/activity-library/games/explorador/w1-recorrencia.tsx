'use client'

import {
  VIS_RECORRENCIA_MAXIMOS,
  visRecorrenciaCheia,
  visRecorrenciaConta,
  visRecorrenciaFala,
  visRecorrenciaNome,
  visRecorrenciaRecusa,
  visRecorrenciaTermos,
} from '@sistemazero/core/activity-games/explorador/w1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, N1Estilos, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { LacunaLinhaW1, useTremeW1, W1_CINZA } from './w1-comum'
import { useX2Arrasto } from './x2-comum'

/**
 * Visionário · Aula 9 · A máquina do próximo termo (protótipo `V09-Recorrencia`). A tabela de
 * estados a₁ … a₅ (o próximo fica aceso) e a máquina. Momento 1: a máquina tem duas entradas;
 * levar a ela os dois termos logo antes do próximo (arrastar o termo até a entrada, ou tocar o
 * termo e a entrada). O mesmo termo nas duas entradas e um termo que pula um passo a tela recusa
 * (a entrada treme e o termo fica vermelho). Com as duas cheias: o registro “a₃ = a₂ + a₁ = 3 + 1”
 * e a saída “a₃ = ☐☐” pelo teclado; o termo entra na tabela e o plano passa ao seguinte. Momento 2:
 * sem as entradas, digita a₃, a₄ e a₅ direto; um erro deixa vermelhos na tabela os termos que a
 * conta usou e mostra “Sua conta: …”.
 */

// As células da tabela, as entradas e a saída (as coordenadas do protótipo menos 24 e 112).
const CX0 = 20
const CW = 150
const CY = 84
const SX = [60, 240] as const
const SY = 260
const MY = 214
const RX = 844

export function VisRecorrenciaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_recorrencia'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const termos = visRecorrenciaTermos(config)
  const maximos = VIS_RECORRENCIA_MAXIMOS
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTremeW1(900)

  // O termo que a máquina vai gerar agora (k = 0 → a₃) e as entradas dele.
  const feitos = acertou ? 3 : [0, 1, 2].findIndex((i) => !ok(i))
  const k = feitos < 0 ? 3 : feitos
  const alvo = Math.min(k + 2, 4)
  const par = play.maquina[k] ?? [null, null]
  const cheia = m1 ? visRecorrenciaCheia(par) : true
  const aberta =
    parado || acertou || k >= 3 || !cheia ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvoTeclado, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvoTeclado), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  const gerado = (id: number) => id < 2 || ok(id - 2)
  function toque(id: number) {
    if (parado || acertou) return
    if (!m1) return onSay(visRecorrenciaFala.teclado(alvo))
    if (!gerado(id))
      return onSay(id === alvo ? visRecorrenciaFala.proximo : visRecorrenciaFala.naoGerado)
    if (aberta !== null) return onSay(visRecorrenciaFala.digite)
    setSel(id)
    onSay(visRecorrenciaFala.escolheu)
  }
  function carrega(id: number, j: number) {
    if (parado || acertou || !m1) return
    if (aberta !== null) return onSay(visRecorrenciaFala.digite)
    if (!gerado(id)) return
    setSel(null)
    const recusa = visRecorrenciaRecusa(id, alvo, par[1 - j] ?? null)
    if (recusa) {
      tremer(`${j}-${id}`)
      return onSay(recusa)
    }
    const novo = par.map((e, i) => (i === j ? id : e))
    const maquina = Array.from({ length: k + 1 }, (_, i) =>
      i === k ? novo : (play.maquina[i] ?? [null, null]),
    )
    if (visRecorrenciaCheia(novo)) return decide({ ...play, maquina })
    onPlay({ ...play, maquina })
    onSay(visRecorrenciaFala.outra)
  }
  function tocaEntrada(j: number) {
    if (parado || acertou || !m1) return
    if (sel === null) return onSay(visRecorrenciaFala.semTermo)
    carrega(sel, j)
  }
  /** Em que entrada da máquina o termo cai se for solto agora. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    const id = Number(item.replace('termo-', ''))
    const cx = CX0 + id * CW + 68 + dx
    const cy = CY + 56 + dy
    let melhor = -1
    let dist = Number.POSITIVE_INFINITY
    SX.forEach((x, j) => {
      const d = Math.hypot(cx - (x + 65), cy - (SY + 50))
      if (d < dist) {
        dist = d
        melhor = j
      }
    })
    return melhor >= 0 && dist < 95 ? melhor : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    const lugar = alvoDe(item, dx, dy)
    if (lugar !== null) carrega(Number(item.replace('termo-', '')), lugar)
  })
  const aceso = arrasto.previa(alvoDe)

  // Momento 1: o termo recusado fica vermelho. Momento 2: os termos que a conta errada usou.
  const recusado = treme ? Number(treme.split('-')[1]) : null
  const entradaTreme = treme ? Number(treme.split('-')[0]) : null
  const errado = !m1 && k < 3 && marks.has(`lacuna-${k}`) ? play.registro[k] : null
  const conta = errado != null ? visRecorrenciaConta(config, alvo, errado) : null
  const marcados = m1 ? (recusado === null ? [] : [recusado]) : (conta?.usados ?? [])
  const arrastando = arrasto.arrasto
  const idArrastado = arrastando ? Number(arrastando.item.replace('termo-', '')) : null

  let registroTxt = ''
  if (m1 && k < 3 && visRecorrenciaCheia(par)) {
    const [p, q] = [...par].sort((x, y) => (y ?? 0) - (x ?? 0)) as [number, number]
    registroTxt = `${visRecorrenciaNome(alvo)} = ${visRecorrenciaNome(p)} + ${visRecorrenciaNome(q)} = ${termos[p]} + ${termos[q]}`
  }
  const passo = acertou ? 3 : Math.min(k, 2)
  const lacunaIndice = Math.min(k, 2)
  const valor = acertou ? termos[4] : play.registro[lacunaIndice]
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
      <N1Estilos />
      {/* A tabela de estados */}
      {termos.map((v, i) => {
        const cheio = gerado(i)
        const proximo = i === alvo && !acertou
        const escolhido = sel === i || idArrastado === i
        const naMaquina = m1 && k < 3 && par.includes(i)
        const marcado = marcados.includes(i)
        const bind = arrasto.bind(`termo-${i}`, parado || acertou || !m1 || !cheio)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as 5 células da tabela são fixas
            key={i}
            type="button"
            aria-label={`${visRecorrenciaNome(i)}${cheio ? ` = ${v}` : ', ainda não gerado'}`}
            aria-pressed={sel === i}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => toque(i))}
            className={cn(
              'flex flex-col items-center justify-center border-0 p-0',
              marcado && 'fg-wrong',
            )}
            style={{
              ...em(CX0 + i * CW, CY, 136, 112),
              borderRadius: 24,
              background: marcado
                ? COR.vermelhoClaro
                : proximo
                  ? COR.amareloClaro
                  : cheio
                    ? '#ffffff'
                    : '#f3f6fa',
              boxShadow: marcado
                ? `0 0 0 5px ${COR.vermelho}`
                : escolhido
                  ? `0 0 0 5px ${COR.tinta}, 0 7px 0 5px ${COR.tinta}`
                  : naMaquina
                    ? `0 0 0 4px ${tema.main}, 0 7px 0 4px ${tema.step}`
                    : proximo
                      ? `0 0 0 4px ${COR.amarelo}`
                      : cheio
                        ? `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`
                        : `0 0 0 2px ${tema.light}`,
              cursor: cheio && m1 && !parado ? 'grab' : 'default',
              touchAction: 'none',
              zIndex: 7,
            }}
          >
            <span style={{ ...BALOO, fontSize: 22, color: COR.cinzaTexto }}>
              {visRecorrenciaNome(i)}
            </span>
            <span
              style={{
                ...BALOO,
                fontSize: 54,
                lineHeight: 1.05,
                color: cheio ? tema.deep : W1_CINZA,
              }}
            >
              {cheio ? String(v) : '?'}
            </span>
            <span style={{ ...NUNITO, fontSize: 13, color: '#8a5a00' }}>
              {proximo ? 'próximo' : i < 2 ? 'dado' : ''}
            </span>
          </button>
        )
      })}

      {/* A máquina */}
      <div
        style={{
          ...em(20, MY, 736, 176),
          boxSizing: 'border-box',
          borderRadius: 26,
          background: tema.main,
          boxShadow: `0 8px 0 ${tema.step}`,
          zIndex: 5,
        }}
      >
        <span style={{ ...NUNITO, ...em(22, 12), fontSize: 18, color: '#ffffff' }}>
          {m1 ? 'A máquina do próximo termo' : 'O próximo termo'}
        </span>
      </div>
      {m1 ? (
        <>
          {SX.map((x, j) => {
            const id = k < 3 ? par[j] : null
            const tremendo = entradaTreme === j
            const quer = sel !== null
            return (
              <button
                key={x}
                type="button"
                data-fg-alvo={aceso === j ? '' : undefined}
                aria-label={`Entrada ${j + 1} da máquina${id == null ? ', vazia' : `: ${visRecorrenciaNome(id)}`}`}
                disabled={parado}
                onClick={() => tocaEntrada(j)}
                className={cn(
                  'flex flex-col items-center justify-center border-0 p-0',
                  tremendo && 'fg-wrong',
                )}
                style={{
                  ...em(x, SY, 130, 100),
                  borderRadius: 22,
                  background: tremendo
                    ? COR.vermelhoClaro
                    : quer && id == null
                      ? COR.amareloClaro
                      : '#ffffff',
                  boxShadow: tremendo
                    ? `0 0 0 5px ${COR.vermelho}`
                    : quer
                      ? `0 0 0 5px ${COR.amarelo}`
                      : id == null
                        ? `inset 0 0 0 4px ${tema.light}`
                        : `0 0 0 4px ${COR.verde}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                <span style={{ ...BALOO, fontSize: 20, color: COR.cinzaTexto }}>
                  {id == null ? 'entrada' : visRecorrenciaNome(id)}
                </span>
                <span style={{ ...BALOO, fontSize: 48, lineHeight: 1.05, color: tema.deep }}>
                  {id == null ? '' : String(termos[id])}
                </span>
              </button>
            )
          })}
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(190, SY + 18, 50),
              textAlign: 'center',
              fontSize: 52,
              color: '#ffffff',
              zIndex: 8,
            }}
          >
            +
          </span>
        </>
      ) : (
        <span
          style={{
            ...BALOO,
            ...em(60, SY + 6, 310),
            fontSize: 26,
            lineHeight: 1.15,
            color: '#ffffff',
            zIndex: 8,
          }}
        >
          soma os dois termos logo antes do próximo
        </span>
      )}
      <svg
        aria-hidden="true"
        width="52"
        height="40"
        viewBox="0 0 52 40"
        style={{ ...em(380, SY + 30), zIndex: 8 }}
      >
        <path
          d="M4 20 H44 M32 8 L46 20 L32 32"
          stroke={tema.edge}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div
        className="flex items-center justify-center"
        style={{
          ...BALOO,
          ...em(444, SY, 296, 100),
          boxSizing: 'border-box',
          gap: 10,
          borderRadius: 22,
          background: '#ffffff',
          fontSize: 40,
          color: COR.tinta,
          whiteSpace: 'nowrap',
          zIndex: 12,
        }}
      >
        <span>{`${visRecorrenciaNome(alvo)} =`}</span>
        <LacunaLinhaW1
          teclado={teclado}
          tema={tema}
          indice={lacunaIndice}
          caixas={2}
          max={maximos[lacunaIndice] ?? 2}
          valor={valor}
          errada={marks.has(`lacuna-${lacunaIndice}`)}
          certa={acertou}
          disabled={parado || aberta !== lacunaIndice}
          rotulo={`O ${visRecorrenciaNome(alvo)}`}
          largura={54}
          altura={70}
          tamanho={44}
        />
      </div>

      {/* O registro (momento 1) ou a conta errada (momento 2) */}
      <div
        aria-live="polite"
        className="flex items-center"
        style={{ ...em(20, 406, 760, 60), gap: 12, whiteSpace: 'nowrap', zIndex: 6 }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>
          {registroTxt ? 'Registro' : conta ? 'Sua conta' : ''}
        </span>
        <span style={{ ...BALOO, fontSize: 36, color: conta ? COR.vermelhoEscuro : COR.tinta }}>
          {registroTxt || conta?.conta || ''}
        </span>
      </div>

      {/* O termo arrastado acompanha o dedo */}
      {arrastando && idArrastado !== null ? (
        <div
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...BALOO,
            ...em(CX0 + idArrastado * CW + 8 + arrastando.dx, CY + 8 + arrastando.dy, 120, 96),
            borderRadius: 22,
            background: '#ffffff',
            boxShadow: `0 0 0 5px ${COR.tinta}, 0 10px 0 5px ${COR.tinta}`,
            transform: 'scale(1.06) rotate(-4deg)',
            fontSize: 52,
            color: tema.deep,
            pointerEvents: 'none',
            zIndex: 60,
          }}
        >
          {String(termos[idArrastado])}
        </div>
      ) : null}

      {/* A regra */}
      <div
        role="group"
        aria-label="A regra"
        className="flex flex-col items-center justify-center"
        style={{
          ...em(RX, 78, 288, 124),
          boxSizing: 'border-box',
          gap: 2,
          borderRadius: 24,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 6,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 17, color: COR.cinzaTexto }}>a regra</span>
        <span
          style={{
            ...BALOO,
            fontSize: 30,
            lineHeight: 1.1,
            color: tema.deep,
            whiteSpace: 'nowrap',
          }}
        >
          aₙ = aₙ₋₁ + aₙ₋₂
        </span>
        <span
          style={{
            ...BALOO,
            fontSize: 22,
            lineHeight: 1.1,
            color: COR.cinzaTexto,
            whiteSpace: 'nowrap',
          }}
        >
          {`a₁ = ${config.a1}, a₂ = ${config.a2}`}
        </span>
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={RX}
        top={218}
      />
    </QuadroAula>
  )
}
