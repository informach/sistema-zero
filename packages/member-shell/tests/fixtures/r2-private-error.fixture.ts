import { expect, mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { S3Client } from '@aws-sdk/client-s3'

mock.module('server-only', () => ({}))
const storage = await import('../../src/server/r2')
const marker = 'PRIVATE_SENTINEL_DO_NOT_LOG'
const key = `activity-demos/v2/${marker}/project.json`
const input = { key, body: new TextEncoder().encode(marker), contentType: 'application/json' }

function error(name = 'AccessDenied', status = 503) {
  return Object.assign(new Error(`SDK payload ${marker}`), {
    name,
    $metadata: { httpStatusCode: status },
    request: { url: `https://${marker}.invalid/private`, body: marker },
    identity: marker,
  })
}
const operations = [
  { name: 'GET', run: () => storage.r2GetObjectPrivate(key) },
  { name: 'HEAD', run: () => storage.r2HeadObjectPrivate(key) },
  { name: 'PUT', run: () => storage.r2PutObjectPrivate(input) },
  { name: 'CREATE', run: () => storage.r2CreateObjectPrivate(input) },
  { name: 'REPLACE', run: () => storage.r2ReplaceObjectPrivate(input, 'checked-version') },
]

test.each(
  operations,
)('$name logs/causes contain only bounded safe diagnostics, never key/body/SDK object', async ({
  run,
}) => {
  const logs: unknown[][] = []
  const send = spyOn(S3Client.prototype, 'send').mockImplementation(async () => {
    throw error()
  })
  const log = spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    logs.push(args)
  })
  try {
    const failure = await run().then(
      () => null,
      (error) => error,
    )
    expect(failure instanceof Error).toBe(true)
    expect(inspect({ logs, failure }, { depth: 20, showHidden: true }).includes(marker)).toBe(false)
    expect(logs).toHaveLength(1)
    expect(inspect(logs).includes('AccessDenied')).toBe(true)
    expect(inspect(logs).includes('503')).toBe(true)
  } finally {
    send.mockRestore()
    log.mockRestore()
  }
})

test('GET 404 remains typed and carries no raw SDK cause', async () => {
  const send = spyOn(S3Client.prototype, 'send').mockImplementation(async () => {
    throw error('NoSuchKey', 404)
  })
  const log = spyOn(console, 'error').mockImplementation(() => {})
  try {
    const failure = await storage.r2GetObjectPrivate(key).then(
      () => null,
      (error) => error,
    )
    expect(failure instanceof storage.PrivateObjectNotFoundError).toBe(true)
    expect(inspect(failure, { depth: 20, showHidden: true }).includes(marker)).toBe(false)
    expect(log).not.toHaveBeenCalled()
  } finally {
    send.mockRestore()
    log.mockRestore()
  }
})

test('HEAD 404 remains a factual absence without logging private details', async () => {
  const send = spyOn(S3Client.prototype, 'send').mockImplementation(async () => {
    throw error('NotFound', 404)
  })
  const log = spyOn(console, 'error').mockImplementation(() => {})
  try {
    expect(await storage.r2HeadObjectPrivate(key)).toBe(null)
    expect(log).not.toHaveBeenCalled()
  } finally {
    send.mockRestore()
    log.mockRestore()
  }
})

function commandInput(value: unknown) {
  if (
    !value ||
    typeof value !== 'object' ||
    !('input' in value) ||
    !value.input ||
    typeof value.input !== 'object'
  )
    throw new Error('Expected actual SDK command')
  return Object.fromEntries(Object.entries(value.input))
}
test.each([
  'CREATE',
  'REPLACE',
] as const)('%s 412 preserves conditional protocol and false result', async (operation) => {
  const commands: unknown[] = []
  const send = spyOn(S3Client.prototype, 'send').mockImplementation(async (command) => {
    commands.push(command)
    throw error('PreconditionFailed', 412)
  })
  const log = spyOn(console, 'error').mockImplementation(() => {})
  try {
    const result =
      operation === 'CREATE'
        ? await storage.r2CreateObjectPrivate(input)
        : await storage.r2ReplaceObjectPrivate(input, 'checked-version')
    expect(result).toBe(false)
    expect(log).not.toHaveBeenCalled()
    const command = commandInput(commands[0])
    expect(command.Key).toBe(key)
    expect(command[operation === 'CREATE' ? 'IfNoneMatch' : 'IfMatch']).toBe(
      operation === 'CREATE' ? '*' : '"checked-version"',
    )
  } finally {
    send.mockRestore()
    log.mockRestore()
  }
})

test('an unrecognized SDK error name/message never becomes a diagnostic code', async () => {
  const logs: unknown[][] = []
  const send = spyOn(S3Client.prototype, 'send').mockImplementation(async () => {
    throw error(marker, 503)
  })
  const log = spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    logs.push(args)
  })
  try {
    const failure = await storage.r2HeadObjectPrivate(key).then(
      () => null,
      (error) => error,
    )
    expect(inspect({ logs, failure }, { depth: 20, showHidden: true }).includes(marker)).toBe(false)
  } finally {
    send.mockRestore()
    log.mockRestore()
  }
})
