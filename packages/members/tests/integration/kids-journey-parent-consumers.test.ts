import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../helpers'

// Serviço V1 do cron; a rota parental atual não usa posse financeira.
// Lote FK (07/12/2026): sem o posto e sem as ferramentas pela Jornada (o campo `career` saiu).

test('o resumo dos pais inclui o filho registrado sem XP e deixa de fora o registro de outra conta', async () => {
  const ctx = buildApp(),
    accountId = randomUUID(),
    userId = randomUUID(),
    foreignId = randomUUID()
  ctx.kidsJourneySnapshots.owners.set(userId, accountId)
  ctx.kidsJourneySnapshots.owners.set(foreignId, randomUUID())
  const response = Response.json({
    children: await ctx.legacyChildrenStats.execute(accountId, [userId, foreignId], {
      audience: 'kids',
    }),
  })
  const body = await response.json()
  expect(body.children).toHaveLength(1)
  expect(body.children[0]).toMatchObject({ profileId: userId, xp: 0 })
  expect(body.children[0]).not.toHaveProperty('career')
  expect(ctx.kidsJourneySnapshots.snapshotReads).toBe(0)
})
