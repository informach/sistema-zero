import { expect, test } from 'bun:test'
import { shiftWeek, weekStartOf } from '@sistemazero/core/team-operations'
import { buildTestApp, request } from '../helpers'

test('uma chamada humana da equipe não pode congelar números fornecidos pelo cliente', async () => {
  const { app, repos } = buildTestApp()
  const week = shiftWeek(weekStartOf(new Date()), -1)
  const response = await request(app, 'POST', `/helpdesk/team/weekly-reviews/${week}/close`, {
    body: {
      signals: {
        activeFamilies: 987_654,
        monthlyRevenueCents: 1,
        exits: 0,
        openRecoveryCases: 0,
        parentActivationRate: null,
        childMinutes: null,
        questions: null,
        waitingItems: 0,
        overdueItems: 0,
        familyCostCents: 0,
        teamHours: null,
        topics: [],
        missing: [],
      },
    },
  })

  expect(response.status).toBe(403)
  expect(await repos.weekly.closedWeek(week)).toBeNull()
})
