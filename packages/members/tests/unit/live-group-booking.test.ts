import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { WorkshopTicketFulfillment } from '../../src/application/commerce/workshop-ticket-fulfillment'
import { LiveService } from '../../src/application/live/live.service'
import { LiveConflictError, LiveNotFoundError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'
import { liveParentActor, liveParentAuthorityFixture } from '../fakes/live-parent-authority'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const schedule = [
  { startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' },
  { startsAt: '2026-11-21T17:00:00.000Z', endsAt: '2026-11-21T18:00:00.000Z' },
]
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup(options: { groupPrice?: number | null; capacity?: number } = {}) {
  let now = new Date('2026-11-07T12:00:00.000Z')
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 2, sections: 2, audience: 'kids' })
  // Três famílias: a que compra e duas convidadas, cada uma com a própria criança.
  const buyer = randomUUID()
  const guest = randomUUID()
  const other = randomUUID()
  const guestChild = randomUUID()
  const otherChild = randomUUID()
  const sessions = new Map<string, string>([buyer, guest, other].map((id) => [id, randomUUID()]))
  const parentOf = (account: string) => liveParentActor(account, sessions.get(account)!, now)
  const changed: string[] = []
  const live = new LiveService(
    repository,
    () => now,
    {
      assertOwnership: async (_account, learnerId) => ({
        name: learnerId === guestChild ? 'Bia' : 'Caio',
      }),
    },
    {
      mediaReady: true,
      courses,
      onPermissionsChanged: async (id) => {
        changed.push(id)
      },
      parentAuthority: liveParentAuthorityFixture(
        () => now,
        new Map([...sessions.entries()]),
        new Map([
          [buyer, new Set<string>()],
          [guest, new Set([guestChild])],
          [other, new Set([otherChild])],
        ]),
      ),
    },
  )
  const created = await live.createCohort(admin, course.id, {
    title: 'Turma do aniversário',
    timeZone: 'America/Sao_Paulo',
    capacity: options.capacity ?? 3,
    accessDays: 30,
    teacherIds: [ana.id],
    sale: {
      occurrencePriceCents: 8990,
      ...(options.groupPrice === null
        ? {}
        : { groupOccurrencePriceCents: options.groupPrice ?? 39900 }),
    },
    schedule,
  })
  await live.updateCohort(admin, created.cohort.id, { status: 'open' })
  const cohortId = created.cohort.id
  const occurrenceIds = created.sessions.map((session) => session.occurrenceId)
  const purchase = (operationId = randomUUID()) => ({
    orderId: randomUUID(),
    componentId: randomUUID(),
    operationId,
    generation: 1,
    continuationEndsAt: '2026-12-21T18:00:00.000Z',
    exportEndsAt: '2027-02-19T18:00:00.000Z',
  })
  const fulfillment = new WorkshopTicketFulfillment({ live })
  const deliver = (groupBookingId: string, operationId = randomUUID()) =>
    fulfillment.fulfill({
      operationId,
      orderId: randomUUID(),
      componentId: randomUUID(),
      generation: 1,
      snapshotSha256: 'a'.repeat(64),
      component: {
        duration: {
          kind: 'workshop_occurrences',
          offeringId: cohortId,
          occurrenceIds,
          preparationStartsAt: '2026-11-07T12:00:00.000Z',
          continuationEndsAt: '2026-12-21T18:00:00.000Z',
          exportEndsAt: '2027-02-19T18:00:00.000Z',
        },
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'official_workshop_group', groupBookingId, offeringId: cohortId }],
          profileCapacity: options.capacity ?? 3,
        },
      },
      beneficiary: { kind: 'family', familyId: randomUUID() },
    } as unknown as ComponentFulfillmentCommand)
  /** A turma comprada e paga pelo grupo. */
  const bought = async () => {
    const held = await live.holdGroup({ operationId: randomUUID(), cohortId, accountId: buyer })
    expect((await deliver(held.groupBookingId)).status).toBe('completed')
    return held
  }
  return {
    live,
    repository,
    cohortId,
    occurrenceIds,
    buyer,
    guest,
    other,
    guestChild,
    otherChild,
    parentOf,
    purchase,
    deliver,
    bought,
    changed,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('turma exclusiva: a compra da turma inteira (Etapa 4, decisão 9)', () => {
  test('a reserva toma a turma inteira: sai da venda avulsa, um lugar por vaga da turma', async () => {
    const f = await setup()
    const operationId = randomUUID()
    const held = await f.live.holdGroup({ operationId, cohortId: f.cohortId, accountId: f.buyer })
    expect(held).toMatchObject({
      status: 'held',
      current: true,
      capacity: 3,
      groupOccurrencePriceCents: 39900,
    })
    expect(
      (await f.live.holdGroup({ operationId, cohortId: f.cohortId, accountId: f.buyer }))
        .groupBookingId,
    ).toBe(held.groupBookingId)
    // Ninguém reserva vaga avulsa nem outro grupo enquanto a turma é do grupo.
    expect(
      await rejection(
        f.live.holdSeat({
          operationId: randomUUID(),
          cohortId: f.cohortId,
          accountId: f.guest,
          learnerId: f.guestChild,
        }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(
      await rejection(
        f.live.holdGroup({ operationId: randomUUID(), cohortId: f.cohortId, accountId: f.other }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    const offers = (await f.live.catalog(f.parentOf(f.other), 'parents')).offers
    expect(offers?.[0]).toMatchObject({ full: true, empty: false })
  })

  test('turma com vaga avulsa tomada, ou sem preço de grupo, não é vendida inteira', async () => {
    const f = await setup()
    await f.live.holdSeat({
      operationId: randomUUID(),
      cohortId: f.cohortId,
      accountId: f.guest,
      learnerId: f.guestChild,
    })
    expect(
      await rejection(
        f.live.holdGroup({ operationId: randomUUID(), cohortId: f.cohortId, accountId: f.buyer }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    const g = await setup({ groupPrice: null })
    expect(
      await rejection(
        g.live.holdGroup({ operationId: randomUUID(), cohortId: g.cohortId, accountId: g.buyer }),
      ),
    ).toBeInstanceOf(LiveConflictError)
  })

  test('o pagamento confirma o grupo uma vez; outra compra vai para revisão', async () => {
    const f = await setup()
    const held = await f.live.holdGroup({
      operationId: randomUUID(),
      cohortId: f.cohortId,
      accountId: f.buyer,
    })
    const operationId = randomUUID()
    expect((await f.deliver(held.groupBookingId, operationId)).status).toBe('completed')
    expect((await f.deliver(held.groupBookingId, operationId)).status).toBe('completed')
    expect((await f.deliver(held.groupBookingId)).status).toBe('needs_review')
    const stored = await f.repository.findCohort(f.cohortId)
    expect(stored?.cohort.group?.status).toBe('confirmed')
    // Nenhuma vaga nasce do pagamento: elas nascem dos convites aceitos.
    expect(stored?.enrollments).toEqual([])
  })

  test('reserva vencida: a varredura libera; pagamento atrasado só confirma com a turma livre', async () => {
    const f = await setup()
    const late = await f.live.holdGroup({
      operationId: randomUUID(),
      cohortId: f.cohortId,
      accountId: f.buyer,
    })
    f.setTime('2026-11-07T13:00:00.000Z')
    expect(await f.live.releaseExpiredHolds()).toBe(1)
    // Outra família toma uma vaga avulsa: o pagamento atrasado do grupo vai para revisão.
    await f.live.holdSeat({
      operationId: randomUUID(),
      cohortId: f.cohortId,
      accountId: f.guest,
      learnerId: f.guestChild,
    })
    expect((await f.deliver(late.groupBookingId)).status).toBe('needs_review')
    const g = await setup()
    const slow = await g.live.holdGroup({
      operationId: randomUUID(),
      cohortId: g.cohortId,
      accountId: g.buyer,
    })
    g.setTime('2026-11-07T13:00:00.000Z')
    expect((await g.deliver(slow.groupBookingId)).status).toBe('completed')
  })
})

describe('turma exclusiva: convites e lugares', () => {
  test('o comprador convida; a família aceita com a PRÓPRIA criança, sem o comprador ver quem é', async () => {
    const f = await setup()
    await f.bought()
    const [group] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    expect(group?.slots.map((slot) => slot.state)).toEqual(['empty', 'empty', 'empty'])
    const slotId = group!.slots[0]!.slotId
    const invite = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    expect(invite.expiresAt <= '2026-11-14T17:00:00.000Z').toBe(true)
    // Outra conta não convida pelo comprador.
    expect(
      await rejection(f.live.inviteToGroupSlot(f.parentOf(f.other), f.cohortId, slotId)),
    ).toBeInstanceOf(LiveNotFoundError)

    const preview = await f.live.previewGroupInvitation(f.parentOf(f.guest), invite.token)
    expect(preview).toMatchObject({ cohortId: f.cohortId, title: 'Turma do aniversário' })
    expect(JSON.stringify(preview)).not.toContain(f.buyer)
    // Criança de outra família não entra pelo convite.
    expect(
      await rejection(
        f.live.acceptGroupInvitation(f.parentOf(f.guest), invite.token, f.otherChild),
      ),
    ).toBeInstanceOf(LiveNotFoundError)
    const accepted = await f.live.acceptGroupInvitation(
      f.parentOf(f.guest),
      invite.token,
      f.guestChild,
    )
    expect(accepted.grantIds).toHaveLength(2)
    const stored = await f.repository.findCohort(f.cohortId)
    expect(stored?.enrollments).toEqual([
      expect.objectContaining({
        accountId: f.guest,
        learnerId: f.guestChild,
        status: 'active',
        source: 'group',
        groupSlotId: slotId,
      }),
    ])
    expect(stored?.grants.every((grant) => grant.endsAt === '2026-12-21T18:00:00.000Z')).toBe(true)
    // Uso único: o mesmo link não serve de novo.
    expect(
      await rejection(
        f.live.acceptGroupInvitation(f.parentOf(f.other), invite.token, f.otherChild),
      ),
    ).toBeInstanceOf(LiveNotFoundError)
    const view = await f.live.groupsOfBuyer(f.parentOf(f.buyer))
    expect(view.groups[0]?.slots[0]).toEqual({ slotId, state: 'accepted' })
    expect(JSON.stringify(view)).not.toContain('Bia')
    expect(JSON.stringify(view)).not.toContain(f.guestChild)
  })

  test('antes do início o lugar é liberado e convidado de novo; depois, não muda', async () => {
    const f = await setup()
    await f.bought()
    const [group] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    const slotId = group!.slots[0]!.slotId
    const first = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    await f.live.acceptGroupInvitation(f.parentOf(f.guest), first.token, f.guestChild)
    expect(
      await rejection(f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)),
    ).toBeInstanceOf(LiveConflictError)
    f.changed.length = 0
    expect(await f.live.releaseGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)).toEqual({
      slotId,
      state: 'empty',
    })
    expect(f.changed).toEqual(f.occurrenceIds)
    const stored = await f.repository.findCohort(f.cohortId)
    expect(stored?.enrollments[0]?.status).toBe('revoked')
    expect(stored?.grants.every((grant) => grant.revokedAt !== null)).toBe(true)
    const second = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    await f.live.acceptGroupInvitation(f.parentOf(f.other), second.token, f.otherChild)

    f.setTime('2026-11-14T17:30:00.000Z')
    const parent = f.parentOf(f.buyer)
    expect(await rejection(f.live.releaseGroupSlot(parent, f.cohortId, slotId))).toBeInstanceOf(
      LiveConflictError,
    )
    const empty = (await f.live.groupsOfBuyer(parent)).groups[0]!.slots[1]!.slotId
    expect(await rejection(f.live.inviteToGroupSlot(parent, f.cohortId, empty))).toBeInstanceOf(
      LiveConflictError,
    )
  })

  test('depois do início, só a administração troca um lugar, com o motivo; o comprador convida até o encontro seguinte', async () => {
    const f = await setup()
    await f.bought()
    const buyer = f.parentOf(f.buyer)
    const slotId = (await f.live.groupsOfBuyer(buyer)).groups[0]!.slots[0]!.slotId
    const first = await f.live.inviteToGroupSlot(buyer, f.cohortId, slotId)
    await f.live.acceptGroupInvitation(f.parentOf(f.other), first.token, f.otherChild)
    const reason = 'A criança mudou de cidade e não vai continuar.'
    // Antes do início, quem comprou libera; a equipe não troca.
    expect(
      await rejection(f.live.recoverGroupSlot(admin, f.cohortId, slotId, reason)),
    ).toBeInstanceOf(LiveConflictError)
    f.setTime('2026-11-14T17:30:00.000Z')
    // Só a administração, e com motivo.
    expect(
      await rejection(f.live.recoverGroupSlot(ana, f.cohortId, slotId, reason)),
    ).toBeInstanceOf(Error)
    expect(
      await rejection(f.live.recoverGroupSlot(admin, f.cohortId, slotId, 'curto')),
    ).toBeInstanceOf(Error)
    f.changed.length = 0
    expect(await f.live.recoverGroupSlot(admin, f.cohortId, slotId, reason)).toEqual({
      slotId,
      reopenedUntil: '2026-11-21T17:00:00.000Z',
      state: { slotId, state: 'empty' },
    })
    expect(f.changed).toEqual(f.occurrenceIds)
    const stored = await f.repository.findCohort(f.cohortId)
    expect(stored?.enrollments.find((item) => item.learnerId === f.otherChild)?.status).toBe(
      'revoked',
    )
    expect(stored?.cohort.group?.recoveries).toEqual([
      expect.objectContaining({
        slotId,
        actorId: admin.id,
        reason,
        reopenedUntil: '2026-11-21T17:00:00.000Z',
      }),
    ])
    // O comprador convida outra família, que entra; o lugar volta à regra de sempre.
    const second = await f.live.inviteToGroupSlot(buyer, f.cohortId, slotId)
    expect(second.expiresAt).toBe('2026-11-21T17:00:00.000Z')
    await f.live.acceptGroupInvitation(f.parentOf(f.guest), second.token, f.guestChild)
    const after = await f.repository.findCohort(f.cohortId)
    expect(after?.cohort.group?.slots.find((item) => item.id === slotId)?.reopenedUntil).toBeNull()
    // Outro lugar, sem troca da equipe, continua fechado depois do início.
    const other = (await f.live.groupsOfBuyer(buyer)).groups[0]!.slots[1]!.slotId
    expect(await rejection(f.live.inviteToGroupSlot(buyer, f.cohortId, other))).toBeInstanceOf(
      LiveConflictError,
    )
    // Sem encontro pela frente, não há o que reabrir.
    f.setTime('2026-11-21T17:30:00.000Z')
    expect(
      await rejection(f.live.recoverGroupSlot(admin, f.cohortId, slotId, reason)),
    ).toBeInstanceOf(LiveConflictError)
  })

  test('convite vencido ou trocado não vale; um novo convite derruba o anterior', async () => {
    const f = await setup()
    await f.bought()
    const [group] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    const slotId = group!.slots[0]!.slotId
    const old = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    const fresh = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    expect(
      await rejection(f.live.previewGroupInvitation(f.parentOf(f.guest), old.token)),
    ).toBeInstanceOf(LiveNotFoundError)
    const forged = `${fresh.token.slice(0, -4)}AAAA`
    expect(
      await rejection(f.live.previewGroupInvitation(f.parentOf(f.guest), forged)),
    ).toBeInstanceOf(LiveNotFoundError)
    expect(
      await rejection(f.live.previewGroupInvitation(f.parentOf(f.guest), 'qualquer-coisa')),
    ).toBeInstanceOf(LiveNotFoundError)
    f.setTime('2026-11-14T17:00:00.000Z')
    expect(
      await rejection(f.live.previewGroupInvitation(f.parentOf(f.guest), fresh.token)),
    ).toBeInstanceOf(LiveNotFoundError)
  })

  test('o grupo e a compra nunca saem para as famílias; a reserva não paga não se renova logo', async () => {
    const f = await setup()
    await f.bought()
    const [group] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    const invite = await f.live.inviteToGroupSlot(
      f.parentOf(f.buyer),
      f.cohortId,
      group!.slots[0]!.slotId,
    )
    await f.live.acceptGroupInvitation(f.parentOf(f.guest), invite.token, f.guestChild)
    const seen = JSON.stringify(await f.live.catalog(f.parentOf(f.guest), 'parents'))
    expect(seen).not.toContain(f.buyer)
    expect(seen).not.toContain('secretSha256')
    expect(seen).not.toContain('orderId')

    const g = await setup()
    await g.live.holdGroup({ operationId: randomUUID(), cohortId: g.cohortId, accountId: g.buyer })
    g.setTime('2026-11-07T13:00:00.000Z')
    expect(
      await rejection(
        g.live.holdGroup({ operationId: randomUUID(), cohortId: g.cohortId, accountId: g.buyer }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    // Outra conta pode reservar a turma liberada.
    expect(
      (
        await g.live.holdGroup({
          operationId: randomUUID(),
          cohortId: g.cohortId,
          accountId: g.other,
        })
      ).status,
    ).toBe('held')
  })
})

describe('turma exclusiva: a desistência no prazo (CDC, art. 49)', () => {
  test('em até 7 dias e antes do início: a turma volta à venda e os convidados saem', async () => {
    const f = await setup()
    await f.bought()
    const [group] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    // Pago às 12h de 07/11; o primeiro encontro (14/11 17h) vem depois dos 7 dias (14/11 12h).
    expect(group?.withdrawUntil).toBe('2026-11-14T12:00:00.000Z')
    const slotId = group!.slots[0]!.slotId
    const invite = await f.live.inviteToGroupSlot(f.parentOf(f.buyer), f.cohortId, slotId)
    await f.live.acceptGroupInvitation(f.parentOf(f.guest), invite.token, f.guestChild)
    const stored = await f.repository.findCohort(f.cohortId)
    const compra = stored!.cohort.group!.purchase!
    const pedido = {
      groupBookingId: group!.groupBookingId,
      orderId: compra.orderId,
      componentId: compra.componentId,
    }
    // Outra compra não desiste por esta.
    expect(
      await f.live.withdrawGroupBooking(f.cohortId, { ...pedido, orderId: randomUUID() }),
    ).toEqual({ kind: 'refused', reason: 'Esta compra não é a desta turma.' })
    f.setTime('2026-11-10T09:00:00.000Z')
    const changedBefore = f.changed.length
    const desistida = await f.live.withdrawGroupBooking(f.cohortId, pedido)
    expect(desistida).toEqual({
      kind: 'withdrawn',
      groupBookingId: pedido.groupBookingId,
      withdrawnAt: '2026-11-10T09:00:00.000Z',
    })
    // Repetir devolve o mesmo resultado.
    expect(await f.live.withdrawGroupBooking(f.cohortId, pedido)).toEqual(desistida)
    const depois = await f.repository.findCohort(f.cohortId)
    expect(depois?.cohort.group).toMatchObject({ status: 'withdrawn' })
    expect(depois?.enrollments.every((item) => item.status === 'revoked')).toBe(true)
    expect(depois?.grants.every((grant) => grant.revokedAt !== null)).toBe(true)
    expect(f.changed.length).toBeGreaterThan(changedBefore)
    // A turma volta à venda avulsa.
    const seat = await f.live.holdSeat({
      operationId: randomUUID(),
      cohortId: f.cohortId,
      accountId: f.other,
      learnerId: f.otherChild,
    })
    expect(seat.status).toBe('held')
    // O comprador vê a desistência registrada, sem prazo novo.
    const [visto] = (await f.live.groupsOfBuyer(f.parentOf(f.buyer))).groups
    expect(visto).toMatchObject({ status: 'withdrawn', withdrawUntil: null })
    expect(visto?.withdrawnAt).toBe('2026-11-10T09:00:00.000Z')
  })

  test('depois dos 7 dias ou com a turma começada, a desistência vai para o atendimento', async () => {
    const f = await setup()
    await f.bought()
    const stored = await f.repository.findCohort(f.cohortId)
    const group = stored!.cohort.group!
    const pedido = {
      groupBookingId: group.id,
      orderId: group.purchase!.orderId,
      componentId: group.purchase!.componentId,
    }
    f.setTime('2026-11-14T12:00:00.000Z')
    expect(await f.live.withdrawGroupBooking(f.cohortId, pedido)).toEqual({
      kind: 'refused',
      reason: 'O prazo de 7 dias para desistir já passou: fale com o atendimento.',
    })
    f.setTime('2026-11-14T17:30:00.000Z')
    expect(await f.live.withdrawGroupBooking(f.cohortId, pedido)).toEqual({
      kind: 'refused',
      reason: 'A turma já começou: para desistir agora, fale com o atendimento.',
    })
    expect((await f.repository.findCohort(f.cohortId))?.cohort.group?.status).toBe('confirmed')
  })
})
