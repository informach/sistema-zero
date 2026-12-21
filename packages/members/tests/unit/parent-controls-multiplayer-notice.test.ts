import { expect, test } from 'bun:test'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const NOW = new Date('2027-01-10T00:00:00.000Z')

function setup(fail = false) {
  const notices: string[] = []
  const repository = {
    async get() {
      return null
    },
    async save() {
      if (fail) throw new Error('banco fora do ar')
      return { ...DEFAULT_PARENT_CONTROLS, multiplayerParticipate: false }
    },
  }
  const service = new ParentControlsService(
    repository as never,
    () => NOW,
    undefined,
    undefined,
    undefined,
    undefined,
    (profileId) => notices.push(profileId),
  )
  // A guarda é do Auth (testada no próprio fluxo); aqui só importa o que vem depois de gravar.
  service.authorize = (async () => ({ profileId: PROFILE, actor: { userId: ACCOUNT } })) as never
  return { service, notices }
}

test('Multiplayer 5.5c: gravar as chaves dos pais avisa o Multiplayer pela criança, depois de gravar', async () => {
  const { service, notices } = setup()
  await service.save({ userId: ACCOUNT } as never, PROFILE, { multiplayerParticipate: false })
  expect(notices).toEqual([PROFILE])
})

test('Multiplayer 5.5c: gravação que falha não avisa (nada mudou)', async () => {
  const { service, notices } = setup(true)
  await expect(
    service.save({ userId: ACCOUNT } as never, PROFILE, { multiplayerParticipate: false }),
  ).rejects.toThrow('banco fora do ar')
  expect(notices).toEqual([])
})
