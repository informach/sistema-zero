import {
  AGE_BANDS,
  type AgeBand,
  type BandCelebrationSource,
  type EffectiveAgeBandSource,
} from '@sistemazero/core/age-bands'
import { SCHOOL_CLASS_AGE_BANDS, type SchoolClassAgeBand } from '@sistemazero/core/institutions'
import { sql } from 'drizzle-orm'
import { check, date, index, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const list = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(','))

/**
 * Trilhas por faixa (T4): o retrato da faixa de cada criança (o perfil Kids). A faixa efetiva vem
 * do Auth (a idade) e do serviço das escolas (a turma vigente e o piso), composta pela regra do core.
 * O piso guardado aqui não se perde quando a escola esquece a matrícula encerrada (90 dias). Os
 * adultos não têm linha: são sempre Realizador. Apagado com a criança (`learner-removal-coverage`).
 */
export const learnerBandSnapshots = pgSchema('members').table(
  'learner_band_snapshots',
  {
    profileId: uuid('profile_id').primaryKey(),
    band: text('band').$type<AgeBand>(),
    source: text('source').$type<EffectiveAgeBandSource>().notNull(),
    /**
     * A faixa pela IDADE (a data de nascimento, lida no Auth), mesmo quando vale a da turma ou o
     * piso. Decide, em casa, o Zappy (`ai`) e o padrão do ranking (decisão de 07/12/2026, proteção do
     * menor); nula sem data de nascimento (ou no retrato de antes dela, até a próxima leitura). Com
     * origem `age`, é a própria faixa.
     */
    ageBand: text('age_band').$type<AgeBand>(),
    classFloorBand: text('class_floor_band').$type<SchoolClassAgeBand>(),
    activeInstitutionId: uuid('active_institution_id'),
    activeClassId: uuid('active_class_id'),
    activeClassBand: text('active_class_band').$type<SchoolClassAgeBand>(),
    activeClassEndsOn: date('active_class_ends_on', { mode: 'string' }),
    celebratedBand: text('celebrated_band').$type<AgeBand>(),
    /**
     * A última faixa nova celebrada (G2): quando e por quê. Nulos enquanto só houve a faixa de
     * chegada (chegar à plataforma, ou ganhar a data de nascimento, não é faixa nova). `age` = o
     * aniversário (com o presente de moedas); `class`/`class-floor` = a turma (sem presente).
     */
    celebratedAt: timestamp('celebrated_at', { withTimezone: true }),
    celebratedSource: text('celebrated_source').$type<BandCelebrationSource>(),
    computedOn: date('computed_on', { mode: 'string' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('learner_band_snapshots_computed_idx').on(t.computedOn),
    check(
      'learner_band_snapshots_band_check',
      sql`${t.band} is null or ${t.band} in (${list(AGE_BANDS)})`,
    ),
    check(
      'learner_band_snapshots_age_band_check',
      sql`${t.ageBand} is null or ${t.ageBand} in (${list(AGE_BANDS)})`,
    ),
    // Com origem `age`, a faixa efetiva É a da idade. A nula passa: é o lado fechado (sem Zappy pela
    // faixa e fora do ranking), e o members de antes da coluna (na troca ou na volta de versão) grava
    // o retrato sem ela.
    check(
      'learner_band_snapshots_age_source_check',
      sql`${t.source} <> 'age' or ${t.ageBand} is null or ${t.ageBand} = ${t.band}`,
    ),
    check(
      'learner_band_snapshots_source_check',
      sql`(${t.source} = 'none') = (${t.band} is null) and ${t.source} in ('age','class','class-floor','none')`,
    ),
    check(
      'learner_band_snapshots_class_bands_check',
      sql`(${t.classFloorBand} is null or ${t.classFloorBand} in (${list(SCHOOL_CLASS_AGE_BANDS)})) and (${t.activeClassBand} is null or ${t.activeClassBand} in (${list(SCHOOL_CLASS_AGE_BANDS)}))`,
    ),
    check(
      'learner_band_snapshots_celebrated_check',
      sql`${t.celebratedBand} is null or ${t.celebratedBand} in (${list(AGE_BANDS)})`,
    ),
    check(
      'learner_band_snapshots_celebration_check',
      sql`(${t.celebratedAt} is null) = (${t.celebratedSource} is null) and (${t.celebratedSource} is null or (${t.celebratedSource} in ('age','class','class-floor') and ${t.celebratedBand} is not null))`,
    ),
    // A turma vigente vem inteira ou não vem; a faixa da turma só com a turma vigente.
    check(
      'learner_band_snapshots_active_class_check',
      sql`(${t.activeClassId} is null) = (${t.activeInstitutionId} is null) and (${t.activeClassId} is null) = (${t.activeClassBand} is null) and (${t.activeClassId} is null) = (${t.activeClassEndsOn} is null) and (${t.source} <> 'class' or ${t.activeClassId} is not null)`,
    ),
  ],
)
