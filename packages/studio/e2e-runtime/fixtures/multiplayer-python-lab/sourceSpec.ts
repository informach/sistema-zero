import { turtleProjectSource } from '../../../src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import { PYTHON_AUTHORING_PROGRAM } from '../multiplayer-python-authoring/program'

/** As regras da partida da família em `sz.rules.*` e o programa que vincula as tartarugas. */
export const labTurtleSource = () => turtleProjectSource('cooperative', PYTHON_AUTHORING_PROGRAM)
