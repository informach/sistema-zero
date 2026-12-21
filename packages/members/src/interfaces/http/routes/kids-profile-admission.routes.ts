import { UnauthorizedError } from '@sistemazero/core/http'

import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'

import { FamilyLearnerMaterializationCommandSchema } from '@sistemazero/core/profile-admission'

import {
  InstitutionalProfileAdmissionCommandSchema,
  SchoolProvisionalWorkReceiptSchema,
  SchoolProvisionalWorkRequestSchema,
} from '@sistemazero/core/profile-admission/institutional-admission'

import { LearnerMaterializationV2CommandSchema } from '@sistemazero/core/profile-admission/materialization-v2'

import { Elysia, t } from 'elysia'

import type { KidsProfileAdmissionService } from '../../../application/kids-journey/kids-profile-admission.service'

import type { SchoolProvisionalWorkReader } from '../../../domain/ports/school-provisional-work.port'

import { SchoolAccessUnavailableError } from '../../../domain/school-access/school-access.errors'

import { assertInternalCaller } from '../auth'

/** Private direct Auth→Members route; never registered in the public API gateway. */

export function kidsProfileAdmissionRoutes(deps: {
  service: KidsProfileAdmissionService

  admissionToken: string | undefined

  /** Revisão final da Escola: sem o leitor, a rota responde 503 e o Auth recusa ligar o perfil. */
  schoolProvisionalWork?: SchoolProvisionalWorkReader
}) {
  const provisionalWork = deps.schoolProvisionalWork

  return (
    new Elysia({ prefix: '/members/internal/kids-journey' })

      .onTransform(({ headers, set, request }) => {
        set.headers['cache-control'] = 'private, no-store'

        // Unlike general local S2S helpers, missing admission configuration always fails closed.

        if (!deps.admissionToken) throw new UnauthorizedError('Profile admission is not configured')

        assertInternalCaller(headers['x-internal-token'], deps.admissionToken)

        if (
          new URL(request.url).pathname.endsWith('/materializations/v2') &&
          headers['x-consumer-id'] !== 'auth-family-admission'
        )
          throw new UnauthorizedError('Consumidor de materialização inválido')

        if (
          headers.authorization ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Profile admission requires the Auth service context')
      })

      .post(
        '/admission',

        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'

          const receipt = await deps.service.initialize(body)

          if (!receipt) {
            set.status = 202

            return { status: 'not_ready' as const }
          }

          return receipt
        },

        {
          body: t.Object(
            {
              userId: t.String({ pattern: IDENTITY_UUID_PATTERN }),

              accountId: t.String({ pattern: IDENTITY_UUID_PATTERN }),
              authCreatedAtUTC6: t.Optional(
                t.String({
                  format: 'date-time',
                  pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$',
                }),
              ),
            },

            { additionalProperties: false },
          ),
        },
      )

      // C3: o perfil que a família assumiu da escola (origem institucional, conta criadora nula).
      .post(
        '/admission/institutional',
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const receipt = await deps.service.initializeInstitutional(body)
          if (!receipt) {
            set.status = 202
            return { status: 'not_ready' as const }
          }
          return receipt
        },
        { body: InstitutionalProfileAdmissionCommandSchema },
      )

      // Revisão final da Escola: o perfil provisório já tem trabalho da escola? O Auth pergunta antes
      // de ligar o perfil da família no resgate do bilhete (`link_existing`).
      .post(
        '/school-provisional-work',
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!provisionalWork) throw new SchoolAccessUnavailableError()
          return SchoolProvisionalWorkReceiptSchema.parse({
            purpose: body.purpose,
            profileId: body.profileId,
            hasWork: await provisionalWork.hasWork(body.profileId),
          })
        },
        { body: SchoolProvisionalWorkRequestSchema },
      )

      .post(
        '/materializations',

        ({ set }) => {
          set.headers['cache-control'] = 'private, no-store'

          // O formato V1 continua legível; sem geração não cria efeitos canônicos novos.

          set.status = 202

          return { status: 'not_ready' as const }
        },

        { body: FamilyLearnerMaterializationCommandSchema.unwrap() },
      )

      .post(
        '/materializations/v2',
        async ({ headers, body, set }) => {
          if (headers['x-consumer-id'] !== 'auth-family-admission')
            throw new UnauthorizedError('Consumidor de materialização inválido')

          const receipt = await deps.service.initializeLearnerV2(body)

          if (!receipt) {
            set.status = 202
            return { status: 'not_ready' as const }
          }

          return receipt
        },
        { body: LearnerMaterializationV2CommandSchema },
      )
  )
}
