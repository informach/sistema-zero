import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('a revisão excepcional do Admin preserva sessão, escopo e limites HTTP', () => {
  runAdminFixture('guardian-review-handlers.fixture.ts')
}, 60_000)
