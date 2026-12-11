import { test } from 'bun:test'
import { runBunFixture } from './support/run-fixture'

test(
  'renovação: sessão documental, origem, limites e recibos privados',
  () => runBunFixture('family-renewal-bff.fixture.ts', 'native'),
  30000,
)
