import { ParentReportAcceptRequestSchema } from '../../src/parent-report-delivery/acceptance'
export function parentReportAcceptanceFixture(at = '2026-12-04T20:00:00.000Z') {
  return ParentReportAcceptRequestSchema.parse({
    operationId: '10000000-0000-4000-8000-000000000001',
    window: { checkedAt: at, validUntil: new Date(Date.parse(at) + 2000).toISOString() },
    command: {
      purpose: 'weekly_parent_report_v2',
      guardian: {
        accountId: '20000000-0000-4000-8000-000000000001',
        generationCreatedAt: '2026-06-01T12:00:00.123456Z',
      },
      weekKey: 'w:2026-11-30',
      report: { from: '2026-11-30T03:00:00.000Z', observedAt: at },
      recipient: { name: 'B atual', email: 'b@example.test' },
      children: [
        {
          identity: {
            kind: 'learner_profile',
            profileId: '30000000-0000-4000-8000-000000000001',
            creatorAccountSnapshotId: '40000000-0000-4000-8000-000000000001',
          },
          generationCreatedAt: '2026-07-01T12:00:00.654321Z',
          name: 'Criança',
          authorizationVersion: 3,
          basis: 'guardian',
        },
      ],
      variables: {
        nome: 'B atual',
        criancas: 'Criança',
        semana: '30/11 a 04/12',
        resumo: 'Criança concluiu uma aula.',
        link: 'https://kids.example.test/pais/familia',
      },
    },
  })
}
