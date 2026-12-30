/**
 * MP-49: as provas do pacote local com o CPython e o wasmtime de verdade.
 *
 * 1. Monta exportações reais (regras das fixtures compiladas pela plataforma, kernel qualificado)
 *    para as três famílias de regras (Turtle, naves e parque 3D) nos três modos.
 * 2. Roda `testes/test_servidor.py` e `testes/test_partida.py` (servidor real, quatro clientes,
 *    quinto recusado, reconexão sem placar duplicado, kernel/regras/código alterados, mensagens
 *    fora do protocolo, combustível e memória do kernel, o `sz` com a sala).
 * 3. Roda a paridade com a sala online (`scripts/paridade.ts`) em cada exportação.
 * 4. MP-53 (`testes/test_versoes.py`): kernel adulterado recusado pelo manifesto do lançamento, a
 *    versão mínima de Python, outra versão do protocolo ou do kernel na rede de casa e o download
 *    antigo aberto depois de uma atualização.
 * 5. MP-58 (`testes/test_deltas.py`): o `delta.py` com os casos do Core, o protocolo 2 (deltas) e o 1
 *    na mesma sala, e o pacote novo com a sala e o cliente do lançamento anterior.
 *
 * Uso: bun scripts/testar-nativo.ts --python <CPython 3.14.2 com o wasmtime do requisitos-multiplayer.txt>
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { MODOS, montarEnsaio } from '../../../scripts/multiplayer/pacote-local'
import type { PythonMultiplayerEngineId } from '../../studio/src/export/pythonMultiplayerLocal'

const indice = process.argv.indexOf('--python')
const python = indice >= 0 ? process.argv[indice + 1] : undefined
if (!python) throw new Error('Informe --python <CPython 3.14.2 com o wasmtime>.')
const aqui = resolve(import.meta.dir, '..')
const trabalho = mkdtempSync(join(tmpdir(), 'sz-mp49-nativo-'))

function rodar(comando: string, args: string[], env: Record<string, string> = {}) {
  console.log(`\n$ ${[comando, ...args].join(' ')}`)
  const resultado = spawnSync(comando, args, {
    cwd: aqui,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    timeout: 900_000,
  })
  if (resultado.status !== 0)
    throw new Error(`Falhou (${resultado.status}): ${comando} ${args.join(' ')}`)
}

try {
  // As três famílias de regras: Turtle, naves (Pygame Zero, pygame-ce e Raylib 2D) e parque 3D.
  const familias: PythonMultiplayerEngineId[] = [
    'python-turtle',
    'python-pgzero',
    'python-raylib-3d',
  ]
  const pastas: string[] = []
  for (const motor of familias)
    for (const modo of MODOS) {
      const destino = join(trabalho, `${motor}-${modo}`)
      await montarEnsaio({ motor, modo, programa: '', destino })
      pastas.push(destino)
    }
  const turtle = join(trabalho, 'python-turtle-cooperative')
  for (const teste of [
    'testes/test_servidor.py',
    'testes/test_partida.py',
    'testes/test_versoes.py',
    'testes/test_deltas.py',
  ])
    rodar(python, ['-I', '-B', '-X', 'utf8', teste], { SZ_MP_ENSAIO: turtle })
  for (const pasta of pastas) rodar(process.execPath, ['scripts/paridade.ts', python, pasta, '400'])
  console.log(JSON.stringify({ nativo: 'ok', paridades: pastas.length }))
} finally {
  rmSync(trabalho, { recursive: true, force: true })
}
