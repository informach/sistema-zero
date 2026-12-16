import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  AdultPublicIdentityView,
  FamilyAdultInvitationPreview,
  FamilyExitResult,
  FamilyMembershipView,
  FamilyWelcomeAudience,
  FamilyWelcomePurpose,
  ReviewFamilyExit,
} from '@sistemazero/core/family-membership'
import type { FamilyInvitationRefusal } from '../family/family-membership'

/** Sessão regular própria atestada pelo Gateway; o repositório relê papel e estado atuais. */
export type FamilyMembershipStaffActor = Readonly<{
  userId: string
  sessionId: string
  sessionExpiresAt: string
}>

export type AdultPublicIdentityUpdate = Readonly<{
  userId: string
  nickname?: string
  welcomeAudience?: FamilyWelcomeAudience
  /** Lote 6: as marcações na ordem; com elas, o `welcomeAudience` gravado é o derivado delas. */
  welcomePurposes?: readonly FamilyWelcomePurpose[]
  expectedVersion: number
  requestId: string
}>

export type AdultPublicIdentityUpdateResult =
  | Readonly<{ outcome: 'saved'; view: AdultPublicIdentityView }>
  | Readonly<{ outcome: 'conflict' | 'not_found' }>
  | Readonly<{ outcome: 'refused'; message: string }>

export type FamilyAdultInvitationIssue = Readonly<{
  id: string
  familyId: string
  actorUserId: string
  actorSessionId: string
  recipientEmail: string
  tokenHash: string
  requestId: string
  requestHash: string
}>

/** Dados da entrega por e-mail: só para o caso de uso enviar a mensagem, nunca para a resposta. */
export type FamilyAdultInvitationDelivery = Readonly<{
  recipientEmail: string
  inviterLabel: string
  expiresAt: Date
}>

export type FamilyAdultInvitationIssueResult =
  | Readonly<{
      outcome: 'issued'
      invitationId: string
      version: number
      delivery: FamilyAdultInvitationDelivery
    }>
  | Readonly<{ outcome: 'replayed'; invitationId: string; version: number }>
  | Readonly<{ outcome: 'refused'; reason: FamilyInvitationRefusal }>
  | Readonly<{ outcome: 'not_found' | 'conflict' }>

export type FamilyAdultInvitationAcceptResult =
  | Readonly<{ outcome: 'accepted' | 'already_member'; familyId: string; needsNickname: boolean }>
  | Readonly<{ outcome: 'unavailable' }>

export type FamilyExitCommand = Readonly<{
  id: string
  familyId: string
  actorUserId: string
  actorSessionId: string
  targetUserId: string
  requestId: string
}>

export type FamilyExitCommandResult =
  | Readonly<{ outcome: 'exited'; result: FamilyExitResult }>
  | Readonly<{ outcome: 'not_found' | 'principal' }>

export type FamilyExitReviewResult =
  | Readonly<{ outcome: 'reviewed'; version: number }>
  | Readonly<{ outcome: 'not_found' | 'conflict' }>

export interface FamilyMembershipRepository {
  readPublicIdentity(actor: VerifiedActor): Promise<AdultPublicIdentityView>
  savePublicIdentity(
    actor: VerifiedActor,
    command: AdultPublicIdentityUpdate,
  ): Promise<AdultPublicIdentityUpdateResult>
  readMembership(actor: VerifiedActor, familyId: string): Promise<FamilyMembershipView | null>
  issueInvitation(command: FamilyAdultInvitationIssue): Promise<FamilyAdultInvitationIssueResult>
  withdrawInvitation(
    command: Readonly<{
      familyId: string
      invitationId: string
      actorUserId: string
      actorSessionId: string
      expectedVersion: number
      requestId: string
    }>,
  ): Promise<
    Readonly<{ outcome: 'withdrawn'; version: number } | { outcome: 'not_found' | 'conflict' }>
  >
  previewInvitation(
    actor: VerifiedActor,
    tokenHash: string,
  ): Promise<FamilyAdultInvitationPreview | null>
  acceptInvitation(
    command: Readonly<{
      actorUserId: string
      actorSessionId: string
      tokenHash: string
      termsVersion: string
      requestId: string
    }>,
  ): Promise<FamilyAdultInvitationAcceptResult>
  recordExit(command: FamilyExitCommand): Promise<FamilyExitCommandResult>
  reviewExit(
    command: ReviewFamilyExit &
      Readonly<{ exitId: string; familyId: string; staff: FamilyMembershipStaffActor }>,
  ): Promise<FamilyExitReviewResult>
  moderateNickname(
    command: Readonly<{
      userId: string
      staff: FamilyMembershipStaffActor
      note: string
      requestId: string
    }>,
  ): Promise<Readonly<{ outcome: 'moderated' | 'not_found' }>>
  listPublicIdentities(
    userIds: readonly string[],
  ): Promise<
    ReadonlyArray<Readonly<{ userId: string; nickname: string | null; moderated: boolean }>>
  >
}
