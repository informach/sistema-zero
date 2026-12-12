import { expect, test } from 'bun:test'
import { pythonSdkFixture } from '../../tests/fixtures/python-sdk'
import {
  assertStudioPythonSdkLifetime,
  StudioPythonSdkStateSchema,
  verifyStudioPythonSdkOpen,
  verifyStudioPythonSdkReceipt,
  verifyStudioPythonSdkReference,
  verifyStudioPythonSdkRequest,
} from './python-sdk-service'

test('SDK-only request binds context, original revision, imports and canonical curator with no source upload', async () => {
  const f = await pythonSdkFixture()
  expect(await verifyStudioPythonSdkOpen(f.open)).toEqual(f.open)
  const altered = structuredClone(f.request)
  altered.imports.push('json')
  await expect(verifyStudioPythonSdkRequest(altered)).rejects.toThrow()
  await expect(
    verifyStudioPythonSdkRequest({ ...f.request, source: 'private model' }),
  ).rejects.toThrow()
  await expect(
    verifyStudioPythonSdkRequest({ ...f.request, curatorSha256: 'e'.repeat(64) }),
  ).rejects.toThrow()
  await expect(
    verifyStudioPythonSdkRequest({
      ...f.request,
      target: { ...f.request.target, revision: 'f'.repeat(64) },
    }),
  ).rejects.toThrow()
})
test('SDK purpose, owner/nonce and original runtime selection cannot be exchanged', async () => {
  const f = await pythonSdkFixture()
  await expect(
    verifyStudioPythonSdkOpen({
      ...f.open,
      scope: { ...f.scope, runtimeSelection: { ...f.scope.runtimeSelection, releaseId: 'other' } },
    }),
  ).rejects.toThrow()
  await expect(
    verifyStudioPythonSdkReference({ ...f.reference, kind: 'python-source-analysis' }),
  ).rejects.toThrow()
  await expect(
    verifyStudioPythonSdkReference({
      ...f.reference,
      scope: { ...f.scope, owner: 'b'.repeat(64) },
    }),
  ).rejects.toThrow()
  expect(() => assertStudioPythonSdkLifetime(f.scope, f.scope.expiresAt)).toThrow()
})
test('SDK receipt proves only the exact inventory and context, with coordinator attestation still required', async () => {
  const f = await pythonSdkFixture()
  expect(await verifyStudioPythonSdkReceipt(f.receipt, f.request, f.sdk)).toEqual(f.receipt)
  await expect(
    verifyStudioPythonSdkReceipt({ ...f.receipt, sdkSha256: 'b'.repeat(64) }, f.request, f.sdk),
  ).rejects.toThrow()
  const sdk = structuredClone(f.sdk)
  sdk.modules[0]?.members?.push({ name: 'different', module: null })
  await expect(verifyStudioPythonSdkReceipt(f.receipt, f.request, sdk)).rejects.toThrow()
  const other = await pythonSdkFixture()
  await expect(
    verifyStudioPythonSdkReceipt(
      f.receipt,
      { ...other.request, contextSha256: 'f'.repeat(64) },
      f.sdk,
    ),
  ).rejects.toThrow()
})
test('success requires the sandbox, its confirmed cleanup and a receipt belonging to that generation', async () => {
  const f = await pythonSdkFixture()
  const state = {
    version: 1,
    stateVersion: 1,
    reference: f.reference,
    configuration: f.receipt.configuration,
    status: 'succeeded',
    retired: false,
    sandboxCreated: true,
    cleanupConfirmed: true,
    receipt: f.receipt,
  }
  expect(StudioPythonSdkStateSchema.safeParse(state).success).toBe(true)
  expect(StudioPythonSdkStateSchema.safeParse({ ...state, cleanupConfirmed: false }).success).toBe(
    false,
  )
  expect(StudioPythonSdkStateSchema.safeParse({ ...state, receipt: undefined }).success).toBe(false)
})
