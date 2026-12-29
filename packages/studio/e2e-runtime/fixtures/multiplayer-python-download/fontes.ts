/**
 * MP-49 (simulado): os jogos que o spec do "Baixar o código" abre no editor, um por motor. Cada um
 * é o projeto de uma criança: as regras da fixture do motor em `sz.rules.*` (MP-39 a MP-43) e,
 * depois delas, o programa do ensaio do pacote local (`scripts/multiplayer/pacote-local-programas.ts`),
 * o mesmo jogo que o pacote baixado roda depois na rede de casa. Um modo por motor, para os três
 * modos aparecerem nos downloads.
 *
 * Uso (em packages/studio): bun e2e-runtime/fixtures/multiplayer-python-download/fontes.ts <saida.json>
 */
import { writeFileSync } from 'node:fs'
import { regrasDaFixture } from '../../../../../scripts/multiplayer/pacote-local'
import { programaDoEnsaio } from '../../../../../scripts/multiplayer/pacote-local-programas'
import {
  currentRelease,
  localPackageVersion,
} from '../../../../../scripts/multiplayer/sdk-release-deps'
import type { PythonMultiplayerEngineId } from '../../../src/export/pythonMultiplayerLocal'
import { pythonFixtureSource } from '../../../src/python/extensions/multiplayer/__tests__/harness'
import { MOTORES_PYTHON_DA_BANCADA } from './motores'

/** Um modo por motor, para os três modos aparecerem nos downloads. */
const JOGOS_PARA_BAIXAR = [
  { ...MOTORES_PYTHON_DA_BANCADA['python-turtle']!, modo: 'cooperative' },
  { ...MOTORES_PYTHON_DA_BANCADA['python-pgzero']!, modo: 'competitive-action' },
  { ...MOTORES_PYTHON_DA_BANCADA['python-pygame']!, modo: 'cooperative' },
  { ...MOTORES_PYTHON_DA_BANCADA['python-raylib-2d']!, modo: 'turn-based' },
  { ...MOTORES_PYTHON_DA_BANCADA['python-raylib-3d']!, modo: 'cooperative' },
] as const

const saida = process.argv[2]
if (!saida) throw new Error('Uso: bun fontes.ts <saida.json>')
const jogos = JOGOS_PARA_BAIXAR.map((jogo) => ({
  ...jogo,
  // O nome do projeto vira o nome do zip ("<nome>.zip").
  nome: `rede-de-casa-${jogo.bancada}`,
  fonte: `${pythonFixtureSource(regrasDaFixture(jogo.motor as PythonMultiplayerEngineId, jogo.modo))}\n${programaDoEnsaio(jogo.motor as PythonMultiplayerEngineId, jogo.modo)}`,
}))
// O que o versao.json de todo zip baixado tem que dizer: o lançamento atual da biblioteca.
const lancamento = localPackageVersion(currentRelease().manifest)
writeFileSync(saida, `${JSON.stringify({ jogos, lancamento }, null, 2)}\n`)
console.log(`${jogos.length} jogos em ${saida}`)
