/**
 * As peças do ensaio das telas da criança (`online-stack.ts` com `MP_ONLINE_STACK_KIDS=1`): o Auth
 * de verdade, o Members da sala, o app Kids de verdade e a porta única na frente dele.
 *
 * - Auth: o serviço real (`packages/auth`), num banco próprio no Postgres descartável do ensaio,
 *   migrado pelo migrador do próprio Auth, com RS256 (o par efêmero de fora da produção). As
 *   contas e os perfis entram pelo domínio e pelos repositórios do Auth (como os testes de banco
 *   dele); TODA sessão (a regular do adulto, a de estudo da criança e a do convidado) sai das rotas
 *   do Auth, pela borda.
 * - Members da sala: as rotas, os serviços e as provas no Auth são os do Members
 *   (`multiplayerHostingRoutes`, `MultiplayerHostingService`, `MultiplayerPlayPeopleService` e
 *   `multiplayerSessionProof`). Ficam de mentira só as três leituras que moram no banco do Members:
 *   o direito do editor (a prévia da equipe pode criar), as chaves dos pais (participar ligado) e o
 *   tempo do dia (sem limite).
 * - App Kids: o build de produção (`next build`, standalone) do `packages/community-kids`.
 * - Porta única: o app Kids e o socket da sala na MESMA origem. A política do app (`connect-src
 *   'self' https:`) só deixa o socket ir à borda por `wss:` (o `https:` cobre o `wss:`); em vez de
 *   desligar a política no navegador, a porta repassa as páginas ao app e o socket à borda (o túnel
 *   só abre o lado do navegador depois que a borda aceitou).
 * - HTTPS, como em produção: a porta única serve o app com um certificado do próprio ensaio
 *   (`openssl`, só para 127.0.0.1, sorteado a cada ensaio; o navegador do teste o aceita com
 *   `ignoreHTTPSErrors`). Em HTTP, o WebKit não guarda os cookies `Secure`/`__Host-` do app (o
 *   aparelho da criança) e sobe para HTTPS os pedidos da página (`upgrade-insecure-requests`).
 */

import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { HOSTING_DECISIONS_PATH } from '@sistemazero/core/multiplayer/hosting-decision'
import { PLAY_PEOPLE_PATH } from '@sistemazero/core/multiplayer/invitation'
import postgres from 'postgres'
import { migrateAuthDatabase } from '../../../auth/scripts/migrate'
import { ProfileAggregate } from '../../../auth/src/domain/profile/profile.aggregate'
import { UserAggregate } from '../../../auth/src/domain/user/user.aggregate'
import { Email } from '../../../auth/src/domain/value-objects/email'
import { createDbConnection } from '../../../auth/src/infrastructure/persistence/drizzle/db'
import { profiles } from '../../../auth/src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../../auth/src/infrastructure/persistence/drizzle/user.repository'
import { createBunPasswordHasher } from '../../../auth/src/infrastructure/security/bun-password-hasher'
import { AuthorizeMultiplayerRoomRuntimeService } from '../../../members/src/application/studio/authorize-multiplayer-room-runtime.service'
import { MultiplayerHostingService } from '../../../members/src/application/studio/multiplayer-hosting.service'
import { MultiplayerPlayPeopleService } from '../../../members/src/application/studio/multiplayer-play-people.service'
import { AccessDeniedError } from '../../../members/src/domain/entitlement/entitlement.errors'
import type { StudioRuntimePolicy } from '../../../members/src/domain/studio/runtime-policy'
import type { Env as MembersEnv } from '../../../members/src/infrastructure/config/env'
import { resolveStudioFreeActor } from '../../../members/src/interfaces/http/auth'
import { multiplayerHostingRoutes } from '../../../members/src/interfaces/http/routes/multiplayer-hosting.routes'
import { studioMultiplayerRoomRuntimeRoutes } from '../../../members/src/interfaces/http/routes/studio-multiplayer-room-runtime.routes'
import { multiplayerSessionProof } from '../../../members/src/multiplayer-session-proof.composition'
import { availablePort, type GatewayAuth } from '../helpers/gateway-process'
import type { S3Storage } from './s3-storage'

export const AUTH_ISSUER = 'sz-ensaio-auth'
export const AUTH_AUDIENCE = 'sz-ensaio'
const AUTH_DIR = resolve(import.meta.dir, '../../../auth')
const KIDS_DIR = resolve(import.meta.dir, '../../../community-kids')

async function waitFor(url: string, what: string, child: { exitCode: number | null }, ms: number) {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`${what} saiu (${child.exitCode}).`)
    const ok = await fetch(url, { redirect: 'manual' }).then(
      (response) => response.status < 500,
      () => false,
    )
    if (ok) return
    await Bun.sleep(200)
  }
  throw new Error(`${what} não respondeu em ${ms} ms.`)
}

export interface AuthService extends GatewayAuth {
  /** Uma conta adulta ativa com senha (a senha é do ensaio). */
  account(input: { role: 'customer' | 'staff'; firstName: string }): Promise<{
    readonly id: string
    readonly email: string
    readonly password: string
  }>
  /** O perfil de uma criança da conta, pronto e com apelido público. */
  child(input: { accountId: string; name: string; publicNickname: string }): Promise<string>
  stop(): Promise<void>
}

/** O Auth de verdade num banco próprio do Postgres descartável (`adminDatabaseUrl`). */
export async function startAuth(adminDatabaseUrl: string): Promise<AuthService> {
  const name = `auth_ensaio_${randomUUID().replaceAll('-', '')}`
  const admin = postgres(adminDatabaseUrl, { max: 1, onnotice() {} })
  try {
    await admin.unsafe(`create database "${name}"`)
  } finally {
    await admin.end({ timeout: 5 })
  }
  const target = new URL(adminDatabaseUrl)
  target.pathname = `/${name}`
  const databaseUrl = target.toString()
  await migrateAuthDatabase(databaseUrl)

  const internalToken = `token-interno-do-auth-do-ensaio-${randomUUID()}`
  const port = await availablePort()
  const child = Bun.spawn([process.execPath, '--no-env-file', 'src/index.ts'], {
    cwd: AUTH_DIR,
    env: {
      NODE_ENV: 'test',
      PORT: String(port),
      HOST: '127.0.0.1',
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: '4',
      JWT_ALG: 'RS256',
      JWT_ISSUER: AUTH_ISSUER,
      JWT_AUDIENCE: AUTH_AUDIENCE,
      AUTH_INTERNAL_TOKEN: internalToken,
      PROFILE_ADULT_NOTICE_INTERVAL_MS: '0',
    },
    // O registro do Auth vai para a saída do ensaio (diagnóstico de recusa no CI).
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const url = `http://127.0.0.1:${port}`
  try {
    await waitFor(`${url}/auth/.well-known/jwks.json`, 'O Auth', child, 60_000)
  } catch (error) {
    child.kill()
    throw error
  }

  const connection = createDbConnection(databaseUrl, { max: 2 })
  const users = new DrizzleUserRepository(connection.db)
  const hasher = createBunPasswordHasher()
  return {
    url,
    internalToken,
    jwksUrl: `${url}/auth/.well-known/jwks.json`,
    issuer: AUTH_ISSUER,
    audience: AUTH_AUDIENCE,
    async account({ role, firstName }) {
      const id = randomUUID()
      const email = `ensaio-${id}@example.test`
      const password = randomBytes(18).toString('base64url')
      await users.create(
        UserAggregate.register({
          id,
          email: Email.create(email),
          passwordHash: await hasher.hash(password),
          firstName,
          lastName: 'Ensaio',
          role,
          status: 'active',
          passwordSet: true,
          signupSource: 'seed',
        }),
      )
      return { id, email, password }
    },
    async child({ accountId, name, publicNickname }) {
      const profile = ProfileAggregate.create({
        id: randomUUID(),
        accountUserId: accountId,
        name,
        publicNickname,
        birthDate: '2016-05-10',
      })
      await connection.db
        .insert(profiles)
        .values({ ...profile.toSnapshot(), admissionState: 'ready' })
      return profile.id
    },
    async stop() {
      child.kill('SIGTERM')
      await child.exited
      await connection.close()
    },
  }
}

export interface PlayMembers {
  readonly url: string
  readonly token: string
  /** O token interno que a borda injeta nas rotas `/members/*` (o ambiente do jogo da sala). */
  readonly internalToken: string
  stop(): Promise<void>
}

/**
 * O Members da sala: a rota privada, os serviços e as provas no Auth são os do Members; só o
 * direito do editor, as chaves dos pais e o tempo do dia (o banco do Members) ficam de mentira.
 * Com `runtimePolicy` (o Python do ensaio, `kids-python.ts`), também a rota do ambiente do jogo
 * Python da sala (`/members/internal/studio/multiplayer-room-runtime`), com o serviço do Members.
 */
export async function startPlayMembers(
  auth: AuthService,
  runtimePolicy?: StudioRuntimePolicy,
): Promise<PlayMembers> {
  const token = `token-da-regra-do-editor-do-ensaio-${randomUUID()}`
  const internalToken = `token-interno-do-members-do-ensaio-${randomUUID()}`
  // Sem política, a rota existe e recusa (como o Members sem catálogo aprovado).
  const roomRuntime = studioMultiplayerRoomRuntimeRoutes({
    service: runtimePolicy ? new AuthorizeMultiplayerRoomRuntimeService(runtimePolicy) : undefined,
    internalToken,
  })
  const proof = multiplayerSessionProof(
    { AUTH_BASE_URL: auth.url, AUTH_INTERNAL_TOKEN: auth.internalToken } as MembersEnv,
    () => new Date(),
  )
  const routes = multiplayerHostingRoutes({
    token,
    service: new MultiplayerHostingService({
      // O direito do editor: a prévia da equipe cria sem fim de cobertura; o resto, não.
      freeStudio: {
        async executeWithWindow(actor) {
          if (!actor.privileged) throw new AccessDeniedError('Sem o Estúdio Completo no ensaio.')
          // A prévia da equipe tem o catálogo inteiro (`blocks: null`), como no editor.
          return {
            access: { pro: true, modes: ['blocks'], blocks: null },
            coverageEnd: null,
          } as never
        },
      },
      // As chaves dos pais: participar ligado, hospedar desligado (a criança só entra).
      parentControls: {
        forChild: async () => ({ multiplayerParticipate: true, multiplayerHost: false }) as never,
      },
      usage: { today: async () => ({ blocked: false, remainingSeconds: null }) },
      clock: () => new Date(),
      resolveEdgeActor: resolveStudioFreeActor as never,
      sessions: { ...proof.sessions, guest: proof.guestSession },
      standing: proof.standing,
    }),
    people: new MultiplayerPlayPeopleService({
      publicNicknames: proof.publicNicknames,
      standing: proof.standing,
    }),
  })
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(incoming) {
      // O corpo inteiro é lido ANTES de qualquer resposta. A borda reaproveita a conexão com o
      // Members: um POST respondido sem ler o corpo (as rotas que este Members não tem, como o
      // `/members/usage/heartbeat` da página da criança) deixava os bytes na conexão, e o pedido
      // seguinte nela (o ambiente do jogo da sala) chegava corrompido e voltava 400 (CI 51422059140).
      const body =
        incoming.method === 'GET' || incoming.method === 'HEAD'
          ? undefined
          : await incoming.arrayBuffer()
      const request = new Request(incoming.url, {
        method: incoming.method,
        headers: incoming.headers,
        body,
      })
      const path = new URL(request.url).pathname
      if (path === HOSTING_DECISIONS_PATH || path === PLAY_PEOPLE_PATH)
        return routes.handle(request)
      if (path !== '/members/internal/studio/multiplayer-room-runtime')
        return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
      const response = await roomRuntime.handle(request)
      // A recusa do ambiente do jogo da sala vai para a saída do ensaio (o BFF só repassa o código).
      if (response.status !== 200)
        console.error(
          `[ensaio online] o Members recusou o ambiente da sala: ${response.status} ${await response.clone().text()}`,
        )
      return response
    },
  })
  return {
    url: server.url.origin,
    token,
    internalToken,
    async stop() {
      server.stop(true)
    },
  }
}

/**
 * O certificado do app Kids do ensaio (`MP_ONLINE_STACK_KIDS_TLS_*`), quando quem sobe o ensaio o
 * gerou antes: os servidores do ensaio confiam nele pelo `NODE_EXTRA_CA_CERTS` (a aula do tablet: o
 * BFF e o serviço de salas leem o armazenamento pela porta única). Sem ele, `loopbackCertificate`.
 */
function trustedKidsCertificate(): { cert: string; key: string; certFile: string } | null {
  const certFile = process.env.MP_ONLINE_STACK_KIDS_TLS_CERT
  const key = process.env.MP_ONLINE_STACK_KIDS_TLS_KEY
  if (!certFile || !key) return null
  return { cert: readFileSync(certFile, 'utf8'), key: readFileSync(key, 'utf8'), certFile }
}

/**
 * O certificado do ensaio, só para 127.0.0.1. Com o certificado de teste do executor Python
 * (`MP_ONLINE_STACK_PYTHON_TLS_*`, o ensaio Python do app Kids), o app usa o mesmo: o Chromium
 * confia só nele, pela chave pública. Sem ele, um certificado de um dia, sorteado a cada ensaio.
 */
function loopbackCertificate(): { cert: string; key: string } {
  const trusted = trustedKidsCertificate()
  if (trusted) return { cert: trusted.cert, key: trusted.key }
  const cert = process.env.MP_ONLINE_STACK_PYTHON_TLS_CERT
  const key = process.env.MP_ONLINE_STACK_PYTHON_TLS_KEY
  if (cert && key) return { cert: readFileSync(cert, 'utf8'), key: readFileSync(key, 'utf8') }
  const dir = mkdtempSync(join(tmpdir(), 'sz-ensaio-tls-'))
  try {
    const made = Bun.spawnSync(
      [
        'openssl',
        'req',
        '-x509',
        '-newkey',
        'ec',
        '-pkeyopt',
        'ec_paramgen_curve:prime256v1',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=127.0.0.1',
        '-addext',
        'subjectAltName=IP:127.0.0.1',
        '-keyout',
        join(dir, 'key.pem'),
        '-out',
        join(dir, 'cert.pem'),
      ],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    if (made.exitCode !== 0)
      throw new Error(`O certificado do ensaio não saiu: ${made.stderr.toString()}`)
    return {
      cert: readFileSync(join(dir, 'cert.pem'), 'utf8'),
      key: readFileSync(join(dir, 'key.pem'), 'utf8'),
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/** O arquivo do certificado em que o app confia para ler o armazenamento pela porta única. */
function storageTrust(): string {
  const trusted = trustedKidsCertificate()
  if (!trusted)
    throw new Error(
      'A aula do tablet precisa do certificado do app Kids do ensaio (MP_ONLINE_STACK_KIDS_TLS_*).',
    )
  return trusted.certFile
}

export interface KidsApp {
  /** A origem do app Kids no navegador (a porta única). */
  readonly origin: string
  stop(): Promise<void>
}

/**
 * O túnel de um socket da sala: o que a borda manda antes de o lado do navegador abrir fica em
 * `early` (e a queda, em `ended`) até o `open`, que passa a repassar direto.
 */
type Tunnel = {
  readonly upstream: WebSocket
  readonly early: (string | ArrayBuffer)[]
  ended: { code: number; reason: string } | null
  forward: ((data: string | ArrayBuffer) => void) | null
  end: ((code: number, reason: string) => void) | null
}

/**
 * O cliente de WebSocket do Bun aceita cabeçalhos no segundo argumento (a origem da página vai à
 * borda); o tipo do DOM, que este pacote também carrega, só conhece os subprotocolos.
 */
const BunWebSocket = WebSocket as unknown as new (
  url: string,
  options: { readonly headers: Record<string, string> },
) => WebSocket

/** Só os códigos que um socket pode mandar ao fechar (os outros viram 1011). */
const closeCode = (code: number) => (code === 1000 || (code >= 3000 && code <= 4999) ? code : 1011)

/**
 * O app Kids de verdade (o build standalone, `scripts/serve-e2e.mjs`) atrás da porta única
 * `publicPort`: as páginas e o BFF vão ao app; o socket da sala vai à borda.
 */
export async function startKidsApp(input: {
  readonly publicPort: number
  readonly gatewayUrl: string
  readonly auth: AuthService
  readonly memberShellSecret: string
  /**
   * As origens do executor Python que a página pode embutir (`STUDIO_PYTHON_FRAME_ORIGINS`). A
   * política do app é montada no `next build`: o CI compila com as mesmas origens.
   */
  readonly pythonFrameOrigins?: readonly string[]
  /**
   * O bucket UGC do R2 (a aula do tablet): o armazenamento S3 do ensaio atrás da porta única, no
   * caminho `/<bucket>/` (path-style, o `R2_S3_ENDPOINT` de QA). O Estúdio da aula grava o rascunho
   * por PUT assinado nele, e o BFF lê e assina a cópia da sala.
   */
  readonly storage?: S3Storage
}): Promise<KidsApp> {
  const origin = `https://127.0.0.1:${input.publicPort}`
  const port = await availablePort()
  const app = Bun.spawn(['node', 'scripts/serve-e2e.mjs'], {
    cwd: KIDS_DIR,
    env: {
      PATH: process.env.PATH ?? '',
      ...(process.env.HOME ? { HOME: process.env.HOME } : {}),
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      HOSTNAME: '127.0.0.1',
      PORT: String(port),
      APP_PUBLIC_URL: origin,
      GATEWAY_URL: input.gatewayUrl,
      // Como em produção: o RS256 pelo JWKS do Auth, pela borda.
      JWT_JWKS_URL: `${input.gatewayUrl}/auth/.well-known/jwks.json`,
      JWT_ISSUER: input.auth.issuer,
      JWT_AUDIENCE: input.auth.audience,
      MEMBER_SHELL_HMAC_SECRET: input.memberShellSecret,
      CREATION_CLEANUP_CRON_SECRET: 'segredo-da-limpeza-do-ensaio-das-salas',
      PARENT_GATE_HMAC_SECRET: 'segredo-do-portao-dos-pais-do-ensaio-das-salas',
      // O Família não existe no ensaio: nada responde nesta porta.
      COMMUNITY_URL: 'http://127.0.0.1:3999',
      MULTIPLAYER_FAMILY_CONTROLS: 'on',
      // O socket sai pela porta única (a mesma origem das páginas).
      MULTIPLAYER_SOCKET_URL: origin,
      ...(input.storage
        ? {
            // O S3 do ensaio fica atrás da porta única (HTTPS com o certificado do ensaio).
            NODE_EXTRA_CA_CERTS: storageTrust(),
            R2_ACCOUNT_ID: 'ensaio',
            R2_ACCESS_KEY_ID: input.storage.accessKeyId,
            R2_SECRET_ACCESS_KEY: input.storage.secretAccessKey,
            R2_UGC_BUCKET: input.storage.bucket,
            R2_S3_ENDPOINT: origin,
          }
        : {}),
      ...(input.pythonFrameOrigins?.length
        ? { STUDIO_PYTHON_FRAME_ORIGINS: JSON.stringify(input.pythonFrameOrigins) }
        : {}),
    },
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const inner = `http://127.0.0.1:${port}`
  const gatewaySocket = input.gatewayUrl.replace(/^http/, 'ws')

  const door = Bun.serve<Tunnel, never>({
    port: input.publicPort,
    hostname: '127.0.0.1',
    tls: loopbackCertificate(),
    idleTimeout: 120,
    async fetch(request, server) {
      const url = new URL(request.url)
      // O bucket UGC (path-style): vai ao armazenamento com o `Host` que foi assinado.
      if (input.storage && url.pathname.startsWith(`/${input.storage.bucket}/`))
        return input.storage.proxy(request, url)
      if (url.pathname.startsWith('/multiplayer/v1/socket/')) {
        if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket')
          return new Response('upgrade', { status: 426 })
        // A borda decide primeiro: só depois de ela aceitar o lado do navegador abre.
        const upstream = new BunWebSocket(`${gatewaySocket}${url.pathname}${url.search}`, {
          headers: { origin: request.headers.get('origin') ?? '' },
        })
        upstream.binaryType = 'arraybuffer'
        const tunnel: Tunnel = { upstream, early: [], ended: null, forward: null, end: null }
        upstream.addEventListener('message', (event) => {
          const data = event.data as string | ArrayBuffer
          if (tunnel.forward) tunnel.forward(data)
          else tunnel.early.push(data)
        })
        upstream.addEventListener('close', (event) => {
          if (tunnel.end) tunnel.end(event.code, event.reason)
          else tunnel.ended = { code: event.code, reason: event.reason }
        })
        const opened = await new Promise<boolean>((done) => {
          upstream.addEventListener('open', () => done(true), { once: true })
          upstream.addEventListener('error', () => done(false), { once: true })
          upstream.addEventListener('close', () => done(false), { once: true })
        })
        if (!opened) return new Response('recusado pela borda', { status: 403 })
        if (server.upgrade(request, { data: tunnel })) return undefined
        upstream.close(1011)
        return new Response('upgrade', { status: 400 })
      }
      const headers = new Headers(request.headers)
      headers.set('x-forwarded-host', url.host)
      headers.set('x-forwarded-proto', 'https')
      // O corpo volta sem compressão: o `fetch` daqui descomprime e o navegador não pode de novo.
      headers.set('accept-encoding', 'identity')
      const upstream = await fetch(`${inner}${url.pathname}${url.search}`, {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
      })
      const back = new Headers(upstream.headers)
      back.delete('content-encoding')
      back.delete('content-length')
      return new Response(upstream.body, { status: upstream.status, headers: back })
    },
    websocket: {
      open(ws) {
        const tunnel = ws.data
        for (const message of tunnel.early.splice(0)) ws.send(message)
        tunnel.forward = (data) => ws.send(data)
        tunnel.end = (code, reason) => ws.close(closeCode(code), reason)
        if (tunnel.ended) ws.close(closeCode(tunnel.ended.code), tunnel.ended.reason)
      },
      message(ws, message) {
        if (ws.data.upstream.readyState === WebSocket.OPEN) ws.data.upstream.send(message)
      },
      close(ws, code, reason) {
        ws.data.upstream.close(closeCode(code), reason)
      },
    },
  })
  try {
    await waitFor(`${inner}/convidado`, 'O app Kids', app, 120_000)
  } catch (error) {
    door.stop(true)
    app.kill()
    throw error
  }
  return {
    origin,
    async stop() {
      door.stop(true)
      app.kill('SIGTERM')
      await app.exited
    },
  }
}

/** Uma ida à borda (como o app faria), com o Bearer de quem pede. */
export async function viaGateway<T = Record<string, unknown>>(
  gatewayUrl: string,
  path: string,
  init: { method?: string; body?: unknown; bearer?: string } = {},
): Promise<{ status: number; body: T }> {
  const response = await fetch(`${gatewayUrl}${path}`, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: {
      'content-type': 'application/json',
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  return { status: response.status, body: (await response.json().catch(() => null)) as T }
}

export interface AuthTokens {
  readonly accessToken: string
  readonly refreshToken: string
}

/** O login de verdade (`POST /auth/login`), pela borda: a sessão regular da conta. */
export async function login(
  gatewayUrl: string,
  account: { email: string; password: string },
  app?: 'familia',
): Promise<AuthTokens> {
  const reply = await viaGateway<{ tokens?: AuthTokens }>(gatewayUrl, '/auth/login', {
    body: { email: account.email, password: account.password, ...(app ? { app } : {}) },
  })
  if (reply.status !== 200 || !reply.body?.tokens)
    throw new Error(`login recusado (${reply.status}): ${JSON.stringify(reply.body)}`)
  return reply.body.tokens
}

/**
 * O código de acesso de verdade da criança neste aparelho: o responsável (sessão regular recente)
 * o gera no Auth (`POST /auth/kids/grants`, modo `code`, como em "Minha família › Aparelhos"); a
 * criança o digita na entrada do app Kids, que troca o código pela sessão de estudo.
 */
export async function studyCode(
  gatewayUrl: string,
  guardianAccess: string,
  profileId: string,
): Promise<string> {
  const issued = await viaGateway<{ code?: string }>(gatewayUrl, '/auth/kids/grants', {
    bearer: guardianAccess,
    body: { profileId, label: 'Computador do ensaio', durationDays: 7, mode: 'code' },
  })
  if (issued.status !== 200 || !issued.body?.code)
    throw new Error(`código de acesso recusado (${issued.status}): ${JSON.stringify(issued.body)}`)
  return issued.body.code
}

/** O convidado gratuito e o código de entrada dele, criados pelo responsável (as rotas do Auth). */
export async function guestCode(
  gatewayUrl: string,
  guardianAccess: string,
): Promise<{ readonly guestId: string; readonly nickname: string; readonly code: string }> {
  const created = await viaGateway<{ id?: string; nickname?: string }>(
    gatewayUrl,
    '/auth/family/guests',
    {
      bearer: guardianAccess,
      body: { nickname: { animal: 'raposa', color: 'roxo', number: 14 } },
    },
  )
  if ((created.status !== 200 && created.status !== 201) || !created.body?.id)
    throw new Error(`convidado recusado (${created.status}): ${JSON.stringify(created.body)}`)
  const issued = await viaGateway<{ code?: string }>(
    gatewayUrl,
    `/auth/family/guests/${created.body.id}/code`,
    { bearer: guardianAccess, body: {} },
  )
  if ((issued.status !== 200 && issued.status !== 201) || !issued.body?.code)
    throw new Error(`código recusado (${issued.status}): ${JSON.stringify(issued.body)}`)
  return { guestId: created.body.id, nickname: created.body.nickname ?? '', code: issued.body.code }
}

/**
 * O responsável aprova, com a sessão regular dele, os pedidos que esperam por ele (a rota da borda
 * `/multiplayer/v1/guardian/*`). Devolve quantos aprovou.
 */
export async function guardianApproves(
  gatewayUrl: string,
  guardianAccess: string,
  profileId: string,
): Promise<number> {
  const listed = await viaGateway<{ requests?: { id: string }[] }>(
    gatewayUrl,
    `/multiplayer/v1/guardian/children/${profileId}/admissions`,
    { bearer: guardianAccess },
  )
  if (listed.status !== 200)
    throw new Error(`pedidos indisponíveis (${listed.status}): ${JSON.stringify(listed.body)}`)
  let approved = 0
  for (const request of listed.body?.requests ?? []) {
    const decided = await viaGateway(
      gatewayUrl,
      `/multiplayer/v1/guardian/admissions/${request.id}/approve`,
      { bearer: guardianAccess, body: {} },
    )
    if (decided.status !== 200)
      throw new Error(`aprovação recusada (${decided.status}): ${JSON.stringify(decided.body)}`)
    approved++
  }
  return approved
}
