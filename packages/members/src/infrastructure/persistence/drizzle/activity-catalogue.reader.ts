import {
  type ActivityBandFilter,
  type ActivityCatalogueCursor,
  ActivityCatalogueCursorSchema,
  ActivityCatalogueLibraryPageSchema,
  ActivityCataloguePageSchema,
  type ActivityCatalogueQuery,
  GuardianActivityCataloguePageSchema,
} from '@sistemazero/core/activity-attempts'
import { FAISCA_TRAILS } from '@sistemazero/core/activity-games/trilhas'
import {
  ActivitySuggestedAgesSchema,
  relatedLibraryScope,
} from '@sistemazero/core/activity-library'
import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { ValidationError } from '@sistemazero/core/errors'
import {
  coursePedagogicalClassifications,
  toLearnerPedagogicalClassifications,
} from '@sistemazero/core/learning-difficulty'
import { type SQL, sql } from 'drizzle-orm'
import { CurrentActivityLearner } from '../../../domain/activity-attempts/activity-operation-context'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type {
  ActivityCatalogueAuthority,
  ActivityCatalogueReader,
} from '../../../domain/ports/activity-catalogue.port'
import type { Database } from './db'
import { withLearningStorageRead } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { transientSqlFailure } from './transient-sql-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type LibraryRow = {
  libraryId: string
  slug: string
  title: string
  description: string
  label: string | null
  createdAt: string
}
/** O nome, o convite e a etiqueta da criança; sem eles, o nome e a descrição internos. */
const learnerLibrary = sql`l.id as "libraryId",l.slug,coalesce(l.learner->>'title',l.title) as title,
          coalesce(l.learner->>'invitation',l.description) as description,l.learner->>'label' as label`
const libraryItem = ({ label, ...library }: Omit<LibraryRow, 'createdAt'>) =>
  label ? { ...library, label } : library
type ActivityRow = {
  activityId: string
  revisionId: string
  number: number
  title: string
  publishedAt: string
  variants: { id: string; title: string; assessment?: boolean | null }[]
  compositionSlug?: string
  levels: { from: number; to: number } | null
  ageBand: string | null
  learningArea: string | null
  pedagogicalClassifications?: unknown
  suggestedAges?: unknown
  createdAt: string
}
const exact = (column: SQL) =>
  sql<string>`to_char(${column} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
const homeVariant = sql`exists(select 1 from jsonb_array_elements(r.content->'variants') v where v->>'audience'='home')`
/**
 * A revisão no ar da atividade (apelidos `a`, `r` e `w` da retirada): a vigente, não retirada e com a
 * variante de casa. As trilhas por faixa (T6) usam a mesma régua, com a biblioteca publicada.
 */
export const ACTIVITY_REVISION_ACTIVE = sql`r.id=a.current_revision_id and w.revision_id is null and ${homeVariant}`
const active = ACTIVITY_REVISION_ACTIVE

/**
 * A importação do Explorador preserva as revisões anteriores e suas tentativas.
 * Assim que todas as paradas estiverem publicadas uma vez cada, a biblioteca
 * inteira mostra a nova composição e as três missões extras da ilha do Laboratório.
 * As missões não contam para completar a edição dos jogos. Vale antes de paginar e também em
 * Aprender. Uma atividade avulsa continua acessível pelo próprio id.
 */
const expedicoes = FAISCA_TRAILS.filter(
  ({ perfil, level }) => perfil === 'explorador' && !level.startsWith('financas'),
).map(({ level, stops }) => ({ slug: `matematica-explorador-${level}`, stops }))
export const LIBRARY_COMPOSITION = sql`case l.slug
  ${sql.join(
    expedicoes.map(({ slug, stops }) => {
      const titles = sql.join(
        stops.map(({ title }) => sql`${title}`),
        sql`, `,
      )
      return sql`when ${slug} then (
      r.title in (${titles}) or r.title ~ '^Laboratório [123] · .+' or not exists (
        select 1 from members.activity_libraries edition
        join members.activities a on a.library_id=edition.id
        join members.activity_revisions r on r.id=a.current_revision_id
        left join members.activity_revision_withdrawals w on w.revision_id=r.id
        where edition.slug=${slug} and ${active} and r.title in (${titles})
        having count(*)=${stops.length} and count(distinct r.title)=${stops.length}
      ))`
    }),
    sql` `,
  )}
  else true end`

function after(
  query: ActivityCatalogueQuery,
  kind: ActivityCatalogueCursor['kind'],
  libraryId: string | null,
) {
  if (query.after === undefined) return null
  let raw: unknown
  try {
    raw = JSON.parse(query.after)
  } catch {
    throw new ValidationError('Página inválida. Abra a lista novamente.')
  }
  const parsed = ActivityCatalogueCursorSchema.safeParse(raw)
  if (!parsed.success || parsed.data.kind !== kind || parsed.data.libraryId !== libraryId)
    throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}
function lower(cursor: ActivityCatalogueCursor | null, alias: SQL) {
  return cursor
    ? sql`(${alias}.created_at,${alias}.id)>(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)`
    : sql`true`
}

/** One bounded candidate page per original authority window. No catalogue-wide expansion. */
export class DrizzleActivityCatalogueReader implements ActivityCatalogueReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private read<T>(
    current: ActivityCatalogueAuthority,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    current.assertCurrent()
    if (current instanceof CurrentActivityLearner)
      return withPrivateLearningStorage(() =>
        withLearningStorageRead(
          this.db,
          current.storage,
          this.clock,
          async (tx, _identity, budget) => {
            const beforeSql = async () => {
              current.assertCurrent()
              await budget(current.validUntil)
              current.assertCurrent()
            }
            const result = await work(tx, beforeSql)
            current.assertCurrent()
            return result
          },
        ),
      )
    return withPrivateLearningStorage(() =>
      this.db
        .transaction(
          async (tx) => {
            const beforeSql = async () => {
              const remaining = Math.max(
                1,
                Date.parse(current.validUntil) - current.assertCurrent(),
              )
              await tx.execute(
                sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
              )
              current.assertCurrent()
            }
            const result = await work(tx, beforeSql)
            current.assertCurrent()
            return result
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        .then((result) => {
          current.assertCurrent()
          return result
        })
        .catch((cause: unknown) => {
          if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
          throw cause
        }),
    )
  }
  async libraries(
    current: ActivityCatalogueAuthority,
    query: ActivityCatalogueQuery,
    relatedTo?: string,
  ) {
    const cursor = after(query, 'libraries', null)
    return this.read(current, async (tx, budget) => {
      // A referência escolhe só os candidatos. Cada resultado ainda exige sua própria licença.
      let related = sql`true`
      if (relatedTo) {
        await budget()
        const [anchor] = await tx.execute<{ slug: string }>(sql`
          select slug from members.activity_libraries where id=${relatedTo}::uuid and state='published'`)
        const scope = anchor && relatedLibraryScope(anchor.slug)
        if (!scope) return { items: [], hasMore: false, nextCursor: null }
        const levels = sql.join(
          scope.niveis.map(({ slug }) => sql`${slug}`),
          sql`, `,
        )
        const { prova } = scope
        const assessment =
          prova.slug !== undefined
            ? sql`l.slug=${prova.slug}`
            : sql`l.slug like ${prova.prefix + '%' + prova.suffix}`
        related = sql`(l.slug in (${levels}) or ${assessment})`
      }
      await budget()
      const rows = await tx.execute<LibraryRow>(sql`
        select ${learnerLibrary},${exact(sql`l.created_at`)} as "createdAt"
        from members.activity_libraries l where l.state='published' and ${related} and ${lower(cursor, sql`l`)}
        and exists(select 1 from members.activities a join members.activity_revisions r on r.id=a.current_revision_id
          left join members.activity_revision_withdrawals w on w.revision_id=r.id
          where a.library_id=l.id and ${active})
        order by l.created_at,l.id limit ${query.limit + 1}`)
      const items = Array.from(rows).slice(0, query.limit),
        last = items.at(-1)
      const hasMore = rows.length > query.limit
      return ActivityCatalogueLibraryPageSchema.parse({
        items: items.map(({ createdAt: _at, ...item }) => libraryItem(item)),
        hasMore,
        nextCursor:
          hasMore && last
            ? { kind: 'libraries', libraryId: null, createdAt: last.createdAt, id: last.libraryId }
            : null,
      })
    })
  }
  async library(current: ActivityCatalogueAuthority, libraryId: string) {
    return this.read(current, async (tx, budget) => {
      await budget()
      const [row] = await tx.execute<Omit<LibraryRow, 'createdAt'>>(sql`select ${learnerLibrary}
        from members.activity_libraries l where l.id=${libraryId}::uuid and l.state='published'
        and exists(select 1 from members.activities a join members.activity_revisions r on r.id=a.current_revision_id
          left join members.activity_revision_withdrawals w on w.revision_id=r.id
          where a.library_id=l.id and ${active})`)
      return row ? libraryItem(row) : null
    })
  }
  async currentRevision(
    current: ActivityCatalogueAuthority,
    libraryId: string,
    activityId: string,
  ) {
    return this.read(current, async (tx, budget) => {
      await budget()
      const [row] = await tx.execute<{ revisionId: string }>(sql`
        select r.id as "revisionId" from members.activities a
        join members.activity_libraries l on l.id=a.library_id
        join members.activity_revisions r on r.id=a.current_revision_id
        left join members.activity_revision_withdrawals w on w.revision_id=r.id
        where a.id=${activityId}::uuid and l.id=${libraryId}::uuid and l.state='published' and ${active}`)
      return row?.revisionId ?? null
    })
  }
  async activities(
    current: ActivityCatalogueAuthority,
    libraryId: string,
    query: ActivityCatalogueQuery & { withAssessmentHint?: 'true' },
    band: ActivityBandFilter | null = null,
  ) {
    const cursor = after(query, 'activities', libraryId)
    const ageBand = sql`r.content->'record'->>'ageBand'`
    const byBand = !band
      ? sql`true`
      : band.mode === 'faixa'
        ? sql`(${ageBand}=${band.band} or ${ageBand} is null)`
        : sql`${ageBand}=${band.band}`
    // A idade sugerida da ficha só vai ao responsável (Mesa da família, lote 4): a página da
    // criança continua só com `levels`.
    const guardian = !(current instanceof CurrentActivityLearner)
    // Mesmo filtro das candidatas. Usar as variantes já lidas sem buscar o
    // histórico de questões e sem devolver modos ou soluções para a criança.
    const hint = !guardian && !cursor && !band && query.withAssessmentHint === 'true'
    const mode = hint ? sql`, 'assessment', v->'interactionPolicy'->>'mode'='assessment'` : sql``
    const slug = hint ? sql`,l.slug as "compositionSlug"` : sql``
    const suggestedAges = guardian
      ? sql`,r.content->'record'->'suggestedAges' as "suggestedAges"`
      : sql``
    return this.read(current, async (tx, budget) => {
      await budget()
      const rows = await tx.execute<ActivityRow>(sql`
        select a.id as "activityId",r.id as "revisionId",r.number,r.title,${exact(sql`r.published_at`)} as "publishedAt",
          ${exact(sql`a.created_at`)} as "createdAt",coalesce((select jsonb_agg(jsonb_build_object('id',v->>'id','title',v->>'title'${mode}))
            from jsonb_array_elements(r.content->'variants') v where v->>'audience'='home'),'[]'::jsonb) as variants,
          r.content->'record'->'levels' as levels,
          r.content->'record'->'pedagogicalClassifications' as "pedagogicalClassifications",
          r.content->'record'->>'ageBand' as "ageBand",r.content->'record'->>'learningArea' as "learningArea"${suggestedAges}${slug}
        from members.activities a join members.activity_libraries l on l.id=a.library_id
        join members.activity_revisions r on r.id=a.current_revision_id
        left join members.activity_revision_withdrawals w on w.revision_id=r.id
        where l.id=${libraryId}::uuid and l.state='published' and ${active} and ${LIBRARY_COMPOSITION} and ${byBand} and ${lower(cursor, sql`a`)}
        order by a.created_at,a.id limit ${query.limit + 1}`)
      const items = Array.from(rows).slice(0, query.limit),
        last = items.at(-1),
        hasMore = rows.length > query.limit
      const page = (
        guardian ? GuardianActivityCataloguePageSchema : ActivityCataloguePageSchema
      ).parse({
        items: items.map(
          ({
            createdAt: _at,
            compositionSlug: _slug,
            variants,
            pedagogicalClassifications,
            suggestedAges: ages,
            ...item
          }) => {
            const referenceBand = AgeBandSchema.safeParse(band?.band ?? item.ageBand)
            const classifications = toLearnerPedagogicalClassifications(
              coursePedagogicalClassifications({ pedagogicalClassifications }),
              referenceBand.success ? referenceBand.data : null,
            )
            // Ficha sem idade (ou de antes da ficha) = `null`; nunca derivada da faixa ou do nível.
            const parsedAges = ActivitySuggestedAgesSchema.safeParse(ages)
            return {
              ...item,
              variants: hint ? variants.map(({ id, title }) => ({ id, title })) : variants,
              ...(classifications.length > 0
                ? { pedagogicalClassifications: classifications }
                : {}),
              ...(guardian ? { suggestedAges: parsedAges.success ? parsedAges.data : null } : {}),
            }
          },
        ),
        hasMore,
        nextCursor:
          hasMore && last
            ? { kind: 'activities', libraryId, createdAt: last.createdAt, id: last.activityId }
            : null,
      })
      if (!hint || !last) return page
      const found = items.some((item) => item.variants.some((v) => v.assessment === true))
      // O recorte por títulos do Explorador pode ocultar uma revisão ainda publicada.
      // Sem certeza de que a lista está inteira, a tela usa a consulta de sempre.
      if (!found && (hasMore || expedicoes.some((entry) => last.compositionSlug === entry.slug)))
        return page
      return { ...page, hasAssessments: found }
    })
  }
}
