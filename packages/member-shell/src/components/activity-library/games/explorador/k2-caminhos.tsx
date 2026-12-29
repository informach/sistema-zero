'use client'

import {
  type CaminhosPonto,
  caminhosChegou,
  caminhosEntradas,
  caminhosIgual,
  caminhosSoma,
  caminhosTemNumero,
} from '@sistemazero/core/activity-games/explorador/k2'
import { useEffect, useRef, useState } from 'react'
import { K2_TINTA, K2Estilos, LacunaK2, useAviso, useRegistroK2 } from './k2-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto } from './x3-comum'

/**
 * Aula 10 · O mapa dos caminhos (protótipo `C10-Caminhos`; base E10 + o mapa de somas).
 * Momento 1: primeiro UM caminho (tocar o ponto vizinho → ou ↑, ou arrastar o lápis; como no
 * E10); ao chegar, a fala e, depois de um instante, o mapa de somas. No mapa, a linha de baixo e a
 * coluna da esquerda têm 1; os `dados` já vêm somados; os de `toque` somam sozinhos com um toque;
 * nos `pontos` a criança toca e digita a soma das entradas (a de baixo + a da esquerda), e a
 * estrela fecha. A soma errada (`lacuna-<i>` + `entradas`): as duas entradas piscam e o teclado
 * volta ao ponto.
 */

const D = 84
const ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
const SETA_R = 'M5 12h12M12 6l6 6-6 6'
const SETA_U = 'M12 19V7M6 12l6-6 6 6'

function CaixaSeta({ d }: Readonly<{ d: string }>) {
  return (
    <span
      className="grid flex-none place-items-center"
      style={{ width: 52, height: 52, borderRadius: 14, background: COR.verde }}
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
  )
}

function Lapis() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"
        fill="#ffc02e"
        stroke={K2_TINTA}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4 20l1.2-4.6 3.4 3.4z" fill={K2_TINTA} />
    </svg>
  )
}

/** Os pontos por onde o caminho passa, da partida até o fim. */
function pontosDoCaminho(caminho: string): CaminhosPonto[] {
  const out: CaminhosPonto[] = [[0, 0]]
  let x = 0
  let y = 0
  for (const passo of caminho) {
    if (passo === 'R') x += 1
    else y += 1
    out.push([x, y])
  }
  return out
}

export function CaminhosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_caminhos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { direita, cima } = config
  const estrela: CaminhosPonto = [direita, cima]
  const SX = direita <= 3 ? 140 : 124
  const X0 = direita <= 3 ? 100 : 80
  const Y0 = 138
  const SY = 140
  const px = (p: CaminhosPonto) => [X0 + p[0] * SX, Y0 + (cima - p[1]) * SY] as const
  const registro = play.registro
  const chegou = !config.caminho || caminhosChegou(config, play.caminho)
  const [somas, setSomas] = useState(chegou)
  const [sel, setSel] = useState<number | null>(null)
  const [ruim, setRuim] = useAviso<string>(700)
  const [pisca, setPisca] = useAviso<readonly CaminhosPonto[]>(2400)

  // ── 1º: o caminho ──
  const caminhoAgora = useRef(play.caminho)
  caminhoAgora.current = play.caminho
  const cam = pontosDoCaminho(play.caminho)
  const fim = cam.at(-1) ?? [0, 0]
  const desenhando = !!config.caminho && !somas
  const disse = useRef(onSay)
  disse.current = onSay
  useEffect(() => {
    if (!config.caminho || !chegou || somas) return
    const timer = setTimeout(() => {
      setSomas(true)
      disse.current('Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.')
    }, 2600)
    return () => clearTimeout(timer)
  }, [config.caminho, chegou, somas])

  function andar(p: CaminhosPonto, arrasto: boolean) {
    if (parado || !desenhando) return
    const caminho = caminhoAgora.current
    if (caminhosChegou(config, caminho)) return
    const pts = pontosDoCaminho(caminho)
    const ultimo = pts.at(-1) ?? [0, 0]
    const anterior = pts.at(-2)
    if (caminhosIgual(p, ultimo)) {
      if (!arrasto) onSay('Toque num ponto ao lado: para a direita ou para cima.')
      return
    }
    if (anterior && caminhosIgual(p, anterior)) {
      if (!arrasto) desfazer()
      return
    }
    const dx = p[0] - ultimo[0]
    const dy = p[1] - ultimo[1]
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      if (!arrasto) {
        setRuim(`${p[0]},${p[1]}`)
        onSay('Um passo de cada vez: toque num ponto vizinho.')
      }
      return
    }
    if (dx < 0 || dy < 0) {
      if (!arrasto) {
        setRuim(`${p[0]},${p[1]}`)
        onSay('Esse passo volta. Só vale para a direita ou para cima.')
      }
      return
    }
    const novo = caminho + (dx === 1 ? 'R' : 'U')
    caminhoAgora.current = novo
    onPlay({ ...play, caminho: novo })
    if (caminhosChegou(config, novo))
      onSay(
        `Chegou! ${novo.length} passos: ${direita} para a direita e ${cima} para cima. Mas há outros caminhos.`,
      )
  }
  function desfazer() {
    if (parado || !desenhando || caminhosChegou(config, caminhoAgora.current)) return
    if (!caminhoAgora.current) {
      onSay('O caminho ainda não começou.')
      return
    }
    const novo = caminhoAgora.current.slice(0, -1)
    caminhoAgora.current = novo
    onPlay({ ...play, caminho: novo })
  }

  // O lápis: arrastado, anda sozinho de ponto em ponto vizinho.
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const [fx, fy] = px(fim)
  const drag = useX3Arrasto(
    () => {
      inicio.current = null
    },
    (_item, dx, dy) => {
      if (!inicio.current) inicio.current = { x: fx - 32, y: fy - 32 }
      const cx = inicio.current.x + dx + 32
      const cy = inicio.current.y + dy + 32
      for (let y = 0; y <= cima; y++)
        for (let x = 0; x <= direita; x++) {
          const [qx, qy] = px([x, y])
          if ((cx - qx) ** 2 + (cy - qy) ** 2 < 48 * 48) {
            andar([x, y], true)
            return
          }
        }
    },
  )
  useEffect(() => {
    if (!drag.arrasto) inicio.current = null
  }, [drag.arrasto])
  const tok =
    drag.arrasto && inicio.current
      ? { x: inicio.current.x + drag.arrasto.dx, y: inicio.current.y + drag.arrasto.dy }
      : { x: fx - 32, y: fy - 32 }

  // ── 2º: o mapa de somas ──
  const reg = useRegistroK2({
    marks,
    registro,
    algarismos: config.registro,
    disabled: parado || !somas,
    onSay,
    onDigitou: (i, valor) => {
      setSel(null)
      decide({ ...play, registro: registroCom(registro, i, valor, config.registro.length) })
    },
    aberta: (_feita, errada) => sel ?? errada,
  })
  const tem = (p: CaminhosPonto) =>
    caminhosTemNumero(config, play.tocados, registro, p, (k) => reg.feita(k))
  /** O número à vista no ponto (ou `null`). */
  function numero(p: CaminhosPonto): number | null {
    if (!tem(p)) return null
    const k = config.pontos.findIndex((q) => caminhosIgual(q, p))
    if (k >= 0) return registro[k] ?? null
    return caminhosSoma(p[0], p[1])
  }
  const dado = (p: CaminhosPonto) =>
    p[0] === 0 || p[1] === 0 || config.dados.some((q) => caminhosIgual(q, p))
  const faltam = [
    ...config.toque.filter((_, t) => !play.tocados.includes(t)),
    ...config.pontos.filter((_, k) => !reg.feita(k)),
  ]
  const soEstrela = faltam.length === 1 && caminhosIgual(faltam[0] ?? [0, 0], estrela)
  const passo = (config.caminho && somas ? 1 : 0) + (somas && soEstrela ? 1 : 0)
  const piscando =
    pisca ??
    (marks.has('entradas') && reg.errada !== null
      ? caminhosEntradas(config.pontos[reg.errada] ?? [1, 1])
      : null)
  const ativo = reg.aberta
  const pontoAtivo = ativo === null ? null : (config.pontos[ativo] ?? null)

  function tocaPonto(p: CaminhosPonto) {
    if (parado) return
    if (desenhando) {
      andar(p, false)
      return
    }
    if (!somas) return
    if (tem(p)) {
      onSay(dado(p) ? 'Esse já tem número.' : 'Esse você já somou.')
      return
    }
    if (!caminhosEntradas(p).every(tem)) {
      setPisca(caminhosEntradas(p))
      onSay('Falta número numa entrada: a de baixo ou a da esquerda. Comece por ela.')
      return
    }
    const t = config.toque.findIndex((q) => caminhosIgual(q, p))
    if (t >= 0) {
      const [a, b] = caminhosEntradas(p).map((q) => numero(q) ?? 0)
      const tocados = [...play.tocados, t]
      onPlay({ ...play, tocados })
      const linhaPronta = tocados.length === config.toque.length
      onSay(
        `${a} + ${b} = ${caminhosSoma(p[0], p[1])}.${linhaPronta ? ' Linha 1 pronta! Agora a linha de cima, pelo teclado.' : ''}`,
      )
      return
    }
    const k = config.pontos.findIndex((q) => caminhosIgual(q, p))
    if (k < 0) return
    setSel(k)
    onSay('Quantos caminhos chegam aqui? Some a entrada de baixo com a da esquerda.')
  }

  const pontos: CaminhosPonto[] = []
  for (let y = cima; y >= 0; y--) for (let x = 0; x <= direita; x++) pontos.push([x, y])
  const [ex, ey] = px(estrela)
  const [ox, oy] = px([0, 0])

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
      <K2Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {Array.from({ length: cima + 1 }, (_, y) => {
          const [ax, ay] = px([0, y])
          const [bx] = px([direita, y])
          return (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
              key={`h${y}`}
              d={`M${ax} ${ay}H${bx}`}
              stroke={tema.edge}
              strokeWidth="10"
              strokeLinecap="round"
            />
          )
        })}
        {Array.from({ length: direita + 1 }, (_, x) => {
          const [ax, ay] = px([x, 0])
          const [, by] = px([x, cima])
          return (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da malha, fixas
              key={`v${x}`}
              d={`M${ax} ${ay}V${by}`}
              stroke={tema.edge}
              strokeWidth="10"
              strokeLinecap="round"
            />
          )
        })}
        <text
          x={ox}
          y={oy + 68}
          textAnchor="middle"
          fontFamily="var(--font-nunito, Nunito), sans-serif"
          fontWeight="900"
          fontSize="20"
          fill={tema.deep}
        >
          partida
        </text>
      </svg>

      {desenhando
        ? cam.slice(1).map((p, i) => {
            const [ax, ay] = px(cam[i] ?? [0, 0])
            const [bx, by] = px(p)
            const h = ay === by
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: o passo i do caminho
              <div key={i}>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute"
                  style={{
                    ...em(
                      Math.min(ax, bx) - 8,
                      Math.min(ay, by) - 8,
                      Math.abs(bx - ax) + 16,
                      Math.abs(by - ay) + 16,
                    ),
                    borderRadius: 8,
                    background: tema.main,
                    zIndex: 5,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute grid place-items-center"
                  style={{
                    ...BALOO,
                    ...em(
                      (ax + bx) / 2 - 20 + (h ? 0 : 30),
                      (ay + by) / 2 - 20 - (h ? 32 : 0),
                      40,
                      40,
                    ),
                    borderRadius: '50%',
                    background: K2_TINTA,
                    color: '#fff',
                    fontSize: 24,
                    zIndex: 9,
                  }}
                >
                  {i + 1}
                </span>
              </div>
            )
          })
        : null}

      {pontos.map((p) => {
        const [cx, cy] = px(p)
        const meta = caminhosIgual(p, estrela)
        const nome = meta ? 'Estrela' : caminhosIgual(p, [0, 0]) ? 'Partida' : 'Ponto'
        const onde = `${nome} (${p[0]}, ${p[1]})`
        const chave = `${p[0]},${p[1]}`
        let rotulo: string
        let fundo: string
        let anel: string
        let cor: string = tema.deep
        let animacao: string | undefined
        let texto: number | null = null
        if (desenhando) {
          const noCam = cam.some((q) => caminhosIgual(q, p))
          const dx = p[0] - fim[0]
          const dy = p[1] - fim[1]
          const prox = !chegou && ((dx === 1 && dy === 0) || (dx === 0 && dy === 1))
          const errado = ruim === chave
          rotulo = onde + (noCam ? ', no caminho' : prox ? ', pode ir' : '')
          fundo = errado ? COR.vermelhoClaro : noCam ? tema.main : meta ? '#fff3c4' : '#fff'
          anel = errado
            ? `0 0 0 5px ${COR.vermelho}`
            : prox
              ? '0 0 0 6px #ffc02e'
              : noCam
                ? `0 0 0 4px ${tema.deep}`
                : `0 0 0 4px ${tema.edge}`
          animacao = errado ? 'fg-shake .35s ease 2' : undefined
        } else {
          const v = numero(p)
          const k = config.pontos.findIndex((q) => caminhosIgual(q, p))
          const ehAtivo = pontoAtivo !== null && caminhosIgual(pontoAtivo, p)
          const pis = piscando?.some((q) => caminhosIgual(q, p)) ?? false
          const entr =
            pontoAtivo !== null && caminhosEntradas(pontoAtivo).some((q) => caminhosIgual(q, p))
          const pode = v === null && caminhosEntradas(p).every(tem)
          const fixo = dado(p)
          rotulo = `${onde}: ${v === null || (k >= 0 && !reg.feita(k)) ? 'vazio' : `${v} ${v === 1 ? 'caminho' : 'caminhos'}`}`
          texto = ehAtivo ? null : v
          fundo = ehAtivo
            ? '#fff3c4'
            : v === null
              ? meta
                ? '#fff3c4'
                : '#fff'
              : fixo
                ? '#fff'
                : COR.verdeClaro
          anel = pis
            ? `0 0 0 6px ${COR.vermelho}`
            : entr
              ? '0 0 0 6px #ffc02e'
              : ehAtivo
                ? '0 0 0 5px #e8a317'
                : v === null
                  ? pode
                    ? '0 0 0 4px #e8a317'
                    : `0 0 0 4px ${tema.edge}`
                  : fixo
                    ? `0 0 0 4px ${tema.main}`
                    : `0 0 0 4px ${COR.verde}`
          cor = fixo ? tema.deep : COR.verdeEscuro
          animacao = pis ? 'k2-pulsa .5s ease 3' : undefined
        }
        return (
          <button
            key={chave}
            type="button"
            aria-label={rotulo}
            disabled={parado}
            onClick={() => tocaPonto(p)}
            className="grid place-items-center border-0 p-0"
            style={{
              ...BALOO,
              ...em(cx - D / 2, cy - D / 2, D, D),
              borderRadius: '50%',
              background: fundo,
              boxShadow: anel,
              color: cor,
              fontSize: 36,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 8,
              animation: animacao,
            }}
          >
            {texto}
          </button>
        )
      })}
      <svg
        aria-hidden="true"
        width="46"
        height="46"
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          left: ex + 18,
          top: ey - 66,
          zIndex: 9,
          pointerEvents: 'none',
        }}
      >
        <path d={ESTRELA} fill="#ffc02e" stroke="#b98100" strokeWidth="1.2" />
      </svg>

      {desenhando ? (
        <>
          <button
            type="button"
            aria-label="Lápis. Arraste até o próximo ponto."
            disabled={parado || chegou}
            {...drag.bind('lapis', parado || chegou)}
            onClick={drag.toque(() => onSay('Toque no ponto ao lado, ou arraste o lápis até ele.'))}
            className="grid place-items-center border-0 p-0"
            style={{
              ...em(tok.x, tok.y, 64, 64),
              borderRadius: '50%',
              background: '#fff',
              boxShadow: `0 0 0 5px ${tema.main}, 0 6px 0 5px ${tema.step}`,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: drag.arrasto ? 'scale(1.12)' : undefined,
              zIndex: 12,
            }}
          >
            <Lapis />
          </button>
          <div
            className="absolute flex items-center"
            style={{ left: 636, top: 80, gap: 10, zIndex: 6 }}
          >
            <span aria-hidden="true" style={{ ...BALOO, fontSize: 24, color: tema.deep }}>
              só vale
            </span>
            <span
              role="img"
              aria-label="Só vale para a direita e para cima"
              className="flex"
              style={{ gap: 10 }}
            >
              <CaixaSeta d={SETA_R} />
              <CaixaSeta d={SETA_U} />
            </span>
          </div>
          <div
            className="absolute flex items-center justify-center"
            style={{
              ...em(636, 158, 240, 88),
              borderRadius: 24,
              background: '#fff',
              boxShadow: `0 0 0 3px ${tema.light}`,
              gap: 16,
              zIndex: 6,
            }}
          >
            <span style={{ ...BALOO, fontSize: 28, color: tema.deep }}>passos</span>
            <span aria-live="polite" style={{ ...BALOO, fontSize: 60, color: tema.main }}>
              {play.caminho.length}
            </span>
          </div>
          <button
            type="button"
            aria-label="Desfazer o último passo"
            disabled={parado || chegou}
            onClick={desfazer}
            className="flex items-center justify-center border-0"
            style={{
              ...BALOO,
              ...em(636, 266, 240, 80),
              borderRadius: 24,
              background: '#fff',
              color: K2_TINTA,
              fontSize: 28,
              gap: 10,
              boxShadow: `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
            }}
          >
            <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M9 7L4 12l5 5"
                stroke={K2_TINTA}
                strokeWidth="2.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M4 12h10a6 6 0 0 1 0 12h-2"
                stroke={K2_TINTA}
                strokeWidth="2.6"
                fill="none"
                strokeLinecap="round"
                transform="translate(0 -4)"
              />
            </svg>
            Desfazer
          </button>
        </>
      ) : null}

      {somas ? (
        <div
          className="absolute flex items-center"
          style={{
            ...NUNITO,
            left: direita <= 3 ? 636 : 654,
            top: 78,
            height: 60,
            boxSizing: 'border-box',
            padding: '0 18px',
            borderRadius: 20,
            background: '#fff',
            boxShadow: `0 0 0 3px ${tema.light}`,
            gap: 8,
            fontSize: 20,
            color: tema.deep,
            zIndex: 6,
            whiteSpace: 'nowrap',
          }}
        >
          <span>cada ponto =</span>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 12,
              background: '#fff3c4',
              boxShadow: '0 0 0 2px #e8a317',
            }}
          >
            o de baixo
          </span>
          <span>+</span>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 12,
              background: '#fff3c4',
              boxShadow: '0 0 0 2px #e8a317',
            }}
          >
            o da esquerda
          </span>
        </div>
      ) : null}
      {somas && ativo !== null && pontoAtivo ? (
        <LacunaK2
          i={ativo}
          teclado={reg.teclado}
          registro={registro}
          algarismos={config.registro}
          errada={reg.errada}
          marks={marks}
          tema={tema}
          left={px(pontoAtivo)[0] - 33}
          top={px(pontoAtivo)[1] - 22}
          largura={30}
          altura={44}
          tamanho={30}
          disabled={parado}
          rotulo={`${caminhosIgual(pontoAtivo, estrela) ? 'Estrela' : 'Ponto'} (${pontoAtivo[0]}, ${pontoAtivo[1]}): ${registro[ativo] ?? 'vazia'}`}
        />
      ) : null}
      <TecladoAula teclado={reg.teclado} tema={tema} disabled={parado} left={856} top={150} />
    </QuadroAula>
  )
}
