'use client'
import {
  type CenaDecisao,
  type ContagemDecisao,
  custoCesta,
  limitePacotes,
  mesaDecisao,
  prontaDecisao,
} from '@sistemazero/core/activity-games'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { ArrowRight, Check, RotateCcw, Undo2 } from 'lucide-react'
import { type PointerEvent, type ReactNode, useLayoutEffect, useRef } from 'react'
import { type Caixa, deslocar, escolherLugar } from './arraste'
import { FaiscaFinArt } from './faisca-fin-art'
import { FiguraPlano } from './plano-pecas'

const icons = {
  apple: 'maca',
  bread: 'pao',
  juice: 'suco',
  cake: 'bolo',
  car: 'carrinho',
  pig: 'cofrinho',
  coat: 'capa',
  bank: 'governo',
  ball: 'bola',
  kite: 'pipa',
  umbrella: 'guardachuva',
  shop: 'bolsa',
  share: 'acao',
  wallet: 'carteira',
  basket: 'cesta',
  coin: 'moeda',
  paper: 'emprestimo',
  card: 'cartao',
  clock: 'relogio',
  calendar: 'dia',
  lia: 'lia',
  leo: 'leo',
} as const
const names: Record<string, string> = {
  apple: 'Maçã',
  bread: 'Pão',
  juice: 'Suco',
  cake: 'Bolo',
  car: 'Volta',
  pig: 'Cofrinho',
  coat: 'Capa',
  book: 'Caderno',
  rain: 'Chuva',
  pencil: 'Lápis',
  branch: 'Banco',
  bank: 'Governo',
  ball: 'Bola',
  kite: 'Pipa',
  candy: 'Doce',
  umbrella: 'Guarda-chuva',
  shop: 'Bolsa',
  share: 'Ação',
}
const extra: Record<string, ReactNode> = {
  book: (
    <>
      <rect x="16" y="15" width="89" height="92" rx="10" fill="#fff" />
      <rect x="16" y="10" width="89" height="86" rx="9" fill="#1b70fc" />
      <path d="M32 12v82M44 34h47v21H44z" fill="white" />
      <path d="M55 44h25" />
    </>
  ),
  pencil: (
    <>
      <g transform="rotate(36 60 60)">
        <rect x="43" y="10" width="34" height="76" rx="6" fill="#ffbe22" />
        <path d="M43 31h34v-14q0-9-8-9H51q-8 0-8 9z" fill="#fc7794" />
        <path d="M43 84l17 28 17-28z" fill="#ffcfab" />
        <path d="M60 36v47M55 104h10" />
      </g>
    </>
  ),
  rain: (
    <>
      <path d="M30 76C0 76 2 37 26 35C37 2 79 8 85 36C120 33 118 76 91 76Z" fill="#d2ecff" />
      <path d="M36 86l-8 16m33-16-8 16m33-16-8 16" stroke="#1b5cf3" strokeWidth="8" />
    </>
  ),
  branch: (
    <>
      <path d="M15 28h90v75H15z" fill="#ffd15a" />
      <rect x="8" y="15" width="104" height="29" rx="7" fill="#25c38f" />
      <path d="M42 103V63h36v40M60 64v36M9 104h102" fill="#fff" />
      <text
        x="60"
        y="36"
        fontSize="19"
        fontWeight="bold"
        textAnchor="middle"
        fontFamily="sans-serif"
        fill="#0f1a33"
        stroke="none"
      >
        BANCO
      </text>
    </>
  ),
}
export function face(k: string, size = 5) {
  const icon = icons[k as keyof typeof icons]
  return (
    <span
      className="dec-art"
      data-art={k}
      aria-hidden
      style={{ width: `calc(var(--unit)*${size})` }}
    >
      {icon ? (
        <FiguraPlano icon={icon} />
      ) : extra[k] ? (
        <svg
          viewBox="0 0 120 120"
          stroke="#0f1a33"
          strokeWidth={4}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        >
          {extra[k]}
        </svg>
      ) : k === 'candy' || k === 'jar' ? (
        <FaiscaFinArt name={k === 'jar' ? 'pote' : 'pirulito'} className="size-full" />
      ) : (
        <img
          draggable={false}
          alt=""
          src={(k === 'open' ? BUILTIN_ART.chestOpen : BUILTIN_ART.chest).poster.url}
        />
      )}
    </span>
  )
}
const indices = Array.from({ length: 20 }, (_, i) => i)
export const chips = (n: number, total = n, size = 2) => (
  <span role="img" className="pieces" aria-label={`${n} de ${total} fichas`}>
    {indices
      .slice(0, total)
      .map((i) =>
        i < n ? (
          <span key={i}>{face('coin', size)}</span>
        ) : (
          <i key={i} style={{ width: `calc(var(--unit)*${size})` }} />
        ),
      )}
  </span>
)
const tag = (n: number | string, label = '') => (
  <span className={label ? 'amt sum' : 'amt'}>
    {n !== '?' && face('coin', 1.52)}
    {n} {label}
  </span>
)
export const sign = (t: ReactNode, c = '') => <span className={`sign ${c}`}>{t}</span>
const arrow = <ArrowRight aria-hidden />
const short = (n: number) => (n === 1 ? 'Falta 1' : `Faltam ${n}`)
const both = [0, 1] as const
const ab = (i: number) => <span className="ab">{'AB'[i]}</span>
const lit = (test: unknown) => (test ? 'lit' : '')
type Props = {
  scene: CenaDecisao
  moves: readonly number[]
  title: string
  game: number
  round: number
  disabled: boolean
  selected?: boolean
  onSelect?: () => void
  onMove?: (moves: readonly number[]) => void
  children?: ReactNode
  highlight?: string
}
export function MesaDecisao({
  scene: s,
  moves,
  title,
  game,
  round,
  disabled,
  selected,
  onSelect,
  onMove,
  children,
  highlight,
}: Props) {
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    x: number
    y: number
    ghost: HTMLElement | null
    from: string
    action: number
    caixa: Caixa
    lugares: { el: HTMLElement; valor: string; caixa: Caixa }[]
    aceso: HTMLElement | null
  } | null>(null)
  const skip = useRef(false)
  const { counts } = mesaDecisao(s, moves)
  const [a, b, c] = counts
  const ready = prontaDecisao(s, counts)
  function change(next: readonly number[]) {
    if (disabled) return
    onMove?.(next)
  }
  function take(i: number) {
    change(moves.filter((_, j) => j !== moves.lastIndexOf(i)))
  }
  function act(i: number) {
    if (i < 0) {
      onSelect?.()
      return
    }
    if (s.mode === 'bag' && counts[i]) take(i)
    else change([...moves, i])
  }
  function start(e: PointerEvent<HTMLButtonElement>, i: number, from: string) {
    if (!e.isPrimary || e.button !== 0 || disabled) return
    skip.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
    const arte = e.currentTarget.querySelector('.dec-art') ?? e.currentTarget
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      ghost: null,
      from,
      action: i,
      caixa: arte.getBoundingClientRect(),
      lugares: [],
      aceso: null,
    }
  }
  /** O lugar em que a peça cai se for solta agora: vale o lugar da peça, com o mesmo ímã dos jogos. */
  function lugarDe(e: PointerEvent) {
    const d = drag.current
    if (!d) return null
    const tipo = { source: 'place', shelf: 'basket', basket: 'return' }[d.from]
    if (!d.lugares.length)
      d.lugares = [...(root.current?.querySelectorAll<HTMLElement>('[data-drop]') ?? [])]
        .filter((el) => el.dataset.drop === tipo)
        .map((el, i) => ({ el, valor: String(i), caixa: el.getBoundingClientRect() }))
    const lugar = escolherLugar({
      peca: deslocar(d.caixa, e.clientX - d.x, e.clientY - d.y),
      origem: d.caixa,
      dedo: { x: e.clientX, y: e.clientY },
      lugares: d.lugares,
    })
    return lugar ? (d.lugares[Number(lugar.valor)]?.el ?? null) : null
  }
  function acende(el: HTMLElement | null) {
    const d = drag.current
    if (!d || d.aceso === el) return
    d.aceso?.removeAttribute('data-fg-alvo')
    el?.setAttribute('data-fg-alvo', '')
    d.aceso = el
  }
  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || !e.isPrimary) return
    if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) {
      const el = (e.target as HTMLElement).closest('button')?.querySelector<HTMLElement>('.dec-art')
      if (!el) return
      const ghost = el.cloneNode(true) as HTMLElement
      ghost.classList.add('dec-ghost')
      root.current?.append(ghost)
      d.ghost = ghost
    }
    if (d.ghost) {
      // A figura anda de onde estava, no mesmo ponto em que a criança a pegou.
      const x = d.caixa.left + d.caixa.width / 2 + e.clientX - d.x
      const y = d.caixa.top + d.caixa.height / 2 + e.clientY - d.y
      d.ghost.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
      acende(lugarDe(e))
    }
  }
  function end(e: PointerEvent) {
    if (!e.isPrimary) return
    const d = drag.current
    const target = d?.ghost ? lugarDe(e) : null
    acende(null)
    drag.current = null
    if (!d?.ghost) return
    d.ghost.remove()
    skip.current = true
    if (e.type === 'pointercancel') return
    if (!target) return
    act(d.from === 'source' ? Number(target.dataset.action) : d.action)
  }
  const tile = (i: number, content: ReactNode, cls = '', from = '', label = '', drop = false) => (
    <button
      type="button"
      key={i}
      className={(from === 'basket' ? '' : 'tile hit ') + cls}
      disabled={disabled}
      aria-label={label || undefined}
      data-action={i}
      data-drag={from || undefined}
      data-drop={drop ? 'place' : undefined}
      aria-pressed={i === -1 ? !!selected : undefined}
      onPointerDown={from ? (e) => start(e, i, from) : undefined}
      onClick={(e) => {
        if (!skip.current || e.detail === 0) act(i)
        skip.current = false
      }}
    >
      {content}
    </button>
  )
  const source = (k: string, name: string, body: ReactNode) =>
    tile(
      -1,
      <>
        {face(k, 5.4)}
        <h2>{name}</h2>
        {body}
      </>,
      `source ${lit(selected)}`,
      'source',
    )
  const stock = (n: number, total: number, desc: string) => (
    <div className="cash">
      {face('wallet', 4)}
      <div className="col">
        <strong>{desc}</strong>
        {chips(n, total, 2.05)}
      </div>
      {tag(n)}
    </div>
  )
  // A mesma transição liga a prateleira e a cesta na demonstração e no jogo.
  const previous = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const next = new Map<string, DOMRect>()
    for (const el of root.current?.querySelectorAll<HTMLElement>(
      '[data-drag] .dec-art:first-child',
    ) ?? []) {
      const key = el.dataset.art
      if (!key || key === 'coin') continue
      const last = previous.current.get(key)
      const pos = el.getBoundingClientRect()
      next.set(key, pos)
      if (
        last &&
        Math.hypot(last.x - pos.x, last.y - pos.y) > 40 &&
        el.animate &&
        !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        el.animate(
          [
            { transform: `translate(${last.x - pos.x}px,${last.y - pos.y}px) scale(1.15)` },
            { transform: 'none' },
          ],
          { duration: 490, easing: 'ease-out' },
        )
      }
    }
    previous.current = next
  })
  let head: ReactNode = <strong>{title}</strong>,
    body: ReactNode
  switch (s.mode) {
    case 'bag': {
      const sum = custoCesta(s.products, counts),
        left = s.balance - sum
      head = (
        <>
          {stock(Math.max(left, 0), s.balance, left < 0 ? 'Fichas livres' : 'Na carteira')}
          <div className="cash">
            <strong>Na cesta</strong>
            {tag(sum)}
            {left < 0
              ? sign(short(-left), 'warn')
              : sign(left === 1 ? 'Sobra 1' : `Sobram ${left}`)}
          </div>
        </>
      )
      body = (
        <>
          <div className="shelf" data-drop="return">
            <div className="strip" />
            <div className="row">
              {s.products.map(({ icon, price }, i) =>
                counts[i] ? (
                  <div key={icon} className="emptyTile">
                    {face(icon, 4.85)}
                    {names[icon]}
                    {tag(price)}
                  </div>
                ) : (
                  tile(
                    i,
                    <>
                      {face(icon, 5.6)}
                      {names[icon]}
                      {tag(price)}
                    </>,
                    'food',
                    'shelf',
                    `${names[icon]}, ${price} fichas`,
                  )
                ),
              )}
            </div>
          </div>
          {arrow}
          <div className="bucket" data-drop="basket">
            {face('basket', 6.2)}
            <div className="row">
              {!sum ? (
                <strong>Cesta vazia</strong>
              ) : (
                s.products.map(({ icon, price }, i) =>
                  counts[i]
                    ? tile(
                        i,
                        <>
                          {face(icon, 3.85)}
                          {tag(price)}
                          <small>Retirar</small>
                        </>,
                        'taken',
                        'basket',
                        `Retirar ${names[icon]}`,
                      )
                    : null,
                )
              )}
            </div>
          </div>
        </>
      )
      break
    }
    case 'split': {
      const rest = s.balance - a - b
      head = (
        <>
          <div className="cash">
            <strong>Fichas livres</strong>
            {tag(rest)}
            {chips(rest, s.balance, 2.15)}
          </div>
          {game === 9 && (
            <div className="cash">
              {face('ball', 3.25)}
              <strong>Bola</strong>
              {tag(2)}
            </div>
          )}
        </>
      )
      body = (
        <>
          {source(
            'wallet',
            'Carteira',
            <small>{selected ? 'Escolha o destino' : 'Toque ou arraste'}</small>,
          )}
          {arrow}
          {both.map((i) => {
            const cap = s.goals[i],
              n = counts[i],
              k = s.icons[i]
            return cap ? (
              <div className="col" key={i}>
                {tile(
                  i,
                  <>
                    {face(k)}
                    <h2>{names[k]}</h2>
                    {chips(n, Math.max(n, cap), 2.13)}
                    {sign(`${n} de ${cap}`, n > cap ? 'warn' : n === cap ? '' : 'soft')}
                  </>,
                  lit(n === cap),
                  '',
                  '',
                  true,
                )}
                {n > 0 && (
                  <button
                    type="button"
                    disabled={disabled}
                    className="flat undoOne"
                    onClick={() => take(i)}
                  >
                    <Undo2 />
                    Tirar uma
                  </button>
                )}
              </div>
            ) : null
          })}
        </>
      )
      break
    }
    case 'pay': {
      let left: number = s.balance
      const buys = s.products.map(({ icon, price }, i) => {
        const used = counts[i],
          ok = left >= price
        if (used && ok) left -= price
        return tile(
          i,
          <>
            {face(icon)}
            <h2>{names[icon]}</h2>
            {tag(price)}
            {used ? (
              sign(ok ? 'Pago' : left ? short(price - left) : 'Sem saldo', ok ? '' : 'warn')
            ) : (
              <small>Pagar</small>
            )}
          </>,
          lit(used),
          '',
          '',
          true,
        )
      })
      const paid = s.balance - left
      head = (
        <>
          {stock(left, s.balance, 'Na conta')}
          <div className="cash">
            <strong>Na loja</strong>
            {tag(paid)}
            {paid > 0 && chips(paid)}
          </div>
        </>
      )
      body = (
        <>
          {source('card', 'Débito', <small>Usa o saldo</small>)}
          {arrow}
          {buys}
        </>
      )
      break
    }
    case 'need':
      head = <strong>{round === 3 ? 'Na saída da escola' : 'Na mochila de Lia'}</strong>
      body = (
        <>
          <div className="col">
            {face('lia', 7)}
            <h2>Lia</h2>
            {round === 1 && (
              <div className="row">
                {face('ball', 2.8)}
                {tag(3)}
              </div>
            )}
          </div>
          {both.map((i) =>
            tile(
              i,
              <>
                <strong>Pista {i + 1}</strong>
                {counts[i] ? (
                  <>
                    {face(s.clues[i], 6.2)}
                    {i === 1 && round === 1 ? chips(3) : <h2>{names[s.clues[i]]}</h2>}
                  </>
                ) : (
                  <>
                    {face('chest', 6.2)}
                    <h2>Abrir</h2>
                  </>
                )}
              </>,
              lit(counts[i]),
            ),
          )}
        </>
      )
      break
    case 'deal':
    case 'pack': {
      const pack = s.mode === 'pack',
        icon = pack ? 'apple' : 'juice'
      const fruits = (n: number, size: number) =>
        indices.slice(0, n).map((i) => <span key={i}>{face(icon, size)}</span>)
      head = (
        <div className="cash">
          <strong>{pack ? 'Pedido' : 'Mesmo suco'}</strong>
          {fruits(s.order, 2.7)}
          {sign(pack ? 'Entrega uma só vez' : 'Com entrega', 'soft')}
        </div>
      )
      body = both.map((i) => {
        const { quantity: q, price, fee } = s.offers[i],
          n = counts[i],
          full = n === limitePacotes(s.order, q),
          total = price * n + (n ? fee : 0)
        return (
          <div key={i} className="col stand">
            {tile(
              i,
              <>
                <div className="strip" />
                <div className="row">
                  {ab(i)}
                  {fruits(q, 3.25)}
                  {tag(price)}
                  <small>+ entrega</small>
                  {tag(fee)}
                </div>
                <div className="row">
                  {pack && (
                    <small>
                      {n * q} {n * q === 1 ? 'maçã' : 'maçãs'}
                    </small>
                  )}
                  {n ? tag(total, 'no total') : sign(pack ? '+ Pacote' : '+ Entrega', 'soft')}
                </div>
                {n ? chips(total, total, pack ? 1.37 : 1.95) : <small>Toque para incluir</small>}
              </>,
              `offer ${lit(full)}`,
            )}
            {pack && (
              <div className="row packstat">
                <button
                  type="button"
                  className="removePack"
                  disabled={disabled || !n}
                  aria-label={`Tirar um pacote de ${'AB'[i]}`}
                  onClick={() => take(i)}
                >
                  −
                </button>
                <small>
                  {n} {n === 1 ? 'pacote' : 'pacotes'}
                </small>
                {sign(
                  n * q < s.order
                    ? short(s.order - n * q)
                    : n * q > s.order
                      ? 'Sobra 1'
                      : 'Na medida',
                  n * q < s.order ? 'soft' : '',
                )}
              </div>
            )}
          </div>
        )
      })
      break
    }

    case 'goal': {
      const now = s.initial + a * s.step
      head = (
        <div className="cash">
          {face('ball', 3.6)}
          <h2>Meta</h2>
          {tag(s.target)}
        </div>
      )
      body = (
        <>
          {source('paper', 'Cartão', chips(s.step))}
          {arrow}
          {tile(
            0,
            <>
              <div className="row">
                {face('pig')}
                <h2>
                  {now} de {s.target}
                </h2>
              </div>
              {chips(now, s.target, 2.5)}
              {sign(
                `${a + (a === 1 ? ' cartão' : ' cartões')} · ${s.target - now} a guardar`,
                ready ? '' : 'soft',
              )}
            </>,
            `goalbox ${lit(ready)}`,
            '',
            '',
            true,
          )}
        </>
      )
      break
    }
    case 'hold':
      body = (
        <>
          <div className="tile">
            {face('jar')}
            <strong>Antes</strong>
            {chips(s.initial)}
          </div>
          {arrow}
          {tile(
            0,
            <>
              {face(s.deposit ? 'lia' : 'clock')}
              <h2>{s.deposit ? 'Guardar 2' : 'Avançar o tempo'}</h2>
              {s.deposit ? chips(s.deposit) : <small>Nada entrou</small>}
            </>,
            lit(a),
          )}
          {arrow}
          {tile(
            1,
            <>
              {face(b ? 'open' : 'chest')}
              <h2>{b ? 'Depois' : 'Abrir'}</h2>
              {b ? chips(s.initial + s.deposit) : <small>O que ficou?</small>}
            </>,
            lit(b),
          )}
        </>
      )
      break
    case 'time':
    case 'loan': {
      const loan = s.mode === 'loan'
      head = (
        <>
          <div className="cash">
            {face('calendar', 3.4)}
            <h2>Preciso na rodada {s.deadline}</h2>
            {sign(`⚑ ${s.deadline}`, 'gold')}
          </div>
          {s.trip &&
            !!a &&
            !!b &&
            tile(
              2,
              <>
                {face('car', 2.65)}
                <small>Volta</small>
                {chips(c, 2, 1.85)}
                <small>Livres</small>
                {tag(6 - c)}
              </>,
              `reserveAct ${lit(c === 2)}`,
              '',
              `Volta, ${c} de 2 fichas separadas. ${6 - c} livres.`,
            )}
        </>
      )
      body = both.map((i) => {
        const open = counts[i],
          when = s.dates[i],
          n = s.amounts[i],
          early = when <= s.deadline
        return tile(
          i,
          <>
            <div className="row">
              {ab(i)}
              {face(loan ? 'paper' : open && early ? 'open' : 'chest', 4.6)}
              <div className="col">
                <small>{loan ? 'Empresto 4' : 'Abre'}</small>
                <h2>{when ? `Rodada ${when}` : 'Hoje'}</h2>
              </div>
            </div>
            <div className="timeline">
              {indices.slice(0, 6).map((z) => (
                <span
                  key={z}
                  className={
                    (z === s.deadline ? 'flagday ' : '') +
                    (z === when && open ? 'due ' : '') +
                    (open && z <= s.deadline ? 'passed' : '')
                  }
                >
                  {z === s.deadline ? '⚑ ' : ''}
                  {z || 'Hoje'}
                </span>
              ))}
            </div>
            <div className="row">
              {tag(n || '?')}
              {open ? (
                sign(early ? 'A tempo' : 'Depois', early ? '' : 'warn')
              ) : (
                <small>{loan ? 'Ver data' : 'Testar prazo'}</small>
              )}
            </div>
          </>,
          `deadline ${open ? (early ? 'lit' : 'late') : ''}`,
        )
      })
      break
    }
    case 'route':
      head = (
        <div className="cash">
          {face('paper', 3)}
          <h2>Pedido</h2>
          {arrow}
          {face(s.recipient, 3.5)}
          <h2>{names[s.recipient]}</h2>
        </div>
      )
      body = (
        <>
          {source('lia', 'Lia', chips(ready ? 0 : 1, 1, 2.8))}
          {arrow}
          {both.map((i) =>
            tile(
              i,
              <>
                {face(i ? 'branch' : 'bank')}
                <h2>{i ? 'Banco' : 'Governo'}</h2>
                {chips(counts[i], 1, 2.8)}
              </>,
              lit(counts[i]),
              '',
              '',
              true,
            ),
          )}
        </>
      )
      break
    case 'path':
      head = (
        <div className="cash">
          {face('share', 3.2)}
          <h2>No começo</h2>
          {chips(s.initial)}
          {tag(s.initial)}
        </div>
      )
      body = both.map((i) => {
        const n = s.paths[i],
          open = counts[i]
        return tile(
          i,
          <>
            <div className="row">
              {ab(i)}
              {face('share', 4.6)}
              <h2>
                {game === 14 && round === 2 ? (i ? 'Depois, talvez' : 'Hoje') : `Caminho ${i + 1}`}
              </h2>
            </div>
            {open ? (
              <>
                <div className="row">
                  {sign(n > s.initial ? '↗ Subiu' : '↘ Caiu', n > s.initial ? '' : 'warn')}
                  {tag(n)}
                </div>
                {chips(n)}
              </>
            ) : (
              sign('Descobrir', 'soft')
            )}
          </>,
          `way ${lit(open)}`,
        )
      })
      break
    case 'trade':
      head = (
        <div className="cash">
          <strong>Antes</strong>
          {tag(s.initial)}
          {arrow}
          <button
            type="button"
            data-action="1"
            disabled={disabled}
            className="quote row"
            onClick={() => act(1)}
          >
            {face('share', 2.8)}
            {b ? tag(s.after, 'agora') : sign('Ver novo preço', 'soft')}
          </button>
        </div>
      )
      body = (
        <>
          <div className="tile">
            {face('lia', 5.3)}
            <h2>Lia</h2>
            {a ? face('share', 3.7) : chips(s.initial, s.initial, 1.6)}
          </div>
          {tile(
            0,
            <>
              {face('shop', 4)}
              <h2>Bolsa</h2>
              {sign(a ? 'Troca feita' : `Trocar por ${s.initial}`, a ? '' : 'soft')}
            </>,
            lit(a),
          )}
          <div className="tile">
            {face('leo', 5.3)}
            <h2>Léo</h2>
            {a ? chips(s.initial, s.initial, 1.6) : face('share', 3.7)}
          </div>
        </>
      )
      break
    case 'pair':
      head = (
        <div className="cash">
          <strong>No começo</strong>
          {chips(s.initial)}
          {tag(s.initial)}
        </div>
      )
      body = (
        <>
          {tile(
            0,
            <>
              {face('paper')}
              <h2>Empréstimo</h2>
              {a ? tag(s.promise, 'combinadas') : sign('Ver combinado', 'soft')}
            </>,
            lit(a),
          )}
          {tile(
            1,
            <>
              {face('share')}
              <h2>Ação</h2>
              {b ? (
                <div className="row">
                  {tag(s.paths[0])}ou{tag(s.paths[1])}
                </div>
              ) : (
                sign('Ver caminhos', 'soft')
              )}
            </>,
            lit(b),
          )}
        </>
      )
      break
  }
  return (
    <div
      className={`fp-decision ${s.mode}`}
      ref={root}
      data-highlight={highlight}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="topadv">
        {head}
        <button
          type="button"
          className="flat undoer"
          disabled={disabled || !moves.length}
          onClick={() => change(moves.slice(0, -1))}
        >
          <RotateCcw />
          Desfazer
        </button>
      </div>
      <div className="workbench">{body}</div>
      {children}
    </div>
  )
}
export function Progresso({ scene: s, counts }: { scene: CenaDecisao; counts: ContagemDecisao }) {
  const [a, b, c] = counts,
    n = a + b + c
  const labels = {
    bag: 'Cesta',
    split: 'Fichas separadas',
    pay: 'Pagamentos testados',
    need: 'Pistas',
    deal: 'Barracas',
    pack: 'Pacotes',
    goal: 'Cartões',
    hold: 'Passos',
    time: 'Caixas',
    loan: 'Combinados',
    route: 'Ficha entregue',
    path: 'Caminhos',
    trade: 'Passos',
    pair: 'Cartões',
  }
  let goal = 2
  switch (s.mode) {
    case 'bag':
      goal = Math.min(s.products.length, 2)
      if (s.reserve && n >= 2) {
        const delta = s.balance - custoCesta(s.products, counts) - s.reserve
        return (
          <>
            {face('basket', 3)}
            {sign(
              n === 3
                ? 'Tire um alimento'
                : delta < 0
                  ? `${short(-delta)} para a volta`
                  : `Sobraram ${delta} a mais`,
              'warn',
            )}
            {face('car', 3)}
          </>
        )
      }
      break
    case 'pay':
      goal = s.products.length
      break
    case 'split':
      goal = s.goals[0] + s.goals[1]
      if (a > s.goals[0] || b > s.goals[1]) return sign('Passou da marca. Tire uma ficha.', 'warn')
      break
    case 'goal':
      goal = (s.target - s.initial) / s.step
      break
    case 'pack':
      goal = s.offers.reduce((sum, o) => sum + limitePacotes(s.order, o.quantity), 0)
      break
    case 'route':
      goal = 1
      break
    case 'time':
      if (s.trip && a && b)
        return (
          <>
            <strong>Para a festa</strong>
            {chips(6 - c, 6, 2.25)}
            {arrow}
            {face('car', 3)}
            {chips(c, 2, 2.25)}
          </>
        )
  }
  return (
    <>
      <strong>{labels[s.mode]}</strong>
      <span className="row stepsadv">
        {indices.slice(0, goal).map((i) => (
          <span key={i} className={i < n ? 'taskdot yes' : 'taskdot'}>
            {i < n ? <Check /> : i + 1}
          </span>
        ))}
      </span>
      {s.mode === 'bag' && s.reserve && sign(`Guardar ${s.reserve}`, 'gold')}
    </>
  )
}
