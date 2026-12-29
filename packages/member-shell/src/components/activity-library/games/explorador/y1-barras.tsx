'use client'

import {
  reaBarrasCompleto,
  reaBarrasConta,
  reaBarrasFala,
  reaBarrasMaximos,
  reaBarrasNoBanco,
  reaBarrasPeca,
  reaBarrasRecusa,
  reaBarrasUnidades,
} from '@sistemazero/core/activity-games/explorador/y1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { confirmadaN1, indiceN1, LacunaN1, TecladoN1, useLacunaN1 } from './n1-comum'
import { abertaQ1, acertouQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'
import { useTremeY1, Y1_CINZA, Y1_PULSA, Y1Estilos } from './y1-comum'

/**
 * Realizador · Aula 4 · O desenho da relação (protótipo `R04-Barras`; brinquedo novo, ideia das
 * barras do E04 e da balança do C05). Em cima, a barra do total (12 quadradinhos); embaixo, a faixa
 * do desenho, montada com os blocos do banco (3 peças “?”, um bloco de 2 e um de 4 unidades), por
 * arrasto ou toque-toque (tocar no bloco e depois na faixa). A 3ª peça, um 2º bloco de unidades e o
 * bloco com outro número a tela recusa, com o porquê. Completo, as peças se esticam até o desenho
 * alinhar com o total. Depois, de trás para frente: as unidades saem primeiro (arrastar para fora
 * ou tocar; a peça é recusada) e o total fica riscado nelas. Momento 1: “12 − 2 = ☐☐” e
 * “10 ÷ 2 = ☐”; momento 2: “cada peça = ☐☐”. No acerto, as peças mostram o valor e o que sobrou se
 * reparte em 2 cores. O servidor acende `total` (os quadradinhos do total piscam).
 *
 * As coordenadas são as do quadro (1152 × 552): as do protótipo menos 24 e 112.
 */

/** 1 unidade, em px; o começo das barras; a barra do total, o desenho e o banco. */
const U = 50
const BX = 40
const TY = 86
const DY = 176
const BY = 314
const BH = 60
/** O x de cada bloco no banco (as 3 peças e os blocos de unidades). */
const BANCO = [40, 176, 312, 448, 564]
const LARGURA_PECA = 120
const REG_X = 736
const INK = COR.tinta
const LISTRAS = 'repeating-linear-gradient(45deg, #eef2f7 0 6px, #c9d3e3 6px 12px)'

type Lugar = Readonly<{ x: number; y: number; w: number; onde: 'banco' | 'desenho' | 'fora' }>

export function ReaBarrasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_rea_barras'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.registro === 'partes'
  const { total, unidades } = config
  const { sobra, cada } = reaBarrasConta(config)
  const maximos = reaBarrasMaximos(config)
  const passou = disabled && play.registro[maximos.length - 1] != null
  const acertou = acertouQ1(marks, play, passou)
  const desenho = play.desenho
  const completo = reaBarrasCompleto(config, desenho)
  const fora = play.fora
  const etapa = acertou ? 'fim' : fora !== null ? 'valor' : completo ? 'tirar' : 'montar'
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTremeY1()
  const ok = (i: number) => acertou || confirmadaN1(play.registro, i, marks)

  const aberta =
    parado || acertou || fora === null ? null : abertaQ1(play.registro, maximos.length, marks)
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  /** Onde fica cada bloco: no banco (fixo) ou no desenho, em ordem (completo: peças primeiro). */
  function lugares(): Lugar[] {
    const n = reaBarrasNoBanco(config)
    const lugar: Lugar[] = Array.from({ length: n }, (_, id) => ({
      x: BANCO[id] ?? BX,
      y: BY,
      w: reaBarrasPeca(id) ? LARGURA_PECA : reaBarrasUnidades(config, id) * U,
      onde: 'banco',
    }))
    const ordem = completo
      ? [...desenho.filter(reaBarrasPeca), ...desenho.filter((id) => !reaBarrasPeca(id))]
      : desenho
    const wPeca = completo ? (sobra * U) / 2 : LARGURA_PECA
    let x = BX
    for (const id of ordem) {
      const w = reaBarrasPeca(id) ? wPeca : reaBarrasUnidades(config, id) * U
      lugar[id] = { x, y: DY, w, onde: id === fora ? 'fora' : 'desenho' }
      x += w + (completo ? 0 : 8)
    }
    return lugar
  }
  const lugar = lugares()

  function volta(id: number) {
    setSel(null)
    onPlay({ ...play, desenho: desenho.filter((outro) => outro !== id) })
    onSay(reaBarrasFala.voltou)
  }
  function coloca(id: number) {
    setSel(null)
    const recusa = reaBarrasRecusa(config, desenho, id)
    if (recusa) {
      onSay(recusa)
      return tremer(`bloco-${id}`)
    }
    const novo = [...desenho, id]
    onPlay({ ...play, desenho: novo })
    onSay(
      reaBarrasCompleto(config, novo)
        ? reaBarrasFala.completo(config)
        : reaBarrasFala.entrou(config, id),
    )
  }
  function tira(id: number) {
    if (!desenho.includes(id)) return onSay(reaBarrasFala.naoEsta)
    if (reaBarrasPeca(id)) {
      onSay(reaBarrasFala.pecaAntes)
      return tremer(`bloco-${id}`)
    }
    onPlay({ ...play, fora: id })
    onSay(reaBarrasFala.tirou(config))
  }
  function toque(id: number) {
    if (parado || acertou) return
    if (etapa === 'valor') return onSay(reaBarrasFala.teclado(config))
    if (etapa === 'tirar') return tira(id)
    if (desenho.includes(id)) return volta(id)
    setSel(id)
    onSay(reaBarrasFala.escolheu)
  }
  function tocaTrilho() {
    if (parado || acertou) return
    if (etapa === 'tirar') return onSay(reaBarrasFala.sai)
    if (etapa !== 'montar') return
    if (sel === null) return onSay(reaBarrasFala.semBloco)
    coloca(sel)
  }
  /** O bloco está na faixa do desenho. */
  function alvoDe(item: string, dx: number, dy: number): true | null {
    const de = lugar[Number(item)]
    if (!de) return null
    const x = de.x + dx
    const cy = de.y + dy + BH / 2
    return cy > DY - 50 && cy < DY + 110 && x > BX - 80 && x < BX + total * U ? true : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    const id = Number(item)
    const de = lugar[id]
    if (!de || parado || acertou) return
    const naFaixa = alvoDe(item, dx, dy) !== null
    if (etapa === 'montar') {
      if (desenho.includes(id)) {
        if (!naFaixa) volta(id)
        return
      }
      if (naFaixa) coloca(id)
      else onSay(reaBarrasFala.foraDaFaixa)
      return
    }
    if (etapa === 'tirar' && desenho.includes(id) && !naFaixa) tira(id)
  })
  const aceso = etapa === 'montar' && arrasto.previa(alvoDe)

  const passo = acertou ? 3 : fora !== null ? (m1 && !ok(0) ? 1 : 2) : completo ? 1 : 0
  const valor = (i: number) => (acertou ? (m1 ? [sobra, cada][i] : cada) : play.registro[i])
  const lacuna = (i: number, left: number, top: number, caixas: number, rotulo: string) => (
    <LacunaN1
      teclado={teclado}
      alvo={`lacuna-${i}`}
      caixas={caixas}
      max={maximos[i] ?? 2}
      valor={valor(i)}
      errada={marks.has(`lacuna-${i}`)}
      certa={ok(i)}
      tema={tema}
      left={left}
      top={top}
      disabled={parado || aberta !== i}
      rotulo={rotulo}
    />
  )
  const pisca = marks.has('total')
  const quer = sel !== null && etapa === 'montar'
  const totNota = acertou
    ? reaBarrasFala.confere(config)
    : fora !== null
      ? `${total} − ${unidades} = o que sobra para as 2 peças`
      : ''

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
      <Y1Estilos />
      <div className="y1-anima">
        {/* A barra do total */}
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(BX + total * U + 14, TY - 2),
            fontSize: 40,
            lineHeight: '44px',
            color: tema.deep,
            zIndex: 5,
          }}
        >
          {total}
        </span>
        <span
          style={{
            ...NUNITO,
            ...em(BX + total * U + 14, TY + 40),
            fontSize: 15,
            color: COR.cinzaTexto,
            zIndex: 5,
          }}
        >
          o total
        </span>
        <div role="img" aria-label={`O total: ${total} quadradinhos`}>
          {Array.from({ length: total }, (_, k) => {
            const risca = fora !== null && k >= sobra
            const grupo = acertou && k < sobra ? Math.floor(k / (sobra / 2)) : -1
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os quadradinhos do total são fixos
                key={k}
                data-quadradinho={risca ? 'riscado' : grupo >= 0 ? `parte-${grupo}` : 'inteiro'}
                style={{
                  ...em(BX + k * U, TY, U, BH),
                  boxSizing: 'border-box',
                  border: '2px solid #ffffff',
                  borderRadius: 6,
                  background: risca
                    ? LISTRAS
                    : grupo === 0
                      ? tema.main
                      : grupo === 1
                        ? tema.step
                        : tema.edge,
                  zIndex: 4,
                  animation: pisca && !risca ? Y1_PULSA : undefined,
                }}
              />
            )
          })}
        </div>
        <span
          aria-live="polite"
          style={{
            ...NUNITO,
            ...em(BX, TY + BH + 2, total * U),
            textAlign: 'right',
            fontSize: 16,
            lineHeight: '22px',
            color: tema.deep,
            zIndex: 5,
          }}
        >
          {totNota}
        </span>

        {/* A faixa do desenho */}
        <button
          type="button"
          data-fg-alvo={aceso ? '' : undefined}
          aria-label="O desenho: toque aqui para pôr o bloco escolhido"
          disabled={parado}
          onClick={tocaTrilho}
          className="border-0 p-0"
          style={{
            ...em(BX - 6, DY - 6, total * U + 12, BH + 12),
            borderRadius: 16,
            background: quer ? '#fff3c4' : completo ? '#ffffff' : '#fbfcfe',
            boxShadow: quer
              ? `0 0 0 4px ${COR.amarelo}`
              : completo
                ? `0 0 0 3px ${tema.light}`
                : `inset 0 0 0 3px ${tema.edge}`,
            cursor: parado ? 'default' : 'pointer',
            zIndex: 3,
          }}
        />
        <span
          style={{
            ...NUNITO,
            ...em(BX + total * U + 14, DY + 6, 120),
            fontSize: 15,
            lineHeight: 1.15,
            color: COR.cinzaTexto,
            zIndex: 5,
          }}
        >
          o desenho
        </span>
        {desenho.length ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none"
            style={{
              ...NUNITO,
              ...em(BX + 4, DY + 18),
              fontSize: 18,
              fontWeight: 800,
              color: '#8a97ad',
              zIndex: 4,
            }}
          >
            leve os blocos para cá
          </span>
        )}

        <span
          style={{
            ...BALOO,
            ...em(BX, 256, 680),
            fontSize: 25,
            lineHeight: 1.15,
            color: INK,
            zIndex: 5,
          }}
        >
          {reaBarrasFala.enunciado(config)}
        </span>
        {etapa === 'montar' ? (
          <span
            style={{
              ...NUNITO,
              ...em(BX, BY + BH + 10),
              fontSize: 15,
              color: COR.cinzaTexto,
              zIndex: 5,
            }}
          >
            blocos: arraste, ou toque no bloco e depois no desenho
          </span>
        ) : null}

        {/* Os blocos: no banco ou no desenho */}
        {lugar.map((l, id) => {
          if (l.onde === 'fora') return null
          const peca = reaBarrasPeca(id)
          const k = reaBarrasUnidades(config, id)
          const chave = String(id)
          const arrastando = arrasto.arrasto?.item === chave
          const pode =
            !parado &&
            !acertou &&
            (etapa === 'montar' || (etapa === 'tirar' && l.onde === 'desenho'))
          const bind = arrasto.bind(chave, !pode)
          const nome = peca ? 'Peça de valor desconhecido' : `Bloco de ${k} unidades`
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: o id do bloco é a posição dele no banco
              key={id}
              type="button"
              aria-label={`${nome}${l.onde === 'desenho' ? ', no desenho' : ''}`}
              aria-pressed={sel === id}
              disabled={parado}
              onPointerDown={bind.onPointerDown}
              onPointerMove={bind.onPointerMove}
              onPointerUp={bind.onPointerUp}
              onPointerCancel={bind.onPointerCancel}
              onClick={arrasto.toque(() => toque(id))}
              className={cn(
                'grid place-items-center border-0 p-0',
                treme === `bloco-${id}` && 'fg-wrong',
              )}
              style={{
                ...BALOO,
                ...em(
                  l.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                  l.y + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                  l.w,
                  BH,
                ),
                borderRadius: 12,
                background: peca
                  ? tema.main
                  : `repeating-linear-gradient(90deg, ${COR.amarelo} 0 ${U - 4}px, #fff6d6 ${U - 4}px ${U}px)`,
                boxShadow:
                  sel === id
                    ? `0 0 0 5px ${INK}, 0 6px 0 5px ${INK}`
                    : peca
                      ? `0 0 0 3px ${tema.step}, 0 6px 0 3px ${tema.step}`
                      : `0 0 0 3px ${COR.amareloEscuro}, 0 6px 0 3px ${COR.amareloEscuro}`,
                color: peca ? '#ffffff' : INK,
                fontSize: 32,
                cursor: pode ? 'grab' : 'default',
                touchAction: 'none',
                transition: arrastando ? 'none' : 'left .25s ease, width .25s ease',
                transform: arrastando ? 'scale(1.06)' : undefined,
                zIndex: arrastando ? 50 : l.onde === 'desenho' ? 22 : 20,
              }}
            >
              {peca ? (acertou && l.onde === 'desenho' ? cada : '?') : `+${k}`}
            </button>
          )
        })}

        {/* O registro */}
        <span
          style={{
            ...NUNITO,
            ...em(REG_X, 78, 390),
            fontSize: 18,
            color: tema.deep,
            zIndex: 6,
          }}
        >
          {m1 ? 'Registro' : 'Quanto vale cada peça?'}
        </span>
        {m1 ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(REG_X, 108),
                height: 70,
                fontSize: 38,
                lineHeight: '70px',
                color: fora !== null || acertou ? INK : Y1_CINZA,
                whiteSpace: 'nowrap',
                zIndex: 6,
              }}
            >
              {`${total} − ${unidades} =`}
            </span>
            {lacuna(0, 900, 108, 2, 'O que sobra')}
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(REG_X, 190),
                height: 70,
                fontSize: 38,
                lineHeight: '70px',
                color: ok(0) ? INK : Y1_CINZA,
                whiteSpace: 'nowrap',
                zIndex: 6,
              }}
            >
              {`${sobra} ÷ 2 =`}
            </span>
            {lacuna(1, 900, 190, 1, 'Cada peça')}
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(REG_X, 108),
                height: 70,
                fontSize: 34,
                lineHeight: '70px',
                color: fora !== null || acertou ? INK : Y1_CINZA,
                whiteSpace: 'nowrap',
                zIndex: 6,
              }}
            >
              cada peça =
            </span>
            {lacuna(0, 940, 108, 2, 'Cada peça')}
          </>
        )}
      </div>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.88}
      />
    </QuadroAula>
  )
}
