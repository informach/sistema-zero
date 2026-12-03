import { expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { HubSubjectReportResponseSchema } from '@sistemazero/core/hub-subject-report'
import { canonicalLearningEventDeliveryLifecycle } from '@sistemazero/core/learning-identity'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'
import { sha256Hex } from '@sistemazero/core/security'
import { GetMemberToolUsageService } from '../../src/application/tool-usage/get-member-tool-usage.service'
import {
  captureAdminLearningInspection,
  captureTeamToolUsageInspection,
} from '../../src/domain/learning/admin-learning-inspection'
import type { AdminSubjectToolUsageReader } from '../../src/domain/ports/admin-subject-tool-usage-reader.port'
import type { HubSubjectReportGateway } from '../../src/domain/ports/hub-subject-report.port'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'

function fixture() {
  const f = adminLearningInspectionFixture(),
    seen: unknown[] = []
  const reader: AdminSubjectToolUsageReader = {
    read: async (frame) => {
      seen.push(frame.request.subject)
      return {
        pensa: null,
        pinta: { drawings: 2, deliveries: 1, lastActivityAt: null },
        estudio: null,
        molda: { creations: 0, deliveries: 0, lastActivityAt: null },
        states: {
          pensa: 'classification_pending',
          pinta: 'known',
          estudio: 'classification_pending',
          molda: 'known',
        },
      }
    },
  }
  const reports: HubSubjectReportGateway = {
    read: async (request) => {
      seen.push(request.subject)
      return {
        response: HubSubjectReportResponseSchema.parse({
          request,
          checkedAt: f.clock().toISOString(),
          validUntil: request.window.validUntil,
          result: {
            kind: 'activity',
            legacyState: 'known',
            clubThreads: 3,
            clubComments: 4,
            lastClubActivityAt: null,
            showcasePublished: 1,
            showcasePlays: 9,
            lastShowcaseAt: null,
          },
        }),
        assertCurrent: () => f.clock().getTime(),
      }
    },
  }
  const service = new GetMemberToolUsageService({
    reader,
    reports,
    clock: f.clock,
    regular: {
      read: async (request) => ({
        ...f.frame.operator,
        request,
        checkedAt: f.clock().toISOString(),
        validUntil: new Date(f.clock().getTime() + 2000).toISOString(),
      }),
    },
    lifecycle: {
      read: async (request) => ({
        ...f.frame.lifecycle,
        request,
        snapshotHash: sha256Hex(
          canonicalLearningEventDeliveryLifecycle({ request, records: f.frame.lifecycle.records }),
        ),
      }),
    },
  })
  return { ...f, service, seen, reports, reader }
}
test('uso administrativo conserva namespace/origem e não mistura pendência com zero conhecido', async () => {
  const f = fixture(),
    result = await f.service.execute(f.frame.request)
  expect(result.subject).toEqual(f.frame.request.subject)
  expect(result.pensa).toBeNull()
  expect(result.states.pensa).toBe('classification_pending')
  expect(result.molda).toMatchObject({ creations: 0, deliveries: 0 })
  expect(result.clube).toEqual({ posts: 3, comments: 4, lastActivityAt: null })
  expect(f.seen).toHaveLength(2)
})
test('legacy desconhecido no Hub é pendência; indisponibilidade não é atividade zero', async () => {
  const f = fixture(),
    original = f.reports.read
  f.reports.read = async (...args) => {
    const receipt = await original(...args)
    return {
      ...receipt,
      response: HubSubjectReportResponseSchema.parse({
        ...receipt.response,
        result: { ...receipt.response.result, legacyState: 'classification_pending' },
      }),
    }
  }
  const pending = await f.service.execute(f.frame.request)
  expect(pending.clube).toBeNull()
  expect(pending.states.clube).toBe('classification_pending')
  f.reports.read = async () => {
    throw new Error('sem fonte')
  }
  const unavailable = await f.service.execute(f.frame.request)
  expect(unavailable.mural).toBeNull()
  expect(unavailable.states.mural).toBe('unavailable')
})
test('revogação factual durante RPC não degrada em sucesso com dados locais', async () => {
  const f = fixture()
  f.reports.read = async () => {
    throw new ForbiddenError('negativa atual')
  }
  expect(
    await f.service.execute(f.frame.request).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(ForbiddenError)
})
test('DTO público não permite propriedade privada nem null interpretado como contagem conhecida', async () => {
  const f = fixture(),
    result = await f.service.execute(f.frame.request)
  expect(
    SubjectToolUsageSchema.safeParse({ ...result, states: { ...result.states, pensa: 'known' } })
      .success,
  ).toBe(false)
  expect(
    SubjectToolUsageSchema.safeParse({ ...result, creatorAccountSnapshotId: f.creator }).success,
  ).toBe(false)
})
test('a finalidade própria de staff não amplia histórico administrativo de certificados/avaliações', () => {
  const f = fixture(),
    frame = { ...f.frame, operator: { ...f.frame.operator, role: 'staff' as const } }
  expect(captureTeamToolUsageInspection(frame, f.clock).identity.kind).toBe('learner_profile')
  expect(() => captureAdminLearningInspection(frame, f.clock)).toThrow(ForbiddenError)
  expect(() =>
    captureTeamToolUsageInspection(
      { ...frame, operator: { ...frame.operator, role: 'customer' } },
      f.clock,
    ),
  ).toThrow(ForbiddenError)
})
