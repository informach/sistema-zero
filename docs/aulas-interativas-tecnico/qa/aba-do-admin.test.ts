import { expect, test } from 'bun:test'
import { abrirAdmin } from './aba-do-admin.mjs'

const resposta = (valor: unknown, status = 200) => ({ status, valor })

/** Abas de mentira: cada uma responde pela sua lista de respostas; um erro é a aba que caiu. */
function abas(...respostas: unknown[][]) {
  const abertas: Array<{ pedidos: string[]; fechada: boolean }> = []
  const abrir = async () => {
    const fila = respostas[abertas.length]
    if (!fila) throw Error('sem outra aba')
    const aba = { pedidos: [] as string[], fechada: false }
    abertas.push(aba)
    return {
      avaliar: async (expressao: string) => {
        aba.pedidos.push(expressao)
        const proxima = fila.shift()
        if (proxima instanceof Error) throw proxima
        return proxima
      },
      fechar: async () => {
        aba.fechada = true
      },
    }
  }
  return { abertas, abrir }
}
const pausa = async () => {}
const caiu = () => Error('a página não respondeu a tempo')

test('a aba que caiu é trocada uma vez só, e os mesmos pedidos seguem na nova', async () => {
  const { abertas, abrir } = abas([caiu(), caiu()], [resposta('a'), resposta('b')])
  const { chamar, fechar } = await abrirAdmin({ abrir, pausa })
  const corpo = { requestId: 'r1' }
  expect(
    (await Promise.all([chamar('/x', 'POST', corpo), chamar('/y', 'POST', corpo)])).sort(),
  ).toEqual(['a', 'b'])
  expect(abertas).toHaveLength(2)
  expect(abertas[0]?.fechada).toBe(true)
  expect(abertas[1]?.pedidos.sort()).toEqual(abertas[0]?.pedidos.sort() as string[])
  await fechar()
  expect(abertas[1]?.fechada).toBe(true)
})

test('se a aba cai sempre, o pedido desiste com o erro dela', async () => {
  const { abertas, abrir } = abas([caiu()], [caiu()], [caiu()], [caiu()])
  const { chamar } = await abrirAdmin({ abrir, pausa })
  await expect(chamar('/x')).rejects.toThrow('a página não respondeu a tempo')
  expect(abertas).toHaveLength(4)
})

test('uma recusa do servidor não troca a aba', async () => {
  const { abertas, abrir } = abas([resposta({ error: { code: 'CONFLITO' } }, 409)])
  const { chamar } = await abrirAdmin({ abrir, pausa })
  await expect(chamar('/x')).rejects.toThrow('409 CONFLITO')
  expect(abertas).toHaveLength(1)
})
