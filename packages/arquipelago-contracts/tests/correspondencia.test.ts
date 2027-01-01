import { expect, test } from 'bun:test'
import {
  CorrespondenciaSchema,
  condicoes,
  entregaValida,
  iniciarRascunho,
  oficinasDoNico,
  outroPier,
  type Placas,
  quantidade,
  rumoDoVento,
  testar,
} from '../src/correspondencia'

const faixas = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
const opcoes = [0, 1, 2].flatMap((a) =>
  [0, 1, 2].flatMap((b) => [0, 1, 2].map((c) => [a, b, c] as Placas)),
)

for (const faixa of faixas) {
  for (const oficina of oficinasDoNico) {
    test(`${oficina} em ${faixa}: todas as configurações têm resultado e existe solução em cada condição`, () => {
      const n = quantidade(faixa),
        r = iniciarRascunho(oficina, faixa)
      for (let i = 0; i < condicoes(oficina, faixa); i++) {
        const certas = opcoes.filter((p) => testar(oficina, faixa, p, i).falha === null)
        expect(certas.length).toBeGreaterThan(0)
        for (const p of opcoes) {
          const { falha } = testar(oficina, faixa, p, i)
          if (falha !== null) expect(falha).toBeLessThan(n)
          else if (
            oficina === 'cais' &&
            n === 3 &&
            ['arquiteto', 'visionario', 'realizador'].includes(faixa)
          ) {
            for (const oculto of [0, 1, 2]) {
              expect(p.some((v, j) => j !== oculto && v !== outroPier[j])).toBeTrue()
            }
          } else if (oficina === 'vento') {
            expect(p.slice(0, n)).toEqual(rumoDoVento(faixa, i).slice(0, n))
          }
        }
        r.placas[i] = certas[0]!
        r.aprovados++
      }
      expect(entregaValida(oficina, r)).toBeTrue()
      const { aprovados: _, ...solucao } = r
      expect(
        CorrespondenciaSchema.safeParse({
          versao: 1,
          [oficina]: { primeira: solucao, entrega: solucao, rascunho: r },
        }).success,
      ).toBeTrue()
    })
  }
}
test('o serviço recusa versões desconhecidas, contadores e soluções incompatíveis', () => {
  const r = iniciarRascunho('vento', 'realizador')
  const { aprovados: _, ...ensaio } = r
  for (const registro of [
    { versao: 2 },
    { versao: 1, cais: { rascunho: { ...r, aprovados: 2 } } },
    { versao: 1, vento: { rascunho: { ...r, aprovados: 2 } } },
    { versao: 1, vento: { primeira: ensaio, entrega: ensaio } },
    {
      versao: 1,
      cais: {
        rascunho: {
          ...r,
          placas: [
            [-1, 1, 1],
            [1, 1, 1],
          ],
        },
      },
    },
    {
      versao: 1,
      vento: {
        entrega: {
          faixa: 'faisca',
          placas: [
            [0, 0, 0],
            [0, 0, 0],
          ],
        },
      },
    },
  ])
    expect(CorrespondenciaSchema.safeParse(registro).success).toBeFalse()
})
