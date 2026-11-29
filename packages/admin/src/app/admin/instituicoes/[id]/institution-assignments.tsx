'use client'

import {
  ASSIGNMENT_ADMIN_EMPTY_MESSAGE,
  ASSIGNMENT_ADMIN_FOOTNOTE,
  ASSIGNMENT_PHASE_LABELS,
  ASSIGNMENT_PHASES,
  assignmentAdminRowText,
  type InstitutionAssignmentsAdminView,
} from '@sistemazero/core/institutions'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/admin/empty-state'
import { apiGet } from '@/lib/api'
import { assignmentsTotal } from '@/lib/institutions'

/**
 * As tarefas da escola e os planos combinados da clínica e do projeto (Famílias e Escolas, lote 18;
 * contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 10 e 12.2). Só leitura e
 * só a lista: a contagem por fase e uma linha por tarefa ou plano, sem nomes de crianças, sem o
 * objetivo do plano e sem fatos (regra adotada 86). A linha, o vazio e o rodapé saem do core. As
 * telas de quem passa a tarefa ou combina o plano são dos Lotes 19, 24 e 25.
 */
export function InstitutionAssignments({ institutionId }: { institutionId: string }) {
  const [view, setView] = useState<InstitutionAssignmentsAdminView | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setView(
        await apiGet<InstitutionAssignmentsAdminView>(
          `/api/admin/institutions/${institutionId}/assignments`,
        ),
      )
    } catch {
      setFailed(true)
    }
  }, [institutionId])

  useEffect(() => {
    void load()
  }, [load])

  const total = view ? assignmentsTotal(view.counts) : 0
  const phases = view ? ASSIGNMENT_PHASES.filter((phase) => view.counts[phase] > 0) : []

  return (
    <section aria-labelledby="inst-tarefas" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-tarefas" className="font-semibold text-lg">
          Tarefas e planos
        </h2>
        <p className="text-muted-foreground text-sm">
          As tarefas da escola e os planos combinados da clínica e do projeto, montados com os
          conjuntos de aulas.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {failed ? (
            <LoadError what="as tarefas e os planos" onRetry={() => void load()} />
          ) : view === null ? (
            <div className="flex justify-center p-4">
              <Spinner />
            </div>
          ) : (
            <>
              {view.items.length === 0 && total === 0 ? (
                <p className="text-muted-foreground text-sm" data-testid="tarefas-vazio">
                  {ASSIGNMENT_ADMIN_EMPTY_MESSAGE}
                </p>
              ) : (
                <>
                  <ul
                    className="flex flex-wrap gap-x-4 gap-y-1 text-sm"
                    aria-label="Quantas em cada fase"
                    data-testid="tarefas-fases"
                  >
                    {phases.map((phase) => (
                      <li key={phase}>
                        {ASSIGNMENT_PHASE_LABELS[phase]}:{' '}
                        <span className="font-semibold tabular-nums">{view.counts[phase]}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="divide-y rounded-xl border text-sm" data-testid="tarefas-lista">
                    {view.items.map((item) => (
                      <li key={item.id} className="px-3 py-2">
                        {assignmentAdminRowText(item)}
                      </li>
                    ))}
                  </ul>
                  {total > view.items.length ? (
                    <p className="text-muted-foreground text-xs" data-testid="tarefas-recorte">
                      Mostrando {view.items.length} de {total}, do mais novo para o mais antigo.
                    </p>
                  ) : null}
                </>
              )}
              <p className="text-muted-foreground text-sm" data-testid="tarefas-rodape">
                {ASSIGNMENT_ADMIN_FOOTNOTE}
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
