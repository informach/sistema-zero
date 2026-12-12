import { type SQLWrapper, sql } from 'drizzle-orm'

/** Only the entry/solution associated with one section cross the SQL boundary.
 * Invalid registries and dangling references remain invalid, never absent. */
export function studioObjectiveExamplesProjection(content: SQLWrapper, sectionId: string) {
  const registry = sql`(${content}->'projectExamples')`
  const association = sql`(${registry}->'sections'->${sectionId}::text)`
  const example = (role: 'entryExampleId' | 'solutionExampleId') => sql`
    case when ${association} ? ${role}::text then jsonb_build_object(
      coalesce(${association}->>${role}::text, '__invalid_reference'),
      ${registry}->'examples'->(${association}->>${role}::text)
    ) else '{}'::jsonb end`
  return sql<unknown>`case
    when not (${content} ? 'projectExamples') then null
    when jsonb_typeof(${registry}) is distinct from 'object' then '{"invalid":true}'::jsonb
    when (${registry} - array['version','examples','sections']::text[]) <> '{}'::jsonb
      or jsonb_typeof(${registry}->'sections') is distinct from 'object'
      or jsonb_typeof(${registry}->'examples') is distinct from 'object'
      then '{"invalid":true}'::jsonb
    else jsonb_build_object(
      'version', ${registry}->'version',
      'sections', case when ${registry}->'sections' ? ${sectionId}::text
        then jsonb_build_object(${sectionId}::text, ${association}) else '{}'::jsonb end,
      'examples', ${example('entryExampleId')} || ${example('solutionExampleId')}
    ) end`
}
