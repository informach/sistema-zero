import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CreatorToolPreference } from '@sistemazero/core/creator-tools'
import { InvalidStateTransitionError, ValidationError } from '@sistemazero/core/errors'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import {
  learningPreferences,
  profilePreferences,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const now = new Date('2026-12-05T13:00:00.000Z'),
  oldAt = new Date('2026-12-01T10:00:00.000Z'),
  oldAdult = randomUUID(),
  oldLegacy = randomUUID()
const studio: CreatorToolPreference = {
  presetRef: { id: 'studio-cena-viva-entry', version: 1 },
  detail: 'initial',
  supports: { words: false, largeControls: true },
}
const pinta: CreatorToolPreference = {
  presetRef: { id: 'pinta-safe-entry', version: 1 },
  detail: 'expanded',
}
const adult = (accountId = randomUUID()): LearningStorageContext => ({
  kind: 'adult_account',
  accountId,
})

describe.skipIf(!accessRightsDatabaseUrl)(
  'preferências por ferramenta com migrations reais',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db,
      repository = (clock = () => now) => new DrizzleLearningPreferencesRepository(db(), clock)
    const row = async (context: LearningStorageContext) => {
      const [stored] = await db()
        .select()
        .from(learningPreferences)
        .where(
          and(
            eq(
              learningPreferences.subjectKind,
              context.kind === 'adult_account' ? 'adult_account' : 'learner_profile',
            ),
            eq(
              learningPreferences.subjectId,
              context.kind === 'adult_account'
                ? context.accountId
                : context.scope.identity.profileId,
            ),
          ),
        )
      return stored
    }
    const seedJson = async (context: LearningStorageContext, value: Record<string, unknown>) => {
      await repository().setPalette(context, 'pink')
      const stored = await row(context)
      if (!stored) throw new Error('Preferência de teste ausente.')
      await db()
        .update(learningPreferences)
        .set({ creatorToolPreferences: value })
        .where(
          and(
            eq(learningPreferences.subjectKind, stored.subjectKind),
            eq(learningPreferences.subjectId, stored.subjectId),
          ),
        )
    }

    beforeAll(async () => {
      database = await openAccessRightsDatabase(undefined, {
        beforeTag: '0314_creator_tool_preferences',
        run: async (connection) => {
          // A linha foi escrita por um cliente que só conhecia palette: a coluna ainda não existe.
          await connection.sql`insert into members.learning_preferences
          (subject_kind, subject_id, palette, updated_at)
          values ('adult_account', ${oldAdult}, 'teal', ${oldAt.toISOString()}::timestamptz)`
          await connection.sql`insert into members.profile_preferences
          (user_id, account_id, palette, updated_at)
          values (${oldLegacy}, ${oldAdult}, 'purple', ${oldAt.toISOString()}::timestamptz)`
        },
      })
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test('upgrade conserva a cor e a data, cria envelope vazio e deixa tabela legada intacta', async () => {
      const stored = await row(adult(oldAdult))
      expect(stored).toMatchObject({
        palette: 'teal',
        updatedAt: oldAt,
        creatorToolPreferences: { version: 1, tools: {} },
      })
      const [legacy] = await db()
        .select()
        .from(profilePreferences)
        .where(eq(profilePreferences.userId, oldLegacy))
      expect(legacy).toMatchObject({ accountId: oldAdult, palette: 'purple', updatedAt: oldAt })
      expect(await repository().getPreferences(adult(oldAdult))).toEqual({
        palette: 'teal',
        creatorTools: { version: 1, tools: {} },
      })
    })

    test('GET de sujeito sem preferências não materializa linha', async () => {
      const context = adult()
      expect(await repository().getPreferences(context)).toEqual({
        palette: null,
        creatorTools: { version: 1, tools: {} },
      })
      expect(await row(context)).toBeUndefined()
    })

    test('gravações concorrentes de dois tools e de palette preservam todos os campos', async () => {
      const context = adult(),
        repo = repository()
      await Promise.all([
        repo.setCreatorToolPreference(context, { tool: 'studio', preference: studio }),
        repo.setCreatorToolPreference(context, { tool: 'pinta', preference: pinta }),
        repo.setPalette(context, 'green'),
      ])
      expect(await repo.getPreferences(context)).toEqual({
        palette: 'green',
        creatorTools: { version: 1, tools: { studio, pinta } },
      })
      expect(await repo.setPalette(context, null)).toEqual({
        palette: null,
        creatorTools: { version: 1, tools: { studio, pinta } },
      })
      expect(
        await repo.setCreatorToolPreference(context, { tool: 'studio', preference: null }),
      ).toEqual({
        palette: null,
        creatorTools: { version: 1, tools: { pinta } },
      })
      expect((await row(context))?.creatorToolPreferences).toEqual({ version: 1, tools: { pinta } })
    })

    test('patch conserva campos futuros no envelope, nos irmãos e dentro da própria ferramenta', async () => {
      const context = adult(),
        futureTool = { implementation: 9, custom: [1, 2] },
        raw = {
          version: 1,
          futureEnvelope: { enabled: true },
          tools: {
            futura: futureTool,
            pinta,
            studio: {
              ...studio,
              futureTool: 'keep',
              presetRef: { ...studio.presetRef, futurePreset: 17 },
              supports: { ...studio.supports, futureSupport: 'keep' },
            },
          },
        }
      await seedJson(context, raw)
      expect(await repository().setPalette(context, 'blue')).toEqual({
        palette: 'blue',
        creatorTools: { version: 1, tools: { studio, pinta } },
      })
      expect((await row(context))?.creatorToolPreferences).toEqual(raw)
      const changed: CreatorToolPreference = {
        presetRef: { id: 'studio-safe-entry', version: 2 },
        detail: 'expanded',
        supports: { narration: false },
      }
      expect(
        await repository().setCreatorToolPreference(context, {
          tool: 'studio',
          preference: changed,
        }),
      ).toEqual({
        palette: 'blue',
        creatorTools: { version: 1, tools: { studio: changed, pinta } },
      })
      expect((await row(context))?.creatorToolPreferences).toEqual({
        ...raw,
        tools: {
          futura: futureTool,
          pinta,
          studio: {
            ...changed,
            futureTool: 'keep',
            presetRef: { ...changed.presetRef, futurePreset: 17 },
            supports: { narration: false, futureSupport: 'keep' },
          },
        },
      })
      const withoutSupports = { presetRef: changed.presetRef, detail: changed.detail }
      const resetSupports = await repository().setCreatorToolPreference(context, {
        tool: 'studio',
        preference: withoutSupports,
      })
      // Apoios conhecidos omitidos voltam ao padrão; apoio futuro não some do armazenamento.
      expect(resetSupports.creatorTools.tools.studio).toEqual({ ...withoutSupports, supports: {} })
      expect((await row(context))?.creatorToolPreferences).toMatchObject({
        tools: { studio: { supports: { futureSupport: 'keep' } } },
      })
      await repository().setCreatorToolPreference(context, { tool: 'studio', preference: null })
      expect((await row(context))?.creatorToolPreferences).toEqual({
        ...raw,
        tools: { futura: futureTool, pinta },
      })
    })

    test('versão futura é lida com fallback e não pode ser rebaixada por escrita ou remoção', async () => {
      const context = adult(),
        raw = { version: 2, tools: { studio }, future: ['keep'] }
      await seedJson(context, raw)
      const before = await row(context)
      expect(await repository().getPreferences(context)).toEqual({
        palette: 'pink',
        creatorTools: { version: 1, tools: {} },
      })
      for (const preference of [studio, null])
        await expect(
          repository(() => new Date(now.getTime() + 1)).setCreatorToolPreference(context, {
            tool: 'studio',
            preference,
          }),
        ).rejects.toBeInstanceOf(InvalidStateTransitionError)
      expect(await row(context)).toEqual(before)
      expect((await row(context))?.creatorToolPreferences).toEqual(raw)
      // O cliente antigo ainda pode trocar a cor, sem regravar o envelope que não compreende.
      expect((await repository().setPalette(context, 'orange')).palette).toBe('orange')
      expect((await row(context))?.creatorToolPreferences).toEqual(raw)
    })

    test('formato inválido não é apagado nem reparado cegamente; irmãos válidos ainda são lidos', async () => {
      const context = adult()
      await seedJson(context, { version: 1, tools: { studio: { detail: 'bad' }, pinta } })
      expect((await repository().getPreferences(context)).creatorTools).toEqual({
        version: 1,
        tools: { pinta },
      })
      await seedJson(context, { version: 1, tools: ['future'], keep: true })
      await expect(
        repository().setCreatorToolPreference(context, { tool: 'studio', preference: studio }),
      ).rejects.toBeInstanceOf(InvalidStateTransitionError)
      expect((await row(context))?.creatorToolPreferences).toEqual({
        version: 1,
        tools: ['future'],
        keep: true,
      })
      await expect(
        repository().setCreatorToolPreference(context, {
          tool: 'studio',
          preference: { ...studio, supports: { narration: 'true' } },
        } as never),
      ).rejects.toBeInstanceOf(ValidationError)
    })

    test('plataforma, cor e editor atualizam de forma concorrente sem perder namespaces', async () => {
      const context = adult(),
        repo = repository()
      await repo.setPalette(context, 'pink')
      await Promise.all([
        repo.setPlatformPreference(context, {
          platform: { version: 1, trackView: 'list', ranking: true },
        }),
        repo.setCreatorToolPreference(context, { tool: 'studio', preference: studio }),
        repo.setPalette(context, 'teal'),
      ])
      expect(await repo.getPreferences(context)).toMatchObject({
        palette: 'teal',
        creatorTools: { tools: { studio } },
        platform: { version: 1, trackView: 'list', ranking: true },
      })
      await repo.setPlatformPreference(context, { platform: null })
      expect((await repo.getPreferences(context)).platform).toBeUndefined()
      expect((await repo.getPreferences(context)).creatorTools.tools.studio).toEqual(studio)
    })
    test('duas preferências da plataforma não apagam uma à outra ao salvar em paralelo', async () => {
      const context = adult(),
        repo = repository()
      await repo.setPlatformPreference(context, {
        platform: { version: 1, largeControls: true, goal: 'explore' },
      })
      await Promise.all([
        repo.setPlatformPreference(context, { platform: { version: 1, trackView: 'list' } }),
        repo.setPlatformPreference(context, { platform: { version: 1, reducedMotion: true } }),
        repo.setPlatformPreference(context, {
          platform: { version: 1, age25NoticeDismissed: true },
        }),
      ])
      expect((await repo.getPreferences(context)).platform).toEqual({
        version: 1,
        largeControls: true,
        goal: 'explore',
        trackView: 'list',
        reducedMotion: true,
        age25NoticeDismissed: true,
      })
      await repo.setPlatformPreference(context, { platform: { version: 1, largeControls: false } })
      expect((await repo.getPreferences(context)).platform?.largeControls).toBe(false)
      expect((await repo.getPreferences(context)).platform?.reducedMotion).toBe(true)
    })
    test('patch da plataforma conserva campos futuros e recusa downgrade', async () => {
      const context = adult(),
        repo = repository()
      await seedJson(context, {
        version: 1,
        tools: {},
        keep: 'root',
        platform: { version: 1, trackView: 'path', future: 'keep' },
      })
      await repo.setPlatformPreference(context, { platform: { version: 1, reducedMotion: true } })
      expect((await row(context))?.creatorToolPreferences).toEqual({
        version: 1,
        tools: {},
        keep: 'root',
        platform: { version: 1, trackView: 'path', reducedMotion: true, future: 'keep' },
      })
      await seedJson(context, { version: 1, tools: {}, platform: { version: 2, future: 'keep' } })
      await expect(
        repo.setPlatformPreference(context, { platform: { version: 1 } }),
      ).rejects.toBeInstanceOf(InvalidStateTransitionError)
      expect((await row(context))?.creatorToolPreferences).toEqual({
        version: 1,
        tools: {},
        platform: { version: 2, future: 'keep' },
      })
    })

    test('sessão escolar usa o perfil comprovado e não invade adulto de mesmo UUID nem outro aluno', async () => {
      const fixture = schoolExecutionRequestFixture(),
        request = createSchoolLearningExecutionRequest(fixture.options),
        context = await request.storage.resolve(),
        repo = repository(fixture.options.clock),
        shadow = adult(fixture.profileId),
        other = await createSchoolLearningExecutionRequest(
          schoolExecutionRequestFixture().options,
        ).storage.resolve()
      await repo.setCreatorToolPreference(context, { tool: 'studio', preference: studio })
      await repo.setCreatorToolPreference(shadow, { tool: 'pinta', preference: pinta })
      expect((await repo.getPreferences(context)).creatorTools).toEqual({
        version: 1,
        tools: { studio },
      })
      expect((await repo.getPreferences(shadow)).creatorTools).toEqual({
        version: 1,
        tools: { pinta },
      })
      expect((await repo.getPreferences(other)).creatorTools).toEqual({ version: 1, tools: {} })
      fixture.advance(2000)
      await expect(
        repo.setCreatorToolPreference(context, { tool: 'studio', preference: null }),
      ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
      expect((await row(context))?.creatorToolPreferences).toEqual({
        version: 1,
        tools: { studio },
      })
    })
  },
)
