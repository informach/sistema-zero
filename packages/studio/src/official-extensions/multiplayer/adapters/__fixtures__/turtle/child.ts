/**
 * O programa Turtle da criança rodando no interpretador REAL (CPython 3.14.2, a mesma versão do
 * Pyodide) com o backend do navegador, ligado ao renderizador real no Bun por um duto de mão dupla.
 * Cada pedido gráfico do Python passa por `renderer.exchange`, como o quadro isolado faz com o
 * Worker; parar a execução encerra o processo, como o supervisor encerra o Worker.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PYTHON_EXECUTABLE } from '../../../../../python/extensions/multiplayer/__tests__/harness'
import type { TurtleRenderer } from '../../../../../runtime/python/turtle/renderer'

const DRIVER = fileURLToPath(new URL('./child_driver.py', import.meta.url))
const TURTLE = fileURLToPath(new URL('../../../../../runtime/python/turtle/', import.meta.url))

export interface ChildRun {
  /** Pedidos gráficos que o programa já fez. */
  requests(): number
  /** Espera o programa chegar a `count` pedidos (ou terminar). */
  until(count: number, timeoutMs?: number): Promise<void>
  /**
   * Espera o programa parar no `mainloop` (o pedido `wait` de agora em diante), depois do pedido
   * número `after` (ou terminar).
   */
  waiting(after?: number, timeoutMs?: number): Promise<void>
  /** Resolve com o código de saída e o stderr do Python. */
  readonly exited: Promise<{ code: number | null; stderr: string; completed: boolean }>
  /** Para a execução (o processo é encerrado). */
  stop(): void
}

export function runChildProgram(source: string, renderer: TurtleRenderer): ChildRun {
  const directory = mkdtempSync(join(tmpdir(), 'mp39-turtle-'))
  const program = join(directory, 'main.py')
  writeFileSync(program, source)
  const child = Bun.spawn([PYTHON_EXECUTABLE, '-I', '-B', '-X', 'utf8', DRIVER, TURTLE, program], {
    stdin: 'pipe',
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
  let requests = 0
  let waitingSince = -1
  let completed = false
  const waiters = new Set<() => void>()
  const wake = () => {
    for (const waiter of [...waiters]) waiter()
  }
  const pump = (async () => {
    const decoder = new TextDecoder()
    let buffer = ''
    // Leitor explícito: a lib DOM do tsconfig não declara o ReadableStream como iterável.
    const reader = child.stdout.getReader()
    for (;;) {
      const { done, value: chunk } = await reader.read()
      if (done) break
      buffer += decoder.decode(chunk, { stream: true })
      let newline = buffer.indexOf('\n')
      while (newline >= 0) {
        const line = buffer.slice(0, newline).replace(/\r$/, '')
        buffer = buffer.slice(newline + 1)
        newline = buffer.indexOf('\n')
        if (line === 'END') {
          completed = true
          continue
        }
        if (!line.startsWith('REQ ')) continue
        requests++
        try {
          const query = (JSON.parse(line.slice(4)) as { query?: { type?: string } }).query
          waitingSince = query?.type === 'wait' ? requests : -1
        } catch {
          waitingSince = -1
        }
        wake()
        let reply: string
        try {
          reply = await renderer.exchange(line.slice(4), [])
        } catch {
          // O renderizador foi descartado: a execução acabou para o Python também.
          child.kill()
          return
        }
        if (child.exitCode !== null || child.killed) return
        try {
          child.stdin.write(`${reply}\n`)
          child.stdin.flush()
        } catch {
          return
        }
      }
    }
  })()
  const exited = (async () => {
    // Não espera o laço de leitura: ele pode estar parado num `wait` do mainloop, que só volta
    // com uma tecla. O processo encerrado basta.
    void pump.catch(() => {})
    const [code, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
    wake()
    rmSync(directory, { recursive: true, force: true })
    return { code, stderr, completed }
  })()
  return {
    requests: () => requests,
    until(count, timeoutMs = 30_000) {
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          waiters.delete(check)
          reject(new Error(`O programa fez ${requests} pedidos, não ${count}.`))
        }, timeoutMs)
        const check = () => {
          if (requests >= count || child.exitCode !== null) {
            clearTimeout(timer)
            waiters.delete(check)
            resolve()
          }
        }
        waiters.add(check)
        check()
      })
    },
    waiting(after = 0, timeoutMs = 30_000) {
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          waiters.delete(check)
          reject(new Error(`O programa não parou no mainloop (${requests} pedidos).`))
        }, timeoutMs)
        const check = () => {
          if ((waitingSince > after && waitingSince === requests) || child.exitCode !== null) {
            clearTimeout(timer)
            waiters.delete(check)
            resolve()
          }
        }
        waiters.add(check)
        check()
      })
    },
    exited,
    stop() {
      try {
        child.stdin.end()
      } catch {
        // já fechado
      }
      child.kill()
    },
  }
}
