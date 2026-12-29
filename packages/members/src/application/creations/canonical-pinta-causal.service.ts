import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import type {
  PintaCausalAttestation,
  PintaCausalBackfillAttestation,
  PintaCausalReservePage,
} from '@sistemazero/core/creations/pinta-causal'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { nativeFreeToolCreationContext } from '../../domain/creations/authorized-free-tool-context'
import type { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type { LearningPintaCausalRepository } from '../../domain/ports/learning-pinta-causal-repository.port'
import type { FreeToolAccessService } from './free-tool-access.service'

type CatalogAudience = 'kids' | 'adult'
type Operation = Exclude<FreeToolSelection['operation'], 'inspect'>
type Page = { catalogAudience: CatalogAudience; epoch?: string; cursor?: string }
type Pinned = { catalogAudience: CatalogAudience; epoch: string; itemId: string; revision: number }

/**
 * Virada, lote V5: o grafo causal do Pinta no armazenamento canônico (`learning_pinta_causal_*`),
 * para todo sujeito. Cada operação resolve uma fonte nova do Auth pela autorização das ferramentas
 * livres (`FreeToolAccessService`, ferramenta `pinta`) e só então chama o repositório canônico com o
 * contexto qualificado. O repositório (`withPintaSqlStore`) confere a fonte global sob a trava: a
 * família e o adulto só com `canonical`. O transporte inteiro fica escuro antes da V7 (a rota recusa
 * fora de `canonical`).
 *
 * As operações: ler é `read_own`; reservar uma unidade com algum `put` é `reserve` (precisa da
 * licença do editor); reservar só lápides é `remove_own`; atestar, confirmar, abortar e atestar a
 * adoção (`backfill`) são `confirm_accepted` (o SQL confere a reserva já aceita, sem compra nova).
 */
export class CanonicalPintaCausalService {
  constructor(
    private readonly deps: {
      access: Pick<FreeToolAccessService, 'authorize'>
      causal: LearningPintaCausalRepository
    },
  ) {}
  private async run<T>(
    actor: LearningDeliveryActor,
    catalogAudience: CatalogAudience,
    operation: Operation,
    work: (context: LearningCreationContext) => Promise<T>,
  ) {
    const qualified = await this.deps.access.authorize({
      purpose: 'free_tool_access_v1',
      actor: structuredClone(actor),
      selection: {
        resource: { kind: 'free_tool', tool: 'pinta' },
        operation,
        catalogAudience,
      },
    })
    qualified.assertCurrent()
    // Virada, lote V8: o perfil de origem da escola nunca é admitido por este caminho.
    const result = await work(nativeFreeToolCreationContext(qualified, operation))
    qualified.assertCurrent()
    return { result, readReceipt: qualified.privateReadReceipt() }
  }
  page(actor: LearningDeliveryActor, input: Page & { reader: number }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) => this.deps.causal.page(c, command))
  }
  archivePage(actor: LearningDeliveryActor, input: Page) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) =>
      this.deps.causal.archivePage(c, command),
    )
  }
  galleryPage(actor: LearningDeliveryActor, input: Page) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) =>
      this.deps.causal.galleryPage(c, command),
    )
  }
  item(actor: LearningDeliveryActor, input: Pinned & { reader: number }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) => this.deps.causal.item(c, command))
  }
  archiveItem(actor: LearningDeliveryActor, input: Pinned) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) =>
      this.deps.causal.archiveItem(c, command),
    )
  }
  galleryItem(
    actor: LearningDeliveryActor,
    input: { catalogAudience: CatalogAudience; itemId: string; revision: number },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) =>
      this.deps.causal.galleryItem(c, command),
    )
  }
  backfillTicket(actor: LearningDeliveryActor, input: Pinned & { reader: number }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) =>
      this.deps.causal.backfillTicket(c, command),
    )
  }
  backfillAttest(
    actor: LearningDeliveryActor,
    catalogAudience: CatalogAudience,
    input: PintaCausalBackfillAttestation,
  ) {
    const command = structuredClone(input)
    return this.run(actor, catalogAudience, 'confirm_accepted', (c) =>
      this.deps.causal.backfillAttest(c, command),
    )
  }
  reserve(
    actor: LearningDeliveryActor,
    catalogAudience: CatalogAudience,
    input: PintaCausalReservePage,
  ) {
    const command = structuredClone(input),
      operation = command.members.some((member) => member.action === 'put')
        ? 'reserve'
        : 'remove_own'
    return this.run(actor, catalogAudience, operation, (c) => this.deps.causal.reserve(c, command))
  }
  status(
    actor: LearningDeliveryActor,
    input: { catalogAudience: CatalogAudience; opId: string; cursor?: string },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) => this.deps.causal.status(c, command))
  }
  member(
    actor: LearningDeliveryActor,
    input: { catalogAudience: CatalogAudience; opId: string; itemId: string },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'read_own', (c) => this.deps.causal.member(c, command))
  }
  attest(
    actor: LearningDeliveryActor,
    catalogAudience: CatalogAudience,
    input: PintaCausalAttestation,
    pedagogicalContent?: PedagogicalVerifiedContent,
  ) {
    const command = structuredClone(input),
      facts = pedagogicalContent ? structuredClone(pedagogicalContent) : undefined
    return this.run(actor, catalogAudience, 'confirm_accepted', (c) =>
      this.deps.causal.attest(c, command, facts),
    )
  }
  abort(actor: LearningDeliveryActor, input: { catalogAudience: CatalogAudience; opId: string }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'confirm_accepted', (c) =>
      this.deps.causal.abort(c, command),
    )
  }
  commit(actor: LearningDeliveryActor, input: { catalogAudience: CatalogAudience; opId: string }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, 'confirm_accepted', (c) =>
      this.deps.causal.commit(c, command),
    )
  }
}
