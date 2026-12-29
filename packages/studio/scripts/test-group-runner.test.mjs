import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runStudioTestGroups } from './test-group-runner.mjs'

const groups = new Map([
  ['first', ['./first.test.ts']],
  ['second', ['./second.test.ts']],
  ['third', ['./third.test.ts']],
])

function run(results) {
  const calls = []
  const logs = []
  const code = runStudioTestGroups(groups, {
    cwd: '/qa',
    execute(command, args, options) {
      calls.push({ command, args, options })
      return results[calls.length - 1]
    },
    log(message) {
      logs.push(message)
    },
  })
  return { code, calls, logs }
}

test('all successful groups preserve their order, fresh processes and exit zero', () => {
  const result = run([{ status: 0 }, { status: 0 }, { status: 0 }])
  assert.equal(result.code, 0)
  assert.deepEqual(
    result.calls,
    [...groups.values()].map((paths) => ({
      command: 'bun',
      args: ['test', ...paths],
      options: { cwd: '/qa', stdio: 'inherit' },
    })),
  )
  assert.equal(
    result.logs.some((line) => line.startsWith('Studio failed groups:')),
    false,
  )
})

test('failures in first and last groups do not skip the middle and cannot approve the suite', () => {
  const result = run([{ status: 1 }, { status: 0 }, { status: 2 }])
  assert.equal(result.code, 1)
  assert.equal(result.calls.length, 3)
  assert.deepEqual(JSON.parse(result.logs.at(-1).slice('Studio failed groups: '.length)), [
    { group: 'first', status: 1, signal: null },
    { group: 'third', status: 2, signal: null },
  ])
})

test('a signalled child with no exit status is a failure and later groups still run', () => {
  const result = run([{ status: null, signal: 'SIGTERM' }, { status: 0 }, { status: 0 }])
  assert.equal(result.code, 1)
  assert.equal(result.calls.length, 3)
  assert.deepEqual(JSON.parse(result.logs.at(-1).slice('Studio failed groups: '.length)), [
    { group: 'first', status: null, signal: 'SIGTERM' },
  ])
})

test('an unavailable test executable propagates its infrastructure error immediately', () => {
  const failure = new Error('spawn failed')
  let attempts = 0
  assert.throws(
    () =>
      runStudioTestGroups(groups, {
        cwd: '/qa',
        execute() {
          attempts++
          return { error: failure }
        },
        log() {},
      }),
    (error) => error === failure,
  )
  assert.equal(attempts, 1)
})
