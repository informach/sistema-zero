'use client'

import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Button } from '@sistemazero/ui/button'
import { TrailBadgeArt } from '@sistemazero/ui/trail-badge'
import { Check, List, Play, Route, X } from 'lucide-react'
import Link from 'next/link'
import { type ComponentProps, useEffect, useId, useRef, useState } from 'react'
import { itemStatus } from '@/lib/band-tracks'
import { FaiscaBotao } from '../faisca/faisca-parts'

type View = 'path' | 'list'

export function TrailSwitch({
  view,
  choose,
  disabled,
}: {
  view: View
  choose: (view: View) => void
  disabled?: boolean
}) {
  return (
    <div className="trilha-troca">
      <div role="group" aria-label="Visualização da trilha" className="flex">
        {(
          [
            ['path', 'Caminho', Route],
            ['list', 'Lista', List],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            className="flex-1"
            key={key}
            type="button"
            aria-pressed={view === key}
            disabled={disabled}
            onClick={() => choose(key)}
          >
            <Icon aria-hidden />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** O círculo ocupa a parada existente. Anel, balão e indicador não entram na medida do caminho. */
export function TrailSeal({
  item,
  current,
  size = 'mini',
}: {
  item: LearnerTrackItemView
  current: boolean
  size?: 'normal' | 'compacto' | 'mini' | 'mapa'
}) {
  const path = size === 'normal' || size === 'compacto'
  return (
    <span
      aria-hidden
      data-centro-do-no={path ? true : undefined}
      className={`trilha-selo ${size} ${item.done ? 'feito' : current ? 'jogando' : ''}`}
    >
      {current && size !== 'mini' ? <span data-anel-atual /> : null}
      <TrailBadgeArt item={item} />
      {item.done || current ? (
        <span className="trilha-bolinha">
          {item.done ? <Check strokeWidth={4} /> : <Play fill="currentColor" />}
        </span>
      ) : null}
      {current && path ? <span className="trilha-balao">{itemStatus(item).action}</span> : null}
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
      className="kids-carta trilha-modal"
    >
      <Button
        variant="outline"
        size="icon"
        type="button"
        aria-label="Fechar"
        onClick={() => ref.current?.close()}
        className="absolute top-2 right-2 size-11 rounded-full bg-white"
      >
        <X aria-hidden className="size-6" />
      </Button>
      {item.coverImageUrl && !broken ? (
        <img
          alt=""
          src={item.coverImageUrl}
          onError={() => setBroken(true)}
          className="trilha-capa"
        />
      ) : (
        <span className="trilha-arte">
          <TrailBadgeArt item={item} />
        </span>
      )}
      <p>
        {item.kind === 'course' ? 'Curso' : item.kind === 'library' ? 'Biblioteca' : 'Atividade'}
      </p>
      <h2 id={heading} className="sz-display text-3xl">
        {item.title}
      </h2>
      <p>{item.subtitle || status.line}</p>
      <FaiscaBotao
        href={href}
        parte="inicio"
        className="my-5 w-full"
        icone={<Play aria-hidden fill="currentColor" size={21} />}
      >
        {action}
      </FaiscaBotao>
      <div className="flex flex-col items-center">
        <ZappyOuvirButton
          textos={[item.title, item.subtitle ?? '', status.line, action]}
          className="fx-ouvir shrink-0 px-5"
        />
        <Button
          type="button"
          variant="link"
          onClick={() => ref.current?.close()}
          className="mt-4 min-h-11 font-black text-base"
        >
          Voltar à trilha
        </Button>
      </div>
    </dialog>
  )
}
