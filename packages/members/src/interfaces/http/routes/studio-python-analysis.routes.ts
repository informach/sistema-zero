import { StudioPythonAnalysisAuthorizationSchema } from '@sistemazero/core/studio/python-language-authorization'
import { Elysia } from 'elysia'
import type { LearningExecutionService } from '../../../application/learning/learning-execution.service'
import type { AuthorizePythonAnalysisService } from '../../../application/studio/authorize-python-analysis.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import {
  assertInternalCaller,
  isPrivilegedActor,
  resolveAccountId,
  resolveStudentName,
  resolveStudioFreeActor,
  resolveUserId,
} from '../auth'
import { AudienceQuery } from '../dtos'
import type { LearnerSubjectFactory } from '../learner-subject'
import {
  nativeLearningExecutionRequest,
  type SchoolLearningRequestFactory,
} from '../learning-execution-request'

export function studioPythonAnalysisRoutes(deps: {
  service?: AuthorizePythonAnalysisService
  lesson: Pick<LearningExecutionService, 'lessonRuntime'>
  learnerSubject: LearnerSubjectFactory
  schoolLearningRequest?: SchoolLearningRequestFactory
  internalToken?: string
}) {
  return new Elysia({ name: 'studio-python-analysis' })
    .onBeforeHandle(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['Cache-Control'] = 'private, no-store'
    })
    .post(
      '/members/studio/python-analysis',
      ({ headers, body, query }) => {
        if (body.context.kind === 'lesson') {
          const { context, ...candidate } = body
          return deps.lesson.lessonRuntime(
            nativeLearningExecutionRequest(
              headers,
              deps.learnerSubject,
              deps.schoolLearningRequest,
            ),
            context.lessonId,
            context.blockId,
            query.audience ?? 'kids',
            { ...candidate, baselineId: context.baselineId },
          )
        }
        // C2b: a sessão do crachá só analisa o projeto da aula (a fonte e a vaga da escola); o
        // Estúdio livre, a autoria e a aula ao vivo nunca abrem ao tablet da escola.
        if (headers['x-auth-kids-context'] === 'school')
          throw new AccessDeniedError('No tablet da escola a análise Python atende só a aula.')
        if (!deps.service) throw new AccessDeniedError('A análise Python não está disponível.')
        return deps.service.execute(
          {
            ...(body.context.kind === 'free'
              ? resolveStudioFreeActor(headers, query.audience ?? 'kids')
              : {}),
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            name: resolveStudentName(headers),
            privileged: isPrivilegedActor(headers),
            readOnly: Boolean(headers['x-auth-impersonator-id']),
          },
          body,
        )
      },
      { body: StudioPythonAnalysisAuthorizationSchema, query: AudienceQuery },
    )
}
