import 'server-only'
import {
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  type ActivityManifest,
  ActivityManifestApplyViewSchema,
  ActivityManifestPreviewViewSchema,
  ActivityManifestSchema,
  ApplyActivityManifestCommandSchema,
  PreviewActivityManifestCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { z } from 'zod'
import { forwardUpstream } from './forward'
import { type GatewayResponse, gatewayFetch } from './gateway'

const BASE = '/members/admin'
type Result = GatewayResponse<unknown>

function refused(status: number, code: string, message: string): Result {
  return { status, body: { error: { code, message } } }
}

/** A autoria não pode ser armazenada em cache, inclusive quando a resposta é um erro. */
function respond(result: Result) {
  const response = forwardUpstream(result)
  response.headers.set('cache-control', 'private, no-store')
  return response
}

const unexpected = () =>
  refused(502, 'UPSTREAM_ERROR', 'Não foi possível confirmar o resultado. Tente novamente.')

async function readCommand<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ ok: true; value: T } | { ok: false; result: Result }> {
  if (
    !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '') ||
    request.headers.has('content-encoding')
  )
    return {
      ok: false,
      result: refused(400, 'VALIDATION_ERROR', 'Envie um manifesto no formato JSON.'),
    }
  try {
    const raw = await readJsonBodyWithLimit(
      request,
      ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
      request.signal,
    )
    const parsed = schema.safeParse(raw)
    if (!parsed.success)
      return {
        ok: false,
        result: refused(
          400,
          'VALIDATION_ERROR',
          'O manifesto ou as opções de importação são inválidos. Confira o arquivo e tente novamente.',
        ),
      }
    return { ok: true, value: parsed.data }
  } catch (error) {
    return {
      ok: false,
      result:
        error instanceof RequestBodyTooLargeError
          ? refused(413, 'PAYLOAD_TOO_LARGE', 'O manifesto ultrapassou o tamanho permitido.')
          : refused(400, 'VALIDATION_ERROR', 'Não foi possível ler o JSON do manifesto.'),
    }
  }
}

type ItemIdentity = { sourceNamespace: string; key: string }
function entryIdentity(entry: ItemIdentity) {
  return JSON.stringify([entry.sourceNamespace, entry.key])
}

/** Um 200 de outro lote não pode aparecer como sucesso para a importação que a pessoa conferiu. */
function matchesItems(manifest: ActivityManifest, items: readonly ItemIdentity[]) {
  const entries = manifest.kind === 'library' ? manifest.activities : [manifest]
  const expected = new Set(entries.map(entryIdentity))
  const actual = new Set(items.map(entryIdentity))
  return (
    items.length === entries.length &&
    actual.size === items.length &&
    [...actual].every((identity) => expected.has(identity))
  )
}

export async function previewActivityManifest(request: Request) {
  const input = await readCommand(request, PreviewActivityManifestCommandSchema)
  if (!input.ok) return respond(input.result)
  const result = await gatewayFetch(`${BASE}/activity-manifests/preview`, {
    method: 'POST',
    body: input.value,
    signal: request.signal,
  })
  if (result.status >= 400) return respond(result)
  const parsed = ActivityManifestPreviewViewSchema.safeParse(result.body)
  const manifest = input.value.manifest
  const entries = manifest.kind === 'library' ? manifest.activities : [manifest]
  if (
    !parsed.success ||
    parsed.data.manifestKind !== manifest.kind ||
    (manifest.kind === 'library' &&
      (parsed.data.library.sourceNamespace !== manifest.sourceNamespace ||
        parsed.data.library.key !== manifest.key)) ||
    (input.value.targetLibraryId !== null &&
      parsed.data.library.libraryId !== input.value.targetLibraryId) ||
    !matchesItems(manifest, parsed.data.items) ||
    parsed.data.items.some((item) => {
      const entry = entries.find((value) => entryIdentity(value) === entryIdentity(item))
      return entry?.contentVersion !== item.contentVersion || entry?.content.title !== item.title
    })
  )
    return respond(unexpected())
  return respond({ status: 200, body: parsed.data })
}

export async function applyActivityManifest(request: Request) {
  const input = await readCommand(request, ApplyActivityManifestCommandSchema)
  if (!input.ok) return respond(input.result)
  const result = await gatewayFetch(`${BASE}/activity-manifests/apply`, {
    method: 'POST',
    body: input.value,
    signal: request.signal,
  })
  if (result.status >= 400) return respond(result)
  const parsed = ActivityManifestApplyViewSchema.safeParse(result.body)
  if (
    !parsed.success ||
    parsed.data.operationId !== input.value.operationId ||
    (input.value.targetLibraryId !== null &&
      parsed.data.libraryId !== input.value.targetLibraryId) ||
    !matchesItems(input.value.manifest, parsed.data.items)
  )
    return respond(unexpected())
  return respond({ status: 200, body: parsed.data })
}

async function exportManifest(request: Request, rawId: string, kind: 'library' | 'activity') {
  const id = IdentityUuidSchema.safeParse(rawId)
  if (!id.success)
    return respond(refused(404, 'NOT_FOUND', 'Não encontramos o conteúdo para exportação.'))
  const segment = kind === 'library' ? 'activity-libraries' : 'library-activities'
  const result = await gatewayFetch(`${BASE}/${segment}/${id.data}/manifest`, {
    signal: request.signal,
  })
  if (result.status >= 400) return respond(result)
  const manifest = ActivityManifestSchema.safeParse(result.body)
  if (!manifest.success || manifest.data.kind !== kind) return respond(unexpected())
  return respond({ status: 200, body: manifest.data })
}

export const exportActivityLibraryManifest = (request: Request, libraryId: string) =>
  exportManifest(request, libraryId, 'library')

export const exportActivityManifest = (request: Request, activityId: string) =>
  exportManifest(request, activityId, 'activity')
