import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import {
  emptyPensaBoard,
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
} from '@sistemazero/core/pensa'
import type { PensaTransport } from '@sistemazero/pensa'
import type { LessonDraftChannel, LessonDraftRemote, LessonDraftUpload } from './lesson-draft-cloud'
import { LessonDraftOutdatedError } from './lesson-draft-cloud'
import { decideLessonDraftSeed } from './lesson-draft-seed'
import type { PensaLessonStore, StoredPensaLesson } from './pensa-lesson-store'

export async function pensaDraftUpload(store: PensaLessonStore): Promise<LessonDraftUpload> {
  const row = await store.read()
  if (!row) throw Error('O quadro ainda não foi aberto.')
  return {
    document: row.board.document,
    name: row.board.document.title,
    kind: 'board',
    updatedAt: Date.parse(row.board.updatedAt),
    fingerprint: await pensaContentFingerprint(row.board.document),
    formatVersion: 1,
  }
}

async function replace(store: PensaLessonStore, document: unknown): Promise<StoredPensaLesson> {
  const checked = PensaBoardDocumentSchema.parse(document)
  const row = await store.read()
  if (!row) return store.seed(checked)
  const saved = await store.save({
    requestId: crypto.randomUUID(),
    baseRevision: row.board.revision,
    document: checked,
  })
  if (saved.conflict) throw Error('O quadro mudou em outra janela. Abra a atividade de novo.')
  const current = await store.read()
  if (!current) throw Error('O quadro não foi salvo.')
  return current
}

export async function preparePensaLessonDraft(input: {
  store: PensaLessonStore
  channel: LessonDraftChannel | null
  blockId: string
  initialBoard: PensaBoardDocument | null
  submission: { at: number; fingerprint: string | null } | null
  readSubmission(): Promise<unknown | null>
}) {
  const { store, channel, blockId } = input
  const local = await store.read()
  const localFingerprint = local ? await pensaContentFingerprint(local.board.document) : null
  let remote: LessonDraftRemote | null = null
  try {
    remote = (await channel?.peek(blockId)) ?? null
  } catch (error) {
    if (error instanceof LessonDraftOutdatedError) throw error
    const failure = error as { status?: number; code?: string } | null
    if (
      failure?.status === 401 ||
      failure?.status === 403 ||
      [
        'VIEWER_CHANGED',
        'VIEWER_MISMATCH',
        'SESSION_CHANGED',
        'SCHOOL_SESSION_REQUIRED',
        'CREATION_REOPEN_REQUIRED',
      ].includes(failure?.code ?? '')
    )
      throw error
    if (!local) throw Error('Não foi possível consultar o quadro da conta. Tente novamente.')
  }
  const decision = decideLessonDraftSeed({
    local: local ? { at: Date.parse(local.board.updatedAt), fingerprint: localFingerprint } : null,
    cloud: remote
      ? { at: remote.syncedAt, fingerprint: remote.fingerprint, revision: remote.revision }
      : null,
    mark: channel?.mark(blockId) ?? null,
    submission: input.submission,
    skewMs: remote ? remote.serverNow - Date.now() : 0,
  })
  if (decision.open === 'local' && local) {
    if (remote && decision.backupCloud) await store.backup(await remote.load())
    if (remote && decision.adoptRevision !== null)
      channel?.setMark(blockId, {
        revision: decision.adoptRevision,
        updatedAt: decision.upload
          ? (channel.mark(blockId)?.updatedAt ?? 0)
          : Date.parse(local.board.updatedAt),
      })
  } else if (decision.open === 'cloud' && remote) {
    if (decision.backupLocal && local) await store.backup(local.board.document)
    const next = await replace(store, await remote.load())
    channel?.setMark(blockId, {
      revision: remote.revision,
      updatedAt: Date.parse(next.board.updatedAt),
    })
  } else if (decision.open === 'submission') {
    const sent = await input.readSubmission()
    if (!sent) throw Error('Não foi possível abrir o quadro enviado. Tente novamente.')
    if (decision.backupLocal && local) await store.backup(local.board.document)
    await replace(store, sent)
  } else {
    await store.seed(input.initialBoard ?? emptyPensaBoard())
  }
  return { other: (await store.other()) !== null }
}

/** O editor confirma o disco; a pílula do host confirma a conta pelo canal canônico da aula. */
export function createPensaLessonTransport(input: {
  store: PensaLessonStore
  channel: LessonDraftChannel | null
  blockId: string
  readOnly: boolean
  onSaved?(): void
  onOther?(): void
}): PensaTransport & { queue(): void; swapOther(): Promise<boolean> } {
  const { store, channel, blockId } = input
  function queue() {
    if (input.readOnly) return
    channel?.enqueue(
      blockId,
      () => pensaDraftUpload(store),
      async (remote) => {
        await store.backup(await remote.load())
        input.onOther?.()
        return undefined
      },
    )
  }
  return {
    queue,
    async swapOther() {
      if (input.readOnly) return false
      const [current, other] = await Promise.all([store.read(), store.other()])
      if (!current || !other) return false
      await replace(store, other)
      await store.backup(current.board.document)
      queue()
      input.onSaved?.()
      return true
    },
    async request<T>(path: string, init?: Parameters<PensaTransport['request']>[1]): Promise<T> {
      const base = `/boards/${blockId}`
      const method = init?.method ?? 'GET'
      if (path === base && method === 'PUT') {
        if (input.readOnly) throw Error('Esta visualização permite somente consultar.')
        const { PensaBoardSaveSchema } = await import('@sistemazero/core/pensa')
        const result = await store.save(PensaBoardSaveSchema.parse(init?.body))
        if (!result.conflict) {
          queue()
          input.onSaved?.()
        }
        return result as T
      }
      if (method !== 'GET') throw Error('Operação indisponível nesta atividade.')
      const row = await store.read()
      if (!row) throw Error('Abra a atividade de novo para continuar.')
      if (path === base) return row.board as T
      if (path === `${base}/versions`)
        return row.history
          .slice()
          .reverse()
          .map((board) => ({
            id: board.id,
            revision: board.revision,
            title: board.document.title,
            updatedAt: board.updatedAt,
            nodeCount: board.document.nodes.length,
            linkCount: board.document.links.length,
          })) as T
      const prefix = `${base}/versions/`
      if (path.startsWith(prefix)) {
        const revision = Number(path.slice(prefix.length))
        const board = row.history.find((item) => item.revision === revision)
        if (board) return board as T
      }
      throw Error('Este recurso não pertence ao quadro da atividade.')
    },
  }
}
