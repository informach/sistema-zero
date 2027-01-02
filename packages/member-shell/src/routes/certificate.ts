import 'server-only'
import { createHash } from 'node:crypto'
import { InstantSchema } from '@sistemazero/core/contracts'
import { MAX_COURSE_PRESENTER_NAME_LENGTH } from '@sistemazero/core/course/presenter'
import { canonicalJson } from '@sistemazero/core/creations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningOwnReadReceiptSchema } from '@sistemazero/core/learning-identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import { getEnv } from '../lib/env'
import type { CertificateConfig, CertificateExportView } from '../lib/types'
import { renderCertificatePdf } from '../server/certificate-pdf'
import type { MembersClient } from '../server/clients'
import { capturePrivateReviewReadWindow } from '../server/pinta-lesson-read-view'
import {
  type R2PrivateHead,
  type R2PrivateObject,
  type R2PutObjectInput,
  r2GetObjectPrivate,
  r2HeadObjectPrivate,
  r2PutObjectPrivate,
} from '../server/r2'
import type { SessionModule } from '../server/session'

export type CertificateRoutes = ReturnType<typeof createCertificateRoutes>

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
const OwnCertificateSchema = z.object({
  id: IdentityUuidSchema,
  serial: z.string().min(1).max(200),
  studentName: z.string().min(1).max(300),
  courseTitle: z.string().min(1).max(500),
  courseRef: z.string().min(1).max(200),
  completedAt: InstantSchema,
  issuedAt: InstantSchema,
  revokedAt: InstantSchema.nullable(),
  workloadHours: z.number().int().min(1).max(200).nullable().optional(),
  // Quem apresenta e as aulas no ar (Mesa da família, lote 4): só a lista do adulto traz.
  presenterName: z.string().min(1).max(MAX_COURSE_PRESENTER_NAME_LENGTH).nullable().optional(),
  lessonCount: z.number().int().min(0).max(100_000).nullable().optional(),
})
const OwnCertificateListSchema = z.object({
  certificates: z.array(OwnCertificateSchema).max(100),
  nextCursor: z
    .object({
      issuedAt: InstantSchema.regex(/^(?!0000-)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/),
      id: IdentityUuidSchema,
    })
    .nullable(),
  legacyState: z.enum(['known', 'classification_pending']),
  readReceipt: LearningOwnReadReceiptSchema,
})
/**
 * A versão do DESENHO do PDF (`server/certificate-pdf.ts`). Ela entra na chave do cache: o PDF
 * fica guardado no R2 e todo download serve o guardado, então sem a versão um conserto no
 * renderizador só valia para as emissões NOVAS, e quem já tinha emitido baixava o PDF velho
 * para sempre.
 *
 * ⚠️ Mudou o desenho ou o texto do PDF? SUBA este número. O próximo download de cada
 * certificado já emitido monta o PDF de novo, com o MESMO registro imutável do members (nome,
 * curso, data, série) e a config atual do curso; o PDF da versão anterior fica sem uso no bucket.
 *
 * - v1: `certificates/<id>.pdf` (sem versão na chave).
 * - v2 (06/10/2026): o "concluiu" que saía duas vezes, o `bodyText` e o título "Certificado de
 *   Criador" da config nova.
 * - v3 (30/11/2026): carga horária na linha da data, nome do curso em negrito na frase, empresa
 *   (razão social e CNPJ) embaixo da assinatura da empresa e a formação do ministrante embaixo
 *   da dele. A chave ganhou a impressão do conteúdo (abaixo).
 */
export const CERTIFICATE_LAYOUT_VERSION = 3

/**
 * Artefato no bucket PRIVADO (servido só por esta rota, mesma origem). Desde a v3 a chave leva
 * uma impressão da carga horária e da config do bloco: os certificados antigos mostram a carga
 * ATUAL do curso, e a equipe pode trocar assinaturas e formação no Admin; com a chave só pelo id,
 * o PDF guardado antes da mudança seria servido para sempre.
 *
 * Revisão da A4 (05/12/2026): a impressão leva também a base da verificação (o QR,
 * `<base>/validar/<id>`). O bucket é o mesmo para o Família e o Escola: sem a base na chave, o PDF
 * montado sem QR (app sem `APP_PUBLIC_URL`) seria servido para sempre a quem tem a base.
 */
export function certificatePdfKey(
  id: string,
  content: { workloadHours?: number | null; config?: CertificateConfig | null; verifyBase: string },
): string {
  const fingerprint = createHash('sha256')
    .update(
      JSON.stringify([content.workloadHours ?? null, content.config ?? null, content.verifyBase]),
    )
    .digest('hex')
    .slice(0, 16)
  return `certificates/${id}.v${CERTIFICATE_LAYOUT_VERSION}.${fingerprint}.pdf`
}

/** A base pública da verificação (`APP_PUBLIC_URL`, sem a barra do fim); `''` sem a variável. */
function configuredVerifyBase(): string {
  return getEnv().APP_PUBLIC_URL?.replace(/\/+$/, '') ?? ''
}

/**
 * Onde o PDF emitido fica guardado: o R2 PRIVADO. É injetável SÓ para o teste da rota conferir a
 * chave (a versão do desenho): mockar o módulo `server/r2` foi rejeitado, porque o registro de mocks
 * do bun é global na suíte e outros testes importam o R2 de verdade.
 */
export interface CertificatePdfStorage {
  head(key: string): Promise<R2PrivateHead | null>
  get(key: string): Promise<R2PrivateObject>
  put(input: R2PutObjectInput): Promise<void>
}

const R2_PRIVADO: CertificatePdfStorage = {
  head: r2HeadObjectPrivate,
  get: r2GetObjectPrivate,
  put: r2PutObjectPrivate,
}

/** Validação inexistente/indisponível → resposta pública neutra (não vaza). */
const NOT_VALID = {
  valid: false as const,
  revoked: false,
  studentName: null,
  courseTitle: null,
  issuedAt: null,
  revokedAt: null,
  serial: null,
  workloadHours: null,
  instructor: null,
}

function pdfFilename(courseRef: string): string {
  const slug = courseRef
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
  return slug ? `certificado-${slug}.pdf` : 'certificado.pdf'
}

/**
 * Rotas do certificado de conclusão (consumidas pelos apps de aluno):
 * - `GET  /api/members/lessons/:lessonId/blocks/:blockId/certificate` — estado (emitir vs baixar).
 * - `POST /api/members/lessons/:lessonId/blocks/:blockId/certificate` — emite (idempotente) e
 *   devolve o PDF em STREAM (mesma origem, sem CORS); cacheia o PDF no R2 privado.
 * - `GET  /api/certificates/:id/validate` — PÚBLICA (sem login): validação por QR.
 */
export function createCertificateRoutes(deps: {
  members: Pick<
    MembersClient,
    | 'getCertificateState'
    | 'issueCertificate'
    | 'validateCertificate'
    | 'exportOwnCertificate'
    | 'listOwnCertificates'
  >
  session: Pick<SessionModule, 'getSession'>
  storage?: CertificatePdfStorage
  clock?: () => number
  /** A base da verificação no QR. Padrão: a `APP_PUBLIC_URL`. Injetável só para o teste. */
  verifyBase?: () => string
}) {
  const {
    members,
    session,
    storage = R2_PRIVADO,
    clock = Date.now,
    verifyBase: readVerifyBase = configuredVerifyBase,
  } = deps

  const unavailable = () =>
    NextResponse.json(
      {
        error: {
          code: 'CERTIFICATE_UNAVAILABLE',
          message: 'Não foi possível conferir seu certificado agora. Tente novamente.',
        },
      },
      { status: 503, headers: { 'cache-control': 'private, no-store' } },
    )
  const changed = () =>
    NextResponse.json(
      {
        error: {
          code: 'CERTIFICATE_CHANGED',
          message: 'O certificado ou a sessão mudou. Abra esta página novamente.',
        },
      },
      { status: 409, headers: { 'cache-control': 'private, no-store' } },
    )
  function capture(value: CertificateExportView, started: number) {
    try {
      const parsed = LearningOwnReadReceiptSchema.safeParse(value.readReceipt),
        certificate = OwnCertificateSchema.safeParse(value.certificate)
      if (
        !parsed.success ||
        !certificate.success ||
        (value.config !== null && (typeof value.config !== 'object' || Array.isArray(value.config)))
      )
        return null
      const receipt = parsed.data,
        current = capturePrivateReviewReadWindow(
          { checkedAt: receipt.checkedAt, validUntil: receipt.validUntil },
          started,
          clock,
        ),
        authority = receipt.authority
      return {
        certificate: certificate.data,
        assertCurrent: current.assertCurrent,
        deadline: Math.min(started + 2000, Date.parse(receipt.validUntil)),
        actorKey: canonicalJson({
          actor: authority.actor,
          subject: authority.subject,
          sessionKind: authority.sessionKind,
        }),
      }
    } catch {
      return null
    }
  }
  async function ownedPdf(
    request: Request,
    initial: CertificateExportView,
    started: number,
    expectedId?: string,
  ) {
    const first = capture(initial, started)
    if (!first) return unavailable()
    const certificate = first.certificate,
      config = initial.config
    if (expectedId && certificate.id !== expectedId) return changed()
    if (certificate.revokedAt)
      return NextResponse.json(
        { error: { code: 'CERTIFICATE_REVOKED', message: 'Certificado revogado.' } },
        { status: 410 },
      )
    const verifyBase = readVerifyBase().replace(/\/+$/, ''),
      key = certificatePdfKey(certificate.id, {
        workloadHours: certificate.workloadHours,
        config,
        verifyBase,
      }),
      contents = canonicalJson([certificate, config]),
      headers = {
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="${pdfFilename(certificate.courseRef)}"`,
        'cache-control': 'private, no-store',
      }
    try {
      request.signal.throwIfAborted()
      first.assertCurrent()
      if (!(await storage.head(key))) {
        // Preparação do artefato privado do sistema. A entrega abaixo exige sua própria autorização atual.
        const verifyUrl = verifyBase ? `${verifyBase}/validar/${certificate.id}` : '',
          bytes = await renderCertificatePdf({ certificate, config: config ?? {}, verifyUrl })
        await storage.put({ key, body: Buffer.from(bytes), contentType: 'application/pdf' })
      }
      let current = first
      const refreshIfExpired = async () => {
        request.signal.throwIfAborted()
        if (clock() < started) return unavailable()
        if (clock() >= current.deadline) {
          // Nova leitura factual perto da entrega: nunca estende o recibo anterior nem repete emissão/prêmio.
          const nextStarted = clock(),
            next = await members.exportOwnCertificate(certificate.id)
          if (next.status !== 200 || !next.body)
            return NextResponse.json(next.body ?? { error: { code: 'CERTIFICATE_UNAVAILABLE' } }, {
              status: next.status === 200 ? 502 : next.status,
            })
          const proof = capture(next.body, nextStarted)
          if (!proof) return unavailable()
          if (
            proof.actorKey !== first.actorKey ||
            proof.certificate.id !== certificate.id ||
            canonicalJson([proof.certificate, next.body.config]) !== contents
          )
            return changed()
          current = proof
        }
        return null
      }
      const denied = await refreshIfExpired()
      if (denied) return denied
      request.signal.throwIfAborted()
      current.assertCurrent()
      const object = await storage.get(key)
      let delivered = false
      try {
        // O GET do armazenamento também pode atravessar o prazo do recibo.
        const failure = await refreshIfExpired()
        if (failure) return failure
        request.signal.throwIfAborted()
        current.assertCurrent()
        const response = new NextResponse(object.body, { status: 200, headers })
        delivered = true
        return response
      } finally {
        if (!delivered) await object.body.cancel().catch(() => undefined)
      }
    } catch {
      return unavailable()
    }
  }

  const certificateState = {
    GET: async (_req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      const { lessonId, blockId } = await ctx.params
      const { status, body } = await members.getCertificateState(lessonId, blockId)
      return NextResponse.json(body ?? { error: { code: 'CERTIFICATE_STATE_FAILED' } }, { status })
    },
  }

  const certificateIssue = {
    POST: async (req: Request, ctx: { params: Promise<{ lessonId: string; blockId: string }> }) => {
      // Impersonação (claim `act`) é SOMENTE-LEITURA: suporte não emite certificado alheio.
      const user = await session.getSession()
      if (isReadonlyImpersonation(user)) {
        return NextResponse.json(
          { error: { code: 'IMPERSONATION_READONLY', message: 'Sessão de suporte é só leitura.' } },
          { status: 403 },
        )
      }

      const { lessonId, blockId } = await ctx.params
      const started = clock(),
        { status, body } = await members.issueCertificate(lessonId, blockId)
      if (status !== 200 || !body) {
        // 409 (não elegível) e demais erros chegam ao cliente como vieram.
        return NextResponse.json(body ?? { error: { code: 'CERTIFICATE_FAILED' } }, {
          status: status === 200 ? 502 : status,
        })
      }

      return ownedPdf(req, body, started)
    },
  }

  const certificateOwnExport = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const { id } = await ctx.params
      if (!UUID_RE.test(id))
        return NextResponse.json({ error: { code: 'INVALID_CERTIFICATE' } }, { status: 400 })
      const started = clock(),
        result = await members.exportOwnCertificate(id)
      if (result.status !== 200 || !result.body)
        return NextResponse.json(result.body ?? { error: { code: 'CERTIFICATE_UNAVAILABLE' } }, {
          status: result.status === 200 ? 502 : result.status,
        })
      return ownedPdf(req, result.body, started, id.toLowerCase())
    },
  }
  const certificateOwnList = {
    GET: async (req: Request) => {
      const query = new URL(req.url).searchParams,
        issuedAt = query.get('afterIssuedAt'),
        id = query.get('afterId')
      if (Boolean(issuedAt) !== Boolean(id))
        return NextResponse.json({ error: { code: 'INVALID_CURSOR' } }, { status: 400 })
      const started = clock(),
        result = await members.listOwnCertificates(issuedAt && id ? { issuedAt, id } : undefined)
      if (result.status !== 200 || !result.body)
        return NextResponse.json(result.body ?? { error: { code: 'CERTIFICATES_UNAVAILABLE' } }, {
          status: result.status === 200 ? 502 : result.status,
        })
      const parsed = OwnCertificateListSchema.safeParse(result.body)
      if (!parsed.success) return unavailable()
      try {
        capturePrivateReviewReadWindow(
          {
            checkedAt: parsed.data.readReceipt.checkedAt,
            validUntil: parsed.data.readReceipt.validUntil,
          },
          started,
          clock,
        ).assertCurrent()
      } catch {
        return unavailable()
      }
      return NextResponse.json(
        {
          certificates: parsed.data.certificates,
          nextCursor: parsed.data.nextCursor,
          legacyState: parsed.data.legacyState,
        },
        { headers: { 'cache-control': 'private, no-store' } },
      )
    },
  }

  const certificateValidate = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const { id } = await ctx.params
      if (!UUID_RE.test(id)) return NextResponse.json(NOT_VALID, { status: 200 })
      const { status, body } = await members.validateCertificate(id)
      if (status !== 200 || !body) return NextResponse.json(NOT_VALID, { status: 200 })
      return NextResponse.json(body, { status: 200 })
    },
  }

  return {
    certificateState,
    certificateIssue,
    certificateValidate,
    certificateOwnExport,
    certificateOwnList,
  }
}
