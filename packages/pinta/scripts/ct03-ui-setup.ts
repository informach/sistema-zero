import { mock } from 'bun:test'

// Reuse the editor's real DOM setup; the HTTP fixture needs Bun's native fetch underneath.
const platform = {
  fetch,
  Request,
  Headers,
  AbortController,
  AbortSignal,
  URL,
  URLSearchParams,
  ReadableStream,
  WritableStream,
  TransformStream,
  CompressionStream,
  DecompressionStream,
}
await import('../test-setup')
Object.assign(globalThis, platform)
mock.module('server-only', () => ({}))
