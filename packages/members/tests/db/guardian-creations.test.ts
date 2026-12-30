import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { guardianCreationDropKey } from '@sistemazero/core/parent-controls/guardian-creations'
import { GUARDIAN_STUDIO_REMOVED_MS } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { sql } from 'drizzle-orm'
import { learnerProfileErasureFences } from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure.schema'
import {
  DrizzleGuardianCreationDropRepository,
  DrizzleGuardianCreationsReader,
  DrizzleStudioGameMarksRepository,
} from '../../src/infrastructure/persistence/drizzle/guardian-creations.repository'
import { DrizzlePensaBoardRepository } from '../../src/infrastructure/persistence/drizzle/pensa-board.repository'
import { DrizzlePensaIdeasGuardianReader } from '../../src/infrastructure/persistence/drizzle/pensa-ideas-guardian.reader'
import { creations, studioGameMarks } from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Criações na área do responsável (members 0337) com as migrations reais: a leitura das criações
 * vivas pela fonte (aqui `legacy`), sem apagadas, sem as de outro perfil ou ferramenta; os envios
 * com os CHECKs, o teto de pendentes, o cancelamento e a cerca do perfil removido. Só roda com
 * `ACCESS_RIGHTS_TEST_DATABASE_URL` local.
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'as criações e os envios do responsável no Postgres',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const perfil = randomUUID()
    const irmao = randomUUID()
    const conta = randomUUID()
    const responsavel = randomUUID()
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 16, 12, minute))
    const db = () => database.connection.db

    async function creation(input: {
      profileId: string
      itemId: string
      tool?: 'molda' | 'studio'
      minute: number
      deleted?: boolean
    }) {
      await db()
        .insert(creations)
        .values({
          id: randomUUID(),
          userId: input.profileId,
          accountId: conta,
          audience: 'kids',
          tool: input.tool ?? 'molda',
          itemId: input.itemId,
          kind: 'model',
          name: `Criação ${input.itemId}`,
          itemUpdatedAt: at(input.minute),
          createdAt: at(input.minute),
          syncedAt: at(input.minute),
          storageRef: `creations/${input.profileId}/molda/${input.itemId}/1.json.gz`,
          deletedAt: input.deleted ? at(input.minute) : null,
          bytes: 10,
          thumb: 'data:image/png;base64,AAAA',
        })
    }

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await creation({ profileId: perfil, itemId: 'casa', minute: 1 })
      await creation({ profileId: perfil, itemId: 'carro', minute: 2 })
      await creation({ profileId: perfil, itemId: 'apagada', minute: 3, deleted: true })
      await creation({ profileId: irmao, itemId: 'do-irmao', minute: 4 })
    }, 120_000)

    afterAll(async () => {
      if (database) await database.close()
    }, 30_000)

    test('a ideia do Pensa segue a geração do perfil, inclusive na baixa', async () => {
      const profileId = randomUUID()
      const child = learningCreationContextFixture({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: conta,
        authorizerAccountId: responsavel,
        familyId: randomUUID(),
        financialOriginAccountId: conta,
        clock: () => at(1),
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
      })
      const boards = new DrizzlePensaBoardRepository(db(), () => at(1))
      const reader = new DrizzlePensaIdeasGuardianReader(db())
      const id = randomUUID()
      const document = emptyPensaBoard()
      await boards.save(child, id, { requestId: randomUUID(), baseRevision: 0, document })
      // Salvar um quadro sozinho não prova a geração do perfil no Auth.
      expect(await reader.list(profileId, 'pensa', 5)).toEqual([])
      expect(await reader.document(profileId, id)).toBeNull()
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: conta },
        authCreatedAtUTC6: child.authCreatedAtUTC6,
        acceptedAt: at(1),
      })
      expect((await reader.list(profileId, 'pensa', 5)).map((x) => x.itemId)).toEqual([id])
      expect((await reader.document(profileId, id))?.document).toEqual(document)
      expect(await reader.document(irmao, id)).toBeNull()
      expect(await reader.list(profileId, 'molda', 5)).toEqual([])
      await db().execute(
        sql`UPDATE members.pensa_boards SET subject_generation = '2026-11-01T12:00:00.123455Z' WHERE id = ${id}`,
      )
      expect(await reader.list(profileId, 'pensa', 5)).toEqual([])
      expect(await reader.document(profileId, id)).toBeNull()
    })

    for (const tool of ['studio', 'pinta', 'molda', 'pensa', 'sonora'] as const) {
      test(`${tool} compartilha uma só retirada entre responsável e criança e respeita a última fração do prazo`, async () => {
        let now = at(0).getTime()
        const clock = () => new Date(now)
        const marks = new DrizzleStudioGameMarksRepository(db(), clock, tool)
        const profileId = randomUUID()
        const input = {
          id: randomUUID(),
          profileId,
          itemId: 'ilha',
          name: 'Ilha',
          createdBy: responsavel,
          at: clock(),
        }
        const context = () =>
          learningCreationContextFixture({
            kind: 'learner_profile',
            profileId,
            creatorAccountSnapshotId: conta,
            authorizerAccountId: responsavel,
            familyId: randomUUID(),
            financialOriginAccountId: null,
            clock,
            authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
          }).storage
        await marks.rename({ ...input, id: randomUUID(), name: 'Ponte' })
        const first = await marks.removeForGuardian(input, 10)
        now += 1000
        const second = await marks.removeForChild(context(), { ...input, id: randomUUID() }, 10)
        expect(second.id).toBe(first.id)
        expect(second.createdAt).toEqual(first.createdAt)
        expect((await marks.openForChild(context())).map((row) => row.kind)).toEqual(['removed'])
        await expect(marks.rename({ ...input, id: randomUUID() })).rejects.toThrow(
          'Traga a criação de volta',
        )
        now = first.createdAt.getTime() + GUARDIAN_STUDIO_REMOVED_MS - 1
        expect(await marks.resolveForChild(context(), first.id, 'restored')).toBe('resolved')
        const next = await marks.removeForGuardian({ ...input, id: randomUUID(), at: clock() }, 10)
        now += GUARDIAN_STUDIO_REMOVED_MS
        expect(await marks.restore(profileId, input.itemId, next.createdAt, clock())).toBe(false)
        expect(await marks.resolveForChild(context(), next.id, 'restored')).toBeNull()
      })
      test(`${tool} mantém a troca de nome aberta enquanto apenas um aparelho a reserva`, async () => {
        let now = at(0).getTime()
        const clock = () => new Date(now)
        const marks = new DrizzleStudioGameMarksRepository(db(), clock, tool)
        const child = {
          kind: 'learner_profile' as const,
          profileId: randomUUID(),
          creatorAccountSnapshotId: conta,
          authorizerAccountId: responsavel,
          familyId: randomUUID(),
          financialOriginAccountId: null,
          clock,
          authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        }
        const context = () => learningCreationContextFixture(child).storage
        const id = randomUUID()
        await db().insert(studioGameMarks).values({
          id,
          profileId: child.profileId,
          tool,
          kind: 'rename',
          itemId: 'casa',
          name: 'Minha casa',
          createdBy: responsavel,
          createdAt: clock(),
        })
        const sibling = learningCreationContextFixture({
          ...child,
          profileId: randomUUID(),
        }).storage
        expect(await marks.claimRenameForChild(sibling, id)).toBeFalse()
        const otherTool = new DrizzleStudioGameMarksRepository(
          db(),
          clock,
          tool === 'studio' ? 'molda' : 'studio',
        )
        expect(await otherTool.claimRenameForChild(context(), id)).toBeFalse()
        const claim = () => marks.claimRenameForChild(context(), id)
        expect((await Promise.all([claim(), claim()])).sort()).toEqual([false, true])
        expect((await marks.openForChild(context())).map((m) => m.id)).toEqual([id])
        now += 29999
        expect(await claim()).toBeFalse()
        now++
        expect(await claim()).toBeTrue()
        expect(await marks.resolveForChild(context(), id, 'applied')).toBe('resolved')
        expect(await claim()).toBeFalse()
      })

      test(`${tool} só apaga a partir dos 30 dias e de forma idempotente`, async () => {
        let now = at(0).getTime()
        const clock = () => new Date(now)
        const marks = new DrizzleStudioGameMarksRepository(db(), clock, tool)
        const child = {
          kind: 'learner_profile' as const,
          profileId: randomUUID(),
          creatorAccountSnapshotId: conta,
          authorizerAccountId: responsavel,
          familyId: randomUUID(),
          financialOriginAccountId: null,
          clock,
          authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        }
        const context = () => learningCreationContextFixture(child).storage
        const mark = await marks.removeForChild(
          context(),
          { id: randomUUID(), itemId: 'praia', name: 'Praia' },
          10,
        )
        const other = new DrizzleStudioGameMarksRepository(
          db(),
          clock,
          tool === 'pensa' ? 'molda' : 'pensa',
        )
        expect(await other.openForChild(context())).toEqual([])
        expect(await other.resolveForChild(context(), mark.id, 'deleted')).toBeNull()
        now += GUARDIAN_STUDIO_REMOVED_MS - 1
        expect(await marks.resolveForChild(context(), mark.id, 'deleted')).toBeNull()
        expect(await marks.openForChild(context())).toHaveLength(1)
        // A criança traz de volta até o último instante; depois, só o apagar de vez.
        const volta = await marks.removeForChild(
          context(),
          { id: randomUUID(), itemId: 'volta', name: 'Volta' },
          10,
        )
        expect(await marks.resolveForChild(context(), volta.id, 'restored')).toBe('resolved')
        expect(await marks.resolveForChild(context(), volta.id, 'restored')).toBe('already')
        expect((await marks.openForChild(context())).map((row) => row.itemId)).toEqual(['praia'])
        now++
        expect(await marks.resolveForChild(context(), mark.id, 'restored')).toBeNull()
        expect(await marks.resolveForChild(context(), mark.id, 'deleted')).toBe('resolved')
        expect(await marks.resolveForChild(context(), mark.id, 'deleted')).toBe('already')
      })
    }

    test('lista só as vivas do perfil e da ferramenta; o item traz a chave', async () => {
      const reader = new DrizzleGuardianCreationsReader(db())
      const lista = await reader.list(perfil, 'molda', 60)
      expect(lista.map((row) => row.itemId)).toEqual(['carro', 'casa'])
      expect(await reader.list(perfil, 'pinta', 60)).toEqual([])
      const item = await reader.item(perfil, 'molda', 'casa')
      expect(item).toMatchObject({
        itemId: 'casa',
        partCount: 0,
        storageRef: `creations/${perfil}/molda/casa/1.json.gz`,
      })
      expect(await reader.item(perfil, 'molda', 'apagada')).toBeNull()
      expect(await reader.item(perfil, 'molda', 'do-irmao')).toBeNull()
    }, 30_000)

    test('a lista de arquivos e o download não reabrem uma criação vencida antes da limpeza', async () => {
      const profileId = randomUUID()
      await creation({ profileId, itemId: 'vencida', minute: 2 })
      const reader = new DrizzleGuardianCreationsReader(db())
      const marks = new DrizzleStudioGameMarksRepository(db(), () => new Date(), 'molda')
      const input = {
        id: randomUUID(),
        profileId,
        itemId: 'vencida',
        name: 'Modelo',
        createdBy: responsavel,
        at: new Date(Date.now() - GUARDIAN_STUDIO_REMOVED_MS - 5000),
      }
      expect(await reader.item(profileId, 'molda', input.itemId)).toBeTruthy()
      await marks.removeForGuardian(input, 10)
      expect(await reader.list(profileId, 'molda', 60)).toEqual([])
      expect(await reader.item(profileId, 'molda', input.itemId)).toBeNull()
    })
    test('envios: o CHECK da chave, o teto de pendentes e o cancelamento', async () => {
      const drops = new DrizzleGuardianCreationDropRepository(db(), () => at(10))
      const drop = (tool: 'pinta' | 'molda' = 'pinta', key?: string) => {
        const id = randomUUID()
        return {
          id,
          profileId: perfil,
          tool,
          objectKey: key ?? guardianCreationDropKey(perfil, tool, id),
          fileName: 'gato.pinta.json',
          sizeBytes: 100,
          createdAt: at(10),
          createdBy: responsavel,
        }
      }
      // A chave de outro perfil esbarra no CHECK.
      await expect(
        drops.create(drop('pinta', guardianCreationDropKey(irmao, 'pinta', randomUUID())), 10),
      ).rejects.toBeDefined()
      const primeiro = await drops.create(drop(), 2)
      await drops.create(drop('molda'), 2)
      const cheio = await drops.create(drop(), 2).then(
        () => null,
        (error: { code?: string }) => error.code,
      )
      expect(cheio).toBe('GUARDIAN_CREATION_DROPS_FULL')
      expect((await drops.pending(perfil)).map((row) => row.tool).sort()).toEqual([
        'molda',
        'pinta',
      ])
      expect(await drops.cancel(perfil, 'molda', primeiro.id, at(11))).toBeNull()
      expect(await drops.cancel(perfil, 'pinta', primeiro.id, at(11))).toEqual({
        objectKey: primeiro.objectKey,
      })
      expect(await drops.cancel(perfil, 'pinta', primeiro.id, at(12))).toBeNull()
      expect(await drops.cancel(irmao, 'pinta', primeiro.id, at(12))).toBeNull()
      const [linha] = await db().execute<{ status: string; canceled: boolean }>(
        sql`select status, canceled_at is not null as canceled from members.guardian_creation_drops where id=${primeiro.id}::uuid`,
      )
      expect(linha).toEqual({ status: 'canceled', canceled: true })
    }, 30_000)

    test('o perfil removido (cerca) não é lido nem recebe envio', async () => {
      const removido = randomUUID()
      await creation({ profileId: removido, itemId: 'sobra', minute: 5 })
      await db()
        .insert(learnerProfileErasureFences)
        .values({ profileId: removido, operationId: randomUUID(), fencedAt: at(6) })
      const reader = new DrizzleGuardianCreationsReader(db())
      const recusa = await reader.list(removido, 'molda', 60).then(
        () => null,
        (error: { code?: string }) => error.code,
      )
      expect(recusa).toBe('CONTENT_NOT_FOUND')
      const drops = new DrizzleGuardianCreationDropRepository(db(), () => at(10))
      const id = randomUUID()
      const envio = await drops
        .create(
          {
            id,
            profileId: removido,
            tool: 'pinta',
            objectKey: guardianCreationDropKey(removido, 'pinta', id),
            fileName: 'a.json',
            sizeBytes: 1,
            createdAt: at(10),
            createdBy: responsavel,
          },
          10,
        )
        .then(
          () => null,
          (error: { code?: string }) => error.code,
        )
      expect(envio).toBe('CONTENT_NOT_FOUND')
    }, 30_000)
  },
)
