import {
  type InstitutionIdentityReceipt,
  institutionReceivesPeople,
} from '@sistemazero/core/institutions'
import { InstitutionIdentityService } from '../../src/application/institution-identity.service'
import type {
  BeginIdentityIntent,
  IdentityIntent,
  IdentityIntentRepository,
} from '../../src/domain/identity-sync'
import type { InstitutionsGateway } from '../../src/domain/invitation'
import type { InMemoryEnrollmentStore, InMemoryInvitationStore } from './in-memory'

/** Stateful source ledger. Transport hooks are on the gateway, never on this repository. */
export class InMemoryIdentityIntentRepository implements IdentityIntentRepository {
  readonly rows = new Map<string, IdentityIntent>()
  readonly failures: { sourceRef: string; status: number }[] = []
  readonly decisions: { enrollmentId: string; profileId: string; text: string; at: string }[] = []
  constructor(readonly source: InMemoryInvitationStore | InMemoryEnrollmentStore) {}

  endEntity(kind: IdentityIntent['entityKind'], id: string): void {
    for (const row of this.rows.values())
      if (row.entityKind === kind && row.entityId === id && row.state !== 'ended') {
        row.state = 'ended'
        row.version++
      }
  }

  private invitations(): InMemoryInvitationStore {
    return 'invitations' in this.source ? this.source.invitations : this.source
  }

  async begin(input: BeginIdentityIntent): Promise<IdentityIntent | null> {
    const payload = input.payload
    if (payload.kind === 'invitation') {
      const source = this.invitations().rows.find((row) => row.id === input.entityId)
      if (source?.status !== 'pending' || source.tokenHash !== payload.tokenHash) return null
    } else {
      if (!('invitations' in this.source)) return null
      const source = this.source.rows.find((row) => row.id === input.entityId)
      if (
        !source ||
        !['aguardando_pagamento', 'aguardando_crianca', 'confirmada'].includes(source.status) ||
        source.authorizationText !== payload.expectedAuthorizationText
      )
        return null
    }
    const before = this.rows.get(input.sourceRef)
    if (before && before.state !== 'ended') return structuredClone(before)
    if (
      [...this.rows.values()].some(
        (row) =>
          row.entityKind === input.entityKind &&
          row.entityId === input.entityId &&
          row.state !== 'ended',
      )
    )
      return null
    const row: IdentityIntent = {
      ...structuredClone(input),
      version: (before?.version ?? 0) + 1,
      state: 'prepared',
      acknowledgedVersion: before?.acknowledgedVersion ?? 0,
      linkId: null,
      attempts: 0,
    }
    this.rows.set(row.sourceRef, row)
    return structuredClone(row)
  }

  async find(ref: string): Promise<IdentityIntent | null> {
    return structuredClone(this.rows.get(ref) ?? null)
  }

  async acknowledge(
    intent: IdentityIntent,
    receipt: InstitutionIdentityReceipt,
    now: Date,
  ): Promise<void> {
    const row = this.rows.get(intent.sourceRef)
    if (!row || row.version !== intent.version || row.state !== intent.state) return
    row.linkId = receipt.linkId ?? row.linkId
    row.acknowledgedVersion = intent.version
    if (row.state !== 'prepared') return
    let valid = false
    const payload = row.payload
    if (payload.kind === 'invitation') {
      const source = this.invitations().rows.find((source) => source.id === row.entityId)
      const institution = this.invitations().staff.institutions.get(row.scope.institutionId)
      valid = Boolean(
        source &&
          institution &&
          institutionReceivesPeople(institution.status) &&
          source.status === 'pending' &&
          source.tokenHash === payload.tokenHash &&
          Date.parse(source.expiresAt) > now.getTime(),
      )
      if (valid && source && receipt.linkId)
        Object.assign(source, {
          status: 'accepted',
          acceptedAt: now.toISOString(),
          acceptedUserId: payload.userId,
          acceptedName: payload.name,
          authLinkId: receipt.linkId,
        })
    } else if ('invitations' in this.source) {
      const source = this.source.rows.find((source) => source.id === row.entityId)
      const other = await this.source.findOpenByChild(
        row.scope.institutionId,
        payload.accountId,
        `profile:${payload.profileId}`,
      )
      valid = Boolean(
        source &&
          (!other || other.id === source.id) &&
          ['aguardando_pagamento', 'aguardando_crianca'].includes(source.status) &&
          source.authorizationText === payload.expectedAuthorizationText,
      )
      if (valid && source && receipt.linkId) {
        this.source.write(source, {
          status: 'confirmada',
          profileId: payload.profileId,
          childName: payload.childName,
          childRef: `profile:${payload.profileId}`,
          childBirthDate: null,
          confirmedAt: source.confirmedAt ?? now.toISOString(),
          authLinkId: receipt.linkId,
          ...(payload.authorization
            ? {
                authorizationVersion: payload.authorization.version,
                authorizationText: payload.authorization.text,
                authorizedAt: payload.authorization.at,
              }
            : {}),
        })
        if (payload.authorization)
          this.decisions.push({
            enrollmentId: source.id,
            profileId: payload.profileId,
            text: payload.authorization.text,
            at: payload.authorization.at,
          })
        if (payload.plan) this.source.writePlan(source, payload.plan)
      }
    }
    row.state = valid ? 'active' : 'ended'
    row.version++
  }

  async rejectMissingSubject(intent: IdentityIntent): Promise<void> {
    const row = this.rows.get(intent.sourceRef)
    if (!row || row.version !== intent.version || row.state === 'ended') return
    if (row.state === 'active') {
      if (row.entityKind === 'invitation') {
        const source = this.invitations().rows.find((source) => source.id === row.entityId)
        if (source?.status === 'accepted')
          Object.assign(source, { status: 'ended', endedAt: new Date().toISOString() })
      } else if ('invitations' in this.source) {
        const source = this.source.rows.find((source) => source.id === row.entityId)
        if (source?.status === 'confirmada')
          this.source.write(source, {
            status: 'aguardando_crianca',
            profileId: null,
            authLinkId: null,
            childBirthDate: null,
            muralConsentAt: null,
          })
      }
    }
    row.state = 'ended'
    row.version++
  }
  async failed(intent: IdentityIntent, status: number): Promise<void> {
    const row = this.rows.get(intent.sourceRef)
    if (row?.version === intent.version) row.attempts++
    this.failures.push({ sourceRef: intent.sourceRef, status })
  }
  async pending(_now: Date, limit: number): Promise<string[]> {
    return [...this.rows.values()]
      .filter((row) => row.acknowledgedVersion < row.version)
      .slice(0, limit)
      .map((row) => row.sourceRef)
  }
  async pendingFor(kind: IdentityIntent['entityKind'], id: string): Promise<string[]> {
    return [...this.rows.values()]
      .filter(
        (row) =>
          row.entityKind === kind && row.entityId === id && row.acknowledgedVersion < row.version,
      )
      .map((row) => row.sourceRef)
  }
}

export function inMemoryIdentity(
  source: InMemoryInvitationStore | InMemoryEnrollmentStore,
  gateway: InstitutionsGateway,
  clock: () => Date = () => new Date(),
): InstitutionIdentityService {
  source.identity ??= new InMemoryIdentityIntentRepository(source)
  return new InstitutionIdentityService({
    repo: source.identity,
    gateway,
    clock,
    logger: { debug() {}, info() {}, warn() {}, error() {} },
  })
}
