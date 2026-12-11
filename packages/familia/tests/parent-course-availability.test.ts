import { test } from 'bun:test'
import { runBunFixture } from './support/run-fixture'

test(
  'SSR distingue indisponibilidade parental de catálogo vazio e de bloqueio comercial',
  () => runBunFixture('parent-course-availability.fixture.tsx'),
  30000,
)
