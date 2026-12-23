import { createHash } from 'node:crypto'
import { EXIT_REASONS, type ExitReason } from '@sistemazero/core/business-metrics'
import { ConversationReceiptSchema } from '@sistemazero/core/conversations'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  MarkCourseIdeaDoneBodySchema,
  PutCourseNextStepBodySchema,
} from '@sistemazero/core/learning-identity'
import { parseParentControlsPatch } from '@sistemazero/core/parent-controls'
import { StudentTestRunInputSchema } from '@sistemazero/core/studio/student-test-runs'
import { isUsageTabId } from '@sistemazero/core/usage-time'
import { captureCourseDownloadRead } from '../server/course-download-read'
import { createFamilyLearnerList } from '../server/family-learner-list'
import { createAvatarFileRoutes } from './avatar-files'
import { createCourseHelpTranscriptsRoutes } from './course-help-transcripts'
import { createGalleryDeliveryRoutes } from './gallery-delivery'
import { createGamificationLeagueRoutes } from './gamification-league'
import { createLearningRoutes } from './learning'
import { createLessonDrawingRoutes } from './lesson-drawing'
import { createMoradaFileRoutes } from './morada-files'
import { createMoradaBuyRoutes, createMoradaHouseRoutes } from './morada-house'
import { createMultiplayerRoutes } from './multiplayer'
import { createMultiplayerGuardianRoomsRoutes } from './multiplayer-guardian-rooms'
import { createParentChildrenStatsRoute } from './parent-children-stats'
import { createPintaLessonDeliveryRoutes } from './pinta-lesson-delivery'
import { createPintaLessonModelReadRoute, createPintaLessonReadRoutes } from './pinta-lesson-read'
import {
  createProfilePreferencesRoutes,
  createSchoolProfilePreferencesRoutes,
} from './profile-preferences'
import { replaceSessionLogin } from './session-login'
import { createStudioFreeRuntimeRoutes } from './studio-free-runtime'
import { createStudioLessonRuntimeRoutes } from './studio-lesson-runtime'
import 'server-only'
import { redirect } from 'next/navigation'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { isSameOriginRequest } from '../lib/csrf'
import {
  DIRECT_DELIVERY_MIN_BYTES,
  resolveDownloadMedia,
  WATERMARK_MAX_BYTES,
} from '../lib/download-mime'
import { getEnv } from '../lib/env'
import { documentMatchesParentSession, parentSessionOf } from '../lib/parent-session'
import { redactProfilesForProfileSession } from '../lib/profile-redaction'
import { IMPERSONATION_MODES, PAYMENT_KINDS } from '../lib/types'
import { watermarkIdentity } from '../lib/watermark-identity'
import type { AuthClient, MembersClient, PaymentsClient, ProfilesClient } from '../server/clients'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningCourseDeliverySession } from '../server/learning-course-delivery-session'
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  type MediaModule,
  mediaErrorResponse,
  optimizeAndStoreAvatar,
  rejectOversizedRequest,
  removeStaleAvatars,
  removeStoredAvatar,
} from '../server/media'
import { presignWatermarkedPdf, watermarkedPdfInline } from '../server/private-delivery'
import {
  bufferFromStream,
  r2GetObjectPrivate,
  r2HeadObjectPrivate,
  r2PresignGetPrivate,
  r2PresignGetUgc,
} from '../server/r2'
import type { SchoolTabletModule } from '../server/school-tablet'
import type { SessionModule } from '../server/session'
import { watermarkImage } from '../server/watermark'
import { WatermarkUnavailableError } from '../server/watermark-error'
import { WATERMARK_WAIT_TIMEOUT_MS, watermarkGate } from '../server/watermark-queue'

const R2_PRIVATE_PREFIX = 'r2priv:'

/** Id de item do quarto (o quarto ainda usa os ids com hífen). */
const AVATAR_SLUG = z.string().regex(/^[a-z0-9-]{1,64}$/)
/**
 * O avatar do pack (encaixe → peça, e o filtro). O members confere peças, combinações e posse; aqui
 * só a forma. Os ids do pack têm `_`.
 */
const AvatarConfigSchema = z.object({
  slots: z.record(z.string().regex(/^[a-z_]{1,40}$/), z.string().regex(/^[a-z0-9_-]{1,96}$/)),
  filter: z.enum(['girl', 'boy', 'all']).optional(),
  /** O enquadramento escolhido na Cabine de fotos (rosto ou corpo inteiro). */
  framing: z.enum(['face', 'body']).optional(),
})

/** Estado do quarto (o members canonicaliza contra o inventário/paleta — aqui só forma). */
const HEX_COLOR = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const RoomStateSchema = z.object({
  theme: AVATAR_SLUG,
  placedItems: z
    .array(
      z.object({
        itemId: AVATAR_SLUG,
        x: z.number().int().min(0).max(64),
        y: z.number().int().min(0).max(64),
        // União de literais (não z.number) → o tipo inferido é 0|1|2|3, casando RoomPlacedItem.
        rot: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(),
        wall: z.union([z.literal('left'), z.literal('right')]).optional(),
        // Superfícies (24/07): item EM CIMA de outro (o members valida pai/nicho/posse).
        on: AVATAR_SLUG.optional(),
        slot: z.number().int().min(0).max(32).optional(),
      }),
    )
    .max(60),
  pet: AVATAR_SLUG.nullable(),
  wallColors: z.object({ left: HEX_COLOR.optional(), right: HEX_COLOR.optional() }).optional(),
  floor: AVATAR_SLUG.optional(),
  lighting: AVATAR_SLUG.optional(),
})

/** Janela de férias (ou null/null p/ limpar) — o members revalida ordem/teto. */
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const VacationSchema = z.object({
  from: z.string().regex(ISO_DATE_RE).nullable(),
  to: z.string().regex(ISO_DATE_RE).nullable(),
})

export interface ShellRoutesDeps {
  session: SessionModule
  gateway: GatewayModule
  auth: AuthClient
  members: MembersClient
  payments: PaymentsClient
  profiles: ProfilesClient
  media: MediaModule
  /** Nome do cookie que espelha a cor escolhida (ver `lib/palette-cookie`). */
  paletteCookie: string
  /** Só a composição Kids fornece o transporte próprio da sessão de crachá. */
  schoolTablet?: Pick<SchoolTabletModule, 'readSession' | 'gatewayFetch'>
}

export type ShellRoutes = ReturnType<typeof createShellRoutes>

// ── Helpers compartilhados pelos handlers ────────────────────────────────────

/** Extensão segura derivada da key do bucket (fallback: sem extensão). */
function extensionFromKey(key: string): string | null {
  const ext = key.split('.').pop()?.toLowerCase() ?? ''
  return /^[a-z0-9]{1,8}$/.test(ext) && key.includes('.') ? ext : null
}

/** Nome ASCII-seguro p/ o Content-Disposition (espelha o admin media.ts). */
function sanitizeFilename(filename: string): string {
  return (
    filename
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '') // remove diacríticos combinantes (ã → a)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-{2,}/g, '-')
      .slice(0, 120) || 'material'
  )
}

function clampInt(raw: string | null, def: number, min: number, max: number): number {
  const n = Number(raw)
  if (!Number.isInteger(n)) return def
  return Math.min(Math.max(n, min), max)
}

// ── Schemas (espelham os TypeBox dos serviços) ──────────────────────────────

const LoginBody = z.object({ email: z.string().email(), password: z.string().min(1) })

const UpdateMeBody = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  // Telefone é OBRIGATÓRIO no perfil (todo comprador o cadastra na compra):
  // a borda não aceita limpar (null) e exige o formato só-dígitos BR que o
  // funil grava no auth (DDD + número). O auth segue genérico de propósito.
  phone: z
    .string()
    .regex(/^\d{10,11}$/)
    .optional(),
})

const ChangePasswordBody = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(1).max(200),
})

const ForgotPasswordBody = z.object({ email: z.string().email() })

const ResetPasswordBody = z.object({
  token: z.string().min(10).max(512),
  newPassword: z.string().min(1).max(200),
})

const RequestOtpBody = z.object({
  email: z.string().email(),
  purpose: z.enum(['sign_in', 'password_reset']),
})

const VerifyOtpBody = z.object({ email: z.string().email(), code: z.string().min(4).max(12) })

const ResetOtpBody = z.object({
  email: z.string().email(),
  code: z.string().min(4).max(12),
  newPassword: z.string().min(1).max(200),
})

// ── Perfis (estilo Netflix) — espelham os DTOs do auth ──────────────────────
const ProfileName = z.string().trim().min(1).max(60)
const ProfileWhatsapp = z.string().trim().max(20).nullable().optional()
// Data de nascimento (AAAA-MM-DD; sanidade/faixa de idade são do auth). A
// autorização "só os pais" é da rota do auth — aqui é só pass-through validado.
// Obrigatória na criação e impossível de apagar na edição desde 23/10/2026.
const ProfileBirthDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const CreateProfileBody = z.object({
  requestId: z.uuid(),
  name: ProfileName,
  publicNickname: z.string().trim().min(2).max(40).optional(),
  whatsapp: ProfileWhatsapp,
  birthDate: ProfileBirthDate,
  // O pai decide o perfil público já na criação (tutorial de 1º acesso, 08/2026);
  // o auth aceita o campo no create e a rota de lá é parent-only por construção.
  publicProfileEnabled: z.boolean().optional(),
  // A criança pode falar em vez de escrever para a equipe (14/10/2026). Só os pais decidem: a
  // regra (e o login recente para LIGAR) é do auth.
  voiceInputEnabled: z.boolean().optional(),
})
const UpdateProfileBody = z
  .object({
    name: ProfileName.optional(),
    publicNickname: z.string().trim().min(2).max(40).optional(),
    whatsapp: ProfileWhatsapp,
    birthDate: ProfileBirthDate.optional(),
    publicProfileEnabled: z.boolean().optional(),
    voiceInputEnabled: z.boolean().optional(),
  })
  .refine(
    (b) =>
      b.name !== undefined ||
      b.publicNickname !== undefined ||
      b.whatsapp !== undefined ||
      b.birthDate !== undefined ||
      b.publicProfileEnabled !== undefined ||
      b.voiceInputEnabled !== undefined,
    'Nada para atualizar',
  )
const ExitProfileBody = z.object({ password: z.string().min(1).max(200) })

const FeedbackAnswer = z.enum(['yes', 'no', 'unsure'])

// Espelha o TypeBox do members (CourseRatingBody): nota nos 9 valores válidos,
// comment ≤5000, feedback STRICT com as 6 chaves fixas.
const CourseRatingBody = z.object({
  rating: z.union([
    z.literal(1),
    z.literal(1.5),
    z.literal(2),
    z.literal(2.5),
    z.literal(3),
    z.literal(3.5),
    z.literal(4),
    z.literal(4.5),
    z.literal(5),
  ]),
  comment: z.string().max(5000).nullable().optional(),
  feedbackAnswers: z
    .object({
      importantInfo: FeedbackAnswer.optional(),
      clearExplanations: FeedbackAnswer.optional(),
      engagingInstructor: FeedbackAnswer.optional(),
      enoughPractice: FeedbackAnswer.optional(),
      meetsExpectations: FeedbackAnswer.optional(),
      knowledgeable: FeedbackAnswer.optional(),
    })
    .strict()
    .nullable()
    .optional(),
})

const VideoPositionBody = z.object({
  courseSlug: z.string().min(1).max(200),
  positionSeconds: z.number().int().min(0).max(100_000),
})

const ParentReportPrefsBody = z.object({
  disabled: z.boolean(),
})

const ImpersonationModeBody = z.object({ mode: z.enum(IMPERSONATION_MODES) })

/** Resposta do aluno numa conversa com o professor (o members revalida ≤1000 + trim). */
const TeacherReplyBody = z.strictObject({
  id: z.uuid(),
  body: z.string().trim().min(1).max(1000),
  // O texto veio da fala transcrita (botão "Falar" do Kids): a equipe vê o chip "falado".
  spoken: z.boolean().optional(),
})

const invalidInput = () => NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
/** O cancelamento pela conta aceita o motivo da saída, se a família quiser contar. */
const CancelReasonBody = z.object({ reason: z.enum(EXIT_REASONS).optional() }).strict()
/** Pausa mensal da família (proposta Família): lembrete em 30 ou 60 dias, nada mais. */
const PauseSubscriptionBody = z
  .object({ reminderDays: z.union([z.literal(30), z.literal(60)]) })
  .strict()

/** Valida ids de path (perfil etc.) ANTES de tocar gateway/R2 — fail-fast e não
 * deixa um id forjado virar prefixo de chave no R2 (ex.: avatarSnapshot). */
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/**
 * Handlers dos Route Handlers `/api/*` dos apps de área do aluno — a LÓGICA
 * inteira vive aqui (community e community-kids consomem os MESMOS handlers; um
 * fix de segurança pousa num lugar só). Cada `route.ts` do app vira 1-3 linhas:
 * `export const { POST } = shell.routes.authLogin`.
 */
export function createShellRoutes(deps: ShellRoutesDeps) {
  const { session, gateway, auth, members, payments, profiles, media, paletteCookie } = deps

  const impersonationReadonly = () =>
    NextResponse.json(
      {
        error: {
          code: 'IMPERSONATION_READONLY',
          message: 'Sessão de suporte é somente-leitura.',
        },
      },
      { status: 403 },
    )

  const impersonationCredentialsForbidden = () =>
    NextResponse.json(
      {
        error: {
          code: 'IMPERSONATION_CREDENTIALS_FORBIDDEN',
          message: 'Credenciais não podem ser alteradas em uma sessão de suporte.',
        },
      },
      { status: 403 },
    )

  async function requireWritableSession(): Promise<NextResponse | null> {
    const user = await session.getSession()
    return isReadonlyImpersonation(user) ? impersonationReadonly() : null
  }

  async function requireOwnBillingSession(): Promise<NextResponse | null> {
    const user = await session.getSession()
    if (!user) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 })
    if (user.act || user.kids?.kind === 'student')
      return NextResponse.json({ error: { code: 'BILLING_ACCOUNT_REQUIRED' } }, { status: 403 })
    return null
  }

  // ── Auth ──────────────────────────────────────────────────────────────────

  const replaceLogin = (tokens: import('../server/session').AuthTokens) =>
    replaceSessionLogin(session, gateway, tokens)

  /**
   * Login do aluno: qualquer conta ATIVA entra (inclusive `customer` — diferente
   * do admin, que filtra papel). Conta inativa → 403 do auth → INACTIVE.
   */
  const authLogin = {
    POST: async (req: Request) => {
      const parsed = LoginBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()

      const { status, body } = await gateway.loginRequest(parsed.data.email, parsed.data.password)

      if (status === 403) {
        return NextResponse.json({ error: { code: forbiddenLoginCode(body) } }, { status: 403 })
      }
      // NÃO mascarar erro de upstream como credencial inválida (já atrapalhou
      // diagnóstico): 429 = rate-limit do gateway (20/min/IP); 5xx = indisponível.
      if (status === 429) {
        return NextResponse.json({ error: { code: 'TOO_MANY_ATTEMPTS' } }, { status: 429 })
      }
      if (status >= 500) {
        return NextResponse.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      if (status !== 200 || !body?.tokens || !body?.user) {
        return NextResponse.json({ error: { code: 'INVALID_CREDENTIALS' } }, { status: 401 })
      }

      const failed = await replaceLogin(body.tokens)
      if (failed) return failed
      return NextResponse.json({ ok: true })
    },
  }

  const authLogout = {
    POST: async () => {
      const refresh = await session.getRefreshToken()
      if (refresh && !(await gateway.logoutRequest(refresh))) {
        return NextResponse.json(
          {
            error: {
              code: 'SESSION_REVOKE_FAILED',
              message: 'Não foi possível encerrar a sessão. Tente novamente.',
            },
          },
          { status: 503 },
        )
      }
      await session.clearSessionCookies()
      return NextResponse.json({ ok: true })
    },
  }

  const authImpersonationMode = {
    POST: async (req: Request) => {
      const user = await session.getSession()
      // A área da criança vista pelo suporte (`kids.support`) é sempre só leitura.
      if (user?.kids)
        return NextResponse.json(
          { error: { code: 'IMPERSONATION_READONLY', message: 'Esta sessão de suporte só olha.' } },
          { status: 403 },
        )
      if (!user?.act) {
        return NextResponse.json(
          { error: { code: 'IMPERSONATION_REQUIRED', message: 'Sessão de suporte necessária.' } },
          { status: 403 },
        )
      }
      const parsed = ImpersonationModeBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const refreshToken = await session.getRefreshToken()
      if (!refreshToken) {
        return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
      }

      const { status, body } = await gateway.changeImpersonationMode(refreshToken, parsed.data.mode)
      if (status === 200 && body?.tokens) {
        await session.setAccessCookie(body.tokens)
        return NextResponse.json({ ok: true, mode: parsed.data.mode })
      }
      return NextResponse.json(body ?? { error: { code: 'MODE_CHANGE_FAILED' } }, {
        status: status === 200 ? 502 : status,
      })
    },
  }

  /** Edita o perfil do PRÓPRIO aluno (nome/telefone — e-mail não é editável). */
  const authMe = {
    PATCH: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = UpdateMeBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await auth.updateMe(parsed.data)
      return NextResponse.json(body, { status })
    },
  }

  /**
   * Troca a senha logado (exige a atual). O auth revoga TODAS as sessões —
   * limpamos os cookies aqui também; o cliente redireciona ao login.
   */
  const authMePassword = {
    POST: async (req: Request) => {
      // Credenciais nunca são alteradas dentro de impersonação, mesmo em write.
      const user = await session.getSession()
      if (user?.act) return impersonationCredentialsForbidden()
      const parsed = ChangePasswordBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await auth.changeMyPassword(parsed.data)
      if (status === 200) await session.clearSessionCookies()
      return NextResponse.json(body, { status })
    },
  }

  /**
   * Recuperação por LINK. Anti-enumeração vale p/ a resposta do AUTH (sempre
   * 200) — NÃO p/ falha de infra: 429/5xx engolidos virariam "e-mail enviado"
   * sem e-mail nunca chegar (mesma regra do OTP).
   */
  const authForgotPassword = {
    POST: async (req: Request) => {
      const parsed = ForgotPasswordBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      let upstream: GatewayResponse | null = null
      try {
        upstream = await auth.forgotPassword(parsed.data.email)
      } catch {
        upstream = null // rede/timeout → indisponível
      }
      if (upstream?.status === 429) {
        return NextResponse.json({ error: { code: 'TOO_MANY_ATTEMPTS' } }, { status: 429 })
      }
      if (!upstream || upstream.status >= 500) {
        return NextResponse.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      return NextResponse.json({ ok: true })
    },
  }

  const authResetPassword = {
    POST: async (req: Request) => {
      const parsed = ResetPasswordBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await auth.resetPassword(parsed.data.token, parsed.data.newPassword)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Pede um código OTP. Anti-enumeração vale p/ a resposta do AUTH (sempre 200)
   * — NÃO p/ falha de infra: 429 (rate limit do gateway, 5/min/IP) e 5xx
   * engolidos virariam "código enviado" sem código nunca chegar. A UI distingue.
   */
  const authOtpRequest = {
    POST: async (req: Request) => {
      const parsed = RequestOtpBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      let upstream: GatewayResponse | null = null
      try {
        upstream = await auth.requestOtp(
          parsed.data.email,
          parsed.data.purpose,
          session.audience === 'kids' ? 'kids' : 'main',
        )
      } catch {
        upstream = null // rede/timeout → indisponível
      }
      if (upstream?.status === 429) {
        return NextResponse.json({ error: { code: 'TOO_MANY_ATTEMPTS' } }, { status: 429 })
      }
      if (!upstream || upstream.status >= 500) {
        return NextResponse.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      return NextResponse.json({ ok: true })
    },
  }

  /**
   * Login por OTP (passwordless): qualquer conta ATIVA entra. Código inválido/
   * expirado → 401. Em sucesso, grava os cookies de sessão (igual ao login).
   */
  const authOtpVerify = {
    POST: async (req: Request) => {
      const parsed = VerifyOtpBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()

      const { status, body } = await gateway.verifyOtpRequest(parsed.data.email, parsed.data.code)
      if (status === 403) {
        // O auth distingue dois 403: conta INATIVA × conta da EQUIPE sem senha (a senha é
        // opcional para o cliente desde 15/11/2026, mas a equipe precisa dela para operar).
        // Repassar o code real deixa a UI orientar "crie sua senha em Esqueci minha senha".
        return NextResponse.json({ error: { code: forbiddenLoginCode(body) } }, { status: 403 })
      }
      // NÃO mascarar rate limit/indisponibilidade como "código inválido".
      if (status === 429) {
        return NextResponse.json({ error: { code: 'TOO_MANY_ATTEMPTS' } }, { status: 429 })
      }
      if (status >= 500) {
        return NextResponse.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      if (status !== 200 || !body?.tokens || !body?.user) {
        return NextResponse.json({ error: { code: 'INVALID_OTP' } }, { status: 401 })
      }

      const failed = await replaceLogin(body.tokens)
      if (failed) return failed
      return NextResponse.json({ ok: true })
    },
  }

  /** Recuperação de senha por OTP: consome o código e define a nova senha. */
  const authPasswordResetOtp = {
    POST: async (req: Request) => {
      const parsed = ResetOtpBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await auth.resetPasswordWithOtp(
        parsed.data.email,
        parsed.data.code,
        parsed.data.newPassword,
      )
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  // ── Avatar ────────────────────────────────────────────────────────────────

  /**
   * Troca a foto de perfil: multipart (`file`) → sharp→WebP → R2 → PATCH /auth/me
   * (via gateway) com a URL pública. O R2 é provedor externo (mesma exceção
   * consciente do admin) — o guard de sessão (ESTRITO) é feito aqui.
   */
  const meAvatar = {
    POST: async (req: Request) => {
      const user = await media.requireUploadSession(req)
      if (user instanceof NextResponse) return user

      // A foto do `/me` é da CONTA (account-only): RECUSA sessão de perfil ANTES de
      // qualquer escrita no R2. Sem isto a criança (sessão de perfil) gastava um
      // encode WebP e deixava objeto R2 órfão a cada POST — o auth recusava só o
      // PATCH de metadado DEPOIS, então `removeStaleAvatars` nunca limpava. Espelha o
      // authorize-before-write (padrão da casa p/ uploads keyados por id).
      if (user.activeProfile) {
        return NextResponse.json(
          {
            error: {
              code: 'ACCOUNT_SESSION_REQUIRED',
              message: 'A foto da conta é do responsável.',
            },
          },
          { status: 403 },
        )
      }

      // ANTES do formData(): o parse materializa o corpo inteiro em memória.
      const oversized = rejectOversizedRequest(req, MAX_IMAGE_BYTES)
      if (oversized) return oversized

      try {
        const form = await req.formData()
        const file = form.get('file')
        if (!(file instanceof File) || file.size === 0) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: 'Envie um arquivo de imagem.' } },
            { status: 400 },
          )
        }
        if (!IMAGE_MIME_TYPES.has(file.type)) {
          return NextResponse.json(
            {
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Formato inválido. Use PNG, JPG ou WebP.',
              },
            },
            { status: 400 },
          )
        }
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: 'A foto deve ter no máximo 5MB.' } },
            { status: 400 },
          )
        }

        const stored = await optimizeAndStoreAvatar(file, user.id)
        const { status, body } = await auth.updateMe({ avatarUrl: stored.url })
        if (status !== 200) {
          // PATCH falhou → o WebP recém-subido não está referenciado por ninguém:
          // reverte (best-effort) p/ não deixar órfão acumulando no bucket público.
          await removeStoredAvatar(stored.key)
          return NextResponse.json(body ?? { error: { code: 'UPDATE_FAILED' } }, { status })
        }
        // Avatar trocado com sucesso → apaga os anteriores (best-effort; sem isso
        // cada troca deixaria um objeto órfão no R2 para sempre).
        await removeStaleAvatars(user.id, stored.key)
        return NextResponse.json({ url: stored.url, user: body?.user })
      } catch (error) {
        return mediaErrorResponse(error)
      }
    },
  }

  // ── Downloads (anexos + e-book) ───────────────────────────────────────────

  /**
   * Download de material da aula com MARCA D'ÁGUA por aluno: PDFs ganham o e-mail
   * no rodapé de todas as páginas; imagens, o selo no canto. Demais formatos são
   * servidos em STREAM (sem marca e sem materializar 100MB em memória), mas só
   * por aqui (sessão + matrícula). O MIME/marca é decidido por sinais REAIS
   * (Content-Type do R2 + extensão da key — `resolveDownloadMedia`); o `fileType`
   * do anexo é texto livre do admin e não pode desligar a marca em silêncio.
   * O R2 privado é provedor externo (mesma exceção consciente do avatar) → guard
   * de sessão local ESTRITO; a AUTORIZAÇÃO real (matrícula ativa + aula
   * publicada) é do members via gateway.
   */
  const attachmentDownload = {
    GET: async (
      req: Request,
      ctx: { params: Promise<{ slug: string; lessonId: string; attachmentId: string }> },
    ) => {
      const user = await media.requireUploadSession(req)
      if (user instanceof NextResponse) return user

      const { slug, lessonId, attachmentId } = await ctx.params
      const downloadQuery = new URL(req.url).searchParams
      const blockId = downloadQuery.get('blockId')
      const itemId = downloadQuery.get('itemId')
      const viewerId = downloadQuery.get('viewerId')
      const blockRevision = downloadQuery.get('blockRevision')
      if (
        (blockId !== null || itemId !== null || viewerId !== null || blockRevision !== null) &&
        (!z.uuid().safeParse(blockId).success ||
          !z.uuid().safeParse(itemId).success ||
          !/^[0-9a-f]{32}$/.test(blockRevision ?? '') ||
          viewerId !== user.id)
      )
        return NextResponse.json(
          {
            error: {
              code: 'INVALID_ATTACHMENT',
              message: 'Abra o material de novo pela página dele.',
            },
          },
          { status: 400 },
        )
      const downloadStarted = Date.now()
      const resolved = await members.resolveAttachment(slug, lessonId, attachmentId)
      if (resolved.status !== 200 || !resolved.body) {
        return NextResponse.json(
          resolved.body ?? { error: { code: 'NOT_FOUND', message: 'Material não encontrado' } },
          { status: resolved.status === 200 ? 502 : resolved.status },
        )
      }

      const { label, storageRef } = resolved.body
      let downloadRead: ReturnType<typeof captureCourseDownloadRead>
      try {
        downloadRead = captureCourseDownloadRead(resolved.body.readReceipt, user, downloadStarted)
      } catch {
        return NextResponse.json(
          {
            error: {
              code: 'DOWNLOAD_UNAVAILABLE',
              message: 'Não foi possível conferir o material agora.',
            },
          },
          { status: 503 },
        )
      }
      const finish = async (response: Response): Promise<Response> => {
        try {
          if (Date.now() >= downloadRead.deadline) {
            // A preparação pode ser longa. A nova consulta confere o mesmo alvo e o mesmo SID original.
            const started = Date.now(),
              next = await members.resolveAttachment(slug, lessonId, attachmentId)
            if (
              next.status !== 200 ||
              !next.body ||
              next.body.storageRef !== storageRef ||
              next.body.label !== label ||
              next.body.fileType !== resolved.body?.fileType ||
              next.body.sizeBytes !== resolved.body?.sizeBytes
            )
              throw Error('Material alterado.')
            downloadRead = captureCourseDownloadRead(next.body.readReceipt, user, started)
          }
          req.signal.throwIfAborted()
          downloadRead.assertCurrent()
        } catch {
          await response.body?.cancel().catch(() => undefined)
          return NextResponse.json(
            {
              error: {
                code: 'DOWNLOAD_UNAVAILABLE',
                message: 'Abra o material novamente para conferir sua autorização.',
              },
            },
            { status: 503 },
          )
        }
        if (!blockId || !itemId || !blockRevision || user.act) return response
        const current = await readLearningCourseDeliverySession(session, gateway)
        if (
          current.state !== 'resolved' ||
          current.user.id !== user.id ||
          current.user.activeProfile?.accountId !== user.activeProfile?.accountId
        ) {
          await response.body?.cancel().catch(() => undefined)
          return NextResponse.json(
            {
              error: {
                code: current.state === 'denied' ? current.code : 'VIEWER_CHANGED',
                message:
                  current.state === 'denied'
                    ? current.message
                    : 'O perfil mudou. Abra o material novamente.',
              },
            },
            { status: current.state === 'denied' ? current.status : 409 },
          )
        }
        const recorded = await members.recordMaterialDownload({
          actor: current.actor,
          readReceipt: downloadRead.receipt,
          courseSlug: slug,
          lessonId,
          attachmentId,
          blockId,
          itemId,
          expectedRevision: blockRevision,
          expectedStorageRefHash: createHash('sha256').update(storageRef).digest('hex'),
          // Revisão da A4: o app e os vínculos verificados (o Members decide onde o curso vale).
          ...(current.context ? { session: current.context } : {}),
        })
        if (recorded.status !== 200) {
          await response.body?.cancel().catch(() => undefined)
          return NextResponse.json(
            recorded.body ?? {
              error: {
                code: 'DOWNLOAD_NOT_RECORDED',
                message: 'Não foi possível confirmar o download. Tente novamente.',
              },
            },
            { status: recorded.status },
          )
        }
        try {
          downloadRead.assertCurrent()
          req.signal.throwIfAborted()
        } catch {
          await response.body?.cancel().catch(() => undefined)
          return NextResponse.json(
            {
              error: {
                code: 'DOWNLOAD_UNAVAILABLE',
                message: 'A conferência do material expirou. Tente novamente.',
              },
            },
            { status: 503 },
          )
        }
        return response
      }

      // Arquivos externos não passam pela marcação. PDFs/imagens protegidos não
      // podem sair por esse atalho; links comuns continuam com passthrough.
      if (!storageRef.startsWith(R2_PRIVATE_PREFIX)) {
        if (!/^https?:\/\//.test(storageRef)) {
          return NextResponse.json(
            { error: { code: 'INVALID_ATTACHMENT', message: 'Referência de material inválida' } },
            { status: 502 },
          )
        }
        if (
          resolveDownloadMedia({
            contentType: null,
            key: new URL(storageRef).pathname,
            fileType: resolved.body.fileType,
          }).watermark !== null
        )
          return mediaErrorResponse(new WatermarkUnavailableError())
        return finish(NextResponse.redirect(storageRef, 302))
      }

      try {
        const key = storageRef.slice(R2_PRIVATE_PREFIX.length)
        // HEAD primeiro: arquivo GRANDE nem passa pela rota (302 p/ o R2 direto) —
        // servir 100MB+ por aqui segura buffer/stream na memória do servidor
        // enquanto a conexão do aluno escoa (incidente 10/06).
        const head = await r2HeadObjectPrivate(key)
        if (!head) {
          return NextResponse.json(
            { error: { code: 'NOT_FOUND', message: 'Arquivo do material não encontrado' } },
            { status: 404 },
          )
        }
        const dlMedia = resolveDownloadMedia({
          contentType: head.contentType,
          key,
          fileType: resolved.body.fileType,
        })

        // Nome do download: label do anexo + extensão real do arquivo.
        const ext = extensionFromKey(key)
        const base = sanitizeFilename(label)
        const filename = ext && !base.toLowerCase().endsWith(`.${ext}`) ? `${base}.${ext}` : base
        const disposition = `attachment; filename="${filename}"`
        const len = head.contentLength

        if (dlMedia.watermark !== null && len !== null && len > WATERMARK_MAX_BYTES)
          throw new WatermarkUnavailableError()

        if (len !== null && len > DIRECT_DELIVERY_MIN_BYTES) {
          // PDF marcável dentro do teto → cache do PDF marcado + 302 direto do R2.
          if (dlMedia.watermark === 'pdf' && len <= WATERMARK_MAX_BYTES) {
            const url = await presignWatermarkedPdf({
              srcKey: key,
              srcEtag: head.etag,
              email: watermarkIdentity(user).label,
              userId: watermarkIdentity(user).cacheUser,
              responseContentDisposition: disposition,
              signal: req.signal,
            })
            return finish(NextResponse.redirect(url, 302))
          }
          // Imagens grandes não têm cache marcado como PDFs; não expor o original.
          if (dlMedia.watermark === 'image') throw new WatermarkUnavailableError()
          // Office/zip/áudio não têm marcação e seguem como arquivos comuns.
          const url = await r2PresignGetPrivate(key, { responseContentDisposition: disposition })
          return finish(NextResponse.redirect(url, 302))
        }

        const headers = {
          'content-type': dlMedia.mime,
          'content-disposition': disposition,
          // Conteúdo é POR ALUNO (e-mail estampado) — nunca cachear compartilhado.
          'cache-control': 'private, no-store',
        }

        // PDF ≤20MB: mesma entrega com cache por aluno do e-book (incidente 07/09).
        if (dlMedia.watermark === 'pdf') {
          const pdf = await watermarkedPdfInline({
            srcKey: key,
            srcEtag: head.etag,
            email: watermarkIdentity(user).label,
            userId: watermarkIdentity(user).cacheUser,
            signal: req.signal,
          })
          return finish(
            new Response(pdf.body instanceof Uint8Array ? new Uint8Array(pdf.body) : pdf.body, {
              headers,
            }),
          )
        }

        const obj = await r2GetObjectPrivate(key)

        // Sem marca (office/zip/áudio/…) → STREAM direto, sem bufferizar.
        if (dlMedia.watermark === null) {
          return finish(new Response(obj.body, { headers }))
        }

        // Imagem: bufferizar+marcar dentro do GATE de concorrência (materializa
        // ≤20MB + cópias do sharp). Espera com prazo e some se o cliente for embora.
        const marked = await watermarkGate().run(
          async () => {
            const original = await bufferFromStream(obj.body, WATERMARK_MAX_BYTES)
            let out: Uint8Array
            try {
              out = await watermarkImage(original, dlMedia.mime, watermarkIdentity(user).label)
            } catch (error) {
              console.error('[anexos] watermark falhou — download bloqueado', { key, error })
              throw new WatermarkUnavailableError(error)
            }
            return new Response(new Uint8Array(out), { headers })
          },
          { signal: req.signal, waitTimeoutMs: WATERMARK_WAIT_TIMEOUT_MS },
        )
        return finish(marked)
      } catch (error) {
        return mediaErrorResponse(error)
      }
    },
  }

  /**
   * PDF do bloco e-book com MARCA D'ÁGUA por aluno (e-mail no rodapé de todas as
   * páginas — mesma pipeline dos anexos). Servido INLINE: o livro 3D busca este
   * PDF, renderiza as páginas com pdf.js e usa como texturas — a marca d'água já
   * vai estampada nas páginas. AUTORIZAÇÃO real (matrícula + aula publicada +
   * bloco e-book) é do members via gateway.
   */
  const ebookDownload = {
    GET: async (
      req: Request,
      ctx: { params: Promise<{ slug: string; lessonId: string; blockId: string }> },
    ) => {
      const user = await media.requireUploadSession(req)
      if (user instanceof NextResponse) return user

      const { slug, lessonId, blockId } = await ctx.params
      const downloadStarted = Date.now()
      const resolved = await members.resolveEbook(slug, lessonId, blockId)
      if (resolved.status !== 200 || !resolved.body) {
        return NextResponse.json(
          resolved.body ?? { error: { code: 'NOT_FOUND', message: 'E-book não encontrado' } },
          { status: resolved.status === 200 ? 502 : resolved.status },
        )
      }

      const { storageRef } = resolved.body
      let downloadRead: ReturnType<typeof captureCourseDownloadRead>
      try {
        downloadRead = captureCourseDownloadRead(resolved.body.readReceipt, user, downloadStarted)
      } catch {
        return NextResponse.json(
          {
            error: {
              code: 'DOWNLOAD_UNAVAILABLE',
              message: 'Não foi possível conferir o livro agora.',
            },
          },
          { status: 503 },
        )
      }
      const finish = async (response: Response) => {
        try {
          if (Date.now() >= downloadRead.deadline) {
            const started = Date.now(),
              next = await members.resolveEbook(slug, lessonId, blockId)
            if (
              next.status !== 200 ||
              !next.body ||
              next.body.storageRef !== storageRef ||
              next.body.title !== resolved.body?.title
            )
              throw Error('Livro alterado.')
            downloadRead = captureCourseDownloadRead(next.body.readReceipt, user, started)
          }
          downloadRead.assertCurrent()
          req.signal.throwIfAborted()
          return response
        } catch {
          await response.body?.cancel().catch(() => undefined)
          return NextResponse.json(
            {
              error: {
                code: 'DOWNLOAD_UNAVAILABLE',
                message: 'Abra o livro novamente para conferir sua autorização.',
              },
            },
            { status: 503 },
          )
        }
      }

      // Livro 3D exige PDF privado para que a marca chegue ao pdf.js.
      if (!storageRef.startsWith(R2_PRIVATE_PREFIX)) {
        if (!/^https?:\/\//.test(storageRef)) {
          return NextResponse.json(
            { error: { code: 'INVALID_EBOOK', message: 'Referência de e-book inválida' } },
            { status: 502 },
          )
        }
        return mediaErrorResponse(new WatermarkUnavailableError())
      }

      try {
        const key = storageRef.slice(R2_PRIVATE_PREFIX.length)
        // HEAD primeiro: arquivo GRANDE nem passa pela rota (302 p/ o R2 direto).
        const head = await r2HeadObjectPrivate(key)
        if (!head) {
          return NextResponse.json(
            { error: { code: 'NOT_FOUND', message: 'Arquivo do e-book não encontrado' } },
            { status: 404 },
          )
        }
        // Sinais reais (Content-Type do R2 + extensão .pdf) decidem a marca.
        const dlMedia = resolveDownloadMedia({ contentType: head.contentType, key, fileType: null })
        const len = head.contentLength
        if (dlMedia.watermark !== 'pdf' || (len !== null && len > WATERMARK_MAX_BYTES))
          throw new WatermarkUnavailableError()

        if (len !== null && len > DIRECT_DELIVERY_MIN_BYTES) {
          const url = await presignWatermarkedPdf({
            srcKey: key,
            srcEtag: head.etag,
            email: watermarkIdentity(user).label,
            userId: watermarkIdentity(user).cacheUser,
            responseContentDisposition: 'inline',
            signal: req.signal,
          })
          return finish(NextResponse.redirect(url, 302))
        }

        const headers = {
          'content-type': 'application/pdf',
          // INLINE: é consumido pelo pdf.js do livro 3D, não baixado pelo usuário.
          'content-disposition': 'inline',
          // Conteúdo é POR ALUNO (e-mail estampado) — nunca cachear compartilhado.
          'cache-control': 'private, no-store',
        }

        // Marca d'água por aluno com CACHE (incidente 07/09: re-marcar a cada
        // abertura, atrás de um gate de concorrência 1 sem prazo, travava todos
        // os e-books quando uma turma abria cadernos). Fila cheia → 503 tratado.
        const pdf = await watermarkedPdfInline({
          srcKey: key,
          srcEtag: head.etag,
          email: watermarkIdentity(user).label,
          userId: watermarkIdentity(user).cacheUser,
          signal: req.signal,
        })
        return finish(
          new Response(pdf.body instanceof Uint8Array ? new Uint8Array(pdf.body) : pdf.body, {
            headers,
          }),
        )
      } catch (error) {
        return mediaErrorResponse(error)
      }
    },
  }

  // ── Members (progresso/quiz/rating) ──────────────────────────────────────

  /**
   * Classificação do curso (estilo Udemy): cada passo do fluxo de modais persiste
   * o estado ACUMULADO via este PUT (fechar no meio não perde o que já foi salvo).
   */
  const courseRating = {
    PUT: async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      const parsed = CourseRatingBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Corpo inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.saveCourseRating(slug, parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Minha lista (proposta Família 1.8): marcador privado, sem corpo. Guardar não
   * matricula; o members decide visibilidade (404) e recusa suporte (403).
   */
  const savedCourses = {
    GET: async () => {
      const { status, body } = await members.listSavedCourses()
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  const savedCourse = {
    PUT: async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      const { status, body } = await members.saveCourse(slug)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
    DELETE: async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      const { status, body } = await members.unsaveCourse(slug)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * O próximo passo do adulto num curso (redesenho do Família, 12/12/2026): "Parar e anotar onde
   * parei" e "Leve uma ideia para casa". O members decide quem anota (só a conta adulta).
   */
  const courseNextStep = {
    GET: async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const { slug } = await ctx.params
      const { status, body } = await members.getCourseNextStep(slug)
      return NextResponse.json(body ?? { ok: status === 200 }, {
        status,
        headers: { 'cache-control': 'private, no-store' },
      })
    },
    PUT: async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      const parsed = PutCourseNextStepBodySchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success)
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Revise a frase do próximo passo.' } },
          { status: 400 },
        )
      const { status, body } = await members.putCourseNextStep(slug, parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, {
        status,
        headers: { 'cache-control': 'private, no-store' },
      })
    },
  }

  /**
   * Onde parei e ideia para casa (Mesa da família, lote 4): a lista da pessoa em todos os cursos
   * (`GET`). A ideia é gravada pelo `courseNextStep` com `kind: 'ideia'`.
   */
  const courseNextSteps = {
    GET: async () => {
      const { status, body } = await members.listCourseNextSteps()
      return NextResponse.json(body ?? { ok: status === 200 }, {
        status,
        headers: { 'cache-control': 'private, no-store' },
      })
    },
  }

  /** "Marcar como feita" (e desfazer) da ideia para casa do curso (`PATCH {done}`). */
  const courseIdeaDone = {
    PATCH: async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      const parsed = MarkCourseIdeaDoneBodySchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success)
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Diga se a ideia foi feita.' } },
          { status: 400 },
        )
      const { status, body } = await members.markCourseIdeaDone(slug, parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, {
        status,
        headers: { 'cache-control': 'private, no-store' },
      })
    },
  }

  /** Única mutação do player: marca a aula como concluída (idempotente no members). */
  const lessonComplete = {
    POST: async (req: Request, ctx: { params: Promise<{ lessonId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      if (session.audience === 'adult') {
        const user = await session.getSession()
        if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
        // A sessão de suporte mantém sua política própria, conferida acima e no Members.
        if (!user.act) {
          const parent = parentSessionOf(user)
          if (parent?.carrier !== 'regular')
            return NextResponse.json(
              { error: { code: 'OWN_REGULAR_SESSION_REQUIRED' } },
              { status: 403 },
            )
          if (
            req.headers.get('x-sz-viewer') !== user.id ||
            !documentMatchesParentSession(req, parent)
          )
            return NextResponse.json(
              {
                error: {
                  code: 'SESSION_CHANGED',
                  message: 'A sessão mudou. Abra esta aula novamente.',
                },
              },
              { status: 409 },
            )
        }
      }
      const { lessonId } = await ctx.params
      const { status, body } = await members.markLessonComplete(lessonId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Perfil de gamificação do aluno (XP/streak/badges) — widgets client-side. */
  const gamificationMe = {
    GET: async () => {
      const { status, body } = await members.getGamification()
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * A divisão e a posição na liga da semana (a festa do fim da aula no Arquiteto). Só o que a
   * tela mostra: sem a lista dos colegas.
   */
  const gamificationLeague = createGamificationLeagueRoutes({ session, gateway })

  /** Ranking geral acumulado — paginação validada no BFF, identidade já redigida no members. */
  const gamificationRanking = {
    GET: async (req: Request) => {
      const url = new URL(req.url)
      const limit = clampInt(url.searchParams.get('limit'), 20, 1, 100)
      const cursor = url.searchParams.get('cursor') ?? undefined
      const { status, body } = await members.getRanking({ limit, cursor })
      if (session.audience === 'adult' && status === 200 && body?.audience !== 'adult')
        return NextResponse.json({ error: { code: 'ADULT_PROTOCOL_REQUIRED' } }, { status: 503 })
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Saldo de IA da CONTA (o medidor "quantas ideias ainda tenho").
   *
   * SEMPRE 200: o medidor DEGRADA, não erra. Members/gateway fora → `credits: null`
   * = "não sei", e a UI ESCONDE o medidor. Devolver 5xx aqui faria a tela da
   * criança tratar indisponibilidade como se a ajuda tivesse acabado.
   */
  const aiCredits = {
    GET: async () => {
      const { status, body } = await members.getAiCredits()
      if (status !== 200 || !body || typeof body.dayRemaining !== 'number') {
        console.error('[ai-credits] leitura indisponível — medidor em "não sei"', { status })
        return NextResponse.json({ credits: null }, { status: 200 })
      }
      return NextResponse.json({ credits: body }, { status: 200 })
    },
  }

  // ── Avatar (pack Cute Characters) ────────────────────────────────────────
  /** O avatar da pessoa (o que veste, o que tem, o filtro, a foto e o saldo). */
  const avatarGet = {
    GET: async () => {
      const { status, body } = await members.getAvatar()
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Compra uma peça paga ou uma fantasia inteira com moedas (idempotente; sem saldo → 402). */
  const avatarBuy = {
    POST: async (_req: Request, ctx: { params: Promise<{ partId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { partId } = await ctx.params
      const { status, body } = await members.buyAvatarPart(partId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * O resumo da rodada dos casos de teste (Arquiteto): o Estúdio grava ao fim de cada rodada; o
   * envio da aula lê o do projeto. O members confere o formato e o dono vem da sessão.
   */
  const studioStudentTestRuns = {
    PUT: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = StudentTestRunInputSchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success)
        return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
      const { status, body } = await members.saveStudentTestRun(parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
    GET: async (req: Request) => {
      const projectId = new URL(req.url).searchParams.get('projeto') ?? ''
      if (!projectId || projectId.length > 80)
        return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
      const { status, body } = await members.getStudentTestRun(projectId)
      return NextResponse.json(body ?? { run: null }, { status })
    },
  }

  /** Salva o avatar (o members confere peças, combinações e posse — estrito). */
  const avatarEquip = {
    PUT: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = AvatarConfigSchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Avatar inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.equipAvatar(parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Salva a FOTO (snapshot) do avatar 3D: multipart (`file` PNG do canvas) → sharp→WebP
   * → R2 (namespace `avatar3d`, por perfil) → `PUT /members/avatar/photo` com a URL.
   * Diferente do `/me/avatar` (foto da CONTA), AQUI a sessão de PERFIL é PERMITIDA — é a
   * criança salvando o PRÓPRIO avatar gamificado. Reusa a pipeline endurecida do avatar
   * (sessão estrita + anti-CSRF same-origin no `requireUploadSession`). FORA do matcher.
   */
  const avatarSnapshot = {
    POST: async (req: Request) => {
      const user = await media.requireUploadSession(req)
      if (user instanceof NextResponse) return user

      const oversized = rejectOversizedRequest(req, MAX_IMAGE_BYTES)
      if (oversized) return oversized

      try {
        const form = await req.formData()
        const file = form.get('file')
        if (!(file instanceof File) || file.size === 0) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: 'Envie a foto do avatar.' } },
            { status: 400 },
          )
        }
        if (!IMAGE_MIME_TYPES.has(file.type)) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: 'Formato inválido. Use PNG ou WebP.' } },
            { status: 400 },
          )
        }
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: { code: 'VALIDATION_ERROR', message: 'A foto deve ter no máximo 5MB.' } },
            { status: 400 },
          )
        }

        const namespace = session.audience === 'adult' ? 'avatar3d-adult' : 'avatar3d'
        const stored = await optimizeAndStoreAvatar(file, user.id, namespace)
        const { status, body } = await members.setAvatarPhoto(stored.url)
        if (status !== 200) {
          return NextResponse.json(body ?? { error: { code: 'UPDATE_FAILED' } }, { status })
        }
        await removeStaleAvatars(user.id, stored.key, namespace)
        return NextResponse.json({ url: stored.url })
      } catch (error) {
        return mediaErrorResponse(error)
      }
    },
  }

  // ── Quarto virtual ────────────────────────────────────────────────────────
  /** Estado do quarto (montado + catálogo + saldo) — editor/lojinha client-side. */
  const roomGet = {
    GET: async () => {
      const { status, body } = await members.getRoom()
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Salva o quarto montado (o members canonicaliza contra o inventário). */
  const roomSave = {
    PUT: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = RoomStateSchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Quarto inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.saveRoom(parsed.data)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Compra um item/tema pago do quarto com moedas (idempotente; sem saldo → 402). */
  const roomBuy = {
    POST: async (_req: Request, ctx: { params: Promise<{ itemId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { itemId } = await ctx.params
      const { status, body } = await members.buyRoomItem(itemId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  // ── Missões + proteção de sequência ─────────────────────────────────────────
  /** Missões do aluno (diárias/semanais) — passthrough leve. */
  const missionsGet = {
    GET: async () => {
      const { status, body } = await members.getMissions()
      if (session.audience === 'adult' && status === 200 && body?.audience !== 'adult')
        return NextResponse.json({ error: { code: 'ADULT_PROTOCOL_REQUIRED' } }, { status: 503 })
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Resgata o prêmio de uma missão concluída (idempotente; escrita → exige sessão). */
  const missionClaim = {
    POST: async (_req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      if (session.audience === 'adult') {
        const protocol = await members.getMissions()
        if (protocol.status !== 200 || protocol.body?.audience !== 'adult')
          return NextResponse.json({ error: { code: 'ADULT_PROTOCOL_REQUIRED' } }, { status: 503 })
      }
      const { slug } = await ctx.params
      const { status, body } = await members.claimMission(slug)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Abre o baú de fim de unidade (a criança clica na trilha). Escrita, então exige
   * sessão que possa escrever — impersonação em leitura é recusada.
   */
  const unitChestClaim = {
    POST: async (_req: Request, ctx: { params: Promise<{ slug: string; moduleId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { slug, moduleId } = await ctx.params
      const { status, body } = await members.claimUnitChest(slug, moduleId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Marco B (B5): o baú no fim de uma unidade da trilha (abre junto os baús dos módulos dos
   * cursos da unidade). Escrita: a sessão em leitura é recusada.
   */
  const trackUnitChestClaim = {
    POST: async (_req: Request, ctx: { params: Promise<{ id: string; unitId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { id, unitId } = await ctx.params
      if (!UUID_RE.test(id) || !UUID_RE.test(unitId)) return invalidInput()
      const { status, body } = await members.claimTrackUnitChest(id, unitId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Registra o REMIX de um jogo do Mural ("Fazer a minha versão") — marco da missão
   * gated por estudio-completo (retenção pós-cursos). Best-effort do cliente kids
   * (o toast do remix não espera); os guards anti-farm (posse + playId real no hub
   * + não-self) são do members.
   */
  const studioRemix = {
    POST: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      let json: unknown
      try {
        json = await req.json()
      } catch {
        return invalidInput()
      }
      const playId = (json as { playId?: unknown })?.playId
      if (typeof playId !== 'string' || !UUID_RE.test(playId)) return invalidInput()
      const { status, body } = await members.recordStudioRemix(playId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * XP DIÁRIO de CRIAR no Estúdio Completo ("criou hoje" → segura o foguinho de quem já
   * terminou os cursos e só cria, sem publicar). Sem corpo — o members exige só posse do
   * Estúdio e deduplica 1×/dia. Best-effort do cliente kids (dispara no autosave do editor).
   */
  const studioActivityDay = {
    POST: async () => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { status, body } = await members.recordStudioActivityDay()
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** Agenda/limpa as férias (pausa a sequência sem culpa). */
  const vacationSet = {
    PUT: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = VacationSchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Período inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.setVacation(parsed.data.from, parsed.data.to)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  // As crianças da família nos dois formatos (a convertida para a guarda nova também).
  const familyLearnerList = createFamilyLearnerList({ session, gateway })

  const childrenStats = createParentChildrenStatsRoute({
    listProfiles: familyLearnerList,
    readStats: (ids) => members.getChildrenStats(ids),
  })

  /**
   * A foto do avatar 3D de cada filho da conta, para o menu da área dos pais (kids), que monta
   * a lista dos filhos no navegador. Antes de 21/11/2026 o menu mostrava só a inicial, enquanto
   * o Início e a Família, que leem as fotos no servidor, mostravam o rosto. Os ids saem da
   * própria família (o diretório dos responsáveis, os dois formatos), nunca do pedido. O shim do KIDS gateia com
   * `requireParentGateAccountOnly`, como o children-stats.
   */
  const familyAvatars = {
    GET: async () => {
      const list = await familyLearnerList()
      if (list.status !== 200) return NextResponse.json(list.body, { status: list.status })
      const ids = list.body.profiles.map((profile) => profile.id)
      if (ids.length === 0) return NextResponse.json({ avatars: {} })
      const found = await members.listAvatarsByProfileIds(ids)
      if (found.status !== 200) {
        return NextResponse.json(found.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, {
          status: found.status,
        })
      }
      const avatars: Record<string, string | null> = Object.fromEntries(
        ids.map((id) => [id, found.body?.avatars?.[id]?.photoUrl ?? null]),
      )
      return NextResponse.json({ avatars })
    },
  }

  /**
   * Preferência do REPORT semanal dos pais (opt-out). Como o children-stats, é
   * tela EXCLUSIVA dos pais — o shim do KIDS gateia com
   * `requireParentGateAccountOnly` (sessão de perfil é recusada lá).
   */
  const parentReportPrefs = {
    GET: async () => {
      const { status, body } = await members.getParentReportPrefs()
      return NextResponse.json(body ?? { disabled: false }, { status })
    },
    PUT: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = ParentReportPrefsBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Corpo inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.setParentReportPrefs(parsed.data.disabled)
      return NextResponse.json(body ?? { disabled: parsed.data.disabled }, { status })
    },
  }

  /**
   * Chaves dos pais de UM filho (aba Limites da página do filho; Famílias e Escolas, lote 2).
   * Sessão parental própria e documento atual. Members/Auth decide guarda e permissão atuais;
   * o vínculo financeiro não substitui a guarda nem bloqueia um acompanhante autorizado.
   */
  const parentChildControls = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await currentParentProfile(req, (await ctx.params).id)
      if (id instanceof Response) return id
      const { status, body } = await members.getChildControls(id)
      return privateParentResponse(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, status)
    },
    PUT: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await currentParentProfile(req, (await ctx.params).id)
      if (id instanceof Response) return id
      if (
        !isSameOriginRequest({
          secFetchSite: req.headers.get('sec-fetch-site'),
          origin: req.headers.get('origin'),
          host:
            req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host,
        })
      )
        return privateParentResponse({ error: { code: 'FORBIDDEN' } }, 403)
      let input: unknown
      try {
        input = await readJsonBodyWithLimit(req, 8 * 1024, req.signal)
      } catch (cause) {
        req.signal.throwIfAborted()
        return privateParentResponse(
          {
            error: {
              code:
                cause instanceof RequestBodyTooLargeError
                  ? 'PAYLOAD_TOO_LARGE'
                  : 'VALIDATION_ERROR',
            },
          },
          cause instanceof RequestBodyTooLargeError ? 413 : 400,
        )
      }
      const patch = parseParentControlsPatch(input)
      if (!patch) {
        return privateParentResponse(
          { error: { code: 'VALIDATION_ERROR', message: 'Corpo inválido' } },
          400,
        )
      }
      const { status, body } = await members.setChildControls(id, patch)
      return privateParentResponse(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, status)
    },
  }

  /** Tempo de uso: sessão parental atual; read_progress é resolvido por Members/Auth. */
  const parentChildUsage = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await currentParentProfile(req, (await ctx.params).id)
      if (id instanceof Response) return id
      const { status, body } = await members.getChildUsage(id)
      return privateParentResponse(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, status)
    },
  }

  /**
   * Batimento do tempo de uso da área da criança (lote 4). Não passa pela régua de escrita: não
   * mexe em dado da criança, e o members nem conta a sessão de suporte. Corpo `{ action }`.
   */
  const usageHeartbeat = {
    POST: async (req: Request) => {
      const input = (await req.json().catch(() => null)) as {
        action?: unknown
        tabId?: unknown
      } | null
      if ((input?.action !== 'beat' && input?.action !== 'pause') || !isUsageTabId(input.tabId)) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Corpo inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.usageHeartbeat(input.action, input.tabId)
      return NextResponse.json(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, { status })
    },
  }

  function privateParentResponse(body: unknown, status: number) {
    return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
  }
  async function currentParentProfile(req: Request, profileInput: string) {
    const user = await session.getSession()
    if (!user) return privateParentResponse({ error: { code: 'UNAUTHORIZED' } }, 401)
    const parent = parentSessionOf(user)
    if (!parent) return privateParentResponse({ error: { code: 'PARENT_SESSION_REQUIRED' } }, 403)
    if (!documentMatchesParentSession(req, parent))
      return privateParentResponse({ error: { code: 'SESSION_CHANGED' } }, 409)
    const id = IdentityUuidSchema.safeParse(profileInput)
    return id.success
      ? id.data
      : privateParentResponse(
          { error: { code: 'NOT_FOUND', message: 'Perfil não encontrado.' } },
          404,
        )
  }

  /**
   * Embaixador do presente (auto-cadastro). O corpo do referrals passa INTEIRO: `shareUrls`
   * (`{ kids, adult }`, 20/10/2026) e o `shareUrl` antigo (Kids) chegam ao cartão como vieram.
   * Quem pode chamar é decidido no shim de cada app: o Kids gateia com
   * `requireParentGateAccountOnly`; o adulto com `requireOwnAdultAccount` (sem perfil, e GET e
   * POST recusam qualquer sessão de suporte: o `pageUrl` troca a chave Pix).
   */
  const ambassadorMe = {
    GET: async () => {
      const { status, body } = await members.getAmbassadorEnrollment()
      return NextResponse.json(body ?? { enrolled: false }, { status })
    },
    POST: async () => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { status, body } = await members.enrollAmbassador()
      return NextResponse.json(body ?? { enrolled: false }, { status })
    },
  }

  /**
   * Persiste a posição do vídeo (throttled no client). Aceita também o corpo do
   * `navigator.sendBeacon` (que pode chegar como text/plain) — por isso o parse é
   * tolerante a content-type. POST (beacon não faz PUT); o BFF repassa como PUT.
   */
  const lessonPosition = {
    POST: async (req: Request, ctx: { params: Promise<{ lessonId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { lessonId } = await ctx.params
      let parsed: z.infer<typeof VideoPositionBody>
      try {
        parsed = VideoPositionBody.parse(JSON.parse(await req.text()))
      } catch {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Corpo inválido' } },
          { status: 400 },
        )
      }
      const { status, body } = await members.saveVideoPosition(
        parsed.courseSlug,
        lessonId,
        parsed.positionSeconds,
      )
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  const {
    learningResume,
    learningNavigation,
    learningProgress,
    learningAttempt,
    learningHelp,
    learningProjectCheck,
    learningProjectCheckWarm,
    learningActionCheck,
    learningNotes,
    learningInvestigations,
    learningInvestigation,
    learnerInvestigationsRecent,
    quizAttempts,
    studioSubmit,
    pintaSubmit,
    moldaSubmit,
    pensaSubmit,
    pensaSubmissionGet,
  } = createLearningRoutes({ session, gateway })
  // O desenho como resposta no fim da aula do Explorador (o PNG refeito no bucket privado).
  const { learningDrawing } = createLessonDrawingRoutes({ session, gateway })

  /** Carrega o projeto da aula contínua anterior (cadeia) p/ semear o editor (lazy). */
  const studioCarryover = {
    GET: async (_req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      const { lessonId, blockId } = await ctx.params
      const { status, body } = await members.getStudioCarryover(lessonId, blockId)
      return NextResponse.json(body ?? { project: null }, { status })
    },
  }

  const studioContext = {
    POST: async (req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      const { lessonId, blockId } = await ctx.params
      // O bloco da aula abre com POST SEM corpo; no Request do Next o `body` desse POST ainda é
      // um stream (vazio), então a ausência é decidida pelo texto, não pela existência do stream.
      const text = await req.text().catch(() => null)
      let input: unknown = null
      if (text !== null && text.trim() === '') input = {}
      else if (text !== null) {
        try {
          input = JSON.parse(text)
        } catch {
          input = null
        }
      }
      const parsed = z
        .object({
          confirm: z
            .object({
              baselineId: z.string().regex(/^[a-f0-9]{64}$/),
              environment: z.unknown(),
            })
            .optional(),
        })
        .safeParse(input)
      if (!parsed.success)
        return NextResponse.json({ error: { message: 'Contexto inválido.' } }, { status: 400 })
      const { status, body } = await members.openLessonStudio(lessonId, blockId, parsed.data)
      return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
    },
  }

  /** GET do projeto que o aluno ENVIOU neste bloco (save na nuvem) — 2ª prioridade ao abrir a aula. */
  const studioSubmissionGet = {
    GET: async (_req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      const { lessonId, blockId } = await ctx.params
      const { status, body } = await members.getOwnStudioSubmission(lessonId, blockId)
      return NextResponse.json(body ?? { project: null }, {
        status,
        // Snapshot privado e mutável: "Sincronizar com o enviado" deve sempre
        // observar o último reenvio, inclusive através de proxies/CDNs.
        headers: { 'Cache-Control': 'private, no-store' },
      })
    },
  }

  const pintaReads = createPintaLessonReadRoutes(session, members)
  const pintaSubmissionGet = pintaReads.own
  const pintaCarryover = pintaReads.chain

  /** GET do MESMO path: o modelo já enviado (retomar num navegador novo). */
  const moldaSubmissionGet = {
    GET: async (_req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      const { lessonId, blockId } = await ctx.params
      const { status, body } = await members.getOwnMoldaSubmission(lessonId, blockId)
      return NextResponse.json(body ?? { scene: null }, {
        status,
        headers: { 'Cache-Control': 'private, no-store' },
      })
    },
  }

  /** Os desenhos das vagas de arte do bloco de Estúdio (montados no projeto pelo bloco). */
  const artSlots = pintaReads.art

  // ── Recados (conversas com o professor — canal de retorno) ────────────────
  /** Caixa de entrada do aluno (suas conversas com o professor). */
  const teacherThreadsList = {
    GET: async (req: Request) => {
      const { searchParams } = new URL(req.url)
      const before = searchParams.get('before') ?? undefined
      if (before && before.length > 300) return invalidInput()
      const { status, body } = await members.listTeacherThreads({
        before,
      })
      return NextResponse.json(body, { status })
    },
  }
  /** Contador de conversas não-lidas — alimenta o sino. */
  const teacherThreadsUnread = {
    GET: async () => {
      const { status, body } = await members.getTeacherThreadsUnread()
      return NextResponse.json(body ?? { count: 0 }, { status })
    },
  }
  /** Uma conversa (cabeçalho + turnos). Impersonação PODE ler (só escrita é bloqueada). */
  const teacherThreadGet = {
    GET: async (req: Request, ctx: { params: Promise<{ threadId: string }> }) => {
      const { threadId } = await ctx.params
      if (!UUID_RE.test(threadId)) return invalidInput()
      const before = new URL(req.url).searchParams.get('before') ?? undefined
      const { status, body } = await members.getTeacherThread(threadId, before)
      return NextResponse.json(body ?? { error: { code: 'NOT_FOUND' } }, { status })
    },
  }
  /** Aluno responde a uma conversa sua (escrita → sessão real; impersonação read-only). */
  const teacherThreadReply = {
    POST: async (req: Request, ctx: { params: Promise<{ threadId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { threadId } = await ctx.params
      if (!UUID_RE.test(threadId)) return invalidInput()
      const parsed = TeacherReplyBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await members.postTeacherMessage(
        threadId,
        parsed.data.body,
        parsed.data.spoken === true,
        parsed.data.id,
      )
      if (status !== 200) return NextResponse.json(body, { status })
      const receipt = ConversationReceiptSchema.safeParse(body)
      if (
        !receipt.success ||
        receipt.data.messageId !== parsed.data.id ||
        receipt.data.conversationId !== threadId
      )
        return NextResponse.json(
          { error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível confirmar o recado.' } },
          { status: 502 },
        )
      const refreshed = await members.getTeacherThread(threadId)
      return NextResponse.json(refreshed.body, { status: refreshed.status })
    },
  }
  /** Marca a conversa como lida (zera o não-lido do aluno). */
  const teacherThreadRead = {
    POST: async (_req: Request, ctx: { params: Promise<{ threadId: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { threadId } = await ctx.params
      if (!UUID_RE.test(threadId)) return invalidInput()
      const { status, body } = await members.markTeacherThreadRead(threadId)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  // ── Payments ──────────────────────────────────────────────────────────────

  /** Lista paginada das compras do aluno logado (filtro por e-mail é do backend). */
  const paymentsMy = {
    GET: async (req: Request) => {
      const url = new URL(req.url)
      const limit = clampInt(url.searchParams.get('limit'), 20, 1, 100)
      const offset = clampInt(url.searchParams.get('offset'), 0, 0, 1_000_000)
      // Mesa da família, lote 6: filtro por tipo e o histórico da família, ambos opcionais.
      // Sem eles, a chamada é a de antes. Valor fora da lista = 400 (nunca ignorado).
      const kindParam = url.searchParams.get('kind')
      const scopeParam = url.searchParams.get('scope')
      const kind = kindParam === null ? undefined : PAYMENT_KINDS.find((item) => item === kindParam)
      if ((kindParam !== null && !kind) || (scopeParam !== null && scopeParam !== 'family'))
        return invalidInput()
      if (scopeParam === 'family') {
        const denied = await requireOwnBillingSession()
        if (denied) return denied
      }
      const { status, body } = await payments.listMyPayments({
        limit,
        offset,
        ...(kind ? { kind } : {}),
        ...(scopeParam === 'family' ? { scope: 'family' as const } : {}),
      })
      return NextResponse.json(body, { status })
    },
  }

  /**
   * A cobrança da família (Mesa da família, lote 6): qualquer adulto ATUAL vê a assinatura do
   * pacote e pausa ou cancela a renovação. A sessão própria do adulto (suporte e criança
   * recusados aqui, como na troca de cartão); a família vem do Auth no payments. O 403
   * `PARENT_REAUTH_REQUIRED` do payments passa com o código (o Família abre o "confirmar").
   */
  const paymentsMyFamilySubscriptions = {
    GET: async () => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { status, body } = await payments.listFamilySubscriptions()
      return NextResponse.json(body, { status })
    },
  }
  const paymentsMyFamilySubscription = {
    DELETE: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      let reason: ExitReason | undefined
      if (req.body && req.headers.get('content-length') !== '0') {
        let input: unknown
        try {
          input = await readJsonBodyWithLimit(req, 1024, req.signal)
        } catch {
          return invalidInput()
        }
        const parsed = CancelReasonBody.safeParse(input)
        if (!parsed.success) return invalidInput()
        reason = parsed.data.reason
      }
      const { status, body } = await payments.cancelFamilySubscription(id, reason)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }
  const paymentsMyFamilySubscriptionPause = {
    POST: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      let input: unknown
      try {
        input = await readJsonBodyWithLimit(req, 1024, req.signal)
      } catch {
        return invalidInput()
      }
      const parsed = PauseSubscriptionBody.safeParse(input)
      if (!parsed.success) return invalidInput()
      const { status, body } = await payments.pauseFamilySubscription(id, parsed.data.reminderDays)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /** "Minhas assinaturas" do comprador (mesmo escopo por e-mail das claims). */
  const paymentsMySubscriptions = {
    GET: async () => {
      const { status, body } = await payments.listMySubscriptions()
      return NextResponse.json(body ?? { items: [] }, { status })
    },
  }

  const paymentsMyCardConfig = {
    GET: async () => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { status, body } = await payments.getCardConfig()
      return NextResponse.json(body, { status })
    },
  }
  const paymentsMyCardIntents = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const { status, body } = await payments.getActiveCardIntent(id)
      return NextResponse.json(body, { status })
    },
    POST: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const { status, body } = await payments.createCardIntent(id)
      return NextResponse.json(body, { status })
    },
  }
  const cardUpdateBody = z.strictObject({
    paymentToken: z.string().min(1).max(255),
    card: z.strictObject({
      brand: z.string().regex(/^[a-z][a-z0-9-]{1,31}$/),
      last4: z.string().regex(/^\d{4}$/),
    }),
  })
  const paymentsMyCardIntent = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string; intentId: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id, intentId } = await ctx.params
      if (!UUID_RE.test(id) || !UUID_RE.test(intentId)) return invalidInput()
      const { status, body } = await payments.getCardIntent(id, intentId)
      return NextResponse.json(body, { status })
    },
    POST: async (req: Request, ctx: { params: Promise<{ id: string; intentId: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id, intentId } = await ctx.params
      if (!UUID_RE.test(id) || !UUID_RE.test(intentId)) return invalidInput()
      const parsed = cardUpdateBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await payments.updateSubscriptionCard(id, intentId, parsed.data)
      return NextResponse.json(body, { status })
    },
  }

  const paymentsMyRetryIntents = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const { status, body } = await payments.getActiveRetryIntent(id)
      return NextResponse.json(body, { status })
    },
    POST: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const parsed = z
        .strictObject({ paymentId: z.uuid() })
        .safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await payments.createRetryIntent(id, parsed.data.paymentId)
      return NextResponse.json(body, { status })
    },
  }
  const paymentsMyRetryIntent = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string; intentId: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id, intentId } = await ctx.params
      if (!UUID_RE.test(id) || !UUID_RE.test(intentId)) return invalidInput()
      const { status, body } = await payments.getRetryIntent(id, intentId)
      return NextResponse.json(body, { status })
    },
    POST: async (req: Request, ctx: { params: Promise<{ id: string; intentId: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id, intentId } = await ctx.params
      if (!UUID_RE.test(id) || !UUID_RE.test(intentId)) return invalidInput()
      const parsed = cardUpdateBody
        .extend({ consent: z.literal(true) })
        .safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await payments.paySubscriptionCharge(id, intentId, parsed.data)
      return NextResponse.json(body, { status })
    },
  }

  /**
   * Cancela a PRÓPRIA assinatura (o acesso segue até o fim do ciclo pago +
   * carência). Desde o lote 6 da Mesa da família, a régua da pausa: só a sessão própria do adulto
   * (suporte em qualquer modo e criança recusados); o login recente é conferido no payments.
   */
  const paymentsMySubscriptionCancel = {
    DELETE: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      // O motivo da saída é opcional (melhoria do admin, Lote 12): sem corpo, cancela como sempre.
      let reason: ExitReason | undefined
      if (req.body && req.headers.get('content-length') !== '0') {
        let input: unknown
        try {
          input = await readJsonBodyWithLimit(req, 1024, req.signal)
        } catch {
          return invalidInput()
        }
        const parsed = CancelReasonBody.safeParse(input)
        if (!parsed.success) return invalidInput()
        reason = parsed.data.reason
      }
      const { status, body } = await payments.cancelMySubscription(id, reason)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Pausa mensal da família (proposta Família): cancela a próxima renovação (acesso até o fim pago)
   * e agenda o lembrete em 30 ou 60 dias, sem reativação automática. Decisão da própria família:
   * suporte (qualquer modo) e sessão da criança não pausam (a régua da troca de cartão).
   */
  const paymentsMySubscriptionPause = {
    POST: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const denied = await requireOwnBillingSession()
      if (denied) return denied
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      let input: unknown
      try {
        input = await readJsonBodyWithLimit(req, 1024, req.signal)
      } catch {
        return invalidInput()
      }
      const parsed = PauseSubscriptionBody.safeParse(input)
      if (!parsed.success) return invalidInput()
      const { status, body } = await payments.pauseMySubscription(id, parsed.data.reminderDays)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  // ── Perfis (estilo Netflix) ──────────────────────────────────────────────

  /**
   * Grade de perfis da conta. A gestão (criar/editar/arquivar) exige sessão da conta
   * — o auth recusa perfil. A LISTA, porém, vale também em sessão de perfil (a criança
   * vê os rostinhos p/ TROCAR de perfil); nesse caso REDIGIMOS telefone/nascimento
   * dos irmãos, preservando os campos do perfil ativo para o "Meu perfil".
   */
  const profilesList = {
    GET: async () => {
      const { status, body } = await profiles.list()
      if (!body?.profiles) return NextResponse.json(body ?? { profiles: [] }, { status })
      const current = await session.getSession()
      const profilesOut = redactProfilesForProfileSession(
        body.profiles,
        current?.activeProfile ? current.id : null,
      )
      return NextResponse.json({ profiles: profilesOut }, { status })
    },
  }

  /** Cria um perfil de criança. O auth resolve o teto pela matrícula (409 se estourar). */
  const profileCreate = {
    POST: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = CreateProfileBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await profiles.create(parsed.data)
      return NextResponse.json(body, { status })
    },
  }

  const profileUpdate = {
    PATCH: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const parsed = UpdateProfileBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      const { status, body } = await profiles.update(id, parsed.data)
      // A criança trocou o PRÓPRIO apelido (24/11/2026): o menu lê o apelido da claim
      // `pfl` do access token (até 15 min). Renova já, em melhor esforço, para o
      // `router.refresh()` da tela mostrar o novo; falha só adia até o próximo refresh.
      if (status === 200 && parsed.data.publicNickname !== undefined) {
        const viewer = await session.getSession()
        if (viewer?.activeProfile && viewer.id === id)
          await gateway.refreshSession({ afterMutation: true })
      }
      return NextResponse.json(body, { status })
    },
  }

  const profileArchive = {
    DELETE: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const { status, body } = await profiles.archive(id)
      return NextResponse.json(body ?? { ok: status === 200 }, { status })
    },
  }

  /**
   * Entra/troca de perfil (1 clique, sem PIN): o auth emite a SESSÃO DE PERFIL e
   * trocamos os cookies aqui (igual ao exchange de impersonação). O cliente faz
   * full reload (o servidor passa a enxergar a sessão de perfil).
   */
  const profileSelect = {
    POST: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      if (session.audience === 'kids' && !(await session.getSession())?.act)
        return NextResponse.json({ error: { code: 'USE_KIDS_LOGIN' } }, { status: 410 })
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return invalidInput()
      const previousRefresh = await session.getRefreshToken()
      const { status, body } = await profiles.select(id, previousRefresh)
      if (status === 200 && body?.tokens) {
        // A nova sessão sempre nasce readonly; encerra a família anterior para que
        // uma capacidade write não sobreviva órfã após a troca de perfil.
        if (previousRefresh && !(await gateway.logoutRequest(previousRefresh))) {
          return NextResponse.json(
            {
              error: {
                code: 'PROFILE_SESSION_REVOKE_FAILED',
                message: 'Não foi possível encerrar a sessão anterior. Tente novamente.',
              },
            },
            { status: 503 },
          )
        }
        await session.setSessionCookies(body.tokens)
        return NextResponse.json({ ok: true, profile: body.profile })
      }
      return NextResponse.json(body ?? { error: { code: 'SELECT_FAILED' } }, {
        status: status === 200 ? 502 : status,
      })
    },
  }

  /**
   * Sai do perfil para a área dos pais — gateado pela SENHA do responsável (o auth
   * valida). Em sucesso, emite a sessão da CONTA e trocamos os cookies.
   */
  const profileExit = {
    POST: async (req: Request) => {
      const parsed = ExitProfileBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return invalidInput()
      // Captura o refresh da SESSÃO DE PERFIL ANTES de trocar os cookies: ele tem
      // família PRÓPRIA (o exit emite uma família NOVA da conta), então sem revogá-lo
      // a sessão de perfil seguiria válida até expirar — um token órfão após voltar à
      // área dos pais (full review F3). Revoga a família antiga (não toca a nova sessão).
      const profileRefresh = await session.getRefreshToken()
      const { status, body } = await profiles.exit(parsed.data.password, profileRefresh)
      if (status === 200 && body?.tokens) {
        if (profileRefresh && !(await gateway.logoutRequest(profileRefresh))) {
          return NextResponse.json(
            {
              error: {
                code: 'PROFILE_SESSION_REVOKE_FAILED',
                message: 'Não foi possível encerrar a sessão anterior. Tente novamente.',
              },
            },
            { status: 503 },
          )
        }
        await session.setSessionCookies(body.tokens)
        return NextResponse.json({ ok: true })
      }
      return NextResponse.json(body ?? { error: { code: 'EXIT_FAILED' } }, {
        status: status === 200 ? 502 : status,
      })
    },
  }

  // (O antigo `profileAvatar` — upload de FOTO de perfil pelos pais — foi REMOVIDO
  // em 24/07: a cara da criança vem EXCLUSIVAMENTE do snapshot do avatar 3D
  // (`avatarSnapshot` + allowlist no members). O auth ainda guarda `avatarUrl`
  // legado, mas nenhum app grava nele p/ perfis kids.)

  // ── Impersonação ─────────────────────────────────────────────────────────

  /**
   * Aterrissagem do "Entrar como" do painel admin (origem DIFERENTE — o admin não
   * consegue setar cookies daqui; por isso o handoff via URL). Troca o token
   * single-use (~60s) pela sessão IMPERSONADA do aluno-alvo e entra na home.
   * SUBSTITUI qualquer sessão existente neste browser. Mitigações do token na
   * URL: single-use + TTL curtíssimo + consumo atômico no auth + `X-Robots-Tag:
   * noindex` global do app. Redirects são RELATIVOS (`redirect()` do
   * next/navigation) — atrás do proxy, montar origin absoluto de `req.url`
   * apontaria para o host interno.
   */
  const impersonate = {
    GET: async (req: Request) => {
      const token = new URL(req.url).searchParams.get('token')?.trim()

      if (token) {
        const { status, body } = await gateway.exchangeImpersonation(token)
        if (status === 200 && body?.tokens) {
          await session.setSessionCookies(body.tokens)
          redirect('/')
        }
      }

      // Token ausente/expirado/já usado → login com aviso (sem vazar o motivo).
      redirect('/login?erro=impersonacao')
    },
  }

  // ── Liveness ─────────────────────────────────────────────────────────────

  /**
   * Liveness p/ o healthcheck do Railway: sem auth e sem tocar upstream — responde
   * "estou de pé" (o gateway/serviços têm os próprios `/readyz`; acoplar aqui
   * transformaria degradação deles em outage da área do aluno).
   */
  const healthz = {
    GET: () => NextResponse.json({ status: 'ok' }),
  }

  return {
    authLogin,
    authLogout,
    authImpersonationMode,
    authMe,
    authMePassword,
    authForgotPassword,
    authResetPassword,
    authOtpRequest,
    authOtpVerify,
    authPasswordResetOtp,
    meAvatar,
    attachmentDownload,
    ebookDownload,
    courseRating,
    savedCourses,
    savedCourse,
    courseNextStep,
    courseNextSteps,
    courseIdeaDone,
    ...createCourseHelpTranscriptsRoutes({ members, requireWritableSession }),
    lessonComplete,
    gamificationMe,
    gamificationRanking,
    gamificationLeague,
    studioStudentTestRuns,
    aiCredits,
    avatarGet,
    avatarBuy,
    avatarEquip,
    avatarSnapshot,
    avatarFile: createAvatarFileRoutes(session),
    moradaFile: createMoradaFileRoutes(session),
    moradaHouse: createMoradaHouseRoutes(session, gateway),
    moradaBuy: createMoradaBuyRoutes(session, gateway),
    roomGet,
    roomSave,
    roomBuy,
    missionsGet,
    missionClaim,
    unitChestClaim,
    trackUnitChestClaim,
    studioRemix,
    studioActivityDay,
    vacationSet,
    childrenStats,
    familyAvatars,
    parentReportPrefs,
    parentChildControls,
    parentChildUsage,
    usageHeartbeat,
    ambassadorMe,
    lessonPosition,
    quizAttempts,
    learningResume,
    learningNavigation,
    learningProjectCheck,
    learningProjectCheckWarm,
    learningActionCheck,
    learningNotes,
    learningDrawing,
    // O diário de testes do Inventor: os testes da aula, um teste e os recentes do perfil.
    learningInvestigations,
    learningInvestigation,
    learnerInvestigationsRecent,
    learningProgress,
    profilePreferences: createProfilePreferencesRoutes(session, gateway, paletteCookie),
    schoolProfilePreferences: createSchoolProfilePreferencesRoutes(deps.schoolTablet),
    galleryDelivery: createGalleryDeliveryRoutes(session, gateway),
    pintaLessonDelivery: createPintaLessonDeliveryRoutes(session, gateway),
    learningAttempt,
    learningHelp,
    studioSubmit,
    studioCarryover,
    studioContext,
    studioRuntime: createStudioLessonRuntimeRoutes(members),
    studioFree: createStudioFreeRuntimeRoutes(members, session.audience),
    // Sala online do laboratório da equipe (Etapa 6.4): o projeto salvo pela borda.
    multiplayer: createMultiplayerRoutes({
      session,
      gateway,
      members,
      presignGet: r2PresignGetUgc,
      socketUrl: () => getEnv().MULTIPLAYER_SOCKET_URL,
    }),
    // MP-47: as salas de jogo da criança para o responsável (app Família).
    multiplayerGuardianRooms: createMultiplayerGuardianRoomsRoutes({ session, gateway }),
    studioSubmissionGet,
    pintaSubmit,
    pintaSubmissionGet,
    pintaCarryover,
    pintaModel: createPintaLessonModelReadRoute(session, members),
    moldaSubmit,
    pensaSubmit,
    pensaSubmissionGet,
    moldaSubmissionGet,

    artSlots,
    teacherThreadsList,
    teacherThreadsUnread,
    teacherThreadGet,
    teacherThreadReply,
    teacherThreadRead,
    paymentsMy,
    paymentsMySubscriptions,
    paymentsMyCardConfig,
    paymentsMyCardIntents,
    paymentsMyCardIntent,
    paymentsMyRetryIntents,
    paymentsMyRetryIntent,
    paymentsMySubscriptionCancel,
    paymentsMySubscriptionPause,
    paymentsMyFamilySubscriptions,
    paymentsMyFamilySubscription,
    paymentsMyFamilySubscriptionPause,
    profilesList,
    profileCreate,
    profileUpdate,
    profileArchive,
    profileSelect,
    profileExit,
    impersonate,
    healthz,
  }
}

/**
 * O 403 do login. O Auth distingue: conta INATIVA, conta da EQUIPE sem senha (a UI orienta "crie
 * sua senha em Esqueci minha senha") e, no app Escola (J4b), conta sem vínculo de equipe com uma
 * escola (a UI orienta pedir o convite). Fora desses, vale INACTIVE.
 */
function forbiddenLoginCode(
  body: unknown,
): 'INACTIVE' | 'PASSWORD_NOT_SET' | 'SCHOOL_STAFF_REQUIRED' {
  const error =
    body && typeof body === 'object' && 'error' in body
      ? (body as { error?: unknown }).error
      : undefined
  const code =
    error && typeof error === 'object' && 'code' in error
      ? (error as { code?: unknown }).code
      : undefined
  return code === 'PASSWORD_NOT_SET' || code === 'SCHOOL_STAFF_REQUIRED' ? code : 'INACTIVE'
}
