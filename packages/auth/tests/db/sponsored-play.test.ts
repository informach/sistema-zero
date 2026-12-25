import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { SponsoredPlayService } from '../../src/application/sponsored-play/sponsored-play.service'
import {
  GuestCodeInvalidError,
  SponsoredGuestLimitError,
  SponsoredGuestNotFoundError,
} from '../../src/domain/sponsored-play/errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  profiles,
  sponsoredPlayGuestCodes,
  sponsoredPlayGuestSessions,
  sponsoredPlayGuests,
  users as userRows,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSponsoredPlayRepository } from '../../src/infrastructure/persistence/drizzle/sponsored-play.repository'
import { DrizzleSubjectStandingRepository } from '../../src/infrastructure/persistence/drizzle/subject-standing.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createGuestTokenIssuer } from '../../src/infrastructure/security/guest-token-issuer'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'

/**
 * Multiplayer 5.4: os convidados gratuitos no Postgres real. Só roda com `TEST_DATABASE_URL`
 * (banco descartável, com "test" no nome); sem ele, a suíte se pula.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const suite = databaseUrl ? describe : describe.skip

const failure = (promise: PromiseLike<unknown>) =>
  Promise.resolve(promise).then(
    () => null,
    (error: unknown) => error,
  )

suite('convidados gratuitos (5.4) no PostgreSQL', () => {
  let conn: DbConnection
  let repository: DrizzleSponsoredPlayRepository
  let users: DrizzleUserRepository
  let now: Date
  const notices: unknown[] = []
  let service: SponsoredPlayService

  beforeEach(() => {
    // O JWT usa o relógio real e precisão de segundos. Cada caso avança só o próprio relógio.
    now = new Date(Math.floor(Date.now() / 1000) * 1000)
  })

  async function adult() {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`responsavel-${randomUUID()}@example.test`),
      passwordHash: 'nao-e-senha',
      firstName: 'Responsável',
      lastName: 'Teste',
      role: 'customer',
    })
    await users.create(user)
    return user.id
  }

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL é obrigatório para esta suíte')
    if (!new URL(databaseUrl).pathname.includes('test'))
      throw new Error('Use banco dedicado de teste')
    conn = createDbConnection(databaseUrl, { max: 4 })
    await conn.sql`set client_min_messages = warning`
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleSponsoredPlayRepository(conn.db)
    users = new DrizzleUserRepository(conn.db)
    service = new SponsoredPlayService({
      repository,
      tokens: createGuestTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
      }),
      clock: () => now,
      notifyMultiplayer: (notice) => notices.push(notice),
    })
  }, 60_000)
  afterAll(async () => conn?.close())

  test('o 4º convidado é recusado; apagar um devolve a vaga', async () => {
    const sponsor = await adult()
    const created = []
    for (const number of [1, 2, 3])
      created.push(
        await service.create(sponsor, { nickname: { animal: 'raposa', color: 'roxo', number } }),
      )
    expect(created.map((guest) => guest.nickname)).toEqual([
      'Raposa Roxa 1',
      'Raposa Roxa 2',
      'Raposa Roxa 3',
    ])
    const fourth = await failure(
      service.create(sponsor, { nickname: { animal: 'panda', color: 'azul', number: 4 } }),
    )
    expect(fourth).toBeInstanceOf(SponsoredGuestLimitError)
    // Corrida: dois pedidos ao mesmo tempo com uma vaga só, um vence.
    await service.remove(sponsor, created[0]?.id as string)
    const race = await Promise.all(
      [5, 6].map((number) =>
        failure(service.create(sponsor, { nickname: { animal: 'gato', color: 'verde', number } })),
      ),
    )
    expect(race.filter((error) => error === null)).toHaveLength(1)
    expect((await service.list(sponsor)).guests).toHaveLength(3)
  })

  test('código vencido, usado ou cancelado não entra; o novo cancela o anterior', async () => {
    const sponsor = await adult()
    const guest = await service.create(sponsor, {
      nickname: { animal: 'coruja', color: 'dourado', number: 9 },
    })
    const first = await service.issueCode(sponsor, guest.id)
    const second = await service.issueCode(sponsor, guest.id)
    // Cancelado: gerar outro cancela o anterior.
    expect(await failure(service.exchange(first.code))).toBeInstanceOf(GuestCodeInvalidError)
    const session = await service.exchange(second.code)
    expect(session.guest).toEqual({ id: guest.id, nickname: 'Coruja Dourada 9' })
    expect(session.expiresAt).toBe(second.expiresAt)
    expect(await service.validate(session.accessToken)).not.toBeNull()
    // Usado: o código é de uso único.
    expect(await failure(service.exchange(second.code))).toBeInstanceOf(GuestCodeInvalidError)
    // Vencido.
    const third = await service.issueCode(sponsor, guest.id)
    now = new Date(now.getTime() + 24 * 60 * 60_000 + 1)
    expect(await failure(service.exchange(third.code))).toBeInstanceOf(GuestCodeInvalidError)
    // A sessão também acabou no fim do código.
    expect(await service.validate(session.accessToken)).toBeNull()
    const [row] = await conn.db
      .select({ hash: sponsoredPlayGuestCodes.tokenHash })
      .from(sponsoredPlayGuestCodes)
      .where(eq(sponsoredPlayGuestCodes.guestId, guest.id))
      .limit(1)
    // Só o hash fica guardado.
    expect(row?.hash).not.toBe(first.code)
    expect(row?.hash).toMatch(/^[0-9a-f]{64}$/)
  })

  test('apagar revoga a sessão na hora, avisa o Multiplayer e tira a condição', async () => {
    const sponsor = await adult()
    const guest = await service.create(sponsor, {
      nickname: { animal: 'baleia', color: 'azul', number: 12 },
    })
    const session = await service.exchange((await service.issueCode(sponsor, guest.id)).code)
    const standing = new DrizzleSubjectStandingRepository(conn.db, () => now)
    const ask = { accountId: sponsor, profileId: guest.id, audience: 'guest' as const }
    expect((await standing.read(ask)).state).toBe('active')
    expect(await service.validate(session.accessToken)).not.toBeNull()
    const sessionId = JSON.parse(atob(session.accessToken.split('.')[1] as string)).guest
      .sessionId as string
    expect(
      (await service.proveSession({ accountId: sponsor, guestId: guest.id, sessionId })).valid,
    ).toBe(true)
    notices.length = 0
    await service.remove(sponsor, guest.id)
    expect(notices).toEqual([
      { accountId: null, profileIds: [guest.id], reason: 'profile_archived' },
    ])
    expect(await service.validate(session.accessToken)).toBeNull()
    expect(
      (await service.proveSession({ accountId: sponsor, guestId: guest.id, sessionId })).valid,
    ).toBe(false)
    expect((await standing.read(ask)).state).toBe('inactive')
    // Apagar de novo: o mesmo que nada existir.
    expect(await failure(service.remove(sponsor, guest.id))).toBeInstanceOf(
      SponsoredGuestNotFoundError,
    )
  })

  test('MP-15 (Passo 2): o convidado não ganha direito nenhum: nem conta, nem perfil, nem condição de criança', async () => {
    const sponsor = await adult()
    const guest = await service.create(sponsor, {
      nickname: { animal: 'gato', color: 'roxo', number: 41 },
    })
    await service.exchange((await service.issueCode(sponsor, guest.id)).code)
    // Nenhuma conta e nenhum perfil de aprendizagem com o id do convidado: nada a que a matrícula,
    // a licença ou o editor se prendam.
    expect(await conn.db.select().from(userRows).where(eq(userRows.id, guest.id))).toEqual([])
    expect(await conn.db.select().from(profiles).where(eq(profiles.id, guest.id))).toEqual([])
    const standing = new DrizzleSubjectStandingRepository(conn.db, () => now)
    // Como convidado ele vale; como criança da conta (perfil de aprendizagem), não existe.
    expect(
      (await standing.read({ accountId: sponsor, profileId: guest.id, audience: 'guest' })).state,
    ).toBe('active')
    expect(
      (await standing.read({ accountId: sponsor, profileId: guest.id, audience: 'kids' })).state,
    ).toBe('inactive')
  })

  test('MP-15 (Passo 2): a purga tira de vez só o convidado apagado, com os códigos e as sessões', async () => {
    const sponsor = await adult()
    const gone = await service.create(sponsor, {
      nickname: { animal: 'lontra', color: 'verde', number: 42 },
    })
    const alive = await service.create(sponsor, {
      nickname: { animal: 'lontra', color: 'azul', number: 43 },
    })
    await service.exchange((await service.issueCode(sponsor, gone.id)).code)
    await service.remove(sponsor, gone.id)
    const pending = await repository.deletedGuests(1000)
    expect(pending.map((row) => row.id)).toContain(gone.id)
    expect(pending.map((row) => row.id)).not.toContain(alive.id)
    // O vivo nunca sai por aqui, mesmo pedido junto.
    expect(await repository.erase([gone.id, alive.id])).toBe(1)
    for (const table of [sponsoredPlayGuestCodes, sponsoredPlayGuestSessions])
      expect(await conn.db.select().from(table).where(eq(table.guestId, gone.id))).toEqual([])
    expect(
      await conn.db.select().from(sponsoredPlayGuests).where(eq(sponsoredPlayGuests.id, gone.id)),
    ).toEqual([])
    expect((await service.list(sponsor)).guests.map((guest) => guest.id)).toEqual([alive.id])
    expect(await repository.erase([gone.id])).toBe(0)
  })

  test('responsável de outra conta não vê, não apaga nem gera código para convidado alheio', async () => {
    const owner = await adult()
    const stranger = await adult()
    const guest = await service.create(owner, {
      nickname: { animal: 'tucano', color: 'verde', number: 33 },
    })
    expect((await service.list(stranger)).guests).toEqual([])
    expect(await failure(service.remove(stranger, guest.id))).toBeInstanceOf(
      SponsoredGuestNotFoundError,
    )
    expect(await failure(service.issueCode(stranger, guest.id))).toBeInstanceOf(
      SponsoredGuestNotFoundError,
    )
    const standing = new DrizzleSubjectStandingRepository(conn.db, () => now)
    expect(
      (await standing.read({ accountId: stranger, profileId: guest.id, audience: 'guest' })).state,
    ).toBe('inactive')
    expect((await service.list(owner)).guests.map((item) => item.id)).toEqual([guest.id])
  })
})
