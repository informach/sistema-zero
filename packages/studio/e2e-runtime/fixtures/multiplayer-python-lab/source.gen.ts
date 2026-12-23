/** Gera `source.json` (o main.py da bancada do laboratório): `bun e2e-runtime/fixtures/multiplayer-python-lab/source.gen.ts`. */
import { writeFileSync } from 'node:fs'
import { labPgzeroSource, labPygameSource, labTurtleSource } from './sourceSpec'

writeFileSync(
  new URL('./source.json', import.meta.url),
  `${JSON.stringify({ 'main.py': labTurtleSource(), pgzero: labPgzeroSource(), pygame: labPygameSource() }, null, 2)}\n`,
)
