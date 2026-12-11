import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('as recusas da prova ficam na interface e a sessão expirada pede login', () => {
  runAdminFixture('api-step-up-refusal.fixture.ts')
}, 60_000)
