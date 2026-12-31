/**
 * A sala online de verdade para o ensaio no navegador (`studio/e2e/multiplayer-editor-online`):
 * o editor real do Estúdio, em duas janelas, abre e joga a mesma sala pelo caminho de produção.
 *
 * - BFF de verdade (`member-shell/src/routes/multiplayer.ts`), servido aqui para as pessoas da equipe
 *   do ensaio (em cada navegador, uma abre a sala e a outra entra com o código);
 * - borda de verdade (`api-gateway` em processo próprio, com o `gateway.config.ts` real, o bilhete
 *   de upgrade e a origem do editor do ensaio);
 * - serviço de salas de verdade (Postgres e Redis descartáveis, kernel certificado e a compilação
 *   do projeto salvo no servidor).
 *
 * Só o que vem de fora fica de mentira: a sessão do app (a pessoa do ensaio), o Members (o bilhete da
 * cópia guardada) e o R2 (o armazenamento atrás dos endereços assinados). A cópia guardada na conta
 * de cada pessoa é o mesmo projeto que o editor importa (`labProject`), selada com o id que o
 * editor deu.
 *
 * Mundo 3D: o studio-runtime fica de mentira só no que é da Cloudflare (o Worker e o contêiner). A
 * foto do mundo roda no driver REAL da imagem (`studio-runtime/runtime/world3d-map.mjs`, Chromium
 * sem internet, com as dependências de `npm ci --prefix packages/studio-runtime/runtime`), e o mapa
 * é assinado pelo assinador REAL do runtime com uma chave de teste deste ensaio.
 *
 * As telas da criança (`MP_ONLINE_STACK_KIDS=1`, `kids-family.ts`): o Auth de verdade num banco
 * próprio, a borda conferindo o RS256 dele e as sessões de estudo e de convidado nele, o serviço
 * de salas com a regra do Members (`MP_HOSTING_POLICY=members`, as rotas e serviços do Members com
 * as provas no Auth) e o app Kids de verdade (o build de produção) atrás da porta única
 * `MP_ONLINE_STACK_KIDS_PORT`. Aí a pessoa da equipe que abre a sala no editor é uma conta do Auth
 * (o BFF dela usa a sessão regular que o Auth emitiu) e as rotas `/ensaio/kids/*` emitem, pelo
 * Auth, o código de acesso do aparelho da criança, o código do convidado e a aprovação do
 * responsável.
 *
 * A criança abre a sala pelo app Kids (`MP_ONLINE_STACK_KIDS_STUDIO=1`, MP-57 parte 2, junto das telas
 * da criança): o Members de mentira responde também às leituras do Estúdio da criança no app (o acesso,
 * a faixa e as chaves dos pais, a paleta, as opções de criação, a cópia guardada do projeto e o tempo
 * do dia, `KidsPlay` em `kids-family.ts`), e o bucket UGC do app é o armazenamento selado do ensaio.
 * Uma segunda família (o Theo e a Nina) entra nas salas da Lia. As rotas `/ensaio/kids/*` também
 * desligam a chave "Entrar em salas de jogo de outras pessoas" (com o aviso imediato do Members às
 * salas, MP-25) e marcam o fim do tempo de hoje de uma criança.
 *
 * Multiplayer na escola (`MP_ONLINE_STACK_SCHOOL=1`, junto das telas da criança, `school-class.ts`):
 * três alunos de verdade no Auth (o perfil da escola, o crachá, o tablet e a sessão do crachá), duas
 * turmas no serviço das escolas de mentira (a turma de agora e as ações da equipe pelo cliente real
 * do serviço das escolas). A autora abre a sala da turma no editor, na aba "Jogar com a turma", pelo
 * BFF REAL do tablet (`member-shell/src/routes/school-multiplayer.ts`), com a cópia selada do
 * rascunho do bloco da aula; os colegas usam as páginas REAIS do tablet no app Kids.
 *
 * O jogo de outro autor no Mural e o adulto pelo Família (`MP_ONLINE_STACK_MURAL=1` e
 * `MP_ONLINE_STACK_FAMILIA=1`, MP-45, junto do Estúdio da criança): o jogo da Lia publicado no Mural
 * (`mural-publication.ts`: o serviço de versões do studio-runtime no mesmo endereço do runtime do
 * ensaio, o bucket privado do R2 do app e o Hub de mentira atrás da borda), o Members respondendo
 * quem é o autor do post visível pelo `HostedPlayService` de verdade, e o app Família de verdade (o
 * build de produção) atrás da sua porta única `MP_ONLINE_STACK_FAMILIA_PORT`. As rotas
 * `/ensaio/kids/publicar`, `/ensaio/kids/retirar`, `/ensaio/kids/responsavel/hospedar`,
 * `/ensaio/kids/salas-do-jogo` e `/ensaio/familia/adulto` servem a esses casos.
 *
 * Uso: `bun --no-env-file packages/multiplayer/tests/e2e/online-stack.ts`, com
 * `MP_ONLINE_STACK_PORT` (porta do BFF) e `MP_ONLINE_STACK_ORIGIN` (a origem do editor). Sem
 * `MP_TEST_DATABASE_URL`, sobe Postgres e Redis descartáveis (Docker) e os apaga ao sair.
 */

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { studioContentFingerprint } from '@sistemazero/core/creations'
import { STUDIO_SEALED_STORAGE_READER } from '@sistemazero/core/creations/studio-sealed-storage'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import { sendProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { createDisposableServices } from '../../../../scripts/multiplayer/disposable-services'
import type { CallOpts, GatewayResponse } from '../../../member-shell/src/server/gateway'
import { HostedPlayService } from '../../../members/src/application/studio/hosted-play.service'
import { labProject } from '../../../studio/e2e/fixtures/multiplayer-editor-lab/labProject'
import { gameTwoDManifest } from '../../../studio/src/official-extensions/game-2d/manifest'
import {
  parseWorld3dMapRequest,
  readWorld3dMapReport,
  sha256Hex,
  signWorld3dMap,
  WORLD3D_MAP_LIMITS,
  WORLD3D_MAP_ROUTE,
  world3dMapRequestToken,
} from '../../../studio-runtime/src/world3d-map'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import type { MultiplayerActor } from '../../src/domain/actor'
import {
  availablePort,
  type GatewayAuth,
  jwtFor,
  MEMBER_SHELL_SECRET,
  memberShellProof,
  startGateway,
} from '../helpers/gateway-process'
import { teamActor } from '../helpers/room-service'
import { REVOCATION_TOKEN, startRooms } from '../helpers/rooms-app'
import {
  type SealedProject,
  SIGNATURE,
  sealLessonDraft,
  sealProject,
  startSealedStorage,
} from '../helpers/sealed-project'
import {
  type AuthService,
  adultPublicNickname,
  guardianApproves,
  guestCode,
  guestNewCode,
  KIDS_R2_ACCESS_KEY_ID,
  type KidsPlay,
  login,
  startAuth,
  startFamiliaApp,
  startKidsApp,
  startPlayMembers,
  studyCode,
} from './kids-family'
import { kidsPythonInputs, startKidsPythonRuntime } from './kids-python'
import { createMuralPublications } from './mural-publication'
import { startS3Storage } from './s3-storage'
import {
  type SchoolInstitutions,
  type SchoolPupil,
  schoolDeviceCode,
  schoolPupil,
  startSchoolInstitutions,
} from './school-class'
import { grantSchoolSeats, startLessonMembers } from './school-lesson'

// As rotas do BFF são do servidor do Next (`server-only`); aqui o processo já é o servidor.
Bun.plugin({
  name: 'server-only',
  setup(build) {
    build.module('server-only', () => ({ exports: {}, loader: 'object' }))
  },
})
const { createMultiplayerRoutes } = await import('../../../member-shell/src/routes/multiplayer')
const { createSchoolMultiplayerRoutes } = await import(
  '../../../member-shell/src/routes/school-multiplayer'
)

const port = Number(process.env.MP_ONLINE_STACK_PORT ?? 5410)
const editorOrigin = process.env.MP_ONLINE_STACK_ORIGIN ?? 'http://127.0.0.1:5196'
const REVISION = 1
/** As telas da criança: o Auth, o Members da sala e o app Kids de verdade (`kids-family.ts`). */
const KIDS = process.env.MP_ONLINE_STACK_KIDS === '1'
const kidsPort = Number(process.env.MP_ONLINE_STACK_KIDS_PORT ?? 5420)
const kidsOrigin = `https://127.0.0.1:${kidsPort}`
/** A criança abre a sala pelo app Kids (MP-57, parte 2): o Estúdio dela e a segunda família. */
const KIDS_STUDIO = KIDS && process.env.MP_ONLINE_STACK_KIDS_STUDIO === '1'
/**
 * MP-45: o jogo da Lia publicado no Mural, para a sala do jogo de outro autor (o serviço de versões,
 * o bucket privado do R2 e o Hub do ensaio, `mural-publication.ts`).
 */
const MURAL = KIDS_STUDIO && process.env.MP_ONLINE_STACK_MURAL === '1'
/** MP-45: o app Família de verdade, para o adulto entrar na sala de outra pessoa pelo convite. */
const FAMILIA = KIDS_STUDIO && process.env.MP_ONLINE_STACK_FAMILIA === '1'
const familiaPort = Number(process.env.MP_ONLINE_STACK_FAMILIA_PORT ?? 5430)
const familiaOrigin = `https://127.0.0.1:${familiaPort}`
/** O token do studio-runtime do ensaio (o `INTERNAL_TOKEN` do Worker, que assina as capacidades). */
const RUNTIME_TOKEN = `token-do-studio-runtime-do-ensaio-${crypto.randomUUID()}`
/** O bucket privado do R2 do app Kids no ensaio do Mural. */
const PRIVATE_BUCKET = 'privado'
/** O Multiplayer na escola: os alunos do crachá, as turmas e a sala da turma (`school-class.ts`). */
const SCHOOL = KIDS && process.env.MP_ONLINE_STACK_SCHOOL === '1'
/** A aula e o bloco do Estúdio do rascunho da autora (o editor do ensaio os recebe na URL). */
const SCHOOL_LESSON = 'a1000000-0000-4000-8000-0000000000a1'
const SCHOOL_BLOCK = 'b1000000-0000-4000-8000-0000000000b1'
/**
 * A aula do tablet (`MP_ONLINE_STACK_SCHOOL_LESSON=1`, `school-lesson.ts`): a autora abre a sala pela
 * página real do Estúdio da aula, com o Members real das aulas, o armazenamento S3 do ensaio no
 * lugar do R2 e a atividade que a professora mandou. O curso, a primeira aula e a atividade.
 */
const LESSON = SCHOOL && process.env.MP_ONLINE_STACK_SCHOOL_LESSON === '1'
const SCHOOL_COURSE = 'c1000000-0000-4000-8000-0000000000c1'
const SCHOOL_FIRST_LESSON = 'a0000000-0000-4000-8000-0000000000a0'
const SCHOOL_ACTIVITY = 'd1000000-0000-4000-8000-0000000000d1'
/** O segredo HMAC do consumidor `institutions` na borda (a vaga da escola no Members). */
const INSTITUTIONS_SECRET = `segredo-hmac-da-escola-do-ensaio-${crypto.randomUUID()}`

const cleanups: (() => Promise<void>)[] = []
async function shutdown(code: number): Promise<never> {
  for (const cleanup of cleanups.reverse()) await cleanup().catch(() => undefined)
  process.exit(code)
}
process.on('SIGTERM', () => void shutdown(0))
process.on('SIGINT', () => void shutdown(0))
// Uma falha AO SUBIR encerra o ensaio (e apaga o que já subiu): a espera do Playwright não corre à
// toa. Pronto o ensaio, os ouvintes saem (o comportamento de sempre do Bun volta).
const failedToStart = (error: unknown) => {
  console.error('[ensaio online] não subiu:', error)
  void shutdown(1)
}
process.on('uncaughtException', failedToStart)
process.on('unhandledRejection', failedToStart)

if (!process.env.MP_TEST_DATABASE_URL) {
  const services = await createDisposableServices()
  cleanups.push(() => services.dispose())
  process.env.MP_TEST_DATABASE_URL = services.databaseUrl
  process.env.MP_TEST_REDIS_URL = services.redisUrl
  process.env.MP_TEST_NAMESPACE = services.namespace
}

/**
 * O studio-runtime do ensaio (Mundo 3D): a mesma régua da rota do Worker, o driver real da foto e o
 * assinador real, com uma chave de teste sorteada a cada ensaio.
 */
const WORLD_MAP_SECRET = `segredo-do-ensaio-${crypto.randomUUID()}`
/** MP-45: a publicação no Mural (o serviço de versões mora no mesmo endereço do runtime). */
const mural = MURAL ? createMuralPublications() : null
const worldDriver = fileURLToPath(
  new URL('../../../studio-runtime/runtime/world3d-map.mjs', import.meta.url),
)
const worldRuntime = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  idleTimeout: 120,
  async fetch(request) {
    const url = new URL(request.url)
    const publication = mural ? await mural.runtimeFetch(request, RUNTIME_TOKEN) : null
    if (publication) return publication
    if (url.pathname !== WORLD3D_MAP_ROUTE || request.method !== 'POST')
      return new Response('rota', { status: 404 })
    if (
      request.headers.get('authorization') !==
      `Bearer ${await world3dMapRequestToken(WORLD_MAP_SECRET)}`
    )
      return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 401 })
    let input: ReturnType<typeof parseWorld3dMapRequest>
    try {
      input = parseWorld3dMapRequest(await request.json())
    } catch {
      return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400 })
    }
    // MP-44: a árvore do Pro da foto pede o Vite da imagem, que o ensaio não tem (a rota do Worker
    // a compila; `studio-runtime/tests/world3d-map.test.ts`). Os projetos do ensaio não a pedem.
    if (input.kind !== 'document')
      return Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400 })
    const dir = await mkdtemp(join(tmpdir(), 'sz-ensaio-mundo3d-'))
    try {
      await writeFile(join(dir, 'world.html'), input.document)
      await writeFile(
        join(dir, 'world3d-options.json'),
        JSON.stringify({
          nonce: input.nonce,
          worldReadyMs: WORLD3D_MAP_LIMITS.worldReadyMs,
          deadlineMs: WORLD3D_MAP_LIMITS.runTimeoutMs - 5_000,
        }),
      )
      const started = performance.now()
      const driver = Bun.spawn(['node', worldDriver], {
        cwd: dir,
        stdout: 'inherit',
        stderr: 'inherit',
      })
      const code = await driver.exited
      const report =
        code === 0
          ? readWorld3dMapReport(await readFile(join(dir, 'world3d-result.json'), 'utf8'))
          : null
      console.log(
        `[ensaio online] foto do mundo: ${report ? (report.ok ? 'mapa' : report.code) : 'falhou'} em ${Math.round(performance.now() - started)} ms`,
      )
      if (!report) return Response.json({ ok: false, code: 'WORLD_MAP_FAILED' }, { status: 500 })
      if (!report.ok) return Response.json({ ok: false, code: report.code }, { status: 422 })
      return Response.json(
        await signWorld3dMap(WORLD_MAP_SECRET, {
          projectHash: input.projectHash,
          documentSha256: await sha256Hex(input.document),
          nonce: input.nonce,
          map: report.map,
          now: new Date(),
        }),
      )
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
})
cleanups.push(async () => {
  worldRuntime.stop(true)
})

/**
 * Diagnóstico do ensaio: a entrada de movimento que chega à sala com mais de 1 s de atraso (o tick
 * que a tela mandou contra o tick da sala) e quantas a sala já descartou por velhas (a janela é de
 * 2 s). Uma tela atrasada demais tem a entrada descartada sem aviso; aqui o atraso fica no registro.
 */
const LATE_INPUT_TICKS = MULTIPLAYER_LIMITS_V1.authoritativeHz
const receiveInput = RoomAuthority.prototype.receiveInput
RoomAuthority.prototype.receiveInput = function (this: RoomAuthority, slot, seatEpoch, message) {
  if (this.tick - message.tick > LATE_INPUT_TICKS)
    console.log(
      `[ensaio online] entrada atrasada do jogador ${slot}: seq ${message.seq}, tick da tela ${message.tick}, tick da sala ${this.tick} (atraso ${this.tick - message.tick}), descartadas até aqui ${this.staleInputs}`,
    )
  return receiveInput.call(this, slot, seatEpoch, message)
}

/** O R2 de mentira: as cópias seladas entram aqui quando o editor pede a sala. */
const objects = new Map<string, Uint8Array>()
// A criança no app Kids: a leitura da cópia dela vem assinada pelo R2 do app.
const storage = startSealedStorage(objects, {
  presigned: KIDS_STUDIO,
  // MP-45: o bucket privado do R2 do app (o recibo de propriedade e o retrato jogável).
  ...(mural
    ? {
        privateBucket: {
          name: PRIVATE_BUCKET,
          accessKeyId: KIDS_R2_ACCESS_KEY_ID,
          objects: mural.privateObjects,
        },
      }
    : {}),
})
cleanups.push(() => storage.stop())
// O Python do analisador (MP-22), quando o ensaio é de um projeto Python.
const pythonExecutable = process.env.STUDIO_MULTIPLAYER_PYTHON || undefined
let auth: AuthService | null = null
/**
 * O que o Members de mentira lê por perfil no caso da criança que abre a sala (MP-57, parte 2). A
 * cópia guardada do projeto dela é o mesmo projeto do laboratório que ela traz ao Estúdio, selado
 * com o id que o editor deu, na conta (perfil) dela.
 */
const kidsPlay: KidsPlay | null = KIDS_STUDIO
  ? {
      hosts: new Set(),
      participateOff: new Set(),
      dayEnds: new Map(),
      creationDownload: (profileId, itemId) => ticketOf(itemId, savedCopyOf(profileId, itemId)),
    }
  : null
let members: Awaited<ReturnType<typeof startPlayMembers>> | null = null
let kidsPython: Awaited<ReturnType<typeof startKidsPythonRuntime>> | null = null
if (KIDS) {
  const databaseUrl = process.env.MP_TEST_DATABASE_URL
  if (!databaseUrl)
    throw new Error('O ensaio das telas da criança precisa do Postgres descartável.')
  auth = await startAuth(databaseUrl)
  const started = auth
  cleanups.push(() => started.stop())
  // O Python da sala na página de quem entra: só com a release de QA e o certificado do ensaio.
  const pythonInputs = kidsPythonInputs()
  if (!pythonInputs && process.env.MP_ONLINE_STACK_KIDS_PYTHON === '1')
    throw new Error(
      'O ensaio do Python da sala precisa da release de QA e do certificado do executor.',
    )
  if (pythonInputs) {
    kidsPython = await startKidsPythonRuntime(pythonInputs, [kidsOrigin])
    const python = kidsPython
    cleanups.push(() => python.stop())
  }
  // MP-45: quem é o autor do post visível no Mural, pelo serviço do Members (o Hub do ensaio e o
  // registro dos perfis no Auth); o resto do serviço não é usado por esta pergunta.
  const registry = auth
  members = await startPlayMembers(
    auth,
    kidsPython?.policy,
    kidsPlay ?? undefined,
    mural
      ? new HostedPlayService({
          hub: mural.authorLookup,
          kidsRegistry: { owners: (ids) => registry.owners(ids) },
          entitlements: { listByUserId: async () => [] },
          profileEvidence: async () => [],
          clock: () => new Date(),
          rule: 'observed',
        })
      : undefined,
  )
  const play = members
  cleanups.push(() => play.stop())
}
const schoolInstitutions: SchoolInstitutions | null = SCHOOL ? startSchoolInstitutions() : null
if (schoolInstitutions) {
  const institutions = schoolInstitutions
  cleanups.push(() => institutions.stop())
}
// A aula do tablet: o bucket UGC é o armazenamento S3 do ensaio, atrás da porta única do app Kids.
const s3 = LESSON ? await startS3Storage() : null
if (s3) {
  const started = s3
  cleanups.push(() => started.stop())
}
// A borda sobe depois do Members das aulas, que já precisa do endereço dela.
const reservedGatewayPort = LESSON ? await availablePort() : undefined
const lessonMembers =
  LESSON && auth && process.env.MP_TEST_DATABASE_URL
    ? await startLessonMembers({
        adminDatabaseUrl: process.env.MP_TEST_DATABASE_URL,
        auth,
        gatewayUrl: `http://127.0.0.1:${reservedGatewayPort}`,
        kidsOrigin,
        courseId: SCHOOL_COURSE,
        firstLessonId: SCHOOL_FIRST_LESSON,
        lessonId: SCHOOL_LESSON,
        blockId: SCHOOL_BLOCK,
        initialProject: lessonGame(),
      })
    : null
if (LESSON && !lessonMembers) throw new Error('A aula do tablet precisa do Auth e do Postgres.')
if (lessonMembers) {
  const started = lessonMembers
  cleanups.push(() => started.stop())
}
/** O que o serviço de salas registra e o ensaio imprime: a recusa por capacidade e as origens. */
const SERVICE_EVENTS = new Set([
  'capacity.refused',
  'rooms.artifact_sweep_failed',
  'origin.saved_project_unavailable',
])
const rooms = await startRooms({
  savedProjectStorageBaseUrl: s3 ? `${kidsOrigin}/${s3.bucket}/` : storage.base,
  ...(schoolInstitutions
    ? { school: { institutionsUrl: schoolInstitutions.url, token: schoolInstitutions.token } }
    : {}),
  pythonExecutable,
  worldMap: { runtimeUrl: worldRuntime.url.href, secret: WORLD_MAP_SECRET },
  ...(members ? { members: { url: members.url, token: members.token } } : {}),
  // O relógio de verdade, como a produção: o ensaio roda em tempo real por dezenas de minutos. Com o
  // relógio parado do banco de teste, a varredura das origens guardadas (`retainOnly`, que solta a
  // origem sem sala aberta 2 min depois de guardada) nunca via o tempo passar, e a 33ª sala de
  // origem nova da suíte era recusada com `CAPACITY_REACHED` (teto de 32 origens,
  // docs/qa/multiplayer/WEBKIT-CAPACIDADE-20261228.md).
  clock: () => new Date(),
  // Os eventos da capacidade e das origens no registro do ensaio (o serviço não imprime nada).
  log: (event, details) => {
    if (SERVICE_EVENTS.has(event))
      console.log(`[ensaio online] serviço: ${event} ${JSON.stringify(details ?? {})}`)
  },
})
cleanups.push(() => rooms.dispose())
schoolInstitutions?.connect(rooms.endpoint)
const gatewayAuth: GatewayAuth | undefined = auth ?? undefined
// MP-45: o Hub do ensaio atrás da borda (as leituras do Mural e o link público do jogo).
const HUB_INTERNAL_TOKEN = `token-interno-do-hub-do-ensaio-${crypto.randomUUID()}`
const hub = mural ? mural.startHub(HUB_INTERNAL_TOKEN) : null
if (hub) {
  const started = hub
  cleanups.push(() => started.stop())
}
const gatewayOptions = {
  socketOrigins: KIDS
    ? [editorOrigin, kidsOrigin, ...(FAMILIA ? [familiaOrigin] : [])]
    : [editorOrigin],
  ...(hub ? { env: { HUB_URL: hub.url, HUB_INTERNAL_TOKEN } } : {}),
  ...(gatewayAuth ? { auth: gatewayAuth } : {}),
  // Na aula do tablet, as rotas `/members/*` da borda vão ao Members real das aulas.
  ...(lessonMembers
    ? { members: lessonMembers }
    : members
      ? { members: { url: members.url, internalToken: members.internalToken } }
      : {}),
  // O serviço das escolas atrás da borda: com ele a borda monta também as rotas do tablet no Auth
  // (preparar o tablet e entrar com o crachá), por onde os alunos entram na página real.
  ...(schoolInstitutions
    ? {
        institutions: {
          url: schoolInstitutions.url,
          internalToken: schoolInstitutions.internalToken,
          hmacSecret: INSTITUTIONS_SECRET,
        },
      }
    : {}),
  ...(reservedGatewayPort ? { port: reservedGatewayPort } : {}),
  // O Python da sala pela página do Kids: o acesso de cada pedido na saída (diagnóstico no CI).
  ...(kidsPython ? { accessLog: true } : {}),
}
let gateway = await startGateway(rooms.endpoint, gatewayOptions)
cleanups.push(() => gateway.stop())
const gatewayPort = Number(new URL(gateway.url).port)

/**
 * A queda da borda no meio da partida: o processo da borda sai (os sockets caem como numa queda de
 * rede) e volta no MESMO endereço depois de `ms`. A sala guarda os lugares por 60 s.
 */
let outage: Promise<void> | null = null
function dropGateway(ms: number) {
  outage ??= (async () => {
    await gateway.stop()
    await Bun.sleep(ms)
    gateway = await startGateway(rooms.endpoint, { ...gatewayOptions, port: gatewayPort })
  })().finally(() => {
    outage = null
  })
}

/**
 * As pessoas da equipe do ensaio. Cada navegador usa a sua dupla (no Jogo 2D, Chromium `a`/`b`,
 * Firefox `c`/`d` e WebKit `o`/`p`): uma pessoa só hospeda uma sala por vez, e a sala de um
 * navegador não pode barrar o outro.
 */
const people = new Map<string, MultiplayerActor>()
/**
 * A pessoa do ensaio pelo nome (uma ou duas letras), criada na primeira vez: cada caso usa a sua
 * dupla.
 */
function personNamed(name: string): MultiplayerActor | null {
  if (!/^[a-z]{1,2}$/.test(name)) return null
  let actor = people.get(name)
  if (!actor) {
    actor = teamActor()
    people.set(name, actor)
  }
  return actor
}

/** A sessão de uma pessoa da equipe no BFF: o Bearer que vai à borda e o que o app leria dele. */
interface TeamSession {
  readonly actor: MultiplayerActor
  bearer(): string
  readonly regularSessionId: string
  expiresAt(): string
}
const kidsTeam = new Map<string, Promise<TeamSession>>()
/** Nas telas da criança, a pessoa da equipe é uma conta `staff` do Auth, com a sessão do login. */
function teamSessionOf(name: string): Promise<TeamSession> | null {
  if (!/^[a-z]{1,2}$/.test(name)) return null
  if (!KIDS || !auth) {
    const actor = personNamed(name)
    if (!actor) return null
    // O JWT HS256 de teste, novo a cada pedido (vale 10 min).
    return Promise.resolve({
      actor,
      bearer: () => jwtFor(actor),
      regularSessionId: crypto.randomUUID(),
      expiresAt: () => new Date(Date.now() + 600_000).toISOString(),
    })
  }
  const service = auth
  let session = kidsTeam.get(name)
  if (!session) {
    session = (async () => {
      const account = await service.account({ role: 'staff', firstName: 'Equipe' })
      const tokens = await login(gateway.url, account)
      const claims = JSON.parse(
        Buffer.from(tokens.accessToken.split('.')[1] ?? '', 'base64url').toString('utf8'),
      ) as { sub: string; role: string; sid?: string; exp: number }
      if (claims.sub !== account.id || typeof claims.sid !== 'string')
        throw new Error('A sessão regular da equipe veio sem a conta ou o SID.')
      return {
        actor: {
          subjectId: claims.sub,
          accountId: claims.sub,
          role: claims.role,
          delegatedSession: false,
        },
        bearer: () => tokens.accessToken,
        regularSessionId: claims.sid,
        expiresAt: () => new Date(claims.exp * 1000).toISOString(),
      }
    })()
    session.catch(() => kidsTeam.delete(name))
    kidsTeam.set(name, session)
  }
  return session
}

/**
 * A cópia guardada na conta de cada pessoa, uma por projeto do editor dela (o id é o que o editor
 * deu): a nuvem guarda o projeto aberto na conta de quem o abriu.
 */
const saved = new Map<string, SealedProject>()
/**
 * O que o editor guardou na nuvem (`/ensaio/guardar`): a bancada do Turtle manda o projeto aberto,
 * como o salvamento do editor. Sem isso, a cópia é o projeto Jogo 2D do laboratório.
 */
const uploaded = new Map<
  string,
  { formatVersion: number; assets?: unknown[] } & Record<string, unknown>
>()
function savedCopy(actor: MultiplayerActor, itemId: string): SealedProject {
  return savedCopyOf(actor.subjectId, itemId)
}
function savedCopyOf(subjectId: string, itemId: string): SealedProject {
  const known = saved.get(`${subjectId}:${itemId}`)
  if (known) return known
  const sealed = sealProject(
    uploaded.get(`${subjectId}:${itemId}`) ?? { ...labProject(), id: itemId },
    { userId: subjectId, audience: 'kids', itemId },
  )
  for (const [key, bytes] of sealed.objects) objects.set(key, bytes)
  saved.set(`${subjectId}:${itemId}`, sealed)
  return sealed
}

/** O bilhete que o Members dá à dona da cópia (a baixa com o leitor selado, fonte `legacy`). */
function ticketOf(itemId: string, sealed: SealedProject) {
  const at = new Date().toISOString()
  return {
    storageKey: sealed.manifestKey,
    revision: REVISION,
    bytes: sealed.receipt.manifestBytes,
    summary: {
      tool: 'studio',
      itemId,
      name: 'Coleta da família',
      kind: null,
      revision: REVISION,
      bytes: sealed.receipt.manifestBytes,
      formatVersion: sealed.receipt.requirements.projectFormat,
      updatedAt: at,
      syncedAt: at,
    },
    parts: sealed.parts.map((part) => ({ storageKey: part.storageKey, ...part.ref })),
    studioSealReceipt: sealed.receipt,
    creationSource: 'legacy',
  }
}

const signed = (key: string) =>
  `${storage.base}${key.split('/').map(encodeURIComponent).join('/')}?${SIGNATURE}`

/** O BFF de uma pessoa da equipe, falando com a borda real. */
function bff(team: TeamSession) {
  const { actor } = team
  const call = async (
    path: string,
    opts: { method?: string; body?: unknown; headers?: Record<string, string> },
    dual: boolean,
  ) => {
    const body = opts.body === undefined ? undefined : JSON.stringify(opts.body)
    const method = opts.method ?? 'GET'
    const response = await fetch(`${gateway.url}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${team.bearer()}`,
        'content-type': 'application/json',
        ...opts.headers,
        ...(dual
          ? memberShellProof({
              method,
              path,
              body: body ?? '',
              idempotencyKey: opts.headers?.['idempotency-key'],
            })
          : {}),
      },
      body,
    })
    return { status: response.status, body: await response.json().catch(() => null) }
  }
  return createMultiplayerRoutes({
    session: {
      audience: 'kids',
      getSession: async () => ({
        id: actor.subjectId,
        email: '',
        firstName: 'Equipe',
        lastName: '',
        role: actor.role,
        status: 'active',
        sessionExpiresAt: team.expiresAt(),
        regularSessionId: team.regularSessionId,
      }),
    },
    gateway: {
      gatewayFetch: (path, opts) => call(path, opts, false),
      gatewayFetchDual: (path, opts) => call(path, opts, true),
      // Só a cópia V1 existe no ensaio: o transporte canônico manda reabrir pelo V1.
      gatewayFetchHmac: async <T = unknown>(_path: string, _opts: CallOpts = {}) =>
        ({
          status: 409,
          body: {
            error: { code: 'CREATION_REOPEN_REQUIRED' },
            details: { creationSource: 'legacy' },
          },
        }) as GatewayResponse<T>,
    },
    // O Members dá a cada pessoa o bilhete da cópia guardada NA CONTA DELA.
    members: {
      getCreationDownload: async (tool, itemId, reader) =>
        tool === 'studio' && reader === STUDIO_SEALED_STORAGE_READER
          ? { status: 200, body: ticketOf(itemId, savedCopy(actor, itemId)) }
          : { status: 404, body: { error: { code: 'NOT_FOUND' } } },
      // O editor da equipe não usa o ambiente Python da sala (só a página de quem entra).
      authorizeMultiplayerRoomRuntime: async () => ({
        status: 503,
        body: { error: { code: 'SERVICE_UNAVAILABLE' } },
      }),
    },
    presignGet: async (storageKey) => signed(storageKey),
    socketUrl: () => gateway.url,
  })
}
const routes = new Map<string, ReturnType<typeof bff>>()
async function routesOf(name: string) {
  const session = teamSessionOf(name)
  if (!session) return null
  let person = routes.get(name)
  if (!person) {
    person = bff(await session)
    routes.set(name, person)
  }
  return person
}

const cors = {
  'access-control-allow-origin': editorOrigin,
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, idempotency-key, x-pessoa-do-ensaio',
  'access-control-max-age': '600',
  vary: 'origin',
}
const ROOM =
  /^\/api\/multiplayer\/salas\/([^/]+)\/(entrada|jogo|fim|convite|pedidos|participantes)$/
/** Quem hospeda decide um pedido ou tira alguém da sala (as rotas do BFF do app). */
const DECISION = /^\/api\/multiplayer\/salas\/([^/]+)\/pedidos\/([^/]+)\/(aprovar|recusar)$/
const KICK = /^\/api\/multiplayer\/salas\/([^/]+)\/participantes\/([^/]+)\/expulsar$/

/**
 * As telas da criança: o responsável (conta do Auth) e a criança dele (perfil pronto, com apelido
 * público), de OUTRA família que a da pessoa da equipe que abre a sala.
 */
const family = KIDS && auth ? await seedFamily(auth) : null
async function seedFamily(service: AuthService) {
  const guardian = await service.account({ role: 'customer', firstName: 'Responsável' })
  const nickname = 'estrela'
  const childId = await service.child({
    accountId: guardian.id,
    name: 'Lia',
    publicNickname: nickname,
  })
  return {
    guardian,
    childId,
    nickname,
    guests: [] as string[],
    /**
     * MP-45: o convidado de cada número (o responsável tem no máximo três). Pedir o mesmo número de
     * novo gera só um código novo para ele (o novo cancela o anterior), sem criar outro convidado.
     */
    guestsByNumber: new Map<number, { readonly id: string; readonly nickname: string }>(),
  }
}
/**
 * MP-57 (parte 2): a segunda família, de OUTRA conta que a da Lia: o Theo e a Nina, cada um com o
 * apelido público, entram na sala que a Lia abre pelo app Kids.
 */
const family2 = KIDS_STUDIO && auth ? await seedSecondFamily(auth) : null
async function seedSecondFamily(service: AuthService) {
  // MP-45: o responsável do Theo e da Nina tem um nome de verdade (o adulto que entra na sala de
  // outra família pelo Família aparece para os outros só com o primeiro nome).
  const guardian = await service.account({ role: 'customer', firstName: 'Marcos' })
  const theo = await service.child({
    accountId: guardian.id,
    name: 'Theo',
    publicNickname: 'cometa',
  })
  const nina = await service.child({
    accountId: guardian.id,
    name: 'Nina',
    publicNickname: 'planeta',
  })
  return {
    guardian,
    children: {
      theo: { id: theo, nickname: 'cometa' },
      nina: { id: nina, nickname: 'planeta' },
    },
  }
}
// A Lia abre salas com os jogos que criou (a chave dos pais e a regra do editor).
if (kidsPlay && family) kidsPlay.hosts.add(family.childId.toLowerCase())
/** A sessão regular do responsável, pelo login de agora (a liberação do aparelho pede recente). */
async function guardianAccess() {
  if (!family) throw new Error('Sem a família do ensaio.')
  return (await login(gateway.url, family.guardian, 'familia')).accessToken
}
/** A criança do ensaio pelo nome (`quem`), com a família dela. */
function childNamed(who: string | null) {
  if (!family) return null
  if (who === null || who === 'lia' || who === 'crianca')
    return { id: family.childId, nickname: family.nickname, guardian: family.guardian }
  if (family2 && (who === 'theo' || who === 'nina'))
    return { ...family2.children[who], guardian: family2.guardian }
  return null
}
let kids: Awaited<ReturnType<typeof startKidsApp>> | null = null
if (KIDS && auth) {
  kids = await startKidsApp({
    publicPort: kidsPort,
    gatewayUrl: gateway.url,
    auth,
    memberShellSecret: MEMBER_SHELL_SECRET,
    pythonFrameOrigins: kidsPython ? [kidsPython.origin] : [],
    ...(s3
      ? { storage: s3 }
      : KIDS_STUDIO
        ? { sealedUgc: { endpoint: new URL(storage.base).origin, bucket: 'bucket' } }
        : {}),
    ...(mural
      ? {
          publications: {
            runtimeUrl: worldRuntime.url.origin,
            runtimeToken: RUNTIME_TOKEN,
            privateBucket: PRIVATE_BUCKET,
          },
        }
      : {}),
    ...(FAMILIA ? { familiaOrigin } : {}),
  })
  const app = kids
  cleanups.push(() => app.stop())
}
/** MP-45: o app Família de verdade (o adulto entra na sala de outra pessoa pelo convite). */
const familiaApp =
  FAMILIA && auth
    ? await startFamiliaApp({
        publicPort: familiaPort,
        gatewayUrl: gateway.url,
        auth,
        memberShellSecret: MEMBER_SHELL_SECRET,
        kidsOrigin,
      })
    : null
if (familiaApp) {
  const app = familiaApp
  cleanups.push(() => app.stop())
}

/**
 * O Multiplayer na escola: a escola, as duas turmas e os três alunos do crachá (o Auth de verdade),
 * e o rascunho do bloco da aula da autora no armazenamento (a cópia que a sala sela ao abrir).
 */
const escola = schoolInstitutions && auth ? await seedSchool(auth, schoolInstitutions) : null
// A aula do tablet: a professora mandou a aula para o 5º A, e cada aluno tem a vaga da escola.
if (LESSON && escola && schoolInstitutions) {
  schoolInstitutions.assign({
    activityId: SCHOOL_ACTIVITY,
    classId: escola.classA,
    className: escola.autora.className,
    courseId: SCHOOL_COURSE,
    courseTitle: 'Jornada do ensaio',
    lessonId: SCHOOL_LESSON,
    lessonTitle: 'A coleta da turma',
  })
  await grantSchoolSeats({
    gatewayUrl: gateway.url,
    institutionsSecret: INSTITUTIONS_SECRET,
    institutionId: escola.institutionId,
    profileIds: [escola.autora.profileId, escola.colega.profileId, escola.outra.profileId],
  })
}

/**
 * O jogo do bloco do Estúdio da aula: o JavaScript do Jogo 2D do laboratório (a coleta), sem o
 * Multiplayer (o modelo de aula não o traz; a autora o põe na aba "Jogar com a turma").
 */
function lessonGame(): Record<string, unknown> {
  // O documento do formato 2, o que o Estúdio grava no JavaScript: a sala compila as regras dele.
  const game = labProject()
  return {
    ...game,
    id: SCHOOL_BLOCK,
    name: 'Coleta da turma',
    installedExtensions: [
      { id: gameTwoDManifest.id, version: gameTwoDManifest.version, installedAt: 1 },
    ],
  }
}
async function seedSchool(service: AuthService, institutions: SchoolInstitutions) {
  const institutionId = crypto.randomUUID()
  const classA = crypto.randomUUID()
  const classB = crypto.randomUUID()
  const base = { institutionId, institutionName: 'Escola do Ensaio' }
  const autora = await schoolPupil(service, {
    ...base,
    classId: classA,
    className: '5º A',
    fullName: 'Ana Souza',
  })
  const colega = await schoolPupil(service, {
    ...base,
    classId: classA,
    className: '5º A',
    fullName: 'Bruno Teixeira',
  })
  const outra = await schoolPupil(service, {
    ...base,
    classId: classB,
    className: '4º B',
    fullName: 'Caio Lima',
  })
  for (const pupil of [autora, colega, outra]) institutions.enroll(pupil)
  const school = { institutionId, classA, classB, autora, colega, outra }
  // O rascunho do bloco da aula, como o C1 guarda no tablet (a revisão confirmada 1).
  return {
    ...school,
    draft: await sealSchoolDraft(school, { ...labProject(), id: SCHOOL_BLOCK }, 1),
  }
}

/**
 * O rascunho do bloco da aula da autora no armazenamento, na revisão dada, e a versão confirmada
 * que o Members devolve à sessão do crachá dela (a impressão como o BFF a confere).
 */
async function sealSchoolDraft(
  school: { institutionId: string; autora: SchoolPupil },
  game: { formatVersion: number; assets?: unknown[] } & Record<string, unknown>,
  revision: number,
) {
  const draft = sealLessonDraft(game, { profileId: school.autora.profileId, revision })
  for (const [key, bytes] of draft.objects) objects.set(key, bytes)
  const sealedManifest = JSON.parse(
    gunzipSync(draft.objects.get(draft.manifestKey) ?? new Uint8Array()).toString('utf8'),
  ) as { program: Record<string, unknown> }
  const fingerprint = await studioContentFingerprint(
    copyStudioProjectJson({ ...sealedManifest.program, assets: game.assets ?? [] }),
  )
  if (!fingerprint) throw new Error('O rascunho do ensaio ficou sem a impressão.')
  return {
    revision,
    ticket: {
      item: { revision: draft.revision, contentFingerprint: fingerprint },
      storageRef: draft.manifestKey,
      parts: draft.parts.map((part) => ({ hash: part.hash, bytes: part.bytes, rev: part.rev })),
      source: {
        identity: {
          kind: 'learner_profile',
          profileId: school.autora.profileId,
          creatorAccountSnapshotId: null,
          provenance: {
            kind: 'institution',
            institutionId: school.institutionId,
            registrationId: crypto.randomUUID(),
          },
        },
        generationCreatedAt: draft.generation,
      },
    },
  }
}

/** O BFF REAL do tablet da autora (as rotas do member-shell), falando com a borda real. */
function schoolBff(pupil: SchoolPupil, ticket: () => unknown) {
  const claims = {
    profileId: pupil.profileId,
    sessionId: pupil.sessionId,
    deviceId: pupil.deviceId,
    institutionId: pupil.institutionId,
    badgeId: pupil.badgeId,
    expiresAt: pupil.expiresAt,
  }
  return createSchoolMultiplayerRoutes({
    tablet: {
      readSession: async () => claims,
      gatewayFetch: async (
        path: string,
        opts: CallOpts = {},
        flags: { readonly?: boolean; signed?: boolean } = {},
      ) => {
        const body = opts.body === undefined ? undefined : JSON.stringify(opts.body)
        const method = opts.method ?? 'GET'
        const response = await fetch(`${gateway.url}${path}`, {
          method,
          headers: {
            authorization: `Bearer ${pupil.accessToken}`,
            'content-type': 'application/json',
            ...opts.headers,
            ...(flags.signed
              ? memberShellProof({
                  method,
                  path,
                  body: body ?? '',
                  idempotencyKey: opts.headers?.['idempotency-key'],
                })
              : {}),
          },
          body,
        })
        return { status: response.status, body: await response.json().catch(() => null) }
      },
    } as never,
    socketUrl: () => gateway.url,
    // O Members devolve à sessão do crachá a versão confirmada do rascunho DESTE bloco.
    gateway: {
      gatewayFetchHmac: async (path: string) =>
        path ===
        `/members/internal/school-student/lesson-creations/lesson-studio/${SCHOOL_BLOCK}/download`
          ? { status: 200, body: ticket() }
          : { status: 404, body: { error: { code: 'NOT_FOUND' } } },
    },
    // O editor da autora não usa o ambiente Python da sala (só a página de quem entra).
    members: {
      authorizeMultiplayerRoomRuntime: async () => ({
        status: 503,
        body: { error: { code: 'SERVICE_UNAVAILABLE' } },
      }),
    },
    storage: {
      open: async (key: string) => {
        const bytes = objects.get(key)
        return bytes
          ? {
              body: new Blob([Uint8Array.from(bytes)]).stream(),
              contentType: 'application/gzip',
              contentLength: bytes.byteLength,
            }
          : null
      },
    },
    presignGet: async (key: string) => signed(key),
  }).schoolMultiplayer
}
const authorRoutes = escola ? schoolBff(escola.autora, () => escola.draft.ticket) : null
const SCHOOL_ROOM = /^\/api\/escola\/salas\/([^/]+)\/(entrada|jogo|fim|pedidos|participantes)$/
const SCHOOL_DECISION = /^\/api\/escola\/salas\/([^/]+)\/pedidos\/([^/]+)\/(aprovar|recusar)$/
const SCHOOL_KICK = /^\/api\/escola\/salas\/([^/]+)\/participantes\/([^/]+)\/expulsar$/

/** O pedido do editor da autora ao BFF do tablet dela (com a prova da página, como o tablet). */
async function schoolEditorRoute(request: Request, url: URL): Promise<Response> {
  if (!escola || !authorRoutes) return new Response('sem a escola', { status: 404 })
  const forwarded = new Request(`https://kids.staging.sistemazero.test${url.pathname}`, {
    method: request.method,
    headers: {
      'x-sz-session': escola.autora.sessionId,
      ...Object.fromEntries(
        ['content-type', 'idempotency-key']
          .map((name) => [name, request.headers.get(name)] as const)
          .filter((entry): entry is readonly [string, string] => entry[1] !== null),
      ),
    },
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
  })
  const match = SCHOOL_ROOM.exec(url.pathname)
  const context = { params: Promise.resolve({ roomId: decodeURIComponent(match?.[1] ?? '') }) }
  const decision = SCHOOL_DECISION.exec(url.pathname)
  const kick = SCHOOL_KICK.exec(url.pathname)
  if (url.pathname === '/api/escola/salas' && request.method === 'POST')
    return authorRoutes.createRoom.POST(forwarded)
  if (match?.[2] === 'entrada' && request.method === 'POST')
    return authorRoutes.admission.POST(forwarded, context)
  if (match?.[2] === 'jogo' && request.method === 'GET')
    return authorRoutes.artifact.GET(forwarded, context)
  if (match?.[2] === 'fim' && request.method === 'POST')
    return authorRoutes.close.POST(forwarded, context)
  if (match?.[2] === 'pedidos' && request.method === 'GET')
    return authorRoutes.pendingAdmissions.GET(forwarded, context)
  if (match?.[2] === 'participantes' && request.method === 'GET')
    return authorRoutes.roomParticipants.GET(forwarded, context)
  if (decision && request.method === 'POST')
    return authorRoutes.decideAdmission.POST(forwarded, {
      params: Promise.resolve({
        roomId: decodeURIComponent(decision[1] ?? ''),
        requestId: decodeURIComponent(decision[2] ?? ''),
        decision: decision[3] ?? '',
      }),
    })
  if (kick && request.method === 'POST')
    return authorRoutes.kickParticipant.POST(forwarded, {
      params: Promise.resolve({
        roomId: decodeURIComponent(kick[1] ?? ''),
        profileId: decodeURIComponent(kick[2] ?? ''),
      }),
    })
  return new Response('rota', { status: 404 })
}

/** As rotas do ensaio da escola (chamadas pelo teste, nunca pelo navegador). */
async function schoolRoute(url: URL, request: Request): Promise<Response> {
  if (!escola || !schoolInstitutions || !kids || !auth)
    return new Response('sem a escola', { status: 404 })
  const institutions = schoolInstitutions
  const service = auth
  try {
    // O rascunho que a autora guardou no Estúdio da aula (a bancada do Python manda o projeto
    // aberto): a próxima revisão confirmada do mesmo bloco.
    if (url.pathname === '/ensaio/escola/guardar') {
      const body = (await request.json().catch(() => null)) as {
        project?: { formatVersion?: unknown } & Record<string, unknown>
      } | null
      const project = body?.project
      if (!project || typeof project.formatVersion !== 'number')
        return new Response('projeto', { status: 400 })
      escola.draft = await sealSchoolDraft(
        escola,
        { ...(project as { formatVersion: number }), id: SCHOOL_BLOCK },
        escola.draft.revision + 1,
      )
      return Response.json({ revision: escola.draft.revision })
    }
    if (url.pathname === '/ensaio/escola/autora')
      return Response.json({
        lessonId: SCHOOL_LESSON,
        blockId: SCHOOL_BLOCK,
        nickname: escola.autora.nickname,
        profileId: escola.autora.profileId,
        // A aula do tablet: a autora entra num tablet novo pela página real e abre a aula pela
        // atividade que a professora mandou.
        ...(LESSON
          ? {
              origin: kids.origin,
              activityId: SCHOOL_ACTIVITY,
              deviceCode: await schoolDeviceCode(service, escola.autora),
              badgeCode: escola.autora.badgeCode,
            }
          : {}),
      })
    // As perguntas do Members ao serviço das escolas sobre a liberação da aula.
    if (url.pathname === '/ensaio/escola/liberacoes')
      return Response.json({ questions: institutions.assignmentQuestions })
    if (url.pathname === '/ensaio/escola/aluno') {
      const who = url.searchParams.get('quem')
      const pupil = who === 'colega' ? escola.colega : who === 'outra' ? escola.outra : null
      if (!pupil) return new Response('quem', { status: 400 })
      // O aluno entra num tablet NOVO do navegador pela página real: o código de preparar o tablet
      // (gerado agora no Auth, vale 10 minutos) e o código do crachá dele.
      return Response.json({
        origin: kids.origin,
        nickname: pupil.nickname,
        profileId: pupil.profileId,
        deviceCode: await schoolDeviceCode(service, pupil),
        badgeCode: pupil.badgeCode,
      })
    }
    // As salas da turma da autora, como a equipe vê no app Escola (o serviço das escolas pergunta).
    if (url.pathname === '/ensaio/escola/salas')
      return Response.json(
        await institutions.rooms().query({
          institutionId: escola.institutionId,
          classIds: [escola.classA],
          since: new Date(Date.now() - 3_600_000).toISOString(),
        }),
      )
    const roomId = url.searchParams.get('sala') ?? ''
    const staff = {
      institutionId: escola.institutionId,
      classId: escola.classA,
      actor: { accountId: crypto.randomUUID(), role: 'professor' as const, label: 'Carla' },
    }
    if (url.pathname === '/ensaio/escola/tirar') {
      await institutions.rooms().remove(roomId, {
        ...staff,
        reason: 'room-behavior',
        text: null,
        profileId: escola.colega.profileId,
      })
      return Response.json({ removed: true })
    }
    if (url.pathname === '/ensaio/escola/encerrar') {
      await institutions.rooms().close(roomId, { ...staff, reason: 'other-activity', text: null })
      return Response.json({ closed: true })
    }
  } catch (error) {
    console.error('[ensaio online] a rota da escola falhou', error)
    return Response.json({ error: String(error) }, { status: 500 })
  }
  return new Response('rota', { status: 404 })
}

/**
 * MP-45: o adulto do Família, o responsável de uma criança do ensaio (`quem`): a conta dele (o
 * e-mail e a senha que ele digita no login da página) e o apelido público, gravado uma vez, como
 * quem já passou pelas boas-vindas do Família.
 */
const adultNicknames = new Set<string>()
async function familiaRoute(url: URL): Promise<Response> {
  if (!familiaApp || !family) return new Response('sem o Família', { status: 404 })
  try {
    if (url.pathname === '/ensaio/familia/adulto') {
      const child = childNamed(url.searchParams.get('quem'))
      if (!child) return new Response('quem', { status: 400 })
      if (!adultNicknames.has(child.guardian.id)) {
        await adultPublicNickname(gateway.url, child.guardian, `Familia ${child.nickname}`)
        adultNicknames.add(child.guardian.id)
      }
      return Response.json({
        origin: familiaApp.origin,
        email: child.guardian.email,
        password: child.guardian.password,
      })
    }
  } catch (error) {
    console.error('[ensaio online] a rota do Família falhou', error)
    return Response.json({ error: String(error) }, { status: 500 })
  }
  return new Response('rota', { status: 404 })
}

/** As rotas do ensaio das telas da criança (chamadas pelo teste, nunca pelo navegador). */
async function kidsRoute(url: URL): Promise<Response> {
  if (!family || !kids) return new Response('sem as telas da criança', { status: 404 })
  try {
    if (url.pathname === '/ensaio/kids/crianca') {
      // O código de acesso deste aparelho, que o responsável gera no Auth: a criança o digita na
      // entrada do app Kids, e o app troca pela sessão de estudo (os cookies são do próprio app).
      const child = childNamed(url.searchParams.get('quem'))
      if (!child) return new Response('quem', { status: 400 })
      const guardian = (await login(gateway.url, child.guardian, 'familia')).accessToken
      const code = await studyCode(gateway.url, guardian, child.id)
      return Response.json({ origin: kids.origin, nickname: child.nickname, code })
    }
    if (url.pathname === '/ensaio/kids/convidado') {
      const number = Number(url.searchParams.get('numero') ?? '14')
      if (!Number.isInteger(number) || number < 1 || number > 99)
        return new Response('numero', { status: 400 })
      const known = family.guestsByNumber.get(number)
      const issued = known
        ? {
            guestId: known.id,
            nickname: known.nickname,
            code: await guestNewCode(gateway.url, await guardianAccess(), known.id),
          }
        : await guestCode(gateway.url, await guardianAccess(), number)
      if (!known) {
        family.guests.push(issued.guestId)
        family.guestsByNumber.set(number, { id: issued.guestId, nickname: issued.nickname })
      }
      return Response.json({
        origin: kids.origin,
        nickname: issued.nickname,
        code: issued.code,
        id: issued.guestId,
      })
    }
    if (url.pathname === '/ensaio/kids/responsavel/aprovar') {
      const who = url.searchParams.get('quem')
      if (who === 'convidado') {
        const id = url.searchParams.get('id') ?? family.guests.at(-1)
        if (!id || !family.guests.includes(id)) return new Response('id', { status: 400 })
        const approved = await guardianApproves(gateway.url, await guardianAccess(), id)
        return Response.json({ approved })
      }
      const child = childNamed(who)
      if (!child) return new Response('quem', { status: 400 })
      const guardian = (await login(gateway.url, child.guardian, 'familia')).accessToken
      const approved = await guardianApproves(gateway.url, guardian, child.id)
      return Response.json({ approved })
    }
    // MP-57 (parte 2): o responsável desliga a chave "Entrar em salas de jogo de outras pessoas" da
    // criança. Como o `ParentControlsService.save` do Members: grava e avisa as salas na hora.
    if (url.pathname === '/ensaio/kids/responsavel/tirar-permissao' && kidsPlay) {
      const child = childNamed(url.searchParams.get('quem'))
      if (!child) return new Response('quem', { status: 400 })
      kidsPlay.participateOff.add(child.id.toLowerCase())
      const notified = await sendProfileRevocation(
        { url: rooms.endpoint, token: REVOCATION_TOKEN },
        { accountId: null, profileIds: [child.id], reason: 'parent_controls' },
      )
      if (!notified) throw new Error('O aviso imediato às salas não saiu.')
      return Response.json({ notified })
    }
    // MP-45: a criança publica o jogo dela no Mural (o projeto do laboratório, com o Multiplayer),
    // como o BFF grava depois de o Hub aceitar. Devolve o id público do jogo.
    if (url.pathname === '/ensaio/kids/publicar' && mural) {
      const child = childNamed(url.searchParams.get('quem'))
      if (!child) return new Response('quem', { status: 400 })
      const published = await mural.publish({
        author: { profileId: child.id, accountId: child.guardian.id, nickname: child.nickname },
        project: { ...labProject(), id: crypto.randomUUID(), name: `O jogo de ${child.nickname}` },
        appOrigin: kids.origin,
      })
      return Response.json({ ...published, origin: kids.origin })
    }
    // MP-45: o jogo sai do Mural (a moderação no Hub) e as salas abertas com ele ouvem o aviso.
    if (url.pathname === '/ensaio/kids/retirar' && mural) {
      const playId = url.searchParams.get('jogo') ?? ''
      const notified = await mural.withdraw(playId, {
        url: rooms.endpoint,
        token: REVOCATION_TOKEN,
      })
      if (!notified) throw new Error('O aviso da publicação retirada não chegou às salas.')
      return Response.json({ notified })
    }
    // MP-45: o responsável liga ou desliga a chave "Abrir salas de jogo" de uma criança.
    if (url.pathname === '/ensaio/kids/responsavel/hospedar' && kidsPlay) {
      const child = childNamed(url.searchParams.get('quem'))
      const on = url.searchParams.get('ligado')
      if (!child || (on !== '0' && on !== '1'))
        return new Response('quem ou ligado', { status: 400 })
      if (on === '1') kidsPlay.hosts.add(child.id.toLowerCase())
      else kidsPlay.hosts.delete(child.id.toLowerCase())
      return Response.json({ host: on === '1' })
    }
    // MP-45: as salas do jogo publicado, como o banco do serviço de salas as guarda (o vínculo do
    // autor, quem abriu, o estado e o motivo do fim), e os perfis das crianças do ensaio.
    if (url.pathname === '/ensaio/kids/salas-do-jogo' && mural) {
      const playId = url.searchParams.get('jogo') ?? ''
      if (!/^[0-9a-f-]{36}$/i.test(playId)) return new Response('jogo', { status: 400 })
      const found = await rooms.rig.db.sql<
        {
          id: string
          author_profile_id: string
          author_account_id: string
          opener_profile_id: string | null
          opener_account_id: string | null
          host_profile_id: string
          status: string
          close_reason: string | null
        }[]
      >`select id, author_profile_id, author_account_id, opener_profile_id, opener_account_id,
          host_profile_id, status, close_reason
        from multiplayer.rooms where publication_id = ${playId.toLowerCase()}
        order by created_at`
      const people = Object.fromEntries(
        (['lia', 'theo', 'nina'] as const).flatMap((who) => {
          const child = childNamed(who)
          return child ? [[who, { profileId: child.id, accountId: child.guardian.id }]] : []
        }),
      )
      return Response.json({ rooms: found, people })
    }
    // MP-57 (parte 2): o tempo de hoje da criança acaba daqui a `segundos` (o relógio do Members).
    if (url.pathname === '/ensaio/kids/tempo' && kidsPlay) {
      const child = childNamed(url.searchParams.get('quem'))
      const seconds = Number(url.searchParams.get('segundos') ?? '')
      if (!child || !Number.isInteger(seconds) || seconds < 1 || seconds > 3_600)
        return new Response('quem ou segundos', { status: 400 })
      kidsPlay.dayEnds.set(child.id.toLowerCase(), Date.now() + seconds * 1000)
      return Response.json({ endsAt: kidsPlay.dayEnds.get(child.id.toLowerCase()) })
    }
  } catch (error) {
    console.error('[ensaio online] a rota das telas da criança falhou', error)
    return Response.json({ error: String(error) }, { status: 500 })
  }
  return new Response('rota', { status: 404 })
}

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/healthz') return new Response('ok')
    if (url.pathname === '/ensaio/borda/cair' && request.method === 'POST') {
      const ms = Number(url.searchParams.get('ms') ?? '0')
      if (!Number.isInteger(ms) || ms < 0 || ms > 55_000) return new Response('ms', { status: 400 })
      dropGateway(ms)
      return new Response('caiu')
    }
    if (url.pathname === '/ensaio/guardar' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as {
        pessoa?: string
        project?: { id?: unknown; formatVersion?: unknown } & Record<string, unknown>
      } | null
      // Nas telas da criança, a pessoa da equipe é a conta do Auth (a mesma do BFF dela).
      const session = teamSessionOf(body?.pessoa ?? '')
      const actor = session ? (await session.catch(() => null))?.actor : null
      const project = body?.project
      if (
        !actor ||
        !project ||
        typeof project.id !== 'string' ||
        typeof project.formatVersion !== 'number'
      )
        return new Response('projeto', { status: 400 })
      const key = `${actor.subjectId}:${project.id}`
      uploaded.set(key, project as { formatVersion: number } & Record<string, unknown>)
      saved.delete(key)
      return new Response('guardado')
    }
    if (url.pathname === '/ensaio/borda' && request.method === 'GET')
      return new Response(outage ? 'fora' : 'no-ar')
    if (url.pathname.startsWith('/ensaio/kids/') && request.method === 'POST') return kidsRoute(url)
    if (url.pathname.startsWith('/ensaio/familia/') && request.method === 'POST')
      return familiaRoute(url)
    if (url.pathname.startsWith('/ensaio/escola/') && request.method === 'POST')
      return schoolRoute(url, request)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.headers.get('origin') !== editorOrigin)
      return new Response('origem', { status: 403 })
    // O editor da autora no Multiplayer na escola: o BFF do tablet dela.
    if (escola && url.pathname.startsWith('/api/escola/salas')) {
      let response: Response
      try {
        response = await schoolEditorRoute(request, url)
      } catch (error) {
        console.error('[ensaio online] o BFF do tablet falhou', error)
        response = Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      const headers = new Headers(response.headers)
      for (const [name, value] of Object.entries(cors)) headers.set(name, value)
      return new Response(response.body, { status: response.status, headers })
    }
    const person = await routesOf(request.headers.get('x-pessoa-do-ensaio') ?? '').catch(
      (error: unknown) => {
        console.error('[ensaio online] a sessão da pessoa da equipe falhou', error)
        return null
      },
    )
    if (!person) return new Response('pessoa', { status: 401, headers: cors })
    // O pedido como chega ao BFF do app: o mesmo corpo e os cabeçalhos que ele lê.
    const forwarded = new Request(`https://kids.staging.sistemazero.test${url.pathname}`, {
      method: request.method,
      headers: Object.fromEntries(
        ['content-type', 'idempotency-key']
          .map((name) => [name, request.headers.get(name)] as const)
          .filter((entry): entry is readonly [string, string] => entry[1] !== null),
      ),
      body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
    })
    const match = ROOM.exec(url.pathname)
    const context = { params: Promise.resolve({ roomId: decodeURIComponent(match?.[1] ?? '') }) }
    const decision = DECISION.exec(url.pathname)
    const kick = KICK.exec(url.pathname)
    let response: Response
    try {
      if (url.pathname === '/api/multiplayer/salas' && request.method === 'POST')
        response = await person.rooms.POST(forwarded)
      else if (match?.[2] === 'entrada' && request.method === 'POST')
        response = await person.admission.POST(forwarded, context)
      else if (match?.[2] === 'jogo' && request.method === 'GET')
        response = await person.artifact.GET(forwarded, context)
      else if (match?.[2] === 'fim' && request.method === 'POST')
        response = await person.close.POST(forwarded, context)
      else if (match?.[2] === 'convite' && request.method === 'POST')
        response = await person.invitation.POST(forwarded, context)
      else if (match?.[2] === 'pedidos' && request.method === 'GET')
        response = await person.pendingAdmissions.GET(forwarded, context)
      else if (match?.[2] === 'participantes' && request.method === 'GET')
        response = await person.roomParticipants.GET(forwarded, context)
      else if (decision && request.method === 'POST')
        response = await person.decideAdmission.POST(forwarded, {
          params: Promise.resolve({
            roomId: decodeURIComponent(decision[1] ?? ''),
            requestId: decodeURIComponent(decision[2] ?? ''),
            decision: decision[3] ?? '',
          }),
        })
      else if (kick && request.method === 'POST')
        response = await person.kickParticipant.POST(forwarded, {
          params: Promise.resolve({
            roomId: decodeURIComponent(kick[1] ?? ''),
            profileId: decodeURIComponent(kick[2] ?? ''),
          }),
        })
      else return new Response('rota', { status: 404, headers: cors })
    } catch (error) {
      // A borda fora do ar (a queda do ensaio): o BFF do app responde 503, e o navegador tenta de novo.
      console.error('[ensaio online] o BFF falhou', error)
      return Response.json(
        { error: { code: 'SERVICE_UNAVAILABLE' } },
        { status: 503, headers: cors },
      )
    }
    const headers = new Headers(response.headers)
    for (const [name, value] of Object.entries(cors)) headers.set(name, value)
    return new Response(response.body, { status: response.status, headers })
  },
})
cleanups.push(async () => {
  server.stop(true)
})
process.off('uncaughtException', failedToStart)
process.off('unhandledRejection', failedToStart)
console.log(
  `[ensaio online] BFF em http://127.0.0.1:${port}, borda em ${gateway.url}${kids ? `, app Kids em ${kids.origin}` : ''}${familiaApp ? `, app Família em ${familiaApp.origin}` : ''}`,
)
