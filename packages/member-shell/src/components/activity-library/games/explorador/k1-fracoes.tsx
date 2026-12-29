'use client'

import {
  conFracoesCortesDoResto,
  conFracoesResto,
} from '@sistemazero/core/activity-games/explorador/k1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useTemporizadores } from './a1-pecas'
import {
  BotaoK1,
  indiceDoAlvo,
  K1_APARECE,
  K1Estilos,
  RotuloK1,
  TecladoK1,
  TextoK1,
  useAbreLacuna,
} from './k1-comum'
import { LacunaAula, QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Construtor · Aula 4 · A barra que se reparte (protótipo `C04-Fracoes`, nova). A barra de peças
 * com a chave “o inteiro: 12 peças”. 1º: cortar em 2 partes iguais (“÷ 2” ou, no momento 1, a
 * tesoura do meio; a tela recusa o corte errado com a fala do protótipo) e tocar numa metade para
 * usar (fica cinza). 2º: a chave passa ao “novo inteiro” (o resto), cortar em 3 e usar uma parte.
 * 3º: o registro pelo teclado (momento 1: metade, terço e sobram, uma lacuna de cada vez; momento 2:
 * só “sobram”). O número errado acende a metade usada (`usada`), o resto (`resto`), o terço usado
 * (`terco`) ou o que sobra (`sobra`).
 */

const X0 = 72
const BY = 140
const BH = 76
const CORTE = 16
const TESOURA = (
  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="7" cy="18" r="3.2" fill="none" stroke={COR.tinta} strokeWidth="2.2" />
    <circle cx="17" cy="18" r="3.2" fill="none" stroke={COR.tinta} strokeWidth="2.2" />
    <path
      d="M9.2 15.6 L17.5 3 M14.8 15.6 L6.5 3"
      stroke={COR.tinta}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
)
const REG_Y = [316, 396, 476] as const

type Fase = 'corte1' | 'usa1' | 'lac1' | 'corte2' | 'usa2' | 'lac2' | 'sobra'

export function ConFracoesGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_fracoes'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const N = config.pecas
  const h = N / 2
  // A largura de cada peça: até 24 peças como sempre; 30 e 36 (Arquiteto) estreitam para a barra,
  // com os três cortes, caber no quadro de 1152 (72 + 36 × 28 + 3 × 16 = 1128).
  const P = N <= 12 ? 80 : N <= 24 ? 40 : N <= 30 ? 32 : 28
  const w = P - 4
  const quantas = config.lacunas.length
  const meio = quantas === 3
  const timers = useTemporizadores()
  const [treme, setTreme] = useState<string | null>(null)
  const [realceLocal, setRealceLocal] = useState<string | null>(null)

  const confirmada = (i: number) => play.registro[i] != null && !marks.has(`lacuna-${i}`)
  const fase: Fase =
    play.corte === null
      ? 'corte1'
      : play.metade === null
        ? 'usa1'
        : meio && !confirmada(0)
          ? 'lac1'
          : play.cortes.length < 2
            ? 'corte2'
            : play.terco === null
              ? 'usa2'
              : meio && !confirmada(1)
                ? 'lac2'
                : 'sobra'
  const passou = disabled && fase === 'sobra' && play.registro[quantas - 1] != null
  const aberta =
    parado || passou
      ? null
      : fase === 'lac1'
        ? 0
        : fase === 'lac2'
          ? 1
          : fase === 'sobra'
            ? quantas - 1
            : null
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) =>
      decide({ ...play, registro: registroCom(play.registro, indiceDoAlvo(alvo), valor, quantas) }),
  })
  useAbreLacuna(teclado, aberta, aberta === null ? 1 : (config.lacunas[aberta] ?? 1))

  const cortesTodos = [...(play.corte === null ? [] : [play.corte]), ...play.cortes].sort(
    (a, b) => a - b,
  )
  const sqX = (i: number) => X0 + i * P + cortesTodos.filter((c) => c <= i).length * CORTE
  const gapX = (i: number) => (sqX(i - 1) + w + sqX(i)) / 2
  const [ra, rb] = conFracoesResto(N, play.metade)
  const limites = [0, ...cortesTodos, N]
  const partes = limites.slice(1).map((b, k) => [limites[k] ?? 0, b] as const)
  const usada = (a: number, b: number) =>
    (play.metade === 'esquerda' && b <= h) ||
    (play.metade === 'direita' && a >= h) ||
    (play.terco !== null && a === play.terco)
  const realce =
    realceLocal ??
    (['usada', 'resto', 'terco', 'sobra'] as const).find((marca) => marks.has(marca)) ??
    null

  function tremer(k: string) {
    setTreme(k)
    timers.depois(() => setTreme(null), 600)
  }
  function acende(k: string) {
    setRealceLocal(k)
    timers.depois(() => setRealceLocal(null), 2000)
  }
  function registrando() {
    return fase === 'lac1' || fase === 'lac2' || fase === 'sobra'
  }
  function div(n: 2 | 3) {
    if (parado) return
    if (fase === 'corte1') {
      if (n === 3) {
        tremer('d3')
        return onSay('Primeiro a metade: 2 partes iguais.')
      }
      onPlay({ ...play, corte: h })
      return onSay('Duas metades iguais. Toque numa metade para usar.')
    }
    if (fase === 'corte2') {
      if (n === 2) {
        tremer('d2')
        return onSay('Agora é um terço: 3 partes iguais do resto.')
      }
      onPlay({ ...play, cortes: conFracoesCortesDoResto(N, play.metade) })
      return onSay('Três partes iguais do resto. Toque numa para usar.')
    }
    if (registrando()) return onSay('Agora complete o registro.')
    onSay(
      fase === 'usa1' || fase === 'usa2'
        ? 'Já está cortada. Toque numa parte para usar.'
        : 'Os cortes já estão feitos.',
    )
  }
  function cortaEm(i: number) {
    if (parado) return
    if (fase === 'corte1') {
      if (i === h) {
        onPlay({ ...play, corte: h })
        return onSay('Duas metades iguais. Toque numa metade para usar.')
      }
      tremer(`c${i}`)
      if (i === N / 3 || i === (2 * N) / 3)
        return onSay('Assim seria um terço. Primeiro a metade: 2 partes iguais.')
      return onSay(`As partes ficam diferentes: ${i} e ${N - i}. A metade tem 2 partes iguais.`)
    }
    if (fase === 'corte2') {
      const certos = conFracoesCortesDoResto(N, play.metade)
      if (certos.includes(i)) {
        if (play.cortes.includes(i)) return onSay('Esse corte já está feito.')
        const cortes = [...play.cortes, i]
        onPlay({ ...play, cortes })
        return onSay(
          cortes.length === 2
            ? 'Três partes iguais do resto. Toque numa para usar.'
            : 'Mais um corte: 3 partes iguais do resto.',
        )
      }
      tremer(`c${i}`)
      if (i === N / 3 || i === (2 * N) / 3) {
        acende('resto')
        return onSay(`O terço é do que restou, não das ${N}.`)
      }
      if (i < ra || i > rb || i === h) return onSay('Essa metade já foi usada. Corte só o resto.')
      return onSay('As partes do resto ficam diferentes. São 3 partes iguais.')
    }
    onSay(registrando() ? 'Agora complete o registro.' : 'Os cortes já estão feitos.')
  }
  function usa(a: number, b: number) {
    if (parado) return
    if (fase === 'corte1' || fase === 'corte2') return onSay('Primeiro corte em partes iguais.')
    if (usada(a, b)) return onSay('Essa parte já foi usada.')
    if (fase === 'usa1') return decide({ ...play, metade: a === 0 ? 'esquerda' : 'direita' })
    if (fase === 'usa2') {
      if (a < ra || b > rb) return onSay('Essa metade já foi usada.')
      return decide({ ...play, terco: a })
    }
    onSay('Agora complete o registro.')
  }

  const cortando = fase === 'corte1' || fase === 'corte2'
  const xa = sqX(ra) - 2
  const xb = sqX(rb - 1) + w + 2
  const novo = play.metade !== null
  const corChave = novo ? '#c2410c' : tema.deep
  const passo =
    fase === 'corte1' || fase === 'usa1' || fase === 'lac1' ? 0 : fase === 'sobra' ? 2 : 1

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
      <K1Estilos />
      <span
        aria-hidden="true"
        className={realce === 'resto' ? 'fg-wrong' : undefined}
        style={{ ...em(0, 0, 1152, 552), pointerEvents: 'none', zIndex: 5 }}
      >
        <span
          style={{
            ...em(xa, BY - 30, xb - xa, 18),
            boxSizing: 'border-box',
            borderStyle: 'solid',
            borderWidth: '4px 4px 0',
            borderColor: corChave,
            borderRadius: '10px 10px 0 0',
          }}
        />
        <span
          style={{
            ...em((xa + xb) / 2 - 160, BY - 66, 320),
            ...BALOO,
            textAlign: 'center',
            fontSize: 24,
            lineHeight: '32px',
            color: corChave,
          }}
        >
          {novo ? `novo inteiro: ${h} peças` : `o inteiro: ${N} peças`}
        </span>
      </span>
      {Array.from({ length: N }, (_, i) => {
        const parte = partes.find(([a, b]) => i >= a && i < b) ?? [0, N]
        const us = novo && usada(parte[0], parte[1])
        const noResto = novo && i >= ra && i < rb && !us
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças da barra, fixas
            key={i}
            aria-hidden="true"
            style={{
              ...em(sqX(i), BY, w, BH),
              boxSizing: 'border-box',
              borderRadius: 10,
              background: us ? '#d6dbe4' : COR.amarelo,
              border: `3px solid ${us ? '#aab3c2' : noResto && realce === 'sobra' ? '#c2410c' : COR.amareloEscuro}`,
              transition: 'left .25s ease',
              zIndex: 4,
            }}
          />
        )
      })}
      {cortesTodos.map((c) => (
        <span
          key={c}
          aria-hidden="true"
          style={{
            ...em(gapX(c) - 3, BY - 10, 6, BH + 20),
            borderRadius: 3,
            background: COR.tinta,
            animation: K1_APARECE,
            zIndex: 6,
          }}
        />
      ))}
      {fase !== 'corte1'
        ? partes.map(([a, b]) => {
            const us = usada(a, b)
            const x = sqX(a)
            const x2 = sqX(b - 1) + w
            const ehTerco = play.terco === a
            const quer = fase === 'usa1' || (fase === 'usa2' && !us && a >= ra && b <= rb)
            const pisca = (realce === 'terco' && ehTerco) || (realce === 'usada' && us && !ehTerco)
            return (
              <button
                key={a}
                type="button"
                aria-label={`${us ? 'Parte usada, ' : 'Parte de '}${b - a} ${b - a === 1 ? 'peça' : 'peças'}`}
                disabled={parado}
                onClick={() => usa(a, b)}
                className={cn('grid place-items-center border-0 p-0', pisca && 'fg-wrong')}
                style={{
                  ...em(x - 4, BY - 6, x2 - x + 8, BH + 12),
                  borderRadius: 14,
                  background: 'transparent',
                  boxShadow: pisca
                    ? `0 0 0 5px ${COR.vermelho}`
                    : quer && !parado
                      ? `0 0 0 4px ${COR.amarelo}`
                      : 'none',
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 7,
                }}
              >
                {us ? (
                  <span
                    style={{
                      ...BALOO,
                      padding: '0 10px',
                      borderRadius: 10,
                      background: '#5b6880',
                      color: '#fff',
                      fontSize: 22,
                      lineHeight: '32px',
                    }}
                  >
                    usada
                  </span>
                ) : null}
              </button>
            )
          })
        : null}
      {config.tesouras && cortando
        ? Array.from({ length: N - 1 }, (_, j) => {
            const i = j + 1
            const feito = cortesTodos.includes(i)
            return (
              <button
                key={i}
                type="button"
                aria-label={`Cortar depois da peça ${i}`}
                disabled={parado}
                onClick={() => cortaEm(i)}
                className={cn(
                  'grid place-items-center border-0 p-0',
                  treme === `c${i}` && 'fg-wrong',
                )}
                style={{
                  ...em(gapX(i) - 28, BY + BH + 8, 56, 56),
                  borderRadius: 16,
                  background: feito ? COR.verdeClaro : '#ffffff',
                  boxShadow: feito
                    ? `0 0 0 3px ${COR.verde}`
                    : `0 0 0 2px ${tema.edge}, 0 4px 0 2px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 7,
                }}
              >
                {TESOURA}
              </button>
            )
          })
        : null}
      <RotuloK1 left={36} top={300} largura={380} cor={tema.deep}>
        {config.tesouras ? 'Corte com um botão ou na tesoura' : 'Corte com um botão'}
      </RotuloK1>
      <BotaoK1
        rotulo="Cortar em 2 partes iguais"
        onClick={() => div(2)}
        left={36}
        top={328}
        largura={170}
        tamanho={40}
        tema={tema}
        disabled={parado}
        treme={treme === 'd2'}
      >
        ÷ 2
      </BotaoK1>
      <BotaoK1
        rotulo="Cortar em 3 partes iguais"
        onClick={() => div(3)}
        left={226}
        top={328}
        largura={170}
        tamanho={40}
        tema={tema}
        disabled={parado}
        treme={treme === 'd3'}
      >
        ÷ 3
      </BotaoK1>
      <span
        aria-hidden="true"
        style={{
          ...em(36, 436, 380),
          ...NUNITO,
          fontWeight: 800,
          fontSize: 19,
          lineHeight: 1.3,
          color: COR.cinzaTexto,
          zIndex: 6,
        }}
      >
        {`Usa-se metade das ${N} e depois um terço do que restou.`}
      </span>
      <RotuloK1 left={446} top={290} cor={tema.deep}>
        {meio ? 'Registro' : `Das ${N} peças:`}
      </RotuloK1>
      {meio ? (
        <>
          {/* 28 e a lacuna em 714: com 34 (e depois 30, com a lacuna em 692), “metade de 24 =” e “um terço de 18 =” passavam por baixo dela. O texto mais longo (“um terço de 18 =”) termina em ~705. */}
          <TextoK1 left={446} top={REG_Y[0]} altura={70} tamanho={28}>
            {`metade de ${N} =`}
          </TextoK1>
          <TextoK1
            left={446}
            top={REG_Y[1]}
            altura={70}
            tamanho={28}
            cor={confirmada(0) ? COR.tinta : '#9aa6bb'}
          >
            {confirmada(0) ? `um terço de ${h} =` : 'um terço de __ ='}
          </TextoK1>
          <TextoK1
            left={446}
            top={REG_Y[2]}
            altura={70}
            tamanho={28}
            cor={confirmada(1) ? COR.tinta : '#9aa6bb'}
          >
            sobram
          </TextoK1>
          {[0, 1, 2].map((i) =>
            i === 0 || confirmada(i - 1) ? (
              <LacunaAula
                key={i}
                teclado={teclado}
                alvo={`lacuna-${i}`}
                max={config.lacunas[i] ?? 1}
                valor={play.registro[i]}
                errada={marks.has(`lacuna-${i}`)}
                tema={tema}
                left={714}
                top={REG_Y[i] ?? 316}
                disabled={parado || aberta !== i}
                rotulo={['A metade', 'O terço do resto', 'As que sobram'][i]}
              />
            ) : null,
          )}
        </>
      ) : (
        <>
          <TextoK1 left={446} top={REG_Y[0]} altura={70}>
            sobram
          </TextoK1>
          <LacunaAula
            teclado={teclado}
            alvo="lacuna-0"
            max={config.lacunas[0] ?? 2}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            tema={tema}
            left={576}
            top={REG_Y[0]}
            disabled={parado || aberta !== 0}
            rotulo="As que sobram"
          />
        </>
      )}
      <TecladoK1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.9}
      />
    </QuadroAula>
  )
}
