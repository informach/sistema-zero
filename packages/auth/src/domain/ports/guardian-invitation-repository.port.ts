import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'

export type GuardianInvitationIssue = Readonly<{
  id: string
  actorUserId: string
  profileId: string
  recipientEmail: string
  permissions: readonly ProfileGuardianPermission[]
  tokenHash: string
  requestId: string
  requestHash: string
  expiresAt: Date
  now: Date
  replaces: Readonly<{ invitationId: string; expectedVersion: number }> | null
}>

export type GuardianInvitationIssueResult =
  | Readonly<{ outcome: 'issued' | 'replayed'; invitationId: string; version: number }>
  | Readonly<{ outcome: 'not_found' | 'conflict' }>

export type GuardianInvitationAcceptResult =
  | Readonly<{ outcome: 'accepted'; profileId: string; authorizationVersion: number }>
  | Readonly<{ outcome: 'unavailable' }>

export interface GuardianInvitationRepository {
  issue(command: GuardianInvitationIssue): Promise<GuardianInvitationIssueResult>
  accept(
    command: Readonly<{
      actorUserId: string
      tokenHash: string
      requestId: string
      now: Date
    }>,
  ): Promise<GuardianInvitationAcceptResult>
}
