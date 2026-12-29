import { describe, expect, test } from 'bun:test'
import {
  type CapacityAlert,
  CapacityMonitor,
} from '../../src/application/operations/capacity-monitor'

function monitor(open: number[], budgetUse: (number | null)[] = []) {
  const alerts: CapacityAlert[] = []
  const counts = [...open]
  const budgets = [...budgetUse]
  const subject = new CapacityMonitor({
    activeRooms: 20,
    openRooms: async () => counts.shift() ?? 0,
    status: async () => ({ cost: { budgetUse: budgets.shift() ?? null } }) as never,
    alert: (alert) => alerts.push(alert),
  })
  return { subject, alerts }
}

describe('MP-54: alertas de 70/85/95% com destinatário e ação', () => {
  test('avisa uma vez por mudança de nível, subindo e descendo, com a ação de quem opera', async () => {
    const { subject, alerts } = monitor([10, 14, 15, 17, 19, 20, 3])
    for (let n = 0; n < 7; n++) await subject.checkCapacity()
    expect(alerts.map((alert) => [alert.level, alert.previous])).toEqual([
      ['investigate', 'normal'],
      ['limit', 'investigate'],
      ['expand', 'limit'],
      ['normal', 'expand'],
    ])
    expect(alerts[1]?.action).toContain('limitar novas salas')
    expect(alerts[2]?.action).toContain('ampliar a capacidade')
    expect(subject.openRooms).toBe(3)
  })

  test('o orçamento tem nível próprio; sem orçamento, nada', async () => {
    const { subject, alerts } = monitor([], [null, 0.5, 0.72, 0.9, 0.97])
    expect(await subject.checkBudget()).toBeNull()
    for (let n = 0; n < 4; n++) await subject.checkBudget()
    expect(alerts.map((alert) => [alert.kind, alert.level])).toEqual([
      ['budget', 'investigate'],
      ['budget', 'limit'],
      ['budget', 'expand'],
    ])
  })

  test('o consumo medido na criação também move o nível', () => {
    const { subject, alerts } = monitor([])
    subject.observe(0.75)
    subject.observe(0.76)
    expect(alerts).toHaveLength(1)
  })
})
