'use client'

import { GameCardDialog } from '@sistemazero/member-shell/components/creator/game-card-dialog'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { Printer, RotateCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  Children,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react'

/**
 * As ilhas de cliente do Início (Mesa da família, lote 2): o resto da página é do servidor.
 */

/** "Tentar de novo": lê a página de novo no servidor (`router.refresh`), sem recarregar tudo. */
export function TentarDeNovo({ className }: { className?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RotateCw aria-hidden />
      {pending ? 'Lendo de novo…' : 'Tentar de novo'}
    </button>
  )
}

/** "Imprimir o cartão do jogo": o cartão com o QR do jogo no Kids (`GameCardDialog`). */
export function CartaoDoJogo({
  title,
  playUrl,
  className,
}: {
  title: string
  playUrl: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Printer aria-hidden />
        Imprimir o cartão do jogo
      </button>
      {open ? (
        <GameCardDialog
          title={title}
          playUrl={playUrl}
          onClose={() => setOpen(false)}
          brand={<SystemLogo system="familia" surface="claro" />}
        />
      ) : null}
    </>
  )
}

/**
 * As crianças no celular (prancha InicioCelular): os cartões passam para o lado com `scroll-snap`
 * e o título diz qual está à vista ("1 de 2"), com os pontinhos embaixo. No computador, a grade de
 * sempre (o indicador e os pontinhos somem). A página nunca rola para o lado: quem rola é a faixa.
 */
export function CriancasCarrossel({
  titulo,
  link,
  total,
  children,
}: {
  titulo: ReactNode
  link: ReactNode
  total: number
  children: ReactNode
}) {
  const faixa = useRef<HTMLDivElement>(null)
  const [atual, setAtual] = useState(0)
  const medir = useCallback(() => {
    const el = faixa.current
    if (!el) return
    const cards = Array.from(el.children) as HTMLElement[]
    const left = el.getBoundingClientRect().left
    let best = 0
    let distance = Number.POSITIVE_INFINITY
    cards.forEach((card, index) => {
      const gap = Math.abs(card.getBoundingClientRect().left - left)
      if (gap < distance) {
        distance = gap
        best = index
      }
    })
    setAtual(best)
  }, [])
  useEffect(() => {
    const el = faixa.current
    if (!el) return
    el.addEventListener('scroll', medir, { passive: true })
    return () => el.removeEventListener('scroll', medir)
  }, [medir])
  const count = Math.max(total, Children.count(children))
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        {titulo}
        {link}
        <span className="text-[0.85rem] text-muted-foreground md:hidden">
          {atual + 1} de {count}
        </span>
      </div>
      <div
        ref={faixa}
        className="grid items-start gap-5 md:grid-cols-[repeat(auto-fit,minmax(min(23.3rem,100%),1fr))] max-md:-mr-[0.8rem] max-md:flex max-md:snap-x max-md:snap-mandatory max-md:gap-3 max-md:overflow-x-auto max-md:pr-[0.8rem] max-md:[&>*]:w-[min(17.7rem,82vw)] max-md:[&>*]:flex-none max-md:[&>*]:snap-start"
      >
        {children}
      </div>
      <div className="flex justify-center gap-1.5 md:hidden" aria-hidden>
        {Array.from({ length: count }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: os pontinhos não mudam de lugar.
            key={index}
            className={
              index === atual
                ? 'h-1.5 w-[1.1rem] rounded-full bg-foreground'
                : 'size-1.5 rounded-full bg-(--linha-forte)'
            }
          />
        ))}
      </div>
    </>
  )
}
