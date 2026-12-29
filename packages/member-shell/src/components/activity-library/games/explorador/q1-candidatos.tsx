'use client'

import {
  ARQ_FALA_TECLADO,
  arqCandidatosCerto,
  arqCandidatosFala,
  arqCandidatosMaximos,
  arqCandidatosPares,
} from '@sistemazero/core/activity-games/explorador/q1'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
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
 * Arquiteto · Aula 10 · Os candidatos (protótipo `A10-Candidatos`). A tabela dos pares que somam
 * `soma` (maior · menor · diferença): tocar uma linha testa o par; a diferença aparece e o ponto
 * entra no gráfico “diferença × maior”, com a linha tracejada da diferença pedida. O par fora da
 * linha a tela recusa (com ✗); o que cai nela decide. Momento 1: o registro das condições
 * (“5 + 2 = ☐”, “5 − 2 = ☐”, cada uma ganha ✓ no enunciado) e “maior + maior = 7 + 3 = ☐☐”.
 * Momento 2: o par confere as duas sozinho e pede “maior = ☐”.
 */

// A tabela (as coordenadas do protótipo menos 24 e 112).
const TX = 24
const TW = 456
const RH = 58
const RG = 8
const RY0 = 112
const COLUNAS = '120px 120px 150px 66px'
// O gráfico: o eixo y em GX, o fim do eixo x em GR, a base em GB, GU px por unidade.
const GX = 580
const GR = 820
const GB = 358
const GU = 30
// O cartão do enunciado.
const CX = 860

export function ArqCandidatosGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_arq_candidatos'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { soma: S, diferenca: D } = config
  const pares = arqCandidatosPares(config)
  const certo = arqCandidatosCerto(config)
  const [M, m] = pares[certo] ?? [0, 0]
  const maximos = arqCandidatosMaximos(config)
  const certos = m1 ? [S, D, 2 * M] : [M]
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const achou = acertou || play.testados.includes(certo)
  const [treme, tremer] = useX2Treme()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)

  const aberta = parado || acertou || !achou ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 1)

  function testa(i: number) {
    if (parado || acertou) return
    if (achou) return onSay(ARQ_FALA_TECLADO)
    const testados = play.testados.includes(i) ? play.testados : [...play.testados, i]
    if (i === certo) return decide({ ...play, testados })
    tremer(`par-${i}`)
    if (testados !== play.testados) onPlay({ ...play, testados })
    onSay(arqCandidatosFala.par(config, i))
  }

  const testados = acertou ? [...new Set([...play.testados, certo])] : play.testados
  const xDe = (i: number) =>
    GX + 26 + Math.round((i * (GR - GX - 52)) / Math.max(pares.length - 1, 1))
  const yDe = (d: number) => GB - d * GU
  const c1 = m1 ? ok(0) : achou
  const c2 = m1 ? ok(1) : achou
  const passo = acertou ? maximos.length : !achou ? 0 : m1 && !ok(1) ? 1 : m1 ? 2 : 1
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const linhaTxt = `diferença ${D}`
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
      {/* A tabela dos pares */}
      <div
        aria-hidden="true"
        className="grid"
        style={{
          ...em(TX, 76, TW, 30),
          ...NUNITO,
          gridTemplateColumns: COLUNAS,
          fontSize: 18,
          color: tema.deep,
          textAlign: 'center',
          zIndex: 6,
        }}
      >
        <span>maior</span>
        <span>menor</span>
        <span>diferença</span>
        <span />
      </div>
      {pares.map(([maior, menor], i) => {
        const testado = testados.includes(i)
        const serve = maior - menor === D
        const marcado = acertou ? i === certo : play.testados.includes(certo) && i === certo
        const recusado = testado && !serve
        return (
          <button
            key={maior}
            type="button"
            aria-label={`Par ${maior} e ${menor}${testado ? `, diferença ${maior - menor}` : ', não testado'}`}
            disabled={parado}
            onClick={() => testa(i)}
            className={cn(
              'grid items-center border-0 p-0 active:translate-y-1',
              treme === `par-${i}` && 'fg-wrong',
            )}
            style={{
              ...BALOO,
              ...em(TX, RY0 + i * (RH + RG), TW, RH),
              gridTemplateColumns: COLUNAS,
              borderRadius: 18,
              fontSize: 34,
              color: COR.tinta,
              background: marcado ? COR.verdeClaro : '#ffffff',
              boxShadow: marcado
                ? `0 0 0 4px ${COR.verde}, 0 6px 0 4px ${COR.verdeEscuro}`
                : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 6,
            }}
          >
            <span>{maior}</span>
            <span>{menor}</span>
            <span
              style={{
                color: testado ? (serve ? COR.verdeEscuro : COR.vermelho) : '#9aa6bb',
              }}
            >
              {testado ? maior - menor : '?'}
            </span>
            <span className="grid place-items-center" aria-hidden="true">
              {marcado ? <Selo cor={COR.verde} certo /> : recusado ? <Selo cor="#cf3f36" /> : null}
            </span>
          </button>
        )
      })}

      {/* O gráfico “diferença × maior” */}
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 3 }}
      >
        <rect x={GX} y={GB - 8 * GU} width={GR - GX} height={8 * GU} fill="#ffffff" />
        {[2, 4, 6, 8].map((v) => (
          <path key={v} d={`M${GX - 6} ${GB - v * GU} H${GR}`} stroke={tema.edge} strokeWidth={2} />
        ))}
        <path
          d={`M${GX} ${GB} H${GR + 14}`}
          stroke={COR.tinta}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path d={`M${GR + 14} ${GB} l-12 -8 v16 z`} fill={COR.tinta} />
        <path
          d={`M${GX} ${GB} V${GB - 8 * GU - 14}`}
          stroke={COR.tinta}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path d={`M${GX} ${GB - 8 * GU - 14} l-8 12 h16 z`} fill={COR.tinta} />
        <path
          d={`M${GX} ${yDe(D)} H${GR}`}
          stroke="#e8a317"
          strokeWidth={4}
          strokeDasharray="10 7"
        />
      </svg>
      {[0, 2, 4, 6, 8].map((v) => (
        <span
          key={v}
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(GX - 40, GB - v * GU - 14, 28),
            textAlign: 'right',
            fontSize: 20,
            lineHeight: '28px',
            color: '#46536e',
            zIndex: 4,
          }}
        >
          {v}
        </span>
      ))}
      <RotuloN1 left={GX + 14} top={GB - 8 * GU - 30} tamanho={17} cor={tema.deep}>
        diferença
      </RotuloN1>
      <RotuloN1 left={GR - 46} top={GB + 42} tamanho={17} cor={tema.deep}>
        maior
      </RotuloN1>
      {pares.map(([maior], i) => (
        <span
          key={maior}
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(xDe(i) - 20, GB + 14, 40),
            textAlign: 'center',
            fontSize: 20,
            lineHeight: '26px',
            color: '#46536e',
            zIndex: 4,
          }}
        >
          {maior}
        </span>
      ))}
      <span
        aria-hidden="true"
        style={{
          ...NUNITO,
          ...em(GR - 130, yDe(D) - 34),
          height: 26,
          padding: '0 8px',
          borderRadius: 8,
          background: '#fff3c4',
          fontSize: 16,
          lineHeight: '26px',
          color: '#8a5a00',
          zIndex: 5,
        }}
      >
        {linhaTxt}
      </span>
      {testados.map((i) => {
        const [maior, menor] = pares[i] ?? [0, 0]
        const serve = maior - menor === D
        return (
          <span
            key={`ponto-${maior}`}
            aria-hidden="true"
            className="n1-anima"
            style={{
              ...em(xDe(i) - 12, yDe(maior - menor) - 12, 24, 24),
              borderRadius: '50%',
              background: serve ? COR.verde : tema.main,
              boxShadow: serve ? `0 0 0 4px #ffffff, 0 0 0 7px ${COR.verde}` : '0 0 0 3px #ffffff',
              animation: N1_PULA,
              zIndex: 7,
            }}
          />
        )
      })}
      {m1 && ok(2) ? (
        <TextoN1
          left={GX - 40}
          top={428}
          tamanho={28}
          cor={COR.verdeEscuro}
          style={{ animation: N1_PULA }}
        >
          {`maior = ${2 * M} ÷ 2 = ${M}`}
        </TextoN1>
      ) : null}

      {/* O enunciado, com o ✓ de cada condição */}
      <div
        className="flex flex-col"
        style={{
          ...em(CX, 76, 272),
          boxSizing: 'border-box',
          padding: '12px 16px',
          gap: 8,
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          zIndex: 6,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 17, color: tema.deep }}>Enunciado</span>
        <Condicao texto={`somam ${S}`} ok={c1} borda={tema.edge} />
        <Condicao texto={`diferença ${D}`} ok={c2} borda={tema.edge} />
        <span style={{ ...NUNITO, fontSize: 18, color: '#46536e' }}>Qual é o maior?</span>
      </div>

      {/* O registro */}
      {m1 ? (
        <>
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={TX}
            top={386}
            texto={achou ? `${M} + ${m} =` : '_ + _ ='}
            cor={corQ1(achou)}
            indice={0}
            caixas={1}
            max={maximos[0] ?? 1}
            valor={valor(0)}
            errada={marks.has('lacuna-0')}
            certa={ok(0)}
            disabled={parado || aberta !== 0}
            rotulo="A soma do par"
          />
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={TX + 230}
            top={386}
            texto={achou ? `${M} − ${m} =` : '_ − _ ='}
            cor={corQ1(achou)}
            indice={1}
            caixas={1}
            max={maximos[1] ?? 1}
            valor={valor(1)}
            errada={marks.has('lacuna-1')}
            certa={ok(1)}
            disabled={parado || aberta !== 1}
            rotulo="A diferença do par"
          />
          <LinhaQ1
            teclado={teclado}
            tema={tema}
            left={TX}
            top={456}
            texto={`maior + maior = ${S} + ${D} =`}
            tamanho={30}
            cor={corQ1(ok(1))}
            indice={2}
            caixas={String(2 * M).length}
            max={maximos[2] ?? 2}
            valor={valor(2)}
            errada={marks.has('lacuna-2')}
            certa={ok(2)}
            disabled={parado || aberta !== 2}
            rotulo="Maior mais maior"
          />
        </>
      ) : (
        <LinhaQ1
          teclado={teclado}
          tema={tema}
          left={TX}
          top={460}
          texto="maior ="
          tamanho={30}
          cor={corQ1(achou)}
          indice={0}
          caixas={1}
          max={maximos[0] ?? 1}
          valor={valor(0)}
          errada={marks.has('lacuna-0')}
          certa={ok(0)}
          disabled={parado || aberta !== 0}
          rotulo="O maior"
        />
      )}
      <span role="status" className="sr-only">
        {`Pares que somam ${S}; procure a diferença ${D}. Testados: ${
          testados.map((i) => (pares[i] ?? []).join(' e ')).join('; ') || 'nenhum'
        }.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={262}
        escala={0.9}
      />
    </QuadroAula>
  )
}

/** Uma condição do enunciado com a caixinha que ganha ✓. */
function Condicao({ texto, ok, borda }: Readonly<{ texto: string; ok: boolean; borda: string }>) {
  return (
    <span
      className="flex items-center justify-between"
      style={{ ...BALOO, fontSize: 28, lineHeight: '34px', color: COR.tinta }}
    >
      {texto}
      <span
        role="img"
        aria-label={ok ? `${texto}: confere` : `${texto}: falta conferir`}
        className="grid flex-none place-items-center"
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          background: ok ? COR.verde : '#ffffff',
          boxShadow: `0 0 0 2px ${ok ? COR.verde : borda}`,
        }}
      >
        {ok ? (
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="#ffffff"
              strokeWidth="3.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </span>
    </span>
  )
}

/** O selo redondo da linha: ✓ verde (o par serve) ou ✗ vermelho. */
function Selo({ cor, certo = false }: Readonly<{ cor: string; certo?: boolean }>) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={cor} />
      {certo ? (
        <path
          d="M6.5 12.5l3.5 3.5 7.5-8"
          stroke="#ffffff"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d="M8 8l8 8M16 8l-8 8" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  )
}
