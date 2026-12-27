import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createLoginWarmup } = await import('../src/server/warm-login')

test('as sondas concorrentes aguardam um só render local, sem autenticação ou redirecionamento', async () => {
  let calls = 0
  let finish!: () => void
  const stream = new ReadableStream({
    start(controller) {
      finish = () => controller.close()
    },
  })
  let target = ''
  let init: RequestInit | undefined
  const warm = createLoginWarmup('3007', async (url, options) => {
    calls++
    target = url
    init = options
    return new Response(stream)
  })
  const first = warm()
  expect(warm()).toBe(first)
  let done = false
  first.then(() => {
    done = true
  })
  await Bun.sleep(10)
  expect(done).toBe(false)
  finish()
  await first
  await warm()
  expect(calls).toBe(1)
  expect(target).toBe('http://[::1]:3007/login')
  expect(init?.credentials).toBe('omit')
  expect(init?.headers).toBeUndefined()
  expect(init?.redirect).toBe('error')
  expect(init?.cache).toBe('no-store')
  expect(init?.signal).toBeInstanceOf(AbortSignal)
})

test('uma falha local não derruba a saúde nem provoca novas tentativas', async () => {
  let calls = 0
  const warm = createLoginWarmup('3090', async () => {
    calls++
    throw new Error('indisponível')
  })
  await warm()
  await warm()
  expect(calls).toBe(1)
})

test('um valor de porta inválido não pode mudar o destino da sonda', async () => {
  let calls = 0
  for (const port of [undefined, '0', '65536', '3007@exemplo.invalid', '3/caminho']) {
    await createLoginWarmup(port, async () => {
      calls++
      return new Response()
    })()
  }
  expect(calls).toBe(0)
})
