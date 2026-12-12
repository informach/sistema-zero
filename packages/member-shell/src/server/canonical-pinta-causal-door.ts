import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import 'server-only'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  FreeToolAccessReadReceiptSchema,
  type FreeToolSelection,
} from '@sistemazero/core/creations/free-tool-access'
import {
  type LearningDeliveryActor,
  type LearningStorageIdentity,
  learningDeliverySubject,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import { isPrivilegedRole } from '../lib/studio-tier'
import type { SessionUser } from '../lib/types'
import type { PintaCausalDoor, PintaCausalStorageAccess } from '../routes/pinta-causal'
import { captureFreeToolAccessRead } from './free-tool-access-read'
import type { GatewayModule, GatewayResponse } from './gateway'
import { learningDeliveryRequestSelection } from './learning-delivery-request'
import { readLearningDeliveryRequest } from './learning-delivery-session'
import { PintaCausalActorSchema } from './pinta-causal-protocol'
import type { SessionModule } from './session'

/** As rotas cujo corpo leva o catálogo ao lado do pedido (o resto o leva dentro do pedido). */
const SIDE_CATALOG = new Set(['units/reserve', 'units/attest', 'backfill/attest'])

/** A operação que o Members qualificou em cada rota (`CanonicalPintaCausalService`). */
function operationOf(path: string, payload: unknown): FreeToolSelection['operation'] {
  if (path === 'units/reserve') {
    const members = (payload as { members?: Array<{ action?: unknown }> } | null)?.members ?? []
    return members.some((member) => member.action === 'put') ? 'reserve' : 'remove_own'
  }
  if (
    path === 'units/attest' ||
    path === 'units/commit' ||
    path === 'units/abort' ||
    path === 'backfill/attest'
  )
    return 'confirm_accepted'
  return 'read_own'
}

/**
 * O endereço V1 de um objeto canônico deste sujeito: as regras do protocolo causal (o ponteiro, a
 * prova dos arquivos) conferem os endereços de sempre, e o armazenamento projeta de volta.
 */
function logicalKey(identity: LearningStorageIdentity, key: unknown): string {
  const prefix = `subject-creations/v1/${identity.kind}/`
  if (typeof key !== 'string' || !key.startsWith(prefix))
    throw new Error('Endereço fora do sujeito.')
  const logical = key.slice(prefix.length)
  if (canonicalCreationObjectKey(identity, logical) !== key)
    throw new Error('Endereço fora do sujeito.')
  return logical
}

/** Só os campos que levam um endereço do R2 nas respostas causais. */
function withLogicalKeys(identity: LearningStorageIdentity, value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  const body = { ...(value as Record<string, unknown>) }
  if ('storageRef' in body) body.storageRef = logicalKey(identity, body.storageRef)
  if (typeof body.baseStorageRef === 'string')
    body.baseStorageRef = logicalKey(identity, body.baseStorageRef)
  const archive = body.archive
  if (archive && typeof archive === 'object' && 'storageRef' in archive)
    body.archive = {
      ...(archive as Record<string, unknown>),
      storageRef: logicalKey(identity, (archive as { storageRef: unknown }).storageRef),
    }
  return body
}

/**
 * Virada, lote V6: a porta canônica das rotas causais do Pinta. A sessão de agora com a prova da
 * página (como o BFF da V5), o grafo canônico do sujeito em
 * `/members/internal/free-creations/{learner,adult}/pinta/*` e os endereços projetados pelo
 * sujeito que o Members atestou em cada resposta (o recibo privado). Escura antes da V7: o Members
 * recusa fora de `canonical`.
 */
export function createCanonicalPintaCausalDoor(deps: {
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
  refresh: Pick<GatewayModule, 'refreshSession'>
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>
  storage: PintaCausalStorageAccess
  clock?: () => number
  monotonic?: () => number
}): PintaCausalDoor {
  const clock = deps.clock ?? Date.now,
    monotonic = deps.monotonic ?? (() => performance.now())
  return {
    async authorize(req, write) {
      const selection = learningDeliveryRequestSelection(req)
      if (selection.state === 'denied')
        return { status: selection.status, reason: 'invalid-request' }
      // Revisão: como no V1, a sessão de suporte (`act`, só leitura) lê o grafo e nunca grava.
      let session: SessionUser | null
      try {
        session = await deps.session.getSession()
      } catch {
        return { status: 503, reason: 'unavailable' }
      }
      const support = Boolean(session?.act)
      if (support && (write || selection.profileId !== null))
        return { status: 403, reason: 'impersonation-readonly' }
      let user: SessionUser, delivery: LearningDeliveryActor
      if (support && session) {
        // A leitura do suporte usa a identidade do aluno da sessão (sem o `act`), como a porta V1.
        const { act: _act, ...learner } = session
        const actorOf = learningDeliveryActor(learner)
        if (!actorOf || session.status !== 'active') return { status: 403, reason: 'forbidden' }
        user = learner
        delivery = actorOf
      } else {
        let current: Awaited<ReturnType<typeof readLearningDeliveryRequest>>
        try {
          current = await readLearningDeliveryRequest(deps.session, deps.refresh, req)
        } catch {
          return { status: 503, reason: 'unavailable' }
        }
        if (current.state === 'denied')
          return {
            status: current.status,
            reason:
              current.status === 401
                ? 'unauthenticated'
                : current.status === 409
                  ? 'viewer-mismatch'
                  : current.status === 503
                    ? 'unavailable'
                    : current.status === 400
                      ? 'invalid-request'
                      : 'forbidden',
          }
        user = current.user
        delivery = current.actor
      }
      // Estreita pelo `kind` em cada leitura: um booleano guardado antes não estreita o `let`.
      const learner = delivery.kind === 'learner_profile',
        physical = learningDeliverySubject(delivery),
        sessionId =
          delivery.kind === 'learner_profile' ? delivery.actor.sessionId : delivery.sessionId,
        subjectId = physical.kind === 'learner_profile' ? physical.profileId : physical.accountId,
        accountId =
          delivery.kind === 'learner_profile' ? delivery.actor.userId : delivery.accountId,
        catalogAudience = learner ? ('kids' as const) : ('adult' as const)
      if (
        req.headers.get('x-sz-session') !== sessionId ||
        req.headers.get('x-sz-viewer') !== user.id
      )
        return { status: 409, reason: 'viewer-mismatch' }
      const actor = PintaCausalActorSchema.safeParse({
        userId: subjectId,
        accountId,
        // Artifact coordinates remain physical; catalogAudience is the current presentation.
        audience: physical.kind === 'learner_profile' ? 'kids' : 'adult',
        ...(isPrivilegedRole(user.role) ? { privileged: true } : {}),
      })
      if (!actor.success) return { status: 401, reason: 'unauthenticated' }
      let subject: LearningStorageIdentity | null = null
      const project = (key: string) => {
        if (!subject) throw new Error('O sujeito ainda não foi atestado.')
        return canonicalCreationObjectKey(subject, key)
      }
      const storage: PintaCausalStorageAccess = {
        open: (key, signal) => deps.storage.open(project(key), signal),
        create: (input, signal) =>
          deps.storage.create({ ...input, key: project(input.key) }, signal),
        presignPut: (input) => deps.storage.presignPut({ ...input, key: project(input.key) }),
        presignGet: (key, options) => deps.storage.presignGet(project(key), options),
      }
      const namespace = learner ? 'learner' : 'adult'
      async function call(
        path: string,
        payload: unknown,
        pedagogicalContent?: PedagogicalVerifiedContent,
      ): Promise<GatewayResponse> {
        const started = clock(),
          monotonicStarted = monotonic()
        const response = await deps.gateway.gatewayFetchHmac(
          `/members/internal/free-creations/${namespace}/pinta/${path}`,
          {
            method: 'POST',
            signal: req.signal,
            // Lote V7a: a leitura de suporte leva a marca (o Members só a aceita nas leituras e lê
            // pela âncora do sujeito, como a porta V1: a sessão de suporte não é própria do aluno).
            body: SIDE_CATALOG.has(path)
              ? {
                  actor: delivery,
                  catalogAudience,
                  input: payload,
                  ...(path === 'units/attest' && pedagogicalContent ? { pedagogicalContent } : {}),
                  ...(support ? { support: true } : {}),
                }
              : {
                  actor: delivery,
                  input: { catalogAudience, ...(payload as object) },
                  ...(support ? { support: true } : {}),
                },
          },
        )
        if (response.status < 200 || response.status >= 300) return response
        const parsed = z
          .object({ result: z.unknown(), readReceipt: FreeToolAccessReadReceiptSchema })
          .safeParse(response.body)
        if (!parsed.success) return { status: 502, body: null }
        const read = captureFreeToolAccessRead(
          parsed.data.readReceipt,
          user,
          {
            resource: { kind: 'free_tool', tool: 'pinta' },
            operation: operationOf(path, payload),
            catalogAudience,
          },
          started,
          clock,
          delivery,
          { monotonicStarted, monotonic, assertSourceCurrent: () => req.signal.throwIfAborted() },
        )
        const identity = read.receipt.identity,
          owner = identity.kind === 'adult_account' ? identity.accountId : identity.profileId
        if (owner !== subjectId) return { status: 502, body: null }
        subject = identity
        const body = withLogicalKeys(identity, parsed.data.result)
        read.assertCurrent()
        return { status: response.status, body }
      }
      return { actor: actor.data, readOnly: support, call, storage }
    },
  }
}
