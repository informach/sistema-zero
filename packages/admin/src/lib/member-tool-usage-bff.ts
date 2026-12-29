import { type LearningSubject, LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { SubjectToolUsageSchema } from '@sistemazero/core/learning-identity/tool-usage'

interface UpstreamResult<T = unknown> {
  status: number
  body: T
}
/** One explicit subject; financial profile directories cannot authorize or select a learner. */
export async function composeMemberToolUsage(
  subjectInput: LearningSubject,
  loadUsage: (subject: LearningSubject) => Promise<UpstreamResult>,
): Promise<UpstreamResult> {
  const subject = LearningSubjectSchema.parse(subjectInput),
    result = await loadUsage(subject)
  if (result.status !== 200) return result
  const parsed = SubjectToolUsageSchema.safeParse(result.body)
  if (!parsed.success || JSON.stringify(parsed.data.subject) !== JSON.stringify(subject))
    return {
      status: 502,
      body: {
        error: {
          code: 'UPSTREAM_ERROR',
          message: 'Não foi possível carregar o uso deste aprendiz.',
        },
      },
    }
  return { status: 200, body: parsed.data }
}
