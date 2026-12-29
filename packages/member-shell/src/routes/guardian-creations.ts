import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CreationDropAckSchema,
  CreationDropsStoredSchema,
  GUARDIAN_CREATION_DROP_MAX_BYTES,
  GuardianCreationDownloadStoredSchema,
  GuardianCreationDropCanceledSchema,
  GuardianCreationDropSchema,
  GuardianCreationDropsSchema,
  GuardianCreationItemIdSchema,
  GuardianCreationsSchema,
  type GuardianCreationTool,
  GuardianCreationToolSchema,
  guardianCreationDropFileName,
  guardianCreationDropKey,
  isGuardianCreationDropKey,
} from '@sistemazero/core/parent-controls/guardian-creations'
import { NextResponse } from 'next/server'
import { isReadonlyImpersonation } from '../lib/act'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import { r2DeleteObjectUgc, r2PresignGetUgc, r2PutObjectUgc } from '../server/r2'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'
import { createParentReportRoute } from './parent-report-source'

type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>

/** Onde ficam os arquivos: o bucket privado das criações (o mesmo dos desenhos da aula). */
export interface GuardianCreationStorage {
  put(key: string, body: Uint8Array): Promise<void>
  remove(key: string): Promise<void>
  /** Um link curto de leitura (o navegador nunca vê a chave). */
  link(key: string, contentType: string): Promise<string>
}

/** O link vale 10 minutos: a tela baixa logo depois de pedir. */
export const GUARDIAN_CREATION_LINK_SECONDS = 600
/** O cabeçalho com o nome do arquivo enviado pelo responsável (codificado com `encodeURIComponent`). */
export const GUARDIAN_CREATION_FILE_NAME_HEADER = 'x-sz-file-name'

export const privateGuardianCreationStorage: GuardianCreationStorage = {
  put: (key, body) =>
    r2PutObjectUgc({
      key,
      body,
      contentType: 'application/octet-stream',
      cacheControl: 'private, no-store',
    }),
  remove: (key) => r2DeleteObjectUgc(key),
  link: (key, contentType) =>
    r2PresignGetUgc(key, {
      expiresInSeconds: GUARDIAN_CREATION_LINK_SECONDS,
      responseContentType: contentType,
      responseCacheControl: 'private, no-store',
    }),
}

type ToolParams = { id: string; tool: string }
type ItemParams = ToolParams & { creationId: string }
type DropParams = ToolParams & { dropId: string }

function profileAndTool(params: ToolParams) {
  const profile = IdentityUuidSchema.safeParse(params.id)
  const tool = GuardianCreationToolSchema.safeParse(params.tool)
  return profile.success && tool.success
    ? { profileId: profile.data.toLowerCase(), tool: tool.data }
    : null
}

const invalid = () => error('VALIDATION_ERROR', 'O pedido das criações é inválido.', 400)
const unavailable = () =>
  error(
    'GUARDIAN_CREATIONS_UNAVAILABLE',
    'Não conseguimos falar com a conta da criança agora.',
    503,
  )

/** A resposta do Members que não é 200, em palavras para o responsável. */
function upstreamFailure(result: GatewayResponse) {
  const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403)
    return error('FORBIDDEN', 'Esta ação não está disponível para a sua conta.', 403)
  if (code === 'GUARDIAN_CREATION_DROPS_FULL')
    return error(
      'GUARDIAN_CREATION_DROPS_FULL',
      'Já há arquivos demais esperando. Espere a criança abrir a ferramenta ou cancele algum.',
      409,
    )
  if (code === 'GUARDIAN_CREATION_UNSUPPORTED')
    return error(
      'GUARDIAN_CREATION_UNSUPPORTED',
      'Esta criação ainda não pode ser baixada por aqui.',
      409,
    )
  if (result.status === 404)
    return error('GUARDIAN_CREATION_NOT_FOUND', 'Isto não está mais na conta da criança.', 404)
  if (result.status === 400) return invalid()
  return unavailable()
}

function sameOrigin(request: Request) {
  return isSameOriginRequest({
    secFetchSite: request.headers.get('sec-fetch-site'),
    origin: request.headers.get('origin'),
    host:
      request.headers.get('x-forwarded-host') ??
      request.headers.get('host') ??
      new URL(request.url).host,
  })
}

/** O começo do arquivo tem de ser o de um JSON (`{`) ou de um ZIP (`PK\x03\x04`), pelo nome. */
export function guardianCreationFileLooksRight(fileName: string, bytes: Uint8Array): boolean {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.zip'))
    return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04
  let index = 0
  // O BOM do UTF-8 e os espaços antes do JSON.
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) index = 3
  while (index < bytes.length && [0x20, 0x09, 0x0a, 0x0d].includes(bytes[index] as number)) index++
  return bytes[index] === 0x7b
}

/**
 * As criações da criança na área do responsável (Família, aba Criações, 16/12/2026). Mesma sessão e
 * mesmo transporte do acompanhamento; o Members confere a guarda no Auth (`read_progress` para ler e
 * baixar, `manage_consents` para mandar arquivo). As chaves dos arquivos nunca chegam ao navegador:
 * o BFF as troca por links curtos (10 minutos).
 *
 * - `list.GET`: as criações vivas de uma ferramenta, com miniatura, nome e data.
 * - `download.GET`: o link curto do arquivo da criação (o documento da ferramenta em gzip).
 * - `drops.GET`: os arquivos que esperam a criança nesta ferramenta e quantos ainda cabem.
 * - `drops.POST`: o corpo é o arquivo (`application/octet-stream`), o nome no cabeçalho
 *   `x-sz-file-name`. O BFF confere a sessão, a origem, o nome, o tamanho (teto da ferramenta) e o
 *   começo do arquivo, confere a permissão lendo os envios, guarda no bucket privado na pasta do
 *   perfil (`guardianCreationDropKey`) e registra no Members. Recusado: o arquivo é apagado.
 * - `drop.DELETE`: cancela um envio que ainda espera e apaga o arquivo.
 */
export function createParentCreationsRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Gateway,
  storage: GuardianCreationStorage = privateGuardianCreationStorage,
  newId: () => string = randomUUID,
) {
  const list = createParentReportRoute(session, gateway, (params: ToolParams) => {
    const target = profileAndTool(params)
    if (!target) return null
    return {
      path: `/members/parents/children/${target.profileId}/creations/${target.tool}`,
      parse(body: unknown) {
        const parsed = GuardianCreationsSchema.safeParse(body)
        return parsed.success &&
          parsed.data.profileId === target.profileId &&
          parsed.data.tool === target.tool
          ? parsed.data
          : null
      },
    }
  })

  const download = createParentReportRoute(session, gateway, (params: ItemParams) => {
    const target = profileAndTool(params)
    const item = GuardianCreationItemIdSchema.safeParse(params.creationId)
    if (!target || !item.success) return null
    return {
      path: `/members/parents/children/${target.profileId}/creations/${target.tool}/${item.data}/download`,
      async parse(body: unknown) {
        const parsed = GuardianCreationDownloadStoredSchema.safeParse(body)
        if (
          !parsed.success ||
          parsed.data.profileId !== target.profileId ||
          parsed.data.tool !== target.tool ||
          parsed.data.id !== item.data
        )
          return null
        const { key, ...rest } = parsed.data
        try {
          return {
            ...rest,
            encoding: 'gzip' as const,
            url: await storage.link(key, 'application/gzip'),
          }
        } catch {
          return null
        }
      },
    }
  })

  const dropsPath = (target: { profileId: string; tool: GuardianCreationTool }) =>
    `/members/parents/children/${target.profileId}/creations/${target.tool}/drops`

  const dropsList = createParentReportRoute(session, gateway, (params: ToolParams) => {
    const target = profileAndTool(params)
    if (!target) return null
    return {
      path: dropsPath(target),
      parse(body: unknown) {
        const parsed = GuardianCreationDropsSchema.safeParse(body)
        return parsed.success &&
          parsed.data.profileId === target.profileId &&
          parsed.data.tool === target.tool
          ? parsed.data
          : null
      },
    }
  })

  async function upload(request: Request, context: { params: Promise<ToolParams> }) {
    const parent = await readParentDocumentSession(session, request)
    if (parent instanceof Response) return parent
    if (!sameOrigin(request))
      return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
    const target = profileAndTool(await context.params)
    if (!target || new URL(request.url).searchParams.size > 0) return invalid()
    let rawName: string
    try {
      rawName = decodeURIComponent(request.headers.get(GUARDIAN_CREATION_FILE_NAME_HEADER) ?? '')
    } catch {
      return invalid()
    }
    const fileName = guardianCreationDropFileName(rawName, target.tool)
    if (!fileName)
      return error(
        'GUARDIAN_CREATION_FILE_TYPE',
        target.tool === 'pinta'
          ? 'Escolha um arquivo do Pinta (.pinta.json, .json ou .zip).'
          : 'Escolha um arquivo do Molda (.molda.json, .json ou .zip).',
        415,
      )
    const max = GUARDIAN_CREATION_DROP_MAX_BYTES[target.tool]
    const tooLarge = () =>
      error(
        'PAYLOAD_TOO_LARGE',
        `O arquivo passou de ${Math.round(max / (1024 * 1024))} MB, o tamanho que a ferramenta aceita.`,
        413,
      )
    if (Number(request.headers.get('content-length') ?? 0) > max) return tooLarge()
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await request.arrayBuffer())
    } catch {
      request.signal.throwIfAborted()
      return invalid()
    }
    if (bytes.length > max) return tooLarge()
    if (bytes.length === 0 || !guardianCreationFileLooksRight(fileName, bytes))
      return error(
        'GUARDIAN_CREATION_FILE_TYPE',
        'Este arquivo não parece um arquivo da ferramenta. Confira e tente de novo.',
        415,
      )
    // A permissão (`manage_consents`) e o espaço, antes de guardar qualquer coisa na pasta da criança.
    let before: GatewayResponse
    try {
      before = await gateway(dropsPath(target), { signal: request.signal, timeoutMs: 10_000 })
    } catch {
      request.signal.throwIfAborted()
      return unavailable()
    }
    if (before.status !== 200) return upstreamFailure(before)
    const current = GuardianCreationDropsSchema.safeParse(before.body)
    if (
      !current.success ||
      current.data.profileId !== target.profileId ||
      current.data.tool !== target.tool
    )
      return unavailable()
    if (current.data.remaining < 1)
      return upstreamFailure({
        status: 409,
        body: { error: { code: 'GUARDIAN_CREATION_DROPS_FULL' } },
      } as GatewayResponse)
    const id = newId().toLowerCase()
    const key = guardianCreationDropKey(target.profileId, target.tool, id)
    try {
      await storage.put(key, bytes)
    } catch {
      return error(
        'GUARDIAN_CREATION_STORAGE_UNAVAILABLE',
        'Não conseguimos guardar o arquivo agora.',
        503,
      )
    }
    const result = await gateway(dropsPath(target), {
      method: 'POST',
      body: { id, key, fileName, sizeBytes: bytes.length },
      signal: request.signal,
      timeoutMs: 10_000,
    }).catch(() => null)
    const saved = result?.status === 200 ? GuardianCreationDropSchema.safeParse(result.body) : null
    if (saved?.success && saved.data.id === id && saved.data.tool === target.tool)
      return response(saved.data)
    // Um timeout pode acontecer depois do commit. Confira a fila antes de apagar o
    // objeto, sem repetir o POST e sem depender do sinal já abortado do navegador.
    if (!result || result.status >= 500 || result.status === 200 || result.status === 408) {
      const check = await gateway(dropsPath(target), { timeoutMs: 10_000 }).catch(() => null)
      const list = check?.status === 200 ? GuardianCreationDropsSchema.safeParse(check.body) : null
      if (
        !list?.success ||
        list.data.profileId !== target.profileId ||
        list.data.tool !== target.tool
      )
        return unavailable()
      const found = list.data.drops.find((drop) => drop.id === id)
      if (found) return found.tool === target.tool ? response(found) : unavailable()
    }
    await storage.remove(key).catch(() => {})
    return result && result.status !== 200 ? upstreamFailure(result) : unavailable()
  }

  const drop = {
    DELETE: async (request: Request, context: { params: Promise<DropParams> }) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      if (!sameOrigin(request))
        return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
      const params = await context.params
      const target = profileAndTool(params)
      const dropId = IdentityUuidSchema.safeParse(params.dropId)
      if (!target || !dropId.success) return invalid()
      let result: GatewayResponse
      try {
        result = await gateway(`${dropsPath(target)}/${dropId.data.toLowerCase()}`, {
          method: 'DELETE',
          signal: request.signal,
          timeoutMs: 10_000,
        })
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
      if (result.status !== 200) return upstreamFailure(result)
      const parsed = GuardianCreationDropCanceledSchema.safeParse(result.body)
      if (
        !parsed.success ||
        parsed.data.id !== dropId.data.toLowerCase() ||
        !parsed.data.canceled ||
        (parsed.data.key !== null &&
          !isGuardianCreationDropKey(
            parsed.data.key,
            target.profileId,
            target.tool,
            parsed.data.id,
          ))
      )
        return unavailable()
      if (parsed.data.key)
        await storage.remove(parsed.data.key).catch(() => {
          // O arquivo fica na pasta do perfil, que a exclusão varre; o cancelamento valeu.
        })
      return response({ id: parsed.data.id, canceled: parsed.data.canceled })
    },
  }

  return { list, download, drops: { GET: dropsList.GET, POST: upload }, drop }
}

/**
 * "Trazer arquivo para a criança", o lado da criança (Kids, 16/12/2026): o host do Pinta e do
 * Molda lê os arquivos que o responsável mandou (`list.GET?tool=pinta|molda`, com links curtos) e
 * confirma o que a ferramenta importou (`ack.POST`); o BFF apaga o arquivo confirmado. Só a sessão
 * da criança, com o perfil da página (`x-sz-viewer`); o suporte só lê.
 */
export function createCreationDropsRoutes({
  session,
  gateway,
  storage = privateGuardianCreationStorage,
}: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: Pick<GuardianCreationStorage, 'link' | 'remove'>
}) {
  const headers = { 'Cache-Control': 'private, no-store' }
  const fail = (status: number, code: string, message: string) =>
    NextResponse.json({ error: { code, message } }, { status, headers })
  const upstream = (result: GatewayResponse) =>
    NextResponse.json(
      result.body ?? {
        error: { code: 'UPSTREAM_ERROR', message: 'Não foi possível ler os arquivos agora.' },
      },
      { status: result.status === 200 ? 502 : result.status, headers },
    )
  async function viewer(req: Request, write: boolean) {
    const user = await session.getSession()
    if (!user) return fail(401, 'UNAUTHORIZED', 'Sessão expirada.')
    if (write && isReadonlyImpersonation(user))
      return fail(403, 'IMPERSONATION_READONLY', 'Sessão de suporte é somente-leitura.')
    if (user.status !== 'active') return fail(403, 'FORBIDDEN', 'Conta inativa.')
    if (req.headers.get('x-sz-viewer') !== user.id)
      return fail(
        409,
        'VIEWER_CHANGED',
        'O perfil mudou. Abra esta página de novo para continuar no perfil atual.',
      )
    return user
  }
  return {
    list: {
      GET: async (req: Request) => {
        const user = await viewer(req, false)
        if (user instanceof Response) return user
        const query = new URL(req.url).searchParams
        const tool = GuardianCreationToolSchema.safeParse(query.get('tool'))
        if (!tool.success || [...query.keys()].some((key) => key !== 'tool'))
          return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
        const result = await gateway
          .gatewayFetch(`/members/creation-drops?tool=${tool.data}`, {
            method: 'GET',
            signal: req.signal,
          })
          .catch(() => null)
        if (!result) return fail(502, 'UPSTREAM_ERROR', 'Não foi possível ler os arquivos agora.')
        if (result.status !== 200) return upstream(result)
        const parsed = CreationDropsStoredSchema.safeParse(result.body)
        if (
          !parsed.success ||
          parsed.data.tool !== tool.data ||
          parsed.data.drops.some(
            (drop) =>
              drop.tool !== tool.data ||
              !isGuardianCreationDropKey(drop.key, user.id, tool.data, drop.id),
          )
        )
          return fail(502, 'UPSTREAM_ERROR', 'A leitura dos arquivos não foi confirmada.')
        try {
          return NextResponse.json(
            {
              tool: parsed.data.tool,
              drops: await Promise.all(
                parsed.data.drops.map(async ({ key, tool: _tool, ...drop }) => ({
                  ...drop,
                  url: await storage.link(key, 'application/octet-stream'),
                })),
              ),
            },
            { headers },
          )
        } catch {
          return fail(
            503,
            'CREATION_DROPS_UNAVAILABLE',
            'Não foi possível abrir os arquivos agora.',
          )
        }
      },
    },
    ack: {
      POST: async (req: Request, ctx: { params: Promise<{ dropId: string }> }) => {
        const user = await viewer(req, true)
        if (user instanceof Response) return user
        const dropId = IdentityUuidSchema.safeParse((await ctx.params).dropId)
        if (!dropId.success)
          return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
        const id = dropId.data.toLowerCase()
        const result = await gateway
          .gatewayFetch(`/members/creation-drops/${id}/ack`, { method: 'POST', signal: req.signal })
          .catch(() => null)
        if (!result) return fail(502, 'UPSTREAM_ERROR', 'Não foi possível confirmar agora.')
        if (result.status !== 200) return upstream(result)
        const parsed = CreationDropAckSchema.safeParse(result.body)
        if (
          !parsed.success ||
          parsed.data.id !== id ||
          !parsed.data.imported ||
          (parsed.data.key !== null &&
            !isGuardianCreationDropKey(parsed.data.key, user.id, 'pinta', id) &&
            !isGuardianCreationDropKey(parsed.data.key, user.id, 'molda', id))
        )
          return fail(502, 'UPSTREAM_ERROR', 'A confirmação não foi registrada.')
        if (parsed.data.key)
          await storage.remove(parsed.data.key).catch(() => {
            // O arquivo fica na pasta do perfil, que a exclusão varre; a confirmação valeu.
          })
        return NextResponse.json({ id, imported: parsed.data.imported }, { headers })
      },
    },
  }
}
