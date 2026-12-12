'use client'
import {
  ActivityAuthoringActivitiesPageSchema,
  type ActivityLibraryActivitySummary,
  type ActivityLibraryView,
} from '@sistemazero/core/activity-library'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'
import { useAuthoringPage } from '../../../use-authoring-page'

const idOf = (item: ActivityLibraryActivitySummary) => item.activityId
const newest = (a: ActivityLibraryActivitySummary, b: ActivityLibraryActivitySummary) =>
  a.draftVersion > b.draftVersion ? a : b
export function LibraryTryClient({ libraryId }: { libraryId: string }) {
  const [library, setLibrary] = useState<ActivityLibraryView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const activities = useAuthoringPage(
    libraryId,
    `/libraries/${libraryId}/activities`,
    ActivityAuthoringActivitiesPageSchema,
    idOf,
    newest,
  )
  useEffect(() => {
    let active = true
    activityRequest<ActivityLibraryView>(`/libraries/${libraryId}`)
      .then((v) => {
        if (active) setLibrary(v)
      })
      .catch((e) => {
        if (active) setError(activityErrorMessage(e))
      })
    return () => {
      active = false
    }
  }, [libraryId])
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-bold text-primary">Teste da equipe</p>
        <h1 className="mt-2 text-3xl font-bold">{library?.title ?? 'Atividades da biblioteca'}</h1>
        <p className="mt-3 text-muted-foreground">
          Abra uma atividade para experimentar os controles e conferir as respostas, sem publicar ou
          registrar progresso de aluno.
        </p>
      </div>
      <Link className={buttonVariants({ variant: 'outline' })} href="/admin/faixas/matriz">
        Voltar à matriz de trilhas
      </Link>
      {error || activities.error ? <p role="alert">{error ?? activities.error}</p> : null}
      {!activities.page ? (
        <p role="status">Carregando as atividades…</p>
      ) : (
        <ul className="divide-y rounded-2xl border border-border">
          {activities.page.items.map((item) => (
            <li
              key={item.activityId}
              className="flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold">{item.title}</p>
                <p className="text-sm text-muted-foreground">
                  Rascunho salvo · versão {item.draftVersion}
                </p>
              </div>
              <Link
                className={buttonVariants({ variant: 'outline' })}
                href={`/admin/bibliotecas/testar/${item.draftId}`}
              >
                Testar atividade
              </Link>
            </li>
          ))}
        </ul>
      )}
      {activities.page?.items.length === 0 ? (
        <p>Nenhuma atividade cadastrada nesta biblioteca.</p>
      ) : null}
      {activities.page?.hasMore ? (
        <Button
          variant="outline"
          disabled={activities.loading}
          onClick={() => void activities.more()}
        >
          {activities.loading ? 'Carregando…' : 'Ver mais atividades'}
        </Button>
      ) : null}
    </div>
  )
}
