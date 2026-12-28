import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * O conteúdo do computador das atividades, em todas as faixas que já têm missões: cada rodada
 * resolve, recusa o erro com um recado próprio, refaz a conta, e os arquivos gerados estão em dia.
 */
const raiz = resolve(import.meta.dir, '../../..')
const rodar = (arquivo: string, ...args: string[]) => {
  const r = Bun.spawnSync(
    ['bun', `docs/aulas-interativas-tecnico/computador/${arquivo}`, ...args],
    { cwd: raiz, stdout: 'pipe', stderr: 'pipe' },
  )
  return { saida: r.stderr.toString().trim(), codigo: r.exitCode }
}

test('cada missão do computador resolve, recusa o erro e refaz a conta', () => {
  expect(rodar('validar.ts')).toEqual({ saida: '', codigo: 0 })
}, 120_000)

test('as bibliotecas, as aulas e os modelos do Admin saíram das missões de agora', () => {
  expect(rodar('gerar.ts', '--conferir')).toEqual({ saida: '', codigo: 0 })
}, 60_000)
