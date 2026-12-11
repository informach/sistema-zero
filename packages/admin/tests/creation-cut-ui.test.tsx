import { test } from 'bun:test'
import { runAdminFixture } from './run-admin-fixture'

test('a virada das criações e a confirmação compartilhada funcionam na interface', () => {
  runAdminFixture('creation-cut-ui.fixture.tsx')
}, 60_000)
