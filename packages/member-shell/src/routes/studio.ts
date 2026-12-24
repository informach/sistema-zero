import { pilotoMural, type TriagemMural } from '@sistemazero/core/mural/triagem'
import { analisarEnvio, type EnvioMural } from '../server/mural-triagem'
import 'server-only'
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { CREATOR_SHOWCASE_SLUGS, canonicalJson } from '@sistemazero/core/creations'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { normalizarOrigem, type OrigemDoPost } from '@sistemazero/core/mural/origem'
import {
  isStudioClassicPublication,
  isStudioProjectId,
  isStudioProPublication,
  isStudioPublication,
  isStudioPythonPublication,
  studioProPublicationUrl,
} from '@sistemazero/core/studio'
import {
  STUDIO_PUBLIC_ARTIFACT_DECISION_MS,
  type StudioPublicArtifactAuthorizationReply,
  StudioPublicArtifactAuthorizationRequestSchema,
} from '@sistemazero/core/studio/artifact-authorization'
import { isStudioPortablePath } from '@sistemazero/core/studio/portable-path'
import {
  type StudioPublicProjectMetadata,
  StudioPublicProjectMetadataSchema,
} from '@sistemazero/core/studio/public-metadata'
import {
  type StudioReservationContext,
  StudioReservationRetirementSchema,
} from '@sistemazero/core/studio/publication-reservation'
import {
  STUDIO_RECORDED_VOICE,
  STUDIO_RECORDED_VOICE_REFUSAL,
  STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  StudioFreeRuntimeDecisionSchema,
  StudioLessonRuntimeDecisionSchema,
  StudioLivePublicationRuntimeDecisionSchema,
  type StudioRuntimeCandidate,
} from '@sistemazero/core/studio/runtime-authorization'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import type { EditableStudioProject } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { ProjectDocumentError } from '@sistemazero/studio/project-document'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getEnv } from '../lib/env'
import { UGC_IMAGE_INPUT_MIME } from '../lib/hub-attachments'
import { readWallFromForm, wallUrl } from '../lib/kids-walls'
import { hasTool, learnerToolsForSession } from '../lib/learner-tools'
import { parseShowcaseAuthorship } from '../lib/showcase-authorship'
import { showcaseFailureBody } from '../lib/showcase-failure'
import { verifyCleanupSignature, verifyReservationCleanupSignature } from '../lib/studio-cleanup'
import { isPrivilegedRole } from '../lib/studio-tier'
import type {
  HubClient,
  MembersClient,
  StudioPublicationPreparation,
  StudioPublicationUpdate,
  StudioShowcaseMove,
} from '../server/clients'
import type { GatewayResponse } from '../server/gateway'
import { optimizeImage } from '../server/image-optimizer'
import { type MediaModule, mediaErrorResponse, rejectOversizedRequest } from '../server/media'
import type { MuralPedidoGate } from '../server/mural-pedido-gate'
import {
  bufferFromStream,
  MediaNotConfiguredError,
  PrivateObjectNotFoundError,
  PrivateObjectUnavailableError,
  r2GetObjectPrivate,
} from '../server/r2'
import {
  acknowledgeStudioCoverCandidate,
  commitStudioCoverCandidate,
  drainStudioCoverCandidates,
  enqueueStudioCoverCandidate,
  readStudioCoverReceipt,
} from '../server/studio-cover-candidates'
import { generateProjectDescription } from '../server/studio-description'
import {
  authorizeHostedPlay,
  hostedPlayDeadline,
  hostedPlayDormantBody,
} from '../server/studio-hosted-play'
import {
  StudioProRuntimeInputError,
  StudioProRuntimeUpstreamError,
  studioProRuntimePublicStatus,
} from '../server/studio-pro-runtime'
import {
  assertStudioProjectWithoutRecordedVoice,
  callStudioPublication,
  isStudioClassicHistoryProject,
  prepareStudioPublicProject,
  publishStudioClassicRevision,
  publishStudioProRevision,
  publishStudioPythonRevision,
  StudioPublicationError,
  studioClassicHistoryAvailable,
  studioGameFingerprint,
  studioPublicationOwner,
  studioRequiredPintaRuntimeFeatures,
} from '../server/studio-publication'
import {
  drainStudioPublicationCleanup,
  enqueueStudioPublicationCleanup,
  performStudioPublicationCleanup,
} from '../server/studio-publication-cleanup'
import {
  createStudioPublicationCover,
  retireStudioPublicationCover,
} from '../server/studio-publication-cover'
import {
  readStudioPublicationOwner,
  recordStudioPublicationOwner,
} from '../server/studio-publication-ownership'
import {
  createStudioPublicationSnapshot,
  isRetiredStudioPublicationSnapshot,
} from '../server/studio-publication-snapshot'
import {
  drainStudioReservationCleanup,
  retireStudioReservation,
} from '../server/studio-reservation-cleanup'
import { createStudioExampleFilesRoute } from './studio-example-files'
import { createStudioPublicRuntimeRoute } from './studio-public-runtime'
import { createStudioWorldMeasurementRoute } from './studio-world-measurement'

export type StudioRoutes = ReturnType<typeof createStudioRoutes>

function publicationError(error: unknown): NextResponse {
  if (error instanceof RequestBodyTooLargeError)
    return NextResponse.json(
      {
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'O projeto ficou grande demais para publicar.',
        },
      },
      { status: 413 },
    )
  if (error instanceof InvalidJsonBodyError) return invalid()
  if (error instanceof ProjectDocumentError && error.code === 'invalid-document')
    return NextResponse.json(
      { error: { code: 'INVALID_INPUT', message: error.message } },
      { status: 400 },
    )
  if (error instanceof StudioPublicationError || error instanceof StudioProRuntimeInputError)
    return NextResponse.json(
      {
        error: {
          code: (error instanceof StudioPublicationError && error.code) || 'PRO_PUBLICATION_FAILED',
          message: error.message,
        },
      },
      { status: error.status },
    )
  if (error instanceof StudioProRuntimeUpstreamError)
    return NextResponse.json(
      { error: { code: 'PRO_PUBLICATION_FAILED', message: error.message } },
      { status: studioProRuntimePublicStatus(error.status) },
    )
  return mediaErrorResponse(error)
}

const invalid = () => NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
/**
 * Extensão ainda em construção (Multiplayer, decisão de 06/12/2026): o projeto não é publicado
 * nem entregue para cópia. A frase é a mesma de todos os caminhos (`core/studio/unreleased-extensions`).
 */
const unreleasedExtension = () =>
  NextResponse.json(
    {
      error: {
        code: 'STUDIO_UNRELEASED_EXTENSION',
        message: STUDIO_UNRELEASED_EXTENSION_REFUSAL,
      },
    },
    { status: 409 },
  )
/**
 * Proteção do menor (07/12/2026): a fala gravada pela criança nunca fica pública (Mural, link de
 * jogar, remix). Entregar à professora e a galeria da aula não passam por aqui. A frase e o código
 * são os de todos os caminhos (`core/studio/recorded-voice`).
 */
const recordedVoice = (who: 'author' | 'viewer' = 'author') =>
  NextResponse.json(
    {
      error: {
        code: STUDIO_RECORDED_VOICE,
        // Quem publica lê "a sua voz"; quem só abre o link (o visitante, o remix), a frase neutra.
        message:
          who === 'author' ? STUDIO_RECORDED_VOICE_REFUSAL : STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
      },
    },
    { status: 409 },
  )
/** The client shows `error.message`; without it the author only saw a generic failure. */
const projectTooLarge = () =>
  NextResponse.json(
    {
      error: {
        code: 'PROJECT_TOO_LARGE',
        message:
          'O projeto ficou grande demais para publicar. Use imagens ou sons menores e tente de novo.',
      },
    },
    { status: 413 },
  )
/**
 * A capa acima do teto sumia do post sem aviso. Agora a publicação é recusada com a frase, e a
 * criança escolhe uma imagem menor.
 */
const coverTooLarge = () =>
  NextResponse.json(
    {
      error: {
        code: 'COVER_TOO_LARGE',
        message: 'A imagem da capa é grande demais. Escolha uma imagem menor e tente de novo.',
      },
    },
    { status: 413 },
  )
const coverTooBig = (form: FormData) => {
  const cover = form.get('cover')
  return cover instanceof File && cover.size > COVER_MAX_BYTES
}

/** Slug do servidor do Mural (kids). Só a vitrine kids chama estas rotas. */
const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/**
 * O "De onde veio" que o Estúdio do Construtor manda (campo `origem`, JSON de [{tipo, quantidade}]).
 * Cosmético: ausente ou inválido não barra a publicação, só não vai ao post (`{}`). A lista vazia
 * vale ("Tudo foi feito aqui no Estúdio").
 */
function origemDoForm(form: FormData): { origem?: OrigemDoPost } {
  const bruto = form.get('origem')
  if (typeof bruto !== 'string' || !bruto || bruto.length > 2000) return {}
  try {
    const origem = normalizarOrigem(JSON.parse(bruto))
    return origem ? { origem } : {}
  } catch {
    return {}
  }
}

const COVER_MAX_BYTES = 4 * 1024 * 1024 // print do jogo (WebP/PNG)
const PROJECT_MAX_BYTES = 6 * 1024 * 1024 // projeto auto-suficiente (assets data URLs)
const PUBLISH_MAX_BYTES = 8 * 1024 * 1024 // teto do multipart inteiro (cover + projeto + campos)
/** Prefixo do artefato jogável no bucket PRIVADO (servido só via /api/studio/play/:id). */
const PLAY_KEY = (id: string) => `studio/play/${id}.json`
/** Each upload has its own key: a replay must never restore a moderated cover URL. */
function publicationCoverKey(
  sessionId: string,
  playId: string,
  requestId: string,
  content: Uint8Array,
  extension: string,
): string {
  const digest = createHash('sha256').update(content).digest('hex')
  return `studio/cover/${sessionId}/${playId}/${requestId}-${randomUUID()}-${digest}.${extension}`
}

// Descrição: só os 3 arquivos canônicos (clampados) — NÃO o projeto com assets.
const DescribeBody = z.union([
  z.strictObject({
    kind: z.literal('python'),
    projectKind: z.enum(['classic', 'pro']),
    projectId: z.string().regex(/^[A-Za-z0-9._:-]{1,128}$/),
    sources: z
      .array(
        z.strictObject({
          path: z
            .string()
            .max(240)
            .refine(isStudioPortablePath)
            .refine((path) => path.endsWith('.py')),
          content: z.string().max(4000),
        }),
      )
      .max(6),
    title: z.string().max(200).optional(),
  }),
  z
    .object({
      kind: z.literal('classic').optional(),
      projectId: z
        .string()
        .regex(/^[A-Za-z0-9._:-]{1,128}$/)
        .optional(),
      files: z.object({
        html: z.string().max(20000).optional(),
        css: z.string().max(20000).optional(),
        js: z.string().max(40000).optional(),
      }),
      title: z.string().max(200).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('pro'),
      projectId: z.string().regex(/^[A-Za-z0-9._:-]{1,128}$/),
      sources: z
        .array(
          z
            .object({
              path: z
                .string()
                .max(240)
                .regex(
                  /^(?!.*(?:\.\.|node_modules|package-lock))[A-Za-z0-9_./-]+\.(?:[cm]?[jt]sx?|html|css|json)$/,
                ),
              content: z.string().max(4000),
            })
            .strict(),
        )
        .max(6),
      title: z.string().max(200).optional(),
    })
    .strict(),
])

// Rate-limit in-process por sessão (réplica única do kids; estado em globalThis).
const RL_KEY = Symbol.for('@sistemazero/member-shell/studio-describe-rl')
type RlMap = Map<string, { count: number; resetAt: number }>
const rlSlot = globalThis as Record<symbol, unknown>
if (!rlSlot[RL_KEY]) rlSlot[RL_KEY] = new Map<string, { count: number; resetAt: number }>()
const rlStore = rlSlot[RL_KEY] as RlMap
function describeRateLimited(key: string): boolean {
  const now = Date.now()
  const e = rlStore.get(key)
  if (!e || e.resetAt <= now) {
    if (!e && rlStore.size >= 5000) {
      for (const [id, entry] of rlStore) if (entry.resetAt <= now) rlStore.delete(id)
      if (rlStore.size >= 5000) return true
    }
    rlStore.set(key, { count: 1, resetAt: now + 60_000 })
    return false
  }
  if (e.count >= 10) return true
  e.count += 1
  return false
}

// Dedupe do CONTADOR de jogadas por `ip:playId` (TTL 30min, in-process — réplica
// única, mesmo padrão do rate-limit acima). Só o 1º hit da janela vai com `count=1`
// ao hub; F5/reabrir não infla. É contador de VAIDADE: best-effort é suficiente.
const PLAYS_KEY = Symbol.for('@sistemazero/member-shell/studio-plays-seen')
const playsSlot = globalThis as Record<symbol, unknown>
if (!playsSlot[PLAYS_KEY]) playsSlot[PLAYS_KEY] = new Map<string, number>()
const playsSeen = playsSlot[PLAYS_KEY] as Map<string, number>
const PLAYS_TTL_MS = 30 * 60_000
/** Teto anti-OOM da borda pública: cheio de entradas VIVAS → para de contar. */
const PLAYS_MAX_ENTRIES = 50_000

// Peek/commit SEPARADOS: `peekCountPlay` decide SE conta (sem gravar) e o `commit`
// só grava DEPOIS que o hub confirma que o playId é de post VISÍVEL — assim UUIDs
// bem-formados porém inexistentes/ocultos NÃO poluem o mapa (a contagem em si é
// fundida no resolve do hub, gateada em SQL por is_showcase AND status='visible').
function peekCountPlay(ip: string, playId: string): boolean {
  const now = Date.now()
  const seenAt = playsSeen.get(`${ip}:${playId}`)
  if (seenAt !== undefined && now - seenAt < PLAYS_TTL_MS) return false
  if (playsSeen.size >= PLAYS_MAX_ENTRIES) {
    for (const [k, at] of playsSeen) {
      if (now - at >= PLAYS_TTL_MS) playsSeen.delete(k)
    }
    if (playsSeen.size >= PLAYS_MAX_ENTRIES) return false
  }
  return true
}

function commitCountPlay(ip: string, playId: string): void {
  // A janela pode ter enchido durante o await do resolve — respeita o teto anti-OOM.
  if (playsSeen.size >= PLAYS_MAX_ENTRIES) return
  playsSeen.set(`${ip}:${playId}`, Date.now())
}

/**
 * Rotas do "Compartilhar" do Estúdio (consumidas pelo community-kids):
 * - `POST /api/studio/describe` — rascunho da descrição pelo serviço de IA (servidor), fail-soft.
 * - `POST /api/studio/publish` — print→R2 público, projeto→R2 privado, post no Mural + link de jogar.
 * - `GET  /api/studio/play/:id` — PÚBLICO (sem login): stream do projeto do R2 (mesma origem).
 * - `POST /api/studio/cleanup` — S2S do hub (HMAC): apaga os artefatos R2 ao MODERAR-apagar o post.
 */
export const MURAL_PEDIDO_NECESSARIO =
  'Para mostrar no Mural, peça para um adulto primeiro: no Mural, toque em Mostrar uma criação.'

/** O pedido por projeto é adicional ao aceite para o Mural e à moderação. */
async function muralPedidoAprovado(
  gate: MuralPedidoGate,
  profileId: string,
  projetoId: string | null,
  signal: AbortSignal,
  contexto?: { titulo: string; pedir: boolean },
): Promise<string | null | NextResponse> {
  try {
    if (!(await gate.exigePedido(profileId, signal))) return contexto?.pedir ? invalid() : null
    // Um pedido explícito nunca publica, mesmo se o responsável aprovou em outra aba.
    if (contexto?.pedir && projetoId) {
      await gate.pedir(projetoId, contexto.titulo, signal)
      return NextResponse.json({ familyReview: 'requested' })
    }
    const recusa = NextResponse.json(
      {
        error: {
          code: contexto ? 'MURAL_PEDIDO_DA_ATIVIDADE' : 'MURAL_PEDIDO_NECESSARIO',
          message: contexto
            ? 'Confira os combinados e peça a um adulto da família.'
            : MURAL_PEDIDO_NECESSARIO,
        },
      },
      { status: 403 },
    )
    if (!projetoId) return recusa
    return (await gate.pedidoAprovado(projetoId, signal)) ?? recusa
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'MURAL_PEDIDO_INDISPONIVEL',
          message: 'Não deu para conferir o pedido do Mural agora. Tente de novo daqui a pouco.',
        },
      },
      { status: 503 },
    )
  }
}

export function createStudioRoutes(deps: {
  hub: HubClient
  members: MembersClient
  media: MediaModule
  audience?: 'adult' | 'kids'
  /**
   * Mural do Explorador (11/12/2026): a publicação livre no Mural dos Criadores da criança com menos de 13
   * anos só passa com o pedido aprovado por um adulto. Ausente (o adulto, os testes antigos) = sem
   * pedido, como sempre.
   */
  muralPedidos?: MuralPedidoGate
}) {
  const { hub, members, media } = deps
  const audience = deps.audience ?? 'kids'
  const muralSpaceSlug = CREATOR_SHOWCASE_SLUGS[audience]
  async function conferirMural(
    req: Request,
    form: FormData,
    wall: string,
    profileId: string,
    projetoId: string | null,
    envio: EnvioMural,
    titulo?: string,
  ) {
    const pedir = form.get('familyRequest') === '1'
    if (audience === 'kids' && wall === muralSpaceSlug && pilotoMural(process.env)) {
      const gate = deps.muralPedidos
      try {
        if (!gate?.idade || !projetoId) throw new Error('Perfil não conferido')
        const resultado = await analisarEnvio(envio, form)
        if (!resultado)
          return NextResponse.json(
            {
              error: {
                code: 'MURAL_CONTATO_EXTERNO',
                message: 'Retire links, telefones e e-mails para compartilhar o jogo.',
              },
            },
            { status: 422 },
          )
        const { revisao, modelo } = resultado
        const idade = await gate.idade(profileId, req.signal)
        if (idade !== null && idade >= 18 && idade <= 120)
          return pedir ? invalid() : (res: NextResponse) => res
        const automatico = idade !== null && idade >= 13 && idade <= 17 && modelo !== undefined
        const pedido = automatico
          ? null
          : await gate.pedidoAprovado(projetoId, req.signal, revisao.versao)
        if (!automatico && (!pedido || pedir)) {
          if (!pedir)
            return NextResponse.json(
              {
                error: {
                  code: 'MURAL_PEDIDO_DA_ATIVIDADE',
                  message: 'Confira os combinados e peça a um adulto da família.',
                },
              },
              { status: 403 },
            )
          const cover = form.get('cover')
          let capa: string | null = null
          if (cover instanceof File && cover.size && UGC_IMAGE_INPUT_MIME.has(cover.type)) {
            const original = await cover.arrayBuffer()
            const mini = await optimizeImage(original, 'ugc')
            const data = `data:${mini.contentType};base64,${mini.buffer.toString('base64')}`
            if (
              form.get('fromGallery') === '1' &&
              cover.size <= 14900 &&
              ['image/webp', 'image/png', 'image/jpeg', 'image/gif'].includes(cover.type)
            )
              capa = `data:${cover.type};base64,${Buffer.from(original).toString('base64')}`
            else if (data.length <= 20000) capa = data
          }
          const solicitado = await gate.pedir(
            projetoId,
            envio.titulo,
            req.signal,
            revisao,
            undefined,
            capa,
          )
          return NextResponse.json({ familyReview: 'requested', pedido: solicitado })
        }
        if (pedir) return invalid()
        const triagem: TriagemMural = {
          versao: revisao.versao,
          ...(pedido ? { pedido } : { modelo }),
        }
        return Object.assign(
          async (res: NextResponse, playId: string) => {
            if (res.status === 200 && !(await res.clone().json()).awaitingModeration) {
              if (pedido) await gate.publicado(pedido, playId)
              else {
                for (let i = 0; i < 2; i++) {
                  try {
                    await gate.pedir(
                      projetoId,
                      envio.titulo,
                      AbortSignal.timeout(3500),
                      revisao,
                      playId,
                    )
                    break
                  } catch {
                    if (i === 1) console.warn('[mural] aviso de publicação indisponível')
                  }
                }
              }
            }
            return res
          },
          { triagem },
        )
      } catch {
        return NextResponse.json(
          {
            error: {
              code: 'MURAL_PEDIDO_INDISPONIVEL',
              message: 'Não deu para conferir a versão agora. Tente novamente.',
            },
          },
          { status: 503 },
        )
      }
    }
    if (!deps.muralPedidos || audience !== 'kids' || wall !== muralSpaceSlug)
      return pedir ? invalid() : (response: NextResponse, _playId: string) => response
    if (pedir && !titulo) return invalid()
    const pedido = await muralPedidoAprovado(
      deps.muralPedidos,
      profileId,
      projetoId,
      req.signal,
      titulo ? { titulo, pedir } : undefined,
    )
    if (pedido instanceof NextResponse) return pedido
    return async (response: NextResponse, playId: string) => {
      if (pedido && response.status === 200) await deps.muralPedidos?.publicado(pedido, playId)
      return response
    }
  }
  // Next may reconstruct request.url with an internal host behind a reverse proxy.
  // The published frame must authorize the public app, never a forwarded project-supplied URL.
  const publicationParentOrigin = (request: Request) =>
    new URL(getEnv().APP_PUBLIC_URL ?? request.url).origin

  type PublicationContext =
    | { kind: 'free' }
    | { kind: 'lesson'; lessonId: string; blockId: string; baselineId: string }
    | { kind: 'live'; workspaceId: string; revision: number }
  // Projetos com histórico de versões no serviço de publicação: Pro, Python e, quando o
  // serviço está configurado, o jogo clássico (mesmo link, versões, restaurar).
  const retained = (project: EditableStudioProject | null) =>
    project?.kind === 'pro' ||
    project?.programmingLanguage === 'python' ||
    isStudioClassicHistoryProject(project)
  const publicMetadata = (project: EditableStudioProject) =>
    StudioPublicProjectMetadataSchema.parse({
      programmingLanguage: project.programmingLanguage ?? 'javascript',
      ...(project.runtime ? { runtime: project.runtime } : {}),
      pro: project.kind === 'pro',
      extensions: project.installedExtensions.map((extension) => extension.id).slice(0, 8),
    })
  // O Hub recebeu o jogo. A URL de jogar só existe para o público após a moderação.
  function awaitingModeration(playId: string, project: EditableStudioProject | null) {
    return NextResponse.json({
      awaitingModeration: true,
      ...(retained(project) ? { publicationId: playId } : {}),
    })
  }

  function resolvePreparation(
    result: Awaited<ReturnType<HubClient['prepareShowcaseThreadStudio']>>,
    project: EditableStudioProject | null,
    snapshotHash: string,
    spaceSlug: string,
    expectedPlayId?: string,
  ) {
    if (result.status !== 200 || !result.body)
      return NextResponse.json(showcaseFailureBody(result.body, 'SHOWCASE_FAILED'), {
        status: result.status === 200 ? 502 : result.status,
      })
    const prepared = result.body
    if (prepared.state === 'existing') {
      const thread = prepared.thread
      if (!thread.playId || !UUID_RE.test(thread.playId) || thread.playId !== prepared.playId)
        return NextResponse.json({ error: { code: 'SHOWCASE_NOT_VISIBLE' } }, { status: 409 })
      return prepared
    }
    if (prepared.state === 'retired')
      return NextResponse.json({ error: { code: 'SHOWCASE_NOT_VISIBLE' } }, { status: 409 })
    if (prepared.state === 'finalized') {
      const thread = prepared.thread
      if (thread?.status === 'pending' && thread.playId && UUID_RE.test(thread.playId))
        return awaitingModeration(thread.playId, project)
      if (thread?.status !== 'visible' || !thread.playId || !UUID_RE.test(thread.playId))
        return NextResponse.json({ error: { code: 'SHOWCASE_NOT_VISIBLE' } }, { status: 409 })
      const hasHistory =
        retained(project) ||
        thread.studioMeta?.pro === true ||
        thread.studioMeta?.programmingLanguage === 'python'
      return NextResponse.json({
        muralUrl: wallUrl(spaceSlug, thread.id),
        playUrl: `/jogar/${thread.playId}`,
        ...(hasHistory ? { publicationId: thread.playId } : {}),
        deduped: true,
      })
    }
    if (
      prepared.state !== 'reserved' ||
      !UUID_RE.test(prepared.reservationId) ||
      !UUID_RE.test(prepared.playId) ||
      prepared.snapshotHash !== snapshotHash ||
      (expectedPlayId !== undefined && prepared.playId !== expectedPlayId)
    )
      return NextResponse.json(
        { error: { code: 'INVALID_PUBLICATION_RESERVATION' } },
        { status: 502 },
      )
    return prepared
  }
  async function publishRevision(options: {
    project: EditableStudioProject
    requiredPintaRuntimeFeatures?: ReturnType<typeof studioRequiredPintaRuntimeFeatures>
    source: string
    playId: string
    owner: string
    requestId: string
    expectedVersion: number
    parentOrigin: string
    signal: AbortSignal
    context: PublicationContext
  }) {
    if (options.project.programmingLanguage !== 'python')
      return options.project.kind === 'pro'
        ? publishStudioProRevision({ ...options, project: options.project })
        : publishStudioClassicRevision({ ...options, project: options.project })
    return publishStudioPythonRevision({
      ...options,
      project: options.project,
      authorize: async (candidate: StudioRuntimeCandidate) => {
        const context = options.context
        const response =
          context.kind === 'free'
            ? await members.authorizeFreeRuntime({
                ...candidate,
                context: { kind: 'free', audience, projectId: options.project.id },
              })
            : context.kind === 'lesson'
              ? await members.authorizeLessonRuntime(context.lessonId, context.blockId, {
                  ...candidate,
                  baselineId: context.baselineId,
                })
              : await members.authorizeLivePublicationRuntime(context.workspaceId, {
                  ...candidate,
                  operation: 'execute',
                  context: {
                    kind: 'live-publication',
                    workspaceId: context.workspaceId,
                    workspaceRevision: context.revision,
                  },
                })
        if (response.status !== 200)
          throw new StudioPublicationError(
            response.status >= 500 ? 503 : 403,
            'Este projeto não está autorizado para publicar agora.',
          )
        const schema =
          context.kind === 'free'
            ? StudioFreeRuntimeDecisionSchema
            : context.kind === 'lesson'
              ? StudioLessonRuntimeDecisionSchema
              : StudioLivePublicationRuntimeDecisionSchema
        const parsed = schema.safeParse(response.body)
        if (!parsed.success)
          throw new StudioPublicationError(502, 'A autorização da publicação está inválida.')
        const expectedContext =
          context.kind === 'free'
            ? { kind: 'free', audience, projectId: options.project.id }
            : context.kind === 'lesson'
              ? {
                  kind: 'lesson',
                  lessonId: context.lessonId,
                  blockId: context.blockId,
                  baselineId: context.baselineId,
                }
              : {
                  kind: 'live-publication',
                  workspaceId: context.workspaceId,
                  workspaceRevision: context.revision,
                }
        if (canonicalJson(parsed.data.context) !== canonicalJson(expectedContext))
          throw new StudioPublicationError(
            502,
            'A autorização pertence a outro contexto de publicação.',
          )
        return parsed.data
      },
    })
  }

  async function proPublicationAccess(user: {
    role: string
    status: string
    act?: unknown
  }): Promise<NextResponse | null> {
    if (audience === 'adult' && isPrivilegedRole(user.role)) return null
    const progress = await members.getGamification()
    if (progress.status !== 200 || !progress.body)
      return NextResponse.json({ error: { code: 'JOURNEY_UNAVAILABLE' } }, { status: 503 })
    // As ferramentas da faixa (Trilhas por faixa, T8), iguais para a criança e o adulto.
    const tools = learnerToolsForSession(progress.body, user)
    if (!tools)
      return NextResponse.json({ error: { code: 'JOURNEY_UNAVAILABLE' } }, { status: 503 })
    if (!hasTool(tools, 'studio') || !hasTool(tools, 'pro'))
      return NextResponse.json({ error: { code: 'FORBIDDEN_MODE' } }, { status: 403 })
    return null
  }

  /**
   * O jogo que está hoje no link: a revisão ativa do serviço de versões ou, num post
   * clássico de antes do histórico, o primeiro retrato. `fingerprint` nulo = desconhecido.
   */
  async function publishedGame(playId: string, owner: string, signal?: AbortSignal) {
    let version = 0
    let source: string | null = null
    const runtime =
      Boolean(getEnv().STUDIO_PRO_RUNTIME_URL && getEnv().STUDIO_PRO_RUNTIME_TOKEN) ||
      studioClassicHistoryAvailable()
    if (runtime) {
      const state = await callStudioPublication({ operation: 'get', playId, owner }, signal)
      if (state && isStudioPublication(state)) {
        version = state.version
        const current = await callStudioPublication(
          { operation: 'source', playId, owner, revision: state.activeRevision },
          signal,
        )
        if (current && 'source' in current) source = current.source
      }
    }
    if (source === null) {
      try {
        const object = await r2GetObjectPrivate(PLAY_KEY(playId))
        source = (await bufferFromStream(object.body, PROJECT_MAX_BYTES)).toString('utf-8')
      } catch (error) {
        if (!(error instanceof PrivateObjectNotFoundError)) throw error
      }
    }
    let fingerprint: string | null = null
    let kind: string | null = null
    if (source !== null) {
      try {
        const raw: unknown = JSON.parse(source)
        if (!isRetiredStudioPublicationSnapshot(raw)) {
          fingerprint = studioGameFingerprint(raw)
          kind = publicationKind(raw)
        }
      } catch {
        fingerprint = null
      }
    }
    return { version, fingerprint, kind }
  }
  /** O tipo do jogo (linguagem + clássico/Pro): uma versão nova não pode trocá-lo no link. */
  function publicationKind(project: unknown): string | null {
    if (!project || typeof project !== 'object') return null
    const value = project as { programmingLanguage?: unknown; kind?: unknown }
    const kind = value.kind === 'pro' ? 'pro' : 'classic'
    return value.programmingLanguage === 'python' ? `python-${kind}` : kind
  }

  type ExistingPublication = Extract<StudioPublicationPreparation, { state: 'existing' }>

  /**
   * O mural do formulário (lote 17, seção 4.5): só no Kids; ausente = o Mural dos Criadores, como
   * antes; fora de `isKidsWallSlug` = `null` (400). No adulto o campo é ignorado.
   */
  const wallOf = (form: FormData): string | null =>
    audience === 'kids' ? readWallFromForm(form, muralSpaceSlug) : muralSpaceSlug

  /**
   * O post do projeto está em outro mural (o hub novo diz qual em `existing.wall`): a troca. Com o
   * hub de antes (sem `wall`) ou no adulto, nunca há troca.
   */
  const needsMove = (existing: ExistingPublication, spaceSlug: string): boolean =>
    audience === 'kids' &&
    typeof existing.wall?.slug === 'string' &&
    existing.wall.slug !== spaceSlug

  /**
   * A troca de mural (regra adotada 64), chamada por `updateExistingPublication` depois das
   * conferências e da revisão do jogo: o hub confere o destino como numa publicação. Recusa = a
   * resposta do hub, com o código e a frase (`WALL_CLOSED`, `SHOWCASE_MOVE_NOT_ALLOWED`...).
   */
  async function moveExisting(
    existing: ExistingPublication,
    spaceSlug: string,
  ): Promise<StudioShowcaseMove | NextResponse> {
    const moved = await hub.moveShowcase({ playId: existing.playId, spaceSlug })
    if (moved.status !== 200 || !moved.body?.thread)
      return NextResponse.json(showcaseFailureBody(moved.body, 'SHOWCASE_FAILED'), {
        status: moved.status === 200 ? 502 : moved.status,
      })
    return moved.body
  }
  const unchanged = () =>
    NextResponse.json(
      {
        error: {
          code: 'SHOWCASE_UNCHANGED',
          message: 'Seu jogo no Mural já está igual a este.',
        },
      },
      { status: 409 },
    )

  /** A frase da troca que entrou com a atualização do post que não entrou (lote 17). */
  const MOVED_WITHOUT_UPDATE =
    'Seu jogo mudou de mural, mas a descrição e a capa novas não entraram agora. Tente de novo mais tarde.'

  const kindChanged = () =>
    NextResponse.json(
      {
        error: {
          code: 'SHOWCASE_KIND_CHANGED',
          message:
            'Este projeto virou outro tipo de jogo depois de publicado e não pode atualizar o post de antes. Publique como jogo novo.',
        },
      },
      { status: 409 },
    )

  /**
   * Republicar o MESMO projeto: uma versão nova atrás do mesmo link /jogar e o post do
   * Mural atualizado (descrição, capa), mantendo comentários, jogadas e a data.
   *
   * Com a troca de mural (lote 17, `move`), a ordem garante que nada se mexe à toa: primeiro tudo o
   * que pode recusar sem efeito (o jogo publicado, o serviço de versões e o tipo do jogo quando o
   * jogo mudou), depois a revisão do jogo, depois a troca e por último a atualização do post. Com
   * o jogo IGUAL não há `SHOWCASE_UNCHANGED` (mudar de mural já é a mudança) nem revisão, e o post
   * só é atualizado se o texto ou a capa mudaram. Se algo falhar DEPOIS de mover, a resposta diz
   * que o jogo mudou de mural (`moved: true`) com um aviso, nunca um erro que esconda a troca.
   */
  async function updateExistingPublication(options: {
    req: Request
    sessionId: string
    owner: string
    existing: ExistingPublication
    project: EditableStudioProject
    projectBytes: Buffer
    /** Capturado do projeto privado ANTES da projeção pública (Pinta no Python). */
    requiredPintaRuntimeFeatures?: ReturnType<typeof studioRequiredPintaRuntimeFeatures>
    context: PublicationContext
    clientIdempotencyKey: string
    form: FormData
    defaultCoverUrl?: string | null
    /** O mural do post (o escolhido): o `muralUrl` da resposta e o destino da troca. */
    spaceSlug: string
    /** O post está em outro mural: a troca (lote 17, regra adotada 64). */
    move?: boolean
    /**
     * O texto que vai ao post, para saber se mudou em relação ao de agora (na troca com o jogo
     * igual). `title` só no Estúdio livre (na aula o título é o da autora).
     */
    postText: { description: string; title?: string; origem?: OrigemDoPost }
    update: (coverImageUrl: string | null) => Promise<GatewayResponse<StudioPublicationUpdate>>
  }): Promise<NextResponse> {
    const { req, existing, owner, project, clientIdempotencyKey } = options
    const playId = existing.playId
    const done = (threadId: string, extra?: { moved: true; notice?: string }) =>
      NextResponse.json(
        {
          muralUrl: wallUrl(options.spaceSlug, threadId),
          playUrl: `/jogar/${playId}`,
          publicationId: playId,
          updated: true,
          ...extra,
        },
        { status: 200 },
      )
    let gameChanged = true
    try {
      if (options.move) {
        const published = await publishedGame(playId, owner, req.signal)
        gameChanged = !(
          published.fingerprint && published.fingerprint === studioGameFingerprint(project)
        )
        if (gameChanged) {
          if (!retained(project))
            throw new StudioPublicationError(
              503,
              'Atualizar o jogo publicado ainda não está disponível neste ambiente.',
            )
          if (published.kind && published.kind !== publicationKind(project)) return kindChanged()
          await publishRevision({
            project,
            requiredPintaRuntimeFeatures: options.requiredPintaRuntimeFeatures ?? [],
            source: options.projectBytes.toString('utf8'),
            playId,
            owner,
            requestId: clientIdempotencyKey,
            expectedVersion: published.version,
            parentOrigin: publicationParentOrigin(req),
            signal: req.signal,
            context: options.context,
          })
        }
      } else {
        if (!retained(project))
          throw new StudioPublicationError(
            503,
            'Atualizar o jogo publicado ainda não está disponível neste ambiente.',
          )
        const published = await publishedGame(playId, owner, req.signal)
        if (published.kind && published.kind !== publicationKind(project)) return kindChanged()
        if (published.fingerprint && published.fingerprint === studioGameFingerprint(project))
          return unchanged()
        await publishRevision({
          project,
          requiredPintaRuntimeFeatures: options.requiredPintaRuntimeFeatures ?? [],
          source: options.projectBytes.toString('utf8'),
          playId,
          owner,
          requestId: clientIdempotencyKey,
          expectedVersion: published.version,
          parentOrigin: publicationParentOrigin(req),
          signal: req.signal,
          context: options.context,
        })
      }
    } catch (error) {
      return publicationError(error)
    }

    // A troca de mural, depois de tudo o que podia recusar sem efeito. Recusa = a resposta do hub
    // com o código e a frase; nada foi movido.
    let moved: StudioShowcaseMove | null = null
    if (options.move) {
      const result = await moveExisting(existing, options.spaceSlug)
      if (result instanceof NextResponse) return result
      moved = result
    }

    // Capa nova só quando a criança escolheu outra; sem ela o post mantém a atual.
    let coverImageUrl: string | null = null
    let uploadedCoverKey: string | null = null
    const cover = options.form.get('cover')
    if (
      cover instanceof File &&
      cover.size > 0 &&
      cover.size <= COVER_MAX_BYTES &&
      UGC_IMAGE_INPUT_MIME.has(cover.type)
    ) {
      try {
        const optimized = await optimizeImage(await cover.arrayBuffer(), 'ugc')
        const coverKey = publicationCoverKey(
          options.sessionId,
          playId,
          clientIdempotencyKey,
          optimized.buffer,
          optimized.extension,
        )
        await enqueueStudioCoverCandidate(audience, playId, coverKey)
        const stored = await createStudioPublicationCover({
          key: coverKey,
          body: optimized.buffer,
          contentType: optimized.contentType,
          cacheControl: 'no-store',
        })
        coverImageUrl = stored.url
        uploadedCoverKey = stored.key
      } catch {
        // best-effort: o post mantém a capa atual.
      }
    } else if (options.form.get('useDefaultCover') === '1' && options.defaultCoverUrl) {
      coverImageUrl = options.defaultCoverUrl
    }

    // Na troca com o jogo igual, o post só é atualizado se o texto ou a capa mudaram.
    if (moved && !gameChanged) {
      const thread = existing.thread
      const textChanged =
        options.postText.description !== thread.body ||
        (options.postText.title !== undefined && options.postText.title !== thread.title) ||
        JSON.stringify(options.postText.origem ?? null) !== JSON.stringify(thread.origem ?? null)
      const coverChanged = coverImageUrl !== null && coverImageUrl !== thread.coverImageUrl
      if (!textChanged && !coverChanged) return done(moved.thread.id, { moved: true })
    }

    // A resposta do hub pode vir sem corpo (rede, 5xx): o `null` é conferido logo abaixo.
    let r: GatewayResponse<StudioPublicationUpdate | null>
    try {
      r = await options.update(coverImageUrl)
    } catch {
      r = { status: 503, body: null }
    }
    if (r.status !== 200 || !r.body) {
      if (uploadedCoverKey) {
        await retireStudioPublicationCover(uploadedCoverKey).catch(() => {})
        await acknowledgeStudioCoverCandidate(audience, playId, uploadedCoverKey).catch(() => {})
      }
      // O jogo já mudou de mural: a resposta diz isso, com o aviso do que não entrou.
      if (moved) return done(moved.thread.id, { moved: true, notice: MOVED_WITHOUT_UPDATE })
      return NextResponse.json(showcaseFailureBody(r.body, 'SHOWCASE_FAILED'), {
        status: r.status === 200 ? 502 : r.status,
      })
    }
    const thread = r.body.thread
    if (uploadedCoverKey && thread.coverImageUrl === coverImageUrl) {
      try {
        // O recibo é um por link: a capa antiga sai depois que a nova vira a canônica.
        const previous = await readStudioCoverReceipt(audience, playId)
        await commitStudioCoverCandidate(audience, playId, uploadedCoverKey)
        if (previous && previous.coverUrl === r.body.previousCoverUrl)
          await retireStudioPublicationCover(previous.coverKey)
      } catch {
        // A intenção durável da capa nova reconcilia depois.
      }
    }
    if (thread.status === 'pending') return awaitingModeration(playId, project)
    return done(thread.id, moved ? { moved: true } : undefined)
  }

  const studioDescribe = {
    POST: async (req: Request) => {
      const sess = await media.requireUploadSession(req)
      if (sess instanceof NextResponse) return sess
      if (audience === 'adult' && !isPrivilegedRole(sess.role)) {
        const progress = await members.getGamification()
        const tools = progress.status === 200 ? learnerToolsForSession(progress.body, sess) : null
        if (!tools)
          return NextResponse.json({ error: { code: 'JOURNEY_UNAVAILABLE' } }, { status: 503 })
        if (!hasTool(tools, 'ai'))
          return NextResponse.json({ error: { code: 'AI_NOT_UNLOCKED' } }, { status: 403 })
      }
      if (describeRateLimited(sess.id)) {
        return NextResponse.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 })
      }
      let json: unknown
      try {
        json = await readJsonBodyWithLimit(req, 160000)
      } catch {
        return invalid()
      }
      const parsed = DescribeBody.safeParse(json)
      if (!parsed.success) return invalid()
      const result = await generateProjectDescription(parsed.data, {
        members,
        user: sess,
        signal: req.signal,
      })
      return NextResponse.json(result, { status: 200, headers: { 'Cache-Control': 'no-store' } })
    },
  }

  const studioPublish = {
    POST: async (req: Request) => {
      // Multipart fora do matcher do proxy → guard próprio (sessão estrita + anti-CSRF).
      const sess = await media.requireUploadSession(req)
      if (sess instanceof NextResponse) return sess

      // Acima do teto do multipart a recusa é permanente: o recado do projeto grande, nunca o
      // "tente de novo" que a tela mostra para VALIDATION_ERROR.
      const oversized = rejectOversizedRequest(req, PUBLISH_MAX_BYTES)
      if (oversized) return oversized.status === 413 ? projectTooLarge() : oversized

      let form: FormData
      try {
        form = await req.formData()
      } catch {
        return invalid()
      }
      if (coverTooBig(form)) return coverTooLarge()

      const lessonId = String(form.get('lessonId') ?? '')
      const blockId = String(form.get('blockId') ?? '')
      const clientIdempotencyKey = String(form.get('clientIdempotencyKey') ?? '')
      const description = String(form.get('description') ?? '').trim()
      const authorship = parseShowcaseAuthorship(form.get('authorship'))
      if (!UUID_RE.test(lessonId) || !UUID_RE.test(blockId)) return invalid()
      if (!UUID_RE.test(clientIdempotencyKey)) return invalid()
      if (description.length < 1 || description.length > 280) return invalid()
      const comOrigem = origemDoForm(form)
      const wallSlug = wallOf(form)
      if (wallSlug === null) return invalid()

      // Projeto auto-suficiente (JSON com assets data URLs). Persistimos já normalizado:
      // o player público espera o contrato completo do Project e não pode depender de
      // defaults client-side do editor.
      const projectPart = form.get('project')
      if (!(projectPart instanceof File) || projectPart.size === 0) return invalid()
      if (projectPart.size > PROJECT_MAX_BYTES) {
        return projectTooLarge()
      }
      let projectBytes: Buffer
      let publicationProject: EditableStudioProject | null = null
      let requiredPintaRuntimeFeatures: ReturnType<typeof studioRequiredPintaRuntimeFeatures> = []
      // Metadado do projeto p/ o selo de nível do remix no card do Mural (derivado
      // do projeto JÁ saneado — cosmético; o gate real do remix é no clique).
      let studioMeta: StudioPublicProjectMetadata | null = null

      // 1. Elegibilidade (UX antecipado — o hub re-valida de forma autoritativa).
      const payload = await members.getShowcasePayload(lessonId, blockId)
      if (payload.status !== 200 || !payload.body) {
        return NextResponse.json(payload.body ?? { error: { code: 'SHOWCASE_FAILED' } }, {
          status: payload.status === 200 ? 502 : payload.status,
        })
      }
      if (audience === 'adult' && payload.body.audience !== 'adult')
        return NextResponse.json({ error: { code: 'WRONG_AUDIENCE' } }, { status: 403 })
      if (!payload.body.eligible) {
        return NextResponse.json(
          {
            error: {
              code: 'SHOWCASE_NOT_ELIGIBLE',
              message: 'Este projeto ainda não pode ir para o Mural.',
            },
          },
          { status: 409 },
        )
      }

      const owner = studioPublicationOwner(sess.id, sess.activeProfile?.accountId ?? sess.id)
      let publicationContext: PublicationContext = { kind: 'free' }
      try {
        const submitted = await members.getOwnStudioSubmission(lessonId, blockId)
        if (submitted.status !== 200 || !submitted.body?.project)
          throw new StudioPublicationError(
            submitted.status >= 500 ? 503 : 409,
            'Envie este projeto antes de publicar.',
          )
        const project = await prepareEditableStudioProject(submitted.body.project)
        if (!project) return invalid()
        if (studioProjectUsesUnreleasedExtension(project)) return unreleasedExtension()
        if (studioProjectHasRecordedVoice(project)) return recordedVoice()
        publicationProject = await prepareStudioPublicProject(project)
        requiredPintaRuntimeFeatures = studioRequiredPintaRuntimeFeatures(project)
        studioMeta = publicMetadata(project)
        projectBytes = Buffer.from(JSON.stringify(publicationProject), 'utf8')
        if (projectBytes.length > PROJECT_MAX_BYTES) return projectTooLarge()
        if (project.programmingLanguage === 'python') {
          const opened = await members.openLessonStudio(lessonId, blockId)
          const baseline = z
            .object({
              id: z.string().regex(/^[a-f0-9]{64}$/),
              lessonId: z.literal(lessonId),
              blockId: z.literal(blockId),
              bound: z.literal(true),
              readOnly: z.literal(false).optional(),
            })
            .safeParse(opened.body)
          if (opened.status !== 200 || !baseline.success)
            throw new StudioPublicationError(
              opened.status >= 500 ? 503 : 409,
              'Reabra o ambiente para conferir o projeto enviado.',
            )
          publicationContext = { kind: 'lesson', lessonId, blockId, baselineId: baseline.data.id }
        }
      } catch (error) {
        return publicationError(error)
      }
      const fecharPedido = await conferirMural(
        req,
        form,
        wallSlug,
        sess.id,
        `sz_aula_${lessonId.toLowerCase()}_${blockId.toLowerCase()}`,
        {
          bytes: projectBytes,
          titulo: payload.body.title?.trim() || 'Projeto da aula',
          descricao: description,
          autoria: authorship,
          origem: comOrigem.origem,
          capaPadrao: payload.body.defaultCoverUrl,
        },
        payload.body.title?.trim() || 'Projeto da aula',
      )
      if (fecharPedido instanceof NextResponse) return fecharPedido
      const revisao =
        'triagem' in fecharPedido ? { triagem: fecharPedido.triagem as TriagemMural } : {}
      const snapshotHash = createHash('sha256').update(projectBytes).digest('hex')
      const preparation = resolvePreparation(
        await hub.prepareShowcaseThreadStudio({
          ...revisao,
          publisher: {
            authorId: sess.id,
            accountId: sess.activeProfile?.accountId ?? sess.id,
            audience,
          },
          spaceSlug: wallSlug,
          lessonId,
          blockId,
          description,
          clientIdempotencyKey,
          snapshotHash,
          studioMeta,
          ...comOrigem,
        }),
        publicationProject,
        snapshotHash,
        wallSlug,
      )
      if (preparation instanceof NextResponse) return preparation
      if (preparation.state === 'existing') {
        if (!publicationProject) return invalid()
        const updated = await updateExistingPublication({
          req,
          sessionId: sess.id,
          owner,
          existing: preparation,
          project: publicationProject,
          projectBytes,
          requiredPintaRuntimeFeatures,
          context: publicationContext,
          clientIdempotencyKey,
          form,
          defaultCoverUrl: payload.body.defaultCoverUrl ?? null,
          spaceSlug: wallSlug,
          move: needsMove(preparation, wallSlug),
          postText: { description, ...comOrigem },
          update: (coverImageUrl) =>
            hub.updateShowcaseThreadStudio({
              ...revisao,
              publisher: {
                authorId: sess.id,
                accountId: sess.activeProfile?.accountId ?? sess.id,
                audience,
              },
              spaceSlug: wallSlug,
              lessonId,
              blockId,
              coverImageUrl,
              description,
              playId: preparation.playId,
              clientIdempotencyKey,
              studioMeta,
              ...(authorship !== undefined ? { authorship } : {}),
              ...comOrigem,
            }),
        })
        return fecharPedido(updated, preparation.playId)
      }
      const { playId, reservationId } = preparation
      try {
        await recordStudioPublicationOwner(
          audience,
          playId,
          sess.id,
          StudioReservationRetirementSchema.parse({
            version: 1,
            deliveryId: `studio-reservation-cleanup:${reservationId}`,
            reservationId,
            playId,
            authorId: sess.id,
            accountId: sess.activeProfile?.accountId ?? sess.id,
            audience,
            snapshotHash,
            context: { kind: 'lesson', lessonId, blockId },
          }),
        )
      } catch (error) {
        return publicationError(error)
      }
      if (publicationProject && retained(publicationProject)) {
        try {
          await publishRevision({
            project: publicationProject,
            requiredPintaRuntimeFeatures,
            source: projectBytes.toString('utf8'),
            playId,
            owner,
            requestId: clientIdempotencyKey,
            expectedVersion: 0,
            parentOrigin: publicationParentOrigin(req),
            signal: req.signal,
            context: publicationContext,
          })
        } catch (error) {
          return publicationError(error)
        }
      }

      try {
        await createStudioPublicationSnapshot(playId, projectBytes)
      } catch (error) {
        return publicationError(error)
      }

      // 2. Capa: print/upload da criança → R2 PÚBLICO; OU a capa padrão do curso
      // (admin) quando ela escolheu "usar a capa do curso" (`useDefaultCover`). A URL
      // do admin vem do payload AUTORITATIVO do members (não confiamos no cliente).
      let coverImageUrl: string | null = null
      let uploadedCoverKey: string | null = null
      const cover = form.get('cover')
      if (
        cover instanceof File &&
        cover.size > 0 &&
        cover.size <= COVER_MAX_BYTES &&
        UGC_IMAGE_INPUT_MIME.has(cover.type)
      ) {
        try {
          const optimized = await optimizeImage(await cover.arrayBuffer(), 'ugc')
          const coverKey = publicationCoverKey(
            sess.id,
            playId,
            clientIdempotencyKey,
            optimized.buffer,
            optimized.extension,
          )
          await enqueueStudioCoverCandidate(audience, playId, coverKey)
          const stored = await createStudioPublicationCover({
            key: coverKey,
            body: optimized.buffer,
            contentType: optimized.contentType,
            cacheControl: 'no-store',
          })
          coverImageUrl = stored.url
          uploadedCoverKey = stored.key
        } catch {
          // best-effort: deixa null.
        }
      } else if (form.get('useDefaultCover') === '1') {
        coverImageUrl = payload.body.defaultCoverUrl ?? null
      }

      if (
        publicationProject?.programmingLanguage !== 'python' &&
        publicationProject?.kind === 'pro' &&
        !coverImageUrl
      ) {
        try {
          const capture = await callStudioPublication(
            { operation: 'cover', playId, owner },
            req.signal,
          )
          if (!capture || !('png' in capture))
            throw new StudioPublicationError(502, 'Não foi possível recuperar a capa verificada.')
          const optimized = await optimizeImage(
            new Uint8Array(Buffer.from(capture.png, 'base64')).buffer,
            'ugc',
          )
          const coverKey = publicationCoverKey(
            sess.id,
            playId,
            clientIdempotencyKey,
            optimized.buffer,
            optimized.extension,
          )
          await enqueueStudioCoverCandidate(audience, playId, coverKey)
          const stored = await createStudioPublicationCover({
            key: coverKey,
            body: optimized.buffer,
            contentType: optimized.contentType,
            cacheControl: 'no-store',
          })
          coverImageUrl = stored.url
          uploadedCoverKey = stored.key
        } catch (error) {
          return publicationError(error)
        }
      }

      // 4. Cria o post no Mural (o hub re-valida elegibilidade + autor do header).
      const r = await hub.createShowcaseThreadStudio({
        ...revisao,
        reservationId,
        snapshotHash,
        publisher: {
          authorId: sess.id,
          accountId: sess.activeProfile?.accountId ?? sess.id,
          audience,
        },
        spaceSlug: wallSlug,
        lessonId,
        blockId,
        coverImageUrl,
        description,
        playId,
        clientIdempotencyKey,
        studioMeta,
        ...(authorship !== undefined ? { authorship } : {}),
        ...comOrigem,
      })
      if (r.status !== 200 || !r.body) {
        return NextResponse.json(showcaseFailureBody(r.body, 'SHOWCASE_FAILED'), {
          status: r.status,
        })
      }
      const threadId = r.body.thread.id
      // O playId real é o do post DEVOLVIDO (dedupe pode trazer um post anterior).
      const resolvedPlayId = r.body.thread.playId
      if (resolvedPlayId !== playId)
        return NextResponse.json(
          { error: { code: 'PUBLICATION_RESERVATION_MISMATCH' } },
          { status: 502 },
        )
      if (uploadedCoverKey) {
        if (r.body.deduped) {
          try {
            await retireStudioPublicationCover(uploadedCoverKey)
            await acknowledgeStudioCoverCandidate(audience, playId, uploadedCoverKey)
          } catch {
            // The durable intent retries after checking the Hub's canonical cover.
          }
        } else if (
          r.body.thread.status === 'visible' &&
          r.body.thread.coverImageUrl === coverImageUrl
        ) {
          await commitStudioCoverCandidate(audience, playId, uploadedCoverKey).catch(() => {})
        }
      }
      if (r.body.thread.status === 'pending')
        return fecharPedido(awaitingModeration(resolvedPlayId, publicationProject), resolvedPlayId)
      if (r.body.thread.status !== 'visible') {
        return NextResponse.json({ error: { code: 'SHOWCASE_NOT_VISIBLE' } }, { status: 409 })
      }
      const response = NextResponse.json(
        {
          muralUrl: wallUrl(wallSlug, threadId),
          playUrl: `/jogar/${resolvedPlayId}`,
          ...(retained(publicationProject) ? { publicationId: resolvedPlayId } : {}),
          deduped: r.body.deduped,
        },
        { status: 200 },
      )
      return fecharPedido(response, resolvedPlayId)
    },
  }

  // Publish do ESTÚDIO COMPLETO (produto vendável, SEM aula): título + descrição da
  // criança (não há payload autoritativo do members). Mesma mecânica do `studioPublish`
  // (sessão estrita, sanitização do projeto, capa→R2 público, jogável→R2 privado), MENOS
  // o acoplamento de aula: NÃO há `lessonId/blockId` nem checagem de showcase-payload —
  // o HUB re-valida a POSSE do produto (S2S members) antes de criar o post.
  const studioPublishStandalone = {
    POST: async (req: Request) => {
      const sess = await media.requireUploadSession(req)
      if (sess instanceof NextResponse) return sess
      if (audience === 'adult' && !isPrivilegedRole(sess.role)) {
        const progress = await members.getGamification()
        const tools = progress.status === 200 ? learnerToolsForSession(progress.body, sess) : null
        if (!tools)
          return NextResponse.json({ error: { code: 'JOURNEY_UNAVAILABLE' } }, { status: 503 })
        if (!hasTool(tools, 'studio'))
          return NextResponse.json({ error: { code: 'JOURNEY_LOCKED' } }, { status: 403 })
        const access = await members.checkStudioAccess()
        if (access.status !== 200 || access.body?.access?.['estudio-completo'] !== true)
          return NextResponse.json(
            { error: { code: 'TOOL_ACCESS_REQUIRED' } },
            { status: access.status >= 500 ? 503 : 403 },
          )
      }

      // Acima do teto do multipart a recusa é permanente: o recado do projeto grande, nunca o
      // "tente de novo" que a tela mostra para VALIDATION_ERROR.
      const oversized = rejectOversizedRequest(req, PUBLISH_MAX_BYTES)
      if (oversized) return oversized.status === 413 ? projectTooLarge() : oversized

      let form: FormData
      try {
        form = await req.formData()
      } catch {
        return invalid()
      }
      if (coverTooBig(form)) return coverTooLarge()

      const title = String(form.get('title') ?? '').trim()
      const description = String(form.get('description') ?? '').trim()
      const clientIdempotencyKey = String(form.get('clientIdempotencyKey') ?? '')
      const authorship = parseShowcaseAuthorship(form.get('authorship'))
      if (!UUID_RE.test(clientIdempotencyKey)) return invalid()
      if (title.length < 1 || title.length > 200) return invalid()
      if (description.length < 1 || description.length > 280) return invalid()
      const comOrigem = origemDoForm(form)
      // Tag do DESAFIO do mês — repassada FROUXA (formato só): o gate real (posse
      // Clube+Estúdio + mês corrente) é o do hub, com drop silencioso da tag.
      const rawChallenge = String(form.get('challengeKey') ?? '')
      const challengeKey = /^m:\d{4}-\d{2}$/.test(rawChallenge) ? rawChallenge : null
      // "Publicar como jogo novo" (opção escondida) e o link local de uma publicação
      // antiga do projeto, para o hub adotar o post de antes.
      const asNewPost = form.get('asNewPost') === '1'
      const rawAdopt = String(form.get('adoptPlayId') ?? '')
      const adoptPlayId = UUID_RE.test(rawAdopt) ? rawAdopt : null
      const wallSlug = wallOf(form)
      if (wallSlug === null) return invalid()
      // O desafio do mês é da prateleira do Mural dos Criadores: fora dele a tag nem vai (o hub
      // também a derruba).
      const wallChallenge = wallSlug === muralSpaceSlug ? challengeKey : null

      const liveWorkspaceId = String(form.get('liveWorkspaceId') ?? '')
      const liveRevision = Number(form.get('liveRevision') ?? 0)
      let liveSnapshot: {
        title?: string
        project: Record<string, unknown>
        playId: string
        publicationToken: string
      } | null = null
      if (liveWorkspaceId) {
        if (
          !UUID_RE.test(liveWorkspaceId) ||
          !Number.isSafeInteger(liveRevision) ||
          liveRevision < 1
        )
          return invalid()
        const response = await members.getLiveShowcasePayload(
          liveWorkspaceId,
          liveRevision,
          clientIdempotencyKey,
        )
        if (
          response.status !== 200 ||
          !response.body?.eligible ||
          (audience === 'adult' && response.body?.audience !== 'adult')
        )
          return NextResponse.json(response.body ?? { error: { code: 'SHOWCASE_NOT_ELIGIBLE' } }, {
            status: response.status === 200 ? 409 : response.status,
          })
        liveSnapshot = response.body
      }

      const projectPart = form.get('project')
      if (!liveSnapshot && (!(projectPart instanceof File) || projectPart.size === 0))
        return invalid()
      if (!liveSnapshot && projectPart instanceof File && projectPart.size > PROJECT_MAX_BYTES) {
        return projectTooLarge()
      }
      let projectBytes: Buffer
      let publicationProject: EditableStudioProject | null = null
      let requiredPintaRuntimeFeatures: ReturnType<typeof studioRequiredPintaRuntimeFeatures> = []
      // Metadado do projeto p/ o selo de nível do remix (cosmético; gate real no clique).
      let studioMeta: StudioPublicProjectMetadata | null = null
      try {
        const rawProject =
          liveSnapshot?.project ??
          (projectPart instanceof File
            ? JSON.parse(Buffer.from(await projectPart.arrayBuffer()).toString('utf-8'))
            : null)
        const project = await prepareEditableStudioProject(rawProject)
        if (!project) return invalid()
        if (studioProjectUsesUnreleasedExtension(project)) return unreleasedExtension()
        if (studioProjectHasRecordedVoice(project)) return recordedVoice()
        publicationProject = await prepareStudioPublicProject(project)
        requiredPintaRuntimeFeatures = studioRequiredPintaRuntimeFeatures(project)
        studioMeta = publicMetadata(project)
        projectBytes = Buffer.from(JSON.stringify(publicationProject), 'utf-8')
        if (projectBytes.length > PROJECT_MAX_BYTES) {
          return projectTooLarge()
        }
      } catch {
        return invalid()
      }

      const owner = studioPublicationOwner(sess.id, sess.activeProfile?.accountId ?? sess.id)
      // A identidade do projeto do Estúdio livre (a oficina usa o próprio workspace).
      const sourceProjectId =
        !liveSnapshot && publicationProject && isStudioProjectId(publicationProject.id)
          ? publicationProject.id
          : null
      if (!liveSnapshot && publicationProject?.kind === 'pro') {
        const denied = await proPublicationAccess(sess)
        if (denied) return denied
        const access = await members.checkStudioAccess()
        if (access.status !== 200 || access.body?.access?.['estudio-completo'] !== true)
          return NextResponse.json(
            { error: { code: 'SHOWCASE_NOT_ELIGIBLE' } },
            { status: access.status >= 500 ? 503 : 403 },
          )
      }
      // A oficina e a aula não aparecem na galeria do Estúdio livre. A identidade da
      // atividade e o título vêm da entrega que o Members acabou de validar.
      if (sourceProjectId && /^sz_(aula|oficina)_/.test(sourceProjectId)) return invalid()
      const fecharPedido = await conferirMural(
        req,
        form,
        wallSlug,
        sess.id,
        liveSnapshot ? `sz_oficina_${liveWorkspaceId.toLowerCase()}` : sourceProjectId,
        {
          bytes: projectBytes,
          titulo: title,
          descricao: description,
          autoria: authorship,
          origem: comOrigem.origem,
          desafio: challengeKey,
          livre: !liveSnapshot,
        },
        liveSnapshot ? liveSnapshot.title?.trim() || 'Projeto da oficina' : undefined,
      )
      if (fecharPedido instanceof NextResponse) return fecharPedido
      const revisao =
        'triagem' in fecharPedido ? { triagem: fecharPedido.triagem as TriagemMural } : {}
      const snapshotHash = createHash('sha256').update(projectBytes).digest('hex')
      const preparation = resolvePreparation(
        await hub.prepareShowcaseThreadStudioStandalone({
          ...revisao,
          publisher: {
            authorId: sess.id,
            accountId: sess.activeProfile?.accountId ?? sess.id,
            audience,
          },
          ...(liveSnapshot
            ? {
                liveWorkspace: {
                  id: liveWorkspaceId,
                  revision: liveRevision,
                  playId: liveSnapshot.playId,
                  publicationToken: liveSnapshot.publicationToken,
                },
              }
            : {}),
          spaceSlug: wallSlug,
          title,
          description,
          clientIdempotencyKey,
          challengeKey: liveSnapshot ? null : wallChallenge,
          snapshotHash,
          studioMeta,
          ...comOrigem,
          ...(sourceProjectId ? { sourceProjectId } : {}),
          ...(adoptPlayId && !liveSnapshot ? { adoptPlayId } : {}),
          ...(asNewPost && !liveSnapshot ? { asNewPost: true } : {}),
        }),
        publicationProject,
        snapshotHash,
        wallSlug,
        liveSnapshot?.playId,
      )
      if (preparation instanceof NextResponse) return preparation
      if (preparation.state === 'existing') {
        if (!publicationProject) return invalid()
        const updated = await updateExistingPublication({
          req,
          sessionId: sess.id,
          owner,
          existing: preparation,
          project: publicationProject,
          projectBytes,
          requiredPintaRuntimeFeatures,
          context: liveSnapshot
            ? { kind: 'live', workspaceId: liveWorkspaceId, revision: liveRevision }
            : { kind: 'free' },
          clientIdempotencyKey,
          form,
          spaceSlug: wallSlug,
          move: needsMove(preparation, wallSlug),
          postText: { description, title, ...comOrigem },
          update: (coverImageUrl) =>
            hub.updateShowcaseThreadStudioStandalone({
              ...revisao,
              publisher: {
                authorId: sess.id,
                accountId: sess.activeProfile?.accountId ?? sess.id,
                audience,
              },
              ...(liveSnapshot
                ? {
                    liveWorkspace: {
                      id: liveWorkspaceId,
                      revision: liveRevision,
                      playId: liveSnapshot.playId,
                      publicationToken: liveSnapshot.publicationToken,
                    },
                  }
                : {}),
              spaceSlug: wallSlug,
              title,
              description,
              coverImageUrl,
              playId: preparation.playId,
              clientIdempotencyKey,
              ...(sourceProjectId ? { sourceProjectId } : {}),
              studioMeta,
              ...(authorship !== undefined ? { authorship } : {}),
              ...comOrigem,
            }),
        })
        return fecharPedido(updated, preparation.playId)
      }
      const { playId, reservationId } = preparation
      try {
        const context: StudioReservationContext = liveSnapshot
          ? { kind: 'live', workspaceId: liveWorkspaceId, revision: liveRevision }
          : { kind: 'free', audience }
        await recordStudioPublicationOwner(
          audience,
          playId,
          sess.id,
          StudioReservationRetirementSchema.parse({
            version: 1,
            deliveryId: `studio-reservation-cleanup:${reservationId}`,
            reservationId,
            playId,
            authorId: sess.id,
            accountId: sess.activeProfile?.accountId ?? sess.id,
            audience,
            snapshotHash,
            context,
          }),
        )
      } catch (error) {
        return publicationError(error)
      }
      if (publicationProject && retained(publicationProject)) {
        try {
          await publishRevision({
            project: publicationProject,
            requiredPintaRuntimeFeatures,
            source: projectBytes.toString('utf8'),
            playId,
            owner,
            requestId: clientIdempotencyKey,
            expectedVersion: 0,
            parentOrigin: publicationParentOrigin(req),
            signal: req.signal,
            context: liveSnapshot
              ? { kind: 'live', workspaceId: liveWorkspaceId, revision: liveRevision }
              : { kind: 'free' },
          })
        } catch (error) {
          return publicationError(error)
        }
      }

      try {
        await createStudioPublicationSnapshot(playId, projectBytes)
      } catch (error) {
        return publicationError(error)
      }

      // Capa (print) → R2 PÚBLICO (best-effort → null = sem capa).
      let coverImageUrl: string | null = null
      let uploadedCoverKey: string | null = null
      const cover = form.get('cover')
      if (
        cover instanceof File &&
        cover.size > 0 &&
        cover.size <= COVER_MAX_BYTES &&
        UGC_IMAGE_INPUT_MIME.has(cover.type)
      ) {
        try {
          const optimized = await optimizeImage(await cover.arrayBuffer(), 'ugc')
          const coverKey = publicationCoverKey(
            sess.id,
            playId,
            clientIdempotencyKey,
            optimized.buffer,
            optimized.extension,
          )
          await enqueueStudioCoverCandidate(audience, playId, coverKey)
          const stored = await createStudioPublicationCover({
            key: coverKey,
            body: optimized.buffer,
            contentType: optimized.contentType,
            cacheControl: 'no-store',
          })
          coverImageUrl = stored.url
          uploadedCoverKey = stored.key
        } catch {
          // best-effort: deixa null.
        }
      }

      if (
        publicationProject?.programmingLanguage !== 'python' &&
        publicationProject?.kind === 'pro' &&
        !coverImageUrl
      ) {
        try {
          const capture = await callStudioPublication(
            { operation: 'cover', playId, owner },
            req.signal,
          )
          if (!capture || !('png' in capture))
            throw new StudioPublicationError(502, 'Não foi possível recuperar a capa verificada.')
          const optimized = await optimizeImage(
            new Uint8Array(Buffer.from(capture.png, 'base64')).buffer,
            'ugc',
          )
          const coverKey = publicationCoverKey(
            sess.id,
            playId,
            clientIdempotencyKey,
            optimized.buffer,
            optimized.extension,
          )
          await enqueueStudioCoverCandidate(audience, playId, coverKey)
          const stored = await createStudioPublicationCover({
            key: coverKey,
            body: optimized.buffer,
            contentType: optimized.contentType,
            cacheControl: 'no-store',
          })
          coverImageUrl = stored.url
          uploadedCoverKey = stored.key
        } catch (error) {
          return publicationError(error)
        }
      }

      // Cria o post no Mural (o hub re-valida a POSSE do produto + autor do header).
      const r = await hub.createShowcaseThreadStudioStandalone({
        ...revisao,
        reservationId,
        snapshotHash,
        publisher: {
          authorId: sess.id,
          accountId: sess.activeProfile?.accountId ?? sess.id,
          audience,
        },
        ...(liveSnapshot
          ? {
              liveWorkspace: {
                id: liveWorkspaceId,
                revision: liveRevision,
                playId: liveSnapshot.playId,
                publicationToken: liveSnapshot.publicationToken,
              },
            }
          : {}),
        spaceSlug: wallSlug,
        title,
        description,
        coverImageUrl,
        playId,
        clientIdempotencyKey,
        challengeKey: liveSnapshot ? null : wallChallenge,
        studioMeta,
        ...(authorship !== undefined ? { authorship } : {}),
        ...comOrigem,
        // A identidade do projeto vai também na finalização: é dela que o hub grava o
        // vínculo do post (sem isso, a próxima publicação criaria outro post).
        ...(sourceProjectId ? { sourceProjectId } : {}),
        ...(asNewPost && !liveSnapshot ? { asNewPost: true } : {}),
      })
      if (r.status !== 200 || !r.body) {
        // A timeout or even a rejected retry cannot prove Hub did not commit a
        // previous attempt. Keep the stable private object for reconciliation.
        return NextResponse.json(showcaseFailureBody(r.body, 'SHOWCASE_FAILED'), {
          status: r.status,
        })
      }
      const threadId = r.body.thread.id
      const resolvedPlayId = r.body.thread.playId
      if (resolvedPlayId !== playId)
        return NextResponse.json(
          { error: { code: 'PUBLICATION_RESERVATION_MISMATCH' } },
          { status: 502 },
        )
      if (uploadedCoverKey) {
        if (r.body.deduped) {
          try {
            await retireStudioPublicationCover(uploadedCoverKey)
            await acknowledgeStudioCoverCandidate(audience, playId, uploadedCoverKey)
          } catch {
            // The durable intent retries after checking the Hub's canonical cover.
          }
        } else if (
          r.body.thread.status === 'visible' &&
          r.body.thread.coverImageUrl === coverImageUrl
        ) {
          await commitStudioCoverCandidate(audience, playId, uploadedCoverKey).catch(() => {})
        }
      }
      if (r.body.thread.status === 'pending')
        return fecharPedido(awaitingModeration(resolvedPlayId, publicationProject), resolvedPlayId)
      if (r.body.thread.status !== 'visible') {
        return NextResponse.json({ error: { code: 'SHOWCASE_NOT_VISIBLE' } }, { status: 409 })
      }
      return fecharPedido(
        NextResponse.json(
          {
            muralUrl: wallUrl(wallSlug, threadId),
            playUrl: `/jogar/${resolvedPlayId}`,
            ...(retained(publicationProject) ? { publicationId: resolvedPlayId } : {}),
            deduped: r.body.deduped,
          },
          { status: 200 },
        ),
        resolvedPlayId,
      )
    },
  }

  const studioPlay = {
    // PÚBLICO (sem login): só serve enquanto o playId segue associado a post visível
    // no Mural. O projeto fica no R2 privado, MESMA ORIGEM (sem CORS). O 1º hit por
    // ip:playId na janela também CONTA a jogada (fundido no resolve — 1 round-trip).
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const { id } = await ctx.params
      if (!UUID_RE.test(id))
        return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
      const remix = new URL(req.url).searchParams.get('remix') === '1'
      const viewer = remix ? await media.requireUploadSession(req) : null
      if (viewer instanceof NextResponse) return viewer
      if (viewer?.kids?.kind === 'support')
        return NextResponse.json({ error: { code: 'IMPERSONATION_READONLY' } }, { status: 403 })
      const wouldCount = !remix && peekCountPlay(ip, id)
      // MP-26: a jogada só conta DEPOIS da autorização (abaixo); aqui só a visibilidade.
      const playable = await hub.resolveStudioPlay(id, false)
      if (playable.status >= 500) {
        return NextResponse.json(playable.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, {
          status: playable.status,
        })
      }
      if (
        playable.status !== 200 ||
        playable.body?.visible !== true ||
        (audience === 'adult' && playable.body.audience !== 'adult')
      ) {
        return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
      }
      try {
        const obj = await r2GetObjectPrivate(PLAY_KEY(id))
        const bytes = await bufferFromStream(obj.body, PROJECT_MAX_BYTES)
        const raw: unknown = JSON.parse(bytes.toString('utf-8'))
        if (isRetiredStudioPublicationSnapshot(raw))
          return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
        let project = await prepareEditableStudioProject(raw)
        // Segunda barreira: um snapshot com extensão em construção nunca vai para jogar ou copiar.
        if (studioProjectUsesUnreleasedExtension(project)) return unreleasedExtension()
        let compiledUrl: string | undefined
        let compiledRevision: string | undefined
        let pythonRevision: string | undefined
        // A revisão EXATA que vai sair (a ativa do serviço de versões); `null` = o primeiro retrato
        // de um clássico sem histórico.
        let servedRevision: string | null = null
        if (project?.programmingLanguage === 'python' || project?.kind === 'pro') {
          const published = await callStudioPublication(
            { operation: 'resolve', playId: id },
            req.signal,
          )
          if (!published || !('source' in published))
            return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
          const wasPython = project.programmingLanguage === 'python'
          project = await prepareEditableStudioProject(JSON.parse(published.source))
          if (wasPython) {
            if (
              project?.programmingLanguage !== 'python' ||
              !isStudioPythonPublication(published.publication) ||
              project.kind !== published.publication.kind ||
              project.runtime.manifestSha256 !== published.publication.runtime.manifestSha256
            )
              throw new ProjectDocumentError('invalid-document', 'Publicação Python inválida.')
            pythonRevision = published.publication.activeRevision
            servedRevision = pythonRevision
          } else {
            if (
              project?.programmingLanguage === 'python' ||
              project?.kind !== 'pro' ||
              !isStudioProPublication(published.publication)
            )
              throw new ProjectDocumentError('invalid-document', 'Publicação Pro inválida.')
            compiledRevision = published.publication.activeRevision
            servedRevision = compiledRevision
            compiledUrl = studioProPublicationUrl(
              new URL(getEnv().STUDIO_PRO_RUNTIME_URL!).origin,
              id,
              compiledRevision,
            )
          }
        }
        if (
          project &&
          project.programmingLanguage !== 'python' &&
          project.kind !== 'pro' &&
          studioClassicHistoryAvailable()
        ) {
          // Jogo clássico com histórico: a versão ativa do link. Sem registro de versões
          // (publicado antes do histórico) vale o primeiro retrato; link desativado = 404.
          // Prazo curto: antes do histórico o /jogar clássico nem consultava o serviço de versões.
          const quick = AbortSignal.any([req.signal, AbortSignal.timeout(3_000)])
          try {
            const published = await callStudioPublication(
              { operation: 'resolve', playId: id },
              quick,
            )
            if (
              published &&
              'source' in published &&
              isStudioClassicPublication(published.publication)
            ) {
              project = await prepareEditableStudioProject(JSON.parse(published.source))
              if (project?.programmingLanguage === 'python' || project?.kind === 'pro')
                throw new ProjectDocumentError('invalid-document', 'Publicação clássica inválida.')
              servedRevision = published.publication.activeRevision
            } else {
              const status = await callStudioPublication(
                { operation: 'resolve-status', playId: id },
                quick,
              )
              if (status && 'exists' in status && status.exists)
                return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
            }
          } catch (error) {
            if (error instanceof ProjectDocumentError || error instanceof SyntaxError) throw error
            // Serviço de versões fora do ar: o jogo segue com o primeiro retrato.
            console.warn('[studio-play] classic revision unavailable', { playId: id })
          }
        }
        if (!project) throw new ProjectDocumentError('invalid-document', 'Projeto inválido.')
        // Segunda barreira da voz gravada da criança, sobre o que vai mesmo para jogar e copiar: a
        // versão ativa do serviço de versões (que pode ser uma reativada) ou o retrato antigo.
        if (studioProjectHasRecordedVoice(project)) return recordedVoice('viewer')
        // MP-26: a regra comum dos players hospedados, sobre a revisão exata que vai sair, antes
        // de qualquer byte executável (o jogo, a cópia do remix, o endereço do Pro).
        const hosted = await authorizeHostedPlay({
          members,
          playId: id,
          audience,
          revision: servedRevision,
          surface: remix ? 'remix' : 'play',
        })
        if (hosted.kind === 'unavailable')
          return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
        if (hosted.kind === 'dormant')
          return NextResponse.json(hostedPlayDormantBody(hosted.decision), {
            status: 403,
            headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
          })
        // Autorizado → conta a jogada (o 1º acesso por ip:playId na janela). A contagem é do Mural:
        // falhar nela não tira o jogo de ninguém.
        if (wouldCount) {
          const counted = await hub.resolveStudioPlay(id, true).catch(() => null)
          if (counted?.status === 200 && counted.body?.visible === true) commitCountPlay(ip, id)
        }
        const headers: Record<string, string> = {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        }
        // O player aberto pergunta de novo quando a cauda dos 12 meses acabar.
        const hostingUntil = hostedPlayDeadline(hosted)
        if (hostingUntil) headers['X-Studio-Hosting-Until'] = hostingUntil
        if (remix) {
          // A autoria é a do perfil da sessão, nunca a do responsável ou de um
          // parâmetro do cliente. Sem recibo antigo, não liberar os originais.
          const owner = await readStudioPublicationOwner(audience, id)
          const { remixProject } = await import('../server/studio-remix-art')
          try {
            const copy = await remixProject(
              project,
              Boolean(owner && viewer && viewer.id === owner.authorId),
            )
            headers['X-Studio-Remix'] = copy.replaced ? 'substituted' : 'original'
            return new NextResponse(JSON.stringify(copy.project), { status: 200, headers })
          } catch {
            return NextResponse.json(
              { error: { code: 'REMIX_ART_UNAVAILABLE' } },
              { status: 422, headers },
            )
          }
        }
        if (compiledUrl && compiledRevision) {
          headers['X-Studio-Pro-Url'] = compiledUrl
          headers['X-Studio-Pro-Revision'] = compiledRevision
        }
        if (pythonRevision) headers['X-Studio-Python-Revision'] = pythonRevision
        // 1º nome do autor (snapshot do hub) p/ a página pública mostrar "feito por
        // {nome}". Header URI-encoded (só ASCII em header; acentos escapados) — a
        // MESMA ORIGEM (rota fora do matcher) deixa o browser lê-lo. Ausente = anônimo.
        const author = playable.body?.authorDisplayName
        if (typeof author === 'string' && author.trim()) {
          headers['X-Author-Name'] = encodeURIComponent(author.trim())
        }
        return new NextResponse(JSON.stringify(project), { status: 200, headers })
      } catch (error) {
        if (error instanceof StudioPublicationError) return publicationError(error)
        if (error instanceof PrivateObjectNotFoundError)
          return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
        if (
          error instanceof PrivateObjectUnavailableError ||
          error instanceof MediaNotConfiguredError
        )
          return NextResponse.json(
            { error: { code: 'SERVICE_UNAVAILABLE' } },
            { status: 503, headers: { 'Retry-After': '5' } },
          )
        if (error instanceof ProjectDocumentError)
          return NextResponse.json(
            {
              error: {
                code: 'PROJECT_CONVERSION_PENDING',
                message: 'Este jogo está aguardando atualização. Tente novamente mais tarde.',
              },
            },
            { status: 409 },
          )
        // JSON corrompido não pode ser entregue como projeto jogável.
        if (error instanceof SyntaxError)
          return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
        return mediaErrorResponse(error)
      }
    },
  }

  // S2S do HUB (rede interna, HMAC): apaga os artefatos R2 de um post do Mural
  // APAGADO pela moderação — o snapshot jogável (R2 privado `studio/play/<id>.json`)
  // e a capa (R2 público `studio/cover/...`, que seguiria buscável pela URL). FORA do
  // matcher do proxy (não é sessão de aluno): a auth é o HMAC do hub. Só confirma
  // o recebimento após guardar uma intenção durável para todas as deleções.
  const studioCleanup = {
    POST: async (req: Request) => {
      const secret = getEnv().GATEWAY_HMAC_SECRET
      let raw: string
      try {
        raw = req.body ? (await bufferFromStream(req.body, 4096)).toString('utf8') : ''
      } catch {
        return invalid()
      }
      if (!secret)
        return NextResponse.json({ error: { code: 'CLEANUP_UNAVAILABLE' } }, { status: 503 })
      if (!verifyCleanupSignature(secret, raw, req.headers.get('x-signature'))) {
        return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
      }
      let body: { playId?: unknown; coverUrl?: unknown; authorId?: unknown }
      try {
        body = JSON.parse(raw)
      } catch {
        return invalid()
      }
      const playId = typeof body.playId === 'string' ? body.playId : ''
      if (
        !UUID_RE.test(playId) ||
        typeof body.authorId !== 'string' ||
        !UUID_RE.test(body.authorId)
      )
        return invalid()
      let intent: Awaited<ReturnType<typeof enqueueStudioPublicationCleanup>>
      try {
        intent = await enqueueStudioPublicationCleanup(
          playId.toLowerCase(),
          body.coverUrl,
          audience,
          body.authorId.toLowerCase(),
        )
      } catch {
        // Hub retries 5xx; never acknowledge cleanup before its intent is durable.
        return NextResponse.json({ error: { code: 'CLEANUP_UNAVAILABLE' } }, { status: 503 })
      }
      if (intent.alreadyCleaned) return new NextResponse(null, { status: 204 })
      try {
        await performStudioPublicationCleanup(
          intent.playId,
          intent.coverKey,
          AbortSignal.timeout(2500),
          intent.runtime,
          intent.coverReceiptKey,
          intent.ownershipKey,
        )
      } catch {
        console.info('[studio-publication] cleanup queued', { playId })
      }
      return new NextResponse(null, { status: 204 })
    },
  }

  const studioReservationCleanup = {
    POST: async (request: Request) => {
      const secret = getEnv().GATEWAY_HMAC_SECRET
      if (!secret)
        return NextResponse.json({ error: { code: 'CLEANUP_UNAVAILABLE' } }, { status: 503 })
      let raw: string
      try {
        raw = request.body ? (await bufferFromStream(request.body, 4096)).toString('utf8') : ''
      } catch {
        return invalid()
      }
      const deliveryId = request.headers.get('x-delivery-id')
      if (
        !verifyReservationCleanupSignature(
          secret,
          raw,
          request.headers.get('x-signature'),
          deliveryId,
        )
      )
        return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
      let parsed: ReturnType<typeof StudioReservationRetirementSchema.safeParse>
      try {
        parsed = StudioReservationRetirementSchema.safeParse(JSON.parse(raw))
      } catch {
        return invalid()
      }
      if (
        !parsed.success ||
        parsed.data.audience !== audience ||
        parsed.data.deliveryId !== deliveryId
      )
        return invalid()
      try {
        await retireStudioReservation(parsed.data, AbortSignal.timeout(2500))
        return new NextResponse(null, { status: 204 })
      } catch {
        return NextResponse.json({ error: { code: 'CLEANUP_UNAVAILABLE' } }, { status: 503 })
      }
    },
  }

  const studioPublicationCleanup = {
    POST: async (request: Request) => {
      const token = getEnv().STUDIO_PRO_RUNTIME_TOKEN
      const supplied = Buffer.from(request.headers.get('authorization') ?? '')
      const expected = Buffer.from(`Bearer ${token ?? ''}`)
      if (!token || supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
        return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
      try {
        const [outbox, reservationsOutbox, publications, reservations, covers] = await Promise.all([
          hub.drainStudioArtifactCleanups(),
          hub.drainStudioReservationCleanups(),
          drainStudioPublicationCleanup(),
          drainStudioReservationCleanup(),
          drainStudioCoverCandidates(audience, (playId) => hub.resolveStudioCover(playId)),
        ])
        if (outbox.status !== 200 || reservationsOutbox.status !== 200)
          throw new Error('Fila de limpeza do Hub indisponível.')
        return NextResponse.json(
          {
            outbox: outbox.body,
            reservationsOutbox: reservationsOutbox.body,
            publications,
            reservations,
            covers,
          },
          {
            headers: { 'Cache-Control': 'no-store' },
          },
        )
      } catch {
        return NextResponse.json({ error: { code: 'CLEANUP_UNAVAILABLE' } }, { status: 503 })
      }
    },
  }
  const studioPublicationAuthorize = {
    POST: async (request: Request) => {
      const token = getEnv().STUDIO_PRO_RUNTIME_TOKEN
      const supplied = Buffer.from(request.headers.get('authorization') ?? '')
      const expected = Buffer.from(`Bearer ${token ?? ''}`)
      if (!token || supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
        return NextResponse.json({ visible: false }, { status: 401 })
      try {
        // MP-27: o contexto tipado (`public-play`, revisão exata). O Worker anterior mandava só
        // `{ playId }` (a revisão ativa); a forma antiga vale durante a onda de publicação.
        const raw = await readJsonBodyWithLimit(request, 1024)
        const typed = StudioPublicArtifactAuthorizationRequestSchema.safeParse(raw)
        const legacy = z.object({ playId: z.string().uuid() }).strict().safeParse(raw)
        if (!typed.success && !legacy.success) return invalid()
        const playId = typed.success ? typed.data.context.playId : (legacy.data?.playId ?? '')
        const revision = typed.success ? typed.data.context.revision : null
        const reply = (body: StudioPublicArtifactAuthorizationReply, status = 200): NextResponse =>
          NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
        const denied = { visible: false, allowed: false, revision, expiresAt: null }
        const result = await hub.resolveStudioPlay(playId, false)
        if (result.status >= 500) return reply(denied, 503)
        if (result.status !== 200 || result.body?.visible !== true) return reply(denied)
        // MP-26: os arquivos Pro só saem para quem a regra comum deixa jogar, na revisão pedida.
        const hosted = await authorizeHostedPlay({
          members,
          playId,
          audience,
          revision,
          surface: 'pro-artifact',
        })
        if (hosted.kind !== 'playable') return reply(denied)
        const access = hosted.decision?.artifactAccess
        return reply({
          visible: true,
          allowed: true,
          revision,
          expiresAt:
            revision === null
              ? null
              : access && access.revision === revision
                ? access.expiresAt
                : // Regra observada com o Members fora: a mesma janela curta de sempre.
                  Date.now() + STUDIO_PUBLIC_ARTIFACT_DECISION_MS,
        })
      } catch {
        // Hub ou Members fora (com a regra ligada): indisponível, nunca "pode servir".
        return NextResponse.json(
          { visible: false, allowed: false, revision: null, expiresAt: null },
          { status: 503, headers: { 'Cache-Control': 'no-store' } },
        )
      }
    },
  }
  const PROJECT_ID = /^[A-Za-z0-9_-]{1,128}$/
  const studioPublication = {
    POST: async (request: Request) => {
      const user = await media.requireUploadSession(request)
      if (user instanceof NextResponse) return user
      try {
        const parsed = z
          .discriminatedUnion('operation', [
            z.object({ operation: z.literal('get'), playId: z.string().uuid() }).strict(),
            z
              .object({
                operation: z.literal('source'),
                playId: z.string().uuid(),
                revision: z.string().regex(/^[a-f0-9]{64}$/),
              })
              .strict(),
            z
              .object({
                operation: z.literal('activate'),
                playId: z.string().uuid(),
                requestId: z.string().uuid(),
                expectedVersion: z.number().int().positive(),
                revision: z.string().regex(/^[a-f0-9]{64}$/),
                disabled: z.boolean(),
              })
              .strict(),
            z
              .object({
                operation: z.literal('status'),
                // `compare` = dizer se o jogo mudou (lê a entrega ou recebe o projeto).
                compare: z.boolean().optional(),
                context: z.discriminatedUnion('kind', [
                  z
                    .object({
                      kind: z.literal('lesson'),
                      lessonId: z.string().uuid(),
                      blockId: z.string().uuid(),
                    })
                    .strict(),
                  z
                    .object({
                      kind: z.literal('free'),
                      projectId: z.string().regex(PROJECT_ID),
                      adoptPlayId: z.string().uuid().optional(),
                      project: z.unknown().optional(),
                    })
                    .strict(),
                  z.object({ kind: z.literal('live'), workspaceId: z.string().uuid() }).strict(),
                ]),
              })
              .strict(),
          ])
          .safeParse(await readJsonBodyWithLimit(request, PROJECT_MAX_BYTES + 32768))
        if (!parsed.success) return invalid()
        const input = parsed.data
        const owner = studioPublicationOwner(user.id, user.activeProfile?.accountId ?? user.id)
        if (input.operation === 'status')
          return NextResponse.json(
            await publicationStatus(input.context, owner, request.signal, input.compare === true),
            { headers: { 'Cache-Control': 'no-store' } },
          )
        // Reativar uma versão torna pública a fonte dela: a voz gravada da criança não volta ao
        // link. A versão que não dá para ler e conferir também não é reativada (desativar segue).
        if (
          input.operation === 'activate' &&
          !input.disabled &&
          audience === 'kids' &&
          pilotoMural(process.env)
        )
          return NextResponse.json(
            {
              error: {
                code: 'MURAL_REPUBLICAR',
                message: 'Abra essa versão no Estúdio e compartilhe novamente para a verificação.',
              },
            },
            { status: 409 },
          )
        if (input.operation === 'activate' && !input.disabled)
          await assertRevisionWithoutRecordedVoice(
            input.playId,
            input.revision,
            owner,
            request.signal,
          )
        const result = await callStudioPublication({ ...input, owner }, request.signal)
        // Restaurar ou desativar uma versão também é atualizar o jogo publicado.
        if (
          input.operation === 'activate' &&
          !input.disabled &&
          result &&
          isStudioPublication(result)
        )
          await hub.touchShowcase(input.playId).catch(() => null)
        return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
      } catch (error) {
        return publicationError(error)
      }
    },
  }

  /**
   * Proteção do menor: lê a fonte da revisão que vai ser reativada e confere a voz gravada. Sem a
   * fonte (o serviço não a devolve ou ela não abre como projeto), recusa: reativar às cegas poderia
   * tornar pública uma voz. O `/jogar` confere de novo a versão ativa.
   */
  async function assertRevisionWithoutRecordedVoice(
    playId: string,
    revision: string,
    owner: string,
    signal: AbortSignal,
  ): Promise<void> {
    const unreadable = () =>
      new StudioPublicationError(
        409,
        'Não deu para conferir esta versão, então ela não foi reativada.',
      )
    const read = await callStudioPublication(
      { operation: 'source', playId, owner, revision },
      signal,
    )
    if (!read || !('source' in read)) throw unreadable()
    let project: EditableStudioProject | null
    try {
      project = await prepareEditableStudioProject(JSON.parse(read.source))
    } catch {
      throw unreadable()
    }
    if (!project) throw unreadable()
    assertStudioProjectWithoutRecordedVoice(project)
  }

  /**
   * O que o botão Compartilhar precisa saber: o projeto já tem post? (o link, a descrição
   * e a capa de agora) e, quando há um projeto para comparar, se o jogo mudou desde então.
   */
  async function publicationStatus(
    context:
      | { kind: 'lesson'; lessonId: string; blockId: string }
      | { kind: 'free'; projectId: string; adoptPlayId?: string; project?: unknown }
      | { kind: 'live'; workspaceId: string },
    owner: string,
    signal: AbortSignal,
    compare: boolean,
  ) {
    const source = await hub.showcaseSource(
      context.kind === 'free'
        ? {
            kind: 'free',
            spaceSlug: muralSpaceSlug,
            projectId: context.projectId,
            ...(context.adoptPlayId ? { adoptPlayId: context.adoptPlayId } : {}),
          }
        : context,
    )
    if (source.status !== 200 || !source.body)
      throw new StudioPublicationError(
        source.status >= 500 || source.status === 200 ? 503 : source.status,
        'Não foi possível consultar a publicação agora.',
      )
    const thread = source.body.thread
    if (!thread?.playId || !UUID_RE.test(thread.playId)) return { published: false as const }
    // O mural do post de agora (lote 17); o hub de antes não diz, e então é o de sempre.
    const postWall =
      typeof source.body.wall?.slug === 'string' && source.body.wall.slug
        ? source.body.wall.slug
        : null
    let candidate: unknown = null
    if (compare && context.kind === 'free') candidate = context.project ?? null
    if (compare && context.kind === 'lesson') {
      const submitted = await members.getOwnStudioSubmission(context.lessonId, context.blockId)
      candidate = submitted.status === 200 ? (submitted.body?.project ?? null) : null
    }
    let unchangedGame: boolean | undefined
    let history = false
    try {
      const published = await publishedGame(thread.playId, owner, signal)
      history = published.version > 0
      if (candidate && published.fingerprint) {
        const project = await prepareEditableStudioProject(candidate)
        if (project)
          unchangedGame =
            studioGameFingerprint(await prepareStudioPublicProject(project)) ===
            published.fingerprint
      }
    } catch {
      // Sem a comparação, o botão segue liberado e a publicação confere de novo.
    }
    return {
      published: true as const,
      playId: thread.playId,
      wall: postWall,
      muralUrl: wallUrl(postWall ?? muralSpaceSlug, thread.id),
      playUrl: `/jogar/${thread.playId}`,
      title: thread.title,
      description: thread.body,
      // A autoria do post (Arquiteto): o diálogo abre com ela para atualizar ou apagar.
      authorship: thread.authorship ?? null,
      coverUrl: thread.coverImageUrl ?? null,
      hidden: thread.status !== 'visible',
      gameUpdatedAt: thread.gameUpdatedAt ?? null,
      history,
      ...(unchangedGame === undefined ? {} : { unchanged: unchangedGame }),
    }
  }
  return {
    studioPublicRuntime: createStudioPublicRuntimeRoute({ hub, members, audience }),
    studioExampleFiles: createStudioExampleFilesRoute({
      requireSession: (request) => media.requireUploadSession(request),
    }),
    studioWorldMeasurement: createStudioWorldMeasurementRoute({
      requireSession: (request) => media.requireUploadSession(request),
    }),
    studioDescribe,
    studioPublish,
    studioPublishStandalone,
    studioPlay,
    studioCleanup,
    studioReservationCleanup,
    studioPublicationAuthorize,
    studioPublicationCleanup,
    studioPublication,
  }
}
