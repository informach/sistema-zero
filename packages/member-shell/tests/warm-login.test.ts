import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createLoginWarmup } = await import('../src/server/warm-login')

const staging = (PORT: string | undefined) => ({
  PORT,
  NODE_ENV: 'production',
  RAILWAY_ENVIRONMENT_NAME: 'staging',
})

test('fora da imagem de staging as duas áreas dispensam a sonda', () => {
  for (const area of ['familia', 'kids'] as const) {
    for (const env of [
      {},
      { ...staging('3008'), NODE_ENV: 'development' },
      { ...staging('3008'), RAILWAY_ENVIRONMENT_NAME: 'production' },
    ])
      expect(createLoginWarmup(area, env)).toBeNull()
  }
})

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
  const warm = createLoginWarmup('kids', staging('3008'), async (url, options) => {
    calls++
    target = url
    init = options
    return new Response(stream)
  })
  if (!warm) throw Error('Esperada sonda de staging')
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
  expect(target).toBe('http://[::1]:3008/login')
  expect(init?.credentials).toBe('omit')
  expect(init?.headers).toBeUndefined()
  expect(init?.redirect).toBe('error')
  expect(init?.cache).toBe('no-store')
  expect(init?.signal).toBeInstanceOf(AbortSignal)
})

test('uma falha local não derruba a saúde nem provoca novas tentativas', async () => {
  let calls = 0
  const warm = createLoginWarmup('familia', staging('3090'), async () => {
    calls++
    throw new Error('indisponível')
  })
  if (!warm) throw Error('Esperada sonda de staging')
  await warm()
  await warm()
  expect(calls).toBe(1)
})

test('um valor de porta inválido não pode mudar o destino da sonda', async () => {
  let calls = 0
  for (const port of [undefined, '0', '65536', '3007@exemplo.invalid', '3/caminho']) {
    await createLoginWarmup('kids', staging(port), async () => {
      calls++
      return new Response()
    })?.()
  }
  expect(calls).toBe(0)
})

test('a réplica prepara a área correta e as chaves uma só vez, mesmo sob concorrência', async () => {
  for (const area of ['kids', 'familia'] as const) {
    const calls: string[] = []
    const warm = createLoginWarmup(
      area,
      staging('3007'),
      async () => new Response('login'),
      async (target) => {
        calls.push(target)
      },
      async () => {
        calls.push('jwks')
      },
    )
    if (!warm) throw new Error('Esperada a sonda de staging')
    await Promise.all([warm(), warm(), warm()])
    await warm()
    expect(calls.sort()).toEqual([area, 'jwks'].sort())
  }
})

test('falhas do carregador e do JWKS não bloqueiam a saúde nem disparam tentativas extras', async () => {
  let n = 0
  const fail = async () => {
    n++
    throw new Error('indisponível')
  }
  const warm = createLoginWarmup('kids', staging('3008'), async () => new Response(), fail, fail)
  if (!warm) throw new Error('Esperada a sonda')
  await warm()
  await warm()
  expect(n).toBe(2)
})

test('as chaves rápidas entram antes do trabalho síncrono de carregar as páginas', async () => {
  const order: string[] = []
  const keys = Promise.withResolvers<void>()
  const warm = createLoginWarmup(
    'familia',
    staging('3007'),
    async () => {
      order.push('login')
      return new Response('login')
    },
    async () => {
      order.push('paginas')
    },
    async () => {
      await keys.promise
      order.push('chaves')
    },
  )
  if (!warm) throw new Error('Esperada a sonda')
  const pending = warm()
  await Bun.sleep(5)
  expect(order).toEqual([])
  keys.resolve()
  await pending
  expect(order).toEqual(['chaves', 'login', 'paginas'])
})

test('uma consulta lenta de chaves não segura as páginas nem repete a consulta', async () => {
  const keys = Promise.withResolvers<void>()
  const pages = Promise.withResolvers<void>()
  let calls = 0
  const warm = createLoginWarmup(
    'kids',
    staging('3007'),
    async () => new Response('login'),
    async () => pages.resolve(),
    async () => {
      calls++
      await keys.promise
    },
  )
  if (!warm) throw new Error('Esperada a sonda')
  const pending = warm()
  await pages.promise
  keys.resolve()
  await pending
  await warm()
  expect(calls).toBe(1)
}, 2000)
