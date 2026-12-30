'use client'

import {
  FAISCA_FIN_JAR_NAMES,
  FAISCA_FIN_PRODUCT_NAMES,
  FAISCA_FIN_STALL_NAMES,
  type FaiscaFinProduct,
  faiscaCapitalize,
  faiscaFinCofrinhoRun,
  faiscaFinCount,
  faiscaFinProductWithArticle,
  faiscaFinSpent,
  faiscaNumberWord,
} from '@sistemazero/core/activity-games'
import { CloudRain, Minus, Plus, RotateCcw, ShoppingBag, Sun, Utensils } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { LuaArte, SolArte } from './faisca-arte'
import { FaiscaFinArt } from './faisca-fin-art'
import { AnswerCards, type FaiscaGameProps, GameButton, useFaiscaDrag } from './faisca-game-kit'

/**
 * Os quatro brinquedos de dinheiro da Faísca (Educação financeira · Básico, canvas de 16/12/2026).
 * Moedinhas valem 1; o preço aparece em moedinhas, sem precisar ler. Todo arraste tem o par de
 * toque. Nada aqui conhece a solução: a conferência é do servidor.
 */

const coinWord = (count: number) =>
  `${faiscaNumberWord(count, true)} ${count === 1 ? 'moedinha' : 'moedinhas'}`
const productName = (product: FaiscaFinProduct) => FAISCA_FIN_PRODUCT_NAMES[product].name

/** O preço em moedinhas pequenas, como no canvas. */
function Price({ value, className }: Readonly<{ value: number; className?: string }>) {
  return (
    <span
      className={cn('flex flex-wrap justify-center gap-0.5', className)}
      role="img"
      aria-label={coinWord(value)}
    >
      {Array.from({ length: value }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: moedinhas iguais, sem identidade própria
        <FaiscaFinArt key={index} name="moeda" className="size-5" />
      ))}
    </span>
  )
}

/** A carteira: as moedinhas que ainda estão com a criança. */
function Wallet({
  coins,
  short = 0,
  label = 'Na carteira',
}: Readonly<{ coins: number; short?: number; label?: string }>) {
  return (
    <div
      className="flex min-h-16 flex-wrap items-center justify-center gap-1 rounded-3xl border-4 border-amber-200 bg-amber-50 px-3 py-2"
      role="img"
      aria-label={
        short > 0
          ? `${label}: faltam ${coinWord(short)}`
          : `${label}: ${coins ? coinWord(coins) : 'nenhuma moedinha'}`
      }
      data-fg-wallet={coins}
    >
      <FaiscaFinArt name="carteira" className="size-10" />
      {Array.from({ length: coins }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: moedinhas iguais, sem identidade própria
        <FaiscaFinArt key={index} name="moeda" className="size-9" />
      ))}
      {Array.from({ length: short }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: lugares vazios, sem identidade própria
          key={index}
          aria-hidden="true"
          className="size-9 rounded-full border-4 border-dashed border-rose-400"
        />
      ))}
    </div>
  )
}

// ── Mercado ───────────────────────────────────────────────────────────────────────────

/**
 * A feirinha: a criança põe na sacola (tocar ou arrastar), paga e, quando a rodada pergunta,
 * responde com as cartas. Pagar sempre confere, mesmo sem mudar a sacola.
 */
export function MercadoGame({
  id,
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'mercado'>) {
  const [paid, setPaid] = useState(false)
  const cartKey = play.cart.join(',')
  // Mudou a sacola: paga de novo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só a sacola reabre o pagamento
  useEffect(() => setPaid(false), [cartKey])
  const spent = faiscaFinSpent(config.items, play.cart)
  const left = Math.max(0, config.coins - spent)
  const short = Math.max(0, spent - config.coins)
  const unique = config.goal === 'caber'
  const stalls = config.items.some((item) => item.stall)

  function add(itemId: string) {
    const item = config.items.find((entry) => entry.id === itemId)
    if (!item) return
    if (unique && play.cart.includes(itemId)) {
      remove(play.cart.indexOf(itemId))
      return
    }
    if (play.cart.length >= 8) {
      onSay('A sacola está cheia.')
      return
    }
    onPlay({ ...play, cart: [...play.cart, itemId], answer: null })
    const where = item.stall ? `, na ${FAISCA_FIN_STALL_NAMES[item.stall]}` : ''
    onSay(`${faiscaCapitalize(productName(item.product))}${where}: ${coinWord(item.price)}.`)
  }
  function remove(index: number) {
    const cart = play.cart.filter((_, position) => position !== index)
    onPlay({ ...play, cart, answer: null })
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === `${id}-sacola`) add(item)
  })

  function pay() {
    if (!play.cart.length) {
      onSay('Ponha alguma coisa na sacola primeiro.')
      return
    }
    // Sem pergunta (ou faltando moedinha), pagar já confere.
    if (!config.ask || short > 0) {
      ;(onDecide ?? onPlay)(play)
      return
    }
    setPaid(true)
    onSay(
      config.ask === 'quantos'
        ? 'Pagou! Quantas coisas você levou?'
        : 'Pagou! Quantas moedinhas sobraram na carteira?',
    )
  }

  const groups = stalls
    ? (['sol', 'lua'] as const).map((stall) => ({
        stall,
        items: config.items.filter((item) => item.stall === stall),
      }))
    : [{ stall: null, items: config.items }]
  const wanted = faiscaFinCount(config.order ?? [])
  const inCart = faiscaFinCount(
    play.cart.flatMap((itemId) => {
      const product = config.items.find((item) => item.id === itemId)?.product
      return product ? [product] : []
    }),
  )

  return (
    <div className="flex flex-col items-center gap-4" data-fg-mercado={config.goal}>
      {config.order ? (
        <section
          aria-label="A lista"
          className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-4 border-dashed border-slate-300 bg-white px-3 py-2"
        >
          <span className="text-sm font-black text-slate-500">Lista</span>
          {[...wanted.entries()].map(([product, count]) =>
            Array.from({ length: count }, (_, index) => {
              const got = (inCart.get(product) ?? 0) > index
              return (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a mesma coisa pode vir duas vezes na lista
                  key={`${product}-${index}`}
                  className={cn(
                    'relative rounded-xl bg-slate-50 p-1',
                    got && 'bg-emerald-50 ring-2 ring-emerald-400',
                  )}
                  role="img"
                  aria-label={`${productName(product as FaiscaFinProduct)}${got ? ', na sacola' : ''}`}
                >
                  <FaiscaFinArt name={product as FaiscaFinProduct} className="size-10" />
                </span>
              )
            }),
          )}
        </section>
      ) : null}

      <fieldset
        disabled={disabled}
        className={cn('grid w-full min-w-0 gap-3', stalls && 'sm:grid-cols-2')}
      >
        <legend className="sr-only">A prateleira</legend>
        {groups.map((group) => (
          <div
            key={group.stall ?? 'feira'}
            className={cn(
              'flex flex-wrap justify-center gap-3 rounded-3xl p-3',
              group.stall === 'sol' && 'bg-amber-100',
              group.stall === 'lua' && 'bg-indigo-100',
              !group.stall && 'bg-sky-50',
            )}
          >
            {group.stall ? (
              <p className="flex w-full items-center justify-center gap-2 text-center text-sm font-black text-slate-700">
                {group.stall === 'sol' ? (
                  <SolArte className="size-14" />
                ) : (
                  <LuaArte className="size-14" />
                )}
                {faiscaCapitalize(FAISCA_FIN_STALL_NAMES[group.stall])}
              </p>
            ) : null}
            {group.items.map((item) => {
              const chosen = play.cart.includes(item.id)
              const handlers = drag.bind(item.id, disabled)
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={unique ? chosen : undefined}
                  aria-label={`${productName(item.product)}, ${coinWord(item.price)}`}
                  onClick={drag.tap(() => add(item.id))}
                  {...handlers}
                  className={cn(
                    'flex min-h-28 w-24 touch-none flex-col items-center justify-between gap-1 rounded-2xl border-4 bg-white p-2 shadow-[0_5px_0_var(--sz-card-step)] transition',
                    unique && chosen ? 'border-sky-500' : 'border-white',
                  )}
                  data-fg-item={item.id}
                >
                  <FaiscaFinArt name={item.product} className="size-14" />
                  <Price value={item.price} />
                </button>
              )
            })}
          </div>
        ))}
      </fieldset>

      <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:items-stretch sm:justify-center">
        <Wallet coins={left} short={short} />
        <section
          aria-label="A sacola"
          data-fg-drop={`${id}-sacola`}
          className="flex min-h-20 min-w-48 flex-wrap items-center justify-center gap-2 rounded-3xl border-4 border-emerald-200 bg-emerald-50 px-3 py-2"
        >
          <ShoppingBag className="size-8 text-emerald-700" aria-hidden="true" />
          {play.cart.length ? null : (
            <span className="text-sm font-bold text-emerald-800">Sacola vazia</span>
          )}
          {play.cart.map((itemId, index) => {
            const item = config.items.find((entry) => entry.id === itemId)
            if (!item) return null
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a mesma coisa pode vir duas vezes
                key={`${itemId}-${index}`}
                type="button"
                disabled={disabled}
                aria-label={`Tirar ${productName(item.product)} da sacola`}
                onClick={() => remove(index)}
                className={cn(
                  'rounded-xl bg-white p-1 shadow-sm',
                  marks.has(itemId) && 'fg-wrong ring-4 ring-rose-400',
                )}
              >
                <FaiscaFinArt name={item.product} className="size-10" />
              </button>
            )
          })}
        </section>
      </div>

      {paid && config.ask && config.options && short === 0 ? (
        <AnswerCards
          options={config.options}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          label={config.ask === 'quantos' ? 'Quantas coisas você levou?' : 'Quantas sobraram?'}
          onPick={(answer) => onPlay({ ...play, answer })}
        />
      ) : (
        <GameButton
          label={`Pagar ${coinWord(spent)}`}
          tone="ilha"
          disabled={disabled}
          onClick={pay}
          className="px-8 text-xl"
          style={{ minHeight: 'max(56px, calc(56px / var(--fg-escala, 1)))' }}
        >
          <FaiscaFinArt name="moeda" className="size-8" />
          Pagar
        </GameButton>
      )}
    </div>
  )
}

// ── Mochila ───────────────────────────────────────────────────────────────────────────

const SCENES = {
  chuva: { icon: CloudRain, text: 'Vai chover', tone: 'bg-slate-200 text-slate-800' },
  lanche: { icon: Utensils, text: 'Hora do lanche', tone: 'bg-orange-100 text-orange-900' },
  passeio: { icon: Sun, text: 'Dia de passeio', tone: 'bg-amber-100 text-amber-900' },
} as const

/** A mochila pequena: só cabe o que precisa agora. Encher a mochila confere. */
export function MochilaGame({
  id,
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'mochila'>) {
  const scene = SCENES[config.scene]
  const SceneIcon = scene.icon
  const spent = faiscaFinSpent(config.items, play.bag)
  const coins = config.coins
  function toggle(itemId: string) {
    const item = config.items.find((entry) => entry.id === itemId)
    if (!item) return
    if (play.bag.includes(itemId)) {
      onPlay({ ...play, bag: play.bag.filter((entry) => entry !== itemId) })
      return
    }
    if (play.bag.length >= config.slots) {
      onSay('A mochila está cheia. Tire uma coisa para pôr outra.')
      return
    }
    onPlay({ ...play, bag: [...play.bag, itemId] })
    onSay(
      item.price
        ? `${faiscaCapitalize(productName(item.product))}: ${coinWord(item.price)}.`
        : `${faiscaCapitalize(productName(item.product))}.`,
    )
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === `${id}-mochila` && !play.bag.includes(item)) toggle(item)
  })
  return (
    <div className="flex flex-col items-center gap-4" data-fg-mochila={config.scene}>
      <p
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-4 py-2 text-lg font-black',
          scene.tone,
        )}
      >
        <SceneIcon className="size-7" aria-hidden="true" />
        {scene.text}
      </p>
      <fieldset
        disabled={disabled}
        className="flex w-full min-w-0 flex-wrap justify-center gap-3 rounded-3xl bg-sky-50 p-3"
      >
        <legend className="sr-only">O que dá para levar</legend>
        {config.items.map((item) => {
          const chosen = play.bag.includes(item.id)
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={chosen}
              aria-label={`${productName(item.product)}${item.price ? `, ${coinWord(item.price)}` : ''}`}
              onClick={drag.tap(() => toggle(item.id))}
              {...drag.bind(item.id, disabled)}
              className={cn(
                'flex min-h-24 w-24 touch-none flex-col items-center justify-center gap-1 rounded-2xl border-4 bg-white p-2 shadow-[0_5px_0_var(--sz-card-step)] transition',
                chosen ? 'border-sky-500 opacity-60' : 'border-white',
                chosen && marks.has(item.id) && 'fg-wrong border-rose-400 opacity-100',
              )}
              data-fg-item={item.id}
            >
              <FaiscaFinArt name={item.product} className="size-14" />
              {item.price ? <Price value={item.price} /> : null}
            </button>
          )
        })}
      </fieldset>
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        {coins !== undefined ? (
          <Wallet coins={Math.max(0, coins - spent)} short={Math.max(0, spent - coins)} />
        ) : null}
        <section
          aria-label={`A mochila, cabem ${faiscaNumberWord(config.slots, true)} coisas`}
          data-fg-drop={`${id}-mochila`}
          className="flex items-center gap-2 rounded-[2rem] border-4 border-violet-300 bg-violet-100 px-4 py-3"
        >
          {Array.from({ length: config.slots }, (_, index) => {
            const itemId = play.bag[index]
            const item = config.items.find((entry) => entry.id === itemId)
            return item ? (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                aria-label={`Tirar ${productName(item.product)} da mochila`}
                onClick={() => toggle(item.id)}
                className={cn(
                  'flex size-20 items-center justify-center rounded-2xl bg-white',
                  marks.has(item.id) && 'fg-wrong ring-4 ring-rose-400',
                )}
              >
                <FaiscaFinArt name={item.product} className="size-14" />
              </button>
            ) : (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: lugar vazio da mochila
                key={`vazio-${index}`}
                aria-hidden="true"
                className="size-20 rounded-2xl border-4 border-dashed border-violet-300 bg-white/60"
              />
            )
          })}
        </section>
      </div>
    </div>
  )
}

// ── Cofrinho ──────────────────────────────────────────────────────────────────────────

/**
 * O cofrinho dia a dia: as moedinhas do dia chegam e a criança guarda tudo ou compra. Comprar o
 * que queria (ou acabar os dias) confere. Com `ask: 'dias'`, só prevê com as cartas.
 */
export function CofrinhoGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'cofrinho'>) {
  const run = faiscaFinCofrinhoRun(config, play.days)
  const today = play.days.length
  const over = today >= config.income.length || run.bought !== null || run.short !== null
  /** O que está no cofrinho hoje, com as moedinhas do dia. */
  const available = over ? run.balance : run.balance + (config.income[today] ?? 0)
  const target = config.items.find((item) => item.id === config.target)
  const predicting = config.ask === 'dias'

  /** O que ficou hoje e o que ainda chega não pagam mais o que a criança quer. */
  const chegam = (from: number) =>
    config.income.slice(from).reduce((total, coins) => total + coins, 0)
  const perdeu =
    run.bought === null &&
    run.short === null &&
    run.tempted.length > 0 &&
    run.balance + chegam(today) < (target?.price ?? 0)

  function save() {
    onPlay({ ...play, days: [...play.days, null] })
    onSay(`Guardou! O cofrinho tem ${coinWord(available)}.`)
  }
  function buy(itemId: string) {
    const item = config.items.find((entry) => entry.id === itemId)
    if (!item) return
    if (item.price > available) {
      onSay(`Ainda falta moedinha: ${productName(item.product)} custa ${coinWord(item.price)}.`)
      return
    }
    onPlay({ ...play, days: [...play.days, itemId] })
    if (!target || itemId === target.id) return
    const depois = available - item.price + chegam(today + 1)
    if (depois >= target.price) return
    const faltam = config.income.length - today - 1
    const quando =
      faltam === 0 ? 'Agora só tem' : `${faltam === 1 ? 'Amanhã' : 'No último dia'} só vai ter`
    const [comprou, queria] = [item, target].map((entry) =>
      faiscaFinProductWithArticle(entry.product),
    )
    onSay(
      `Você ficou com ${comprou}. ${quando} ${coinWord(depois)}, e ${queria} custa ${faiscaNumberWord(target.price, true)}. Volte o dia e tente de novo.`,
    )
  }

  return (
    <div className="flex flex-col items-center gap-4" data-fg-cofrinho={today}>
      {target ? (
        <p className="inline-flex items-center gap-3 rounded-full bg-emerald-100 px-4 py-2 font-black text-emerald-900">
          <span className="text-sm">Quero</span>
          <FaiscaFinArt name={target.product} className="size-12" />
          <Price value={target.price} />
        </p>
      ) : null}
      <ol className="flex flex-wrap justify-center gap-2" aria-label="Os dias do cofrinho">
        {config.income.map((coins, index) => {
          const choice = play.days[index]
          const bought = choice ? config.items.find((item) => item.id === choice) : undefined
          const current = !predicting && !over && index === today
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: o dia é a posição
              key={index}
              className={cn(
                'flex w-20 flex-col items-center gap-1 rounded-2xl border-4 bg-white p-2',
                current ? 'border-amber-400' : 'border-slate-200',
                index < today && 'bg-slate-50',
                marks.has(`dia-${index}`) && 'fg-wrong border-rose-400',
              )}
              aria-label={`Dia ${index + 1}: chegam ${coinWord(coins)}${
                bought
                  ? `, comprou ${productName(bought.product)}`
                  : choice === null
                    ? ', guardou'
                    : ''
              }`}
            >
              <span className="text-xs font-black text-slate-500">Dia {index + 1}</span>
              <span className="flex items-center gap-0.5 text-sm font-black text-amber-700">
                <Plus className="size-3" aria-hidden="true" />
                <Price value={coins} />
              </span>
              {bought ? <FaiscaFinArt name={bought.product} className="size-8" /> : null}
            </li>
          )
        })}
      </ol>

      {predicting ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          label="Em quantos dias dá para comprar?"
          onPick={(answer) => onPlay({ ...play, answer })}
        />
      ) : (
        <>
          <Wallet coins={available} label="No cofrinho" />
          <fieldset disabled={disabled || over} className="flex flex-wrap justify-center gap-3">
            <legend className="sr-only">Comprar hoje</legend>
            {config.items.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Comprar ${productName(item.product)}, ${coinWord(item.price)}`}
                onClick={() => buy(item.id)}
                className={cn(
                  'flex min-h-24 w-24 flex-col items-center justify-center gap-1 rounded-2xl border-4 border-white bg-white p-2 shadow-[0_5px_0_var(--sz-card-step)] disabled:opacity-50',
                  marks.has(item.id) && 'fg-wrong border-rose-400',
                )}
                data-fg-item={item.id}
              >
                <FaiscaFinArt name={item.product} className="size-12" />
                <Price value={item.price} />
              </button>
            ))}
          </fieldset>
          <div className="flex gap-3">
            <GameButton
              label="Guardar tudo hoje"
              tone="ilha"
              disabled={disabled || over}
              onClick={save}
            >
              <FaiscaFinArt name="cofrinho" className="size-8" />
              Guardar
            </GameButton>
            <GameButton
              label="Começar os dias de novo"
              tone="sky"
              disabled={disabled || !play.days.length}
              className={perdeu ? 'animate-pulse' : undefined}
              onClick={() => onPlay({ ...play, days: [] })}
            >
              <RotateCcw className="size-6" aria-hidden="true" />
            </GameButton>
          </div>
        </>
      )}
    </div>
  )
}

// ── Potes ─────────────────────────────────────────────────────────────────────────────

/** Três potes: cada moedinha vai para o lanche, o brincar ou o cofrinho. O botão Conferir decide. */
export function PotesGame({
  id,
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'potes'>) {
  const placed = play.jars[0] + play.jars[1] + play.jars[2]
  const free = config.coins - placed
  function change(index: number, delta: 1 | -1) {
    const jars = [...play.jars] as [number, number, number]
    const next = (jars[index] ?? 0) + delta
    if (next < 0) return
    if (delta > 0 && free <= 0) {
      onSay('Todas as moedinhas já estão nos potes.')
      return
    }
    jars[index] = next
    onPlay({ ...play, jars })
    const name = FAISCA_FIN_JAR_NAMES[config.jars[index]?.kind ?? 'guardar']
    onSay(`${faiscaCapitalize(name)}: ${coinWord(next)}.`)
  }
  const drag = useFaiscaDrag((_, target) => {
    const index = Number(target.replace(`${id}-pote-`, ''))
    if (Number.isInteger(index) && index >= 0 && index < 3) change(index, 1)
  })
  return (
    <div className="flex flex-col items-center gap-4" data-fg-potes={play.jars.join(',')}>
      <div
        className="flex min-h-16 flex-wrap items-center justify-center gap-1 rounded-3xl border-4 border-amber-200 bg-amber-50 px-3 py-2"
        role="group"
        aria-label={`Moedinhas para dividir: ${free ? coinWord(free) : 'nenhuma'}`}
      >
        <FaiscaFinArt name="carteira" className="size-10" />
        {Array.from({ length: free }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: moedinhas iguais, sem identidade própria
            key={index}
            className="touch-none"
            aria-hidden="true"
            {...drag.bind(`moeda-${index}`, disabled)}
          >
            <FaiscaFinArt name="moeda" className="size-10" />
          </span>
        ))}
      </div>
      <fieldset disabled={disabled} className="grid w-full min-w-0 grid-cols-3 gap-2 sm:gap-4">
        <legend className="sr-only">Os potes</legend>
        {config.jars.map((jar, index) => {
          const count = play.jars[index] ?? 0
          const name = FAISCA_FIN_JAR_NAMES[jar.kind]
          return (
            <div
              key={jar.kind}
              data-fg-drop={`${id}-pote-${index}`}
              className={cn(
                'flex flex-col items-center gap-2 rounded-3xl border-4 bg-white p-2',
                jar.kind === 'lanche' && 'border-orange-200',
                jar.kind === 'brincar' && 'border-violet-200',
                jar.kind === 'guardar' && 'border-emerald-200',
                marks.has(`pote-${index}`) && 'fg-wrong border-rose-400',
              )}
            >
              <span className="text-center text-sm font-black text-slate-700">
                {faiscaCapitalize(name)}
              </span>
              {jar.product ? (
                <span className="flex flex-col items-center gap-1">
                  <FaiscaFinArt name={jar.product} className="size-10" />
                  {jar.need ? <Price value={jar.need} /> : null}
                </span>
              ) : (
                <FaiscaFinArt name="cofrinho" className="size-12" />
              )}
              <span
                className="flex min-h-12 flex-wrap items-center justify-center gap-0.5"
                role="img"
                aria-label={`${faiscaCapitalize(name)}: ${count ? coinWord(count) : 'vazio'}`}
              >
                <FaiscaFinArt name="pote" className={cn('size-12', count && 'hidden')} />
                {Array.from({ length: count }, (_, coin) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: moedinhas iguais, sem identidade própria
                  <FaiscaFinArt key={coin} name="moeda" className="size-7" />
                ))}
              </span>
              <span className="flex gap-1">
                <button
                  type="button"
                  aria-label={`Tirar uma moedinha do ${name}`}
                  onClick={() => change(index, -1)}
                  disabled={!count}
                  className="flex size-11 items-center justify-center rounded-full bg-slate-200 text-slate-800 disabled:opacity-40"
                >
                  <Minus className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Pôr uma moedinha no ${name}`}
                  onClick={() => change(index, 1)}
                  disabled={!free}
                  className="flex size-11 items-center justify-center rounded-full bg-amber-400 text-amber-950 disabled:opacity-40"
                >
                  <Plus className="size-5" aria-hidden="true" />
                </button>
              </span>
            </div>
          )
        })}
      </fieldset>
    </div>
  )
}
