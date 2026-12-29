import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { HubSubjectSnapshotSchema } from '../hub-moderation-delivery'
import { IdentityUuidSchema } from '../identity'
import {
  ParentReportGamesAuthorityRequestSchema,
  parentReportGamesInstantMicros,
} from '../parent-report-delivery/games'
import { staffCanonical } from '../staff'
import { HubShowcaseCursorSchema, HubSubjectReportResultSchema } from './index'

export const WEEKLY_PARENT_REPORT_GAMES_PATH = '/hub/internal/weekly-parent-report-games'
const showcase = HubSubjectReportResultSchema.unwrap().options[1]
const utc6Instant = z.iso.datetime({ precision: 6 }).regex(/^(?!0000-)/)
export const WeeklyParentReportGamesRequestSchema = z
  .strictObject({
    ...ParentReportGamesAuthorityRequestSchema.unwrap().shape,
    purpose: z.literal('weekly_parent_report_games_v1'),
    consumer: z.literal('members'),
    pages: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          after: HubShowcaseCursorSchema.nullable(),
          limit: z.number().int().min(1).max(100),
        }),
      )
      .min(1)
      .max(100),
  })
  .superRefine((request, ctx) => {
    if (
      !ParentReportGamesAuthorityRequestSchema.safeParse({
        purpose: 'weekly_parent_report_games_authorization_v1',
        operationId: request.operationId,
        scope: request.scope,
        window: request.window,
      }).success
    ) {
      ctx.addIssue({ code: 'custom', message: 'Escopo ou observação inválidos.' })
      return
    }
    if (
      request.pages.length !== request.scope.children.length ||
      request.pages.some(
        (page, index) => page.profileId !== request.scope.children[index]?.identity.profileId,
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Cada página deve corresponder à coorte inteira.' })
    for (const page of request.pages)
      if (
        page.after &&
        HubShowcaseCursorSchema.safeParse(page.after).success &&
        (parentReportGamesInstantMicros(page.after.createdAt) <
          parentReportGamesInstantMicros(request.scope.report.from) ||
          parentReportGamesInstantMicros(page.after.createdAt) >=
            parentReportGamesInstantMicros(request.scope.report.observedAt))
      )
        ctx.addIssue({ code: 'custom', message: 'Cursor fora do período observado.' })
  })
  .readonly()
export type WeeklyParentReportGamesRequest = z.infer<typeof WeeklyParentReportGamesRequestSchema>
export const WeeklyParentReportGamesResultSchema = z
  .array(
    z.strictObject({
      subject: HubSubjectSnapshotSchema,
      ...showcase.shape,
      items: z
        .array(showcase.shape.items.unwrap().element.extend({ createdAt: utc6Instant }))
        .max(100),
      hasMore: z.boolean(),
    }),
  )
  .min(1)
  .max(100)
export type WeeklyParentReportGamesResult = z.infer<typeof WeeklyParentReportGamesResultSchema>
export const WeeklyParentReportGamesResponseSchema = z
  .strictObject({
    request: WeeklyParentReportGamesRequestSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    result: WeeklyParentReportGamesResultSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((response, ctx) => {
    const { request } = response
    if (!WeeklyParentReportGamesRequestSchema.safeParse(request).success) return
    if (
      Date.parse(response.checkedAt) < Date.parse(request.window.checkedAt) ||
      Date.parse(response.validUntil) <= Date.parse(response.checkedAt) ||
      Date.parse(response.validUntil) > Date.parse(request.window.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'Resposta fora da janela original.' })
    if (response.result.length !== request.scope.children.length)
      ctx.addIssue({ code: 'custom', message: 'Coorte de resposta incompleta.' })
    response.result.forEach((row, index) => {
      const child = request.scope.children[index],
        page = request.pages[index]
      if (
        !child ||
        !page ||
        row.subject.subjectKind !== 'learner_profile' ||
        row.subject.subjectId !== child.identity.profileId ||
        row.subject.creatorAccountSnapshotId !== child.identity.creatorAccountSnapshotId ||
        row.subject.subjectCreatedAt !== child.generationCreatedAt ||
        row.items.length > page.limit ||
        row.hasMore !== (row.nextCursor !== null) ||
        new Set(row.items.map((item) => item.id)).size !== row.items.length
      )
        ctx.addIssue({ code: 'custom', message: 'Sujeito ou página divergente.' })
      const tail = row.items.at(-1)
      if (
        row.nextCursor &&
        (!tail || row.nextCursor.id !== tail.id || row.nextCursor.createdAt !== tail.createdAt)
      )
        ctx.addIssue({ code: 'custom', message: 'Cursor sem o último item entregue.' })
      row.items.forEach((item, itemIndex) => {
        if (!utc6Instant.safeParse(item.createdAt).success) return
        const previous = row.items[itemIndex - 1],
          after = page?.after
        if (
          parentReportGamesInstantMicros(item.createdAt) <
            parentReportGamesInstantMicros(request.scope.report.from) ||
          parentReportGamesInstantMicros(item.createdAt) >=
            parentReportGamesInstantMicros(request.scope.report.observedAt) ||
          (previous &&
            (item.createdAt > previous.createdAt ||
              (item.createdAt === previous.createdAt && item.id >= previous.id))) ||
          (after &&
            (item.createdAt > after.createdAt ||
              (item.createdAt === after.createdAt && item.id >= after.id)))
        )
          ctx.addIssue({ code: 'custom', message: 'Item fora do período ou da página ordenada.' })
      })
    })
  })
  .readonly()
export type WeeklyParentReportGamesResponse = z.infer<typeof WeeklyParentReportGamesResponseSchema>
export function canonicalWeeklyParentReportGamesResponse(
  input: Pick<WeeklyParentReportGamesResponse, 'request' | 'result'>,
) {
  return staffCanonical({
    purpose: 'weekly_parent_report_games_result_v1',
    request: WeeklyParentReportGamesRequestSchema.parse(input.request),
    result: WeeklyParentReportGamesResultSchema.parse(input.result),
  })
}
