import { canonicalJson } from '@sistemazero/core/creations'
import {
  FreeToolAccessRequestSchema,
  FreeToolSchema,
  type FreeToolSelection,
} from '@sistemazero/core/creations/free-tool-access'
import { isTeamRole } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  AuthorizedFreeToolContext,
  FreeToolAccessUnavailableError,
} from '../../domain/creations/authorized-free-tool-context'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type {
  FreeToolAccessFacts,
  FreeToolAccessReader,
  FreeToolSubjectReader,
} from '../../domain/ports/free-tool-access-reader.port'
import type { AccessShadowService } from '../access-rights/access-shadow.service'

export class FreeToolAccessService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      reader: FreeToolAccessReader
      subjects: FreeToolSubjectReader
      shadow: Pick<AccessShadowService, 'observeTools'>
      clock: () => Date
    },
  ) {}
  async inspect(input: unknown) {
    const context = await this.resolve(input)
    return { view: context.view, readReceipt: context.privateReadReceipt() }
  }
  /** Fixed four-tool advisory read: one current Auth observation and one original time budget. */
  async inspectTools(actor: unknown, catalogAudience: unknown) {
    const prepared = await this.prepare({
      purpose: 'free_tool_access_v1',
      actor,
      selection: {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'inspect',
        catalogAudience,
      },
    })
    const contexts = await Promise.all(FreeToolSchema.options.map(prepared.resolveTool))
    // A fast tool's license may expire while another read finishes. Never publish a partial batch.
    for (const context of contexts) context.assertCurrent()
    return contexts.map((context) => context.view)
  }
  async authorize(input: unknown) {
    const context = await this.resolve(input)
    if (context.selection.operation === 'reserve' && !context.view.canReserve)
      throw new AccessDeniedError('Seu acesso atual não permite reservar nesta ferramenta.')
    return context
  }
  private async resolve(input: unknown) {
    const prepared = await this.prepare(input)
    return prepared.resolveTool(prepared.tool)
  }
  private async prepare(input: unknown) {
    const request = FreeToolAccessRequestSchema.parse(input),
      started = this.deps.clock().getTime()
    let observed = started,
      closed = false
    const clock = () => {
      const now = this.deps.clock().getTime()
      if (
        closed ||
        !Number.isFinite(started) ||
        !Number.isFinite(now) ||
        now < observed ||
        now >= started + 2000
      ) {
        closed = true
        throw new FreeToolAccessUnavailableError()
      }
      observed = now
      return new Date(now)
    }
    clock()
    const own = ['read_own', 'export_own', 'remove_own', 'confirm_accepted'].includes(
      request.selection.operation,
    )
    const source = await this.deps.actors.resolve(
      request.actor,
      undefined,
      !own && request.actor.kind !== 'learner_profile'
        ? { includeFamilyMembership: true }
        : undefined,
    )
    source.assertCurrent()
    clock()
    if (canonicalJson(source.actor) !== canonicalJson(request.actor))
      throw new FreeToolAccessUnavailableError()
    const team = source.kind !== 'learner_profile' && isTeamRole(source.currentRole)
    if (source.kind !== 'learner_profile' && !team && request.selection.catalogAudience !== 'adult')
      throw new AccessDeniedError('Use a ferramenta da sua conta adulta.')
    const window = {
      validUntil: new Date(Math.min(started + 2000, Date.parse(source.validUntil))).toISOString(),
      assertCurrent: () => {
        source.assertCurrent()
        return clock().getTime()
      },
    }
    const resolveTool = async (tool: FreeToolSelection['resource']['tool']) => {
      const selectedRequest = FreeToolAccessRequestSchema.parse({
        ...request,
        selection: { ...request.selection, resource: { kind: 'free_tool', tool } },
      })
      window.assertCurrent()
      // Confirmar só usa identidade atual: o repositório exige a intenção já aceita, sem compra nova.
      let facts: FreeToolAccessFacts
      if (own) {
        await this.deps.subjects.assertSubject(source, window)
        facts = {
          mode: 'own_library',
          licenseOwned: false,
          journeyAllowed: false,
          dailyLimitReached: false,
          nextChangeAt: null,
          observationHash: sha256Hex(
            canonicalJson({
              source: 'free-tool-own-library-v1',
              frameHash: source.frameHash,
              selection: selectedRequest.selection,
            }),
          ),
        }
      } else facts = await this.deps.reader.read(source, selectedRequest.selection, window)
      window.assertCurrent()
      const result = AuthorizedFreeToolContext.capture(
        source,
        selectedRequest,
        facts,
        clock,
        started,
      )
      if (source.kind === 'learner_profile' && result.view.mode === 'editor') {
        try {
          this.deps.shadow.observeTools(source.identity.profileId, {
            [selectedRequest.selection.resource.tool === 'studio'
              ? 'estudio-completo'
              : selectedRequest.selection.resource.tool]: result.view.canReserve,
          })
        } catch {
          /* Sombra nunca altera a decisão V1 já qualificada. */
        }
      }
      result.assertCurrent()
      return result
    }
    return { tool: request.selection.resource.tool, resolveTool }
  }
}
