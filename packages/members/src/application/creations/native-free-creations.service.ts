import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import { NumberedCreationProofSchema } from '@sistemazero/core/creations/numbered-intent'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  type AuthorizedFreeToolContext,
  nativeFreeToolCreationContext,
} from '../../domain/creations/authorized-free-tool-context'
import { type ProductCreationTool, toCreationSummary } from '../../domain/creations/creation'
import { CreationNotFoundError } from '../../domain/creations/creation.errors'
import type { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type {
  LearningCreationCommit,
  LearningCreationDelete,
  LearningCreationsRepository,
} from '../../domain/ports/learning-creations-repository.port'
import {
  assertCreationCommitResult,
  type CreationProjectionLocation,
  type CreationUploadMetadata,
  creationLimits,
  prepareCreationCommit,
  prepareCreationList,
  prepareCreationUpload,
  projectCreationCommit,
  projectCreationDelete,
  projectCreationDownload,
  projectCreationList,
  projectCreationReservation,
  validateCreationDelete,
} from './creation-application-rules'
import type { FreeToolAccessService } from './free-tool-access.service'

type Selection = { tool: ProductCreationTool; catalogAudience: 'kids' | 'adult' }
type Item = Selection & { itemId: string }
const productTool = z.enum(['studio', 'pinta', 'molda', 'sonora'])
/** Aplicação preparada. O recibo genérico NÃO autoriza arquivo/item; BFF precisa da prova exata. */
export class NativeFreeCreationsService {
  constructor(
    private readonly deps: {
      access: Pick<FreeToolAccessService, 'authorize'>
      creations: LearningCreationsRepository<LearningCreationContext>
    },
  ) {}
  private async run<T>(
    actor: LearningDeliveryActor,
    query: Selection,
    operation: Exclude<FreeToolSelection['operation'], 'inspect'>,
    work: (
      storage: LearningCreationContext,
      location: CreationProjectionLocation,
      qualified: AuthorizedFreeToolContext,
    ) => Promise<T>,
  ) {
    const capturedActor = structuredClone(actor),
      captured = structuredClone(query),
      tool = productTool.parse(captured.tool)
    const qualified = await this.deps.access.authorize({
      purpose: 'free_tool_access_v1',
      actor: capturedActor,
      selection: {
        resource: { kind: 'free_tool', tool },
        operation,
        catalogAudience: captured.catalogAudience,
      },
    })
    qualified.assertCurrent()
    // Virada, lote V8: o perfil de origem da escola guarda aqui como qualquer perfil, sem nunca ser
    // admitido por este caminho (`nativeFreeToolCreationContext`).
    const identity = qualified.identity,
      storage = nativeFreeToolCreationContext(qualified, operation),
      location: CreationProjectionLocation = {
        userId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        audience: identity.kind === 'adult_account' ? 'adult' : 'kids',
        physicalKey: (key) => canonicalCreationObjectKey(identity, key),
      }
    const result = await work(storage, location, qualified)
    qualified.assertCurrent()
    return { result, readReceipt: qualified.privateReadReceipt() }
  }
  list(actor: LearningDeliveryActor, input: Selection & { cursor?: string; limit?: number }) {
    const command = structuredClone(input),
      page = prepareCreationList(command)
    return this.run(actor, command, 'read_own', async (context, location) =>
      projectCreationList(
        await this.deps.creations.list(context, { tool: command.tool, ...page }),
        location.audience,
      ),
    )
  }
  usage(actor: LearningDeliveryActor, input: Selection) {
    return this.run(actor, input, 'read_own', (context) => this.deps.creations.usage(context))
  }
  reserve(actor: LearningDeliveryActor, input: Omit<CreationUploadMetadata, 'tool'> & Selection) {
    const command = structuredClone(input),
      tool = productTool.parse(command.tool),
      prepared = prepareCreationUpload(command)
    return this.run(actor, command, 'reserve', async (context, location) =>
      projectCreationReservation(
        await this.deps.creations.reserve(context, { ...prepared, tool }),
        prepared,
        location,
      ),
    )
  }
  /** Compra/Jornada só qualificaram o aceite inicial. SQL confere a intenção/prova aceita. */
  confirm(actor: LearningDeliveryActor, input: Selection & Omit<LearningCreationCommit, 'limits'>) {
    const command = structuredClone(input),
      proof = command.numberedProof
        ? NumberedCreationProofSchema.parse(command.numberedProof)
        : undefined,
      { uploadedParts } = prepareCreationCommit({
        ...command,
        ...(proof
          ? {
              verifiedPartHashes: proof.parts.map((p) => p.hash),
              verifiedFormatVersion: proof.verifiedFormatVersion,
            }
          : {}),
      })
    return this.run(actor, command, 'confirm_accepted', async (context, location, qualified) => {
      const result = await this.deps.creations.commit(context, {
        ...command,
        uploadedParts,
        ...(proof
          ? {
              numberedProof: proof,
              verifiedPartHashes: proof.parts.map((p) => p.hash),
              verifiedFormatVersion: proof.verifiedFormatVersion,
            }
          : {}),
        limits: creationLimits(),
      })
      qualified.assertCurrent()
      assertCreationCommitResult(result)
      const confirmed = result.numberedItem ?? result.studioSeal?.item ?? result.paletteItem,
        record = confirmed
          ? null
          : await this.deps.creations.get(context, { tool: command.tool, itemId: command.itemId }),
        item = confirmed ?? (record && toCreationSummary(record))
      if (!item) throw new CreationNotFoundError()
      return projectCreationCommit(result, item, command, location)
    })
  }
  download(actor: LearningDeliveryActor, input: Item & { studioReader?: string }) {
    const command = structuredClone(input)
    return this.run(actor, command, 'export_own', async (context, location, qualified) => {
      const identity = qualified.identity,
        accountId =
          identity.kind === 'adult_account'
            ? identity.accountId
            : identity.creatorAccountSnapshotId,
        record = await this.deps.creations.get(context, {
          tool: command.tool,
          itemId: command.itemId,
        })
      return projectCreationDownload(
        record,
        command.tool,
        command.itemId,
        location,
        command.studioReader ? { reader: command.studioReader, accountId } : undefined,
      )
    })
  }
  remove(actor: LearningDeliveryActor, input: Selection & LearningCreationDelete) {
    const command = structuredClone(input)
    validateCreationDelete(command.baseRevision, command.maxFormatVersion ?? 1)
    return this.run(actor, command, 'remove_own', async (context, location) =>
      projectCreationDelete(
        await this.deps.creations.remove(context, command),
        command.tool,
        command.itemId,
        location,
      ),
    )
  }
  numberedIntent(
    actor: LearningDeliveryActor,
    input: {
      tool: 'pinta' | 'molda' | 'sonora'
      catalogAudience: 'kids' | 'adult'
      itemId: string
      operationId: string
    },
  ) {
    const command = structuredClone(input)
    return this.run(actor, command, 'read_own', (context) =>
      this.deps.creations.numberedIntent(context, {
        tool: command.tool,
        itemId: command.itemId,
        operationId: command.operationId,
      }),
    )
  }
  paletteHead(actor: LearningDeliveryActor, input: { catalogAudience: 'kids' | 'adult' }) {
    return this.run(actor, { ...input, tool: 'pinta' }, 'read_own', (context) =>
      this.deps.creations.paletteHead(context),
    )
  }
  paletteTicket(
    actor: LearningDeliveryActor,
    input: { catalogAudience: 'kids' | 'adult'; nonce: string; revision: number },
  ) {
    // Virada, lote V5: o catálogo só escolhe a autorização; o repositório recebe o comando estrito
    // (o teste de banco achou o `catalogAudience` recusado pelo esquema do repositório).
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, { catalogAudience, tool: 'pinta' }, 'read_own', (context) =>
      this.deps.creations.paletteTicket(context, command),
    )
  }
  studioHead(
    actor: LearningDeliveryActor,
    input: { catalogAudience: 'kids' | 'adult'; itemId: string },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, { catalogAudience, tool: 'studio' }, 'read_own', (context) =>
      this.deps.creations.studioHead(context, command),
    )
  }
  studioTicket(
    actor: LearningDeliveryActor,
    input: { catalogAudience: 'kids' | 'adult'; itemId: string; nonce: string; revision: number },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, { catalogAudience, tool: 'studio' }, 'read_own', (context) =>
      this.deps.creations.studioTicket(context, command),
    )
  }
}
