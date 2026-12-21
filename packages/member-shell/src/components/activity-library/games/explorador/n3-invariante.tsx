'use client'

import {
  INV_MONTE_MAX,
  invHistorico,
  invParidade,
  invRegistroCertos,
  invTexto,
} from '@sistemazero/core/activity-games/explorador/n3'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import {
  indiceDe,
  LacunaEmLinha,
  LinhaN3,
  N3_COR,
  RotuloN3,
  TREME_N3,
  useLacunaAberta,
} from './n3-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 18 · O que não muda (protótipo `I18-Invariante`). O histórico em fila no alto e a bandeira do
 * alvo à direita. Um monte: as peças, os botões “+2” e “−2”; depois das jogadas o histórico se
 * pinta (“ímpar” só aparece agora), as peças se juntam em pares com a sobra amarela e abre o
 * registro “5 em pares: 2 pares e sobra ☐” e “a sobra ☐ fica”. Dois montes, a e b, e o botão
 * “passa 1 de b para a”; o registro “3 + 9 = ☐☐” (com ele certo, o histórico mostra a soma de cada
 * dupla) e “5 + 8 = ☐☐”. Tirar 2 de 1 e passar de b vazio tremem, com o porquê. Com
 * `sobraNoDesenho` (opcional; a V23 do Visionário), a 1ª linha fica só no desenho (“2 pares e a
 * sobra”) e o registro é só “a sobra ☐ fica”, a lacuna 0 da jogada.
 */

const BANDEIRA = (cor: string) => (
  <svg width="30" height="36" viewBox="0 0 30 36" aria-hidden="true">
    <path d="M5 3 V34" stroke={N3_COR.tinta} strokeWidth="3" strokeLinecap="round" />
    <path d="M6 4 H26 L21 11 L26 18 H6z" fill={cor} />
  </svg>
)

/** 5 em pares: 2 pares e 1 sem par (o desenho do registro). */
function EmPares({ n, tema }: Readonly<{ n: number; tema: ReturnType<typeof temaAula> }>) {
  const pares = Math.floor(n / 2)
  const largura = pares * 58 + (n % 2 ? 30 : 0) + 8
  return (
    <svg
      width={largura * 0.8}
      height="32"
      viewBox={`0 0 ${largura} 38`}
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      {Array.from({ length: pares }, (_, k) => {
        const x = 4 + k * 58
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: os pares do desenho são fixos
          <g key={k}>
            <rect
              x={x}
              y="4"
              width="52"
              height="30"
              rx="15"
              fill="none"
              stroke={tema.edge}
              strokeWidth="2.5"
            />
            <circle cx={x + 15} cy="19" r="10" fill={tema.main} />
            <circle cx={x + 37} cy="19" r="10" fill={tema.main} />
          </g>
        )
      })}
      {n % 2 ? (
        <circle
          cx={4 + pares * 58 + 14}
          cy="19"
          r="10"
          fill={N3_COR.amarelo}
          stroke={N3_COR.amareloEscuro}
          strokeWidth="2"
        />
      ) : null}
    </svg>
  )
}

export function InvarianteGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_invariante'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const um = config.montes.length === 1
  const historico = invHistorico(config.montes, play.jogadas)
  const estado = historico[historico.length - 1] ?? config.montes
  const [a = 0, b = 0] = estado
  const [alvoA = 0, alvoB = 0] = config.alvo
  const total = config.jogadas
  const pintou = play.jogadas.length >= total
  const certos = invRegistroCertos(config)
  /** A sobra já está no desenho: a única lacuna (a 0 da jogada) é a da sobra que fica. */
  const desenho = Boolean(config.sobraNoDesenho)
  /** O índice, na jogada, da lacuna da 2ª linha (“a sobra ☐ fica”, ou a soma do alvo). */
  const iB = desenho ? 0 : 1
  const okA = desenho || play.registro[0] === certos[0]
  const okB = play.registro[iB] === certos[iB]
  const passo = !pintou ? 0 : !okA ? 1 : !okB ? 2 : 3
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
  const pedida = parado || !pintou ? null : !okA ? 0 : !okB ? iB : null
  useLacunaAberta(teclado, pedida, pedida === null ? 0 : (config.lacunas[pedida] ?? 1))

  function tremer(k: number) {
    setTreme(k)
    timers.limpar()
    timers.depois(() => setTreme(null), 700)
  }
  function joga(jogada: 1 | -1) {
    if (parado) return
    if (pintou) return onSay('Agora complete o registro com o teclado.')
    if (um) {
      if (jogada < 0 && a < 2) {
        onSay(`Não dá para tirar 2 de ${a}.`)
        return tremer(1)
      }
      if (jogada > 0 && a + 2 > INV_MONTE_MAX) {
        onSay('O monte está cheio. Tente −2.')
        return tremer(0)
      }
    } else if (b < 1) {
      onSay('b está vazio: não dá para passar.')
      return tremer(0)
    }
    const next = { ...play, jogadas: [...play.jogadas, jogada] }
    if (next.jogadas.length >= total) return decide(next)
    onPlay(next)
    const faltam = total - next.jogadas.length
    if (um) {
      const n = a + 2 * jogada
      onSay(`Ficou ${n}. ${faltam === 1 ? 'Falta 1 jogada.' : `Faltam ${faltam} jogadas.`}`)
    } else {
      const na = a + 1
      const nb = b - 1
      onSay(
        na === alvoA
          ? `a chegou a ${na}, mas b ficou ${nb}, e não ${alvoB}. Passe mais uma vez.`
          : `Ficou (${na}, ${nb}). Passe de novo.`,
      )
    }
  }

  // O histórico: um monte, os últimos 15; dois montes, as últimas 9 duplas.
  const vistos = historico.slice(um ? -15 : -9)
  const somas = !um && okA
  const pintado = um ? pintou : somas
  const alvoTexto = invTexto(config.alvo)

  // As peças do monte: soltas em fileiras de 5; pintado, em pares com a sobra amarela.
  const pecasUm = Array.from({ length: um ? a : 0 }, (_, i) => {
    const sobra = pintou && i === a - 1 && a % 2 === 1
    if (!pintou) return { x: 188 + (i % 5) * 60, y: 326 + Math.floor(i / 5) * 54, s: 32, sobra }
    const u = Math.floor(i / 2)
    return {
      x: 180 + (u % 4) * 88 + 8 + (i % 2) * 36,
      y: 320 + Math.floor(u / 4) * 58 + 7,
      s: 32,
      sobra,
    }
  })
  const pares = um && pintou ? Math.floor(a / 2) : 0
  const grade = (x0: number, n: number) =>
    Array.from({ length: n }, (_, i) => ({
      x: x0 + 24 + (i % 4) * 50,
      y: 404 + Math.floor(i / 4) * 46,
      s: 36,
      sobra: false,
    }))
  const pecasDois = um ? [] : [...grade(44, a), ...grade(300, b)]
  const botaoSombra = (k: number) =>
    treme === k
      ? `0 0 0 4px ${N3_COR.vermelho}, 0 7px 0 4px ${N3_COR.vermelhoEscuro}`
      : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`
  const lacuna = (i: number, rotulo: string, tamanho = 38) => (
    <LacunaEmLinha
      teclado={teclado}
      indice={i}
      max={config.lacunas[i] ?? 1}
      valor={play.registro[i]}
      errada={marks.has(`lacuna-${i}`)}
      certa={(i === iB ? okB : okA) || disabled}
      tema={tema}
      disabled={parado || pedida !== i}
      rotulo={rotulo}
      largura={48}
      altura={62}
      tamanho={tamanho}
    />
  )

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
      <span
        className="absolute"
        style={{ ...NUNITO, ...pos(46, 184), fontSize: 17, color: tema.deep, zIndex: 6 }}
      >
        histórico
      </span>
      <ol aria-label="Histórico" className="m-0 list-none p-0">
        {vistos.map((item, i) => {
          const largura = um ? 56 : 96
          const valor = item[0] ?? 0
          const sob = !pintado
            ? ''
            : um
              ? invParidade(valor)
              : `soma ${(item[0] ?? 0) + (item[1] ?? 0)}`
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: o histórico só cresce, na ordem
              key={i}
              className="absolute flex flex-col items-center"
              style={{ ...pos(44 + i * (largura + (um ? 6 : 8)), 208, largura), gap: 3, zIndex: 6 }}
            >
              <span
                className="grid w-full place-items-center whitespace-nowrap"
                style={{
                  ...BALOO,
                  height: 56,
                  borderRadius: 16,
                  fontSize: um ? 32 : 26,
                  color: N3_COR.tinta,
                  background: pintado ? N3_COR.amareloClaro : '#ffffff',
                  boxShadow: pintado
                    ? `0 0 0 3px ${N3_COR.amareloBorda}`
                    : `0 0 0 3px ${tema.edge}`,
                }}
              >
                {invTexto(item)}
              </span>
              <span style={{ ...NUNITO, fontSize: 15, color: '#8a5a00', whiteSpace: 'nowrap' }}>
                {sob}
              </span>
            </li>
          )
        })}
      </ol>

      <div
        role="img"
        aria-label={`Alvo: ${alvoTexto}`}
        className="absolute flex items-center justify-center"
        style={{
          ...pos(1000, 190, 156, 94),
          gap: 8,
          boxSizing: 'border-box',
          borderRadius: 22,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.main}`,
          zIndex: 6,
        }}
      >
        {BANDEIRA(tema.main)}
        <div className="flex flex-col items-center">
          <span style={{ ...NUNITO, fontSize: 15, color: N3_COR.cinzaClaro }}>
            {um && pintou ? `alvo: ${invParidade(alvoA)}` : 'alvo'}
          </span>
          <span
            style={{
              ...BALOO,
              fontSize: um ? 44 : 30,
              color: tema.deep,
              whiteSpace: 'nowrap',
            }}
          >
            {alvoTexto}
          </span>
        </div>
      </div>

      {um ? (
        <>
          <div
            role="status"
            aria-label={`Monte: ${a} peças`}
            style={{
              ...pos(44, 300, 496, 248),
              boxSizing: 'border-box',
              borderRadius: 26,
              background: '#fff',
              boxShadow: `0 0 0 3px ${tema.edge}`,
              zIndex: 5,
            }}
          >
            <span
              className="absolute"
              style={{ ...NUNITO, left: 22, top: 14, fontSize: 18, color: tema.deep }}
            >
              monte
            </span>
            <span
              className="absolute text-center"
              style={{ ...BALOO, left: 14, top: 44, width: 116, fontSize: 84, lineHeight: 1.1 }}
            >
              {a}
            </span>
            <span
              className="absolute text-center"
              style={{
                ...NUNITO,
                left: 14,
                top: 150,
                width: 116,
                fontSize: 17,
                color: N3_COR.cinzaClaro,
              }}
            >
              peças
            </span>
          </div>
          {Array.from({ length: pares }, (_, u) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: os contornos dos pares são fixos
              key={u}
              aria-hidden="true"
              style={{
                ...pos(180 + (u % 4) * 88, 320 + Math.floor(u / 4) * 58, 80, 46),
                boxSizing: 'border-box',
                borderRadius: 23,
                boxShadow: `0 0 0 3px ${tema.edge}`,
                zIndex: 6,
              }}
            />
          ))}
        </>
      ) : (
        (
          [
            ['a', a, 44],
            ['b', b, 300],
          ] as const
        ).map(([nome, n, x]) => (
          <div
            key={nome}
            role="status"
            aria-label={`Monte ${nome}: ${n}`}
            style={{
              ...pos(x, 300, 240, 248),
              boxSizing: 'border-box',
              borderRadius: 26,
              background: '#fff',
              boxShadow: `0 0 0 3px ${tema.edge}`,
              zIndex: 5,
            }}
          >
            <span
              className="absolute"
              style={{ ...BALOO, left: 22, top: 12, fontSize: 32, color: tema.main }}
            >
              {nome}
            </span>
            <span
              className="absolute"
              style={{ ...BALOO, right: 26, top: 6, fontSize: 72, lineHeight: 1.1 }}
            >
              {n}
            </span>
          </div>
        ))
      )}
      {[...pecasUm, ...pecasDois].map((p, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as peças do monte são iguais
          key={i}
          aria-hidden="true"
          data-peca={p.sobra ? 'sobra' : 'par'}
          style={{
            ...pos(p.x, p.y, p.s, p.s),
            borderRadius: '50%',
            background: p.sobra ? N3_COR.amarelo : tema.main,
            boxShadow: p.sobra ? `0 0 0 3px ${N3_COR.amareloEscuro}` : 'none',
            zIndex: 7,
            transition: 'left .2s, top .2s',
          }}
        />
      ))}

      {um ? (
        (
          [
            [1, '+2', 'põe 2', 'Põe 2 peças'],
            [-1, '−2', 'tira 2', 'Tira 2 peças'],
          ] as const
        ).map(([jogada, texto, sub, rotulo], k) => (
          <button
            key={rotulo}
            type="button"
            aria-label={rotulo}
            disabled={parado}
            onClick={() => joga(jogada)}
            className="flex items-center justify-center border-0 p-0 active:translate-y-1"
            style={{
              ...pos(44 + k * 258, 562, 238, 86),
              gap: 12,
              borderRadius: 24,
              cursor: 'pointer',
              zIndex: 6,
              background: treme === k ? N3_COR.vermelhoClaro : '#ffffff',
              boxShadow: botaoSombra(k),
              animation: treme === k ? TREME_N3 : undefined,
            }}
          >
            <span style={{ ...BALOO, fontSize: 48, color: tema.deep }}>{texto}</span>
            <span style={{ ...NUNITO, fontSize: 18, color: N3_COR.cinza }}>{sub}</span>
          </button>
        ))
      ) : (
        <button
          type="button"
          aria-label="Passa 1 de b para a"
          disabled={parado}
          onClick={() => joga(1)}
          className="flex items-center justify-center border-0 p-0 active:translate-y-1"
          style={{
            ...pos(44, 562, 496, 86),
            gap: 14,
            borderRadius: 24,
            cursor: 'pointer',
            zIndex: 6,
            background: treme === 0 ? N3_COR.vermelhoClaro : '#ffffff',
            boxShadow: botaoSombra(0),
            animation: treme === 0 ? TREME_N3 : undefined,
          }}
        >
          <svg width="54" height="34" viewBox="0 0 54 34" aria-hidden="true">
            <path
              d="M50 17 H8 M20 5 L8 17 L20 29"
              stroke={tema.main}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span style={{ ...BALOO, fontSize: 32, color: tema.deep }}>passa 1 de b para a</span>
        </button>
      )}

      <div
        className="absolute"
        style={{
          ...pos(556, 300, 296, 348),
          boxSizing: 'border-box',
          padding: '14px 16px',
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          zIndex: 5,
        }}
      >
        {!pintou ? (
          <>
            <span style={{ ...BALOO, display: 'block', fontSize: 30, color: tema.deep }}>
              {um ? `Jogue ${total} vezes` : `Passe ${total} vezes`}
            </span>
            <RotuloN3 cor={N3_COR.cinza} style={{ marginTop: 6 }}>
              e olhe o histórico
            </RotuloN3>
            <div
              role="img"
              aria-label={`Jogadas: ${play.jogadas.length} de ${total}`}
              className="flex"
              style={{ gap: 12, marginTop: 22 }}
            >
              {Array.from({ length: total }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: as bolinhas das jogadas são fixas
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: i < play.jogadas.length ? tema.main : '#ffffff',
                    boxShadow: `0 0 0 3px ${tema.edge}`,
                  }}
                />
              ))}
            </div>
          </>
        ) : um ? (
          <>
            <RotuloN3 cor={tema.deep}>Registro</RotuloN3>
            <LinhaN3 tamanho={26} style={{ marginTop: 6 }}>
              {config.montes[0]} em pares:
              <EmPares n={config.montes[0] ?? 0} tema={tema} />
            </LinhaN3>
            <LinhaN3 tamanho={26} style={{ marginTop: 4 }}>
              {Math.floor((config.montes[0] ?? 0) / 2)} pares e {desenho ? 'a sobra' : 'sobra'}
              {desenho ? null : lacuna(0, 'Lacuna da sobra')}
            </LinhaN3>
            <div style={{ height: 2, background: tema.light, margin: '12px 0 10px' }} />
            <LinhaN3 tamanho={22}>+2 ou −2 mexe em pares:</LinhaN3>
            <LinhaN3 tamanho={26} style={{ marginTop: 4 }}>
              a sobra {lacuna(iB, 'Lacuna da sobra que fica')} fica
            </LinhaN3>
          </>
        ) : (
          <>
            <RotuloN3 cor={tema.deep}>Registro: some a dupla</RotuloN3>
            <LinhaN3 tamanho={38} style={{ marginTop: 18, gap: 12 }}>
              {config.montes[0]} + {config.montes[1]} ={lacuna(0, 'Lacuna da soma do começo', 40)}
            </LinhaN3>
            <RotuloN3 cor={N3_COR.cinzaClaro} tamanho={16} style={{ marginTop: 16 }}>
              o alvo
            </RotuloN3>
            <LinhaN3 tamanho={38} style={{ marginTop: 2, gap: 12 }}>
              {alvoA} + {alvoB} ={lacuna(1, 'Lacuna da soma do alvo', 40)}
            </LinhaN3>
          </>
        )}
      </div>
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} left={844} top={188} />
    </QuadroAula>
  )
}
