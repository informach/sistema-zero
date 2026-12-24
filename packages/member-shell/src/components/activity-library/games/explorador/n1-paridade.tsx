'use client'

import {
  type InvDomino,
  invParidadeCabe,
  invParidadeCobertas,
  invParidadeFala,
  invParidadeRecusa,
  invParidadeValores,
} from '@sistemazero/core/activity-games/explorador/n1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import {
  acertouN1,
  BotaoN1,
  confirmadaN1,
  LacunaN1,
  N1_BRILHA,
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
 * Inventor · Aula 6 · Pares e o que sobra (protótipo `I06-Paridade`). Momento 1: os cartões de
 * ímpares como pares de bolinhas e uma sozinha; juntar dois (tocar um e depois o outro, ou arrastar
 * um sobre o outro) faz as sozinhas virarem par; o terceiro deixa uma sozinha. Registro
 * “3 + 5 + 7 = ☐☐”, os botões par / ímpar e “Teste outro trio”. Momento 2: o tabuleiro 5 × 5 de duas
 * cores e os dominós (tocar numa casa, girar, desfazer); “Contar as casas” numera de 2 em 2 e
 * pergunta a sobra.
 */

export function InvParidadeGame(props: ExploradorGameProps<'aula_inv_paridade'>) {
  return props.config.momento === 1 ? <Cartoes {...props} /> : <Tabuleiro {...props} />
}

// ── Momento 1: cartões de bolinhas ──────────────────────────────────────────────────────────

const CY = 102
const CH = 186
const soma = (valores: readonly number[]) => valores.reduce((total, v) => total + v, 0)
/** A largura do cartão de um grupo: as colunas de pares de bolinhas, mais as das sozinhas. */
const larguraDe = (valores: readonly number[]) => {
  const colunas = valores.reduce((a, v) => a + (v - 1) / 2, 0) + Math.ceil(valores.length / 2)
  return Math.max(180, colunas * 36 + 52)
}

function Cartoes({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_paridade'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const passou = disabled && play.paridade[1] != null
  const acertou = acertouN1(marks, play, passou)
  const trio = play.trio
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useX2Treme()
  const grupos = acertou ? [[0, 1, 2]] : play.grupos
  const valoresDe = (g: readonly number[]) => invParidadeValores(config, trio, g)
  const trioValores = config.trios?.[trio] ?? [0, 0, 0]
  const okSoma = confirmadaN1(play.registro, 0, marks)
  const escolhaErrada = (i: number) => play.paridade[i] === 'par' && marks.has('paridade-par')
  const p0 = play.paridade[0] ?? null
  const etapa: 'juntar' | 'soma' | 'paridade' | 'outro' | 'trio2' | 'fim' = acertou
    ? 'fim'
    : trio === 1
      ? 'trio2'
      : play.grupos.length > 1
        ? 'juntar'
        : !okSoma
          ? 'soma'
          : p0 === 'impar' && !marks.has('paridade-par')
            ? 'outro'
            : 'paridade'

  const aberta = parado || etapa !== 'soma' ? null : 'lacuna-0'
  const teclado = useTeclado({
    onSay,
    onPronto: (_alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, 0, numero, 1) }),
  })
  useLacunaN1(teclado, aberta, 2)

  // As posições dos cartões, da esquerda para a direita.
  let x = 36
  const lugares = grupos.map((g) => {
    const w = larguraDe(valoresDe(g))
    const lugar = { x, w }
    x += w + 40
    return lugar
  })

  const podeJuntar = etapa === 'juntar' || etapa === 'trio2'
  function juntar(a: number, b: number) {
    const A = grupos[a] ?? []
    const B = grupos[b] ?? []
    const novo = [...A, ...B].sort((p, q) => p - q)
    const resto = grupos.filter((_, j) => j !== a && j !== b)
    resto.splice(Math.min(a, b), 0, novo)
    setSel(null)
    const jogada = { ...play, grupos: resto }
    if (trio === 0) return decide(jogada)
    const s = soma(valoresDe(novo))
    onPlay(jogada)
    // Com `semAntecipar`, os três juntos não dizem a soma nem o par ou ímpar antes da escolha.
    if (config.semAntecipar && novo.length === 3)
      return onSay('Os três juntos. Olhe a bolinha sozinha e escolha: par ou ímpar?')
    onSay(
      `${s}${s % 2 === 0 ? ': par.' : ': ímpar.'}${resto.length > 1 ? ' Junte o outro, ou escolha par ou ímpar.' : ' Escolha: par ou ímpar?'}`,
    )
  }
  function toque(k: number) {
    if (parado || acertou) return
    if (!podeJuntar)
      return onSay(
        etapa === 'soma'
          ? 'Agora complete o registro.'
          : etapa === 'outro'
            ? 'Toque em "Teste outro trio".'
            : 'Escolha: par ou ímpar?',
      )
    if (grupos.length < 2) return onSay('Os três já estão juntos.')
    if (sel === null) {
      setSel(k)
      return onSay('Agora toque no cartão que vai se juntar a ele.')
    }
    if (sel === k) {
      setSel(null)
      return onSay('Toque num cartão e depois no outro.')
    }
    juntar(sel, k)
  }
  /** Em cima de que cartão este cai se for solto agora. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    const k = Number(item.replace('grupo-', ''))
    const lugar = lugares[k]
    if (!lugar || !podeJuntar || parado) return null
    const cx = lugar.x + dx + lugar.w / 2
    const cy = CY + dy + 93
    const alvo = lugares.findIndex(
      (p, j) => j !== k && cx > p.x - 20 && cx < p.x + p.w + 20 && cy > CY - 40 && cy < CY + 190,
    )
    return alvo < 0 ? null : alvo
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    const alvo = alvoDe(item, dx, dy)
    if (alvo !== null) juntar(Number(item.replace('grupo-', '')), alvo)
  })
  const aceso = arrasto.previa(alvoDe)
  function paridade(p: 'par' | 'impar') {
    if (parado || acertou) return
    if (etapa !== 'paridade' && etapa !== 'trio2') return
    if (p === 'par') tremer('sozinha')
    const escolhas = [play.paridade[0] ?? null, play.paridade[1] ?? null]
    escolhas[trio] = p
    const lista = trio === 0 ? escolhas.slice(0, 1) : escolhas
    // No 2º trio, “ímpar” junta os três cartões para mostrar a soma.
    decide({
      ...play,
      paridade: lista,
      ...(trio === 1 && p === 'impar' ? { grupos: [[0, 1, 2]] } : {}),
    })
  }
  function outro() {
    if (parado || etapa !== 'outro') return
    setSel(null)
    onPlay({ ...play, trio: 1, grupos: [[0], [1], [2]] })
    onSay(invParidadeFala.outroTrio(config))
  }

  const sozinhaTreme = treme === 'sozinha' || marks.has('sozinha')
  const titulo = trio === 0 ? 'Registro' : 'Outro trio'
  const texto =
    trio === 0
      ? `${trioValores.join(' + ')} =`
      : acertou
        ? `${trioValores.join(' + ')} = ${soma(trioValores)}: ímpar`
        : `${trioValores.join(' + ')} é par ou ímpar?`
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={trio === 1 || acertou ? 2 : Math.min(3 - play.grupos.length, 2)}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <RotuloN1 left={36} top={74} cor={tema.deep}>
        {`Três ímpares: ${trioValores.join(', ')}`}
      </RotuloN1>
      {grupos.map((g, k) => {
        const valores = valoresDe(g)
        const s = soma(valores)
        const junto = valores.length > 1
        // Com `semAntecipar`, o cartão dos três juntos só mostra a soma depois do registro certo
        // (no 2º trio, depois da escolha) e o par ou ímpar dela só depois da escolha.
        const tres = Boolean(config.semAntecipar) && valores.length === 3 && !acertou
        const escolheu = play.paridade[trio] === 'impar'
        const somaOculta = tres && (trio === 0 ? !okSoma : !escolheu)
        const paridadeOculta = tres && !escolheu
        const somaTxt = somaOculta ? '?' : String(s)
        const lugar = lugares[k] ?? { x: 36, w: 180 }
        const arrastando = arrasto.arrasto?.item === `grupo-${k}`
        const bind = arrasto.bind(`grupo-${k}`, parado || !podeJuntar)
        const escolhido = sel === k
        return (
          <button
            key={g.join(',')}
            type="button"
            data-fg-alvo={aceso === k ? '' : undefined}
            aria-label={`Cartão ${junto ? `${valores.join(' + ')} = ${somaTxt}` : valores[0]}`}
            aria-pressed={escolhido}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => toque(k))}
            className="n1-anima border-0 p-0"
            style={{
              ...em(
                lugar.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                CY + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                lugar.w,
                CH,
              ),
              borderRadius: 26,
              background: escolhido ? COR.amareloClaro : '#ffffff',
              boxShadow: escolhido
                ? `0 0 0 5px ${COR.tinta}, 0 7px 0 5px ${COR.tinta}`
                : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.05) rotate(-3deg)' : undefined,
              transition: arrastando ? 'none' : 'left .3s ease',
              zIndex: arrastando ? 50 : 20,
              animation: junto ? N1_PULA : undefined,
            }}
          >
            <span
              aria-hidden="true"
              style={{ ...BALOO, ...em(18, 4), fontSize: 56, lineHeight: '70px', color: tema.deep }}
            >
              {junto ? somaTxt : valores[0]}
            </span>
            <span
              aria-hidden="true"
              className="flex items-center"
              style={{
                ...NUNITO,
                position: 'absolute',
                right: 14,
                top: 20,
                height: 34,
                padding: '0 14px',
                borderRadius: 17,
                background:
                  junto && !paridadeOculta ? (s % 2 === 0 ? COR.verde : '#c2410c') : '#9aa6bb',
                color: '#fff',
                fontSize: 19,
              }}
            >
              {paridadeOculta ? '?' : junto ? (s % 2 === 0 ? 'par' : 'ímpar') : 'ímpar'}
            </span>
            <Bolinhas valores={valores} cor={tema.main} treme={sozinhaTreme} />
          </button>
        )
      })}

      <RotuloN1 left={36} top={310} cor={tema.deep}>
        {titulo}
      </RotuloN1>
      <TextoN1 left={36} top={334} altura={72} tamanho={40}>
        {texto}
      </TextoN1>
      {trio === 0 ? (
        <LacunaN1
          teclado={teclado}
          alvo="lacuna-0"
          caixas={2}
          max={2}
          valor={play.registro[0]}
          errada={marks.has('lacuna-0')}
          certa={okSoma}
          tema={tema}
          left={36 + Math.round(texto.length * 20) + 16}
          top={335}
          disabled={parado || aberta === null}
          rotulo="Soma"
        />
      ) : null}
      {etapa === 'paridade' || etapa === 'trio2'
        ? (['par', 'impar'] as const).map((p, i) => {
            const escolhida = play.paridade[trio] === p
            const ruim = escolhida && p === 'par' && escolhaErrada(trio)
            return (
              <button
                key={p}
                type="button"
                aria-label={p === 'par' ? 'par' : 'ímpar'}
                disabled={parado}
                onClick={() => paridade(p)}
                className={cn('border-0 active:translate-y-1', ruim && 'fg-wrong')}
                style={{
                  ...em(36 + i * 214, 428, 190, 84),
                  ...BALOO,
                  borderRadius: 26,
                  fontSize: 36,
                  color: tema.deep,
                  background: ruim ? COR.vermelhoClaro : '#ffffff',
                  boxShadow: ruim
                    ? `0 0 0 4px ${COR.vermelho}, 0 7px 0 4px ${COR.vermelhoEscuro}`
                    : `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
                  cursor: parado ? 'default' : 'pointer',
                  zIndex: 8,
                }}
              >
                {p === 'par' ? 'par' : 'ímpar'}
              </button>
            )
          })
        : null}
      {etapa === 'outro' ? (
        <BotaoN1
          rotulo="Teste outro trio"
          onClick={outro}
          left={36}
          top={428}
          largura={320}
          tamanho={32}
          tema={tema}
          disabled={parado}
          style={{ animation: N1_BRILHA }}
        >
          Teste outro trio
        </BotaoN1>
      ) : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={206}
      />
    </QuadroAula>
  )
}

/** As bolinhas de um cartão: os pares de cada ímpar, os pares novos (verdes) e a sozinha. */
function Bolinhas({
  valores,
  cor,
  treme,
}: Readonly<{ valores: readonly number[]; cor: string; treme: boolean }>) {
  const bolas: { x: number; y: number; c: string; anel?: string; anima?: string }[] = []
  let col = 0
  const X = (c: number) => 26 + c * 36
  for (const v of valores) {
    for (let i = 0; i < (v - 1) / 2; i++) {
      bolas.push({ x: X(col), y: 96, c: cor }, { x: X(col), y: 134, c: cor })
      col++
    }
  }
  const sozinhas = valores.length
  for (let i = 0; i < Math.floor(sozinhas / 2); i++) {
    const anel = `0 0 0 3px ${COR.verdeEscuro}`
    bolas.push(
      { x: X(col), y: 96, c: COR.verde, anel, anima: N1_PULA },
      { x: X(col), y: 134, c: COR.verde, anel, anima: N1_PULA },
    )
    col++
  }
  if (sozinhas % 2)
    bolas.push({
      x: X(col),
      y: 96,
      c: COR.amarelo,
      anel: '0 0 0 3px #c2410c',
      anima: treme ? N1_TREME : undefined,
    })
  return (
    <>
      {bolas.map((b, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as bolinhas de um cartão são fixas
          key={i}
          aria-hidden="true"
          style={{
            ...em(b.x, b.y, 26, 26),
            borderRadius: '50%',
            background: b.c,
            boxShadow: b.anel,
            animation: b.anima,
          }}
        />
      ))}
    </>
  )
}

// ── Momento 2: tabuleiro e dominós ──────────────────────────────────────────────────────────

const BX = 40
const BY = 84
const CS = 80
/**
 * A casa do tabuleiro 7×7 (Realizador 23, revisão de 22/12/2026): com 80 px o tabuleiro passava
 * por cima do painel (x 476). Até 5×5, a casa de sempre.
 */
const CS_7 = 56
const casaDoLado = (lado: number) => (lado > 5 ? CS_7 : CS)

function DominoIcone({ deitado }: Readonly<{ deitado: boolean }>) {
  return deitado ? (
    <svg width="54" height="30" viewBox="0 0 54 30" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="50"
        height="26"
        rx="7"
        fill="#ffffff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M27 5v20" stroke="#0f1a33" strokeWidth="2.5" />
      <circle cx="14" cy="15" r="3.5" fill="#0f1a33" />
      <circle cx="40" cy="15" r="3.5" fill="#0f1a33" />
    </svg>
  ) : (
    <svg width="30" height="54" viewBox="0 0 30 54" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="26"
        height="50"
        rx="7"
        fill="#ffffff"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <path d="M5 27h20" stroke="#0f1a33" strokeWidth="2.5" />
      <circle cx="15" cy="14" r="3.5" fill="#0f1a33" />
      <circle cx="15" cy="40" r="3.5" fill="#0f1a33" />
    </svg>
  )
}

function Tabuleiro({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_inv_paridade'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const lado = config.lado ?? 5
  const cs = casaDoLado(lado)
  const casas = lado * lado
  const passou = disabled && play.registro[0] != null
  const acertou = acertouN1(marks, play, passou)
  const contou = play.contou || acertou
  const [gira, setGira] = useState<'h' | 'v'>('h')
  const [treme, tremer] = useX2Treme()
  const cobertas = invParidadeCobertas(play.dominos)

  const aberta = parado || acertou || !play.contou ? null : 'lacuna-0'
  const teclado = useTeclado({
    onSay,
    onPronto: (_alvo, numero) =>
      decide({ ...play, registro: registroCom(play.registro, 0, numero, 1) }),
  })
  useLacunaN1(teclado, aberta, 2)

  function tocaCasa(r: number, c: number) {
    if (parado || acertou) return
    if (play.contou) return onSay('Agora complete: de 2 em 2, sobra quanto?')
    const novo: InvDomino = { r, c, d: gira }
    const recusa = invParidadeRecusa(lado, play.dominos, novo)
    if (recusa) {
      tremer(`${r}_${c}`)
      return onSay(
        recusa === 'ocupada'
          ? 'Aí já tem dominó. Toque numa casa livre.'
          : recusa === 'fora'
            ? 'Assim o dominó sai do tabuleiro. Gire ou escolha outra casa.'
            : 'A outra metade cai em cima de um dominó. Gire ou escolha outra casa.',
      )
    }
    const dominos = [...play.dominos, novo]
    onPlay({ ...play, dominos })
    const cob = dominos.length * 2
    if (!invParidadeCabe(lado, dominos))
      return onSay(
        config.semAntecipar
          ? 'Não cabe mais nenhum dominó. Conte as casas.'
          : `${cob} casas cobertas e ${casas - cob} sem dominó: não cabe mais nenhum. Conte as casas.`,
      )
    onSay(
      dominos.length === 3
        ? '3 dominós: 6 casas. Continue, ou toque em "Contar as casas".'
        : `${cob} casas cobertas.`,
    )
  }
  function girar() {
    if (parado || contou) return
    const g = gira === 'h' ? 'v' : 'h'
    setGira(g)
    onSay(
      g === 'h'
        ? 'Dominó deitado: ocupa a casa e a da direita.'
        : 'Dominó em pé: ocupa a casa e a de baixo.',
    )
  }
  function desfazer() {
    if (parado || contou) return
    if (!play.dominos.length) return onSay('Ainda não há dominó.')
    onPlay({ ...play, dominos: play.dominos.slice(0, -1) })
    onSay('Tirei o último dominó.')
  }
  function contar() {
    if (parado || contou) return
    if (play.dominos.length < 3) return onSay('Ponha pelo menos 3 dominós antes.')
    decide({ ...play, contou: true })
  }

  const giraTxt = gira === 'h' ? 'agora: deitado' : 'agora: em pé'
  const sobraTreme = marks.has('sobra')
  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={contou ? 1 : 0}
      onPlay={onPlay}
      onDecide={decide}
    >
      <N1Estilos />
      <span
        aria-hidden="true"
        style={{
          ...em(BX - 6, BY - 6, lado * cs + 12, lado * cs + 12),
          borderRadius: 18,
          background: tema.deep,
          zIndex: 4,
        }}
      />
      {Array.from({ length: casas }, (_, i) => {
        const r = Math.floor(i / lado)
        const c = i % lado
        const livre = !cobertas.has(`${r}_${c}`)
        const escura = (r + c) % 2 === 0
        const ultima = contou && i === casas - 1
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as casas do tabuleiro são fixas
            key={i}
            type="button"
            aria-label={`Casa ${i + 1}, ${livre ? 'livre' : 'coberta'}`}
            disabled={parado}
            onClick={() => tocaCasa(r, c)}
            className="border-0 p-0"
            style={{
              ...em(BX + c * cs, BY + r * cs, cs, cs),
              borderRadius: 4,
              background: ultima ? COR.amarelo : escura ? tema.light : '#ffffff',
              boxShadow: ultima ? 'inset 0 0 0 4px #c2410c' : undefined,
              cursor: parado ? 'default' : 'pointer',
              animation: treme === `${r}_${c}` || (ultima && sobraTreme) ? N1_TREME : undefined,
              zIndex: 5,
            }}
          />
        )
      })}
      {play.dominos.map((d) => {
        const h = d.d === 'h'
        const w = h ? 2 * cs - 10 : cs - 10
        const hh = h ? cs - 10 : 2 * cs - 10
        return (
          <span
            key={`${d.r}_${d.c}`}
            aria-hidden="true"
            className="n1-anima"
            style={{
              ...em(BX + d.c * cs + 5, BY + d.r * cs + 5, w, hh),
              boxSizing: 'border-box',
              borderRadius: 14,
              background: '#ffffff',
              border: `4px solid ${COR.tinta}`,
              boxShadow: '0 5px 0 rgba(15,26,51,.35)',
              pointerEvents: 'none',
              zIndex: 7,
              animation: N1_PULA,
            }}
          >
            <span
              style={{
                ...em(h ? w / 2 - 5 : 6, h ? 6 : hh / 2 - 5, h ? 3 : w - 20, h ? hh - 20 : 3),
                background: COR.tinta,
              }}
            />
          </span>
        )
      })}
      {contou
        ? Array.from({ length: casas }, (_, i) => {
            const r = Math.floor(i / lado)
            const c = i % lado
            const ult = i === casas - 1
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os números das casas são fixos
                key={i}
                aria-hidden="true"
                className="grid place-items-center"
                style={{
                  ...BALOO,
                  ...em(BX + c * cs + 4, BY + r * cs + 4, 30, 26),
                  borderRadius: 8,
                  fontSize: 17,
                  color: '#ffffff',
                  background: ult ? '#c2410c' : Math.floor(i / 2) % 2 === 0 ? tema.main : tema.deep,
                  pointerEvents: 'none',
                  zIndex: 8,
                }}
              >
                {i + 1}
              </span>
            )
          })
        : null}

      <button
        type="button"
        aria-label={`Girar o dominó, ${giraTxt}`}
        disabled={parado}
        onClick={girar}
        className="flex items-center border-0 active:translate-y-1"
        style={{
          ...em(476, 84, 186, 84),
          ...BALOO,
          gap: 10,
          padding: '0 14px',
          borderRadius: 24,
          background: '#ffffff',
          boxShadow: `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`,
          color: tema.deep,
          fontSize: 24,
          cursor: parado ? 'default' : 'pointer',
          zIndex: 8,
        }}
      >
        <DominoIcone deitado={gira === 'h'} />
        <span className="flex flex-col items-start" style={{ lineHeight: 1 }}>
          <span>Girar</span>
          <span style={{ ...NUNITO, fontSize: 15, color: '#5b6880', marginTop: 4 }}>{giraTxt}</span>
        </span>
      </button>
      <BotaoN1
        rotulo="Desfazer o último dominó"
        onClick={desfazer}
        left={678}
        top={84}
        largura={150}
        tamanho={22}
        cheio={false}
        tema={tema}
        disabled={parado}
      >
        Desfazer
      </BotaoN1>
      <RotuloN1 left={476} top={192} tamanho={19}>
        casas cobertas
      </RotuloN1>
      <TextoN1 left={476} top={216} tamanho={40} cor={tema.deep}>
        <span role="status">{`${play.dominos.length * 2} de ${casas}`}</span>
      </TextoN1>
      {!contou && play.dominos.length >= 3 ? (
        <BotaoN1
          rotulo="Contar as casas"
          onClick={contar}
          left={476}
          top={292}
          largura={300}
          altura={80}
          tema={tema}
          disabled={parado}
          style={{ animation: N1_PULA }}
        >
          Contar as casas
        </BotaoN1>
      ) : null}
      {contou ? (
        <>
          <TextoN1 left={476} top={292} tamanho={30} cor={tema.deep}>
            {`${lado} × ${lado} = ${casas} casas`}
          </TextoN1>
          <TextoN1 left={476} top={344} tamanho={32}>
            {`${casas} casas, de 2 em 2:`}
          </TextoN1>
          <TextoN1 left={476} top={398} altura={70} tamanho={32}>
            sobra
          </TextoN1>
          <LacunaN1
            teclado={teclado}
            alvo="lacuna-0"
            caixas={1}
            max={2}
            valor={acertou ? casas % 2 : play.registro[0]}
            errada={marks.has('lacuna-0')}
            certa={acertou}
            tema={tema}
            left={576}
            top={398}
            disabled={parado || aberta === null}
            rotulo="Sobra"
          />
        </>
      ) : null}
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={206}
      />
    </QuadroAula>
  )
}
