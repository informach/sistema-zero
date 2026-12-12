import { z } from 'zod'

export const CapturedQuery = z.object({
  query: z.string().regex(/^\s*(select|with)\b/i),
  params: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])),
})
const PlanNode = z.object({
  'Node Type': z.string(),
  Alias: z.string().optional(),
  'Relation Name': z.string().optional(),
  'Index Name': z.string().optional(),
  'Index Searches': z.number().optional(),
  'Plan Rows': z.number().optional(),
  'Actual Rows': z.number().optional(),
  'Actual Loops': z.number().optional(),
  'Shared Hit Blocks': z.number().optional(),
  'Shared Read Blocks': z.number().optional(),
  'Rows Removed by Filter': z.number().optional(),
  'Rows Removed by Join Filter': z.number().optional(),
  Plans: z.array(z.unknown()).default([]),
})
const Explain = z
  .array(
    z.object({
      'QUERY PLAN': z
        .array(
          z.object({
            Plan: z.unknown(),
            'Planning Time': z.number().optional(),
            'Execution Time': z.number().optional(),
          }),
        )
        .length(1),
    }),
  )
  .length(1)

function nodes(input: unknown): Omit<z.infer<typeof PlanNode>, 'Plans'>[] {
  const { Plans: children, ...node } = PlanNode.parse(input)
  return [node, ...children.flatMap(nodes)]
}
export function summarize(input: unknown) {
  const plan = Explain.parse(input)[0]?.['QUERY PLAN'][0]
  if (!plan) throw new Error('Missing measured PostgreSQL plan')
  return {
    planningMs: plan['Planning Time'],
    executionMs: plan['Execution Time'],
    nodes: nodes(plan.Plan),
  }
}

export async function sequentialSamples<T>(run: () => Promise<T>, verify: (value: T) => void) {
  verify(await run())
  const elapsed: number[] = []
  for (let sample = 0; sample < 10; sample++) {
    const started = performance.now()
    verify(await run())
    elapsed.push(performance.now() - started)
  }
  return elapsed.sort((a, b) => a - b)
}
