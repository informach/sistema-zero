import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  INSTITUTION_GRADES,
  SCHOOL_CLASS_AGE_BANDS,
  suggestedSchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { ProfileClassBandsService } from '../../src/application/profile-class-bands.service'
import { InstitutionValidationError } from '../../src/domain/institution'
import type {
  ActiveClassRow,
  EndedClassBandRow,
  ProfileClassBandsReader,
} from '../../src/domain/school-age-bands'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

const TOKEN = 'token-interno-de-teste-123'
const ESCOLA = '55555555-5555-4555-8555-000000000001'
const TURMA = '66666666-6666-4666-8666-000000000001'
const ANA = '77777777-7777-4777-8777-000000000001'
const BIA = '77777777-7777-4777-8777-000000000002'
const CAIO = '77777777-7777-4777-8777-000000000003'

/** O leitor falso: guarda o dia pedido e devolve as linhas semeadas. */
function reader(active: ActiveClassRow[], ended: EndedClassBandRow[]) {
  const asked: Array<{ ids: readonly string[]; today: string }> = []
  const port: ProfileClassBandsReader = {
    async activeClasses(ids, today) {
      asked.push({ ids, today })
      return active.filter((row) => ids.includes(row.profileId))
    },
    async lastEndedClassBands(ids, today) {
      asked.push({ ids, today })
      return ended.filter((row) => ids.includes(row.profileId))
    },
  }
  return { port, asked }
}

const ATIVA: ActiveClassRow = {
  profileId: ANA,
  institutionId: ESCOLA,
  classId: TURMA,
  ageBand: 'explorador',
  endsOn: '2026-12-15',
}

describe('a faixa da turma de cada perfil (trilhas por faixa, T3)', () => {
  test('na ordem pedida, sem repetir, em minúsculas e com o dia de São Paulo', async () => {
    const { port, asked } = reader(
      [ATIVA],
      [
        { profileId: ANA, ageBand: 'faisca' },
        { profileId: BIA, ageBand: 'construtor' },
      ],
    )
    // 01h de 11/06 em UTC ainda é 10/06 em São Paulo.
    const service = new ProfileClassBandsService(port, () => new Date('2026-06-11T01:00:00Z'))
    const result = await service.execute({ profileIds: [CAIO, BIA, ANA.toUpperCase(), CAIO] })
    expect(result).toEqual({
      bands: [
        { profileId: CAIO, activeClass: null, lastEndedClassBand: null },
        { profileId: BIA, activeClass: null, lastEndedClassBand: 'construtor' },
        {
          profileId: ANA,
          activeClass: {
            institutionId: ESCOLA,
            classId: TURMA,
            ageBand: 'explorador',
            endsOn: '2026-12-15',
          },
          lastEndedClassBand: 'faisca',
        },
      ],
    })
    expect(asked).toEqual([
      { ids: [CAIO, BIA, ANA], today: '2026-06-10' },
      { ids: [CAIO, BIA, ANA], today: '2026-06-10' },
    ])
  })

  test('o pedido torto é recusado antes de ler', async () => {
    const { port, asked } = reader([], [])
    const service = new ProfileClassBandsService(port)
    for (const bad of [
      undefined,
      { profileIds: [] },
      { profileIds: Array.from({ length: 101 }, () => crypto.randomUUID()) },
      { profileIds: [ANA], extra: true },
      { profileIds: ['nao-e-uuid'] },
    ])
      await expect(service.execute(bad)).rejects.toBeInstanceOf(InstitutionValidationError)
    expect(asked).toEqual([])
  })

  test('a migração preenche as turmas antigas com a mesma régua do core', () => {
    const migration = readFileSync(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0036_lush_roxanne_simpson.sql',
      ),
      'utf8',
    )
    const mapped = new Map(
      [...migration.matchAll(/WHEN '(\w+)' THEN '(\w+)'/g)].map((m) => [m[1], m[2]]),
    )
    const fallback = migration.match(/ELSE '(\w+)'/)?.[1]
    for (const grade of INSTITUTION_GRADES)
      expect({ grade, band: mapped.get(grade) ?? fallback }).toEqual({
        grade,
        band: suggestedSchoolClassAgeBand(grade),
      })
    expect(migration).toContain(`in ('${SCHOOL_CLASS_AGE_BANDS.join("','")}')`)
  })
})

describe('POST /institutions/internal/profile-class-bands', () => {
  function montar() {
    const staff = new InMemoryStaffRepository()
    const store = new InMemoryInvitationStore(staff)
    const gateway = new FakeInstitutionsGateway()
    const { port } = reader([ATIVA], [])
    return createServer({
      logger: silentLogger,
      service: new InstitutionAdminService(staff),
      people: new InstitutionPeopleService({
        identity: inMemoryIdentity(store, gateway),
        tenant: (id) => store.tenant(id),
        lookup: store,
        gateway,
        communityUrl: null,
        logger: silentLogger,
      }),
      enrollments: inMemoryEnrollments(staff, store, gateway).service,
      profileClassBands: new ProfileClassBandsService(port),
      requireAdminEnabled: true,
      internalToken: TOKEN,
      readiness: async () => {},
    })
  }
  const MEMBERS = {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-consumer-id': 'members',
  }
  const post = (
    server: ReturnType<typeof montar>,
    headers: Record<string, string>,
    body: unknown,
  ) =>
    server.handle(
      new Request('http://institutions.local/institutions/internal/profile-class-bands', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      }),
    )

  test('só o members com o token, sem identidade de pessoa, e sem cache', async () => {
    const server = montar()
    const body = { profileIds: [ANA] }
    const { 'x-internal-token': _, ...semToken } = MEMBERS
    expect((await post(server, semToken, body)).status).toBe(401)
    expect((await post(server, { ...MEMBERS, 'x-internal-token': 'errado' }, body)).status).toBe(
      401,
    )
    expect((await post(server, { ...MEMBERS, 'x-consumer-id': 'hub' }, body)).status).toBe(403)
    expect((await post(server, { ...MEMBERS, 'x-auth-user-id': ANA }, body)).status).toBe(403)
    expect((await post(server, MEMBERS, { profileIds: [] })).status).toBe(400)
    const ok = await post(server, MEMBERS, body)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({
      bands: [
        {
          profileId: ANA,
          activeClass: {
            institutionId: ESCOLA,
            classId: TURMA,
            ageBand: 'explorador',
            endsOn: '2026-12-15',
          },
          lastEndedClassBand: null,
        },
      ],
    })
  })
})
