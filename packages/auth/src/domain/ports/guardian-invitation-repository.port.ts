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

/**
 * Um link para várias crianças (Mesa da família, lote 3, 16/12/2026): um convite por criança
 * (`invitations`, na ordem do pedido, com o segredo de cada um nunca entregue) amarrado ao
 * `tokenHash` do grupo. Emitir é tudo ou nada: a recusa numa criança não grava nenhuma.
 */
export type GuardianInvitationGroupIssue = Readonly<{
  id: string
  actorUserId: string
  actorSessionId: string
  recipientEmail: string
  permissions: readonly ProfileGuardianPermission[]
  tokenHash: string
  requestId: string
  requestHash: string
  expiresAt: Date
  invitations: readonly Readonly<{
    id: string
    profileId: string
    tokenHash: string
    requestId: string
    requestHash: string
  }>[]
}>

export type GuardianInvitationGroupIssueResult =
  | Readonly<{
      outcome: 'issued' | 'replayed'
      invitations: readonly Readonly<{ profileId: string; invitationId: string; version: number }>[]
    }>
  | Readonly<{ outcome: 'not_found' }>
  | Readonly<{ outcome: 'conflict' }>

export type GuardianInvitationAcceptResult =
  | Readonly<{
      outcome: 'accepted'
      profileId: string
      authorizationVersion: number
      /** Só no link de várias crianças: todas, na ordem do convite (a primeira repete os campos). */
      profiles?: readonly Readonly<{ profileId: string; authorizationVersion: number }>[]
    }>
  | Readonly<{ outcome: 'unavailable' }>

export type GuardianInvitationWithdrawalResult =
  | Readonly<{ outcome: 'withdrawn'; version: number }>
  | Readonly<{ outcome: 'not_found' }>
  | Readonly<{ outcome: 'conflict' }>

export interface GuardianInvitationRepository {
  preview(actor: VerifiedActor, tokenHash: string): Promise<GuardianInvitationPreview | null>
  issue(command: GuardianInvitationIssue): Promise<GuardianInvitationIssueResult>
  issueGroup(command: GuardianInvitationGroupIssue): Promise<GuardianInvitationGroupIssueResult>
  withdraw(
    command: Readonly<{
      actorUserId: string
      actorSessionId: string
      invitationId: string
      expectedVersion: number
      requestId: string
    }>,
  ): Promise<GuardianInvitationWithdrawalResult>
  /** Aceita o convite de uma criança ou o link de várias (todas juntas ou nenhuma). */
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
