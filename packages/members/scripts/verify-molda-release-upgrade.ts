/** Prova somente no schema completo migrado do banco descartável do GitHub. */
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { DrizzleContentAdminRepository } from '../src/infrastructure/persistence/drizzle/content-admin.repository'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'

const url = process.env.DATABASE_URL
if (!url || process.env.GITHUB_ACTIONS !== 'true') throw Error('Exige o runner e banco explícito.')
const target = new URL(url)
if (
  !['localhost', '127.0.0.1'].includes(target.hostname) ||
  target.pathname !== '/molda_release_test'
)
  throw Error('Banco fora do escopo descartável.')
const conn = createDbConnection(url)
try {
  const course = randomUUID()
  const module = randomUUID()
  const lesson = randomUUID()
  const block = randomUUID()
  const user = randomUUID()
  const creation = randomUUID()
  const content = { kind: 'molda', start: { kind: 'empty' }, modelName: 'minha-peca' }
  await conn.sql`insert into members.courses (id,slug,title,workload_hours,created_at,updated_at)
    values (${course},${`qa-molda-${course}`},'QA interno',2,now(),now())`
  await conn.sql`insert into members.modules (id,course_id,title,created_at,updated_at)
    values (${module},${course},'QA',now(),now())`
  await conn.sql`insert into members.lessons (id,module_id,course_id,slug,title,created_at,updated_at)
    values (${lesson},${module},${course},'qa','QA',now(),now())`
  await conn.sql`insert into members.lesson_blocks (id,lesson_id,kind,content)
    values (${block},${lesson},'molda',${JSON.stringify(content)}::jsonb)`
  const repo = new DrizzleContentAdminRepository(conn.db)
  assert.equal(await repo.lessonHasGatingBlock(lesson), true)
  const [row] =
    await conn.sql`select kind,content::text as content from members.active_lesson_blocks where id=${block}`
  assert.equal(row?.kind, 'molda')
  assert.deepEqual(JSON.parse(row?.content), content)
  await conn.sql`insert into members.creations
    (id,user_id,account_id,tool,item_id,name,kind,item_updated_at,format_version,created_at,synced_at)
    values (${creation},${user},${user},'lesson-molda',${block},'Minha peça','model',now(),2,now(),now())`
  const [saved] =
    await conn.sql`select tool,format_version from members.creations where id=${creation}`
  assert.equal(saved?.tool, 'lesson-molda')
  assert.equal(saved?.format_version, 2)
  const [certificate] =
    await conn.sql`select workload_hours from members.courses where id=${course}`
  assert.equal(certificate?.workload_hours, 2)
  console.log(
    JSON.stringify({
      migratedSchema: true,
      moldaGate: true,
      draftTool: true,
      certificateColumn: true,
    }),
  )
} finally {
  await conn.close()
}
