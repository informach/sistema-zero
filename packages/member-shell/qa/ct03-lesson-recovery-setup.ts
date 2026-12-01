const platform = { URL, Blob, fetch, Request, Response, AbortController, AbortSignal }
await import('../../pinta/test-setup')
Object.assign(globalThis, platform)
