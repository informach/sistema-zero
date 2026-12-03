import { ForbiddenError } from '@sistemazero/core/http'
import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
import {
  type SubjectToolUsage,
  SubjectToolUsageSchema,
} from '@sistemazero/core/learning-identity/tool-usage'
import type { AdminLearningInspectionRequest } from '../../domain/learning/admin-learning-inspection'
import type { AdminSubjectToolUsageReader } from '../../domain/ports/admin-subject-tool-usage-reader.port'
import type { HubSubjectReportGateway } from '../../domain/ports/hub-subject-report.port'
import {
  type AdminLearningInspectionDependencies,
  resolveTeamToolUsageInspection,
} from '../learning/resolve-admin-learning-inspection'

/** One explicit subject under current administrative purpose; never a financial-family aggregate. */
export class GetMemberToolUsageService {
  constructor(
    private readonly deps: AdminLearningInspectionDependencies & {
      reader: AdminSubjectToolUsageReader
      reports: HubSubjectReportGateway
    },
  ) {}
  async execute(input: AdminLearningInspectionRequest): Promise<SubjectToolUsage> {
    const current = await resolveTeamToolUsageInspection(this.deps, input)
    const identity = current.identity
    const request = HubSubjectReportRequestSchema.parse({
      purpose: 'team_tool_usage',
      operationId: current.frame.request.operationId,
      subject: {
        subjectKind: identity.kind,
        subjectId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        creatorAccountSnapshotId:
          identity.kind === 'adult_account'
            ? identity.accountId
            : identity.creatorAccountSnapshotId,
        subjectCreatedAt: identity.kind === 'learner_profile' ? current.generationCreatedAt : null,
      },
      window: {
        checkedAt: current.frame.startedAt,
        validUntil: new Date(current.deadline).toISOString(),
      },
      actor: current.frame.request.actor,
      operator: current.frame.operator,
      query: { kind: 'activity' },
    })
    const [local, remote] = await Promise.all([
      this.deps.reader.read(current.frame),
      this.deps.reports.read(request, current.assertCurrent).catch((error) => {
        if (error instanceof ForbiddenError) throw error
        current.assertCurrent()
        return null
      }),
    ])
    current.assertCurrent()
    remote?.assertCurrent()
    const activity = remote?.response.result.kind === 'activity' ? remote.response.result : null
    const known = activity?.legacyState === 'known'
    const state = activity ? activity.legacyState : 'unavailable'
    const view = SubjectToolUsageSchema.parse({
      subject: current.frame.request.subject,
      ...local,
      clube:
        known && activity
          ? {
              posts: activity.clubThreads,
              comments: activity.clubComments,
              lastActivityAt: activity.lastClubActivityAt,
            }
          : null,
      mural:
        known && activity
          ? {
              published: activity.showcasePublished,
              plays: activity.showcasePlays,
              lastPublishedAt: activity.lastShowcaseAt,
            }
          : null,
      states: { ...local.states, clube: state, mural: state },
    })
    current.assertCurrent()
    remote?.assertCurrent()
    return view
  }
}
