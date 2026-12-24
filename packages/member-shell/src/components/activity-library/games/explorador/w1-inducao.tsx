'use client'

import {
  VIS_INDUCAO_CAMADA_CERTA,
  VIS_INDUCAO_CAMADAS,
  VIS_INDUCAO_FECHO_CERTO,
  VIS_INDUCAO_FECHOS,
  visInducaoBraco,
  visInducaoFala,
  visInducaoLado,
} from '@sistemazero/core/activity-games/explorador/w1'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, N1Estilos, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { LacunaLinhaW1, useTremeW1 } from './w1-comum'
import { useX2Arrasto } from './x2-comum'

/**
 * Visionário · Aula 10 · O quadrado por camadas (protótipo `V10-Inducao`). Momento 1: montar o
 * quadrado camada por camada com os cartões embaralhados (cada um é um ímpar com a sua camada em
 * L): arrastar o cartão ao quadrado, ou tocar o cartão e depois o quadrado. A parte antiga fica
 * verde e a camada nova amarela, com o ímpar no canto; uma camada do tamanho errado aparece em
 * vermelho por um instante (cai em cima da parte antiga ou deixa buraco) e a tela a recusa. Com o
 * lado pronto, o registro “1 + 3 + … + 13 = ☐☐”. Momento 2 (o passo da indução, com k no
 * desenho): a parte antiga k² e a camada nova tracejada; tocar a camada nova (2k e k + 1 mostram
 * em vermelho o canto ou o braço que falta), fechar k² + (2k + 1) com (k + 1)² e conferir
 * “16 + 9 = ☐☐”.
 */

// O quadrado do momento 1 e a bandeja (as coordenadas do protótipo menos 24 e 112).
const X0 = 48
const Y0 = 88
const LADO = 322
const RX = 408
// O momento 2: o quadrado (lado 280) e a coluna dos passos.
const LADO2 = 280
const PX = 378
const TX = 844

const bandeja = (i: number) => ({ x: RX + (i % 4) * 100, y: i < 4 ? 104 : 212 })

type Celula = Readonly<{
  x: number
  y: number
  s: number
  bg: string
  borda: string
  n?: string
  treme?: boolean
}>

export function VisInducaoGame(props: ExploradorGameProps<'aula_vis_inducao'>) {
  return props.config.momento === 1 ? <Camadas {...props} /> : <Passo {...props} />
}

/** As células (quadradinhos) desenhadas por cima do quadrado, sem receber toques. */
function Celulas({ cels }: Readonly<{ cels: readonly Celula[] }>) {
  return (
    <>
      {cels.map((q) => (
        <span
          key={`${q.x}-${q.y}-${q.bg}`}
          aria-hidden="true"
          className={cn('grid place-items-center', q.treme && 'fg-wrong')}
          style={{
            ...BALOO,
            ...em(q.x, q.y, q.s, q.s),
            boxSizing: 'border-box',
            background: q.bg,
            border: q.borda,
            fontSize: 18,
            color: COR.tinta,
            pointerEvents: 'none',
            zIndex: 7,
          }}
        >
          {q.n ?? ''}
        </span>
      ))}
    </>
  )
}

/** O cartão de uma camada em L (o ímpar e o desenho do L). */
function CamadaL({ v, tema }: Readonly<{ v: number; tema: TemaAula }>) {
  const w = 40 / visInducaoBraco(v)
  return (
    <>
      <span style={{ ...BALOO, fontSize: 40, color: tema.deep }}>{v}</span>
      <span aria-hidden="true" style={{ position: 'relative', width: 40, height: 40 }}>
        <span style={{ ...em(0, 40 - w, 40, w), background: tema.main }} />
        <span style={{ ...em(40 - w, 0, w, 40), background: tema.main }} />
      </span>
    </>
  )
}

// ── Momento 1: as camadas ───────────────────────────────────────────────────────────────────
function Camadas({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_inducao'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const cartoes = config.cartoes ?? []
  const n = visInducaoLado(config)
  const C = Math.floor(LADO / Math.max(n, 1))
  const total = n * n
  const passou = disabled && play.registro[0] != null
  const acertou = acertouQ1(marks, play, passou)
  const ordem = cartoes.map((_v, i) => i).sort((a, b) => (cartoes[a] ?? 0) - (cartoes[b] ?? 0))
  const camadas = acertou ? ordem : play.camadas
  const k = camadas.length
  const pronto = k === n
  const [sel, setSel] = useState<number | null>(null)
  const [fantasma, mostra] = useTremeW1(1400)
  const ok = acertou || confirmadaN1(play.registro, 0, marks)

  const aberta = parado || acertou || !pronto ? null : abertaQ1(play.registro, 1, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 1) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function coloca(id: number) {
    if (parado || acertou || aberta !== null || play.camadas.includes(id)) return
    const v = cartoes[id] ?? 0
    setSel(null)
    if (visInducaoBraco(v) !== k + 1) {
      mostra(`${id}-${visInducaoBraco(v)}`)
      return onSay(visInducaoFala.errada(v, k))
    }
    const novas = [...play.camadas, id]
    if (novas.length === n) return decide({ ...play, camadas: novas })
    onPlay({ ...play, camadas: novas })
    onSay(visInducaoFala.cabe(novas.length))
  }
  function toque(id: number) {
    if (parado || acertou || aberta !== null) return
    setSel(id)
    onSay(visInducaoFala.escolheu)
  }
  function tocaQuadrado() {
    if (parado || acertou) return
    if (aberta !== null) return onSay(visInducaoFala.registro)
    if (sel === null) return onSay(visInducaoFala.semCamada)
    coloca(sel)
  }
  /** A camada está em cima do quadrado. */
  function alvoDe(item: string, dx: number, dy: number): true | null {
    const { x, y } = bandeja(Number(item.replace('camada-', '')))
    const cx = x + 46 + dx
    const cy = y + 50 + dy
    return cx > X0 - 30 && cx < X0 + n * C + 30 && cy > Y0 - 30 && cy < Y0 + n * C + 30
      ? true
      : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    if (alvoDe(item, dx, dy)) coloca(Number(item.replace('camada-', '')))
  })
  const aceso = arrasto.previa(alvoDe)

  const cels: Celula[] = []
  for (let j = 1; j <= k; j++)
    for (let r = 0; r < j; r++)
      for (let c = 0; c < j; c++) {
        if (Math.max(r, c) !== j - 1) continue
        const nova = j === k
        cels.push({
          x: X0 + c * C,
          y: Y0 + r * C,
          s: C,
          bg: nova ? COR.amarelo : tema.edge,
          borda: `2px solid ${nova ? COR.amareloEscuro : tema.main}`,
          n: r === j - 1 && c === j - 1 ? String(2 * j - 1) : '',
        })
      }
  const errada = fantasma ? Number(fantasma.split('-')[0]) : null
  const m = fantasma ? Number(fantasma.split('-')[1]) : 0
  for (let r = 0; r < m; r++)
    for (let c = 0; c < m; c++)
      if (Math.max(r, c) === m - 1)
        cels.push({
          x: X0 + c * C,
          y: Y0 + r * C,
          s: C,
          bg: 'rgba(207,63,54,.55)',
          borda: `2px dashed ${COR.vermelhoEscuro}`,
          treme: true,
        })
  const feitas = Array.from({ length: k }, (_, j) => 2 * j + 1)
  const passo = acertou ? 3 : pronto ? 2 : k > 0 ? 1 : 0
  const arrastado = arrasto.arrasto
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
      <button
        type="button"
        data-fg-alvo={aceso ? '' : undefined}
        aria-label={`Quadrado de lado ${k}`}
        disabled={parado}
        onClick={tocaQuadrado}
        className="border-0 p-0"
        style={{
          ...em(X0, Y0, n * C, n * C),
          backgroundColor: sel !== null ? COR.amareloClaro : '#ffffff',
          backgroundImage: `linear-gradient(to right, ${tema.light} 2px, transparent 2px), linear-gradient(to bottom, ${tema.light} 2px, transparent 2px)`,
          backgroundSize: `${C}px ${C}px`,
          boxShadow: `inset -2px -2px 0 ${tema.light}, 0 0 0 3px ${tema.edge}`,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      />
      <Celulas cels={cels} />

      {/* A bandeja das camadas */}
      {k < n ? (
        <span style={{ ...NUNITO, ...em(RX, 74), fontSize: 18, color: tema.deep, zIndex: 6 }}>
          Camadas (cada uma é um ímpar)
        </span>
      ) : null}
      {cartoes.map((v, id) => {
        if (camadas.includes(id)) return null
        const { x, y } = bandeja(id)
        const movendo = arrastado?.item === `camada-${id}` ? arrastado : null
        const tremendo = errada === id
        const bind = arrasto.bind(`camada-${id}`, parado || acertou || aberta !== null)
        return (
          <button
            key={v}
            type="button"
            aria-label={`Camada ${v}`}
            aria-pressed={sel === id}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => toque(id))}
            className={cn('flex flex-col items-center border-0', tremendo && 'fg-wrong')}
            style={{
              ...em(x + (movendo?.dx ?? 0), y + (movendo?.dy ?? 0), 92, 100),
              boxSizing: 'border-box',
              padding: '6px 0 0',
              gap: 2,
              borderRadius: 22,
              background: '#ffffff',
              boxShadow: tremendo
                ? `0 0 0 5px ${COR.vermelho}, 0 7px 0 5px ${COR.vermelhoEscuro}`
                : sel === id
                  ? `0 0 0 5px ${COR.tinta}, 0 7px 0 5px ${COR.tinta}`
                  : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              transform: movendo ? 'scale(1.08) rotate(-4deg)' : undefined,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              zIndex: movendo ? 50 : 20,
            }}
          >
            <CamadaL v={v} tema={tema} />
          </button>
        )
      })}
      <div
        className="flex flex-col"
        style={{ ...em(RX, 336, 410), gap: 2, whiteSpace: 'nowrap', zIndex: 6 }}
      >
        <span style={{ ...BALOO, fontSize: 30, lineHeight: 1.15, color: tema.deep }}>
          {k ? `lado ${k} × ${k}` : 'quadrado vazio'}
        </span>
        <span style={{ ...BALOO, fontSize: 26, lineHeight: 1.15, color: COR.cinzaTexto }}>
          {k ? `camadas: ${feitas.join(' + ')}` : 'comece pela menor camada'}
        </span>
      </div>

      {/* O registro */}
      {pronto ? (
        <div
          className="flex items-center"
          style={{
            ...BALOO,
            ...em(20, 444, 800),
            gap: 10,
            fontSize: 32,
            color: COR.tinta,
            whiteSpace: 'nowrap',
            zIndex: 12,
          }}
        >
          <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>Registro</span>
          <span>{`${feitas.join(' + ')} =`}</span>
          <LacunaLinhaW1
            teclado={teclado}
            tema={tema}
            indice={0}
            caixas={2}
            max={2}
            valor={acertou ? total : play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={ok}
            disabled={parado || aberta !== 0}
            rotulo="A soma das camadas"
            altura={66}
            tamanho={42}
          />
        </div>
      ) : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={TX}
        top={218}
      />
    </QuadroAula>
  )
}

// ── Momento 2: o passo da indução ───────────────────────────────────────────────────────────
function Passo({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_inducao'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const K = config.k ?? 0
  const L = K + 1
  const C = Math.floor(LADO2 / L)
  const novo = 2 * K + 1
  const passou = disabled && play.registro[0] != null
  const acertou = acertouQ1(marks, play, passou)
  const camOk = acertou || play.camada
  const fechOk = acertou || play.fechou
  const [treme, tremer] = useTremeW1(1400)
  const ok = acertou || confirmadaN1(play.registro, 0, marks)

  const aberta = parado || acertou || !fechOk ? null : abertaQ1(play.registro, 1, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, indiceN1(alvo), numero, 1) }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, 2)

  function tocaCamada(i: number) {
    if (parado || acertou || camOk) return
    if (i !== VIS_INDUCAO_CAMADA_CERTA) {
      tremer(`camada-${i}`)
      return onSay(visInducaoFala.camada(K, i))
    }
    decide({ ...play, camada: true })
  }
  function tocaFecho(i: number) {
    if (parado || acertou || !camOk || fechOk) return
    if (i !== VIS_INDUCAO_FECHO_CERTO) {
      tremer(`fecho-${i}`)
      return onSay(visInducaoFala.fecho(K, i))
    }
    decide({ ...play, fechou: true })
  }

  const camErr = treme?.startsWith('camada-') ? Number(treme.replace('camada-', '')) : null
  const fechErr = treme?.startsWith('fecho-') ? Number(treme.replace('fecho-', '')) : null
  const cels: Celula[] = []
  for (let r = 0; r < L; r++)
    for (let c = 0; c < L; c++) {
      const velho = r < K && c < K
      const canto = r === K && c === K
      const base = r === K && c < K
      const dir = c === K && r < K
      let bg = tema.main
      let borda = `2px solid ${tema.step}`
      let tremendo = false
      if (!velho) {
        const cobre = camOk || (camErr === 0 && !canto) || (camErr === 2 && (dir || canto))
        const falta = (camErr === 0 && canto) || (camErr === 2 && base)
        if (cobre) {
          bg = COR.amarelo
          borda = `2px solid ${COR.amareloEscuro}`
        } else if (falta) {
          bg = 'rgba(207,63,54,.25)'
          borda = `3px dashed ${COR.vermelho}`
          tremendo = true
        } else {
          bg = 'transparent'
          borda = `2px dashed ${tema.edge}`
        }
      }
      cels.push({ x: X0 + c * C, y: Y0 + r * C, s: C, bg, borda, treme: tremendo })
    }

  const cartao = (
    texto: string,
    i: number,
    top: number,
    errado: boolean,
    certo: boolean,
    rotulo: string,
    onClick: () => void,
  ): ReactNode => (
    <button
      key={texto}
      type="button"
      aria-label={`${rotulo}: ${texto}`}
      aria-pressed={certo}
      disabled={parado}
      onClick={onClick}
      className={cn('border-0 p-0 active:translate-y-1', errado && 'fg-wrong')}
      style={{
        ...BALOO,
        ...em(PX + i * 144, top, 130, 80),
        borderRadius: 22,
        fontSize: 32,
        color: tema.deep,
        whiteSpace: 'nowrap',
        background: certo ? COR.verdeClaro : errado ? COR.vermelhoClaro : '#ffffff',
        boxShadow: certo
          ? `0 0 0 4px ${COR.verde}`
          : errado
            ? `0 0 0 4px ${COR.vermelho}, 0 6px 0 4px ${COR.vermelhoEscuro}`
            : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
        cursor: parado ? 'default' : 'pointer',
        zIndex: 8,
      }}
    >
      {texto}
    </button>
  )
  const passo = acertou ? 3 : fechOk ? 2 : camOk ? 1 : 0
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
      <span
        aria-hidden="true"
        style={{
          ...em(X0, Y0, L * C, L * C),
          boxSizing: 'border-box',
          border: `3px dashed ${tema.edge}`,
          borderRadius: 4,
          zIndex: 5,
        }}
      />
      <Celulas cels={cels} />
      <span
        aria-hidden="true"
        className="flex flex-col items-center justify-center"
        style={{ ...em(X0, Y0, K * C, K * C), pointerEvents: 'none', zIndex: 9 }}
      >
        <span style={{ ...BALOO, fontSize: 52, color: '#ffffff' }}>k²</span>
        <span style={{ ...NUNITO, fontSize: 18, color: '#ffffff' }}>parte antiga</span>
      </span>
      <span
        role="status"
        style={{
          ...NUNITO,
          ...em(X0, Y0 + L * C + 12, 330),
          fontSize: 20,
          lineHeight: 1.3,
          color: tema.deep,
          zIndex: 6,
        }}
      >
        {camOk ? `antiga: ${K} × ${K} = ${K * K} · nova: ${novo}` : `antiga: k × k, com k = ${K}`}
        <br />
        {camOk ? `lado novo: k + 1 = ${L}` : 'tracejado: a camada nova'}
      </span>

      {/* 1. A camada nova */}
      <span style={{ ...NUNITO, ...em(PX, 78), fontSize: 20, color: tema.deep, zIndex: 6 }}>
        1. A camada nova tem:
      </span>
      {VIS_INDUCAO_CAMADAS.map((texto, i) =>
        cartao(
          texto,
          i,
          110,
          camErr === i,
          camOk && i === VIS_INDUCAO_CAMADA_CERTA,
          'Camada nova',
          () => tocaCamada(i),
        ),
      )}
      {/* 2. A soma fecha um quadrado */}
      <div
        className="flex items-baseline"
        style={{
          ...em(PX, 208),
          gap: 12,
          opacity: camOk ? 1 : 0.35,
          whiteSpace: 'nowrap',
          zIndex: 6,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 20, color: tema.deep }}>2. A soma fica:</span>
        <span style={{ ...BALOO, fontSize: 30, color: fechOk ? COR.verdeEscuro : COR.tinta }}>
          {fechOk ? 'k² + 2k + 1 = (k + 1)²' : camOk ? 'k² + (2k + 1) = ?' : 'k² + ? = ?'}
        </span>
      </div>
      {camOk
        ? VIS_INDUCAO_FECHOS.map((texto, i) =>
            cartao(
              texto,
              i,
              254,
              fechErr === i,
              fechOk && i === VIS_INDUCAO_FECHO_CERTO,
              'Quadrado',
              () => tocaFecho(i),
            ),
          )
        : null}
      {/* 3. Conferir com k */}
      <div
        className="flex flex-col"
        style={{
          ...em(PX, 358),
          gap: 6,
          opacity: fechOk ? 1 : 0.35,
          whiteSpace: 'nowrap',
          zIndex: 12,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 20, color: tema.deep }}>
          {`3. Conferir com k = ${K}:`}
        </span>
        <span
          className="flex items-center"
          style={{ ...BALOO, gap: 10, fontSize: 36, color: COR.tinta }}
        >
          <span>{camOk ? `${K * K} + ${novo} =` : `${K * K} + ? =`}</span>
          <LacunaLinhaW1
            teclado={teclado}
            tema={tema}
            indice={0}
            caixas={2}
            max={2}
            valor={acertou ? L * L : play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={ok}
            disabled={parado || aberta !== 0}
            rotulo="A conferência"
            altura={66}
            tamanho={42}
          />
        </span>
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={TX}
        top={218}
      />
    </QuadroAula>
  )
}
