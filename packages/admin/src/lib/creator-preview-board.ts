import {
  PensaBoardHistorySchema,
  PensaBoardListSchema,
  PensaBoardSaveSchema,
  type PensaBoardView,
  PensaBoardViewSchema,
} from '@sistemazero/core/pensa'

/** A separate, disposable transport. It has no fetch, identity, storage or AI adapter. */
export function createPreviewBoardTransport(seed?: { id: string; document: unknown }) {
  const boards = new Map<string, PensaBoardView[]>()
  if (seed)
    boards.set(seed.id, [
      PensaBoardViewSchema.parse({
        id: seed.id,
        document: structuredClone(seed.document),
        revision: 1,
        updatedAt: new Date().toISOString(),
      }),
    ])
  const requests = new Map<string, unknown>()
  return {
    async request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
      const method = init?.method ?? 'GET'
      const [, resource, id, versions, revision] = path.split('/')
      if (resource !== 'boards') throw new Error('Recurso indisponível na prévia.')
      let result: unknown
      if (!id && method === 'GET') {
        result = PensaBoardListSchema.parse(
          [...boards.values()].flatMap((rows) => {
            const board = rows.at(-1)
            return board
              ? [
                  {
                    id: board.id,
                    title: board.document.title,
                    revision: board.revision,
                    updatedAt: board.updatedAt,
                  },
                ]
              : []
          }),
        )
      } else if (id && method === 'PUT' && !versions) {
        const input = PensaBoardSaveSchema.parse(init?.body)
        const requestKey = `${id}:${input.requestId}`
        if (requests.has(requestKey)) return structuredClone(requests.get(requestKey)) as T
        const rows = boards.get(id) ?? []
        const current = rows.at(-1)
        if ((current?.revision ?? 0) !== input.baseRevision) {
          if (!current) throw new Error('Revisão ausente.')
          result = { conflict: true, board: current }
        } else {
          const board = PensaBoardViewSchema.parse({
            id,
            revision: input.baseRevision + 1,
            updatedAt: new Date().toISOString(),
            document: input.document,
          })
          boards.set(id, [...rows, board])
          result = { conflict: false, board }
        }
        requests.set(requestKey, structuredClone(result))
      } else if (id && method === 'DELETE' && !versions) {
        boards.delete(id)
        result = { ok: true }
      } else if (id && method === 'GET') {
        const rows = boards.get(id) ?? []
        if (versions === 'versions' && !revision) {
          result = PensaBoardHistorySchema.parse(
            rows
              .slice(-20)
              .reverse()
              .map((board) => ({
                id,
                revision: board.revision,
                updatedAt: board.updatedAt,
                title: board.document.title,
                nodeCount: board.document.nodes.length,
                linkCount: board.document.links.length,
              })),
          )
        } else {
          const board = revision
            ? rows.find((row) => row.revision === Number(revision))
            : rows.at(-1)
          if (!board) throw new Error('Quadro não encontrado nesta prévia.')
          result = board
        }
      } else throw new Error('Ação indisponível na prévia.')
      return structuredClone(result) as T
    },
  }
}
