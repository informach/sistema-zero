'use client'

import { Skeleton } from '@sistemazero/ui/skeleton'
import Link from 'next/link'
import { CurriculumProgress } from '@/app/(app)/minha-familia/_components/parent-progress-parts'
import { useChildrenStats } from '@/app/(app)/minha-familia/_components/use-children-stats'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { ChildCreatorStepper } from '@/components/community/journey/creator'

/**
 * "Acompanhar o Theo" em Criar jogos (proposta Família 1.8): o mapa da Jornada da criança, o que
 * falta para a próxima conquista e o caminho para o progresso completo. Lê o mesmo acompanhamento
 * da área da família (`/api/familia/children-stats`, conferido pela guarda no servidor); o
 * progresso do adulto não entra aqui, e nada daqui conclui algo em nome da criança.
 */
export function ChildJourney({ child }: { child: { id: string; name: string } }) {
  const stats = useChildrenStats()
  const progressHref = childHref(child.id, 'progresso')
  if (stats.state === 'loading')
    return (
      <div aria-busy="true" className="flex flex-col gap-5">
        <span className="sr-only">Lendo a Jornada de {child.name}…</span>
        <Skeleton className="h-[14rem] w-full rounded-[1.2rem]" />
      </div>
    )
  const view =
    stats.state === 'ready'
      ? (stats.children.find((item) => item.profileId === child.id) ?? null)
      : null
  if (!view)
    return (
      <section role="status" className="sz-card flex flex-col items-start gap-3 p-6">
        <p className="m-0 text-muted-foreground">
          Não foi possível ler a Jornada de {child.name} agora. Tente de novo em instantes.
        </p>
        <Link
          href={progressHref}
          prefetch={false}
          className="sz-link inline-flex min-h-11 items-center"
        >
          Abrir o progresso de {child.name}
        </Link>
      </section>
    )
  const curriculum = view.journey.curriculum
  return (
    <section aria-labelledby="jornada-acompanhada" className="flex flex-col gap-5">
      <div className="sz-card flex flex-col gap-5 p-5 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="jornada-acompanhada" className="sz-h3">
            Jornada do Criador · {child.name}
          </h2>
          <Link
            href={progressHref}
            prefetch={false}
            className="sz-link inline-flex min-h-11 items-center"
          >
            Ver o progresso de {child.name}
          </Link>
        </div>
        {curriculum ? (
          <>
            <ChildCreatorStepper view={curriculum} name={child.name} />
            <CurriculumProgress view={curriculum} />
          </>
        ) : view.journey.mode === 'paused' ? (
          <p className="m-0 text-muted-foreground">
            A Jornada está pausada. As conquistas já registradas continuam preservadas.
          </p>
        ) : (
          <p className="m-0 text-muted-foreground">
            A Jornada de {child.name} ainda não abriu. Quando abrir, o mapa aparece aqui.
          </p>
        )}
      </div>
      <p className="m-0 text-[0.9rem] text-muted-foreground">
        Aqui você acompanha a Jornada de {child.name}. A sua continua em “Minha Jornada”, e uma não
        mexe na outra.
      </p>
    </section>
  )
}
