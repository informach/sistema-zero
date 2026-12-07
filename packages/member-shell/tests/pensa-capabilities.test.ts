import { expect, mock, test } from 'bun:test'
import { MOLDA_TOOL_FAMILIES } from '@sistemazero/molda/tools'
import { learnerToolsFixture, staffToolsFixture } from './fixtures/learner-tools'
import {
  PENSA_ACTOR,
  PENSA_USER,
  pensaContext,
  pensaContextMembers,
  pensaId,
  pensaTools,
} from './pensa-fixtures'

mock.module('server-only', () => ({}))
const { loadPensaContext } = await import('../src/server/pensa/context')
const { PensaUnavailable } = await import('../src/server/pensa/errors')

test('current capabilities use earned blocks and never borrow the observer staff privilege', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  const facts = (await members.pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)).body
  facts.code.profileId = pensaId(72)
  facts.code.level = 'coder'
  facts.code.tools = pensaTools(['studio', 'pinta'])
  facts.code.blocks = ['sz_g2d_setup_stage', 'sz_g2d_top_down']
  facts.art = [
    {
      profileId: PENSA_ACTOR.profileId,
      level: 'explorer',
      tools: pensaTools(['studio', 'pinta', 'molda']),
      access: { pinta: true, molda: true },
    },
  ]
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const actual = await loadPensaContext(
    members,
    { ...PENSA_USER, role: 'staff' },
    PENSA_ACTOR,
    context.view.project.id,
    '',
  )
  const programmer = actual.capabilities.participants.find(
    (person) => person.profileId === facts.code.profileId,
  )
  expect(programmer?.blockIds).toEqual(['sz_g2d_setup_stage', 'sz_g2d_top_down'])
  expect(programmer?.molda).toBe(false)
  expect(
    actual.capabilities.participants.find((person) => person.profileId === PENSA_ACTOR.profileId)
      ?.molda,
  ).toBe(true)
})

test('resource lookup failure remains unavailable instead of becoming a blocked capability', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  members.pensaTeamCapabilities = async () => {
    throw new Error('service offline')
  }
  await expect(
    loadPensaContext(members, PENSA_USER, PENSA_ACTOR, context.view.project.id, ''),
  ).rejects.toThrow('conferir os recursos')
})

test('project polling does not search lesson material or call an AI provider', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  members.zappyKnowledgeSearch = mock(async () => ({ status: 200, body: { hits: [] } }))
  await loadPensaContext(members, PENSA_USER, PENSA_ACTOR, context.view.project.id, '')
  expect(members.zappyKnowledgeSearch).not.toHaveBeenCalled()
})

test('lesson excerpts never enter the model context when current course access cannot be confirmed', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  members.zappyKnowledgeSearch = async () => ({
    status: 200,
    body: {
      hits: [
        {
          kind: 'lesson',
          courseId: pensaId(80),
          courseSlug: 'private-course',
          courseTitle: 'Curso privado',
          lessonId: pensaId(81),
          lessonTitle: 'Cartas',
          sourceType: 'rich-text',
          content: 'PRIVATE PAID LESSON BODY',
        },
      ],
    },
  })
  members.getMyCourseReadonly = async () => {
    throw new Error('access service unavailable')
  }
  const actual = await loadPensaContext(
    members,
    PENSA_USER,
    PENSA_ACTOR,
    context.view.project.id,
    'jogo da memória',
  )
  expect(actual.sources).toEqual([])
  expect(actual.references.find((reference) => reference.id === pensaId(81))?.href).toBeNull()
  expect(JSON.stringify(actual)).not.toContain('PRIVATE PAID LESSON BODY')
})

test('Pensa resources and Molda bands follow each participant capabilities rather than fixed ranks', async () => {
  const context = pensaContext(),
    members = pensaContextMembers(context)
  const facts = (await members.pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)).body
  facts.code.level = 'noob'
  facts.code.tools = pensaTools(['studio', 'ai', 'pensa', 'molda', 'molda-intermediate'])
  facts.code.access.molda = true
  facts.art = [
    {
      profileId: pensaId(72),
      level: 'god',
      tools: pensaTools([]),
      access: { pinta: true, molda: true },
    },
  ]
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const actual = await loadPensaContext(
    members,
    PENSA_USER,
    PENSA_ACTOR,
    context.view.project.id,
    '',
  )
  const programmer = actual.capabilities.participants.find(
    (p) => p.profileId === PENSA_ACTOR.profileId,
  )
  expect(programmer).toMatchObject({
    rank: 'noob',
    studio: true,
    tutor: true,
    molda: true,
    pinta: false,
  })
  expect(programmer?.moldaTools).toContain('model.pieces')
  expect(programmer?.moldaTools).toContain('animate.batch')
  expect(programmer?.moldaTools).not.toContain('model.skin')
  const artist = actual.capabilities.participants.find((p) => p.profileId === pensaId(72))
  expect(artist).toMatchObject({
    rank: 'god',
    studio: false,
    pinta: false,
    molda: false,
    tutor: false,
    blockIds: [],
    moldaTools: [],
  })
})

test('own team preview keeps full existing resources without creating a learner rank', async () => {
  const context = pensaContext(),
    members = pensaContextMembers(context)
  const actor = { ...PENSA_ACTOR, privileged: true }
  const user = { ...PENSA_USER, role: 'staff' }
  // The Members preview arrives with every tool, the whole catalog and the ownership released.
  const facts = staffPreviewFacts(await previewFactsSource(context))
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const actual = await loadPensaContext(members, user, actor, context.view.project.id, '')
  expect(actual.capabilities.participants[0]).toMatchObject({
    rank: null,
    studio: true,
    pinta: true,
    molda: true,
    tutor: true,
  })
  expect(actual.capabilities.participants[0]?.blockIds.length).toBeGreaterThan(0)
  expect(actual.capabilities.participants[0]?.moldaTools).toEqual(
    MOLDA_TOOL_FAMILIES.map((tool) => tool.id),
  )
})

test('the staff role never widens the catalog: only the tools Members sent decide', async () => {
  const context = pensaContext(),
    members = pensaContextMembers(context)
  const facts = (await members.pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)).body
  facts.code.tools = pensaTools()
  facts.code.blocks = []
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const staff = await loadPensaContext(
    members,
    { ...PENSA_USER, role: 'admin', activeProfile: undefined, kids: undefined },
    { ...PENSA_ACTOR, privileged: true },
    context.view.project.id,
    '',
  )
  expect(staff.capabilities.participants[0]).toMatchObject({ studio: false, blockIds: [] })
  // The whole catalog does not open ownership Members did not release (a vouched staff profile).
  facts.code.tools = staffToolsFixture()
  facts.code.access = { studio: false, pinta: false, molda: false }
  const notOwned = await loadPensaContext(
    members,
    { ...PENSA_USER, role: 'admin' },
    { ...PENSA_ACTOR, privileged: true },
    context.view.project.id,
    '',
  )
  expect(notOwned.capabilities.participants[0]).toMatchObject({
    studio: false,
    pinta: false,
    molda: false,
  })
})

test('missing or malformed participant tools cannot fabricate Noob or empty-resource success', async () => {
  const context = pensaContext(),
    members = pensaContextMembers(context)
  const facts = (await members.pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)).body
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const load = () => loadPensaContext(members, PENSA_USER, PENSA_ACTOR, context.view.project.id, '')
  const valid = facts.code.tools
  for (const tools of [
    undefined,
    null,
    { ...valid, capabilities: ['magia'] },
    { ...valid, catalog: undefined },
    { capabilities: valid.capabilities },
  ]) {
    facts.code.tools = tools as never
    await expect(load()).rejects.toThrow('conferir as ferramentas de uma pessoa da equipe')
  }
  // The old journey is no longer a source of tools.
  facts.code.tools = undefined as never
  Object.assign(facts.code, { kidsJourney: { earned: { level: 'god', capabilities: ['studio'] } } })
  await expect(load()).rejects.toThrow('conferir as ferramentas de uma pessoa da equipe')
  // An artist without tools is unavailable too, never an artist without resources.
  facts.code.tools = valid
  facts.art = [
    {
      profileId: pensaId(72),
      level: 'god',
      access: { pinta: true, molda: true },
    } as unknown as (typeof facts.art)[number],
  ]
  await expect(load()).rejects.toThrow('conferir as ferramentas de uma pessoa da equipe')
})

test('Pensa uses each adult participant band without borrowing another participant', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  const facts = (await members.pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)).body
  facts.base.project.audience = 'adult'
  // Lote FA: o adulto não tem posto (o members manda `level: null`); as ferramentas decidem.
  facts.code.level = null
  facts.code.tools = learnerToolsFixture(['molda', 'studio'], { band: 'realizador' })
  facts.code.access.molda = true
  facts.art = [
    {
      profileId: pensaId(72),
      level: null,
      access: { pinta: false, molda: true },
      tools: learnerToolsFixture(['molda', 'molda-intermediate', 'molda-professional']),
    },
  ]
  members.pensaTeamCapabilities = async () => ({ status: 200, body: facts })
  const actual = await loadPensaContext(
    members,
    PENSA_USER,
    { ...PENSA_ACTOR, audience: 'adult' },
    context.view.project.id,
    '',
  )
  const programmer = actual.capabilities.participants.find(
    (person) => person.profileId === facts.code.profileId,
  )!
  const artist = actual.capabilities.participants.find(
    (person) => person.profileId === pensaId(72),
  )!
  expect([programmer.rank, artist.rank]).toEqual([null, null])
  expect(programmer.moldaTools).toEqual(
    MOLDA_TOOL_FAMILIES.filter((tool) => tool.band === 'basic').map((tool) => tool.id),
  )
  expect(programmer.tutor).toBe(false)
  expect(artist.moldaTools).toEqual(MOLDA_TOOL_FAMILIES.map((tool) => tool.id))
})

/** The team preview as Members sends it after the session is vouched. */
function staffPreviewFacts(facts: Awaited<ReturnType<typeof previewFactsSource>>) {
  facts.code.level = null
  facts.code.tools = staffToolsFixture()
  facts.code.blocks = []
  facts.code.access = { studio: true, pinta: true, molda: true }
  return facts
}
async function previewFactsSource(context = pensaContext()) {
  return (
    await pensaContextMembers(context).pensaTeamCapabilities(PENSA_ACTOR, context.view.project.id)
  ).body
}

/** A fake Members that answers the preview only to a vouched staff session. */
async function vouchingMembers(context = pensaContext()) {
  const members = pensaContextMembers(context)
  const real = await previewFactsSource(context)
  const preview = staffPreviewFacts(await previewFactsSource(context))
  const sent: unknown[] = []
  members.pensaTeamCapabilities = async (...args) => {
    sent.push(args[2])
    return { status: 200, body: args[2] ? preview : real }
  }
  return { members, sent, real }
}

test('staff in a Kids profile of its OWN account vouches the session and accepts the preview', async () => {
  const context = pensaContext()
  const { members, sent } = await vouchingMembers(context)
  // The Kids app forces staff into a profile: `PENSA_USER` is that student session, with the role kept.
  const actor = { ...PENSA_ACTOR, privileged: true }
  const user = { ...PENSA_USER, role: 'admin' }
  const actual = await loadPensaContext(members, user, actor, context.view.project.id, '')
  expect(sent).toEqual([{ staffSession: 'own-account' }])
  expect(actual.capabilities.participants[0]).toMatchObject({
    rank: null,
    studio: true,
    pinta: true,
    molda: true,
    tutor: true,
  })
})

test('a support session in a staff profile never vouches, so it keeps the real learner tools', async () => {
  const context = pensaContext()
  const { members, sent, real } = await vouchingMembers(context)
  const actor = { ...PENSA_ACTOR, privileged: true }
  const support = {
    ...PENSA_USER,
    role: 'staff',
    kids: undefined,
    act: { sub: pensaId(95), mode: 'readonly' as const },
  }
  // A profile of ANOTHER account, or an inactive staff member, does not vouch either.
  const foreign = { ...PENSA_USER, role: 'staff', activeProfile: { accountId: pensaId(96) } }
  const inactive = { ...PENSA_USER, role: 'staff', status: 'suspended' }
  for (const user of [support, foreign, inactive]) {
    const actual = await loadPensaContext(members, user, actor, context.view.project.id, '')
    expect(actual.capabilities.participants[0]?.rank).toBe('god')
    expect(actual.capabilities.participants[0]?.blockIds).toEqual([...real.code.blocks].sort())
  }
  expect(sent).toEqual([undefined, undefined, undefined])
})

test('defense in depth: the team tools arriving outside a vouched staff session are refused', async () => {
  const context = pensaContext()
  const members = pensaContextMembers(context)
  const preview = staffPreviewFacts(await previewFactsSource(context))
  // A Members that (wrongly) answers the team tools to anyone.
  members.pensaTeamCapabilities = async () => ({ status: 200, body: preview })
  const actor = { ...PENSA_ACTOR, privileged: true }
  const support = {
    ...PENSA_USER,
    role: 'staff',
    kids: undefined,
    act: { sub: pensaId(95), mode: 'readonly' as const },
  }
  const foreign = { ...PENSA_USER, role: 'staff', activeProfile: { accountId: pensaId(96) } }
  const inactive = { ...PENSA_USER, role: 'staff', status: 'suspended' }
  for (const [user, who] of [
    [support, PENSA_ACTOR],
    [foreign, actor],
    [inactive, actor],
    [PENSA_USER, PENSA_ACTOR],
  ] as const) {
    const refused = await loadPensaContext(members, user, who, context.view.project.id, '').then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused).toBeInstanceOf(PensaUnavailable)
  }
})

test('a customer profile is unchanged: no vouch, real tools, earned palette', async () => {
  const context = pensaContext()
  const { members, sent, real } = await vouchingMembers(context)
  const actual = await loadPensaContext(
    members,
    PENSA_USER,
    PENSA_ACTOR,
    context.view.project.id,
    '',
  )
  expect(actual.capabilities.participants[0]?.rank).toBe('god')
  expect(actual.capabilities.participants[0]?.blockIds).toEqual([...real.code.blocks].sort())
  // Even a privileged actor flag from a customer session does not vouch.
  await loadPensaContext(
    members,
    PENSA_USER,
    { ...PENSA_ACTOR, privileged: true },
    context.view.project.id,
    '',
  )
  expect(sent).toEqual([undefined, undefined])
})
