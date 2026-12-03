import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'

export type GuardianInvitationIssue = Readonly<{
  id: string
  actorUserId: string
  actorSessionId: string
  profileId: string
  recipientEmail: string
  permissions: readonly ProfileGuardianPermission[]
  tokenHash: string
  requestId: string
  requestHash: string
  expiresAt: Date
  replaces: Readonly<{ invitationId: string; expectedVersion: number }> | null
}>

export type GuardianInvitationIssueResult =
  | Readonly<{ outcome: 'issued' | 'replayed'; invitationId: string; version: number }>
  | Readonly<{ outcome: 'not_found' }>
  | Readonly<{ outcome: 'conflict' }>

export type GuardianInvitationAcceptResult =
  | Readonly<{ outcome: 'accepted'; profileId: string; authorizationVersion: number }>
  | Readonly<{ outcome: 'unavailable' }>

export type GuardianInvitationWithdrawalResult =
  | Readonly<{ outcome: 'withdrawn'; version: number }>
  | Readonly<{ outcome: 'not_found' }>
  | Readonly<{ outcome: 'conflict' }>

export interface GuardianInvitationRepository {
  preview(actor: VerifiedActor, tokenHash: string): Promise<GuardianInvitationPreview | null>
  issue(command: GuardianInvitationIssue): Promise<GuardianInvitationIssueResult>
  withdraw(
    command: Readonly<{
      actorUserId: string
      actorSessionId: string
      invitationId: string
      expectedVersion: number
      requestId: string
    }>,
  ): Promise<GuardianInvitationWithdrawalResult>
  accept(
    command: Readonly<{
      actorUserId: string
      actorSessionId: string
      tokenHash: string
      requestId: string
    }>,
  ): Promise<GuardianInvitationAcceptResult>
}

import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type { GuardianInvitationPreview } from '@sistemazero/core/family-identity/guardian-management'
