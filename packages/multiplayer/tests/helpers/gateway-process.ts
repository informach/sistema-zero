import { createHmac } from 'node:crypto'
import { createServer } from 'node:net'
import { resolve } from 'node:path'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { MultiplayerActor } from '../../src/domain/actor'
import { INTERNAL_TOKEN } from './rooms-app'

/**
 * A borda de verdade para as provas de ponta a ponta: o `api-gateway` em outro processo, com o
 * `gateway.config.ts` real e o Multiplayer ligado pelas variáveis do portão. O consumidor
 * `member-shell` (a prova HMAC do BFF) usa o segredo de teste abaixo.
 */
export const GATEWAY_ORIGIN = 'https://kids.staging.sistemazero.test'
export const JWT_SECRET = 'segredo-hs256-de-teste-da-borda-do-multiplayer'
export const MEMBER_SHELL_SECRET = 'segredo-hmac-do-member-shell-de-teste-0001'
/** O segredo com que a borda assina o que repassa aos serviços (o mesmo no serviço de destino). */
export const GATEWAY_SECRET = 'gateway-test-secret-with-32-characters'
const ISSUER = 'sz-mp-borda'
const AUDIENCE = 'sz-mp-borda'

export async function availablePort(): Promise<number> {
  const listener = createServer()
  await new Promise<void>((done, reject) => {
    listener.once('error', reject)
    listener.listen(0, '127.0.0.1', () => done())
  })
  const address = listener.address()
  await new Promise<void>((done) => listener.close(() => done()))
  if (!address || typeof address === 'string') throw new Error('Sem porta de teste.')
  return address.port
}

/** JWT HS256 como o Auth emite (sessão regular de conta, sem perfil, suporte ou Kids). */
/** `claims`: o que mais o token leva (o `sid` da sessão regular do responsável, MP-47). */
export function jwtFor(actor: MultiplayerActor, claims: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({
      sub: actor.subjectId,
      email: `${actor.subjectId}@equipe.test`,
      firstName: 'Pessoa',
      lastName: 'Teste',
      role: actor.role,
      status: 'active',
      iss: ISSUER,
      aud: AUDIENCE,
      iat: now,
      exp: now + 600,
      ...claims,
    }),
  ).toString('base64url')
  const signature = createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url')
  return `${header}.${payload}.${signature}`
}

/**
 * A prova do BFF (consumidor `member-shell`), assinada como o `member-shell` assina: método,
 * caminho, a chave de idempotência (quando vai) e o corpo exato.
 */
export function memberShellProof(input: {
  method: string
  path: string
  body: string
  idempotencyKey?: string
}): Record<string, string> {
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = signHmac(
    MEMBER_SHELL_SECRET,
    canonicalHmacMessage({
      method: input.method,
      path: input.path,
      idempotencyKey: input.idempotencyKey ?? null,
      body: input.body,
    }),
    timestamp,
  )
  return { 'x-consumer-id': 'member-shell', 'x-signature': `t=${timestamp},v1=${signature}` }
}

export interface GatewayProcess {
  url: string
  stop(): Promise<void>
}

/**
 * O Auth de verdade atrás da borda (o ensaio das telas da criança): a borda confere o RS256 pelo
 * JWKS do Auth, encaminha as rotas `/auth/*` a ele e confere nele a sessão de estudo e a de
 * convidado a cada pedido. Sem isto, a borda só aceita o HS256 de teste de `jwtFor`.
 */
export interface GatewayAuth {
  readonly url: string
  readonly internalToken: string
  readonly jwksUrl: string
  readonly issuer: string
  readonly audience: string
}

/**
 * `socketOrigins`: origens a mais que podem abrir o socket, além da do app de teste (o editor do
 * ensaio no navegador, em loopback: a borda só aceita https ou http de loopback).
 */
export async function startGateway(
  serviceEndpoint: string,
  options: {
    socketOrigins?: readonly string[]
    port?: number
    auth?: GatewayAuth
    /** O Members atrás da borda (as rotas `/members/*`), com o token interno que ela injeta. */
    members?: {
      readonly url: string
      readonly internalToken: string
      /** O Members como consumidor HMAC da borda (a liberação da aula pelo serviço das escolas). */
      readonly hmacSecret?: string
    }
    /**
     * O serviço das escolas atrás da borda (as rotas `/institutions/*`): o token interno que ela
     * injeta e o segredo do consumidor HMAC `institutions` (a vaga da escola no Members).
     */
    institutions?: {
      readonly url: string
      readonly internalToken: string
      readonly hmacSecret: string
    }
    /**
     * O registro de acesso da borda (`gateway.access`, com o status e a ida ao serviço de cada
     * pedido) na saída do ensaio. Sem isto, a borda só registra erro e a saída é descartada.
     */
    accessLog?: boolean
    /**
     * Variáveis a mais da borda. O ensaio de carga (MP-58) liga `TRUST_PROXY`: cada jogador
     * simulado chega com o próprio `x-forwarded-for`, como crianças em redes diferentes (sem isso,
     * todos dividiriam o limite de upgrades do loopback).
     */
    env?: Record<string, string>
  } = {},
): Promise<GatewayProcess> {
  // `port`: a mesma borda de volta no mesmo endereço (o ensaio da queda no navegador).
  const port = options.port ?? (await availablePort())
  const jwt = options.auth
    ? {
        JWT_JWKS_URL: options.auth.jwksUrl,
        JWT_ALGORITHMS: 'RS256',
        JWT_ISSUER: options.auth.issuer,
        JWT_AUDIENCE: options.auth.audience,
        AUTH_URL: options.auth.url,
        AUTH_INTERNAL_TOKEN: options.auth.internalToken,
      }
    : {
        JWT_HS256_SECRET: JWT_SECRET,
        JWT_ALGORITHMS: 'HS256',
        JWT_ISSUER: ISSUER,
        JWT_AUDIENCE: AUDIENCE,
      }
  const child = Bun.spawn([process.execPath, '--no-env-file', 'src/index.ts'], {
    cwd: resolve(import.meta.dir, '../../../api-gateway'),
    // Só o que a config real exige para subir (como o teste de boot do gateway) e o Multiplayer.
    env: {
      NODE_ENV: 'test',
      GATEWAY_CONSUMER_ID: 'gateway',
      GATEWAY_HMAC_SECRET: GATEWAY_SECRET,
      FUNNEL_HMAC_SECRET: 'funnel-test-secret-with-32-characters',
      FUNNEL_INTERNAL_TOKEN: 'funnel-test-token-with-32-characters',
      MEMBER_SHELL_HMAC_SECRET: MEMBER_SHELL_SECRET,
      LOG_LEVEL: options.accessLog ? 'info' : 'error',
      PORT: String(port),
      SHUTDOWN_DRAIN_MS: '0',
      ...jwt,
      ...(options.members
        ? {
            MEMBERS_URL: options.members.url,
            MEMBERS_INTERNAL_TOKEN: options.members.internalToken,
            ...(options.members.hmacSecret
              ? { MEMBERS_HMAC_SECRET: options.members.hmacSecret }
              : {}),
          }
        : {}),
      ...(options.institutions
        ? {
            INSTITUTIONS_URL: options.institutions.url,
            INSTITUTIONS_INTERNAL_TOKEN: options.institutions.internalToken,
            INSTITUTIONS_HMAC_SECRET: options.institutions.hmacSecret,
          }
        : {}),
      MULTIPLAYER_URL: serviceEndpoint,
      MULTIPLAYER_INTERNAL_TOKEN: INTERNAL_TOKEN,
      MULTIPLAYER_SOCKET_ORIGINS: [GATEWAY_ORIGIN, ...(options.socketOrigins ?? [])].join(','),
      ...options.env,
    },
    stdout: options.accessLog ? 'inherit' : 'ignore',
    stderr: 'pipe',
  })
  // O texto do stderr fica pronto quando o processo termina (só é lido na falha do boot).
  const stderrText = new Response(child.stderr).text()
  const failure = async (message: string) => {
    child.kill()
    await child.exited
    return new Error(`${message}: ${await stderrText}`)
  }
  const url = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw await failure(`a borda não subiu (${child.exitCode})`)
    const ready = await fetch(`${url}/health`).then(
      (response) => response.ok,
      () => false,
    )
    if (ready) break
    await Bun.sleep(100)
  }
  if (Date.now() >= deadline) throw await failure('a borda não respondeu')
  return {
    url,
    async stop() {
      child.kill('SIGTERM')
      await child.exited
    },
  }
}
