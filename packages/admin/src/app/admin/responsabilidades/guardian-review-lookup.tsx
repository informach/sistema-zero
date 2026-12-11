'use client'

import type { GuardianReviewLookupPage } from '@sistemazero/core/family-identity/guardian-review'
import { GuardianReviewLookupPageSchema } from '@sistemazero/core/family-identity/guardian-review'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { useId, useState } from 'react'
import { useGuardianReviewRead } from './use-guardian-review-read'

export type GuardianReviewChoice = GuardianReviewLookupPage['items'][number]

export function GuardianReviewLookup({
  kind,
  documentSessionId,
  selected,
  onSelect,
  disabled,
}: {
  kind: 'profile' | 'person'
  documentSessionId: string
  selected: GuardianReviewChoice | null
  onSelect: (choice: GuardianReviewChoice | null) => void
  disabled: boolean
}) {
  const [draft, setDraft] = useState(''),
    [query, setQuery] = useState<string | null>(null),
    [after, setAfter] = useState<string | null>(null),
    [previous, setPrevious] = useState<(string | null)[]>([]),
    id = useId(),
    params = new URLSearchParams({
      kind,
      q: query ?? '',
      limit: '25',
      ...(after ? { after } : {}),
    }),
    { load, reload } = useGuardianReviewRead(
      query ? `/api/guardian-review-cases/lookup?${params}` : null,
      GuardianReviewLookupPageSchema,
      documentSessionId,
    ),
    title = kind === 'profile' ? 'Perfil a analisar' : 'Pessoa cujo vínculo será analisado',
    page =
      load.state === 'ready' && load.data.kind === kind && load.data.q === query ? load.data : null
  return (
    <div className="min-w-0 space-y-3">
      <form
        className="flex flex-wrap items-end gap-2"
        role="search"
        aria-label={title}
        onSubmit={(event) => {
          event.preventDefault()
          const text = draft.trim()
          if (text.length === 0 || disabled) return
          setAfter(null)
          setPrevious([])
          if (query === text) void reload()
          else setQuery(text)
        }}
      >
        <label className="min-w-0 flex-1 space-y-1 text-sm font-semibold" htmlFor={id}>
          <span className="block">{title}</span>
          <Input
            id={id}
            value={draft}
            minLength={1}
            maxLength={120}
            disabled={disabled}
            placeholder={kind === 'profile' ? 'Nome do perfil' : 'Nome ou e-mail da pessoa'}
            onChange={(event) => {
              setDraft(event.target.value)
              setQuery(null)
              onSelect(null)
            }}
          />
        </label>
        <Button type="submit" variant="outline" disabled={disabled || draft.trim().length === 0}>
          Buscar
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        Nomes com até duas letras precisam ser informados por inteiro.
        {kind === 'person' ? ' Você também pode buscar pelo e-mail.' : ''}
      </p>
      {load.state === 'loading' ? (
        <p role="status" className="text-sm">
          Buscando…
        </p>
      ) : null}
      {load.state === 'error' && query ? (
        <p role="alert" className="text-sm">
          {load.message}
        </p>
      ) : null}
      {page ? (
        <>
          {page.items.length === 0 ? (
            <p className="text-sm">Nenhum resultado para esta busca.</p>
          ) : (
            <ul className="space-y-2" aria-label={`Resultados: ${title}`}>
              {page.items.map((item) => (
                <li key={item.id}>
                  <Button
                    variant="outline"
                    aria-pressed={selected?.id === item.id}
                    className="h-auto min-h-11 w-full min-w-0 justify-start whitespace-normal p-3 text-left"
                    disabled={disabled}
                    onClick={() => onSelect(item)}
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      <span className="block font-semibold">{item.label}</span>
                      <span className="block text-sm text-muted-foreground">{item.hint}</span>
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={disabled || previous.length === 0}
              onClick={() => {
                setAfter(previous.at(-1) ?? null)
                setPrevious((values) => values.slice(0, -1))
              }}
            >
              Resultados anteriores
            </Button>
            <Button
              variant="outline"
              disabled={disabled || page.nextCursor === null}
              onClick={() => {
                setPrevious((values) => [...values, after])
                setAfter(page.nextCursor)
              }}
            >
              Mais resultados
            </Button>
          </div>
        </>
      ) : null}
      {selected ? (
        <p className="text-sm [overflow-wrap:anywhere]">
          Selecionado: <strong>{selected.label}</strong>
        </p>
      ) : null}
    </div>
  )
}
