'use client'

import { type ApiError, apiSend } from '@sistemazero/member-shell/lib/api'
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'

/**
 * "Minha lista" (proposta Família 1.8, 04/12/2026): guarda ou tira um curso da lista PRIVADA da
 * pessoa (`PUT`/`DELETE /api/members/courses/:slug/saved`). Salvar não matricula nem libera nada.
 * Muda na hora e volta atrás se o servidor recusar, com a frase dele no leitor de tela e no título.
 */
export function SaveCourseButton({
  courseSlug,
  courseTitle,
  saved,
  onChange,
  className,
}: {
  courseSlug: string
  courseTitle: string
  saved: boolean
  onChange: (saved: boolean) => void
  className?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggle() {
    if (busy) return
    const next = !saved
    setBusy(true)
    setError(null)
    onChange(next)
    try {
      await apiSend(
        `/api/members/courses/${encodeURIComponent(courseSlug)}/saved`,
        next ? 'PUT' : 'DELETE',
      )
    } catch (caught) {
      onChange(!next)
      setError(
        (caught as Partial<ApiError>)?.message ??
          'Não foi possível atualizar a sua lista. Tente novamente.',
      )
    } finally {
      setBusy(false)
    }
  }

  const label = saved
    ? `Tirar ${courseTitle} da Minha lista`
    : `Guardar ${courseTitle} na Minha lista`
  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={label}
        title={error ?? label}
        disabled={busy}
        onClick={toggle}
        className={cn(
          'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-[0.85rem] font-bold shadow-sm transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--ring) disabled:opacity-80',
          saved
            ? 'bg-(--pen-acao) text-white hover:bg-(--pen-acao-hover)'
            : 'bg-card/95 text-foreground hover:bg-card',
          className,
        )}
      >
        {saved ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        <span aria-hidden>Minha lista</span>
      </button>
      <span role="status" className="sr-only">
        {error ?? ''}
      </span>
    </>
  )
}
