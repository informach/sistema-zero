'use client'

import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { TrailBadgeArt } from '@sistemazero/ui/trail-badge'
import { Check, List, Play, Route, X } from 'lucide-react'
import Link from 'next/link'
import { type ComponentProps, useEffect, useId, useRef, useState } from 'react'
import { itemStatus } from '@/lib/band-tracks'

type View = 'path' | 'list'

export function TrailSwitch({
  view,
  choose,
  disabled,
  playful = false,
}: {
  view: View
  choose: (view: View) => void
  disabled?: boolean
  playful?: boolean
}) {
  return (
    <div
      role="group"
      aria-label="Visualização da trilha"
      className={`mx-auto flex w-fit max-w-full gap-1 rounded-full bg-white p-1.5 pb-2.5 text-[#354768] shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] ${playful ? 'sz-display text-lg sm:text-2xl' : 'font-bold'}`}
    >
      {(
        [
          ['path', 'Caminho', Route],
          ['list', 'Lista', List],
        ] as const
      ).map(([key, label, Icon]) => (
        <button
          key={key}
          type="button"
          aria-pressed={view === key}
          disabled={disabled}
          onClick={() => choose(key)}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 sm:gap-2.5 sm:px-6 ${playful ? 'sm:min-h-14 sm:min-w-40' : ''} ${view === key ? 'bg-(--sz-action) text-white shadow-[0_5px_0_var(--sz-action-step)]' : 'hover:bg-[#eef3fa]'}`}
        >
          <Icon aria-hidden strokeWidth={2.6} className={playful ? 'size-5 sm:size-7' : 'size-5'} />
          {label}
        </button>
      ))}
    </div>
  )
}

export function TrailSeal({ item, current }: { item: LearnerTrackItemView; current: boolean }) {
  return (
    <span aria-hidden className="relative grid size-full place-items-center">
      <span className="grid size-[86%] place-items-center overflow-hidden rounded-full bg-white">
        <TrailBadgeArt item={item} />
      </span>
      {item.done || current ? (
        <span
          className={`absolute right-0 bottom-0 grid size-[34%] place-items-center rounded-full border-2 border-white shadow-sm ${item.done ? 'bg-(--sz-yellow) text-[#7a4a00]' : 'bg-(--sz-action) text-white'}`}
        >
          {item.done ? (
            <Check className="size-[70%]" strokeWidth={4} />
          ) : (
            <Play className="size-[60%]" fill="currentColor" />
          )}
        </span>
      ) : null}
    </span>
  )
}

type StepLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> & {
  href: string
  item: LearnerTrackItemView
}

/** O destino é sempre o link calculado pela trilha, inclusive a origem para a volta. */
export function TrailItemLink({ item, href, ...props }: StepLinkProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Link
        {...props}
        href={href}
        aria-haspopup="dialog"
        onClick={(event) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.shiftKey
          )
            return
          event.preventDefault()
          setOpen(true)
        }}
      />
      {open ? <StepDialog item={item} href={href} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function StepDialog({
  item,
  href,
  onClose,
}: {
  item: LearnerTrackItemView
  href: string
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [broken, setBroken] = useState(false)
  const status = itemStatus(item)
  const action =
    item.kind === 'course'
      ? 'Entrar no curso'
      : item.kind === 'library'
        ? 'Abrir biblioteca'
        : item.done
          ? 'Fazer de novo'
          : 'Abrir atividade'
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onClose={(e) => {
        if (!e.currentTarget.open) onClose()
      }}
      className="kids-carta fixed inset-0 m-auto max-h-[90dvh] w-[min(90vw,27.5rem)] overflow-y-auto overscroll-contain bg-white p-5 text-center text-(--sz-ink) backdrop:bg-[#0f1a3388] sm:p-7"
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={() => ref.current?.close()}
        className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white text-(--sz-ink) shadow-md"
      >
        <X aria-hidden />
      </button>
      {item.coverImageUrl && !broken ? (
        <img
          alt=""
          src={item.coverImageUrl}
          onError={() => setBroken(true)}
          className="aspect-video w-full rounded-2xl object-cover"
        />
      ) : (
        <span className="mx-auto grid size-32 place-items-center overflow-hidden rounded-full bg-white">
          <TrailBadgeArt item={item} />
        </span>
      )}
      <p className="mt-3 font-bold">{status.line}</p>
      <h2 id={heading} className="sz-display mt-2 text-3xl leading-tight [overflow-wrap:anywhere]">
        {item.title}
      </h2>
      {item.subtitle ? (
        <p className="mt-2 font-bold text-lg [overflow-wrap:anywhere]">{item.subtitle}</p>
      ) : null}
      <Link
        href={href}
        prefetch={false}
        className="mt-5 mb-4 flex min-h-14 items-center justify-center gap-2 rounded-[1.2rem] bg-(--sz-action) px-3 font-black text-white! text-xl shadow-[0_5px_0_var(--sz-action-step)]"
      >
        <Play aria-hidden fill="currentColor" className="size-5" />
        {action}
      </Link>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <ZappyOuvirButton
          textos={[item.title, item.subtitle ?? '', status.line, action]}
          className="min-h-11 rounded-full px-4"
        />
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="min-h-11 font-black text-(--sz-action)"
        >
          Voltar à trilha
        </button>
      </div>
    </dialog>
  )
}
