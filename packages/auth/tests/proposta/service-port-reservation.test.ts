import { expect, test } from 'bun:test'
import { reserveServicePort } from './support/service-port-reservation'

test('porta deixa de pertencer à reserva sem esperar o serviço filho encerrar', async () => {
  const reservation = await reserveServicePort(),
    child = Bun.spawn(
      ['bun', '-e', "console.log('READY');for await(const chunk of Bun.stdin.stream()){}"],
      {
        stdin: 'pipe',
        stdout: 'pipe',
        stderr: 'inherit',
      },
    )
  let service: ReturnType<typeof Bun.serve> | undefined
  try {
    await child.stdout.getReader().read()
    expect(() =>
      Bun.serve({ hostname: '127.0.0.1', port: reservation.port, fetch: () => new Response(null) }),
    ).toThrow()
    await reservation.release()
    expect(child.exitCode).toBe(null)
    service = Bun.serve({
      hostname: '127.0.0.1',
      port: reservation.port,
      fetch: () => new Response('ready'),
    })
    expect((await fetch(new URL('/', service.url))).status).toBe(200)
  } finally {
    await service?.stop(true)
    await reservation.release()
    child.stdin.end()
    await child.exited
  }
})
