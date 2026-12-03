import { expect, test } from 'bun:test'
import { InvalidAuthorityResponseError, readBoundedJsonResponse } from './bounded-json-response'

test('the explicit decoder options preserve UTF-8 BOM handling without allowing invalid UTF-8', async () => {
  const bytes = new TextEncoder().encode('\ufeff{"verified":true}')
  expect(
    await readBoundedJsonResponse(new Response(bytes), bytes.byteLength, AbortSignal.timeout(1000)),
  ).toEqual({ verified: true })
  await expect(
    readBoundedJsonResponse(new Response(new Uint8Array([0xff])), 1, AbortSignal.timeout(1000)),
  ).rejects.toBeInstanceOf(InvalidAuthorityResponseError)
})
