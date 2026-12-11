import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('renovação operacional confere sessão, origem e recibos nas APIs HTTP nativas', () => {
  runAdminFixture('family-renewal-review-bff.fixture.ts')
}, 60000)
