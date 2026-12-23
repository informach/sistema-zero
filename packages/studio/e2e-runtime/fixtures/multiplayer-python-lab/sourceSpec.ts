import { pgzeroProjectSource } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { pygameProjectSource } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/pygame/rules'
import { turtleProjectSource } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import {
  PYTHON_AUTHORING_PROGRAM,
  PYTHON_PGZERO_AUTHORING_PROGRAM,
  PYTHON_PYGAME_AUTHORING_PROGRAM,
} from '../multiplayer-python-authoring/program'

/** As regras da partida da família em `sz.rules.*` e o programa que vincula as tartarugas. */
export const labTurtleSource = () => turtleProjectSource('cooperative', PYTHON_AUTHORING_PROGRAM)
/** O mesmo para o Pygame Zero: as regras das naves e o programa que vincula os Actors. */
export const labPgzeroSource = () =>
  pgzeroProjectSource('cooperative', PYTHON_PGZERO_AUTHORING_PROGRAM)
/** O mesmo para o pygame-ce: as regras das naves e o programa que vincula os Sprites. */
export const labPygameSource = () =>
  pygameProjectSource('cooperative', PYTHON_PYGAME_AUTHORING_PROGRAM)
