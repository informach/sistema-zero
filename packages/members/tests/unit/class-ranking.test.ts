import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { ClassRankingService } from '../../src/application/class-ranking/class-ranking.service'
import { classRankingRoutes } from '../../src/interfaces/http/routes/class-ranking.routes'

/**
 * Trilhas por faixa (G1): o ranking do mês da turma. Só quem pode aparecer (a chave dos pais com o
 * padrão da faixa) entra e ocupa posição; o XP é o do mês em São Paulo.
 */
const NOW = new Date('2026-12-15T12:00:00.000Z')
const TOKEN = 'internal-token-16-chars!!'

function service(
  people: { id: string; xp: number; ranking?: boolean | null; ageBand: AgeBand | null }[],
) {
  const windows: { from: Date; to: Date }[] = []
  const rank = new ClassRankingService({
    clock: () => NOW,
    xp: {
      sumWeeklyXp: async (_audience, ids, from, to) => {
        windows.push({ from, to })
        return new Map(people.filter((p) => ids.includes(p.id)).map((p) => [p.id, p.xp]))
      },
    },
    visibility: {
      visibility: async (ids) =>
        new Map(
          people
            .filter((p) => ids.includes(p.id))
            .map((p) => [p.id, { ranking: p.ranking ?? null, ageBand: p.ageBand }]),
        ),
    },
  })
  return { rank, windows }
}

describe('ranking da turma (G1)', () => {
  test('o XP do mês de quem pode aparecer, com a posição de competição', async () => {
    const [ana, bia, caio, duda] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
    const { rank, windows } = service([
      { id: ana, xp: 40, ageBand: 'explorador' },
      { id: bia, xp: 70, ageBand: 'explorador' },
      { id: caio, xp: 40, ageBand: 'explorador' },
      // Os pais desligaram: não aparece nem ocupa posição.
      { id: duda, xp: 999, ageBand: 'explorador', ranking: false },
    ])
    const result = await rank.rank([ana, bia, caio, duda.toUpperCase()])
    expect(result.monthKey).toBe('m:2026-12')
    expect(windows[0]).toEqual({
      from: new Date('2026-12-01T03:00:00.000Z'),
      to: new Date('2027-01-01T03:00:00.000Z'),
    })
    expect(result.entries.map((e) => [e.xp, e.position])).toEqual([
      [70, 1],
      [40, 2],
      [40, 2],
    ])
    expect(result.entries.some((e) => e.profileId === duda)).toBe(false)
    // Quantos ficaram de fora, sem dizer quem; sem quem vê, `viewerShown` é nulo.
    expect(result.hiddenCount).toBe(1)
    expect(result.viewerShown).toBeNull()
    // No tablet: quem vê está ou não está no ranking.
    expect((await rank.rank([ana, duda], ana.toUpperCase())).viewerShown).toBe(true)
    expect((await rank.rank([ana, duda], duda)).viewerShown).toBe(false)
  })

  test('na Faísca pela idade, só quem os pais ligaram; sem idade conhecida, ninguém por padrão', async () => {
    const [lia, teo, sem] = [randomUUID(), randomUUID(), randomUUID()]
    const { rank } = service([
      { id: lia, xp: 10, ageBand: 'faisca' },
      { id: teo, xp: 5, ageBand: 'faisca', ranking: true },
      { id: sem, xp: 50, ageBand: null },
    ])
    expect((await rank.rank([lia, teo, sem])).entries.map((e) => e.profileId)).toEqual([teo])
  })
})

describe('a rota interna do ranking da turma', () => {
  const app = classRankingRoutes({
    internalToken: TOKEN,
    service: {
      rank: async (_ids: readonly string[], viewer: string | null = null) => ({
        monthKey: 'm:2026-12',
        entries: [],
        hiddenCount: 0,
        viewerShown: viewer === null ? null : false,
      }),
    },
  })
  const post = (body: unknown, consumer = 'institutions') =>
    app.handle(
      new Request('http://local/members/internal/class-ranking', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-consumer-id': consumer,
        },
        body: JSON.stringify(body),
      }),
    )

  test('só o serviço das escolas lê; a lista é conferida', async () => {
    expect((await post({ profileIds: [randomUUID()] })).status).toBe(200)
    expect((await post({ profileIds: [randomUUID()] }, 'member-shell')).status).toBe(403)
    expect((await post({ profileIds: [] })).status).toBe(400)
    expect((await post({ profileIds: ['nao-e-uuid'] })).status).toBe(400)
    const muitos = Array.from({ length: 61 }, () => randomUUID())
    expect((await post({ profileIds: muitos })).status).toBe(400)
    // Quem vê precisa ser um dos alunos pedidos.
    const aluno = randomUUID()
    const comQuemVe = await post({ profileIds: [aluno], viewerProfileId: aluno })
    expect(((await comQuemVe.json()) as { viewerShown: unknown }).viewerShown).toBe(false)
    expect((await post({ profileIds: [aluno], viewerProfileId: randomUUID() })).status).toBe(400)
  })
})
