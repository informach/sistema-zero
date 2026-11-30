import type {
  InstitutionIdentityCommand,
  InstitutionIdentityReceipt,
} from '@sistemazero/core/institutions'
import type { EnrollmentPlanInput } from './enrollment'
import type { GatewayResult } from './invitation'

export type IdentityIntentPayload =
  | {
      kind: 'invitation'
      tokenHash: string
      userId: string
      name: string | null
      expiresAt: string
    }
  | {
      kind: 'enrollment'
      accountId: string
      profileId: string
      childName: string
      expectedAuthorizationText: string
      plan: EnrollmentPlanInput | null
      authorization: { version: string; text: string; at: string; actorId: string } | null
    }

export interface IdentityIntent extends InstitutionIdentityCommand {
  entityKind: 'invitation' | 'enrollment'
  entityId: string
  payload: IdentityIntentPayload
  acknowledgedVersion: number
  linkId: string | null
  attempts: number
}

export type BeginIdentityIntent = Omit<
  IdentityIntent,
  'version' | 'state' | 'acknowledgedVersion' | 'linkId' | 'attempts'
>

export interface IdentityIntentRepository {
  /** Confere e trava a fonte canônica antes de reservar a intenção. */
  begin(input: BeginIdentityIntent, now: Date): Promise<IdentityIntent | null>
  find(sourceRef: string): Promise<IdentityIntent | null>
  /** Recibo e avanço da fonte/intenção na mesma transação; nada é ativado por resposta antiga. */
  acknowledge(intent: IdentityIntent, receipt: InstitutionIdentityReceipt, now: Date): Promise<void>
  rejectMissingSubject(intent: IdentityIntent, now: Date): Promise<void>
  failed(intent: IdentityIntent, status: number, now: Date): Promise<void>
  pending(now: Date, limit: number): Promise<string[]>
  pendingFor(entityKind: IdentityIntent['entityKind'], entityId: string): Promise<string[]>
}

export interface IdentityGateway {
  applyIdentitySource(command: InstitutionIdentityCommand): Promise<GatewayResult>
}
