/**
 * Members completo para o ensaio da sala da turma pela aula do tablet (o navegador do Multiplayer
 * na escola: `packages/multiplayer/tests/e2e/online-stack.ts` com `MP_ONLINE_STACK_SCHOOL_LESSON=1`),
 * rodado pelo ensaio como processo separado.
 *
 * - Banco novo no Postgres descartável do ensaio (`ENSAIO_MEMBERS_ADMIN_DATABASE_URL`), com as
 *   migrations oficiais (`migrateMembersTestDatabase`) e a fonte vazia dos recados ativada, como nas
 *   provas SQL da aula do crachá (`tests/db/school-lesson-player.test.ts`).
 * - A Jornada da escola: o curso `shared_journey` do Kids com a trava de sequência, a primeira aula
 *   (um quiz) e a aula do ensaio com o bloco do Estúdio (`initialProject` vindo do ensaio). A aula
 *   do ensaio abre só porque a professora a mandou: o Members pergunta ao serviço das escolas.
 * - `createApplication` real ligado ao Auth do ensaio (a sessão do crachá e a origem
 *   institucional) e à borda do ensaio (a liberação da aula pelo serviço das escolas, HMAC
 *   `members`). A vaga entra depois pelas rotas reais da escola (`/members/internal/school-access`).
 *
 * Imprime `SCHOOL_TABLET_MEMBERS_READY {port}` e, no SIGTERM, encerra o app e apaga o banco.
 */
import postgres from 'postgres'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { migrateMembersTestDatabase } from '../db/members-test-migrations'
import { activateEmptyConversationSourceFixture } from './conversation-cutover-fixture'

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} ausente.`)
  return value
}

const admin = new URL(required('ENSAIO_MEMBERS_ADMIN_DATABASE_URL'))
if (
  !['postgres:', 'postgresql:'].includes(admin.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(admin.hostname)
)
  throw new Error('O ensaio exige o Postgres descartável no loopback.')
const courseId = required('ENSAIO_COURSE_ID')
const firstLessonId = required('ENSAIO_FIRST_LESSON_ID')
const lessonId = required('ENSAIO_LESSON_ID')
const blockId = required('ENSAIO_BLOCK_ID')
const port = Number(required('PORT'))
// O jogo do bloco (o ensaio o monta): o JavaScript do Jogo 2D, sem o Multiplayer (o modelo de aula
// não o traz). O id é o do bloco.
const initialProject = JSON.parse(required('ENSAIO_INITIAL_PROJECT')) as Record<string, unknown>
if (initialProject.id !== blockId) throw new Error('O projeto inicial precisa do id do bloco.')

const name = `members_ensaio_${crypto.randomUUID().replaceAll('-', '')}`
const server = postgres(admin.toString(), { max: 1, onnotice: () => {} })
await server.unsafe(`create database "${name}"`)
const target = new URL(admin)
target.pathname = `/${name}`
const databaseUrl = target.toString()
const connection = createDbConnection(databaseUrl, { max: 4 })
let app: Awaited<ReturnType<typeof createApplication>> | undefined
async function dispose() {
  await app?.stop().catch(() => {})
  await connection.close().catch(() => {})
  await server.unsafe(`drop database if exists "${name}" with (force)`).catch(() => {})
  await server.end({ timeout: 2 }).catch(() => {})
}
try {
  await migrateMembersTestDatabase(connection)
  await activateEmptyConversationSourceFixture(connection.db, () => new Date())
  const db = connection.db
  const at = new Date()
  await db.insert(courses).values({
    id: courseId,
    slug: courseId,
    title: 'Jornada do ensaio',
    audience: 'kids',
    origin: 'shared_journey',
    learner: 'child',
    modality: 'recorded',
    // A trava de sequência ligada: a aula do jogo vem depois da primeira, que o aluno não fez.
    sequentialLock: true,
    status: 'published',
    version: 1,
    createdAt: at,
    updatedAt: at,
  })
  const moduleId = crypto.randomUUID()
  await db
    .insert(modules)
    .values({ id: moduleId, courseId, title: 'Jogos com a turma', createdAt: at, updatedAt: at })
  const lesson = (id: string, title: string, sortOrder: number) => ({
    id,
    moduleId,
    courseId,
    slug: id,
    title,
    sortOrder,
    isPublished: true,
    createdAt: at,
    updatedAt: at,
  })
  await db
    .insert(lessons)
    .values([lesson(firstLessonId, 'O que é um jogo', 0), lesson(lessonId, 'A coleta da turma', 1)])
  await db.insert(lessonBlocks).values([
    {
      id: crypto.randomUUID(),
      lessonId: firstLessonId,
      kind: 'quiz',
      sortOrder: 0,
      contentRevision: 'a'.repeat(32),
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'q1',
            prompt: 'Um jogo tem regras?',
            choices: [
              { id: 'sim', label: 'Sim' },
              { id: 'nao', label: 'Não' },
            ],
            correctChoiceIds: ['sim'],
          },
        ],
      },
    },
    {
      id: blockId,
      lessonId,
      kind: 'studio',
      sortOrder: 0,
      contentRevision: 'b'.repeat(32),
      content: {
        kind: 'studio',
        initialProject,
      },
    },
  ])
  app = await createApplication(
    loadEnv({
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      HOST: '127.0.0.1',
      PORT: String(port),
      GATEWAY_HMAC_SECRET: required('GATEWAY_HMAC_SECRET'),
      INTERNAL_API_TOKEN: required('INTERNAL_API_TOKEN'),
      AUTH_BASE_URL: required('AUTH_BASE_URL'),
      AUTH_INTERNAL_TOKEN: required('AUTH_INTERNAL_TOKEN'),
      GATEWAY_URL: required('GATEWAY_URL'),
      MEMBERS_HMAC_SECRET: required('MEMBERS_HMAC_SECRET'),
      KIDS_COMMUNITY_URL: required('KIDS_COMMUNITY_URL'),
    }),
  )
  await app.start()
  console.log(`SCHOOL_TABLET_MEMBERS_READY ${JSON.stringify({ port })}`)
} catch (error) {
  await dispose()
  throw error
}

let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  await dispose()
  process.exit(0)
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
