/** A reserva pertence a este processo, para não ser herdada pelos serviços no Windows. */
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch: () => new Response(null, { status: 503 }),
})
if (!server.port) throw new Error('Porta de teste indisponível.')
console.log(`P102_RESERVED_PORT ${JSON.stringify({ port: server.port })}`)
try {
  for await (const _chunk of Bun.stdin.stream()) {
    /* EOF encerra o proprietário. */
  }
} finally {
  await server.stop(true)
}

export {}
