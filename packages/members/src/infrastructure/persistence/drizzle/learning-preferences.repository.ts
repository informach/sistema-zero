import {
  type CreatorToolPreferencePatch,
  CreatorToolPreferencePatchSchema,
  readCreatorToolPreferences,
  withCreatorToolPreference,
} from '@sistemazero/core/creator-tools'
import { InvalidStateTransitionError, ValidationError } from '@sistemazero/core/errors'
import {
  KIDS_PLATFORM_PREFERENCE_KEYS,
  type KidsPlatformPreferencePatch,
  KidsPlatformPreferencePatchSchema,
  readKidsPlatformPreferences,
} from '@sistemazero/core/kids-platform'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { isPalette, type PalettePreference, readPalette } from '@sistemazero/core/palette'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { LearningPreferencesRepository } from '../../../domain/ports/learning-preferences-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningPreferences } from './schema'

function key(identity: LearningStorageIdentity) {
  return {
    subjectKind: identity.kind,
    subjectId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
  }
}

const fields = {
  palette: learningPreferences.palette,
  creatorTools: learningPreferences.creatorToolPreferences,
}
function view(row?: { palette: unknown; creatorTools: unknown }) {
  const platform = readKidsPlatformPreferences(row?.creatorTools)
  return {
    ...(platform ? { platform } : {}),
    palette: readPalette(row?.palette),
    creatorTools: readCreatorToolPreferences(row?.creatorTools),
  }
}
function objectOrEmpty(value: SQL): SQL {
  return sql`case when jsonb_typeof(${value}) = 'object' then ${value} else '{}'::jsonb end`
}

/**
 * O PUT substitui os campos conhecidos de UMA ferramenta. Preserva os demais tools e também
 * campos futuros no envelope, no item, no preset e nos apoios. Não há read/modify/write em JS.
 */
function patchedTools({ tool, preference }: CreatorToolPreferencePatch): SQL {
  const stored = learningPreferences.creatorToolPreferences,
    tools = sql`${stored}->'tools'`
  if (preference === null) return sql`(${tools}) - ${tool}::text`
  const item = objectOrEmpty(sql`(${tools})->${tool}::text`),
    preset = objectOrEmpty(sql`(${item})->'presetRef'`),
    supports = objectOrEmpty(sql`(${item})->'supports'`),
    nextPreset = sql`((${preset}) - array['id','version']::text[]) || ${JSON.stringify(preference.presetRef)}::jsonb`,
    nextSupports = sql`((${supports}) - array['words','narration','largeControls','reducedMotion']::text[]) || ${JSON.stringify(preference.supports ?? {})}::jsonb`,
    nextItem = sql`((${item}) - array['presetRef','detail','supports']::text[])
      || jsonb_build_object('presetRef', ${nextPreset}, 'detail', ${preference.detail}::text)
      || case when (${nextSupports}) = '{}'::jsonb then '{}'::jsonb
        else jsonb_build_object('supports', ${nextSupports}) end`
  return sql`jsonb_set(${tools}, array[${tool}]::text[], ${nextItem}, true)`
}

/** Subject namespace is part of the key; no origin/account-based fallback or data-copy adapter. */
export class DrizzleLearningPreferencesRepository implements LearningPreferencesRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async getPreferences(context: LearningStorageContext) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      const subject = key(identity)
      await budget()
      const [row] = await tx
        .select(fields)
        .from(learningPreferences)
        .where(
          and(
            eq(learningPreferences.subjectKind, subject.subjectKind),
            eq(learningPreferences.subjectId, subject.subjectId),
          ),
        )
        .limit(1)
      return view(row)
    })
  }
  async getPalette(context: LearningStorageContext) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const subject = key(identity)
      const [row] = await tx
        .select({ palette: learningPreferences.palette })
        .from(learningPreferences)
        .where(
          and(
            eq(learningPreferences.subjectKind, subject.subjectKind),
            eq(learningPreferences.subjectId, subject.subjectId),
          ),
        )
        .limit(1)
      return readPalette(row?.palette)
    })
  }
  async setPalette(context: LearningStorageContext, palette: PalettePreference) {
    if (palette !== null && !isPalette(palette))
      throw new ValidationError('Escolha uma cor disponível.')
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        await budget()
        const [row] = await tx
          .insert(learningPreferences)
          .values({ ...key(identity), palette, updatedAt: at })
          .onConflictDoUpdate({
            target: [learningPreferences.subjectKind, learningPreferences.subjectId],
            set: { palette, updatedAt: at },
          })
          .returning(fields)
        return view(row)
      },
    )
  }
  async setPlatformPreference(context: LearningStorageContext, input: KidsPlatformPreferencePatch) {
    const { platform } = KidsPlatformPreferencePatchSchema.parse(input)
    const stored = learningPreferences.creatorToolPreferences
    const knownKeys = sql`array[${sql.join(
      KIDS_PLATFORM_PREFERENCE_KEYS.map((key) => sql`${key}`),
      sql`, `,
    )}]::text[]`
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        await budget()
        const merged =
          platform === null
            ? sql`${stored} - 'platform'`
            : sql`jsonb_set(${stored}, '{platform}',
            (coalesce(${stored}->'platform', '{}'::jsonb) - ${knownKeys})
            || ${JSON.stringify(platform)}::jsonb, true)`
        const [row] = await tx
          .insert(learningPreferences)
          .values({
            ...key(identity),
            creatorToolPreferences: { version: 1, tools: {}, ...(platform ? { platform } : {}) },
            updatedAt: at,
          })
          .onConflictDoUpdate({
            target: [learningPreferences.subjectKind, learningPreferences.subjectId],
            set: { creatorToolPreferences: merged, updatedAt: at },
            setWhere: sql`jsonb_typeof(${stored}) = 'object' and ${stored}->'version' = '1'::jsonb
          and (not (${stored} ? 'platform') or (jsonb_typeof(${stored}->'platform') = 'object' and ${stored}->'platform'->'version' = '1'::jsonb))`,
          })
          .returning(fields)
        if (!row)
          throw new InvalidStateTransitionError(
            'Estas preferências usam um formato mais novo. Reabra a plataforma para continuar.',
          )
        return view(row)
      },
    )
  }
  async setCreatorToolPreference(
    context: LearningStorageContext,
    input: CreatorToolPreferencePatch,
  ) {
    const parsed = CreatorToolPreferencePatchSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Escolha uma preferência disponível.')
    const patch = parsed.data,
      initial = withCreatorToolPreference({ version: 1, tools: {} }, patch.tool, patch.preference),
      stored = learningPreferences.creatorToolPreferences
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        await budget()
        const [row] = await tx
          .insert(learningPreferences)
          .values({
            ...key(identity),
            creatorToolPreferences: { ...initial },
            updatedAt: at,
          })
          .onConflictDoUpdate({
            target: [learningPreferences.subjectKind, learningPreferences.subjectId],
            set: {
              creatorToolPreferences: sql`jsonb_set(${stored}, '{tools}', ${patchedTools(patch)}, true)`,
              updatedAt: at,
            },
            // Um app antigo não rebaixa nem repara às cegas um envelope que não compreende.
            setWhere: sql`jsonb_typeof(${stored}) = 'object'
              and ${stored}->'version' = '1'::jsonb
              and jsonb_typeof(${stored}->'tools') = 'object'`,
          })
          .returning(fields)
        if (!row)
          throw new InvalidStateTransitionError(
            'Estas preferências usam um formato mais novo. Reabra a plataforma para continuar.',
          )
        return view(row)
      },
    )
  }
}
