import 'server-only'
import { creationStorageKey } from '@sistemazero/core/creations'
import { PintaLessonDraftTicketSchema } from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { creationSourceRetryHeaders, upstreamRetryAfter } from '../server/creation-source-migrating'
import {
  CurrentOwnedLessonClientError,
  CurrentOwnedLessonUnavailableError,
} from '../server/current-owned-lesson-creations-client'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { PintaCausalStorage } from '../server/pinta-causal-proof'
import { sealPintaLessonDraft } from '../server/pinta-lesson-seal'
import { r2CreateObjectUgc, r2GetObjectUgc } from '../server/r2'
import type { SessionModule } from '../server/session'
import type { CurrentOwnedLessonAccess } from './current-owned-lesson-creations'

type Gateway = {
  gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>
  gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse>
}
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
export function createPintaLessonDraftCommit(deps: {
  session: Pick<SessionModule, 'getSession' | 'audience'>
  gateway: Gateway
  storage?: PintaCausalStorage
  currentOwnedLesson?: CurrentOwnedLessonAccess
}) {
  const storage = deps.storage ?? { open: r2GetObjectUgc, create: r2CreateObjectUgc }
  return async (
    request: Request,
    blockId: string,
    revision: number,
    cleanup: (keys: string[]) => void,
  ) => {
    // Virada, lote V1: o 503 da fonte pausada leva o `retry-after` do members.
    const respond = (status: number, body: unknown, retryAfter?: string) =>
      NextResponse.json(body, {
        status,
        headers: {
          'Cache-Control': 'private, no-store',
          ...creationSourceRetryHeaders({ status, body, retryAfter }),
        },
      })
    const error = (status: number, code: string, message: string) =>
      respond(status, { error: { code, message } })
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
    const owned = <T>(op: () => Promise<T>) => awaitWithSignal(op, signal)
    const validResult = (
      raw: unknown,
    ): raw is { item: Record<string, unknown>; releasedStorageKeys?: unknown } =>
      record(raw) &&
      record(raw.item) &&
      raw.item.tool === 'lesson-pinta' &&
      raw.item.itemId === blockId &&
      raw.item.revision === revision &&
      raw.item.formatVersion === 8
    try {
      const native =
        deps.session.audience === 'adult'
          ? await owned(() => {
              if (!deps.currentOwnedLesson) throw new CurrentOwnedLessonUnavailableError()
              return deps.currentOwnedLesson(request)
            })
          : null
      const user = native?.user ?? (await owned(() => deps.session.getSession()))
      if (!user) return error(401, 'UNAUTHORIZED', 'Sessão expirada.')
      if (user.status !== 'active' || isReadonlyImpersonation(user))
        return error(403, 'FORBIDDEN', 'Esta sessão não pode guardar desenhos.')
      if (request.headers.get('x-sz-viewer') !== user.id)
        return error(409, 'VIEWER_MISMATCH', 'O perfil mudou. Abra a página de novo.')
      if (!z.uuid().safeParse(blockId).success || !Number.isSafeInteger(revision) || revision < 1)
        return error(400, 'VALIDATION_ERROR', 'Atividade inválida.')
      const subjectKind = user.activeProfile ? 'learner_profile' : 'adult_account'
      if (!native && subjectKind !== 'learner_profile')
        return error(
          403,
          'OWN_REGULAR_SESSION_REQUIRED',
          'Use a própria sessão adulta para este rascunho.',
        )
      const actor = {
        userId: user.id,
        accountId: user.activeProfile?.accountId ?? user.id,
        subjectKind,
        privileged: ['admin', 'staff', 'superadmin'].includes(user.role),
      }
      const currentPreparation = native
        ? await native.client.pintaSealPrepare({ tool: 'lesson-pinta', itemId: blockId, revision })
        : null
      const owner = currentPreparation?.owner ?? {
        userId: user.id,
        accountId: actor.accountId,
        audience: deps.session.audience,
      }
      const prepared = currentPreparation
        ? { status: 200, body: currentPreparation.value }
        : await owned(() =>
            deps.gateway.gatewayFetch(
              `/members/creations/lesson-pinta/${blockId}/lesson-seal-prepare`,
              {
                method: 'POST',
                body: { revision },
                query: { audience: deps.session.audience },
                signal,
              },
            ),
          )
      if (prepared.status !== 200)
        return respond(prepared.status, prepared.body, upstreamRetryAfter(prepared))
      if (!record(prepared.body)) throw Error('Invalid seal plan')
      if (prepared.body.completed === true) {
        if (!validResult(prepared.body.result)) throw Error('Invalid saved receipt')
        return respond(200, { item: prepared.body.result.item })
      }
      if (prepared.body.completed !== false) throw Error('Invalid seal plan')
      const parsed = PintaLessonDraftTicketSchema.safeParse(prepared.body.ticket)
      if (
        !parsed.success ||
        parsed.data.userId !== owner.userId ||
        parsed.data.accountId !== owner.accountId ||
        parsed.data.audience !== owner.audience ||
        parsed.data.blockId !== blockId ||
        parsed.data.revision !== revision
      )
        throw Error('Invalid seal owner')
      currentPreparation?.assertCurrent()
      const proof = await owned(() => sealPintaLessonDraft(storage, parsed.data, signal))
      const currentCommit = native
        ? await native.client.pintaSealConfirm({ tool: 'lesson-pinta', itemId: blockId, proof })
        : null
      const committed = currentCommit
        ? { status: 200, body: currentCommit.value }
        : await owned(() =>
            deps.gateway.gatewayFetchHmac(
              `/members/internal/creations/lesson-pinta/${blockId}/lesson-seal-commit`,
              {
                method: 'POST',
                body: { actor, proof },
                signal,
              },
            ),
          )
      if (committed.status !== 200)
        return respond(committed.status, committed.body, upstreamRetryAfter(committed))
      if (!validResult(committed.body)) throw Error('Invalid saved receipt')
      // Only a confirmed commit releases the temporary PUT; uncertain outcomes retain every blob.
      const stage = creationStorageKey(
        owner.userId,
        'lesson-pinta',
        blockId,
        revision,
        owner.audience,
      )
      const prefix = stage.slice(0, stage.lastIndexOf('/') + 1)
      const released = Array.isArray(committed.body.releasedStorageKeys)
        ? committed.body.releasedStorageKeys
        : []
      cleanup([
        stage,
        ...released.filter((key: unknown): key is string => {
          if (typeof key !== 'string' || !key.startsWith(prefix)) return false
          const tail = key.slice(prefix.length)
          const match = /^([1-9][0-9]*)(?:[.]pinta-lesson)?[.]json[.]gz$/.exec(tail)
          return !!match && Number.isSafeInteger(Number(match[1])) && Number(match[1]) < revision
        }),
      ])
      return respond(200, { item: committed.body.item })
    } catch (cause) {
      if (request.signal.aborted)
        return error(499, 'REQUEST_CANCELLED', 'O salvamento foi cancelado.')
      if (cause instanceof CurrentOwnedLessonClientError)
        return error(cause.status, cause.code, cause.message)
      return error(
        503,
        'PINTA_LESSON_SAVE_FAILED',
        'Não foi possível confirmar o desenho na conta. Sua edição continua neste aparelho; tente novamente.',
      )
    }
  }
}
