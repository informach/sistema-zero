import { expect, test } from 'bun:test'
import { lerNaAbertura } from '../src/sistemas/leitura-inicial'

const indisponivel = { status: 424, corpo: { error: { code: 'DIREITO_INDISPONIVEL' } } }

for (const rota of ['/acesso', '/salvamento'] as const) {
  test(`${rota} repete só a leitura indisponível uma vez e respeita a nova decisão`, async () => {
    for (const fim of [{ status: 200, corpo: {} }, { status: 403, corpo: {} }, indisponivel]) {
      const chamadas: string[] = []
      const r = await lerNaAbertura(
        {
          async buscar(caminho, pedido) {
            expect(pedido).toBeUndefined()
            chamadas.push(caminho)
            return chamadas.length === 1 ? indisponivel : fim
          },
        },
        rota,
      )
      expect(chamadas).toEqual([rota, rota])
      expect(r).toBe(fim)
    }
  })
}
test('negativas e outras falhas não disparam nova leitura', async () => {
  for (const erro of [
    { ...indisponivel, status: 403 },
    { status: 424, corpo: { error: { code: 'PLATAFORMA_INDISPONIVEL' } } },
    { status: 424, corpo: null },
    { status: 429, corpo: null },
  ]) {
    let chamadas = 0
    expect(
      await lerNaAbertura(
        {
          async buscar() {
            chamadas++
            return erro
          },
        },
        '/acesso',
      ),
    ).toBe(erro)
    expect(chamadas).toBe(1)
  }
})
