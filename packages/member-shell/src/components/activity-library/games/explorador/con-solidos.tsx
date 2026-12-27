'use client'

import type { QuadroDoConDe } from '@sistemazero/core/activity-games'
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BotaoCon, CAIXA, contar, ERRO, Numero, type PropsDoCon, Rotulo } from './con-pecas'
import { COR } from './m1-pecas'

type V3 = readonly [number, number, number]
const vai = (p: V3, d: V3, quanto: number): V3 => [
  p[0] + d[0] * quanto,
  p[1] + d[1] * quanto,
  p[2] + d[2] * quanto,
]
/** Gira em pé e depois deita: o ponto como quem olha de frente vê. */
function girado([x, y, z]: V3, emPe: number, deitado: number): V3 {
  const [ce, se, cd, sd] = [Math.cos(emPe), Math.sin(emPe), Math.cos(deitado), Math.sin(deitado)]
  const [x1, z1] = [x * ce + z * se, -x * se + z * ce]
  return [x1, y * cd - z1 * sd, y * sd + z1 * cd]
}

type Forma = QuadroDoConDe<'solido'>['forma']
/** Os vértices e as faces de cada sólido (cada face é a volta dos vértices dela). */
function corpo(
  forma: Forma,
): Readonly<{ pontos: readonly V3[]; faces: readonly (readonly number[])[] }> {
  if (forma === 'cubo' || forma === 'bloco') {
    const [a, b, c] = forma === 'cubo' ? [1, 1, 1] : [1.45, 0.75, 0.9]
    const pontos = contar(8).map((i): V3 => [i & 1 ? a : -a, i & 2 ? b : -b, i & 4 ? c : -c])
    return {
      pontos,
      faces: [
        [0, 1, 3, 2],
        [4, 5, 7, 6],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 2, 6, 4],
        [1, 3, 7, 5],
      ],
    }
  }
  const n = Number(forma.at(-1))
  const piramide = forma.startsWith('piramide')
  const altura = 1.05
  const roda = (y: number) =>
    contar(n).map((i): V3 => {
      const a = (i / n) * 2 * Math.PI + (n === 4 ? Math.PI / 4 : 0)
      return [1.25 * Math.cos(a), y, 1.25 * Math.sin(a)]
    })
  if (piramide)
    return {
      pontos: [...roda(altura), [0, -altura - 0.15, 0]],
      faces: [contar(n), ...contar(n).map((i) => [i, (i + 1) % n, n])],
    }
  return {
    pontos: [...roda(altura), ...roda(-altura)],
    faces: [
      contar(n),
      contar(n).map((i) => n + i),
      ...contar(n).map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]),
    ],
  }
}
const media = (pontos: readonly V3[]): V3 => {
  const soma = pontos.reduce<V3>((t, p) => vai(t, p, 1), [0, 0, 0])
  return [soma[0] / pontos.length, soma[1] / pontos.length, soma[2] / pontos.length]
}
const aoTeclar = (acao: () => void) => (e: KeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return
  e.preventDefault()
  acao()
}

/** O sólido que gira com o dedo ou com as setas; tocar numa face põe o próximo número nela. */
export function QuadroSolido({ q, v, travado, parado, mudar }: PropsDoCon<'solido'>) {
  const [giro, girar] = useState<readonly [number, number]>([0.3, -0.7])
  const arrasto = useRef<{ x: number; y: number; giro: readonly [number, number]; andou: boolean }>(
    null,
  )
  const fixo = travado || parado
  const { pontos, faces } = corpo(q.forma)
  const vistos = pontos.map((p) => girado(p, giro[0], giro[1]))
  const na = (p: V3) => `${p[0] * 108},${p[1] * 108}`
  const doMeio = faces.map((f) => media(f.map((i) => vistos[i] as V3)))
  // Num sólido sem buracos, a face de frente é a que tem o centro do lado de quem olha.
  const frente = faces.map((f, i) => {
    const [a, b, c] = [vistos[f[0] ?? 0], vistos[f[1] ?? 0], vistos[f[2] ?? 0]] as [V3, V3, V3]
    const [u, w] = [vai(b, a, -1), vai(c, a, -1)]
    const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const meio = doMeio[i] as V3
    const paraFora = n[0] * meio[0] + n[1] * meio[1] + n[2] * meio[2] > 0 ? 1 : -1
    return n[2] * paraFora < -0.02
  })
  const arestas = new Map<string, Readonly<{ a: number; b: number; vista: boolean }>>()
  for (const [i, f] of faces.entries())
    for (const [k, a] of f.entries()) {
      const b = f[(k + 1) % f.length] ?? 0
      const chave = [a, b].sort((x, y) => x - y).join('-')
      arestas.set(chave, { a, b, vista: Boolean(arestas.get(chave)?.vista || frente[i]) })
    }
  const pega = (e: PointerEvent) => {
    arrasto.current = { x: e.clientX, y: e.clientY, giro, andou: false }
  }
  const leva = (e: PointerEvent<SVGSVGElement>) => {
    const antes = arrasto.current
    if (!antes) return
    const [dx, dy] = [e.clientX - antes.x, e.clientY - antes.y]
    if (!antes.andou && Math.hypot(dx, dy) < 7) return
    if (!antes.andou) e.currentTarget.setPointerCapture?.(e.pointerId)
    antes.andou = true
    girar([antes.giro[0] + dx / 110, Math.max(-1.5, Math.min(1.5, antes.giro[1] - dy / 110))])
  }
  const solta = () => {
    // O clique chega logo depois de soltar: quem girou não marcou face nenhuma.
    setTimeout(() => {
      arrasto.current = null
    }, 0)
  }
  const marcar = (i: number) => {
    if (fixo || arrasto.current?.andou) return
    mudar(v.includes(i) ? v.filter((x) => x !== i) : [...v, i])
  }
  const gira = (emPe: number, deitado: number) => () =>
    girar(([a, b]) => [a + emPe, Math.max(-1.5, Math.min(1.5, b + deitado))])
  return (
    <div className="flex flex-col items-center gap-3">
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: as faces têm nome, e as setas giram pelo teclado */}
      <svg
        width={430}
        height={350}
        viewBox="-233 -190 466 380"
        onPointerDown={pega}
        onPointerMove={leva}
        onPointerUp={solta}
        onPointerCancel={solta}
        style={{ touchAction: 'none', cursor: 'grab' }}
      >
        {[...arestas.values()].map(({ a, b, vista }) =>
          vista ? null : (
            <path
              key={`${a}-${b}`}
              d={`M${na(vistos[a] as V3)}L${na(vistos[b] as V3)}`}
              stroke="#64748b"
              strokeWidth={4}
              strokeDasharray="9 8"
              strokeLinecap="round"
            />
          ),
        )}
        {faces.map((f, i) => {
          if (!frente[i]) return null
          const numero = v.indexOf(i)
          return (
            <g
              // biome-ignore lint/suspicious/noArrayIndexKey: as faces do sólido são fixas
              key={i}
              role="button"
              tabIndex={fixo ? -1 : 0}
              aria-label={numero < 0 ? 'Face sem número' : `Face ${numero + 1}`}
              aria-pressed={numero >= 0}
              onClick={() => marcar(i)}
              onKeyDown={aoTeclar(() => marcar(i))}
              style={{ cursor: fixo ? 'grab' : 'pointer', outlineOffset: 4 }}
            >
              <polygon
                points={f.map((k) => na(vistos[k] as V3)).join(' ')}
                fill={numero < 0 ? '#93c5fdb8' : '#fde047cc'}
                stroke={COR.tinta}
                strokeWidth={5}
                strokeLinejoin="round"
              />
            </g>
          )
        })}
        {vistos.map((p, i) => (
          <circle
            // biome-ignore lint/suspicious/noArrayIndexKey: os vértices do sólido são fixos
            key={i}
            cx={p[0] * 108}
            cy={p[1] * 108}
            r={7}
            fill="#dc2626"
            stroke="#fff"
            strokeWidth={2}
            style={{ pointerEvents: 'none' }}
          />
        ))}
        {/* O número vem por último: um vértice de trás passa bem no meio da face da frente. */}
        {v.map((i, n) => {
          const meio = frente[i] ? doMeio[i] : undefined
          return meio ? (
            <g
              key={i}
              transform={`translate(${meio[0] * 108} ${meio[1] * 108})`}
              style={{ pointerEvents: 'none' }}
            >
              <circle r={20} fill="#fff" stroke={COR.tinta} strokeWidth={3} />
              <text y={10} textAnchor="middle" fontSize={28} fontWeight={800} fill={COR.tinta}>
                {n + 1}
              </text>
            </g>
          ) : null
        })}
      </svg>
      <div className="flex items-center gap-2.5" role="group" aria-label="Girar o sólido">
        <Rotulo tamanho={19}>Girar</Rotulo>
        {(
          [
            ['←', 'para a esquerda', -0.5, 0],
            ['→', 'para a direita', 0.5, 0],
            ['↑', 'para cima', 0, 0.5],
            ['↓', 'para baixo', 0, -0.5],
          ] as const
        ).map(([sinal, nome, emPe, deitado]) => (
          <BotaoCon
            key={nome}
            claro
            rotulo={`Girar ${nome}`}
            onClick={gira(emPe, deitado)}
            style={{ padding: 0, fontSize: 28 }}
          >
            {sinal}
          </BotaoCon>
        ))}
      </div>
    </div>
  )
}

type Molde = QuadroDoConDe<'moldes'>['moldes'][number]
/** Os seis quadrados do molde no espaço, dobrados até `t` (0 aberto, 1 fechado). */
function quadrados(molde: Molde, t: number): readonly (readonly V3[])[] {
  type Face = Readonly<{ p: V3; r: V3; b: V3; n: V3 }>
  const [c, s] = [Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2)]
  const roda = (d: V3, n: V3, sinal: number) => {
    const para = vai([d[0] * c, d[1] * c, d[2] * c], n, -s * sinal)
    const fora = vai([n[0] * c, n[1] * c, n[2] * c], d, s * sinal)
    return [para, fora] as const
  }
  const chave = (x: number, y: number) => `${x},${y}`
  const dasCasas = new Set(molde.map(([x, y]) => chave(x, y)))
  const [primeira] = molde
  if (!primeira) return []
  const faces = new Map<string, Face>([
    [chave(...primeira), { p: [-0.5, -0.5, -0.5], r: [1, 0, 0], b: [0, 1, 0], n: [0, 0, -1] }],
  ])
  const fila: (readonly [number, number])[] = [primeira]
  for (const [x, y] of fila) {
    const { p, r, b, n } = faces.get(chave(x, y)) as Face
    const [rd, nd] = roda(r, n, 1)
    const [re, ne] = roda(r, n, -1)
    const [bb, nb] = roda(b, n, 1)
    const [bc, nc] = roda(b, n, -1)
    const vizinhas = [
      [x + 1, y, { p: vai(p, r, 1), r: rd, b, n: nd }],
      [x - 1, y, { p: vai(p, re, -1), r: re, b, n: ne }],
      [x, y + 1, { p: vai(p, b, 1), r, b: bb, n: nb }],
      [x, y - 1, { p: vai(p, bc, -1), r, b: bc, n: nc }],
    ] as const
    for (const [cx, cy, face] of vizinhas)
      if (dasCasas.has(chave(cx, cy)) && !faces.has(chave(cx, cy))) {
        faces.set(chave(cx, cy), face)
        fila.push([cx, cy])
      }
  }
  return molde.map(([x, y]) => {
    const { p, r, b } = faces.get(chave(x, y)) as Face
    return [p, vai(p, r, 1), vai(vai(p, r, 1), b, 1), vai(p, b, 1)]
  })
}
const CORES_DO_MOLDE = ['#60a5fa', '#fb923c', '#4ade80', '#c084fc', '#facc15', '#f87171'] as const

/** Escolher um molde e dobrar os seis quadrados para ver se o cubo fecha. */
export function QuadroMoldes({ q, v, travado, parado, marks, mudar }: PropsDoCon<'moldes'>) {
  const fixo = travado || parado
  const escolhido = v[0] ?? -1
  const [fechado, fechar] = useState(false)
  const [t, setT] = useState(0)
  const [volta, girar] = useState(0)
  const molde = q.moldes[escolhido]
  const alvo = fechado && molde ? 1 : 0
  useEffect(() => {
    if (typeof requestAnimationFrame === 'undefined' || typeof matchMedia === 'undefined') {
      setT(alvo)
      return
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setT(alvo)
      return
    }
    let quadro = 0
    let antes: number | null = null
    const passo = (agora: number) => {
      const dt = antes === null ? 0 : (agora - antes) / 1100
      antes = agora
      setT((x) => {
        const novo = alvo > x ? Math.min(alvo, x + dt) : Math.max(alvo, x - dt)
        if (novo !== alvo) quadro = requestAnimationFrame(passo)
        return novo
      })
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [alvo])
  const suave = t * t * (3 - 2 * t)
  const faces = molde ? quadrados(molde, suave) : []
  const centro = faces.length ? media(faces.flat()) : ([0, 0, 0] as const)
  const naTela = faces
    .map((f, i) => {
      const pontos = f.map((p) =>
        girado(vai(p, centro, -1), suave * 0.6 + volta * (Math.PI / 2), -suave * 0.5),
      )
      return { i, pontos, fundo: media(pontos)[2] }
    })
    .sort((a, b) => b.fundo - a.fundo)
  const escala = 66 + suave * 46
  // Os moldes para escolher, todos no mesmo tamanho: o mais comprido e o mais alto cabem inteiros.
  const cantos = q.moldes.flat()
  const miniatura = `-2 -2 ${(Math.max(...cantos.map(([x]) => x)) + 1) * 28 + 4} ${(Math.max(...cantos.map(([, y]) => y)) + 1) * 28 + 4}`
  return (
    <div className="flex items-center justify-center gap-5">
      <div className="flex flex-col gap-3" role="group" aria-label="Moldes para escolher">
        {q.moldes.map((m, i) => {
          const on = escolhido === i
          const errado = marks.has(`molde-${i}`)
          return (
            <button
              key={m.join()}
              type="button"
              aria-label={`Molde ${i + 1}`}
              aria-pressed={on}
              disabled={fixo}
              onClick={() => {
                if (!on) {
                  fechar(false)
                  setT(0)
                  girar(0)
                }
                mudar([i])
              }}
              className={cn(
                'flex items-center gap-3 border-0 px-4 py-2 active:translate-y-1',
                errado && 'fg-wrong',
              )}
              style={{
                borderRadius: 20,
                cursor: fixo ? 'default' : 'pointer',
                background: on ? COR.amareloClaro : '#fff',
                boxShadow: errado
                  ? ERRO
                  : `inset 0 0 0 3px ${on ? '#e8a317' : COR.ilhaLinha}, 0 5px 0 ${on ? '#e8a317' : COR.ilhaLinha}`,
              }}
            >
              <Numero tamanho={26}>{i + 1}</Numero>
              <svg width={132} height={92} viewBox={miniatura} aria-hidden="true">
                {m.map(([x, y], k) => (
                  <rect
                    key={`${x}-${y}`}
                    x={x * 28}
                    y={y * 28}
                    width={28}
                    height={28}
                    fill={CORES_DO_MOLDE[k]}
                    stroke={COR.tinta}
                    strokeWidth={3}
                  />
                ))}
              </svg>
            </button>
          )
        })}
      </div>
      <div className="flex flex-col items-center gap-3 p-4" style={{ ...CAIXA, width: 430 }}>
        <svg
          width={390}
          height={290}
          viewBox="-195 -145 390 290"
          role="img"
          aria-label={
            molde
              ? `Molde ${escolhido + 1}, ${fechado ? 'dobrado' : 'aberto'}`
              : 'Escolha um molde para dobrar'
          }
        >
          {naTela.map(({ i, pontos }) => (
            <polygon
              key={i}
              points={pontos.map((p) => `${p[0] * escala},${p[1] * escala}`).join(' ')}
              fill={CORES_DO_MOLDE[i]}
              fillOpacity={1 - suave * 0.3}
              stroke={COR.tinta}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ))}
        </svg>
        <div className="flex gap-3">
          <BotaoCon
            rotulo={fechado ? 'Abrir o molde' : 'Dobrar o molde'}
            disabled={!molde}
            onClick={() => fechar(!fechado)}
          >
            {fechado ? 'Abrir' : 'Dobrar'}
          </BotaoCon>
          <BotaoCon
            claro
            rotulo="Girar o cubo"
            disabled={!fechado}
            onClick={() => girar(volta + 1)}
          >
            Girar
          </BotaoCon>
        </div>
      </div>
    </div>
  )
}

/** A pilha de cubos e as camadas dela, abertas uma a uma, vistas de cima. */
export function QuadroPilha({ q, v, travado, parado, mudar }: PropsDoCon<'pilha'>) {
  const fixo = travado || parado
  const camadas = Math.max(...q.alturas.flat())
  const colunas = q.alturas[0]?.length ?? 1
  const linhas = q.alturas.length
  const [w, h] = [36, 20]
  const lado = 42
  const cubos = q.alturas.flatMap((linha, l) =>
    linha.flatMap((alto, c) => contar(alto).map((k) => ({ l, c, k }))),
  )
  const cor = ['#93c5fd', '#fdba74', '#86efac', '#d8b4fe'] as const
  const escuro = ['#3b82f6', '#ea7a1f', '#22a55a', '#9b5de5'] as const
  const medio = ['#60a5fa', '#fb923c', '#4ade80', '#c084fc'] as const
  const largura = (colunas + linhas) * w
  const alto = (colunas + linhas) * h + camadas * lado
  return (
    <div className="flex items-center justify-center gap-8">
      <svg
        width={largura + 16}
        height={alto + 16}
        viewBox={`${-linhas * w - 8} ${-camadas * lado - 8} ${largura + 16} ${alto + 16}`}
        role="img"
        aria-label="A pilha de cubos vista de frente e de cima"
      >
        {cubos.map(({ l, c, k }) => {
          const x = (c - l) * w
          const y = (c + l) * h - (k + 1) * lado
          const cama = k % 4
          return (
            <g key={`${l}-${c}-${k}`} stroke={COR.tinta} strokeWidth={3} strokeLinejoin="round">
              <path d={`M${x} ${y}l${w} ${h}l${-w} ${h}l${-w} ${-h}z`} fill={cor[cama]} />
              <path d={`M${x - w} ${y + h}l${w} ${h}v${lado}l${-w} ${-h}z`} fill={medio[cama]} />
              <path d={`M${x + w} ${y + h}l${-w} ${h}v${lado}l${w} ${-h}z`} fill={escuro[cama]} />
            </g>
          )
        })}
      </svg>
      <div className="flex flex-col gap-3">
        {contar(camadas)
          .reverse()
          .map((k) => {
            const aberta = v.includes(k)
            return (
              <div
                key={k}
                role="group"
                aria-label={`${k + 1}ª camada${aberta ? ', aberta' : ''}`}
                className="flex items-center gap-4 px-4 py-2.5"
                style={{ ...CAIXA, width: 316, minHeight: linhas * 30 + 24 }}
              >
                <Numero tamanho={23} style={{ width: 116 }}>
                  {k + 1}ª camada
                </Numero>
                {aberta ? (
                  <span
                    className="fg-pop grid flex-1 justify-center gap-1"
                    style={{ gridTemplateColumns: `repeat(${colunas}, 28px)` }}
                  >
                    {q.alturas.flatMap((linha, l) =>
                      linha.map((altura, c) => (
                        <span
                          // biome-ignore lint/suspicious/noArrayIndexKey: as casas da pilha são fixas
                          key={`${l}-${c}`}
                          style={{
                            width: 28,
                            height: 26,
                            borderRadius: 5,
                            background: altura > k ? cor[k % 4] : 'transparent',
                            boxShadow:
                              altura > k
                                ? `inset 0 0 0 3px ${COR.tinta}`
                                : `inset 0 0 0 2px ${COR.borda}`,
                          }}
                        />
                      )),
                    )}
                  </span>
                ) : (
                  <span className="grid flex-1 place-items-center">
                    <BotaoCon
                      rotulo={`Abrir a ${k + 1}ª camada`}
                      disabled={fixo}
                      onClick={() => mudar([...v, k])}
                    >
                      Abrir
                    </BotaoCon>
                  </span>
                )}
              </div>
            )
          })}
        <Rotulo tamanho={17} style={{ textAlign: 'center' }}>
          Cada camada vista de cima
        </Rotulo>
      </div>
    </div>
  )
}
