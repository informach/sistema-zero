import path from 'node:path'
import { z } from 'zod'

/** Não cria socket no orquestrador: Bun/Windows o herdaria em cada processo filho. */
export async function reserveServicePort(): Promise<{ port: number; release(): Promise<void> }> {
  const child = Bun.spawn(['bun', path.join(import.meta.dir, 'reserve-service-port.ts')], {
    stdin: 'pipe',
    stdout: 'pipe',
    stderr: 'inherit',
  })
  let released = false
  const release = async () => {
    if (released) return
    released = true
    try {
      child.stdin.end()
    } catch {
      /* Já encerrado. */
    }
    const force = setTimeout(() => child.kill('SIGKILL'), 3000)
    try {
      await child.exited
    } finally {
      clearTimeout(force)
    }
  }
  let timeout: ReturnType<typeof setTimeout> | undefined
  try {
    const ready = (async () => {
      const reader = child.stdout.getReader(),
        decoder = new TextDecoder()
      let buffered = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) throw new Error('A reserva encerrou antes de informar a porta.')
        buffered += decoder.decode(value, { stream: true })
        if (buffered.length > 1024) throw new Error('Resposta de reserva inválida.')
        const newline = buffered.indexOf('\n')
        if (newline < 0) continue
        const line = buffered.slice(0, newline).trim(),
          prefix = 'P102_RESERVED_PORT '
        if (!line.startsWith(prefix)) throw new Error('Resposta de reserva inválida.')
        return z
          .strictObject({ port: z.number().int().min(1).max(65535) })
          .parse(JSON.parse(line.slice(prefix.length))).port
      }
    })()
    const port = await Promise.race([
      ready,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('A reserva não ficou pronta em 5 s.')), 5000)
      }),
    ])
    return { port, release }
  } catch (error) {
    await release()
    throw error
  } finally {
    if (timeout) clearTimeout(timeout)
  }
}
