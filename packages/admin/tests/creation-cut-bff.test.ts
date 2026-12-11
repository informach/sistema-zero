import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('a borda da virada e a confirmação de identidade preservam os contratos HTTP', () => {
  runAdminFixture('creation-cut-bff.fixture.ts')
}, 60_000)
