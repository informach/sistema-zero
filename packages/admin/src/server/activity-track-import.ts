import 'server-only'
import {
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
  ActivityTrackImportPreviewSchema,
  ActivityTrackImportResultSchema,
  ApplyActivityTrackImportCommandSchema,
  PreviewActivityTrackImportCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { forwardUpstream } from './forward'
import { gatewayFetch } from './gateway'

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
export async function activityTrackImport(request: Request, action: 'preview' | 'apply') {
  if (
    !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '') ||
    request.headers.has('content-encoding')
  )
    return reply({ error: { code: 'VALIDATION_ERROR', message: 'Envie um índice JSON.' } }, 400)
  let raw: unknown
  try {
    raw = await readJsonBodyWithLimit(
      request,
      ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536,
      request.signal,
    )
  } catch (error) {
    return reply(
      { error: { code: 'VALIDATION_ERROR', message: 'Não foi possível ler o índice de trilhas.' } },
      error instanceof RequestBodyTooLargeError ? 413 : 400,
    )
  }
  const schema =
    action === 'preview'
      ? PreviewActivityTrackImportCommandSchema
      : ApplyActivityTrackImportCommandSchema
  const command = schema.safeParse(raw)
  if (!command.success)
    return reply(
      {
        error: { code: 'VALIDATION_ERROR', message: 'Confira o índice e as opções de importação.' },
      },
      400,
    )
  const result = await gatewayFetch(`/members/admin/activity-track-import/${action}`, {
    method: 'POST',
    body: command.data,
    signal: request.signal,
  })
  if (result.status >= 400) {
    const response = forwardUpstream(result)
    response.headers.set('cache-control', 'private, no-store')
    return response
  }
  const parsed =
    action === 'preview'
      ? ActivityTrackImportPreviewSchema.safeParse(result.body)
      : ActivityTrackImportResultSchema.safeParse(result.body)
  if (!parsed.success)
    return reply(
      {
        error: {
          code: 'UPSTREAM_ERROR',
          message: 'Não foi possível confirmar o resultado. Repita o mesmo pedido.',
        },
      },
      502,
    )
  const expected = command.data.index.tracks.map((t) => t.id)
  if (
    parsed.data.tracks.length !== expected.length ||
    parsed.data.tracks.some((t) => !expected.includes(t.key)) ||
    new Set(parsed.data.tracks.map((t) => t.key)).size !== expected.length ||
    ('operationId' in parsed.data &&
      (!('operationId' in command.data) || parsed.data.operationId !== command.data.operationId)) ||
    ('sourceNamespace' in parsed.data &&
      parsed.data.sourceNamespace !== command.data.index.sourceNamespace)
  )
    return reply(
      {
        error: {
          code: 'UPSTREAM_ERROR',
          message: 'Não foi possível confirmar o resultado. Repita o mesmo pedido.',
        },
      },
      502,
    )
  return reply(parsed.data)
}
