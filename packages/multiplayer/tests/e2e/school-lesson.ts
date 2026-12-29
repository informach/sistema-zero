/**
 * As peças da aula do tablet no ensaio do Multiplayer na escola (`online-stack.ts` com
 * `MP_ONLINE_STACK_SCHOOL_LESSON=1`): a autora abre a sala da turma pela PÁGINA REAL do Estúdio da
 * aula (`/escola/aula/[lessonId]?atividade=` no app Kids).
 *
 * - O Members real das aulas, em processo próprio e num banco próprio do Postgres descartável
 *   (`members/tests/support/serve-members-for-school-tablet.ts`): a Jornada da escola com a trava de
 *   sequência, a aula com o bloco do Estúdio, o rascunho do C1 pelo escritor canônico, a admissão
 *   do perfil da escola (o Auth de verdade responde pela sessão do crachá) e a liberação da aula
 *   pelo serviço das escolas.
 * - A vaga da escola pelas rotas reais do Members (`/members/internal/school-access`), pela borda
 *   com o HMAC do consumidor `institutions`, como o serviço das escolas faz.
 */

import { resolve } from 'node:path'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { availablePort, GATEWAY_SECRET } from '../helpers/gateway-process'
import type { AuthService } from './kids-family'

const MEMBERS_DIR = resolve(import.meta.dir, '../../../members')

export interface LessonMembers {
  readonly url: string
  /** O token interno que a borda injeta nas rotas `/members/*`. */
  readonly internalToken: string
  /** O Members como consumidor HMAC da borda (a pergunta da liberação ao serviço das escolas). */
  readonly hmacSecret: string
  stop(): Promise<void>
}

/** O Members real das aulas (o curso, a aula do Estúdio e o C1), pronto para a borda do ensaio. */
export async function startLessonMembers(input: {
  readonly adminDatabaseUrl: string
  readonly auth: AuthService
  /** A borda do ensaio (ainda por subir na porta reservada): a liberação da aula passa por ela. */
  readonly gatewayUrl: string
  readonly kidsOrigin: string
  readonly courseId: string
  readonly firstLessonId: string
  readonly lessonId: string
  readonly blockId: string
  readonly initialProject: Record<string, unknown>
}): Promise<LessonMembers> {
  const port = await availablePort()
  const internalToken = `token-interno-do-members-das-aulas-${crypto.randomUUID()}`
  const hmacSecret = `segredo-hmac-do-members-das-aulas-${crypto.randomUUID()}`
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'tests/support/serve-members-for-school-tablet.ts'],
    {
      cwd: MEMBERS_DIR,
      env: {
        PATH: process.env.PATH ?? '',
        ...(process.env.HOME ? { HOME: process.env.HOME } : {}),
        PORT: String(port),
        ENSAIO_MEMBERS_ADMIN_DATABASE_URL: input.adminDatabaseUrl,
        ENSAIO_COURSE_ID: input.courseId,
        ENSAIO_FIRST_LESSON_ID: input.firstLessonId,
        ENSAIO_LESSON_ID: input.lessonId,
        ENSAIO_BLOCK_ID: input.blockId,
        ENSAIO_INITIAL_PROJECT: JSON.stringify(input.initialProject),
        GATEWAY_HMAC_SECRET: GATEWAY_SECRET,
        INTERNAL_API_TOKEN: internalToken,
        AUTH_BASE_URL: input.auth.url,
        AUTH_INTERNAL_TOKEN: input.auth.internalToken,
        GATEWAY_URL: input.gatewayUrl,
        MEMBERS_HMAC_SECRET: hmacSecret,
        KIDS_COMMUNITY_URL: input.kidsOrigin,
      },
      stdout: 'pipe',
      // O registro do Members vai para a saída do ensaio (diagnóstico de recusa no CI).
      stderr: 'inherit',
    },
  )
  // A saída inteira do Members vai para a do ensaio; a linha de pronto libera a borda.
  let markStarted: (ready: boolean) => void = () => undefined
  const started = new Promise<boolean>((resolve) => {
    markStarted = resolve
  })
  void (async () => {
    const decoder = new TextDecoder()
    let pending = ''
    const reader = child.stdout.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      process.stdout.write(value)
      pending = (pending + decoder.decode(value, { stream: true })).slice(-4096)
      if (pending.includes('SCHOOL_TABLET_MEMBERS_READY')) markStarted(true)
    }
    markStarted(false)
  })().catch(() => markStarted(false))
  const exited = child.exited.then(() => false)
  const timeout = Bun.sleep(300_000).then(() => false)
  if (!(await Promise.race([started, exited, timeout]))) {
    child.kill()
    throw new Error(`O Members das aulas não subiu (${child.exitCode ?? 'sem saída'}).`)
  }
  return {
    url: `http://127.0.0.1:${port}`,
    internalToken,
    hmacSecret,
    async stop() {
      child.kill('SIGTERM')
      await child.exited
    },
  }
}

/** Uma escrita do serviço das escolas no Members, pela borda (HMAC do consumidor `institutions`). */
async function asInstitutions(
  gatewayUrl: string,
  secret: string,
  path: string,
  payload: unknown,
): Promise<unknown> {
  const body = JSON.stringify(payload)
  const ts = Math.floor(Date.now() / 1000)
  const signature = signHmac(secret, canonicalHmacMessage({ method: 'PUT', path, body }), ts)
  const response = await fetch(`${gatewayUrl}${path}`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      'x-consumer-id': 'institutions',
      'x-signature': `t=${ts},v1=${signature}`,
    },
    body,
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`${path}: ${response.status} ${text}`)
  return JSON.parse(text) as unknown
}

/**
 * A vaga da escola: o contrato em vigor (a Jornada Kids da escola) e uma vaga por aluno, pelas
 * rotas reais do Members, como o serviço das escolas grava ao matricular.
 */
export async function grantSchoolSeats(input: {
  readonly gatewayUrl: string
  readonly institutionsSecret: string
  readonly institutionId: string
  readonly profileIds: readonly string[]
}): Promise<void> {
  const contractId = crypto.randomUUID()
  // A vigência começa à meia-noite de São Paulo do dia: ontem (UTC) já está valendo.
  const startsOn = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  await asInstitutions(
    input.gatewayUrl,
    input.institutionsSecret,
    `/members/internal/school-access/contracts/${contractId}`,
    {
      institutionId: input.institutionId,
      contractId,
      state: 'in_force',
      seats: 20,
      startsOn,
      endsOn: null,
      library: false,
    },
  )
  const seats = (await asInstitutions(
    input.gatewayUrl,
    input.institutionsSecret,
    '/members/internal/school-access/seats',
    {
      institutionId: input.institutionId,
      contractId,
      seats: input.profileIds.map((profileId) => ({ profileId, library: false })),
      releases: [],
    },
  )) as { allocated?: number }
  if (seats.allocated !== input.profileIds.length)
    throw new Error(`As vagas não entraram: ${JSON.stringify(seats)}`)
}
