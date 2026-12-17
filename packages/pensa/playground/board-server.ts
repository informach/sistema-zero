import {
  PensaBoardSaveSchema,
  type PensaBoardView,
  pensaBoardPlanSummary,
  pensaFaiscaSummary,
} from '@sistemazero/core/pensa'
import type { PensaTransport } from '../src/core/types'
import { PensaApiError } from '../src/core/types'

/** Browser-only QA fixture. Production always goes through the authenticated Members repository. */
export function createBoardPlaygroundTransport(scope: string): PensaTransport {
  const key = `pensa-board-playground:${scope}`
  const read = () =>
    JSON.parse(localStorage.getItem(key) ?? '{}') as Record<
      string,
      { head: PensaBoardView; versions: PensaBoardView[]; requestId: string }
    >
  return {
    async request<T>(path: string, init?: Parameters<PensaTransport['request']>[1]): Promise<T> {
      const [, resource, id, action, revision] = path.split('/')
      if (resource !== 'boards') throw new PensaApiError('Rota não encontrada.', 404, 'NOT_FOUND')
      const rows = read(),
        row = id ? rows[id] : null
      if (init?.method === 'PUT' && id) {
        const input = PensaBoardSaveSchema.parse(init.body)
        if (row && row.requestId === input.requestId)
          return { board: row.head, conflict: false } as T
        if ((row?.head.revision ?? 0) !== input.baseRevision)
          return { board: row?.head, conflict: true } as T
        const head = {
          id,
          revision: (row?.head.revision ?? 0) + 1,
          document: input.document,
          updatedAt: new Date().toISOString(),
        }
        rows[id] = {
          head,
          versions: [head, ...(row?.versions ?? [])].slice(0, 20),
          requestId: input.requestId,
        }
        localStorage.setItem(key, JSON.stringify(rows))
        return { board: head, conflict: false } as T
      }
      if (init?.method === 'DELETE' && id) {
        delete rows[id]
        localStorage.setItem(key, JSON.stringify(rows))
        return { deleted: true } as T
      }
      if (action === 'help')
        return {
          suggestion: 'Que outra possibilidade você gostaria de comparar com esta ideia?',
        } as T
      if (!id)
        return Object.values(rows)
          .sort((a, b) => b.head.updatedAt.localeCompare(a.head.updatedAt))
          .map(({ head }) => ({
            id: head.id,
            title: head.document.title,
            revision: head.revision,
            updatedAt: head.updatedAt,
            // Os selos da Faísca, como o Members guarda (`pensa_boards.faisca`).
            faisca: pensaFaiscaSummary(head.document),
            // O resumo do plano e a contagem de cartões do Família, como o Members devolve.
            plan: pensaBoardPlanSummary(head.document.plan),
            cards: head.document.nodes.length,
          })) as T
      if (!row) throw new PensaApiError('Quadro não encontrado.', 404, 'NOT_FOUND')
      return (
        action === 'versions'
          ? revision
            ? row.versions.find((v) => v.revision === Number(revision))
            : row.versions.map((v) => ({
                id: v.id,
                revision: v.revision,
                updatedAt: v.updatedAt,
                title: v.document.title,
                nodeCount: v.document.nodes.length,
                linkCount: v.document.links.length,
              }))
          : row.head
      ) as T
    },
  }
}
