import { describe, expect, test } from 'bun:test'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { buildTestApp, json, makeTicket, request, STAFF_USER_ID, staffHeaders } from '../helpers'

const ADMIN_ID = '99999999-9999-4999-8999-999999999999'
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const HELENA = { userId: STAFF_USER_ID, name: 'Helena' }
const ADMIN_SUBSTITUTE = {
  userId: '88888888-8888-4888-8888-888888888888',
  name: 'Admin substituto',
}
const FORA = { userId: '77777777-7777-4777-8777-777777777777', name: 'Coordenação' }

const admin = () => staffHeaders({ 'x-auth-user-id': ADMIN_ID, 'x-auth-user-role': 'admin' })

function daysFromToday(days: number): string {
  const date = new Date(`${saoPauloDayKey()}T12:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Monta a app com Helena e Júlio no cadastro da equipe (como a administração faria). */
async function appComEquipe() {
  const built = buildTestApp()
  for (const [person, plannedHours, reserveHours] of [
    [HELENA, 24, 6],
    [JULIO, 24, 6],
  ] as const) {
    const res = await request(built.app, 'PUT', `/helpdesk/team/members/${person.userId}`, {
      headers: admin(),
      body: { name: person.name, active: true, plannedHours, reserveHours },
    })
    expect(res.status).toBe(200)
  }
  return built
}

describe('cadastro da equipe', () => {
  test('só a administração mantém; a equipe lê', async () => {
    const { app } = await appComEquipe()
    const denied = await request(app, 'PUT', `/helpdesk/team/members/${FORA.userId}`, {
      body: { name: 'Outra', active: true, plannedHours: 10, reserveHours: 0 },
    })
    expect(denied.status).toBe(403)
    const list = await json(await request(app, 'GET', '/helpdesk/team/members'))
    expect(list.members.map((m: { name: string }) => m.name)).toEqual(['Helena', 'Júlio'])
    expect(list.members[0]).toMatchObject({ plannedHours: 24, reserveHours: 6, active: true })
  })

  test('horas fora da faixa são recusadas', async () => {
    const { app } = buildTestApp()
    const res = await request(app, 'PUT', `/helpdesk/team/members/${FORA.userId}`, {
      headers: admin(),
      body: { name: 'Outra', active: true, plannedHours: 99, reserveHours: 0 },
    })
    expect(res.status).toBe(400)
  })
})

describe('filas da Caixa', () => {
  test('nascem com prazo padrão; a equipe comum não vê a fila de casos protegidos', async () => {
    const { app } = buildTestApp()
    const staff = await json(await request(app, 'GET', '/helpdesk/team/queues'))
    expect(staff.queues.map((q: { key: string }) => q.key)).toEqual([
      'duvidas',
      'ajuda',
      'projetos',
      'recados',
      'comunidade',
    ])
    const adm = await json(await request(app, 'GET', '/helpdesk/team/queues', { headers: admin() }))
    expect(adm.queues.map((q: { key: string }) => q.key)).toContain('protegidos')
    expect(adm.queues.every((q: { owner: unknown }) => q.owner === null)).toBe(true)
  })

  test('só a administração configura; o nome gravado é o do cadastro', async () => {
    const { app, repos } = await appComEquipe()
    const body = {
      owner: { ...JULIO, name: 'Nome inventado' },
      substitute: HELENA,
      deadlineHours: 48,
    }
    const denied = await request(app, 'PUT', '/helpdesk/team/queues/recados', { body })
    expect(denied.status).toBe(403)
    expect(repos.team.queues.size).toBe(0)

    const ok = await request(app, 'PUT', '/helpdesk/team/queues/recados', {
      headers: admin(),
      body,
    })
    expect(ok.status).toBe(200)
    const saved = await json(ok)
    expect(saved).toMatchObject({
      key: 'recados',
      label: 'Recados',
      owner: JULIO,
      substitute: HELENA,
      deadlineHours: 48,
    })
    expect(saved.updatedBy.userId).toBe(ADMIN_ID)
  })

  test('dono fora do cadastro da equipe é recusado', async () => {
    const { app } = await appComEquipe()
    const res = await request(app, 'PUT', '/helpdesk/team/queues/ajuda', {
      headers: admin(),
      body: { owner: FORA, substitute: null, deadlineHours: 24 },
    })
    expect(res.status).toBe(400)
    expect((await json(res)).error.code).toBe('TEAM_INPUT_INVALID')
  })

  test('fila desconhecida, prazo fora da faixa e dono igual ao substituto são recusados', async () => {
    const { app } = await appComEquipe()
    for (const [path, body] of [
      ['/helpdesk/team/queues/outra', { owner: null, substitute: null, deadlineHours: 24 }],
      ['/helpdesk/team/queues/ajuda', { owner: null, substitute: null, deadlineHours: 0 }],
      ['/helpdesk/team/queues/ajuda', { owner: JULIO, substitute: JULIO, deadlineHours: 24 }],
    ] as const) {
      const res = await request(app, 'PUT', path, { headers: admin(), body })
      expect(res.status).toBe(400)
      expect((await json(res)).error.code).toBe('TEAM_INPUT_INVALID')
    }
  })

  test('sem o token do gateway nada responde', async () => {
    const { app } = buildTestApp()
    const res = await request(app, 'GET', '/helpdesk/team/queues', {
      headers: staffHeaders({ 'x-internal-token': 'outro' }),
    })
    expect(res.status).toBe(401)
  })
})

describe('ausências', () => {
  test('a pessoa registra e retira a própria ausência; a de outra pessoa é da administração', async () => {
    const { app } = await appComEquipe()
    const propria = {
      person: HELENA,
      startsOn: daysFromToday(0),
      endsOn: daysFromToday(1),
      coveredBy: JULIO,
      note: 'Consulta médica',
    }
    const created = await request(app, 'POST', '/helpdesk/team/absences', { body: propria })
    expect(created.status).toBe(200)
    const absence = await json(created)
    expect(absence.createdBy.userId).toBe(STAFF_USER_ID)

    const deOutro = await request(app, 'POST', '/helpdesk/team/absences', {
      body: { ...propria, person: JULIO, coveredBy: HELENA },
    })
    expect(deOutro.status).toBe(403)
    const pelaAdministracao = await request(app, 'POST', '/helpdesk/team/absences', {
      headers: admin(),
      body: { ...propria, person: JULIO, coveredBy: HELENA, note: 'Licença' },
    })
    expect(pelaAdministracao.status).toBe(200)
    const outra = await json(pelaAdministracao)

    // A nota (motivo) só aparece para a administração e para a própria pessoa.
    const list = await json(await request(app, 'GET', '/helpdesk/team/absences'))
    expect(list.absences.length).toBe(2)
    const notes = Object.fromEntries(
      list.absences.map((a: { person: { userId: string }; note: string | null }) => [
        a.person.userId,
        a.note,
      ]),
    )
    expect(notes[HELENA.userId]).toBe('Consulta médica')
    expect(notes[JULIO.userId]).toBeNull()
    const adm = await json(
      await request(app, 'GET', '/helpdesk/team/absences', { headers: admin() }),
    )
    expect(adm.absences.map((a: { note: string }) => a.note).sort()).toEqual([
      'Consulta médica',
      'Licença',
    ])

    expect((await request(app, 'DELETE', `/helpdesk/team/absences/${outra.id}`)).status).toBe(403)
    expect((await request(app, 'DELETE', `/helpdesk/team/absences/${absence.id}`)).status).toBe(200)
    expect((await request(app, 'DELETE', `/helpdesk/team/absences/${absence.id}`)).status).toBe(404)
  })

  test('ausências que já acabaram não aparecem', async () => {
    const { app, repos } = buildTestApp()
    await repos.team.addAbsence({
      id: '55555555-5555-4555-8555-555555555555',
      person: JULIO,
      startsOn: daysFromToday(-5),
      endsOn: daysFromToday(-1),
      coveredBy: null,
      note: null,
      createdBy: HELENA,
      createdAt: new Date().toISOString(),
    })
    const list = await json(await request(app, 'GET', '/helpdesk/team/absences'))
    expect(list.absences).toEqual([])
  })

  test('datas que não existem, volta antes da saída e cobertura fora da equipe são recusadas', async () => {
    const { app } = await appComEquipe()
    for (const body of [
      { person: HELENA, startsOn: daysFromToday(1), endsOn: daysFromToday(0), coveredBy: null },
      { person: HELENA, startsOn: '2026-02-30', endsOn: '2026-03-02', coveredBy: null },
      { person: HELENA, startsOn: daysFromToday(0), endsOn: daysFromToday(1), coveredBy: HELENA },
      { person: HELENA, startsOn: daysFromToday(0), endsOn: daysFromToday(1), coveredBy: FORA },
    ]) {
      const res = await request(app, 'POST', '/helpdesk/team/absences', { body })
      expect(res.status).toBe(400)
    }
  })
})

describe('"Passar para"', () => {
  test('a equipe passa um item, consulta e desfaz; o nome é o do cadastro', async () => {
    const { app } = await appComEquipe()
    const itemKey = 'projetos:studio:bloco-1:aluno-2'
    const put = await request(app, 'PUT', '/helpdesk/team/assignments', {
      body: { itemKey, queue: 'projetos', assignee: { ...JULIO, name: 'Outro nome' } },
    })
    expect(put.status).toBe(200)
    const saved = await json(put)
    expect(saved.assignedBy.userId).toBe(STAFF_USER_ID)
    expect(saved.assignee).toEqual(JULIO)

    const lookup = await json(
      await request(app, 'POST', '/helpdesk/team/assignments/lookup', {
        body: { itemKeys: [itemKey, 'ajuda:ticket:x'] },
      }),
    )
    expect(lookup.assignments.map((a: { assignee: unknown }) => a.assignee)).toEqual([JULIO])

    // Passar de novo troca quem recebeu, sem duplicar.
    await request(app, 'PUT', '/helpdesk/team/assignments', {
      body: { itemKey, queue: 'projetos', assignee: HELENA },
    })
    const again = await json(
      await request(app, 'POST', '/helpdesk/team/assignments/lookup', {
        body: { itemKeys: [itemKey] },
      }),
    )
    expect(again.assignments.map((a: { assignee: unknown }) => a.assignee)).toEqual([HELENA])

    const cleared = await json(
      await request(app, 'POST', '/helpdesk/team/assignments/clear', { body: { itemKey } }),
    )
    expect(cleared).toEqual({ cleared: true })
  })

  test('quem recebe precisa estar no cadastro da equipe', async () => {
    const { app } = await appComEquipe()
    const res = await request(app, 'PUT', '/helpdesk/team/assignments', {
      body: { itemKey: 'ajuda:ticket:t-9', queue: 'ajuda', assignee: FORA },
    })
    expect(res.status).toBe(400)
  })

  test('caso protegido: só a administração passa, e a equipe nem vê que foi passado', async () => {
    const { app, repos } = await appComEquipe()
    const ticketId = '55555555-5555-4555-8555-555555555555'
    repos.tickets.rows.set(
      ticketId,
      makeTicket({ id: ticketId, purpose: 'safety', protection: 'protected' }),
    )
    await request(app, 'PUT', `/helpdesk/team/members/${ADMIN_SUBSTITUTE.userId}`, {
      headers: admin(),
      body: { name: ADMIN_SUBSTITUTE.name, active: true, plannedHours: 20, reserveHours: 0 },
    })
    const itemKey = `protegidos:chamado:${ticketId}`
    const body = { itemKey, queue: 'protegidos', assignee: ADMIN_SUBSTITUTE }
    expect((await request(app, 'PUT', '/helpdesk/team/assignments', { body })).status).toBe(403)
    expect(
      (await request(app, 'PUT', '/helpdesk/team/assignments', { headers: admin(), body })).status,
    ).toBe(200)
    const staffLookup = await json(
      await request(app, 'POST', '/helpdesk/team/assignments/lookup', {
        body: { itemKeys: [itemKey] },
      }),
    )
    expect(staffLookup.assignments).toEqual([])
    expect(
      (await request(app, 'POST', '/helpdesk/team/assignments/clear', { body: { itemKey } }))
        .status,
    ).toBe(403)
  })

  test('caso protegido: quem foi afastado não consulta, não passa, não recebe e não desfaz', async () => {
    const { app, repos } = await appComEquipe()
    const ticketId = '88888888-8888-4888-8888-888888888888'
    const itemKey = `protegidos:chamado:${ticketId}`
    const afastado = '66666666-6666-4666-8666-666666666666'
    const adminAfastado = () =>
      staffHeaders({ 'x-auth-user-id': afastado, 'x-auth-user-role': 'admin' })
    repos.tickets.rows.set(
      ticketId,
      makeTicket({ id: ticketId, purpose: 'safety', protection: 'protected' }),
    )
    await request(app, 'PUT', `/helpdesk/team/members/${ADMIN_SUBSTITUTE.userId}`, {
      headers: admin(),
      body: { name: ADMIN_SUBSTITUTE.name, active: true, plannedHours: 20, reserveHours: 0 },
    })
    repos.team.hiddenProtected.add(`${ticketId}:${afastado}`)
    // A administração que pode ver passa para outra administradora atual.
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: admin(),
          body: { itemKey, queue: 'protegidos', assignee: ADMIN_SUBSTITUTE },
        })
      ).status,
    ).toBe(200)
    // Quem foi afastado nem sabe com quem o caso está.
    const lookup = await json(
      await request(app, 'POST', '/helpdesk/team/assignments/lookup', {
        headers: adminAfastado(),
        body: { itemKeys: [itemKey] },
      }),
    )
    expect(lookup.assignments).toEqual([])
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: adminAfastado(),
          body: { itemKey, queue: 'protegidos', assignee: ADMIN_SUBSTITUTE },
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await request(app, 'POST', '/helpdesk/team/assignments/clear', {
          headers: adminAfastado(),
          body: { itemKey },
        })
      ).status,
    ).toBe(404)
    // Também não dá para passar o caso a quem foi afastado.
    repos.team.hiddenProtected.add(`${ticketId}:${ADMIN_SUBSTITUTE.userId}`)
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          headers: admin(),
          body: { itemKey, queue: 'protegidos', assignee: ADMIN_SUBSTITUTE },
        })
      ).status,
    ).toBe(403)
  })

  test('declarar outra fila não abre o caso protegido para a equipe', async () => {
    const { app, repos } = await appComEquipe()
    const itemKey = 'protegidos:report:abc'
    const res = await request(app, 'PUT', '/helpdesk/team/assignments', {
      body: { itemKey, queue: 'ajuda', assignee: HELENA },
    })
    expect(res.status).toBe(400)
    expect(repos.team.assignments.size).toBe(0)
    expect(
      (await request(app, 'POST', '/helpdesk/team/assignments/clear', { body: { itemKey } }))
        .status,
    ).toBe(403)
  })

  test('chave inválida e lista grande demais são recusadas', async () => {
    const { app } = await appComEquipe()
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/assignments', {
          body: { itemKey: 'projetos/../x', queue: 'projetos', assignee: JULIO },
        })
      ).status,
    ).toBe(400)
    const keys = Array.from({ length: 301 }, (_, i) => `ajuda:ticket:${i}`)
    expect(
      (
        await request(app, 'POST', '/helpdesk/team/assignments/lookup', {
          body: { itemKeys: keys },
        })
      ).status,
    ).toBe(400)
  })
})

describe('cotação do dólar dos custos', () => {
  test('nasce vazia; só a administração muda; a equipe lê; fora da faixa é recusada', async () => {
    const { app } = buildTestApp()
    expect(await json(await request(app, 'GET', '/helpdesk/team/settings'))).toEqual({
      usdBrlRateCents: null,
      updatedBy: null,
      updatedAt: null,
    })
    expect(
      (
        await request(app, 'PUT', '/helpdesk/team/settings', {
          body: { usdBrlRateCents: 540 },
        })
      ).status,
    ).toBe(403)
    const saved = await request(app, 'PUT', '/helpdesk/team/settings', {
      headers: admin(),
      body: { usdBrlRateCents: 540 },
    })
    expect(saved.status).toBe(200)
    const read = await json(await request(app, 'GET', '/helpdesk/team/settings'))
    expect(read).toMatchObject({ usdBrlRateCents: 540, updatedBy: { userId: ADMIN_ID } })
    for (const body of [{ usdBrlRateCents: 99 }, { usdBrlRateCents: 5.4 }, { rate: 540 }])
      expect(
        (await request(app, 'PUT', '/helpdesk/team/settings', { headers: admin(), body })).status,
      ).toBe(400)
  })
})
