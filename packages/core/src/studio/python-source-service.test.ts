import { expect, test } from 'bun:test'
import { pythonSourceFixture } from '../../tests/fixtures/python-source'
import {
  createStudioPythonSourceReceipt,
  studioPythonSourceJobId,
  verifyStudioPythonSourceOpen,
  verifyStudioPythonSourceReceipt,
  verifyStudioPythonSourceReference,
} from './python-source-service'
import { StudioPythonInputReferenceSchema } from './python-validation-input'

test('private nonce captures immutable protected context and does not impersonate project inputs', async () => {
  const f = await pythonSourceFixture()
  expect(await verifyStudioPythonSourceOpen(f.open)).toEqual(f.open)
  expect(await verifyStudioPythonSourceReference(f.reference)).toEqual(f.reference)
  expect(StudioPythonInputReferenceSchema.safeParse(f.reference).success).toBe(false)
  expect(await studioPythonSourceJobId({ ...f.scope, requestSha256: '0'.repeat(64) })).toBe(
    f.reference.jobId,
  )
  expect(await studioPythonSourceJobId({ ...f.scope, owner: '0'.repeat(64) })).not.toBe(
    f.reference.jobId,
  )
  await expect(
    verifyStudioPythonSourceReference({ ...f.reference, jobId: '0'.repeat(64) }),
  ).rejects.toThrow()
  const pending = verifyStudioPythonSourceOpen(f.open)
  f.open.batch.contextSha256 = '0'.repeat(64)
  expect((await pending).batch.contextSha256).toBe('e'.repeat(64))
  await expect(verifyStudioPythonSourceOpen(f.open)).rejects.toThrow()
})
test('private admission rejects expired, future, renewed and mismatched compiler contexts', async () => {
  const f = await pythonSourceFixture()
  for (const candidate of [
    { ...f.open, expiresAt: f.open.expiresAt + 1 },
    { ...f.open, requestSha256: '0'.repeat(64) },
    {
      ...f.open,
      compilerSelection: { ...f.open.compilerSelection, manifestSha256: '0'.repeat(64) },
    },
    { ...f.open, grant: true },
  ])
    await expect(verifyStudioPythonSourceOpen(candidate)).rejects.toThrow()
  await expect(verifyStudioPythonSourceOpen(f.open, f.open.expiresAt)).rejects.toThrow()
  await expect(verifyStudioPythonSourceOpen(f.open, f.open.issuedAt - 5001)).rejects.toThrow()
})
test('syntax receipt binds compiler, learner revision and coordinator but grants no correctness', async () => {
  const f = await pythonSourceFixture()
  const receipt = await createStudioPythonSourceReceipt(f.proof)
  expect(await verifyStudioPythonSourceReceipt(receipt)).toEqual(receipt)
  for (const candidate of [
    { ...receipt, reportSha256: '0'.repeat(64) },
    { ...receipt, learner: { ...receipt.learner, pythonVersion: '3.12.0' } },
    { ...receipt, compiler: { ...receipt.compiler, manifestSha256: '0'.repeat(64) } },
    { ...receipt, reference: { ...receipt.reference, jobId: '0'.repeat(64) } },
    { ...receipt, passed: true },
  ])
    await expect(verifyStudioPythonSourceReceipt(candidate)).rejects.toThrow()
})
