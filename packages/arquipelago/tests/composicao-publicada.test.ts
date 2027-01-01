import { expect, test } from 'bun:test'
import type { CenariosPublicadosDoJogo } from '@sistemazero/arquipelago-contracts'
import base from '@sistemazero/molda-cenarios-core/base-aventura'
import { assinar, composicao } from '@sistemazero/molda-cenarios-core/composicao'
import { lerComposicao } from '../src/aventura/cenarios/publicada'
import type { Instancia } from '../src/aventura/contratos'
import { centroDoLote, setorEm } from '../src/aventura/ilhas/catalogo'

const sinal = new AbortController().signal
const versao = async (revisao: number, id?: string) => {
  const conteudo = composicao(base.digest, id ? { [id]: { x: 0.25, z: 0 } } : {})
  return { revisao, conteudo, digest: await assinar(conteudo) }
}
const porta = (corpo: unknown) =>
  ({ aventura: async () => ({ status: 200, corpo }) }) as CenariosPublicadosDoJogo
test('sessões abertas conservam o par de ilhas mesmo após reversão', async () => {
  const p = base.pecas.find((p) => p.id === 'f03/1')!
  const a = await versao(1, p.id)
  const antes = await lerComposicao(porta(a), sinal)
  a.conteudo.pecas[0]!.x = 2
  const depois = await lerComposicao(porta(await versao(2)), sinal)
  const put = (_id: string, x: number, z: number) => ({ x, z }) as Instancia
  expect(antes!.aplicar(put)(p.modelo, p.x, p.z, 1).x).toBe(p.x + 0.25)
  expect(depois!.aplicar(put)).toBe(put)
  expect(depois!.aplicar(put)(p.modelo, p.x, p.z, 1).x).toBe(p.x)
  expect(antes!.aplicar(put)('outro', p.x, p.z, 1).x).toBe(p.x)
  expect(antes!.aplicar(put)(p.modelo, p.x, p.z + 1, 1).x).toBe(p.x)
  expect(antes!.aplicar(put)(p.modelo, p.x + 1, p.z, 1).x).toBe(p.x + 1)
  expect(setorEm(-323)).toBe(0)
  expect(setorEm(-323.01)).toBe(1)
  expect(centroDoLote(1)).toBe(-650)
})
test('não admite geometria de outra base, alvo protegido, assinatura divergente ou sessão cancelada', async () => {
  const a = await versao(2)
  expect(await lerComposicao(undefined, sinal)).toBeUndefined()
  await expect(lerComposicao(porta({ ...a, digest: '0'.repeat(64) }), sinal)).rejects.toThrow()
  await expect(lerComposicao(porta(await versao(3, 'f00/1')), sinal)).rejects.toThrow()
  await expect(lerComposicao(porta(a), AbortSignal.abort())).rejects.toThrow()
  const conteudo = composicao('f'.repeat(64), {})
  await expect(
    lerComposicao(porta({ ...a, conteudo, digest: await assinar(conteudo) }), sinal),
  ).rejects.toThrow()
})
