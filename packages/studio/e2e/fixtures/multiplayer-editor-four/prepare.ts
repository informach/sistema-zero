/** Actual compiler in Bun; the browser never imports its Node modules. */
import { MULTIPLAYER_OPERATIONS } from '@sistemazero/core/multiplayer'
import { compileMultiplayerProject } from '../../../src/official-extensions/multiplayer/compiler'
import { prepareEditableStudioProject } from '../../../src/state/editableProjectValidation'
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { hostileAuthorSource } from './hostileAuthorSource'
import { payloadSchema, SAVED_MARKER } from './payload'
import { presentationSource } from './presentationSource'
import { semanticSource } from './semanticProject'

const kernelHash = process.argv[2]
if (!kernelHash || !/^[a-f0-9]{64}$/.test(kernelHash))
  throw new Error('Kernel qualificado ausente.')
const original = familyProject('cooperative', 'game-2d')
const scenario = process.argv[3]
if (scenario) {
  if (scenario === 'hostile')
    original.files['script.js'] = hostileAuthorSource + original.files['script.js']
  else {
    if (scenario !== 'cooperative' && scenario !== 'turn-based')
      throw new Error('Cenário inválido.')
    original.files['script.js'] = semanticSource(scenario)
  }
}
original.files['index.html'] = '<canvas id="tela"></canvas>'
original.files['script.js'] += presentationSource + SAVED_MARKER
const project = await prepareEditableStudioProject(original)
if (!project || project.programmingLanguage === 'python') throw new Error('Projeto inválido.')
const compiled = await compileMultiplayerProject(
  {
    project,
    descriptor: {
      engineId: 'game-2d',
      language: 'javascript',
      engineVersion: '1.0.0',
      adapterVersion: '1.0.0',
      engineHash: 'b'.repeat(64),
      protocolVersion: 1,
    },
    kernelHash,
    minimumPlayers: 2,
  },
  {
    pythonParser: {
      parse: async () => {
        throw new Error('A prova usa JavaScript.')
      },
    },
  },
)
if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
if (scenario === 'turn-based') {
  const mapped = new Set<string | null>(compiled.sourceMap.map((location) => location.blockId))
  for (const operation of Object.keys(MULTIPLAYER_OPERATIONS))
    if (!mapped.has(`multiplayer_${operation}`))
      throw new Error(`Operação ausente no programa compilado: ${operation}`)
}
process.stdout.write(
  JSON.stringify(
    payloadSchema.parse({
      project,
      rules: compiled.rules,
      declarationRules: compiled.declarationRules,
      kernelHash,
      rulesHash: compiled.manifest.rulesHash,
    }),
  ),
)
