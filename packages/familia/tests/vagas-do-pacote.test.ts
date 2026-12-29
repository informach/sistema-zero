import { expect, test } from 'bun:test'
import type { FamilyProfileSourceView } from '@sistemazero/core/profile-admission'
import { linhaDaVaga } from '../src/lib/minha-familia'
import { resumirVagas } from '../src/lib/vagas-do-pacote'

const compra: FamilyProfileSourceView = {
  source: { kind: 'purchase', id: '44444444-4444-4444-8444-444444444444', version: 1 },
  resources: [
    { kind: 'digital_catalog', audience: 'family' },
    { kind: 'journey', audience: 'kids' },
  ],
  profileCapacity: 2,
  allocated: 0,
  endsAt: '2027-12-26T09:01:55.000Z',
}
const hoje = Date.parse('2026-12-26T10:00:00Z')
test('a compra da família informa as duas vagas antes da primeira criança e acompanha cada cadastro', () => {
  for (const usadas of [0, 1, 2]) {
    const vaga = resumirVagas([{ ...compra, allocated: usadas }], hoje)
    expect(vaga).toEqual({ kind: 'pacote', limite: 2, usadas, fim: compra.endsAt })
    if (!vaga) throw new Error('Pacote ausente')
    const linha = linhaDaVaga(vaga)
    expect(linha.temVaga).toBe(usadas < 2)
    expect(linha.texto).toContain(['2 vagas livres', '1 vaga livre', 'em uso'][usadas]!)
    expect(linha.texto).not.toContain('R$')
  }
})
test('não usa compra vencida, não soma bolsas nem mistura contratos diferentes', () => {
  expect(resumirVagas([compra], Date.parse(compra.endsAt!))).toBeNull()
  expect(resumirVagas([], hoje)).toBeNull()
  const bolsa = { ...compra, source: { ...compra.source, kind: 'scholarship' as const } }
  expect(resumirVagas([bolsa], hoje)).toEqual({ kind: 'cadastro' })
  expect(resumirVagas([bolsa, compra], hoje)).toEqual({ kind: 'cadastro' })
  expect(resumirVagas([{ ...compra, resources: [] }], hoje)).toEqual({ kind: 'cadastro' })
})
