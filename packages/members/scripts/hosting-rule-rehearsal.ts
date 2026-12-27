/**
 * MP-61: o ensaio integral da virada da regra de hospedagem dos jogos INDIVIDUAIS do Mural, sobre
 * uma cópia REPRESENTATIVA e anonimizada (fixture gerada, ids derivados de rótulos, nenhum dado
 * real) num Postgres descartável já migrado com o histórico real do Members e do Hub.
 *
 * Roda o caminho de produção (prévia → plano com hash → conferência por lote, pelas conexões
 * somente leitura de `hosting-rule-sources.ts`) e mede: travas tomadas pelas conexões da virada,
 * escritas do Mural feitas ao mesmo tempo (latência e espera por trava), tamanho das outboxes,
 * duração por lote. Exercita interrupção no meio de um lote, recomeço, segunda passagem, voltar
 * atrás um lote, a virada e o retorno (`enforced`/`observed` na `HostedPlayService`), o plano
 * vencido (`PLAN_STALE`) e compara as fotos de TODAS as tabelas dos esquemas `hub` e `members`
 * antes e depois (fontes, capas, endereços e compras incluídos).
 */
import { createHash } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { HostedPlayService } from '../src/application/studio/hosted-play.service'
import {
  applyHostingRuleMigrationBatch,
  type HostingRuleMigrationPlan,
  hostingRuleActivationReadiness,
  type PlannedEntry,
  planHostingRuleMigration,
} from '../src/application/studio/hosting-rule-migration'
import { EntitlementAggregate } from '../src/domain/entitlement/entitlement.aggregate'
import { entitlements, schema } from '../src/infrastructure/persistence/drizzle/schema'
import {
  fileHostingRuleMigrationLedger,
  membersReaders,
  previewFromDatabases,
  readMuralPublicationsByKey,
  readOnlyConnection,
  revalidationFromDatabases,
} from './hosting-rule-sources'

const MIGRATION_APP = 'mp61-virada'

/** Uuid v4 estável derivado de um rótulo: a cópia é sempre a mesma e não carrega id real. */
export function rehearsalId(label: string): string {
  const h = createHash('sha256').update(`mp61-ensaio:${label}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}

const DAY = 86_400_000
const addMonths = (date: Date, months: number) => {
  const next = new Date(date)
  next.setUTCMonth(next.getUTCMonth() + months)
  return next
}

type Audience = 'kids' | 'adult'
interface FixtureGame {
  label: string
  audience: Audience
  authorId: string
  authorAccountId: string | null
  status: 'visible' | 'hidden' | 'pending'
}

export interface RehearsalFixture {
  games: number
  accounts: number
  core: number
  volume: number
  kidsChannel: string
  adultChannel: string
  /** O jogo cujo dono muda depois do plano (o caso `PLAN_STALE`). */
  staleGame: { playId: string; originalAccountId: string | null; divergentAccountId: string }
  /** Os jogos que recebem jogadas durante a conferência. */
  playedGames: string[]
}

/**
 * A cópia representativa. Núcleo com a forma da prévia da staging de 24/12/2026 (12 no ar e 9
 * ambíguos) mais os casos que a staging ainda não tem (cauda, adormeceria, órfãos, fora do
 * Mural), e `volume` jogos a mais (famílias com o Estúdio Completo) para medir duração e travas.
 */
export async function seedRehearsalFixture(
  sql: postgres.Sql,
  now: Date,
  volume: number,
): Promise<RehearsalFixture> {
  const db = drizzle(sql, { schema, casing: 'snake_case' })
  const kidsSpace = rehearsalId('espaco:kids'),
    adultSpace = rehearsalId('espaco:adulto'),
    kidsChannel = rehearsalId('canal:kids'),
    adultChannel = rehearsalId('canal:adulto')
  const at = now.toISOString()
  const access = JSON.stringify({ visibility: 'public', courses: [], roles: [] })
  for (const [id, audience, slug] of [
    [kidsSpace, 'kids', 'mp61-mural-kids'],
    [adultSpace, 'adult', 'mp61-mural-adulto'],
  ] as const)
    await sql`insert into hub.spaces (id, slug, name, audience, access_config, created_at, updated_at)
      values (${id}, ${slug}, 'Mural QA', ${audience}, ${access}::jsonb, ${at}, ${at})`
  for (const [id, space] of [
    [kidsChannel, kidsSpace],
    [adultChannel, adultSpace],
  ] as const)
    await sql`insert into hub.channels (id, space_id, slug, name, created_at, updated_at)
      values (${id}, ${space}, 'parede', 'Parede QA', ${at}, ${at})`

  const accounts = new Set<string>()
  const registry: { userId: string; accountId: string }[] = []
  const sources: { label: string; userId: string; audience: Audience; expiresAt: Date | null }[] =
    []
  const games: FixtureGame[] = []
  const family = (name: string) => {
    const id = rehearsalId(`conta:${name}`)
    accounts.add(id)
    return id
  }
  const child = (name: string, accountId: string) => {
    const id = rehearsalId(`perfil:${name}`)
    registry.push({ userId: id, accountId })
    return id
  }
  const kidsGames = (
    owner: string,
    posted: string | null,
    count: number,
    prefix: string,
    status: FixtureGame['status'] = 'visible',
  ) => {
    for (let n = 0; n < count; n++)
      games.push({
        label: `${prefix}:${n}`,
        audience: 'kids',
        authorId: owner,
        authorAccountId: posted,
        status,
      })
  }
  const adultGames = (account: string, count: number, prefix: string) => {
    for (let n = 0; n < count; n++)
      games.push({
        label: `${prefix}:${n}`,
        audience: 'adult',
        authorId: account,
        authorAccountId: account,
        status: 'visible',
      })
  }

  // 12 no ar: família com o Estúdio sem fim (2 crianças), adulto sem fim, família com fim futuro.
  const famA = family('A'),
    a1 = child('A1', famA),
    a2 = child('A2', famA)
  sources.push({ label: 'A', userId: famA, audience: 'kids', expiresAt: null })
  kidsGames(a1, famA, 3, 'A1')
  kidsGames(a2, null, 3, 'A2')
  const adultB = family('B')
  sources.push({ label: 'B', userId: adultB, audience: 'adult', expiresAt: null })
  adultGames(adultB, 4, 'B')
  const famF = family('F'),
    f1 = child('F1', famF)
  sources.push({ label: 'F', userId: famF, audience: 'kids', expiresAt: addMonths(now, 6) })
  kidsGames(f1, famF, 2, 'F1')
  // 2 na cauda (fonte acabou há 3 meses) e 2 que adormeceriam (acabou há 14 meses).
  const famC = family('C'),
    c1 = child('C1', famC)
  sources.push({ label: 'C', userId: famC, audience: 'kids', expiresAt: addMonths(now, -3) })
  kidsGames(c1, famC, 2, 'C1')
  const adultD = family('D')
  sources.push({ label: 'D', userId: adultD, audience: 'adult', expiresAt: addMonths(now, -14) })
  adultGames(adultD, 2, 'D')
  // 6 ambíguos (dono comprovado, nenhuma fonte) e 3 órfãos (perfil fora do registro; conta divergente).
  const famE = family('E'),
    e1 = child('E1', famE)
  kidsGames(e1, famE, 4, 'E1')
  const adultG = family('G')
  adultGames(adultG, 2, 'G')
  const o1 = rehearsalId('perfil:O1')
  kidsGames(o1, famE, 2, 'O1')
  const o2 = child('O2', famA)
  kidsGames(o2, famE, 1, 'O2')
  // 2 fora do Mural.
  kidsGames(a1, famA, 1, 'A1-oculto', 'hidden')
  kidsGames(e1, famE, 1, 'E1-pendente', 'pending')
  const core = games.length
  for (let k = 0; k * 5 < volume; k++) {
    const account = family(`V${k}`),
      profile = child(`V${k}`, account)
    sources.push({ label: `V${k}`, userId: account, audience: 'kids', expiresAt: null })
    kidsGames(profile, account, Math.min(5, volume - k * 5), `V${k}`)
  }

  for (const entry of registry)
    await sql`insert into members.kids_journey_earned (user_id, account_id, level, capabilities, policy_version, updated_at)
      values (${entry.userId}, ${entry.accountId}, 'noob', '[]'::jsonb, 1, ${at})`
  for (const source of sources) {
    const id = rehearsalId(`compra:${source.label}`),
      productId = rehearsalId(`produto:${source.audience}`)
    const courseRef = source.audience === 'adult' ? 'adult-estudio-completo' : 'estudio-completo'
    const grantedAt = source.expiresAt
      ? new Date(Math.min(addMonths(source.expiresAt, -6).getTime(), now.getTime() - DAY))
      : addMonths(now, -10)
    const row = EntitlementAggregate.grant({
      id,
      userId: source.userId,
      productId,
      productKind: 'course',
      accessType: 'course',
      courseRef,
      offerId: null,
      sourceKind: 'payment',
      sourceId: rehearsalId(`pagamento:${source.label}`),
      grantedAt,
      expiresAt: source.expiresAt,
      idempotencyKey: id,
      snapshot: {
        offerId: id,
        offerSlug: 'estudio-completo-qa',
        productId,
        sku: 'estudio-completo-qa',
        name: 'Estúdio Completo (ensaio)',
        kind: 'course',
        accessType: 'course',
        courseRef,
        fulfillment: null,
        resolvedAt: grantedAt.toISOString(),
      },
    }).toSnapshot()
    await db.insert(entitlements).values(row)
  }
  const playedGames: string[] = []
  for (const [n, game] of games.entries()) {
    const id = rehearsalId(`post:${game.label}`),
      playId = rehearsalId(`jogo:${game.label}`)
    if (n % 7 === 0 && game.status === 'visible') playedGames.push(playId)
    const created = new Date(now.getTime() - (games.length - n) * 60_000).toISOString()
    await sql`insert into hub.threads (id, channel_id, author_id, author_account_id, title, slug, body,
        status, is_showcase, author_display_name, cover_image_url, play_id, last_activity_at, created_at)
      values (${id}, ${game.audience === 'adult' ? adultChannel : kidsChannel}, ${game.authorId},
        ${game.authorAccountId}, ${`Jogo QA ${n}`}, ${`jogo-qa-${n}`}, 'Jogo do ensaio.',
        ${game.status}, true, 'Criador(a) QA', ${`https://capas.invalid/${playId}.png`}, ${playId},
        ${created}, ${created})`
  }
  return {
    games: games.length,
    accounts: accounts.size,
    core,
    volume: games.length - core,
    kidsChannel,
    adultChannel,
    staleGame: {
      playId: rehearsalId('jogo:A1:0'),
      originalAccountId: famA,
      divergentAccountId: famE,
    },
    playedGames,
  }
}

/** A foto de TODAS as tabelas dos esquemas `hub` e `members`: linhas e md5 do conteúdo. */
export async function databasePhoto(sql: postgres.Sql) {
  const tables = await sql<{ table_schema: string; table_name: string }[]>`
    select table_schema, table_name from information_schema.tables
    where table_schema in ('hub', 'members') and table_type = 'BASE TABLE'
    order by table_schema, table_name`
  const photo: Record<string, { rows: number; md5: string }> = {}
  for (const { table_schema, table_name } of tables) {
    const [row] = await sql.unsafe<{ rows: number; md5: string }[]>(
      `select count(*)::int as rows, md5(coalesce(string_agg(x::text, E'\\n' order by x::text), '')) as md5 from "${table_schema}"."${table_name}" x`,
    )
    photo[`${table_schema}.${table_name}`] = row!
  }
  const sha256 = createHash('sha256').update(JSON.stringify(photo)).digest('hex')
  return { tables: photo, sha256 }
}

/** Só o que a dona reconhece: jogo, endereço, capa e estado no Mural; e as compras. */
async function publicationsPhoto(sql: postgres.Sql) {
  const mural = await sql`select play_id, '/jogar/' || play_id as url, cover_image_url, status,
      author_id, author_account_id, version from hub.threads where is_showcase order by play_id`
  const purchases = await sql`select id, user_id, course_ref, status, granted_at, expires_at,
      revoked_at, version from members.entitlements order by id`
  const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
  return {
    games: mural.length,
    publicationsSha256: hash(mural),
    purchases: purchases.length,
    purchasesSha256: hash(purchases),
  }
}

async function outboxRows(sql: postgres.Sql) {
  const tables = await sql<{ table_schema: string; table_name: string }[]>`
    select table_schema, table_name from information_schema.tables
    where table_schema in ('hub', 'members') and table_type = 'BASE TABLE'
      and (table_name like '%outbox%' or table_name like '%\\_events')
    order by 1, 2`
  let rows = 0
  for (const { table_schema, table_name } of tables) {
    const [row] = await sql.unsafe<{ n: number }[]>(
      `select count(*)::int as n from "${table_schema}"."${table_name}"`,
    )
    rows += row!.n
  }
  return { tables: tables.length, rows }
}

/** Amostra, até parar, as travas das conexões da virada e as sessões esperando trava. */
function lockSampler(observer: postgres.Sql) {
  let running = true
  const stats = { samples: 0, maxRelationLocksHeld: 0, maxStrongLocks: 0, maxSessionsWaiting: 0 }
  const loop = (async () => {
    while (running) {
      const [row] = await observer<{ held: number; strong: number; waiting: number }[]>`
        select
          (select count(*)::int from pg_locks l join pg_stat_activity a on a.pid = l.pid
            where a.application_name = ${MIGRATION_APP} and l.locktype = 'relation') as held,
          (select count(*)::int from pg_locks l join pg_stat_activity a on a.pid = l.pid
            where a.application_name = ${MIGRATION_APP} and l.locktype = 'relation'
              and l.mode <> 'AccessShareLock') as strong,
          (select count(*)::int from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock') as waiting`
      stats.samples++
      stats.maxRelationLocksHeld = Math.max(stats.maxRelationLocksHeld, row!.held)
      stats.maxStrongLocks = Math.max(stats.maxStrongLocks, row!.strong)
      stats.maxSessionsWaiting = Math.max(stats.maxSessionsWaiting, row!.waiting)
      await Bun.sleep(2)
    }
  })()
  return {
    async stop() {
      running = false
      await loop
      return stats
    },
  }
}

/**
 * As escritas de todo dia no Mural enquanto a virada confere: um post novo no Hub e a jogada
 * (`plays_count`) nos MESMOS jogos que a conferência lê. Mede a latência de cada uma.
 */
function muralWriter(writer: postgres.Sql, fixture: RehearsalFixture, now: Date) {
  let running = true
  const latencies: number[] = []
  let posts = 0
  const plays = new Map<string, number>()
  const loop = (async () => {
    let n = 0
    while (running) {
      const started = performance.now()
      if (n % 2 === 0) {
        const id = rehearsalId(`escrita:${n}`)
        posts++
        await writer`insert into hub.threads (id, channel_id, author_id, title, slug, body, last_activity_at, created_at)
          values (${id}, ${fixture.kidsChannel}, ${rehearsalId('perfil:escritor')}, 'Post QA',
            ${`post-qa-${n}`}, 'Escrita do ensaio.', ${now.toISOString()}, ${now.toISOString()})`
      } else {
        const playId = fixture.playedGames[n % fixture.playedGames.length]!
        plays.set(playId, (plays.get(playId) ?? 0) + 1)
        await writer`update hub.threads set plays_count = plays_count + 1 where play_id = ${playId}`
      }
      latencies.push(performance.now() - started)
      n++
      await Bun.sleep(1)
    }
  })()
  return {
    async stop() {
      running = false
      await loop
      // Desfaz as escritas do ensaio: a foto final precisa bater com a primeira.
      // Os posts do ensaio são os únicos fora da vitrine no canal (a cópia só tem jogos).
      const removed = await writer`delete from hub.threads
        where channel_id = ${fixture.kidsChannel} and is_showcase = false`
      if (removed.count !== posts) throw new Error('A limpeza dos posts do ensaio não bateu.')
      for (const [playId, count] of plays)
        await writer`update hub.threads set plays_count = plays_count - ${count} where play_id = ${playId}`
      const sorted = [...latencies].sort((a, b) => a - b)
      const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
      return {
        count: sorted.length,
        p50Ms: round(at(0.5) ?? 0),
        p99Ms: round(at(0.99) ?? 0),
        maxMs: round(sorted.at(-1) ?? 0),
      }
    },
  }
}

const round = (value: number) => Math.round(value * 10) / 10

export interface RehearsalReport {
  version: 1
  generatedAt: string
  fixture: Omit<RehearsalFixture, 'kidsChannel' | 'adultChannel' | 'staleGame' | 'playedGames'>
  plan: {
    sha256: string
    previewSha256: string
    batchSize: number
    batches: number
    totals: HostingRuleMigrationPlan['totals']
    classes: HostingRuleMigrationPlan['classes']
    sameHashOnReplan: boolean
  }
  firstRun: { batches: { index: number; games: number; ms: number }[]; interruptedAtBatch: number }
  restart: { applied: number; alreadyApplied: number; ms: number }
  secondPass: { alreadyApplied: number; sameReceipts: boolean; ms: number }
  locks: {
    samples: number
    maxRelationLocksHeld: number
    maxStrongLocks: number
    maxSessionsWaiting: number
  }
  concurrentWrites: { count: number; p50Ms: number; p99Ms: number; maxMs: number }
  outbox: { tables: number; rowsBefore: number; rowsAfter: number }
  activation: {
    readyBefore: boolean
    dormantInPlan: number
    dormantWithRuleOn: number
    sameAsPlan: boolean
    playableWithRuleOff: number
    visibleGames: number
  }
  rollback: {
    receiptDiscarded: boolean
    readyAfterDiscard: boolean
    sameReceiptAfterRecheck: boolean
    ruleOffEqualsBefore: boolean
  }
  stale: {
    code: string
    changedGames: number
    readyAfterStale: boolean
    newPlanDiffers: boolean
    newPlanOrphans: number
    appliesAfterRevert: boolean
  }
  equality: {
    tables: number
    before: string
    after: string
    equal: boolean
    mismatched: string[]
    publications: { before: string; after: string; games: number }
    purchases: { before: string; after: string; rows: number }
  }
  totalMs: number
}

/**
 * O ensaio. `url` é o banco descartável já migrado (Members e Hub); `ledgerDirectory`, uma pasta
 * vazia para os recibos. Não apaga o banco (quem criou apaga).
 */
export async function rehearseHostingRuleMigration(options: {
  url: string
  ledgerDirectory: string
  now: Date
  batchSize?: number
  volume?: number
  interruptAtBatch?: number
}): Promise<RehearsalReport> {
  const started = performance.now()
  const now = options.now
  const batchSize = options.batchSize ?? 10
  const interruptAt = options.interruptAtBatch ?? 2
  const admin = postgres(options.url, {
    max: 2,
    onnotice: () => {},
    connection: { application_name: 'mp61-ensaio' },
  })
  const observer = postgres(options.url, {
    max: 1,
    onnotice: () => {},
    connection: { application_name: 'mp61-observador' },
  })
  const writer = postgres(options.url, {
    max: 1,
    onnotice: () => {},
    connection: { application_name: 'mp61-mural', lock_timeout: 5_000 },
  })
  const open = () => ({
    hub: readOnlyConnection(options.url, MIGRATION_APP),
    members: readOnlyConnection(options.url, MIGRATION_APP),
  })
  let conn = open()
  const closeConn = (timeout = 5) =>
    Promise.all([conn.hub.end({ timeout }), conn.members.end({ timeout })])
  try {
    const fixture = await seedRehearsalFixture(admin, now, options.volume ?? 200)
    const before = await databasePhoto(admin)
    const publicationsBefore = await publicationsPhoto(admin)
    const outboxBefore = await outboxRows(admin)

    // O plano: a prévia da MP-28 sobre as conexões somente leitura, em lotes; replanejar dá o mesmo hash.
    const plan = await planHostingRuleMigration(await previewFromDatabases({ ...conn, now }), {
      batchSize,
    })
    const replan = await planHostingRuleMigration(await previewFromDatabases({ ...conn, now }), {
      batchSize,
    })
    if (interruptAt < 1 || interruptAt >= plan.batches.length)
      throw new Error('A interrupção precisa cair num lote do meio do plano.')
    const ledger = fileHostingRuleMigrationLedger(options.ledgerDirectory)
    const revalidate = () => revalidationFromDatabases({ ...conn, now: () => now })
    const apply = (batch: number, check = revalidate()) =>
      applyHostingRuleMigrationBatch({ plan, batch, revalidate: check, ledger, now })

    // Primeira passagem com o Mural escrevendo ao mesmo tempo, interrompida no meio de um lote.
    const sampler = lockSampler(observer)
    const muralWrites = muralWriter(writer, fixture, now)
    const firstRun: RehearsalReport['firstRun']['batches'] = []
    for (const batch of plan.batches) {
      if (batch.index === interruptAt) {
        // O processo morre depois de reler o lote e antes do recibo.
        const reading = revalidate()
        const outcome = await apply(batch.index, async (keys) => {
          await reading(keys)
          await closeConn(0)
          throw new Error('interrompido')
        }).then(
          () => 'concluiu',
          () => 'interrompido',
        )
        if (outcome !== 'interrompido') throw new Error('A interrupção do ensaio não aconteceu.')
        break
      }
      const t = performance.now()
      const result = await apply(batch.index)
      if (!result.applied || result.alreadyApplied)
        throw new Error(`Lote ${batch.index} não conferido na primeira passagem.`)
      firstRun.push({
        index: batch.index,
        games: batch.entries.length,
        ms: round(performance.now() - t),
      })
    }
    if ((await ledger.read(plan.sha256, interruptAt)) !== null)
      throw new Error('O lote interrompido deixou recibo.')

    // Recomeço com conexões novas: os lotes já conferidos são relidos e mantidos; o resto, conferido.
    conn = open()
    let t = performance.now()
    let applied = 0,
      alreadyApplied = 0
    for (const batch of plan.batches) {
      const result = await apply(batch.index)
      if (!result.applied) throw new Error(`Lote ${batch.index} recusado no recomeço.`)
      if (result.alreadyApplied) alreadyApplied++
      else applied++
    }
    const restart = { applied, alreadyApplied, ms: round(performance.now() - t) }
    const receiptsFirst = (await ledger.list(plan.sha256)).map((r) => r.sha256)

    // Segunda passagem: idempotente.
    t = performance.now()
    let secondAlready = 0
    for (const batch of plan.batches) {
      const result = await apply(batch.index)
      if (result.applied && result.alreadyApplied) secondAlready++
    }
    const receiptsSecond = (await ledger.list(plan.sha256)).map((r) => r.sha256)
    const secondPass = {
      alreadyApplied: secondAlready,
      sameReceipts: JSON.stringify(receiptsFirst) === JSON.stringify(receiptsSecond),
      ms: round(performance.now() - t),
    }
    const locks = await sampler.stop()
    const concurrentWrites = await muralWrites.stop()
    const outboxAfter = await outboxRows(admin)

    // A virada e o retorno: a mesma `HostedPlayService` do `/jogar`, ligada e desligada.
    const readyBefore = hostingRuleActivationReadiness(
      plan,
      await ledger.list(plan.sha256),
      now,
    ).ready
    const entries = plan.batches.flatMap((b) => b.entries)
    const visible = entries.filter((e) => e.state !== 'fora-do-mural')
    const decide = async (rule: 'enforced' | 'observed') => {
      const service = new HostedPlayService({
        hub: {
          async checkPlay(playId, audience) {
            const [found] = await readMuralPublicationsByKey(conn.hub, [{ playId, audience }])
            return found
              ? {
                  visible: found.status === 'visible',
                  authorId: found.authorId,
                  authorAccountId: found.authorAccountId,
                }
              : { visible: false, authorId: null, authorAccountId: null }
          },
        },
        ...membersReaders(conn.members),
        clock: () => now,
        rule,
      })
      const out: { key: string; allowed: boolean; displayState: string }[] = []
      for (const entry of visible) {
        const decision = await service.decide({
          version: 1,
          playId: entry.playId,
          audience: entry.audience,
          revision: null,
          surface: 'play',
        })
        out.push({
          key: `${entry.audience}:${entry.playId}`,
          allowed: decision.allowed,
          displayState: decision.displayState,
        })
      }
      return out
    }
    const ruleOffBefore = await decide('observed')
    const ruleOn = await decide('enforced')
    const dormantPlan = new Set(
      entries
        .filter((e: PlannedEntry) => e.state === 'adormeceria')
        .map((e) => `${e.audience}:${e.playId}`),
    )
    const dormantOn = ruleOn.filter((d) => !d.allowed)
    const activation = {
      readyBefore,
      dormantInPlan: dormantPlan.size,
      dormantWithRuleOn: dormantOn.length,
      sameAsPlan:
        dormantOn.length === dormantPlan.size &&
        dormantOn.every((d) => dormantPlan.has(d.key) && d.displayState === 'dormant'),
      playableWithRuleOff: ruleOffBefore.filter((d) => d.allowed).length,
      visibleGames: visible.length,
    }

    // Voltar atrás: um lote (tira o recibo e confere de novo) e a virada (regra observada).
    const lastBatch = plan.batches.at(-1)!.index
    const receiptBefore = await ledger.read(plan.sha256, lastBatch)
    const receiptDiscarded = await ledger.discard(plan.sha256, lastBatch)
    const readyAfterDiscard = hostingRuleActivationReadiness(
      plan,
      await ledger.list(plan.sha256),
      now,
    ).ready
    const recheck = await apply(lastBatch)
    const ruleOffAfter = await decide('observed')
    const rollback = {
      receiptDiscarded,
      readyAfterDiscard,
      sameReceiptAfterRecheck:
        recheck.applied &&
        !recheck.alreadyApplied &&
        recheck.receipt.sha256 === receiptBefore?.sha256,
      ruleOffEqualsBefore: JSON.stringify(ruleOffAfter) === JSON.stringify(ruleOffBefore),
    }

    // O dono de um jogo muda depois do plano (conta do post diverge do registro): `PLAN_STALE`.
    const staleBatch = plan.batches.find((b) =>
      b.entries.some((e) => e.playId === fixture.staleGame.playId),
    )!.index
    await admin`update hub.threads set author_account_id = ${fixture.staleGame.divergentAccountId}
      where play_id = ${fixture.staleGame.playId}`
    const staleResult = await apply(staleBatch)
    const readyAfterStale = hostingRuleActivationReadiness(
      plan,
      await ledger.list(plan.sha256),
      now,
    ).ready
    const newPlan = await planHostingRuleMigration(await previewFromDatabases({ ...conn, now }), {
      batchSize,
    })
    await admin`update hub.threads set author_account_id = ${fixture.staleGame.originalAccountId}
      where play_id = ${fixture.staleGame.playId}`
    const afterRevert = await apply(staleBatch)
    const stale = {
      code: staleResult.applied ? 'APPLIED' : staleResult.code,
      changedGames:
        !staleResult.applied && staleResult.code === 'PLAN_STALE' ? staleResult.changed.length : 0,
      readyAfterStale,
      newPlanDiffers: newPlan.sha256 !== plan.sha256,
      newPlanOrphans: newPlan.classes.orfao,
      appliesAfterRevert: afterRevert.applied,
    }

    const after = await databasePhoto(admin)
    const publicationsAfter = await publicationsPhoto(admin)
    const mismatched = Object.keys({ ...before.tables, ...after.tables }).filter(
      (name) => JSON.stringify(before.tables[name]) !== JSON.stringify(after.tables[name]),
    )
    return {
      version: 1,
      generatedAt: now.toISOString(),
      fixture: {
        games: fixture.games,
        accounts: fixture.accounts,
        core: fixture.core,
        volume: fixture.volume,
      },
      plan: {
        sha256: plan.sha256,
        previewSha256: plan.previewSha256,
        batchSize,
        batches: plan.batches.length,
        totals: plan.totals,
        classes: plan.classes,
        sameHashOnReplan: replan.sha256 === plan.sha256,
      },
      firstRun: { batches: firstRun, interruptedAtBatch: interruptAt },
      restart,
      secondPass,
      locks,
      concurrentWrites,
      outbox: {
        tables: outboxBefore.tables,
        rowsBefore: outboxBefore.rows,
        rowsAfter: outboxAfter.rows,
      },
      activation,
      rollback,
      stale,
      equality: {
        tables: Object.keys(before.tables).length,
        before: before.sha256,
        after: after.sha256,
        equal: before.sha256 === after.sha256 && mismatched.length === 0,
        mismatched,
        publications: {
          before: publicationsBefore.publicationsSha256,
          after: publicationsAfter.publicationsSha256,
          games: publicationsAfter.games,
        },
        purchases: {
          before: publicationsBefore.purchasesSha256,
          after: publicationsAfter.purchasesSha256,
          rows: publicationsAfter.purchases,
        },
      },
      totalMs: round(performance.now() - started),
    }
  } finally {
    await Promise.allSettled([
      closeConn(),
      admin.end({ timeout: 5 }),
      observer.end({ timeout: 5 }),
      writer.end({ timeout: 5 }),
    ])
  }
}

/** O recibo do ensaio em Markdown (sem credencial; os ids são sintéticos). */
export function rehearsalMarkdown(report: RehearsalReport): string {
  const r = report
  const yes = (value: boolean) => (value ? 'sim' : 'NÃO')
  const durations = r.firstRun.batches.map((b) => b.ms)
  return [
    `# Ensaio da virada da regra de hospedagem (${r.generatedAt})`,
    '',
    `- Cópia: ${r.fixture.games} jogos em ${r.fixture.accounts} contas (núcleo ${r.fixture.core}, volume ${r.fixture.volume}).`,
    `- Plano \`${r.plan.sha256}\` (prévia \`${r.plan.previewSha256}\`), ${r.plan.batches} lotes de ${r.plan.batchSize}; replanejar dá o mesmo hash: ${yes(r.plan.sameHashOnReplan)}.`,
    `- Classes: ${JSON.stringify(r.plan.classes)}; estados: ${JSON.stringify(r.plan.totals)}.`,
    `- Primeira passagem: ${r.firstRun.batches.length} lotes conferidos (${Math.min(...durations)} a ${Math.max(...durations)} ms por lote) e interrompida no lote ${r.firstRun.interruptedAtBatch}, sem recibo dele.`,
    `- Recomeço: ${r.restart.applied} conferidos, ${r.restart.alreadyApplied} já conferidos (relidos), ${r.restart.ms} ms.`,
    `- Segunda passagem: ${r.secondPass.alreadyApplied} já conferidos, mesmos recibos: ${yes(r.secondPass.sameReceipts)} (${r.secondPass.ms} ms).`,
    `- Travas das conexões da virada: até ${r.locks.maxRelationLocksHeld} de leitura (AccessShareLock), ${r.locks.maxStrongLocks} mais fortes; sessões esperando trava: ${r.locks.maxSessionsWaiting} (${r.locks.samples} amostras).`,
    `- Escritas do Mural ao mesmo tempo: ${r.concurrentWrites.count}, p50 ${r.concurrentWrites.p50Ms} ms, p99 ${r.concurrentWrites.p99Ms} ms, máx. ${r.concurrentWrites.maxMs} ms.`,
    `- Outboxes (${r.outbox.tables} tabelas): ${r.outbox.rowsBefore} linhas antes, ${r.outbox.rowsAfter} depois.`,
    `- Virada: ${r.activation.dormantWithRuleOn} adormecidos com a regra ligada, ${r.activation.dormantInPlan} no plano, iguais: ${yes(r.activation.sameAsPlan)}; desligada, ${r.activation.playableWithRuleOff} de ${r.activation.visibleGames} jogáveis.`,
    `- Voltar atrás: recibo tirado ${yes(r.rollback.receiptDiscarded)}, virada bloqueada sem ele ${yes(!r.rollback.readyAfterDiscard)}, mesmo recibo ao conferir de novo ${yes(r.rollback.sameReceiptAfterRecheck)}, regra desligada igual ao antes ${yes(r.rollback.ruleOffEqualsBefore)}.`,
    `- Plano vencido: ${r.stale.code} (${r.stale.changedGames} jogo), virada bloqueada ${yes(!r.stale.readyAfterStale)}, plano novo com outro hash ${yes(r.stale.newPlanDiffers)} (${r.stale.newPlanOrphans} órfãos), volta a conferir depois de desfeito ${yes(r.stale.appliesAfterRevert)}.`,
    `- Fotos de ${r.equality.tables} tabelas (hub e members) antes e depois iguais: ${yes(r.equality.equal)} (\`${r.equality.before}\`).`,
    `- Jogos, endereços e capas (${r.equality.publications.games}): \`${r.equality.publications.before}\` = \`${r.equality.publications.after}\`; compras (${r.equality.purchases.rows}): \`${r.equality.purchases.before}\` = \`${r.equality.purchases.after}\`.`,
    `- Duração total: ${r.totalMs} ms.`,
    '',
  ].join('\n')
}

/** O que o ensaio precisa ter provado; vazio = passou. */
export function rehearsalFailures(r: RehearsalReport): string[] {
  const checks: [boolean, string][] = [
    [r.plan.sameHashOnReplan, 'replanejar mudou o hash'],
    [
      r.restart.alreadyApplied === r.firstRun.batches.length,
      'o recomeço não reconheceu os lotes já conferidos',
    ],
    [
      r.restart.applied === r.plan.batches - r.firstRun.batches.length,
      'o recomeço não conferiu o resto',
    ],
    [
      r.secondPass.alreadyApplied === r.plan.batches && r.secondPass.sameReceipts,
      'a segunda passagem não foi idempotente',
    ],
    [r.locks.maxStrongLocks === 0, 'a virada tomou trava mais forte que leitura'],
    [r.locks.maxSessionsWaiting === 0, 'alguma sessão esperou trava durante a conferência'],
    [r.concurrentWrites.count > 0, 'nenhuma escrita do Mural rodou durante a conferência'],
    [r.outbox.rowsAfter === r.outbox.rowsBefore, 'alguma outbox mudou'],
    [r.activation.readyBefore, 'a virada não ficou liberada com todos os lotes conferidos'],
    [
      r.activation.sameAsPlan && r.activation.dormantInPlan > 0,
      'os adormecidos da virada diferem do plano',
    ],
    [
      r.activation.playableWithRuleOff === r.activation.visibleGames,
      'com a regra desligada algum jogo não abriu',
    ],
    [
      r.rollback.receiptDiscarded && !r.rollback.readyAfterDiscard,
      'voltar atrás um lote não bloqueou a virada',
    ],
    [
      r.rollback.sameReceiptAfterRecheck && r.rollback.ruleOffEqualsBefore,
      'voltar atrás não restaurou o mesmo estado',
    ],
    [
      r.stale.code === 'PLAN_STALE' && r.stale.changedGames === 1,
      'o plano vencido não foi recusado',
    ],
    [!r.stale.readyAfterStale && r.stale.newPlanDiffers, 'o plano vencido não exigiu plano novo'],
    [r.stale.appliesAfterRevert, 'o lote não voltou a conferir depois de desfeita a mudança'],
    [r.equality.equal, `as fotos diferem: ${r.equality.mismatched.join(', ')}`],
    [
      r.equality.publications.before === r.equality.publications.after,
      'jogos, endereços ou capas mudaram',
    ],
    [r.equality.purchases.before === r.equality.purchases.after, 'as compras mudaram'],
  ]
  return checks.filter(([ok]) => !ok).map(([, message]) => message)
}
