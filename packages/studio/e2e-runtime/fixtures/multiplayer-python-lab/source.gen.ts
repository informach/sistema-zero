/** Gera `source.json` (o main.py da bancada do laboratório): `bun e2e-runtime/fixtures/multiplayer-python-lab/source.gen.ts`. */
import { writeFileSync } from 'node:fs'
import {
  labPgzeroSource,
  labPygameSource,
  labRaylib2dSource,
  labRaylib3dSource,
  labTurtleSource,
} from './sourceSpec'

writeFileSync(
  new URL('./source.json', import.meta.url),
  `${JSON.stringify(
    {
      'main.py': labTurtleSource(),
      pgzero: labPgzeroSource(),
      pygame: labPygameSource(),
      raylib2d: labRaylib2dSource(),
      raylib3d: labRaylib3dSource(),
    },
    null,
    2,
  )}\n`,
)
