import { TURTLE_APPEARANCE } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/appearance'
import {
  compileTurtleRules,
  TURTLE_PALETTE,
  turtleProjectSource,
} from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import { simulatorControls } from '../../../src/official-extensions/multiplayer/simulator/rulesControls'
import { PYTHON_AUTHORING_PROGRAM } from './program'

const kernelHash = process.argv[2]
if (!kernelHash || !/^[a-f0-9]{64}$/.test(kernelHash))
  throw new Error('Expected qualified kernel hash')
const compiled = await compileTurtleRules('cooperative', kernelHash, PYTHON_AUTHORING_PROGRAM)
const controls = simulatorControls(compiled.rules)
process.stdout.write(
  JSON.stringify({
    source: turtleProjectSource('cooperative', PYTHON_AUTHORING_PROGRAM),
    rules: compiled.rules,
    declarationRules: compiled.declared,
    presentation: JSON.stringify({
      version: 1,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      drawingBudget: 32,
      controls: { movement: controls.movement, buttons: controls.buttons, keys: { ' ': 'marcar' } },
    }),
  }),
)
