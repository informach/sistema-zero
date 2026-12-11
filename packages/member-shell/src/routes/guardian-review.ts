import {
  AcceptGuardianReviewSchema,
  GuardianReviewPageSchema,
  GuardianReviewReceiptSchema,
  OpenGuardianDisputeSchema,
  OpenGuardianRecoverySchema,
  OwnGuardianReviewQuerySchema,
  OwnGuardianReviewViewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  createGuardianRouteBoundary,
  type GuardianRoutesDependencies,
} from './guardian-route-boundary'

type Context = { params: Promise<{ id: string }> }

/** A mesma sessão documental, origem e janela da gestão normal; o caso não amplia sua autoridade. */
export function createGuardianReviewRoutes(deps: GuardianRoutesDependencies) {
  const { run, checked, body, invalid } = createGuardianRouteBoundary(deps)
  return {
    list: {
      GET: (request: Request) =>
        run(request, async (parent) => {
          const search = new URL(request.url).searchParams
          for (const key of search.keys())
            if (!['profileId', 'after', 'limit'].includes(key) || search.getAll(key).length !== 1)
              return invalid()
          const rawLimit = search.get('limit')
          if (rawLimit !== null && !/^\d+$/.test(rawLimit)) return invalid()
          const query = OwnGuardianReviewQuerySchema.safeParse({
            ...(search.has('profileId') ? { profileId: search.get('profileId') } : {}),
            after: search.get('after'),
            limit: rawLimit === null ? undefined : Number(rawLimit),
          })
          if (!query.success) return invalid()
          return checked(
            request,
            '/auth/guardian-review-cases',
            { query: query.data },
            GuardianReviewPageSchema.refine(
              (page) =>
                page.cases.length <= query.data.limit &&
                page.cases.every(
                  (view) =>
                    (!query.data.profileId || view.receipt.profileId === query.data.profileId) &&
                    (!view.canAccept || view.receipt.targetUserId === parent.userId),
                ) &&
                (page.nextCursor === null ||
                  (page.cases.length === query.data.limit &&
                    page.cases.at(-1)?.receipt.caseId === page.nextCursor)),
            ),
          )
        }),
    },
    own: {
      GET: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const caseId = IdentityUuidSchema.safeParse((await context.params).id)
          if (!caseId.success) return invalid()
          return checked(
            request,
            `/auth/guardian-review-cases/${caseId.data}`,
            {},
            OwnGuardianReviewViewSchema.refine(
              (view) =>
                view.receipt.caseId === caseId.data &&
                (!view.canAccept || view.receipt.targetUserId === parent.userId),
            ),
          )
        }),
    },
    dispute: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const profileId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = OpenGuardianDisputeSchema.omit({ profileId: true }).safeParse(
            await body(request),
          )
          if (!profileId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/profiles/${profileId.data}/guardian-disputes`,
            { method: 'POST', body: input.data },
            GuardianReviewReceiptSchema.refine(
              (receipt) =>
                receipt.caseId === input.data.requestId &&
                receipt.profileId === profileId.data &&
                receipt.targetUserId === input.data.targetUserId &&
                receipt.operation === input.data.operation &&
                receipt.reason === 'dispute',
            ),
            201,
          )
        }),
    },
    recover: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const profileId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = OpenGuardianRecoverySchema.omit({ profileId: true }).safeParse(
            await body(request),
          )
          if (!profileId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/profiles/${profileId.data}/guardian-recoveries`,
            { method: 'POST', body: input.data },
            GuardianReviewReceiptSchema.refine(
              (receipt) =>
                receipt.caseId === input.data.requestId &&
                receipt.profileId === profileId.data &&
                receipt.targetUserId === parent.userId &&
                receipt.operation === 'recognize_guardianship' &&
                receipt.reason === 'recovery',
            ),
            201,
          )
        }),
    },
    accept: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const caseId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = AcceptGuardianReviewSchema.omit({ caseId: true }).safeParse(
            await body(request),
          )
          if (!caseId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/guardian-review-cases/${caseId.data}/accept`,
            { method: 'POST', body: input.data },
            GuardianReviewReceiptSchema.refine(
              (receipt) =>
                receipt.caseId === caseId.data &&
                receipt.targetUserId === parent.userId &&
                receipt.operation === 'recognize_guardianship' &&
                receipt.state === 'approved' &&
                receipt.version === input.data.expectedVersion + 1,
            ),
          )
        }),
    },
  }
}
