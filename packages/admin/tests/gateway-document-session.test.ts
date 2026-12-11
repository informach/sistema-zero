import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('a chamada sensível conserva o SID do documento antes e depois da renovação', () => {
  runAdminFixture('gateway-document-session.fixture.ts')
})
