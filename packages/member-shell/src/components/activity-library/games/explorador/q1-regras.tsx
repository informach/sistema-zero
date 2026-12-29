'use client'

import {
  ARQ_FALA_TECLADO,
  ARQ_REGRAS_FIM,
  arqRegras,
  arqRegrasFala,
  arqRegrasMaximos,
} from '@sistemazero/core/activity-games/explorador/q1'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import {
  confirmadaN1,
  indiceN1,
  N1_PULA,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import { abertaQ1, acertouQ1, corQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Treme } from './x2-comum'

/**
 * Arquiteto · Aula 13 · Duas regras (protótipo `A13-Regras`). As regras f(x) = 2x + 2 (bolinhas
 * na cor do tema) e g(x) = x + 7 (quadradinhos escuros) no alto; a tabela deitada (x · f(x) · g(x),
 * x de 0 a 7) e, embaixo, o gráfico com as colunas alinhadas aos pontos. “x + 1” avança um x por
 * vez (o Zappy lê a distância); tocar a coluna do empate a marca com um anel no gráfico. Momento 1:
 * o registro da regra (“x + 2 = ☐☐”, “x = ☐☐”). Momento 2: “x = ☐☐” direto.
 */

const NAVY = '#0f1a33'
// A tabela deitada: esquerda, topo, altura da linha, largura e folga da coluna, 1ª coluna de x.
const TX = 24
const TY = 134
const RH = 44
const CW = 58
const CG = 4
const C0 = TX + 100
// O gráfico: eixo y, base, px por unidade de saída, fim do eixo x.
const GX = 116
const GB = 518
const GU = 11
const GR = 636
// A coluna da direita.
const RX = 648

export function ArqRegrasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_regras'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { fMais: fb, gMais: gb } = config
  const { f, g, empate: X } = arqRegras(config)
  const maximos = arqRegrasMaximos(config)
  const certos = m1 ? [gb, X] : [X]
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const achou = acertou || play.empate
  const [treme, tremer] = useX2Treme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)
  const xAte = Math.max(play.x, achou ? X : 0)

  const aberta = parado || acertou || !achou ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  function mais() {
    if (parado || acertou) return
    if (achou) return onSay(ARQ_FALA_TECLADO)
    if (play.x >= ARQ_REGRAS_FIM) {
      tremer('mais')
      return onSay(arqRegrasFala.fim)
    }
    const x = play.x + 1
    onPlay({ ...play, x })
    onSay(arqRegrasFala.mais(config, x))
  }
  function coluna(i: number) {
    if (parado || acertou) return
    if (achou) return onSay(ARQ_FALA_TECLADO)
    if (i > play.x) return onSay(arqRegrasFala.vazia)
    if (f(i) !== g(i)) {
      tremer(`coluna-${i}`)
      return onSay(arqRegrasFala.coluna(config, i))
    }
    decide({ ...play, empate: true })
  }

  const cx = (i: number) => C0 + CW / 2 + i * (CW + CG)
  const cy = (v: number) => GB - v * GU
  const idx = Array.from({ length: xAte + 1 }, (_, i) => i)
  const caminho = (valor: (i: number) => number) =>
    idx.map((i) => `${i ? 'L' : 'M'}${cx(i)} ${cy(valor(i))}`).join(' ')
  const passo = acertou ? 3 : achou ? 2 : play.x >= X ? 1 : 0
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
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
      {/* As duas regras */}
      <div className="flex items-center" style={{ ...em(TX, 74), height: 48, gap: 14, zIndex: 6 }}>
        <Regra cor={tema.main} borda={tema.edge} forma="bola">{`f(x) = 2x + ${fb}`}</Regra>
        <Regra cor={NAVY} borda={tema.edge} forma="quadrado">{`g(x) = x + ${gb}`}</Regra>
      </div>

      {/* A tabela deitada */}
      <div
        aria-hidden="true"
        className="grid items-center justify-items-center"
        style={{
          ...BALOO,
          ...em(TX, TY, 92, 3 * RH),
          gridTemplateRows: `repeat(3, ${RH}px)`,
          borderRadius: 14,
          background: tema.light,
          fontSize: 24,
          zIndex: 6,
        }}
      >
        <span style={{ color: COR.tinta }}>x</span>
        <span style={{ color: tema.main }}>f(x)</span>
        <span style={{ color: NAVY }}>g(x)</span>
      </div>
      {Array.from({ length: ARQ_REGRAS_FIM + 1 }, (_, i) => {
        const on = i <= xAte
        const emp = achou && i === X
        const nova = i === play.x && !achou
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as colunas são fixas (x = 0 a 7)
            key={i}
            type="button"
            aria-label={on ? `x = ${i}: f dá ${f(i)}, g dá ${g(i)}` : `x = ${i}, coluna vazia`}
            disabled={parado}
            onClick={() => coluna(i)}
            className={cn(
              'grid items-center justify-items-center border-0 p-0',
              treme === `coluna-${i}` && 'fg-wrong',
            )}
            style={{
              ...BALOO,
              ...em(C0 + i * (CW + CG), TY, CW, 3 * RH),
              gridTemplateRows: `repeat(3, ${RH}px)`,
              borderRadius: 14,
              fontSize: 28,
              background: emp ? COR.verdeClaro : on ? '#ffffff' : '#f4f6fa',
              boxShadow: emp
                ? `0 0 0 4px ${COR.verde}`
                : nova
                  ? `0 0 0 3px ${COR.amarelo}`
                  : on
                    ? `0 0 0 2px ${tema.edge}`
                    : '0 0 0 2px #e3e8f0',
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
            }}
          >
            <span style={{ color: '#46536e' }}>{i}</span>
            <span style={{ color: tema.main }}>{on ? f(i) : ''}</span>
            <span style={{ color: NAVY }}>{on ? g(i) : ''}</span>
          </button>
        )
      })}

      {/* O gráfico, com as colunas alinhadas aos pontos */}
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 4 }}
      >
        <rect x={GX} y={GB - 18 * GU} width={GR - GX} height={18 * GU} fill="#ffffff" />
        {[6, 12, 18].map((v) => (
          <path
            key={v}
            d={`M${GX} ${cy(v)} H${GR}`}
            stroke={tema.edge}
            strokeWidth={2}
            strokeDasharray="6 6"
          />
        ))}
        <path
          d={`M${GX} ${GB} H${GR + 12}`}
          stroke={COR.tinta}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path d={`M${GR + 12} ${GB} l-12 -8 v16 z`} fill={COR.tinta} />
        <path
          d={`M${GX} ${GB} V${GB - 18 * GU - 12}`}
          stroke={COR.tinta}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path d={`M${GX} ${GB - 18 * GU - 12} l-8 12 h16 z`} fill={COR.tinta} />
        <path
          d={caminho(f)}
          stroke={tema.main}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={caminho(g)}
          stroke={NAVY}
          strokeWidth={3}
          fill="none"
          strokeDasharray="8 6"
          strokeLinecap="round"
        />
      </svg>
      {[0, 6, 12, 18].map((v) => (
        <span
          key={v}
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(GX - 40, cy(v) - 13, 30),
            textAlign: 'right',
            fontSize: 20,
            lineHeight: '26px',
            color: '#46536e',
            zIndex: 4,
          }}
        >
          {v}
        </span>
      ))}
      <RotuloN1 left={GX + 14} top={GB - 18 * GU - 30} tamanho={17} cor={tema.deep}>
        saída
      </RotuloN1>
      <TextoN1 left={GR + 2} top={GB - 34} tamanho={22}>
        x
      </TextoN1>
      {idx.map((i) => (
        <span
          key={`g-${i}`}
          aria-hidden="true"
          style={{
            ...em(cx(i) - 8, cy(g(i)) - 8, 16, 16),
            borderRadius: 3,
            background: NAVY,
            boxShadow: '0 0 0 3px #ffffff',
            zIndex: 6,
          }}
        />
      ))}
      {idx.map((i) => (
        <span
          key={`f-${i}`}
          aria-hidden="true"
          style={{
            ...em(cx(i) - 9, cy(f(i)) - 9, 18, 18),
            borderRadius: '50%',
            background: tema.main,
            boxShadow: '0 0 0 3px #ffffff',
            zIndex: 7,
          }}
        />
      ))}
      {achou ? (
        <>
          <span
            aria-hidden="true"
            className="n1-anima"
            style={{
              ...em(cx(X) - 22, cy(f(X)) - 22, 44, 44),
              borderRadius: '50%',
              boxShadow: `0 0 0 5px ${COR.verde}`,
              animation: N1_PULA,
              zIndex: 8,
            }}
          />
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(cx(X) - 40, cy(f(X)) - 62, 80, 30),
              borderRadius: 10,
              background: COR.verde,
              color: '#ffffff',
              textAlign: 'center',
              fontSize: 20,
              lineHeight: '30px',
              zIndex: 8,
            }}
          >
            {`x = ${X}`}
          </span>
        </>
      ) : null}

      {/* A coluna da direita: avançar x e o registro */}
      <button
        type="button"
        aria-label="Avançar x um passo"
        disabled={parado}
        onClick={mais}
        className={cn(
          'flex items-center justify-center border-0 active:translate-y-1',
          treme === 'mais' && 'fg-wrong',
        )}
        style={{
          ...BALOO,
          ...em(RX, 76, 200, 84),
          gap: 10,
          borderRadius: 26,
          background: tema.main,
          color: '#ffffff',
          boxShadow: `0 8px 0 ${tema.step}`,
          fontSize: 38,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 6,
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M3 12h15M13 6l6 6-6 6"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        x + 1
      </button>
      <span
        aria-live="polite"
        style={{
          ...BALOO,
          ...em(RX + 224, 84),
          height: 64,
          display: 'flex',
          alignItems: 'center',
          fontSize: 40,
          color: COR.tinta,
          zIndex: 6,
        }}
      >
        {`x = ${play.x}`}
      </span>
      {m1 ? (
        <>
          <RotuloN1 left={RX} top={184} cor={tema.deep}>
            Registro
          </RotuloN1>
          <TextoN1 left={RX} top={208} tamanho={32} cor={corQ1(achou)}>
            {`2x + ${fb} = x + ${gb}`}
          </TextoN1>
          <RotuloN1 left={RX} top={260} tamanho={16} cor="#5b6880">
            tire x dos dois lados
          </RotuloN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={282}
            texto={`x + ${fb} =`}
            cor={corQ1(achou)}
            indice={0}
            caixas={String(gb).length}
            max={maximos[0] ?? 2}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="Sem o x"
            largura={46}
          />
          <RotuloN1 left={RX} top={352} tamanho={16} cor="#5b6880">
            {`tire ${fb} dos dois lados`}
          </RotuloN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={374}
            texto="x ="
            cor={corQ1(ok(0))}
            indice={1}
            caixas={String(X).length}
            max={maximos[1] ?? 2}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="A entrada x"
            largura={46}
          />
        </>
      ) : (
        <>
          <RotuloN1 left={RX} top={188} largura={220} cor={tema.deep}>
            a entrada que dá a mesma saída
          </RotuloN1>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={RX}
            top={248}
            texto="x ="
            tamanho={36}
            cor={corQ1(achou)}
            indice={0}
            caixas={String(X).length}
            max={maximos[0] ?? 2}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="A entrada x"
            largura={46}
          />
        </>
      )}
      <span role="status" className="sr-only">
        {`f(x) = 2x + ${fb} e g(x) = x + ${gb}. A tabela vai até x = ${xAte}.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={880}
        top={268}
        escala={0.85}
      />
    </QuadroAula>
  )
}

/** O cartão de uma regra, com a bolinha (f) ou o quadradinho (g) do gráfico. */
function Regra({
  cor,
  borda,
  forma,
  children,
}: Readonly<{ cor: string; borda: string; forma: 'bola' | 'quadrado'; children: string }>) {
  return (
    <span
      className="flex items-center"
      style={{
        ...BALOO,
        height: 48,
        padding: '0 16px 0 12px',
        gap: 10,
        borderRadius: 16,
        background: '#ffffff',
        boxShadow: `0 0 0 3px ${borda}`,
        fontSize: 28,
        color: cor,
      }}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        {forma === 'bola' ? (
          <circle cx="11" cy="11" r="9" fill={cor} />
        ) : (
          <rect x="3" y="3" width="16" height="16" rx="2" fill={cor} />
        )}
      </svg>
      {children}
    </span>
  )
}
