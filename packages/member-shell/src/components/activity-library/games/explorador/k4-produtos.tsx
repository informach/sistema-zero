'use client'

import { k4CorteCerto, k4Partes, k4Regiao } from '@sistemazero/core/activity-games/explorador/k4'
import {
  BotaoK4,
  CORES,
  LacunaK4,
  pos,
  semErradas,
  TINTA,
  TREME_K4,
  useRegistroK4,
} from './k4-comum'
import { QuadroAula, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 20 · O retângulo dos produtos (protótipo `C20-Produtos`). Um retângulo `largura` ×
 * `altura`. 1º cortar cada lado em dezenas e unidades (os botões “20 | 6”…; um corte errado treme
 * e o servidor diz o porquê); 2º os quatro retângulos: tocar num deles abre o teclado para a área
 * (os prontos já vêm com ela); 3º somar as quatro áreas.
 */

const RX = 220
const RY = 300
const VINCO = '#c2410c'
const MARROM = '#7a2806'
const FUNDO_REG = [
  'rgba(255,138,61,.30)',
  'rgba(143,92,240,.26)',
  'rgba(27,92,243,.22)',
  'rgba(15,154,85,.26)',
] as const
const ORDEM_PADRAO = [0, 1, 2, 3] as const

/** As medidas em pixels: com a malha, a mesma escala nos dois lados; sem ela, as unidades engrossam. */
function medidas(largura: number, altura: number, malha: boolean) {
  const [dw, uw] = k4Partes(largura)
  const [dh, uh] = k4Partes(altura)
  if (malha) {
    const s = Math.min(Math.floor(580 / largura), Math.floor(330 / altura))
    return { s, pw: [dw * s, uw * s], ph: [dh * s, uh * s] }
  }
  const sx = Math.floor(580 / largura)
  // A altura toda cabe em 375 (até 15 era sempre assim); com 6 a 9 unidades acima de 10, a faixa
  // das unidades engrossava e o retângulo passava da borda de baixo (o 57 × 16 do Realizador).
  const sy = Math.floor(Math.min(250 / dh, 375 / altura))
  return { s: 22, pw: [dw * sx, Math.max(uw * sx, 68)], ph: [dh * sy, Math.max(uh * sy, 70)] }
}

export function ProdutosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_produtos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { largura, altura, lacunas, prontas } = config
  const certoW = k4CorteCerto(largura, config.cortesLargura)
  const certoH = k4CorteCerto(altura, config.cortesAltura)
  const cutW = play.corteLargura === certoW
  const cutH = play.corteAltura === certoH
  const cortado = cutW && cutH
  const { s, pw, ph } = medidas(largura, altura, config.malha === true)
  const rw = (pw[0] ?? 0) + (pw[1] ?? 0)
  const rh = (ph[0] ?? 0) + (ph[1] ?? 0)
  const pronta = (i: number) => prontas.includes(i)
  const errada = (i: number) => marks.has(`lacuna-${i}`)
  const valorDe = (i: number) => play.registro[i] ?? null
  const area = (i: number) => {
    const { w, h } = k4Regiao(largura, altura, i)
    return w * h
  }
  /** A área que já está no retângulo (pronta ou digitada e não marcada errada). */
  const fixo = (i: number): number | null =>
    pronta(i) ? area(i) : valorDe(i) !== null && !errada(i) ? valorDe(i) : null
  const todas = [0, 1, 2, 3].every((i) => fixo(i) !== null)
  const errou = [0, 1, 2, 3].find((i) => errada(i))
  const desejada =
    errou !== undefined ? errou : cortado && todas && (valorDe(4) === null || errada(4)) ? 4 : null
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada,
    decide,
    onSay,
  })
  const passo = !cortado ? 0 : !todas ? 1 : 2

  function cortar(lado: 'largura' | 'altura', k: number) {
    if (parado) return
    decide({
      ...play,
      ...(lado === 'largura' ? { corteLargura: k } : { corteAltura: k }),
    })
  }
  function tocaRet() {
    if (parado || cortado) return
    onSay('Primeiro corte os dois lados em dezenas e unidades.')
  }
  function tocaReg(i: number) {
    if (parado) return
    const { w, h } = k4Regiao(largura, altura, i)
    const v = fixo(i)
    if (v !== null) return onSay(`${w} × ${h} = ${v}. Esse já está feito.`)
    if (todas || valorDe(4) !== null) return
    onPlay({ ...play, foco: i, registro: semErradas(play.registro, marks) })
    registro.abrir(i)
    onSay(`${w} × ${h}: quanto é a área?`)
  }

  const botoes = (lado: 'largura' | 'altura') => {
    const cortes = lado === 'largura' ? config.cortesLargura : config.cortesAltura
    return cortes.map(([x, y], k) => {
      const ruim = marks.has(`corte-${lado}-${k}`)
      return (
        <BotaoK4
          key={`${x}-${y}`}
          label={`Cortar em ${x} e ${y}`}
          disabled={parado}
          tema={tema}
          estado={ruim ? 'errado' : 'neutro'}
          onClick={() => cortar(lado, k)}
          style={
            lado === 'largura'
              ? { ...pos(RX + k * 164, 186, 150, 56), fontSize: 28, color: TINTA }
              : { ...pos(44, 330 + k * 70, 120, 56), fontSize: 26, color: TINTA }
          }
        >
          {x} | {y}
        </BotaoK4>
      )
    })
  }
  const [dw, uw] = k4Partes(largura)
  const [dh, uh] = k4Partes(altura)
  const ladoW = cutW
    ? [
        { x: RX, w: pw[0] ?? 0, t: dw },
        { x: RX + (pw[0] ?? 0), w: pw[1] ?? 0, t: uw },
      ]
    : [{ x: RX, w: rw, t: largura }]
  const ladoH = cutH
    ? [
        { y: RY, h: ph[0] ?? 0, t: dh },
        { y: RY + (ph[0] ?? 0), h: ph[1] ?? 0, t: uh },
      ]
    : [{ y: RY, h: rh, t: altura }]
  const medida = { ...BALOO, fontSize: 32, lineHeight: 1, color: MARROM } as const
  const ordem = config.ordem ?? ORDEM_PADRAO
  const termos = ordem.map((k) => fixo(k))

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={parado}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      {cutW ? null : (
        <>
          <span
            aria-hidden="true"
            className="flex items-center"
            style={{
              ...pos(44, 186, 168, 56),
              ...NUNITO,
              fontSize: 20,
              lineHeight: 1.05,
              color: MARROM,
            }}
          >
            cortar o {largura}
          </span>
          {botoes('largura')}
        </>
      )}
      {cutH ? null : (
        <>
          <span
            aria-hidden="true"
            style={{
              // Numa linha só: com duas, o número ficava por baixo do primeiro botão.
              ...pos(44, 300, 150),
              ...NUNITO,
              fontSize: 20,
              lineHeight: 1.05,
              whiteSpace: 'nowrap',
              color: MARROM,
            }}
          >
            cortar o {altura}
          </span>
          {botoes('altura')}
        </>
      )}
      {ladoW.map((l) => (
        <span
          key={l.x}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...pos(l.x, 254, l.w, 40),
            boxSizing: 'border-box',
            borderLeft: `3px solid ${MARROM}`,
            borderRight: `3px solid ${MARROM}`,
            ...medida,
          }}
        >
          {l.t}
        </span>
      ))}
      {ladoH.map((l) => (
        <span
          key={l.y}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...pos(168, l.y, 44, l.h),
            boxSizing: 'border-box',
            borderTop: `3px solid ${MARROM}`,
            borderBottom: `3px solid ${MARROM}`,
            ...medida,
          }}
        >
          {l.t}
        </span>
      ))}
      <button
        type="button"
        aria-label={`Retângulo ${largura} por ${altura}`}
        disabled={parado}
        onClick={tocaRet}
        className="border-0 p-0"
        style={{
          ...pos(RX, RY, rw, rh),
          backgroundColor: '#fff3e8',
          backgroundImage: config.malha
            ? 'linear-gradient(to right, rgba(122,40,6,.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(122,40,6,.13) 1px, transparent 1px)'
            : undefined,
          backgroundSize: `${s}px ${s}px`,
          boxShadow: `0 0 0 4px ${MARROM}`,
          cursor: 'pointer',
          zIndex: 5,
        }}
      />
      {cutW ? (
        <span
          aria-hidden="true"
          style={{
            ...pos(RX + (pw[0] ?? 0) - 2, RY, 0, rh),
            borderLeft: `5px dashed ${VINCO}`,
            zIndex: 9,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {cutH ? (
        <span
          aria-hidden="true"
          style={{
            ...pos(RX, RY + (ph[0] ?? 0) - 2, rw, 0),
            borderTop: `5px dashed ${VINCO}`,
            zIndex: 9,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {cortado
        ? [0, 1, 2, 3].map((i) => {
            const a = i % 2
            const b = Math.floor(i / 2)
            const { w, h } = k4Regiao(largura, altura, i)
            const gw = pw[a] ?? 0
            const gh = ph[b] ?? 0
            const v = fixo(i)
            const ativo = registro.teclado.alvo === `r${i}` && !parado
            const ruim = marks.has(`regiao-${i}`)
            const pequeno = gw < 100 || gh < 100
            const baixo = gh < 100 && gw >= 100
            const digitos = registro.teclado.digitos
            const mostra =
              v !== null
                ? String(v)
                : ativo && digitos
                  ? digitos
                  : errada(i)
                    ? String(valorDe(i))
                    : ativo
                      ? ''
                      : '?'
            return (
              <button
                key={`${w}-${h}`}
                type="button"
                aria-label={`Retângulo ${w} por ${h}${v !== null ? `, área ${v}` : ''}`}
                disabled={parado}
                onClick={() => tocaReg(i)}
                className="flex items-center justify-center border-0 p-0"
                style={{
                  ...pos(RX + (a ? (pw[0] ?? 0) : 0), RY + (b ? (ph[0] ?? 0) : 0), gw, gh),
                  flexDirection: baixo ? 'row' : 'column',
                  gap: 6,
                  cursor: 'pointer',
                  zIndex: 7,
                  background: ativo ? 'rgba(255,224,130,.55)' : FUNDO_REG[i],
                  boxShadow: ativo
                    ? `inset 0 0 0 5px ${CORES.amarelo}`
                    : ruim
                      ? `inset 0 0 0 5px ${CORES.vermelho}`
                      : 'inset 0 0 0 2px rgba(122,40,6,.35)',
                  animation: ruim ? TREME_K4 : undefined,
                }}
              >
                <span
                  style={{
                    ...BALOO,
                    fontSize: pequeno ? 20 : 28,
                    lineHeight: 1,
                    color: TINTA,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {w} × {h}
                </span>
                <span
                  className="grid place-items-center"
                  style={{
                    ...BALOO,
                    minWidth: pequeno ? 40 : 64,
                    height: pequeno ? 32 : 46,
                    padding: '0 6px',
                    boxSizing: 'border-box',
                    borderRadius: 10,
                    fontSize: pequeno ? 24 : 34,
                    lineHeight: 1,
                    background:
                      v !== null
                        ? CORES.verdeClaro
                        : errada(i) && !ativo
                          ? CORES.vermelhoClaro
                          : ativo
                            ? '#fffbe9'
                            : 'rgba(255,255,255,.8)',
                    color:
                      v !== null
                        ? CORES.verdeEscuro
                        : ativo
                          ? tema.deep
                          : errada(i)
                            ? CORES.vermelhoEscuro
                            : '#8a94a8',
                    boxShadow:
                      v !== null
                        ? `0 0 0 3px ${CORES.verde}`
                        : ativo
                          ? `0 0 0 4px ${CORES.amarelo}`
                          : `0 0 0 2px ${tema.edge}`,
                  }}
                >
                  {mostra}
                </span>
              </button>
            )
          })
        : null}
      {cortado && todas ? (
        <>
          <span
            aria-hidden="true"
            style={{ ...pos(876, 184), ...NUNITO, fontSize: 18, color: MARROM }}
          >
            Somar as quatro áreas
          </span>
          <span
            aria-hidden="true"
            className="fg-pop"
            style={{ ...pos(876, 212), ...BALOO, fontSize: 38, lineHeight: 1, color: TINTA }}
          >
            {termos[0]} + {termos[1]}
          </span>
          <span
            aria-hidden="true"
            className="fg-pop"
            style={{ ...pos(876, 256), ...BALOO, fontSize: 38, lineHeight: 1, color: TINTA }}
          >
            + {termos[2]} + {termos[3]}
          </span>
          <span
            aria-hidden="true"
            style={{ ...pos(876, 300), ...BALOO, fontSize: 38, lineHeight: '56px', color: TINTA }}
          >
            =
          </span>
          <LacunaK4
            registro={registro}
            i={4}
            digitos={lacunas[4] ?? 3}
            tema={tema}
            x={912}
            y={296}
            largura={48}
            altura={58}
            tamanho={36}
            rotulo="Soma das áreas"
          />
        </>
      ) : (
        <span
          aria-hidden="true"
          style={{ ...pos(876, 196, 280), ...NUNITO, fontSize: 22, lineHeight: 1.2, color: MARROM }}
        >
          {cortado
            ? 'Toque num retângulo e escreva a área.'
            : 'Corte cada lado em dezenas e unidades.'}
        </span>
      )}
      <TecladoAula teclado={registro.teclado} tema={tema} disabled={parado} left={844} top={250} />
    </QuadroAula>
  )
}
