import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('a confirmação de identidade do Admin não repete a prova e mantém o refresh', () => {
  runAdminFixture('session-step-up-no-retry.fixture.ts')
}, 60_000)
