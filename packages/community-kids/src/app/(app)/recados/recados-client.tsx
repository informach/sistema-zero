'use client'

import { ChevronRight, Mail, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, useState } from 'react'
import { corDa } from '@/components/kids/faisca/faisca-parts'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'
import { KidsMascot } from '@/components/kids/mascot'
import { apiGet } from '@/lib/api'
import { type BandVisual, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import type { TeacherThreadContext, TeacherThreadSummaryView } from '@/lib/types'

const CONTEXT_LABEL: Record<TeacherThreadContext, string> = {
  lesson_section: 'Dúvida na aula',
  studio_submission: 'Seu projeto',
  mural_publication: 'Seu jogo no Mural',
  general: 'Recado',
  pinta_recovery: 'Ajuda do Pinta',
  workshop_occurrence: 'Oficina ao vivo',
}

/**
 * Lista das conversas com o professor (mais recente primeiro; "NOVO" no não-lido).
 * O cabeçalho da página mora na `page.tsx`, junto com as faixas — aqui fica só a
 * lista, que é a parte que precisa de estado.
 */
export function RecadosClient({
  initialThreads,
  initialNextCursor,
  visual = null,
}: {
  initialThreads: TeacherThreadSummaryView[]
  initialNextCursor: string | null
  /** A faixa da proposta visual: a lista em cartões `fx-*` (redesenho por faixa, 11/12/2026). */
  visual?: BandVisual | null
}) {
  const tam = tamanhoFx(visual) ? `fx-botao--${tamanhoFx(visual)}` : ''
  const [threads, setThreads] = useState(initialThreads)
  const [nextCursor, setNextCursor] = useState(initialNextCursor)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadMore = async () => {
    if (nextCursor === null || loadingMore) return
    setLoadingMore(true)
    setError(null)
    try {
      const page = await apiGet<{ threads: TeacherThreadSummaryView[]; nextCursor: string | null }>(
        `/api/members/teacher-threads?before=${encodeURIComponent(nextCursor)}`,
      )
      setThreads((current) => [
        ...current,
        ...page.threads.filter((item) => !current.some((thread) => thread.id === item.id)),
      ])
      setNextCursor(page.nextCursor)
    } catch {
      setError('Não consegui carregar mais recados. Tente de novo.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="w-full">
      {threads.length === 0 && visual ? (
        <section className="fx-carta-plana flex flex-wrap items-center gap-5 p-6">
          <KidsMascot expression="happy" className="size-24 shrink-0" />
          <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
            <p className="sz-display text-3xl">Tudo tranquilo por aqui</p>
            <p className="font-bold text-(--sz-ink-muted) text-lg">
              {visual === 'faisca'
                ? 'Quando a equipe falar com você, aparece aqui.'
                : 'Continue criando. Quando a equipe quiser te falar alguma coisa, o recado aparece aqui.'}
            </p>
          </div>
          <Link
            href="/criar"
            prefetch={false}
            className={cn('fx-botao', tam)}
            style={corDa('criar')}
          >
            <Sparkles className="size-5" aria-hidden />
            Continuar criando
          </Link>
        </section>
      ) : threads.length === 0 ? (
        <KidsEmptyState
          icon={Mail}
          title="Tudo tranquilo por aqui"
          description="Continue criando e enviando seus projetos. Se a equipe quiser te falar alguma coisa, o recado aparece aqui."
          action={
            <Link
              href="/criar"
              prefetch={false}
              className="sz-btn-gradient h-[3.125rem] gap-2.5 px-6 text-base"
            >
              <Sparkles className="size-[1.125rem]" aria-hidden />
              Continuar criando
            </Link>
          }
        />
      ) : visual ? (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                prefetch={false}
                href={`/recados/${t.id}`}
                className={cn(
                  'fx-carta flex items-center gap-4 p-4 md:p-5',
                  t.unread &&
                    'shadow-[0_0_0_3px_var(--sz-action),0_5px_0_3px_var(--sz-action-step)]',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'fx-ladrilho shrink-0',
                    visual === 'explorador' && 'fx-ladrilho--ex',
                    visual === 'construtor' && 'fx-ladrilho--co',
                    visual === 'inventor' && 'fx-ladrilho--in',
                  )}
                  style={{ '--fx-cor': '#2a3656' } as CSSProperties}
                >
                  <Mail className={visual === 'faisca' ? 'size-7' : 'size-6'} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-(--sz-ground-alt) px-3 py-1 font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
                      {CONTEXT_LABEL[t.contextType]}
                    </span>
                    {t.unread ? (
                      <span className="rounded-full bg-(--sz-hot) px-3 py-1 font-black text-(--sz-hot-fg) text-xs uppercase tracking-[0.06em]">
                        Novo
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 block truncate font-black',
                      visual === 'faisca' ? 'text-2xl' : 'text-xl',
                    )}
                  >
                    {t.title ?? 'Conversa com a equipe'}
                  </span>
                  {t.lastMessagePreview ? (
                    <span className="mt-0.5 block truncate font-bold text-(--sz-ink-muted)">
                      {t.lastMessageRole === 'student' ? 'Você: ' : 'A equipe: '}
                      {t.lastMessagePreview}
                    </span>
                  ) : null}
                </span>
                <ChevronRight className="size-6 shrink-0" strokeWidth={3} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-3">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                prefetch={false}
                href={`/recados/${t.id}`}
                className="kids-carta kid-pop flex items-center gap-4 rounded-[1.25rem] p-5 transition-shadow hover:ring-2 hover:ring-primary"
              >
                {/* O ladrilho âmbar é a cor da porta dos Recados na Comunidade: a
                    criança chega aqui por ela e reconhece o lugar. */}
                <span
                  aria-hidden="true"
                  className="grid size-12 shrink-0 place-items-center rounded-[0.75rem] bg-(--tool-pensa) text-(--tool-pensa-fg)"
                >
                  <Mail className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    {/* Rótulo, e não ação: tinta sobre o céu. O azul de ação dava 4,27:1 no
                        céu do Pen (4,08 no Pink); a cor de ação fica para o "NOVO". */}
                    <span className="rounded-full bg-(--band-ceu) px-2.5 py-0.5 font-bold text-foreground text-xs">
                      {CONTEXT_LABEL[t.contextType]}
                    </span>
                    {t.unread ? (
                      <span className="kids-marca rounded-full px-2.5 py-0.5 font-bold text-xs">
                        NOVO
                      </span>
                    ) : null}
                  </span>
                  <span className="sz-display mt-1.5 block truncate text-lg">
                    {t.title ?? 'Conversa com a equipe'}
                  </span>
                  {t.lastMessagePreview ? (
                    <span className="mt-0.5 block truncate font-medium text-muted-foreground text-sm">
                      {t.lastMessageRole === 'student' ? 'Você: ' : ''}
                      {t.lastMessagePreview}
                    </span>
                  ) : null}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {error ? <p className="mt-3 font-semibold text-destructive text-sm">{error}</p> : null}
      {nextCursor !== null ? (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className={
            visual
              ? cn('fx-botao fx-botao--branco mt-5 disabled:opacity-50', tam)
              : 'sz-btn-gradient sz-btn-contorno mt-5 disabled:opacity-50'
          }
        >
          {loadingMore ? 'Carregando…' : 'Ver mais recados'}
        </button>
      ) : null}
    </div>
  )
}
