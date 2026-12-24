'use client'

import {
  VIS_FUNCIONAL_CARTOES,
  VIS_FUNCIONAL_FIM,
  visFuncionalEscolha,
  visFuncionalFala,
  visFuncionalPasso,
  visFuncionalTabela,
} from '@sistemazero/core/activity-games/explorador/w2'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em, NUNITO } from './m1-pecas'
import { N1_PULA, N1Estilos, RotuloN1, TecladoN1, useLacunaN1 } from './n1-comum'
import { acertouQ1, LinhaQ1 } from './q1-comum'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto } from './x2-comum'

/**
 * Visionário · Aula 24 · Escolhas que revelam a regra (protótipo `V24-Funcional`). A regra
 * f(x + y) = f(x) + f(y), o dado f(1) e a tabela n = 0…5 com o alvo marcado. Os cartões 0 a 4
 * (cada um serve várias vezes) vão para “x = ☐” e “y = ☐” (arrastar, ou tocar o cartão e o lugar).
 * A escolha que revela abre o registro (momento 1: “f(2) = 6 + 6 = ☐☐”; momento 2: “f(2) = ☐☐”);
 * o zero revela só f(0) = 0; as outras a tela recusa (x e y tremem e limpam). Cada valor certo entra
 * na tabela e no registro. As coordenadas são as do quadro (as do protótipo menos 24 e 112).
 */

type Ponto = readonly [number, number]
type Lugar = 'x' | 'y'
const TX = 28
const TY = 132
const LW = 100
const CWD = 82
const SLOT: Readonly<Record<Lugar, Ponto>> = { x: [88, 264], y: [256, 264] }
const LUGARES: readonly Lugar[] = ['x', 'y']
const HOME: readonly Ponto[] = Array.from(
  { length: VIS_FUNCIONAL_CARTOES },
  (_, i) => [36 + i * 100, 428] as const,
)
const LX = 666
/** As colunas da tabela: n = 0 … 5. */
const COLUNAS = Array.from({ length: VIS_FUNCIONAL_FIM + 1 }, (_, n) => n)
const CINZA = '#9aa6bb'
/** Quanto tempo x e y tremem antes de limpar (como o protótipo). */
const TREME_MS = 1200

export function VisFuncionalGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_vis_funcional'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const m1 = config.momento === 1
  const escolhas = play.escolhas
  const ultima = escolhas.at(-1)
  const antes = visFuncionalTabela(config, escolhas.slice(0, -1))
  const revelaUltima = ultima ? visFuncionalEscolha(antes, ultima.x, ultima.y) : null
  const nUltima = revelaUltima?.tipo === 'revela' ? revelaUltima.n : null
  const passou = disabled && nUltima === config.alvo && ultima?.valor != null
  const acertou = acertouQ1(marks, play, passou)
  // A escolha que revela e ainda espera o número certo (sem número, ou com o recusado).
  const pend =
    !acertou && ultima && nUltima !== null && (ultima.valor === null || marks.has('lacuna'))
      ? { x: ultima.x, y: ultima.y, n: nUltima }
      : null
  const tabela = visFuncionalTabela(config, escolhas, pend !== null)
  const [sel, setSel] = useState<number | null>(null)
  const [lugar, setLugar] = useState<Readonly<{ x: number | null; y: number | null }>>({
    x: null,
    y: null,
  })
  const [tremendo, setTremendo] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const livre = !parado && !acertou && !pend && !tremendo

  const indice = escolhas.length - 1
  const aberta = parado || !pend ? null : `lacuna-${indice}`
  const teclado = useTeclado({
    onSay,
    onPronto: (_alvo, numero) =>
      decide({
        ...play,
        escolhas: escolhas.map((e, i) => (i === indice ? { ...e, valor: numero } : e)),
      }),
  })
  useLacunaN1(teclado, aberta, 2)

  function avalia(x: number, y: number) {
    const r = visFuncionalEscolha(tabela, x, y)
    if (r.tipo === 'recusa') {
      setLugar({ x, y })
      setTremendo(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        setTremendo(false)
        setLugar({ x: null, y: null })
      }, TREME_MS)
      return onSay(r.fala)
    }
    setLugar({ x: null, y: null })
    onPlay({ ...play, escolhas: [...escolhas, { x, y, valor: null }] })
    onSay(
      r.tipo === 'zero'
        ? visFuncionalFala.zero(config, x, y)
        : visFuncionalFala.revela(config, r.n),
    )
  }
  function coloca(id: number, k: Lugar) {
    if (!livre) return
    setSel(null)
    const novo = k === 'x' ? { ...lugar, x: id } : { ...lugar, y: id }
    if (novo.x === null || novo.y === null) {
      setLugar(novo)
      return onSay(visFuncionalFala.falta(k, id))
    }
    avalia(novo.x, novo.y)
  }
  function tocaCartao(id: number) {
    if (parado || acertou || tremendo) return
    if (pend) return onSay(visFuncionalFala.teclado)
    setSel(id)
    onSay(visFuncionalFala.escolheu)
  }
  function tocaLugar(k: Lugar) {
    if (parado || acertou || tremendo) return
    if (pend) return onSay(visFuncionalFala.teclado)
    if (sel === null) return onSay(visFuncionalFala.semCartao)
    coloca(sel, k)
  }
  /** Em que entrada o cartão cai se for solto agora: a mais perto. */
  function alvoDe(item: string, dx: number, dy: number): Lugar | null {
    const [hx, hy] = HOME[Number(item.replace('cartao-', ''))] ?? [0, 0]
    const longe = (l: Lugar) =>
      Math.hypot(hx + dx + 42 - (SLOT[l][0] + 44), hy + dy + 42 - (SLOT[l][1] + 44))
    const [lugar] = [...LUGARES].sort((a, b) => longe(a) - longe(b))
    return lugar && longe(lugar) < 80 ? lugar : null
  }
  const arrasto = useX2Arrasto((item, dx, dy) => {
    const k = alvoDe(item, dx, dy)
    if (k) coloca(Number(item.replace('cartao-', '')), k)
    else setSel(null)
  })
  const aceso = arrasto.previa(alvoDe)

  const passo = acertou
    ? (config.plano?.length ?? 3)
    : visFuncionalPasso(config, escolhas, !marks.has('lacuna'))
  const vx = pend ? pend.x : lugar.x
  const vy = pend ? pend.y : lugar.y
  const a = vx === null ? 'x' : String(vx)
  const b = vy === null ? 'y' : String(vy)
  // O registro: as escolhas que já entraram (o zero em cinza).
  const log = escolhas.flatMap((e, i) => {
    const tab = visFuncionalTabela(config, escolhas.slice(0, i))
    const r = visFuncionalEscolha(tab, e.x, e.y)
    if (r.tipo === 'zero') return [{ t: `f(${e.x} + ${e.y}) → f(0) = 0`, zero: true }]
    if (r.tipo !== 'revela' || e.valor === null || (pend && i === indice)) return []
    return [{ t: `f(${e.x} + ${e.y}) = ${e.valor}`, zero: false }]
  })
  const nova = (() => {
    if (!ultima || pend) return null
    const r = visFuncionalEscolha(antes, ultima.x, ultima.y)
    return r.tipo === 'revela' ? r.n : r.tipo === 'zero' ? 0 : null
  })()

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
      {/* A regra e o dado */}
      <div className="flex items-center" style={{ ...em(28, 74), height: 46, gap: 12, zIndex: 6 }}>
        {[
          ['f(x + y) = f(x) + f(y)', COR.tinta],
          [`f(1) = ${config.f1}`, tema.deep],
        ].map(([texto, cor]) => (
          <span
            key={texto}
            className="flex items-center"
            style={{
              ...BALOO,
              height: 46,
              padding: '0 16px',
              borderRadius: 16,
              background: '#ffffff',
              boxShadow: `0 0 0 3px ${tema.edge}`,
              fontSize: 26,
              color: cor,
            }}
          >
            {texto}
          </span>
        ))}
        <span style={{ ...NUNITO, fontSize: 17, color: '#5b6880' }}>nos inteiros</span>
      </div>

      {/* A tabela de f */}
      <div
        role="table"
        aria-label="Tabela de f"
        className="flex"
        style={{
          ...em(TX, TY),
          borderRadius: 18,
          overflow: 'hidden',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          background: '#ffffff',
          zIndex: 6,
        }}
      >
        <div className="flex flex-col" style={{ width: LW }}>
          <span
            className="grid place-items-center"
            style={{ ...BALOO, height: 44, background: tema.light, fontSize: 24, color: tema.deep }}
          >
            n
          </span>
          <span
            className="grid place-items-center"
            style={{ ...BALOO, height: 64, background: tema.bg, fontSize: 24, color: tema.deep }}
          >
            f(n)
          </span>
        </div>
        {COLUNAS.map((n) => {
          const v = tabela[n]
          const temValor = v != null
          const alvo = n === config.alvo
          return (
            <div
              key={n}
              role="cell"
              aria-label={`f(${n}) = ${temValor ? v : '?'}${alvo ? ', o alvo' : ''}`}
              className="flex flex-col"
              style={{ width: CWD, boxShadow: `inset 2px 0 0 ${tema.edge}` }}
            >
              <span
                className="grid place-items-center"
                style={{
                  ...BALOO,
                  height: 44,
                  background: alvo ? COR.amarelo : '#ffffff',
                  fontSize: 26,
                  color: COR.tinta,
                }}
              >
                {n}
              </span>
              <span
                className="n1-anima grid place-items-center"
                style={{
                  ...BALOO,
                  height: 64,
                  fontSize: 36,
                  color: temValor ? COR.tinta : CINZA,
                  background:
                    temValor && alvo
                      ? COR.verdeClaro
                      : temValor
                        ? '#ffffff'
                        : alvo
                          ? COR.amareloClaro
                          : '#f4f6fa',
                  boxShadow: alvo ? 'inset 0 0 0 4px #e0a100' : undefined,
                  animation: nova === n ? N1_PULA : undefined,
                }}
              >
                {temValor ? String(v) : '?'}
              </span>
            </div>
          )
        })}
      </div>

      {/* x e y */}
      <span
        style={{
          ...BALOO,
          ...em(32, 286),
          fontSize: 32,
          lineHeight: '44px',
          color: COR.tinta,
          zIndex: 6,
        }}
      >
        x =
      </span>
      <span
        style={{
          ...BALOO,
          ...em(198, 286),
          fontSize: 32,
          lineHeight: '44px',
          color: COR.tinta,
          zIndex: 6,
        }}
      >
        y =
      </span>
      {LUGARES.map((k) => {
        const v = k === 'x' ? vx : vy
        const cheio = v !== null
        const quer = livre && sel !== null
        const [left, top] = SLOT[k]
        return (
          <button
            key={k}
            type="button"
            data-fg-alvo={aceso === k ? '' : undefined}
            aria-label={`Entrada ${k}, ${cheio ? v : 'vazia'}`}
            disabled={parado}
            onClick={() => tocaLugar(k)}
            className={cn('border-0 p-0', tremendo && 'fg-wrong')}
            style={{
              ...BALOO,
              ...em(left, top, 88, 88),
              borderRadius: 22,
              fontSize: 50,
              color: COR.tinta,
              background: tremendo
                ? COR.vermelhoClaro
                : pend
                  ? COR.verdeClaro
                  : quer
                    ? COR.amareloClaro
                    : '#ffffff',
              boxShadow: tremendo
                ? `0 0 0 4px ${COR.vermelho}`
                : pend
                  ? `0 0 0 3px ${COR.verde}`
                  : quer
                    ? `0 0 0 4px ${COR.amarelo}`
                    : `0 0 0 3px ${tema.main}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 7,
            }}
          >
            {cheio ? String(v) : ''}
          </button>
        )
      })}
      <span
        aria-live="polite"
        style={{
          ...BALOO,
          ...em(368, 272),
          fontSize: 28,
          lineHeight: '36px',
          color: vx !== null || vy !== null ? COR.tinta : CINZA,
          whiteSpace: 'nowrap',
          zIndex: 6,
        }}
      >
        {`f(${a} + ${b}) = f(${a}) + f(${b})`}
      </span>
      {pend ? (
        <LinhaQ1
          teclado={teclado}
          tema={tema}
          left={368}
          top={320}
          texto={
            m1
              ? `f(${pend.n}) = ${tabela[pend.x] ?? 0} + ${tabela[pend.y] ?? 0} =`
              : `f(${pend.n}) =`
          }
          tamanho={28}
          cor={COR.tinta}
          indice={indice}
          caixas={2}
          max={2}
          valor={ultima?.valor}
          errada={marks.has('lacuna')}
          certa={false}
          disabled={parado}
          rotulo={`O valor de f(${pend.n})`}
        />
      ) : null}

      {/* Os cartões de entrada */}
      <RotuloN1 left={36} top={400} tamanho={16} cor={tema.deep}>
        Entradas para x e y (cada uma serve várias vezes)
      </RotuloN1>
      {HOME.map(([hx, hy], id) => {
        const arrastando = arrasto.arrasto?.item === `cartao-${id}`
        const escolhido = sel === id
        const bind = arrasto.bind(`cartao-${id}`, !livre)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os cartões são fixos (0 a 4)
            key={id}
            type="button"
            aria-label={`Cartão de entrada ${id}`}
            aria-pressed={escolhido}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => tocaCartao(id))}
            className="border-0 p-0"
            style={{
              ...BALOO,
              ...em(
                hx + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                hy + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                84,
                84,
              ),
              borderRadius: 22,
              fontSize: 48,
              color: tema.deep,
              background: escolhido ? COR.amareloClaro : '#ffffff',
              boxShadow: escolhido
                ? `0 0 0 5px ${COR.tinta}, 0 7px 0 5px ${COR.tinta}`
                : livre
                  ? `0 0 0 3px ${tema.edge}, 0 7px 0 3px ${tema.edge}`
                  : `0 0 0 3px ${COR.borda}, 0 7px 0 3px ${COR.borda}`,
              cursor: parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.08) rotate(-4deg)' : undefined,
              zIndex: arrastando ? 50 : 20,
            }}
          >
            {id}
          </button>
        )
      })}

      {/* O registro */}
      <RotuloN1 left={LX} top={76} cor={tema.deep}>
        Registro
      </RotuloN1>
      <div className="flex flex-col" style={{ ...em(LX, 102, 180), gap: 4, zIndex: 6 }}>
        {log.map((l) => (
          <span
            key={l.t}
            style={{
              ...BALOO,
              fontSize: 24,
              lineHeight: '30px',
              color: l.zero ? '#5b6880' : COR.tinta,
              whiteSpace: 'nowrap',
            }}
          >
            {l.t}
          </span>
        ))}
        {log.length === 0 ? (
          <span style={{ ...NUNITO, fontSize: 16, lineHeight: 1.3, color: '#5b6880' }}>
            Cada escolha boa entra aqui.
          </span>
        ) : null}
      </div>
      <span role="status" className="sr-only">
        {`Tabela: ${tabela.map((v, n) => `f(${n}) = ${v ?? '?'}`).join(', ')}. O alvo é f(${config.alvo}).`}
      </span>
      <TecladoN1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={856}
        top={226}
        escala={0.85}
      />
    </QuadroAula>
  )
}
