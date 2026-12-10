import 'server-only'
import { z } from 'zod'
import {
  type CreationHistoryImportTransport,
  copyCreationHistoryImportObjects,
} from './creation-history-import-files'

/**
 * Virada, lote V7a: a entrada do trabalhador dos bytes da importação das criações, para o operador
 * rodar UMA passada pelo padrão `railway ssh` (scripts/criacoes/copiar-bytes.ts) dentro do contêiner
 * do app que já tem as credenciais do R2 das criações (`R2_UGC_BUCKET`): o community-kids ou o
 * community. O Members não tem o R2 e o app não tem o token interno do Members: o operador lê o
 * endereço privado e o token do Members pela CLI do Railway e os passa no pedido (pela entrada do
 * ssh, só na memória). O trabalhador fala com o Members só pela rede privada
 * (`*.railway.internal`, a rota que o gateway público não tem) e devolve só contagens.
 */
const PRIVATE_HOST = /^[a-z0-9-]+\.railway\.internal$/
export const CREATION_HISTORY_COPY_SERVICES = ['community-kids', 'community'] as const

export const CreationHistoryCopyRequestSchema = z.strictObject({
  environmentId: z.string().min(1).max(80),
  service: z.enum(CREATION_HISTORY_COPY_SERVICES),
  membersUrl: z
    .string()
    .url()
    .refine((value) => {
      const url = new URL(value)
      return (
        url.protocol === 'http:' &&
        PRIVATE_HOST.test(url.hostname) &&
        url.pathname === '/' &&
        !url.search &&
        !url.username &&
        !url.password
      )
    }, 'Use o endereço privado do Members (http://<serviço>.railway.internal:<porta>).'),
  token: z.string().min(16).max(512),
  limit: z.number().int().min(1).max(200).default(50),
  maxPages: z.number().int().min(1).max(1000).default(200),
})
export type CreationHistoryCopyRequest = z.input<typeof CreationHistoryCopyRequestSchema>

export class CreationHistoryCopyRefusedError extends Error {
  override readonly name = 'CreationHistoryCopyRefusedError'
}

export async function runCreationHistoryCopy(
  request: CreationHistoryCopyRequest,
  deps: {
    env?: Record<string, string | undefined>
    fetch?: typeof fetch
    createObject?: (key: string, bytes: Uint8Array) => Promise<boolean>
    readObject?: (key: string) => Promise<Uint8Array | null>
  } = {},
) {
  const parsed = CreationHistoryCopyRequestSchema.safeParse(request)
  if (!parsed.success)
    throw new CreationHistoryCopyRefusedError(
      `Pedido da cópia inválido: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    )
  const input = parsed.data,
    env = deps.env ?? process.env
  // O contêiner certo: o ambiente e o serviço que o operador pediu, e o R2 das criações presente.
  if (env.RAILWAY_ENVIRONMENT_ID !== input.environmentId)
    throw new CreationHistoryCopyRefusedError('Contêiner de outro ambiente. Nada foi feito.')
  if (env.RAILWAY_SERVICE_NAME !== input.service)
    throw new CreationHistoryCopyRefusedError('Serviço inesperado. Nada foi feito.')
  if (!env.R2_UGC_BUCKET)
    throw new CreationHistoryCopyRefusedError(
      'Este contêiner não tem o R2 das criações. Nada foi feito.',
    )
  const send = deps.fetch ?? fetch,
    base = input.membersUrl.replace(/\/+$/, '')
  const transport: CreationHistoryImportTransport = {
    async post(path, body) {
      const response = await send(`${base}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': input.token,
          'x-consumer-id': 'member-shell',
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      })
      const text = await response.text()
      let parsedBody: unknown = null
      if (text)
        try {
          parsedBody = JSON.parse(text)
        } catch {
          parsedBody = null
        }
      return { status: response.status, body: parsedBody }
    },
  }
  return copyCreationHistoryImportObjects({
    transport,
    limit: input.limit,
    maxPages: input.maxPages,
    ...(deps.createObject ? { createObject: deps.createObject } : {}),
    ...(deps.readObject ? { readObject: deps.readObject } : {}),
  })
}
