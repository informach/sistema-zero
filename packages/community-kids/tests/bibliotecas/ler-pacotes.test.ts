import { expect, test } from 'bun:test'
import { pacotesDaTela } from '../../src/components/kids/computacao/arquivos'
import { lerPacotes } from '../../src/components/kids/computacao/ler-pacotes'

const caminhos = pacotesDaTela('intermediario')

async function simular(
  resposta: (url: string, signal: AbortSignal) => Promise<Response>,
  verificar: (pedidos: string[], sair: AbortController) => Promise<void>,
) {
  const original = globalThis.fetch
  const sair = new AbortController()
  const pedidos: string[] = []
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const signal = init?.signal
      if (!signal) throw new Error('Pedido sem cancelamento.')
      pedidos.push(String(input))
      return resposta(String(input), signal)
    },
    { preconnect: original.preconnect },
  )
  try {
    await verificar(pedidos, sair)
  } finally {
    sair.abort()
    globalThis.fetch = original
  }
}

test('só o arquivo público sem resposta ganha uma segunda leitura e o perdedor é cancelado', async () => {
  let cancelado = false
  await simular(
    async (url, signal) => {
      if (url !== caminhos.jogo) return Response.json({ url })
      return new Promise((_, falhar) =>
        signal.addEventListener('abort', () => {
          cancelado = true
          falhar(signal.reason)
        }),
      )
    },
    async (pedidos, sair) => {
      const resultado: unknown = await Promise.all(lerPacotes('intermediario', sair.signal))
      const copia = `${caminhos.jogo}?reserva=1`
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo, copia])
      expect(resultado).toEqual([{ url: caminhos.moldura }, { url: copia }])
      expect(cancelado).toBe(true)
    },
  )
})

test('um erro na reserva deixa o original terminar', async () => {
  const original = Promise.withResolvers<Response>()
  await simular(
    async (url) => {
      if (url === caminhos.moldura) return original.promise
      if (url === caminhos.jogo) return Response.json({ url })
      setTimeout(() => original.resolve(Response.json({ url: caminhos.moldura })), 5)
      return new Response(null, { status: 503 })
    },
    async (pedidos, sair) => {
      const resultado: unknown = await Promise.all(lerPacotes('intermediario', sair.signal))
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo, `${caminhos.moldura}?reserva=1`])
      expect(resultado).toEqual([{ url: caminhos.moldura }, { url: caminhos.jogo }])
    },
  )
})

test('uma resposta já em transferência não é baixada outra vez', async () => {
  await simular(
    async (url) => {
      if (url !== caminhos.jogo) return Response.json({ url })
      return new Response(
        new ReadableStream({
          start(controller) {
            setTimeout(() => {
              controller.enqueue(new TextEncoder().encode('{}'))
              controller.close()
            }, 1600)
          },
        }),
      )
    },
    async (pedidos, sair) => {
      const resultado: unknown = await Promise.all(lerPacotes('intermediario', sair.signal))
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo])
      expect(resultado).toEqual([{ url: caminhos.moldura }, {}])
    },
  )
})

test('não recuperar uma recusa nem continuar ao sair da página', async () => {
  await simular(
    async () => new Response(null, { status: 403 }),
    async (pedidos, sair) => {
      await expect(Promise.all(lerPacotes('intermediario', sair.signal))).rejects.toThrow()
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo])
    },
  )
  const sinais: AbortSignal[] = []
  await simular(
    async (_, signal) => {
      sinais.push(signal)
      return new Promise((_, falhar) =>
        signal.addEventListener('abort', () => falhar(signal.reason)),
      )
    },
    async (pedidos, sair) => {
      const leitura = Promise.all(lerPacotes('intermediario', sair.signal))
      sair.abort()
      await expect(leitura).rejects.toThrow()
      expect(sinais.every((s) => s.aborted)).toBe(true)
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo])
    },
  )
})

test('o jogo da Faísca recebe os retratos da moldura sem pedir um terceiro arquivo', async () => {
  const retratos = [['debinha', 'arte']]
  await simular(
    async (url) =>
      Response.json(
        url === caminhos.moldura ? { retratos } : { images: [], nivel: 'intermediario' },
      ),
    async (pedidos, sair) => {
      const [, jogo] = await Promise.all(lerPacotes('intermediario', sair.signal))
      expect(jogo.nivel).toBe('intermediario')
      expect(jogo.images).toEqual(retratos)
      expect(pedidos).toEqual([caminhos.moldura, caminhos.jogo])
    },
  )
})
