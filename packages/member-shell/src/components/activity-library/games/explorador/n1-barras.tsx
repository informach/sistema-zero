'use client'

import { invBarras, invBarrasMaximos } from '@sistemazero/core/activity-games/explorador/n1'
import {
  PLANO_BARRAS_DIFERENTES,
  PLANO_BARRAS_IGUAIS,
} from '@sistemazero/core/activity-games/explorador/plano-barras'
import { QuadroAula, registroCom, type TemaAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import {
  acertouN1,
  confirmadaN1,
  indiceN1,
  LacunaN1,
  N1_PULA,
  N1_TREME,
  N1Estilos,
  RotuloN1,
  TecladoN1,
  TextoN1,
  useLacunaN1,
} from './n1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Inventor · Aulas 8 e 21 · Duas barras (protótipos `I08-Barras` e `I21`). A barra do maior é a do
 * menor mais o pedaço da diferença; a chave diz “juntos: 7”. Tirar o pedaço (arrastar para fora,
 * tocar nele ou em “Tirar a diferença”) deixa duas barras iguais. Momento 1: “7 − 3 = ☐”,
 * “4 ÷ 2 = ☐”, devolver o pedaço e “maior = 2 + 3 = ☐”. Momento 2: tirar e digitar o maior; com
 * diferença 0, tirar mostra que as barras já são iguais.
 */

const LX = 24
const BX = 190
const Y1 = 78
const Y2 = 158
const Y3 = 240
const BH = 64
const RY = 332

export function InvBarrasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_barras'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const { soma: S, diferenca: D } = config
  const { maior: M, menor: m, iguais: I } = invBarras(config)
  const maximos = invBarrasMaximos(config)
  const ultima = maximos.length - 1
  const passou = disabled && play.registro[ultima] != null
  const acertou = acertouN1(marks, play, passou)
  const [treme, tremer] = useX2Treme()
  const u = Math.floor(Math.min(460 / M, D ? 300 / D : 1e9))

  const ok0 = acertou || confirmadaN1(play.registro, 0, marks)
  const ok1 = acertou || (m1 && confirmadaN1(play.registro, 1, marks))
  const v1 = ok0 ? (m1 ? I : M) : null
  const v2 = m1 && ok1 ? m : null
  const pedaco = acertou && D ? 'volta' : play.pedaco

  const aberta = (() => {
    if (parado || acertou || play.pedaco === 'barra') return null
    if (!m1) return 0
    if (!confirmadaN1(play.registro, 0, marks)) return 0
    if (!confirmadaN1(play.registro, 1, marks)) return 1
    return play.pedaco === 'volta' ? 2 : null
  })()
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceN1(alvo), numero, maximos.length),
      }),
  })
  useLacunaN1(teclado, aberta === null ? null : `lacuna-${aberta}`, maximos[aberta ?? 0] ?? 2)

  function tirar() {
    if (parado || acertou) return
    if (D === 0) {
      if (play.pedaco !== 'barra') return onSay('As barras já são iguais. Quanto vale cada uma?')
      tremer('iguais')
      return decide({ ...play, pedaco: 'fora' })
    }
    if (play.pedaco === 'volta')
      return onSay(
        m1 ? 'O pedaço já voltou. Complete o registro.' : 'Pronto: o pedaço voltou ao maior.',
      )
    if (play.pedaco !== 'barra') return
    decide({ ...play, pedaco: 'fora' })
  }
  function devolver() {
    if (parado || acertou || play.pedaco !== 'fora') return
    if (!m1) return onSay('Primeiro descubra o maior. Depois o pedaço volta.')
    if (!confirmadaN1(play.registro, 1, marks)) {
      tremer('peca')
      return onSay('Primeiro complete o registro: reparta as barras iguais.')
    }
    decide({ ...play, pedaco: 'volta' })
  }
  const acao = () => (play.pedaco === 'fora' && m1 ? devolver() : tirar())

  const casa = { x: BX + m * u, y: Y1 }
  const fora = { x: BX + m * u, y: Y3 }
  const arrasto = useX2Arrasto((_item, dx, dy) => {
    if (parado || acertou || D === 0) return
    const de = play.pedaco === 'fora' ? fora : casa
    const dist = Math.hypot(de.x + dx - casa.x, de.y + dy - casa.y)
    if (play.pedaco === 'fora') {
      if (dist < 90) devolver()
    } else if (dist > 50) tirar()
  })
  /** O pedaço que está fora caiu perto do lugar dele na barra. */
  const aceso = arrasto.previa((_item, dx, dy) =>
    play.pedaco === 'fora' && Math.hypot(fora.x + dx - casa.x, fora.y + dy - casa.y) < 90
      ? true
      : null,
  )

  const semPeca = pedaco === 'fora' && D > 0
  const tremeIguais = treme === 'iguais' || marks.has('iguais')
  const tremePeca = treme === 'peca' || marks.has('pedaco')
  const tremeChave = marks.has('chave')
  const pos = pedaco === 'fora' ? fora : casa
  const arrastando = arrasto.arrasto !== null
  const bind = arrasto.bind('pedaco', parado || acertou)
  const cx = BX + (semPeca ? m : M) * u + 12
  const corChave = semPeca ? '#c2410c' : tema.deep
  const acaoTxt =
    D === 0
      ? 'Comparar barras'
      : play.pedaco === 'fora' && m1 && !acertou
        ? 'Devolver o pedaço'
        : 'Tirar a diferença'
  const passo = acertou
    ? maximos.length === 3
      ? 2
      : 1
    : m1
      ? ok1
        ? 2
        : ok0
          ? 1
          : 0
      : play.pedaco === 'barra'
        ? 0
        : 1
  const cor = (on: boolean) => (on ? COR.tinta : '#9aa6bb')
  const linhas = m1
    ? [
        {
          txt: `${S} − ${D} =`,
          cor: cor(play.pedaco !== 'barra'),
          caixas: String(I).length,
          rotulo: 'Sem o pedaço',
        },
        {
          txt: `${v1 ?? '__'} ÷ 2 =`,
          cor: cor(v1 !== null),
          caixas: 1,
          rotulo: 'Cada barra igual',
        },
        {
          txt: `maior = ${v2 ?? '__'} + ${D} =`,
          cor: cor(v2 !== null),
          caixas: String(M).length,
          rotulo: 'O maior',
        },
      ]
    : [
        {
          txt: D === 0 ? 'cada =' : 'maior =',
          cor: COR.tinta,
          caixas: String(M).length,
          rotulo: D === 0 ? 'Cada barra' : 'O maior',
        },
      ]
  // Edições publicadas antes da correção podiam herdar o plano de barras iguais.
  const plano = D === 0 ? PLANO_BARRAS_IGUAIS : PLANO_BARRAS_DIFERENTES
  const regTop = m1 ? RY : RY + 34
  return (
    <QuadroAula
      config={m1 || !config.plano ? config : { ...config, plano }}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <Rotulo top={Y1} tema={tema}>
        {D === 0 ? 'barra A' : 'maior'}
      </Rotulo>
      <Rotulo top={Y2} tema={tema}>
        {D === 0 ? 'barra B' : 'menor'}
      </Rotulo>
      {[Y1, Y2].map((y) => (
        <span
          key={y}
          aria-hidden="true"
          className="grid place-items-center"
          style={{
            ...BALOO,
            ...em(BX, y, m * u, BH),
            boxSizing: 'border-box',
            borderRadius: 14,
            background: tema.main,
            border: `3px solid ${tema.step}`,
            fontSize: 34,
            color: '#ffffff',
            animation: tremeIguais ? N1_TREME : undefined,
            zIndex: 5,
          }}
        >
          {v2 !== null || acertou ? m : '?'}
        </span>
      ))}
      {pedaco === 'fora' && D > 0 && (v2 !== null || aceso) ? (
        <span
          data-fg-alvo={aceso ? '' : undefined}
          aria-hidden="true"
          style={{
            ...em(casa.x, Y1, D * u, BH),
            boxSizing: 'border-box',
            borderRadius: 14,
            border: '4px dashed #e8a317',
            zIndex: 4,
          }}
        />
      ) : null}
      {D > 0 ? (
        <>
          <button
            type="button"
            aria-label={`Pedaço da diferença, ${D}, ${pedaco === 'fora' ? 'fora da barra' : 'na barra do maior'}`}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => (play.pedaco === 'fora' ? devolver() : tirar()))}
            className="n1-anima border-0 p-0"
            style={{
              ...BALOO,
              ...em(
                pos.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                pos.y + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                D * u,
                BH,
              ),
              borderRadius: 14,
              background: COR.amarelo,
              boxShadow: tremePeca ? '0 0 0 5px #c2410c' : '0 0 0 3px #b98100, 0 6px 0 3px #b98100',
              fontSize: 36,
              color: COR.tinta,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.05) rotate(-3deg)' : undefined,
              transition: arrastando ? 'none' : 'left .3s ease, top .3s ease',
              animation: tremePeca ? N1_TREME : undefined,
              zIndex: arrastando ? 50 : 9,
            }}
          >
            {D}
          </button>
          {pedaco === 'fora' ? (
            <RotuloN1
              left={fora.x + (D * u) / 2 - 80}
              top={Y3 + BH + 2}
              largura={160}
              tamanho={16}
              cor="#8a5a00"
              style={{ textAlign: 'center' }}
            >
              a diferença
            </RotuloN1>
          ) : null}
        </>
      ) : null}
      <span
        aria-hidden="true"
        style={{
          ...em(cx, Y1, 18, Y2 + BH - Y1),
          boxSizing: 'border-box',
          borderStyle: 'solid',
          borderColor: corChave,
          borderWidth: '4px 4px 4px 0',
          borderRadius: '0 16px 16px 0',
          zIndex: 6,
        }}
      />
      <span
        className="flex flex-col"
        style={{
          ...BALOO,
          ...em(cx + 26, semPeca ? Y2 + 2 : Y1 + 34, 150),
          color: corChave,
          animation: tremeChave ? N1_TREME : undefined,
          zIndex: 6,
        }}
      >
        <span style={{ fontSize: 22, lineHeight: 1.1 }}>{semPeca ? 'sem o pedaço' : 'juntos'}</span>
        <span style={{ fontSize: 44, lineHeight: 1.05 }}>{semPeca ? (v1 ?? '?') : S}</span>
      </span>

      <button
        type="button"
        aria-label={acaoTxt}
        disabled={parado}
        onClick={acao}
        className="border-0 active:translate-y-1"
        style={{
          ...BALOO,
          ...em(LX - 4, Y3, 150, BH + 4),
          borderRadius: 22,
          background: '#ffffff',
          boxShadow: '0 0 0 3px #e8a317, 0 7px 0 3px #e8a317',
          fontSize: 20,
          lineHeight: 1.05,
          color: COR.tinta,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 8,
        }}
      >
        {acaoTxt}
      </button>
      {acertou ? (
        <TextoN1
          left={BX}
          top={Y3}
          altura={BH}
          tamanho={30}
          cor={COR.verdeEscuro}
          style={{ animation: N1_PULA, zIndex: 7 }}
        >
          {`${M} + ${m} = ${S} ✓   e   ${M} − ${m} = ${D} ✓`}
        </TextoN1>
      ) : null}

      {m1 ? null : (
        <RotuloN1 left={LX} top={RY} tamanho={20} cor={tema.deep}>
          {`Soma ${S}, diferença ${D}`}
        </RotuloN1>
      )}
      {linhas.map((l, i) => (
        <div
          key={l.rotulo}
          className="flex items-center"
          style={{ ...em(LX, regTop + i * 72), height: 66, gap: 12, zIndex: 12 }}
        >
          <span style={{ ...BALOO, fontSize: 36, color: l.cor, whiteSpace: 'nowrap' }}>
            {l.txt}
          </span>
          <span
            style={{
              position: 'relative',
              display: 'block',
              height: 64,
              width: Math.max(l.caixas, digitos(i)) * 60 - 6,
            }}
          >
            <LacunaN1
              teclado={teclado}
              alvo={`lacuna-${i}`}
              caixas={l.caixas}
              max={maximos[i] ?? 2}
              valor={acertou ? [m1 ? I : M, m, M][i] : play.registro[i]}
              errada={marks.has(`lacuna-${i}`)}
              certa={acertou || confirmadaN1(play.registro, i, marks)}
              tema={tema}
              left={0}
              top={0}
              altura={64}
              tamanho={42}
              disabled={parado || aberta !== i}
              rotulo={l.rotulo}
            />
          </span>
        </div>
      ))}
      <span role="status" className="sr-only">
        {D === 0
          ? `As duas barras são iguais; juntas somam ${S}.`
          : pedaco === 'fora'
            ? `Sem o pedaço ${D}, as duas barras são iguais.`
            : `A barra do maior tem o pedaço ${D} a mais; juntas somam ${S}.`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={248}
        escala={0.95}
      />
    </QuadroAula>
  )

  /** Os algarismos à vista na lacuna `i` (a caixa cresce se a criança digitar mais). */
  function digitos(i: number) {
    if (teclado.alvo === `lacuna-${i}` && teclado.digitos !== '') return teclado.digitos.length
    return String(play.registro[i] ?? '').length
  }
}

function Rotulo({
  top,
  tema,
  children,
}: Readonly<{ top: number; tema: TemaAula; children: string }>) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center"
      style={{ ...BALOO, ...em(LX, top), height: BH, fontSize: 28, color: tema.deep, zIndex: 6 }}
    >
      {children}
    </span>
  )
}
