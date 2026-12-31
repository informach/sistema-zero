'use client'

import { type ApiError, apiSend } from '@sistemazero/member-shell/lib/api'
import { Bookmark, Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { useInterativo } from '@/lib/use-interativo'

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
  variant = 'pilula',
}: {
  courseSlug: string
  courseTitle: string
  saved: boolean
  onChange: (saved: boolean) => void
  className?: string
  /**
   * `marcador`: só o marcador, no pé da capa (Mesa da família, lote 4, prancha Aprender: "Salve um
   * curso pelo marcador do cartão"). Cheio quando o curso está na lista. `cabecalho`: o botão
   * contornado do cabeçalho marinho do curso ("Na minha lista", prancha Curso). `capa`: o marcador
   * num círculo claro, por cima do canto da capa ("Cursos para você"). O padrão é a pílula.
   */
  variant?: 'pilula' | 'marcador' | 'cabecalho' | 'capa'
}) {
  const pronto = useInterativo()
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
  if (variant === 'cabecalho')
    return (
      <>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={pronto ? label : 'Carregando sua lista…'}
          aria-busy={!pronto || busy}
          title={error ?? undefined}
          disabled={!pronto || busy}
          onClick={toggle}
          className={cn(
            'sz-btn-outline border-(--texto-claro-2) bg-transparent text-(--texto-claro) hover:bg-(--topo-vidro)',
            className,
          )}
        >
          <Bookmark className={cn(saved && 'fill-current')} aria-hidden />
          <span aria-hidden>{saved ? 'Na minha lista' : 'Guardar na minha lista'}</span>
        </button>
        <span role="status" className="sr-only">
          {error ?? ''}
        </span>
      </>
    )
  if (variant === 'marcador' || variant === 'capa')
    return (
      <>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={pronto ? label : 'Carregando sua lista…'}
          aria-busy={!pronto || busy}
          title={error ?? label}
          disabled={!pronto || busy}
          onClick={toggle}
          className={cn(
            'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--ring) disabled:opacity-50',
            variant === 'capa'
              ? 'bg-(--pen-cartao) text-(--topo) shadow-md hover:bg-(--chao-2)'
              : cn('hover:bg-muted', saved ? 'text-(--link)' : 'text-muted-foreground'),
            className,
          )}
        >
          <Bookmark className={cn('size-5', saved && 'fill-current')} aria-hidden />
        </button>
        <span role="status" className="sr-only">
          {error ?? ''}
        </span>
      </>
    )
  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={pronto ? label : 'Carregando sua lista…'}
        aria-busy={!pronto || busy}
        title={error ?? label}
        disabled={!pronto || busy}
        onClick={toggle}
        className={cn(
          'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-[0.85rem] font-bold shadow-sm transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--ring) disabled:opacity-50',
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
