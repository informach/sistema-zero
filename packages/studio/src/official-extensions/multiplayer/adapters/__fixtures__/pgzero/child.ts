/**
 * O jogo Pygame Zero da criança rodando no interpretador REAL (CPython 3.14.2, a mesma versão do
 * Pyodide) com o `pgzero` do navegador, ligado ao renderizador real no Bun por um duto de mão
 * dupla. Cada quadro do Python passa por `renderer.exchange` com os mesmos anexos que o Worker
 * monta (a lista de desenho e as imagens do projeto); parar a execução encerra o processo, como o
 * supervisor encerra o Worker.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PYTHON_EXECUTABLE } from '../../../../../python/extensions/multiplayer/__tests__/harness'
import { PGZERO_LIST_ATTACHMENT } from '../../../../../runtime/python/pgzero/protocol'
import type { PgzeroRenderer } from '../../../../../runtime/python/pgzero/renderer'

const DRIVER = fileURLToPath(new URL('./child_driver.py', import.meta.url))
const PACKAGE = fileURLToPath(new URL('../../../../../runtime/python/pgzero/py/', import.meta.url))

export interface PgzeroChildRun {
  /** Quadros que o jogo já mandou. */
  requests(): number
  /** Espera o jogo chegar a `count` quadros (ou terminar). */
  until(count: number, timeoutMs?: number): Promise<void>
  /** Resolve com o código de saída e o stderr do Python. */
  readonly exited: Promise<{ code: number | null; stderr: string }>
  /** Para a execução (o processo é encerrado). */
  stop(): void
}

/**
 * Roda `source` como `main.py` de um projeto com `images` (nome → bytes) na pasta `images/`. Os
 * quadros chegam a `renderer`; `frames` entrega os quadros de animação do teste.
 */
export function runPgzeroChild(
  source: string,
  renderer: PgzeroRenderer,
  images: Readonly<Record<string, Uint8Array>> = {},
): PgzeroChildRun {
  const directory = mkdtempSync(join(tmpdir(), 'mp40-pgzero-'))
  const program = join(directory, 'main.py')
  writeFileSync(program, source)
  mkdirSync(join(directory, 'images'))
  for (const [name, bytes] of Object.entries(images))
    writeFileSync(join(directory, 'images', name), bytes)
  const child = Bun.spawn([PYTHON_EXECUTABLE, '-I', '-B', '-X', 'utf8', DRIVER, PACKAGE, program], {
    stdin: 'pipe',
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
  let requests = 0
  const waiters = new Set<() => void>()
  const wake = () => {
    for (const waiter of [...waiters]) waiter()
  }
  const root = resolve(directory)
  /** O Worker só lê arquivos de dentro do projeto; aqui também. */
  function attachmentsOf(header: string, list: Uint8Array) {
    const parsed = JSON.parse(header) as { keep?: boolean; images?: [number, string][] }
    const attachments: { id: number; bytes: Uint8Array<ArrayBuffer> }[] = []
    if (!parsed.keep) attachments.push({ id: PGZERO_LIST_ATTACHMENT, bytes: new Uint8Array(list) })
    for (const [id, path] of parsed.images ?? []) {
      const full = resolve(path)
      if (!full.startsWith(root + sep)) throw new Error('A imagem precisa estar dentro do projeto.')
      attachments.push({ id, bytes: new Uint8Array(readFileSync(full)) })
    }
    return attachments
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
        if (!line.startsWith('REQ ')) continue
        requests++
        wake()
        const tab = line.indexOf('\t')
        const header = line.slice(4, tab)
        const list = Uint8Array.from(Buffer.from(line.slice(tab + 1), 'base64'))
        let reply: string
        try {
          const answer = await renderer.exchange(header, attachmentsOf(header, list))
          reply = typeof answer === 'string' ? answer : answer.text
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
    void pump.catch(() => {})
    const [code, stderr] = await Promise.all([child.exited, new Response(child.stderr).text()])
    wake()
    rmSync(directory, { recursive: true, force: true })
    return { code, stderr }
  })()
  return {
    requests: () => requests,
    until(count, timeoutMs = 30_000) {
      return new Promise<void>((resolveWait, reject) => {
        const timer = setTimeout(() => {
          waiters.delete(check)
          reject(new Error(`O jogo mandou ${requests} quadros, não ${count}.`))
        }, timeoutMs)
        const check = () => {
          if (requests >= count || child.exitCode !== null) {
            clearTimeout(timer)
            waiters.delete(check)
            resolveWait()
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
