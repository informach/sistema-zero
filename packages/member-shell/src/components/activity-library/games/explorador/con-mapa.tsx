'use client'

import {
  andaNoMapa,
  lugarNoMapa,
  passoNoMapa,
  type QuadroDoConDe,
  textoDaOrdem,
} from '@sistemazero/core/activity-games'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  BotaoCon,
  CAIXA,
  CON_LARGURA,
  contar,
  ERRO,
  Numero,
  type PropsDoCon,
  Rotulo,
} from './con-pecas'
import { COR } from './m1-pecas'

type Mapa = QuadroDoConDe<'mapa'>
const traco = { stroke: COR.tinta, strokeWidth: 3, strokeLinejoin: 'round' } as const
/** Os lugares do mapa, vistos de frente (100 × 100). */
const LUGARES: Readonly<Record<Mapa['lugares'][number]['desenho'], ReactNode>> = {
  casa: (
    <>
      <path d="M20 48h60v40H20z" fill="#fde68a" {...traco} />
      <path d="M12 50L50 16l38 34z" fill="#ef4444" {...traco} />
      <path d="M42 62h16v26H42z" fill="#92400e" {...traco} />
    </>
  ),
  escola: (
    <>
      <path d="M8 46h84v42H8z" fill="#fcd9b0" {...traco} />
      <path d="M30 46L50 26l20 20v42H30z" fill="#fff7e6" {...traco} />
      <path d="M50 26V8h20l-6 6 6 6H50" fill="#22c55e" {...traco} />
      <path d="M44 64h12v24H44z" fill="#92400e" {...traco} />
      <path d="M14 56h10v12H14zM76 56h10v12H76z" fill="#93c5fd" {...traco} />
    </>
  ),
  biblioteca: (
    <>
      <path d="M12 82h76v8H12z" fill="#cbd5e1" {...traco} />
      <path d="M18 24h16v58H18z" fill="#60a5fa" {...traco} />
      <path d="M36 14h16v68H36z" fill="#f87171" {...traco} />
      <path d="M54 28h14v54H54z" fill="#4ade80" {...traco} />
      <path d="M70 30l12-4 8 54-12 3z" fill="#facc15" {...traco} />
    </>
  ),
  padaria: (
    <>
      <path
        d="M12 62c-6-24 14-40 38-40s44 16 38 40c-2 14-12 18-38 18s-36-4-38-18z"
        fill="#e8a04b"
        {...traco}
      />
      <path
        d="M32 34l10 18M50 30l8 20M68 36l4 14"
        fill="none"
        {...traco}
        stroke="#8a4b12"
        strokeLinecap="round"
      />
    </>
  ),
  praca: (
    <>
      <circle cx="50" cy="34" r="25" fill="#22c55e" {...traco} />
      <path d="M45 58h10v22H45z" fill="#92400e" {...traco} />
      <path d="M12 74h76v7H12z" fill="#fb923c" {...traco} />
      <path d="M20 81v11M80 81v11" {...traco} strokeLinecap="round" />
    </>
  ),
  mercado: (
    <>
      <path d="M8 22h12l12 42h42l12-32H26" fill="#bfdbfe" {...traco} />
      <circle cx="38" cy="80" r="8" fill="#475569" {...traco} />
      <circle cx="68" cy="80" r="8" fill="#475569" {...traco} />
    </>
  ),
  arvore: (
    <>
      <path d="M44 58h12v32H44z" fill="#92400e" {...traco} />
      <circle cx="50" cy="38" r="28" fill="#4ade80" {...traco} />
    </>
  ),
  lago: (
    <>
      <path
        d="M10 58c0-20 22-30 42-28s40 10 38 30-26 26-44 24S10 76 10 58z"
        fill="#7dd3fc"
        {...traco}
      />
      <path
        d="M28 54q6-6 12 0t12 0 12 0M38 68q6-6 12 0t12 0"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  estrela: (
    <path d="M50 10l12 27 29 3-22 20 6 29-25-15-25 15 6-29L9 40l29-3z" fill="#facc15" {...traco} />
  ),
  bandeira: (
    <>
      <path d="M26 10v80" {...traco} strokeWidth={6} strokeLinecap="round" />
      <path d="M28 12l52 18-52 20z" fill="#ef4444" {...traco} />
    </>
  ),
  bau: (
    <>
      <path d="M14 46h72v38H14z" fill="#b45309" {...traco} />
      <path d="M14 46c0-20 10-26 36-26s36 6 36 26z" fill="#d97706" {...traco} />
      <path d="M42 40h16v18H42z" fill="#facc15" {...traco} />
    </>
  ),
}
/** O robô visto de cima; o bico aponta para onde ele olha. */
function RoboNoMapa({ olha, lado }: Readonly<{ olha: number; lado: number }>) {
  return (
    <svg
      viewBox="-50 -50 100 100"
      width={lado}
      height={lado}
      aria-hidden="true"
      style={{ transform: `rotate(${olha * 90}deg)`, transition: 'transform .2s' }}
    >
      <rect x="-42" y="-20" width="12" height="42" rx="5" fill="#334155" />
      <rect x="30" y="-20" width="12" height="42" rx="5" fill="#334155" />
      <rect
        x="-30"
        y="-26"
        width="60"
        height="56"
        rx="16"
        fill="#38bdf8"
        {...traco}
        strokeWidth={4}
      />
      <path d="M-15 -28L0 -47L15 -28z" fill="#ef4444" {...traco} strokeWidth={4} />
      <circle cx="-12" cy="-6" r="6" fill="#0f1a33" />
      <circle cx="12" cy="-6" r="6" fill="#0f1a33" />
    </svg>
  )
}

/** O desenho do mapa: as casas com letra e número, ou a malha de pontos com os dois eixos. */
export function QuadroMapa(props: PropsDoCon<'mapa'>) {
  const { q, v, travado, parado, marks, mudar, dizer } = props
  const fixo = travado || parado
  const [pedido, escolher] = useState<number | null>(null)
  const pontos = q.estilo === 'pontos'
  const achar = q.modo === 'achar'
  // Ao lado do mapa ficam as ordens do robô ou, para achar, os nomes dos lugares.
  const doLado = achar ? (q.lugares.length ? 176 : 0) : 222
  const largura = CON_LARGURA - (doLado ? doLado + 18 : 0) - (pontos ? 62 : 44)
  const alto = achar ? 344 : pontos ? 392 : 316
  const lado = Math.floor(
    Math.min(
      largura / (pontos ? q.colunas - 1 : q.colunas),
      alto / (pontos ? q.linhas - 1 : q.linhas),
      84,
    ),
  )
  const w = lado * (pontos ? q.colunas - 1 : q.colunas)
  const h = lado * (pontos ? q.linhas - 1 : q.linhas)
  const centro = (casa: number) => {
    const c = casa % q.colunas
    const l = Math.floor(casa / q.colunas)
    return pontos
      ? ([c * lado, (q.linhas - 1 - l) * lado] as const)
      : ([(c + 0.5) * lado, (l + 0.5) * lado] as const)
  }
  const casaDe = ([c, l]: readonly [number, number]) => l * q.colunas + c
  const inicio = q.inicio ? casaDe(q.inicio.onde) : -1
  const andou = q.modo === 'montar' ? andaNoMapa(q, v) : null
  const trajeto =
    q.modo === 'achar' ? [] : [inicio, ...(andou ? andou.casas.map((p) => p.casa) : v)]
  const aqui = trajeto.at(-1) ?? inicio
  const olha = () => {
    if (andou) return andou.olha
    const [antes, agora] = trajeto.slice(-2)
    if (antes === undefined || agora === undefined) return q.inicio?.olha ?? 0
    const [dc, dl] = [
      (agora % q.colunas) - (antes % q.colunas),
      Math.floor(agora / q.colunas) - Math.floor(antes / q.colunas),
    ]
    return [0, 1, 2, 3].find((o) => passoNoMapa(q, o)[0] === dc && passoNoMapa(q, o)[1] === dl) ?? 0
  }
  const apontado = v.findIndex((_, i) => marks.has(`pedido-${i}`))
  const daVez = pedido ?? (apontado >= 0 ? apontado : v.indexOf(-1))
  const tocar = (casa: number) => {
    if (q.modo === 'achar') {
      const i = daVez >= 0 ? daVez : v.length - 1
      mudar(v.map((x, k) => (k === i ? casa : x)))
      escolher(null)
      return
    }
    const ja = trajeto.lastIndexOf(casa)
    if (casa === aqui) {
      if (v.length) mudar(v.slice(0, -1))
      return
    }
    const perto =
      Math.abs((casa % q.colunas) - (aqui % q.colunas)) +
        Math.abs(Math.floor(casa / q.colunas) - Math.floor(aqui / q.colunas)) ===
      1
    // Voltar à casa de antes desfaz o passo; no primeiro toque ainda não há casa de antes.
    if (perto && (ja < 0 || ja !== trajeto.length - 2)) mudar([...v, casa])
    else if (ja >= 0) mudar(v.slice(0, ja))
    else
      dizer(
        pontos
          ? 'Ande um ponto de cada vez: toque num ponto vizinho do robô.'
          : 'Ande uma casa de cada vez: toque numa casa vizinha do robô.',
      )
  }
  const margem = 40
  return (
    <div className="flex flex-col items-center gap-3">
      {q.modo === 'achar' && q.pedidos ? (
        <div
          className="flex items-center justify-center gap-3"
          role="group"
          aria-label="Lugares para achar"
        >
          {q.pedidos.map((p, i) => (
            <BotaoCon
              key={lugarNoMapa(q, p)}
              rotulo={`Achar ${lugarNoMapa(q, p)}`}
              aceso={!fixo && daVez === i}
              treme={marks.has(`pedido-${i}`)}
              disabled={fixo}
              onClick={() => escolher(i)}
              style={{ opacity: 1, fontSize: 25 }}
            >
              <Pino n={i + 1} />
              {lugarNoMapa(q, p)}
            </BotaoCon>
          ))}
        </div>
      ) : null}
      <div className="flex items-center justify-center" style={{ gap: 18 }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="relative"
            style={{
              width: w + margem + (pontos ? 22 : 4),
              height: h + margem + (pontos ? 14 : 4),
            }}
          >
            <svg
              width={w + margem + 22}
              height={h + margem + 14}
              viewBox={`${pontos ? -margem : -margem} ${pontos ? -14 : -margem} ${w + margem + 22} ${h + margem + 14}`}
              className="absolute top-0 left-0"
              role="img"
              aria-label={pontos ? 'Malha de pontos' : 'Mapa'}
            >
              {pontos ? null : (
                <rect
                  width={w}
                  height={h}
                  rx="6"
                  fill="#ecfccb"
                  stroke={COR.tinta}
                  strokeWidth="4"
                />
              )}
              {contar(pontos ? q.colunas : q.colunas + 1).map((c) => (
                <line
                  key={`c${c}`}
                  x1={c * lado}
                  x2={c * lado}
                  y1={0}
                  y2={h}
                  stroke={pontos ? '#a9c0f0' : '#9cc26a'}
                  strokeWidth={pontos && c === 0 ? 5 : 2}
                />
              ))}
              {contar(pontos ? q.linhas : q.linhas + 1).map((l) => (
                <line
                  key={`l${l}`}
                  x1={0}
                  x2={w}
                  y1={l * lado}
                  y2={l * lado}
                  stroke={pontos ? '#a9c0f0' : '#9cc26a'}
                  strokeWidth={pontos && l === q.linhas - 1 ? 5 : 2}
                />
              ))}
              {contar(q.colunas).map((c) => (
                <text
                  key={`tc${c}`}
                  x={pontos ? c * lado : (c + 0.5) * lado}
                  y={pontos ? h + 32 : -11}
                  textAnchor="middle"
                  fontSize={24}
                  fontWeight={800}
                  fill={COR.tinta}
                >
                  {pontos ? c : String.fromCharCode(65 + c)}
                </text>
              ))}
              {contar(q.linhas).map((l) => (
                <text
                  key={`tl${l}`}
                  x={-18}
                  y={(pontos ? (q.linhas - 1 - l) * lado : (l + 0.5) * lado) + 8}
                  textAnchor="middle"
                  fontSize={24}
                  fontWeight={800}
                  fill={COR.tinta}
                >
                  {pontos ? l : l + 1}
                </text>
              ))}
              {trajeto.length > 1 ? (
                <polyline
                  points={trajeto.map((x) => centro(x).join(',')).join(' ')}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.85}
                />
              ) : null}
            </svg>
            {contar(q.colunas * q.linhas).map((casa) => {
              const [x, y] = centro(casa)
              const onde = [casa % q.colunas, Math.floor(casa / q.colunas)] as const
              const lugar = q.lugares.find((p) => casaDe(p.onde) === casa)
              const pinos = q.modo === 'achar' ? v.flatMap((c, i) => (c === casa ? [i] : [])) : []
              const alvo = Math.max(44, lado - (pontos ? 6 : 2))
              const nome = lugarNoMapa(q, onde)
              const comRobo = casa === aqui && q.modo !== 'achar'
              const bateu = andou?.bateu !== null && andou?.bateu !== undefined && comRobo
              return (
                <button
                  key={casa}
                  type="button"
                  aria-label={`${nome}${lugar && !(pontos && q.modo === 'achar') ? `, ${lugar.nome}` : ''}${comRobo ? ', o robô está aqui' : ''}`}
                  aria-pressed={pinos.length > 0 || trajeto.includes(casa)}
                  disabled={fixo || q.modo === 'montar'}
                  onClick={() => tocar(casa)}
                  className={cn(
                    'absolute grid place-items-center border-0 bg-transparent p-0',
                    bateu && 'fg-wrong',
                  )}
                  style={{
                    left: margem + x - alvo / 2,
                    top: (pontos ? 14 : margem) + y - alvo / 2,
                    width: alvo,
                    height: alvo,
                    borderRadius: pontos ? 99 : 8,
                    cursor: fixo || q.modo === 'montar' ? 'default' : 'pointer',
                    boxShadow: pinos.some((i) => marks.has(`pedido-${i}`)) ? ERRO : undefined,
                  }}
                >
                  {pontos ? (
                    <span
                      style={{
                        position: 'absolute',
                        width: 13,
                        height: 13,
                        borderRadius: 99,
                        background: COR.ilhaEscura,
                      }}
                    />
                  ) : null}
                  {lugar ? (
                    // Com o robô ou o número na mesma casa, o desenho encolhe no canto: os dois aparecem.
                    // Na malha de pontos, o robô fica em cima do ponto e só o desenho sai do lugar.
                    <span
                      className="absolute"
                      style={
                        comRobo && pontos
                          ? { left: -10, top: -14 }
                          : comRobo || (pinos.length && !pontos)
                            ? { left: 2, top: 2 }
                            : undefined
                      }
                    >
                      <DesenhoDoLugar
                        desenho={lugar.desenho}
                        lado={lado * (comRobo ? 0.48 : pinos.length && !pontos ? 0.66 : 0.78)}
                      />
                    </span>
                  ) : null}
                  {comRobo ? (
                    <span
                      className="absolute"
                      style={lugar && !pontos ? { right: 0, bottom: 0 } : undefined}
                    >
                      <RoboNoMapa olha={olha()} lado={lado * (lugar ? 0.68 : 0.76)} />
                    </span>
                  ) : null}
                  {pinos.length ? (
                    <span
                      className="absolute flex"
                      style={pontos ? undefined : { bottom: 3, right: 3 }}
                    >
                      {pinos.map((i) => (
                        <Pino key={i} n={i + 1} lado={pontos ? 30 : 26} />
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
          {achar || pontos ? null : <Legenda q={q} />}
        </div>
        {achar ? (
          q.lugares.length ? (
            <Legenda q={q} emPe />
          ) : null
        ) : (
          <Ordens {...props} fixo={fixo} />
        )}
      </div>
    </div>
  )
}

function DesenhoDoLugar({
  desenho,
  lado,
}: Readonly<{ desenho: Mapa['lugares'][number]['desenho']; lado: number }>) {
  return (
    <svg viewBox="0 0 100 100" width={lado} height={lado} aria-hidden="true" className="block">
      {LUGARES[desenho]}
    </svg>
  )
}

/** O nome de cada desenho do mapa: dentro da casa a letra sairia pequena demais. */
function Legenda({ q, emPe = false }: Readonly<{ q: Mapa; emPe?: boolean }>) {
  const nomes = q.lugares.filter((p, i) => q.lugares.findIndex((x) => x.nome === p.nome) === i)
  return (
    <ul
      className={cn(
        'm-0 flex list-none p-0',
        emPe ? 'flex-col gap-2 p-3' : 'flex-wrap justify-center gap-x-4 gap-y-1',
      )}
      style={emPe ? { ...CAIXA, width: 176 } : { maxWidth: 440 }}
    >
      {nomes.map((p) => (
        <li key={p.nome} className="flex items-center gap-2" style={{ whiteSpace: 'nowrap' }}>
          <DesenhoDoLugar desenho={p.desenho} lado={emPe ? 40 : 30} />
          <Numero tamanho={emPe ? 21 : 20}>{p.nome}</Numero>
        </li>
      ))}
    </ul>
  )
}
function Pino({ n, lado = 30 }: Readonly<{ n: number; lado?: number }>) {
  return (
    <span
      className="grid place-items-center"
      style={{
        width: lado,
        height: lado,
        borderRadius: 99,
        background: '#dc2626',
        boxShadow: '0 0 0 3px #fff',
      }}
    >
      <Numero tamanho={18} cor="#fff">
        {n}
      </Numero>
    </span>
  )
}
/** As ordens ao lado do mapa: para seguir uma a uma, ou para montar. */
function Ordens({
  q,
  v,
  marks,
  parado,
  mudar,
  fixo,
}: PropsDoCon<'mapa'> & Readonly<{ fixo: boolean }>) {
  if (q.modo === 'seguir') {
    const ordens = q.ordens ?? []
    const casas = andaNoMapa(q, ordens).casas
    // A ordem de agora: a do próximo passo que falta (vire conta junto com o ande que vem depois).
    const agora = casas[v.length]?.ordem ?? ordens.length
    return (
      <ol className="m-0 flex list-none flex-col gap-1.5 p-3" style={{ ...CAIXA, width: 222 }}>
        {ordens.map((ordem, i) => {
          const errada = marks.has(`ordem-${i}`)
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: as ordens são fixas
              key={i}
              className={cn('flex items-center gap-2 px-1.5', errada && 'fg-wrong')}
              style={{
                minHeight: 36,
                borderRadius: 10,
                background: errada
                  ? COR.vermelhoClaro
                  : !parado && agora === i
                    ? '#fff3c4'
                    : undefined,
              }}
            >
              <Rotulo tamanho={17}>{i + 1}</Rotulo>
              <Numero tamanho={20} style={{ whiteSpace: 'nowrap' }}>
                {textoDaOrdem(ordem, q.estilo)}
              </Numero>
            </li>
          )
        })}
      </ol>
    )
  }
  return (
    <div className="flex flex-col gap-3" style={{ width: 222 }}>
      <div
        role="group"
        aria-label="Ordens do robô"
        className="flex flex-wrap content-start gap-1.5 p-2.5"
        style={{ ...CAIXA, minHeight: 150 }}
      >
        {v.length ? null : <Rotulo tamanho={18}>As ordens entram aqui.</Rotulo>}
        {v.map((ordem, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é o lugar dela na fila
            key={i}
            type="button"
            aria-label={`Ordem ${i + 1}: ${textoDaOrdem(ordem, q.estilo)}. Tirar`}
            disabled={fixo}
            onClick={() => mudar(v.filter((_, k) => k !== i))}
            className={cn('border-0', marks.has(`ordem-${i}`) && 'fg-wrong')}
            style={{
              minWidth: 46,
              height: 44,
              borderRadius: 12,
              cursor: fixo ? 'default' : 'pointer',
              background: ordem > 9 ? '#ddd6fe' : '#fed7aa',
              boxShadow: marks.has(`ordem-${i}`) ? ERRO : 'inset 0 0 0 2px #00000030',
            }}
          >
            <Numero tamanho={22}>{ordem === 11 ? '↱' : ordem === 12 ? '↰' : ordem}</Numero>
          </button>
        ))}
      </div>
      {fixo && parado ? null : (
        <>
          <div className="flex flex-col gap-1.5" role="group" aria-label="Andar">
            <Rotulo tamanho={18}>
              {q.estilo === 'pontos' ? 'Ande quantos passos?' : 'Ande quantas casas?'}
            </Rotulo>
            <span className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <BotaoCon
                  key={n}
                  rotulo={textoDaOrdem(n, q.estilo)}
                  disabled={v.length >= 24}
                  onClick={() => mudar([...v, n])}
                  style={{
                    minWidth: 0,
                    minHeight: 48,
                    padding: 0,
                    borderRadius: 13,
                    background: '#c2410c',
                    boxShadow: '0 4px 0 #7c2d12',
                  }}
                >
                  {n}
                </BotaoCon>
              ))}
            </span>
          </div>
          {[11, 12].map((ordem) => (
            <BotaoCon
              key={ordem}
              rotulo={textoDaOrdem(ordem)}
              disabled={v.length >= 24}
              onClick={() => mudar([...v, ordem])}
              style={{
                minHeight: 48,
                fontSize: 20,
                background: '#6d28d9',
                boxShadow: '0 4px 0 #4c1d95',
              }}
            >
              {ordem === 11 ? '↱' : '↰'} {textoDaOrdem(ordem)}
            </BotaoCon>
          ))}
        </>
      )}
    </div>
  )
}
