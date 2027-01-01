import { expect, test } from 'bun:test'
import { type Buscar, consultarConvite } from '../src/lib/convite-da-sala'

const consulta = '/api/multiplayer/convites/consulta'
const codigo = 'a'.repeat(43)
const expiresAt = '2035-04-10T15:00:00Z'

const pendente: Buscar = (_, init) =>
  new Promise((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new Error('cancelada')), { once: true })
  })

test('refaz apenas a consulta que ficou pendente e lê a validade', async () => {
  const chamadas: string[] = []
  const buscar: Buscar = async (url, init) => {
    chamadas.push(url)
    if (chamadas.length === 1) return pendente(url, init)
    return Response.json({ invitation: { audience: 'kids', expiresAt } })
  }
  const resposta = await consultarConvite('/api/multiplayer', codigo, buscar, undefined, 10)
  expect(resposta).toEqual({ ok: true, expiresAt })
  expect(chamadas).toEqual([consulta, consulta])
})

test('duas leituras pendentes encerram a espera, sem pedir para entrar', async () => {
  const chamadas: string[] = []
  const buscar: Buscar = (url, init) => {
    chamadas.push(url)
    return pendente(url, init)
  }
  const resposta = await consultarConvite('/api/multiplayer', codigo, buscar, undefined, 10)
  expect(resposta).toEqual({ ok: false, motivo: 'outra' })
  expect(chamadas).toEqual([consulta, consulta])
})

test('não repete consulta ao sair da tela ou quando falta uma sessão', async () => {
  const chamadas: string[] = []
  const sair = new AbortController()
  const buscar: Buscar = async (url, init) => {
    chamadas.push(url)
    if (chamadas.length === 1) return pendente(url, init)
    return new Response(null, { status: 401 })
  }
  const primeira = consultarConvite('/api/multiplayer', codigo, buscar, sair.signal)
  sair.abort()
  expect((await primeira).ok).toBe(false)
  expect(chamadas).toEqual([consulta])
  expect(await consultarConvite('/api/multiplayer', codigo, buscar)).toEqual({
    ok: false,
    motivo: 'sem-sessao',
  })
  expect(chamadas).toEqual([consulta, consulta])
})
