'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import Link from 'next/link'
import { type ReactNode, useState } from 'react'
import { z } from 'zod'
import { cn } from '@/lib/cn'
import { creationThumb } from '@/lib/creation-thumb'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'

const Page = z.object({
  items: z.array(
    z.union([
      z.object({
        itemId: z.string(),
        name: z.string(),
        deletedAt: z.string().nullable().optional(),
        thumb: z.string().nullable().optional(),
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
  nextCursor: z.string().nullable().optional(),
  restarted: z.boolean().optional(),
})
type Item = { itemId: string; name: string; thumb?: string | null }

const FERRAMENTA: Record<string, CreativeToolId> = {
  studio: 'estudio-completo',
  pinta: 'pinta',
  molda: 'molda',
  pensa: 'pensa',
}

/**
 * Marco C (C3b): a miniatura do trabalho (a que a ferramenta guardou no índice da nuvem, ou a do
 * quadro do Pensa); sem ela (trabalho antigo), o ícone da ferramenta na cor dela.
 */
export function MiniaturaDoTrabalho({
  thumb,
  tool,
  className,
}: {
  thumb: string | null | undefined
  tool: CreativeToolId | undefined
  className?: string
}) {
  const imagem = creationThumb(thumb)
  const assinatura = tool ? TOOL_SIGNATURE[tool] : null
  const Icone = assinatura?.icone
  return (
    <span
      aria-hidden
      data-miniatura={imagem ? 'imagem' : 'icone'}
      className={cn('grid shrink-0 place-items-center overflow-hidden', className)}
      style={
        imagem ? { background: '#fff' } : { background: assinatura?.fundo, color: assinatura?.fg }
      }
    >
      {imagem ? (
        <img src={imagem} alt="" className="size-full object-contain" />
      ) : Icone ? (
        <Icone className="size-1/2 max-h-12 max-w-12" />
      ) : null}
    </span>
  )
}

export function ArchiveItems({
  initialItems,
  nextCursor,
  tool,
  viewerId,
  editorHref,
  parameter,
  grande = false,
}: {
  initialItems: Item[]
  nextCursor?: string | null
  tool: string
  viewerId: string
  editorHref: string | null
  parameter: string
  /** A Faísca: a miniatura é o principal do cartão (grande) e o nome fica pequeno embaixo. */
  grande?: boolean
}) {
  const ferramenta = FERRAMENTA[tool]
  const [items, setItems] = useState(initialItems)
  const [cursor, setCursor] = useState(nextCursor)
  const [visible, setVisible] = useState(4)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function more() {
    if (visible < items.length) {
      setVisible((value) => value + 8)
      return
    }
    if (!cursor) return
    setPending(true)
    setError('')
    try {
      const response = await sessionFetch(
        `/api/plataforma/acervo/${tool}?cursor=${encodeURIComponent(cursor)}`,
        { headers: { 'x-sz-viewer': viewerId } },
      )
      if (!response.ok) throw new Error('archive')
      const page = Page.parse(await response.json())
      setItems((previous) => [
        ...new Map(
          [
            ...(page.restarted ? [] : previous),
            ...page.items.flatMap((item) =>
              'name' in item && !item.deletedAt
                ? [{ itemId: item.itemId, name: item.name, thumb: item.thumb ?? null }]
                : [],
            ),
          ].map((item) => [item.itemId, item]),
        ).values(),
      ])
      setCursor(page.nextCursor)
      setVisible((value) => value + 8)
    } catch {
      setError('Não conseguimos carregar mais trabalhos. Os que já apareceram continuam aqui.')
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="mt-5 flex flex-col gap-3">
      <ul className={grande ? 'm-0 grid list-none grid-cols-2 gap-4 p-0' : 'space-y-2'}>
        {items.slice(0, visible).map((item) => {
          const corpo: ReactNode = grande ? (
            <>
              <MiniaturaDoTrabalho
                thumb={item.thumb}
                tool={ferramenta}
                className="aspect-[8/5] w-full rounded-2xl shadow-[0_0_0_2px_var(--sz-line)]"
              />
              <span className="px-1 font-bold text-sm leading-tight">{item.name}</span>
            </>
          ) : (
            <>
              <MiniaturaDoTrabalho
                thumb={item.thumb}
                tool={ferramenta}
                className="h-10 w-16 rounded-lg shadow-[0_0_0_1px_var(--sz-line)]"
              />
              <span className="min-w-0 flex-1">{item.name}</span>
            </>
          )
          const classe = grande
            ? 'flex flex-col gap-2'
            : 'flex min-h-12 items-center gap-3 rounded-xl bg-background px-3 py-2 font-bold'
          return (
            <li key={item.itemId}>
              {editorHref ? (
                <Link
                  href={`${editorHref}?${parameter}=${encodeURIComponent(item.itemId)}`}
                  prefetch={false}
                  className={classe}
                >
                  {corpo}
                </Link>
              ) : (
                <span className={classe}>{corpo}</span>
              )}
            </li>
          )
        })}
      </ul>
      {visible < items.length || cursor ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => void more()}
          className="min-h-11 w-fit font-bold underline"
        >
          {pending ? 'Carregando…' : 'Ver mais trabalhos'}
        </button>
      ) : null}
      {error ? <p role="status">{error}</p> : null}
      {!items.length && !cursor ? (
        <p>Ainda não há criações guardadas na conta nesta ferramenta.</p>
      ) : null}
    </div>
  )
}
