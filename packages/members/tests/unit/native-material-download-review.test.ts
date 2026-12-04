import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { nativeMaterialDownloadFixture } from '../support/native-material-download-fixture'

test('the native writer records required items once and optional files remain downloadable', async () => {
  const f = await nativeMaterialDownloadFixture()
  expect(await f.service.material(f.request, { ...f.command, itemId: f.optionalItem })).toEqual({
    required: false,
  })
  expect(f.writes).toEqual([])
  const first = await f.service.material(f.request, f.command)
  expect(first).toMatchObject({
    required: true,
    progress: { answers: { downloadedMaterialItemIds: [f.command.itemId] } },
  })
  expect(f.writes).toHaveLength(1)
  expect(f.writes[0]?.context).toMatchObject({ kind: 'adult_account', accountId: f.accountId })
  expect(await f.service.material(f.request, f.command)).toEqual(first)
})

test('a different receipt session and an expired original receipt cannot reach the native writer', async () => {
  const f = await nativeMaterialDownloadFixture()
  expect(
    await f.service
      .material(f.request, {
        ...f.command,
        readReceipt: {
          ...f.command.readReceipt,
          authority: {
            ...f.command.readReceipt.authority,
            actor: { userId: f.accountId, sessionId: randomUUID() },
          },
        },
      })
      .then(
        () => null,
        (error: unknown) => error,
      ),
  ).toMatchObject({ code: 'LEARNING_IDENTITY_UNAVAILABLE' })
  f.setNow(f.base + 1500)
  expect(
    await f.service.material(f.request, f.command).then(
      () => null,
      (error: unknown) => error,
    ),
  ).toMatchObject({ code: 'LEARNING_IDENTITY_UNAVAILABLE' })
  expect(f.writes).toEqual([])
})
