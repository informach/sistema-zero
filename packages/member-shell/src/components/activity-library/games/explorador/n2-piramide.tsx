'use client'

import { invPiramideBase } from '@sistemazero/core/activity-games/explorador/n2'
import { type ReactNode, useEffect, useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { LacunaK5, TextoK5, useLacunaAberta } from './k5-comum'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { NUNITO } from './m1-pecas'
import {
  BotaoN2,
  lacunaDoRegistro,
  N2_ANEL,
  N2_COR,
  N2_DENTRO,
  N2_PULA,
  N2Estilos,
  porqueAberto,
  RotuloN2,
  TecladoN2,
} from './n2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Inventor · Aula 13 · A pirâmide no prisma (protótipo `I13-Piramide`, nova). Dois painéis: o
 * prisma (bloco de base `largura` × `profundidade`, `altura` camadas de cubinhos) e a pirâmide de
 * areia com a mesma base e a mesma altura, em perspectiva cavaleira (frente em verdadeira
 * grandeza, fundo a 45° pela metade). “+1 camada” monta o prisma; montado (e, no momento 1, com o
 * “30 × 2 = ☐☐” certo), ele vira uma caixa de vidro vazia e “despejar” enche um terço por vez.
 * Cheio, o registro: “60 ÷ 3 = ☐☐” (momento 1) ou “volume = ☐☐” (momento 2). O número errado
 * acende a área da base (`base`) ou o prisma (`prisma`). Medidas: as da página do protótipo.
 */

const KK = 0.5 * Math.SQRT1_2
const PRX = 44
const PIX = 456
const PY = 186
const PW = 400
const PH = 322
const FY = 452
const RX = 880
const INK = '#0f1a33'
const AREIA = ['#f6d886', '#e6b955', '#cf9a36'] as const
const AREIA_LINHA = '#8a6414'

type Pt = readonly [number, number]
const pts = (lista: readonly Pt[]) =>
  lista.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')

/** O desenho de uma caixa W × D × H em perspectiva, com a origem (frente, embaixo, à esquerda). */
function perspectiva(a: number, ox: number, oy: number) {
  return (x: number, y: number, z: number): Pt => [ox + x * a + y * a * KK, oy - z * a - y * a * KK]
}

function Poly({
  cs,
  fill,
  stroke = INK,
  w = 2,
  opacity,
}: Readonly<{ cs: readonly Pt[]; fill: string; stroke?: string; w?: number; opacity?: number }>) {
  return (
    <polygon
      points={pts(cs)}
      fill={fill}
      fillOpacity={opacity}
      stroke={stroke}
      strokeWidth={w}
      strokeLinejoin="round"
    />
  )
}
function Seg({
  p,
  q,
  cor = INK,
  w = 2.5,
  dash,
}: Readonly<{ p: Pt; q: Pt; cor?: string; w?: number; dash?: string }>) {
  return (
    <path
      d={`M${p[0].toFixed(1)} ${p[1].toFixed(1)} L${q[0].toFixed(1)} ${q[1].toFixed(1)}`}
      stroke={cor}
      strokeWidth={w}
      strokeLinecap="round"
      strokeDasharray={dash}
    />
  )
}

type Caso = Readonly<{ W: number; D: number; H: number; a: number }>

/** Os cubinhos das `nz` camadas de baixo (só as faces que aparecem). */
function cubos(c: Caso, nz: number, Q: ReturnType<typeof perspectiva>, cores: readonly string[]) {
  const ocupado = (x: number, y: number, z: number) =>
    x >= 0 && x < c.W && y >= 0 && y < c.D && z >= 0 && z < nz
  const lista: [number, number, number][] = []
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < c.D; y++) for (let x = 0; x < c.W; x++) lista.push([x, y, z])
  lista.sort((p, q) => q[1] - p[1] || p[2] - q[2] || p[0] - q[0])
  const out: ReactNode[] = []
  for (const [x, y, z] of lista) {
    const k = `${x}-${y}-${z}`
    if (!ocupado(x, y, z + 1))
      out.push(
        <Poly
          key={`t${k}`}
          cs={[Q(x, y, z + 1), Q(x + 1, y, z + 1), Q(x + 1, y + 1, z + 1), Q(x, y + 1, z + 1)]}
          fill={cores[0] ?? '#fff'}
          w={1.6}
        />,
      )
    if (!ocupado(x, y - 1, z))
      out.push(
        <Poly
          key={`f${k}`}
          cs={[Q(x, y, z), Q(x + 1, y, z), Q(x + 1, y, z + 1), Q(x, y, z + 1)]}
          fill={cores[1] ?? '#fff'}
          w={1.6}
        />,
      )
    if (!ocupado(x + 1, y, z))
      out.push(
        <Poly
          key={`l${k}`}
          cs={[Q(x + 1, y, z), Q(x + 1, y + 1, z), Q(x + 1, y + 1, z + 1), Q(x + 1, y, z + 1)]}
          fill={cores[2] ?? '#fff'}
          w={1.6}
        />,
      )
  }
  return out
}

/** As arestas da caixa do prisma: as de trás tracejadas; com `frente`, as da frente cheias. */
function arestas(
  c: Caso,
  Q: ReturnType<typeof perspectiva>,
  cor: string,
  parte: 'tras' | 'frente',
) {
  const { W, D, H } = c
  const tras: [Pt, Pt][] = [
    [Q(0, D, 0), Q(W, D, 0)],
    [Q(0, D, 0), Q(0, 0, 0)],
    [Q(0, D, 0), Q(0, D, H)],
  ]
  const frente: [Pt, Pt][] = [
    [Q(0, 0, 0), Q(W, 0, 0)],
    [Q(W, 0, 0), Q(W, D, 0)],
    [Q(W, D, 0), Q(W, D, H)],
    [Q(0, 0, 0), Q(0, 0, H)],
    [Q(W, 0, 0), Q(W, 0, H)],
    [Q(0, 0, H), Q(W, 0, H)],
    [Q(W, 0, H), Q(W, D, H)],
    [Q(W, D, H), Q(0, D, H)],
    [Q(0, D, H), Q(0, 0, H)],
  ]
  return parte === 'tras'
    ? tras.map(([p, q], i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as arestas da caixa são fixas
        <Seg key={`t${i}`} p={p} q={q} cor={cor} w={2} dash="6 6" />
      ))
    : frente.map(([p, q], i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as arestas da caixa são fixas
        <Seg key={`f${i}`} p={p} q={q} cor={cor} w={3} />
      ))
}

/** O prisma montado até `camadas`, com a caixa (o que falta) desenhada em volta. */
function Prisma({
  c,
  camadas,
  Q,
  tema,
}: Readonly<{ c: Caso; camadas: number; Q: ReturnType<typeof perspectiva>; tema: TemaAula }>) {
  const { W, D } = c
  const cores = [tema.light, tema.edge, mistura(tema.main, 0.4)]
  if (camadas >= c.H) return <>{cubos(c, camadas, Q, cores)}</>
  return (
    <>
      <Poly
        cs={[Q(0, 0, 0), Q(W, 0, 0), Q(W, D, 0), Q(0, D, 0)]}
        fill="#ffffff"
        stroke={tema.edge}
        w={1.5}
      />
      {arestas(c, Q, tema.deep, 'tras')}
      {cubos(c, camadas, Q, cores)}
      {arestas(c, Q, tema.deep, 'frente')}
    </>
  )
}

/** A caixa de vidro vazia do prisma, com a areia até `nivel` (0 a H). */
function Vidro({
  c,
  nivel,
  Q,
  tema,
}: Readonly<{ c: Caso; nivel: number; Q: ReturnType<typeof perspectiva>; tema: TemaAula }>) {
  const { W, D, H } = c
  return (
    <>
      <Poly
        cs={[Q(0, 0, 0), Q(W, 0, 0), Q(W, D, 0), Q(0, D, 0)]}
        fill="#ffffff"
        stroke={tema.edge}
        w={1.5}
      />
      {arestas(c, Q, tema.deep, 'tras')}
      {nivel > 0 ? (
        <>
          <Poly
            cs={[Q(0, 0, nivel), Q(W, 0, nivel), Q(W, D, nivel), Q(0, D, nivel)]}
            fill={AREIA[0]}
            stroke={AREIA_LINHA}
            w={1.5}
          />
          <Poly
            cs={[Q(0, 0, 0), Q(W, 0, 0), Q(W, 0, nivel), Q(0, 0, nivel)]}
            fill={AREIA[1]}
            stroke={AREIA_LINHA}
            w={1.5}
          />
          <Poly
            cs={[Q(W, 0, 0), Q(W, D, 0), Q(W, D, nivel), Q(W, 0, nivel)]}
            fill={AREIA[2]}
            stroke={AREIA_LINHA}
            w={1.5}
          />
        </>
      ) : null}
      <Poly
        cs={[Q(0, 0, 0), Q(W, 0, 0), Q(W, 0, H), Q(0, 0, H)]}
        fill="#ffffff"
        stroke={tema.deep}
        w={3}
        opacity={0.18}
      />
      <Poly
        cs={[Q(W, 0, 0), Q(W, D, 0), Q(W, D, H), Q(W, 0, H)]}
        fill="#ffffff"
        stroke={tema.deep}
        w={3}
        opacity={0.12}
      />
      <Poly
        cs={[Q(0, 0, H), Q(W, 0, H), Q(W, D, H), Q(0, D, H)]}
        fill="none"
        stroke={tema.deep}
        w={3}
      />
      {[1, 2].map((k) => (
        <g key={k}>
          <Seg
            p={Q(0, 0, (H * k) / 3)}
            q={Q(W, 0, (H * k) / 3)}
            cor={tema.deep}
            w={1.6}
            dash="3 7"
          />
          <Seg
            p={Q(W, 0, (H * k) / 3)}
            q={Q(W, D, (H * k) / 3)}
            cor={tema.deep}
            w={1.6}
            dash="3 7"
          />
        </g>
      ))}
    </>
  )
}

/** A pirâmide de areia (mesma base, mesma altura), com a altura tracejada. */
function Piramide({
  c,
  Q,
  tema,
}: Readonly<{ c: Caso; Q: ReturnType<typeof perspectiva>; tema: TemaAula }>) {
  const { W, D, H } = c
  const [b0, b1, b2, b3] = [Q(0, 0, 0), Q(W, 0, 0), Q(W, D, 0), Q(0, D, 0)]
  const ap = Q(W / 2, D / 2, H)
  const cen = Q(W / 2, D / 2, 0)
  return (
    <>
      <Poly cs={[b0, b1, b2, b3]} fill="#fff7e0" stroke={tema.edge} w={1.5} />
      <Seg p={b0} q={b3} cor={tema.deep} w={2} dash="6 6" />
      <Seg p={b3} q={b2} cor={tema.deep} w={2} dash="6 6" />
      <Seg p={b3} q={ap} cor={tema.deep} w={2} dash="6 6" />
      <Poly cs={[b0, b1, ap]} fill={AREIA[1]} stroke={AREIA_LINHA} w={3} />
      <Poly cs={[b1, b2, ap]} fill={AREIA[2]} stroke={AREIA_LINHA} w={3} />
      <Seg p={ap} q={cen} w={2.5} dash="5 6" />
      <path
        d={`M${(cen[0] + 10).toFixed(1)} ${cen[1].toFixed(1)} V${(cen[1] - 10).toFixed(1)} H${cen[0].toFixed(1)}`}
        stroke={INK}
        strokeWidth="2"
        fill="none"
      />
      <circle cx={ap[0]} cy={ap[1]} r="5" fill={INK} />
    </>
  )
}

/** A cor do tema misturada com branco (`k` de 0 a 1), como o `_mix` do protótipo. */
function mistura(cor: string, k: number) {
  const canais = [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16))
  return `#${canais
    .map((v) =>
      Math.round(v + (255 - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** O lado do cubinho que faz o sólido caber no painel (o protótipo: 44 para 6 × 5, 34 para 8 × 6). */
const ladoDoCubo = (W: number, D: number) => Math.round(344 / (W + D * KK))

const CUBO_ICO = (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 8l8-4 8 4v8l-8 4-8-4z"
      fill="#ffffff"
      fillOpacity=".25"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M4 8l8 4 8-4M12 12v8" stroke="#ffffff" strokeWidth="2" />
  </svg>
)
const AREIA_ICO = (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 3l8 15H4z"
      fill="#f6d886"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M18 20h4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

export function InvPiramideGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_piramide'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const W = config.largura
  const D = config.profundidade
  const H = config.altura
  const base = invPiramideBase(config)
  const prisma = base * H
  const dois = config.lacunas.length === 2
  const quantas = config.lacunas.length
  const pronto = play.camadas === H
  const timers = useTemporizadores()
  const [despejando, setDespejando] = useState(false)
  // Momento 2: o prisma montado fica um instante à vista antes de virar a caixa vazia.
  const [virou, setVirou] = useState(pronto)
  useEffect(() => {
    if (!pronto) {
      setVirou(false)
      return
    }
    const t = setTimeout(() => setVirou(true), 1600)
    return () => clearTimeout(t)
  }, [pronto])
  const prismaOk = dois && play.registro[0] != null && !marks.has('lacuna-0')
  const caixa = pronto && (dois ? prismaOk : virou || play.despejos > 0 || parado)

  const fechado = parado || porqueAberto(config, play, marks)
  const aberta = (() => {
    if (fechado || !pronto) return null
    if (dois && !prismaOk) return 0
    if (play.despejos < 3) return null
    return lacunaDoRegistro(play.registro, quantas, marks, dois ? 1 : 0)
  })()
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({
        ...play,
        registro: registroCom(play.registro, Number(alvo.slice(1)), valor, quantas),
      }),
  })
  useLacunaAberta(
    teclado,
    aberta === null ? null : `l${aberta}`,
    config.lacunas[aberta ?? 0]?.max ?? 2,
  )

  function camada() {
    if (parado) return
    if (pronto) {
      onSay(`O prisma tem altura ${H}: já tem as ${H} camadas.`)
      return
    }
    const camadas = play.camadas + 1
    if (camadas === H) {
      decide({ ...play, camadas })
      return
    }
    onPlay({ ...play, camadas })
    onSay(
      camadas === 1
        ? `Uma camada: ${base} cubinhos. A altura é ${H}.`
        : `${camadas} camadas de ${base}. A altura é ${H}.`,
    )
  }
  function despejar() {
    if (parado || !caixa) return
    if (play.despejos >= 3) {
      onSay('O prisma já está cheio: 3 pirâmides.')
      return
    }
    const despejos = play.despejos + 1
    timers.limpar()
    setDespejando(true)
    timers.depois(() => setDespejando(false), 800)
    if (despejos === 3) {
      decide({ ...play, despejos })
      return
    }
    onPlay({ ...play, despejos })
    onSay(
      despejos === 1
        ? 'Uma pirâmide encheu um terço do prisma.'
        : 'Duas pirâmides: dois terços. Mais uma?',
    )
  }

  const c: Caso = { W, D, H, a: ladoDoCubo(W, D) }
  const largura = c.W * c.a + c.D * c.a * KK
  const Qp = perspectiva(c.a, PRX + (PW - largura) / 2, FY)
  const Qi = perspectiva(c.a, PIX + (PW - largura) / 2, FY)
  const ap = Qi(W / 2, D / 2, H)
  const topo = Qp(W * 0.75, D / 2, H)
  const realceBase = marks.has('base')
  const realcePrisma = marks.has('prisma')
  const baseTxt = `base ${W} × ${D} = ${base}, altura ${H}`
  const passo = !caixa ? 0 : play.despejos < 3 ? 1 : 2
  const certa = (i: number) =>
    play.registro[i] != null && !marks.has(`lacuna-${i}`) && (aberta !== i || parado)
  const linha2 = (dois ? prismaOk : play.despejos === 3) ? N2_COR.tinta : N2_COR.apagado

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
      <N2Estilos />
      {[PRX, PIX].map((x) => (
        <div
          key={x}
          aria-hidden="true"
          style={{
            ...pos(x, PY, PW, PH),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${tema.edge}`,
            zIndex: 2,
          }}
        />
      ))}
      <TextoK5 x={PRX + 20} y={PY + 8} h={36} tamanho={28} cor={tema.deep}>
        o prisma
      </TextoK5>
      <TextoK5 x={PIX + 20} y={PY + 8} h={36} tamanho={28} cor={tema.deep}>
        a pirâmide
      </TextoK5>
      <RotuloN2 x={PRX + 20} y={PY + 46} tamanho={17} style={{ fontWeight: 800 }}>
        {caixa ? 'agora, uma caixa vazia' : `camadas: ${play.camadas} de ${H}`}
      </RotuloN2>
      <RotuloN2 x={PIX + 20} y={PY + 46} tamanho={17} style={{ fontWeight: 800 }}>
        de areia: mesma base e altura
      </RotuloN2>
      {[PRX, PIX].map((x) => (
        <TextoK5
          key={x}
          x={x}
          y={FY + 14}
          w={PW}
          h={30}
          tamanho={22}
          cor={N2_COR.tinta}
          style={{ justifyContent: 'center' }}
        >
          {baseTxt}
        </TextoK5>
      ))}
      <svg
        role="img"
        aria-label={
          caixa
            ? `O prisma vazio, com ${play.despejos} de 3 pirâmides de areia`
            : `O prisma, com ${play.camadas} de ${H} camadas de ${base} cubinhos`
        }
        width="1152"
        height="552"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 5 }}
      >
        <g transform={N2_DENTRO}>
          {caixa ? (
            <Vidro c={c} nivel={(H * play.despejos) / 3} Q={Qp} tema={tema} />
          ) : (
            <Prisma c={c} camadas={play.camadas} Q={Qp} tema={tema} />
          )}
          <Piramide c={c} Q={Qi} tema={tema} />
        </g>
      </svg>
      <TextoK5 x={ap[0] + 16} y={ap[1] - 40} h={26} tamanho={20} cor={N2_COR.marrom}>
        altura {H}
      </TextoK5>
      {despejando ? (
        <svg
          aria-hidden="true"
          width="1152"
          height="552"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            pointerEvents: 'none',
            zIndex: 7,
            animation: N2_PULA,
          }}
        >
          <g transform={N2_DENTRO}>
            <path
              d={`M${ap[0].toFixed(1)} ${(ap[1] - 8).toFixed(1)} Q${((ap[0] + topo[0]) / 2).toFixed(1)} ${(Math.min(ap[1], topo[1]) - 90).toFixed(1)} ${topo[0].toFixed(1)} ${(topo[1] - 6).toFixed(1)}`}
              stroke={AREIA[2]}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="2 16"
              fill="none"
            />
            <path
              d={`M${topo[0].toFixed(1)} ${(topo[1] - 2).toFixed(1)} l-12 -16 h24 z`}
              fill={AREIA[2]}
            />
          </g>
        </svg>
      ) : null}
      {realceBase ? (
        <span
          aria-hidden="true"
          style={{
            ...pos(PRX + 60, FY + 10, PW - 120, 38),
            borderRadius: 12,
            animation: N2_ANEL,
            boxShadow: `0 0 0 4px ${N2_COR.amarelo}`,
            zIndex: 6,
          }}
        />
      ) : null}
      {realcePrisma ? (
        <span
          aria-hidden="true"
          style={{
            ...pos(PRX + 8, PY + 8, PW - 16, PH - 16),
            borderRadius: 22,
            animation: N2_ANEL,
            boxShadow: `0 0 0 5px ${N2_COR.amarelo}`,
            zIndex: 6,
          }}
        />
      ) : null}
      {!caixa ? (
        <BotaoN2
          rotulo="Mais uma camada"
          onClick={camada}
          x={PRX + 40}
          y={532}
          w={PW - 80}
          tema={tema}
          disabled={parado}
        >
          {CUBO_ICO}+1 camada
        </BotaoN2>
      ) : null}
      {caixa && play.despejos < 3 ? (
        <BotaoN2
          rotulo="Despejar a pirâmide no prisma"
          onClick={despejar}
          x={PIX + 16}
          y={532}
          w={250}
          tema={tema}
          disabled={parado}
        >
          {AREIA_ICO}despejar
        </BotaoN2>
      ) : null}
      {caixa ? (
        <div
          role="img"
          aria-label={`Pirâmides despejadas: ${play.despejos} de 3`}
          className="flex flex-col items-center"
          style={{ ...pos(PIX + 276, 536, 124), gap: 6, zIndex: 8 }}
        >
          <div className="flex" style={{ gap: 6 }}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: i < play.despejos ? AREIA[1] : '#ffffff',
                  boxShadow: `0 0 0 3px ${i < play.despejos ? AREIA_LINHA : tema.edge}`,
                }}
              />
            ))}
          </div>
          <span style={{ ...NUNITO, fontSize: 16, color: N2_COR.cinza }}>
            despejos: {play.despejos} de 3
          </span>
        </div>
      ) : null}
      <RotuloN2 x={RX} y={186} cor={tema.deep}>
        Registro
      </RotuloN2>
      {dois ? (
        <>
          <RotuloN2 x={RX} y={214} tamanho={17} style={{ fontWeight: 800 }}>
            o prisma:
          </RotuloN2>
          <TextoK5 x={RX} y={238} h={58} tamanho={30} cor={N2_COR.tinta}>
            {`${base} × ${H} =`}
          </TextoK5>
          <LacunaK5
            teclado={teclado}
            alvo="l0"
            caixas={config.lacunas[0]?.caixas ?? 2}
            max={config.lacunas[0]?.max ?? 2}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={certa(0)}
            tema={tema}
            left={RX + 124}
            top={238}
            largura={50}
            altura={58}
            tamanho={38}
            disabled={parado || !pronto}
            rotulo="O prisma"
          />
          <RotuloN2 x={RX} y={304} tamanho={17} cor={linha2} style={{ fontWeight: 800 }}>
            a pirâmide:
          </RotuloN2>
          <TextoK5 x={RX} y={328} h={58} tamanho={30} cor={linha2}>
            {/* O volume do prisma é a 1ª lacuna: só aparece depois que ela é registrada. */}
            {`${prismaOk ? prisma : '__'} ÷ 3 =`}
          </TextoK5>
          <LacunaK5
            teclado={teclado}
            alvo="l1"
            caixas={config.lacunas[1]?.caixas ?? 2}
            max={config.lacunas[1]?.max ?? 2}
            valor={play.registro[1]}
            errada={marks.has('lacuna-1')}
            certa={certa(1)}
            tema={tema}
            left={RX + 124}
            top={328}
            largura={50}
            altura={58}
            tamanho={38}
            disabled={parado || play.despejos < 3}
            rotulo="A pirâmide"
          />
        </>
      ) : (
        <>
          <RotuloN2 x={RX} y={214} w={270} tamanho={17} style={{ fontWeight: 800 }}>
            o volume da pirâmide:
          </RotuloN2>
          <TextoK5 x={RX} y={246} h={64} tamanho={34} cor={linha2}>
            volume =
          </TextoK5>
          <LacunaK5
            teclado={teclado}
            alvo="l0"
            caixas={config.lacunas[0]?.caixas ?? 2}
            max={config.lacunas[0]?.max ?? 2}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={certa(0)}
            tema={tema}
            left={RX + 148}
            top={246}
            largura={52}
            altura={64}
            tamanho={40}
            disabled={parado || play.despejos < 3}
            rotulo="O volume da pirâmide"
          />
        </>
      )}
      <TecladoN2 teclado={teclado} tema={tema} disabled={fechado} x={876} y={392} escala={0.86} />
    </QuadroAula>
  )
}
