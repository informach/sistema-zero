'use client'

import {
  VIS_POLINOMIO_CERTO,
  VIS_POLINOMIO_RAIZ,
  VIS_POLINOMIO_XS,
  visNumero,
  visPolinomio,
  visPolinomioFala,
  visPolinomioMaximos,
  visPolinomioTexto,
} from '@sistemazero/core/activity-games/explorador/w1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, N1Estilos, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { LacunaLinhaW1, useTremeW1, W1_CINZA } from './w1-comum'

/**
 * Visionário · Aula 8 · Valor e resto (protótipo `V08-Polinomio`). P(x) dividido por x − 2, a
 * linha da divisão P(x) = (x − 2) · Q(x) + r e a tabela de valores x = −2 … 3: tocar um x revela
 * x − 2 nele (a tabela guarda o que já foi visto) e reescreve a divisão naquele x. Os x em que
 * x − 2 não zera a tela recusa (treme, com o porquê); x = 2 decide. Momento 1: o registro parcial
 * “P(2) = 2³ + 2 · 2 + 5 = ☐ + ☐ + 5 = ☐☐”. Momento 2: “resto = P(2) = ☐☐” direto.
 */

// A tabela (as coordenadas do protótipo menos 24 e 112).
const COL0 = 152
const COLW = 104
const TY = 250
const RX = 844

export function VisPolinomioGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_polinomio'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { cubo, parcela, resto } = visPolinomio(config)
  const maximos = visPolinomioMaximos(config)
  const certos = m1 ? [cubo, parcela, resto] : [resto]
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const achou = acertou || play.testados.includes(VIS_POLINOMIO_CERTO)
  const [ultimo, setUltimo] = useState<number | null>(null)
  const [treme, tremer] = useTremeW1(700)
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
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  function tocaX(i: number) {
    if (parado || acertou) return
    if (achou) return onSay(visPolinomioFala.jaCerto(aberta !== null))
    const testados = play.testados.includes(i) ? play.testados : [...play.testados, i]
    setUltimo(i)
    if (i === VIS_POLINOMIO_CERTO) return decide({ ...play, testados })
    tremer(`x-${i}`)
    if (testados !== play.testados) onPlay({ ...play, testados })
    onSay(visPolinomioFala.x(i))
  }

  const vistos = acertou ? [...new Set([...play.testados, VIS_POLINOMIO_CERTO])] : play.testados
  const sel = achou ? VIS_POLINOMIO_CERTO : (ultimo ?? play.testados.at(-1) ?? null)
  const xSel = sel === null ? null : (VIS_POLINOMIO_XS[sel] ?? 0)
  const a = VIS_POLINOMIO_RAIZ
  const idLinha =
    xSel === null
      ? 'Em que x a parcela (x − 2) · Q(x) some?'
      : achou
        ? `P(${a}) = (${a} − ${a}) · Q(${a}) + r = 0 + r = r`
        : `P(${visNumero(xSel)}) = (${visNumero(xSel)} − ${a}) · Q(${visNumero(xSel)}) + r = ${visNumero(xSel - a)} · Q(${visNumero(xSel)}) + r`
  const idCor = xSel === null ? tema.deep : achou ? COR.verdeEscuro : COR.vermelhoEscuro
  const fim = ok(maximos.length - 1)
  const passo = acertou ? 3 : achou ? 1 : 0
  const valor = (i: number) => (acertou ? certos[i] : play.registro[i])
  const lacuna = (i: number, caixas: number, rotulo: string) => (
    <LacunaLinhaW1
      teclado={teclado}
      tema={tema}
      indice={i}
      caixas={caixas}
      max={maximos[i] ?? 2}
      valor={valor(i)}
      errada={marks.has(`lacuna-${i}`)}
      certa={ok(i)}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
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
      onDecide={decide}
    >
      <N1Estilos />
      {/* O polinômio e o divisor */}
      <div
        className="flex items-center"
        style={{
          ...em(20, 78, 780, 72),
          boxSizing: 'border-box',
          padding: '0 20px',
          gap: 18,
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.light}`,
          whiteSpace: 'nowrap',
          zIndex: 6,
        }}
      >
        <span style={{ ...BALOO, fontSize: 40, color: tema.deep }}>
          {`P(x) = ${visPolinomioTexto(config)}`}
        </span>
        <span style={{ ...NUNITO, fontSize: 19, color: COR.cinzaTexto }}>dividido por</span>
        <span
          className="grid place-items-center"
          style={{
            ...BALOO,
            height: 52,
            padding: '0 16px',
            borderRadius: 16,
            background: tema.main,
            color: '#ffffff',
            fontSize: 34,
          }}
        >
          x − 2
        </span>
      </div>

      {/* A divisão, reescrita no x tocado */}
      <div
        className="flex flex-col"
        style={{ ...em(20, 160, 780), gap: 2, whiteSpace: 'nowrap', zIndex: 6 }}
      >
        <span style={{ ...BALOO, fontSize: 26, lineHeight: 1.2, color: COR.cinzaTexto }}>
          <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>{'Divisão:\u00a0'}</span>
          P(x) = (x − 2) · Q(x) + r
        </span>
        <span aria-live="polite" style={{ ...BALOO, fontSize: 28, lineHeight: 1.25, color: idCor }}>
          {idLinha}
        </span>
      </div>

      {/* A tabela de valores */}
      <span
        aria-hidden="true"
        className="grid place-items-center"
        style={{
          ...BALOO,
          ...em(20, TY, 120, 64),
          borderRadius: 18,
          background: tema.main,
          color: '#ffffff',
          fontSize: 30,
          zIndex: 6,
        }}
      >
        x
      </span>
      <span
        aria-hidden="true"
        className="grid place-items-center"
        style={{
          ...BALOO,
          ...em(20, TY + 72, 120, 52),
          borderRadius: 16,
          background: tema.light,
          color: tema.deep,
          fontSize: 26,
          zIndex: 6,
        }}
      >
        x − 2
      </span>
      {VIS_POLINOMIO_XS.map((x, i) => {
        const visto = vistos.includes(i)
        const escolhido = sel === i
        const zero = i === VIS_POLINOMIO_CERTO
        const tremendo = treme === `x-${i}`
        return (
          <div key={x}>
            <button
              type="button"
              aria-label={`x = ${visNumero(x)}`}
              disabled={parado}
              onClick={() => tocaX(i)}
              className={cn('border-0 p-0 active:translate-y-1', tremendo && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em(COL0 + i * COLW, TY, 96, 64),
                borderRadius: 18,
                fontSize: 34,
                color: tema.deep,
                background:
                  escolhido && zero ? COR.verdeClaro : escolhido ? COR.vermelhoClaro : '#ffffff',
                boxShadow:
                  escolhido && zero
                    ? `0 0 0 4px ${COR.verde}`
                    : escolhido
                      ? `0 0 0 4px ${COR.vermelho}, 0 6px 0 4px ${COR.vermelhoEscuro}`
                      : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
                cursor: parado ? 'default' : 'pointer',
                zIndex: 7,
              }}
            >
              {visNumero(x)}
            </button>
            <span
              data-valor={`x-${i}`}
              className="grid place-items-center"
              style={{
                ...BALOO,
                ...em(COL0 + i * COLW, TY + 72, 96, 52),
                borderRadius: 16,
                fontSize: 28,
                background: visto ? (zero ? COR.verdeClaro : COR.vermelhoClaro) : '#ffffff',
                boxShadow: `0 0 0 2px ${tema.light}`,
                color: visto ? (zero ? COR.verdeEscuro : COR.vermelhoEscuro) : W1_CINZA,
                zIndex: 6,
              }}
            >
              {visto ? visNumero(x - VIS_POLINOMIO_RAIZ) : '?'}
            </span>
          </div>
        )
      })}

      {/* O registro: as parcelas (momento 1) ou o resto direto (momento 2) */}
      {m1 && achou ? (
        <div
          className="flex flex-col"
          style={{ ...em(20, 386, 800), gap: 6, whiteSpace: 'nowrap', zIndex: 12 }}
        >
          <span style={{ ...BALOO, fontSize: 34, lineHeight: '50px', color: COR.tinta }}>
            <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>
              {'Registro\u00a0\u00a0'}
            </span>
            {`P(2) = 2³ + ${config.linear} · 2 + ${config.constante}`}
          </span>
          <span
            className="flex items-center"
            style={{ ...BALOO, gap: 12, paddingLeft: 96, fontSize: 38, color: COR.tinta }}
          >
            <span>=</span>
            {lacuna(0, 1, 'O cubo 2³')}
            <span>+</span>
            {lacuna(1, 1, `A parcela ${config.linear} · 2`)}
            <span>{`+ ${config.constante} =`}</span>
            {lacuna(2, 2, 'A soma')}
          </span>
        </div>
      ) : null}
      {!m1 && achou ? (
        <div
          className="flex items-center"
          style={{
            ...BALOO,
            ...em(20, 418, 780),
            gap: 12,
            fontSize: 38,
            color: COR.tinta,
            whiteSpace: 'nowrap',
            zIndex: 12,
          }}
        >
          <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>Sem as parcelas:</span>
          <span>resto = P(2) =</span>
          {lacuna(0, 2, 'O resto')}
        </div>
      ) : null}

      {/* O resto */}
      <div
        role="group"
        aria-label="O resto"
        className="flex flex-col items-center justify-center"
        style={{
          ...em(RX, 78, 288, 124),
          boxSizing: 'border-box',
          borderRadius: 24,
          background: fim ? COR.verdeClaro : '#ffffff',
          boxShadow: fim ? `0 0 0 4px ${COR.verde}` : `0 0 0 3px ${tema.edge}`,
          zIndex: 6,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: COR.cinzaTexto }}>o resto da divisão</span>
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            fontSize: 60,
            lineHeight: 1.05,
            color: fim ? COR.verdeEscuro : W1_CINZA,
          }}
        >
          {fim ? String(resto) : '?'}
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
