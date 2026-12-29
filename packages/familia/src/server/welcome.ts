import {
  type AdultPublicIdentityView,
  AdultPublicIdentityViewSchema,
  FamilyWelcomeAudienceSchema,
  FamilyWelcomePurposesSchema,
  welcomeAudienceForPurposes,
} from '@sistemazero/core/family-membership'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { proximoPasso } from '@/lib/welcome-next'

/**
 * As boas-vindas do adulto no Sistema Zero Família (proposta Família, 1.8): cada adulto completa
 * o nome do certificado (privado, `PATCH /auth/me`) e escolhe o apelido público; a pergunta "para
 * quem é" é opcional e só organiza o Início (`PUT /auth/me/public-identity`). Pular a pergunta não
 * pula o nome nem o apelido. Só a conta adulta própria: suporte, perfil e sessão do Kids, nunca.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é a rota (`app/api/familia/boas-vindas/route.ts`).
 */
type Upstream = { status: number; body: unknown }

export type WelcomeDeps = {
  getSession: () => Promise<SessionUser | null>
  updateName: (name: { firstName: string; lastName: string }) => Promise<Upstream>
  saveIdentity: (body: {
    nickname: string
    welcomeAudience?: z.infer<typeof FamilyWelcomeAudienceSchema>
    welcomePurposes?: z.infer<typeof FamilyWelcomePurposesSchema>
    expectedVersion: number
    requestId: string
  }) => Promise<Upstream>
}

const NamePart = z.string().trim().min(1).max(100)

export const WelcomeBodySchema = z.strictObject({
  firstName: NamePart,
  lastName: NamePart,
  /** A régua fina do apelido é do Auth (com o e-mail e o nome do dono); aqui só o tamanho. */
  nickname: z.string().max(64),
  /** `null`: a pessoa pulou a pergunta; a resposta anterior, se houver, fica como estava. */
  welcomeAudience: FamilyWelcomeAudienceSchema.nullable(),
  /** Mesa da família, lote 6: as marcações na ordem em que a pessoa marcou (o Auth guarda). */
  welcomePurposes: FamilyWelcomePurposesSchema.optional(),
  expectedVersion: z.number().int().min(0).max(2_147_483_647),
  requestId: z.uuid(),
})

/* Links de retorno e edição são tratados na tela. Aqui vale a escolha do primeiro acesso. */
export function welcomeDestination(
  audience: AdultPublicIdentityView['welcomeAudience'],
  purposes?: AdultPublicIdentityView['welcomePurposes'],
): string {
  return proximoPasso({ returnTo: null, editar: false, audience, purposes: new Set(purposes) })
    .destino
}

function refuse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: { 'cache-control': 'private, no-store' } },
  )
}

/** O erro do upstream, sem nunca devolver o corpo cru: só o código e a frase dele. */
function upstreamError(result: Upstream) {
  const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  const code = typeof error?.code === 'string' ? error.code : 'SERVICE_UNAVAILABLE'
  const message = typeof error?.message === 'string' ? error.message : undefined
  const status = result.status >= 400 && result.status < 600 ? result.status : 503
  return refuse(code, status, message)
}

export function createWelcomeRoute(deps: WelcomeDeps) {
  return {
    POST: async (req: Request) => {
      const session = await deps.getSession()
      if (!session) return refuse('UNAUTHENTICATED', 401)
      if (session.act) return refuse('IMPERSONATION_FORBIDDEN', 403)
      if (session.kids || session.activeProfile) return refuse('OWN_ACCOUNT_REQUIRED', 403)
      // O cookie pode ter mudado em outra aba; o formulário pertence à conta que o abriu.
      // Conferir antes das duas gravações, inclusive antes de atualizar o nome privado.
      if (req.headers.get('x-sz-viewer') !== session.id) return refuse('SESSION_CHANGED', 409)
      const body = WelcomeBodySchema.safeParse(await req.json().catch(() => null))
      if (!body.success) return refuse('INVALID_INPUT', 400)
      const { firstName, lastName, nickname, welcomePurposes, expectedVersion, requestId } =
        body.data
      // Com as marcações, a resposta é a derivada delas (a mesma regra do Auth).
      const welcomeAudience = welcomePurposes
        ? welcomeAudienceForPurposes(new Set(welcomePurposes), body.data.welcomeAudience)
        : body.data.welcomeAudience
      // O nome antes: o Auth confere o apelido contra o nome completo ATUAL do dono.
      if (firstName !== session.firstName || lastName !== session.lastName) {
        const named = await deps.updateName({ firstName, lastName })
        if (named.status < 200 || named.status >= 300) return upstreamError(named)
      }
      const saved = await deps.saveIdentity({
        nickname,
        ...(welcomeAudience ? { welcomeAudience } : {}),
        ...(welcomePurposes ? { welcomePurposes } : {}),
        expectedVersion,
        requestId,
      })
      if (saved.status < 200 || saved.status >= 300) return upstreamError(saved)
      const identity = AdultPublicIdentityViewSchema.safeParse(saved.body)
      if (!identity.success) return refuse('SERVICE_UNAVAILABLE', 503)
      return NextResponse.json(
        {
          ok: true,
          identity: identity.data,
          // A resposta DE AGORA decide o próximo passo; quem pulou vai ao Início.
          next: welcomeDestination(welcomeAudience, welcomePurposes),
        },
        { headers: { 'cache-control': 'private, no-store' } },
      )
    },
  }
}
