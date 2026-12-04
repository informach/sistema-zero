import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * Criar a conta de adulto no Família (a família que chega pelas portas do funil sem conta). Usa o
 * cadastro público do Auth (`POST /auth/register`, o mesmo do cadastro do responsável no Kids) e
 * depois ENTRA com o mesmo e-mail e senha pelo login do Família, que abre a sessão regular do app
 * (o cadastro não abre: não recebe `app`). A sessão do cadastro é encerrada logo em seguida;
 * nenhum token dela fica no navegador. Criar a conta não assina nada, não aceita convite e não
 * vincula criança.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é `account-signup-routes.ts`.
 */
type Upstream = { status: number; body: unknown }
type Tokens = z.infer<typeof TokensSchema>

export type AccountSignupDeps = {
  getSession: () => Promise<SessionUser | null>
  register: (body: Record<string, string>) => Promise<Upstream>
  login: (email: string, password: string) => Promise<Upstream>
  logout: (refreshToken: string) => Promise<boolean>
  setSession: (tokens: Tokens) => Promise<NextResponse | null>
  logError: (event: string) => void
}

const Input = z.strictObject({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(200),
})
const TokensSchema = z.object({
  accessToken: z.string().min(1).max(32768),
  refreshToken: z.string().min(1).max(4096),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number().int().positive(),
  refreshExpiresIn: z.number().int().positive(),
})
const Issued = z.object({ user: z.object({ email: z.string() }), tokens: TokensSchema })

const PRIVATE = { 'cache-control': 'private, no-store' }

function refuse(code: string, status: number, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: PRIVATE })
}

const CREATED =
  'Sua conta foi criada. Entre com o e-mail e a senha que você acabou de escolher para continuar.'

/** A frase da política de senha do Auth, só quando é a régua conhecida. */
function passwordMessage(body: unknown): string {
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message
  const minimum =
    typeof message === 'string'
      ? /^A senha deve ter ao menos ([1-9][0-9]{0,2}) caracteres$/.exec(message)
      : null
  return minimum
    ? `A senha deve ter ao menos ${minimum[1]} caracteres.`
    : 'Confira os dados. A senha precisa seguir a regra de segurança do Sistema Zero.'
}

export function createAccountSignupRoute(deps: AccountSignupDeps) {
  return {
    POST: async (req: Request) => {
      const current = await deps.getSession()
      if (current?.act)
        return refuse(
          'IMPERSONATION_FORBIDDEN',
          403,
          'Saia do acesso da equipe para criar uma conta.',
        )
      if (current)
        return refuse('ALREADY_SIGNED_IN', 409, 'Você já está na sua conta. Recarregue a página.')
      const raw = await req.text().catch(() => '')
      if (raw.length > 4096)
        return refuse('INVALID_INPUT', 400, 'Confira os dados e tente de novo.')
      let body: unknown = null
      try {
        body = raw ? JSON.parse(raw) : null
      } catch {
        body = null
      }
      const parsed = Input.safeParse(body)
      if (!parsed.success)
        return refuse('INVALID_INPUT', 400, 'Confira o nome, o e-mail e a senha.')
      const { email, password, firstName, lastName } = parsed.data

      const registered = await deps.register({
        email,
        password,
        firstName,
        lastName,
        source: 'familia',
      })
      if (registered.status === 409)
        return refuse(
          'EMAIL_ALREADY_IN_USE',
          409,
          'Já existe uma conta com este e-mail. Entre com ela (dá para entrar pelo código do e-mail).',
        )
      if (registered.status === 400)
        return refuse('INVALID_PASSWORD', 400, passwordMessage(registered.body))
      if (registered.status === 429)
        return refuse(
          'TOO_MANY_ATTEMPTS',
          429,
          'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
        )
      if (registered.status !== 201)
        return refuse(
          'SERVICE_UNAVAILABLE',
          503,
          'Não conseguimos criar a conta agora. Tente de novo em alguns minutos.',
        )

      // A sessão do cadastro não é a do Família: encerra já (falhar aqui só deixa a sessão órfã
      // expirar no Auth; nada dela chegou ao navegador).
      const issued = Issued.safeParse(registered.body)
      if (
        issued.success &&
        !(await deps.logout(issued.data.tokens.refreshToken).catch(() => false))
      )
        deps.logError('familia.signup.registration_session_not_retired')
      if (!issued.success || issued.data.user.email.toLowerCase() !== email)
        return refuse('ACCOUNT_CREATED', 503, CREATED)

      const login = await deps.login(email, password)
      const tokens =
        login.status === 200
          ? TokensSchema.safeParse((login.body as { tokens?: unknown } | null)?.tokens)
          : null
      if (!tokens?.success) return refuse('ACCOUNT_CREATED', 503, CREATED)
      const failed = await deps.setSession(tokens.data)
      if (failed) return refuse('ACCOUNT_CREATED', 503, CREATED)
      return NextResponse.json({ ok: true }, { status: 201, headers: PRIVATE })
    },
  }
}
