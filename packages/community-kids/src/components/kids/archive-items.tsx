'use client'

import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import Link from 'next/link'
import { useState } from 'react'
import { z } from 'zod'

const Page = z.object({
  items: z.array(
    z.union([
      z.object({
        itemId: z.string(),
        name: z.string(),
        deletedAt: z.string().nullable().optional(),
      }),
      z.object({ itemId: z.string(), deletedAt: z.string() }),
    ]),
  ),
  nextCursor: z.string().nullable().optional(),
  restarted: z.boolean().optional(),
})
type Item = { itemId: string; name: string }

export function ArchiveItems({
  initialItems,
  nextCursor,
  tool,
  viewerId,
  editorHref,
  parameter,
}: {
  initialItems: Item[]
  nextCursor?: string | null
  tool: string
  viewerId: string
  editorHref: string | null
  parameter: string
}) {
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
              'name' in item && !item.deletedAt ? [{ itemId: item.itemId, name: item.name }] : [],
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
      <ul className="space-y-2">
        {items.slice(0, visible).map((item) => (
          <li key={item.itemId}>
            {editorHref ? (
              <Link
                href={`${editorHref}?${parameter}=${encodeURIComponent(item.itemId)}`}
                prefetch={false}
                className="flex min-h-12 items-center rounded-xl bg-background px-4 py-2 font-bold"
              >
                {item.name}
              </Link>
            ) : (
              <span className="flex min-h-12 items-center rounded-xl bg-background px-4 py-2 font-bold">
                {item.name}
              </span>
            )}
          </li>
        ))}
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
