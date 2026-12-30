import { expect, test } from 'bun:test'
import { lerRecado } from '../../src/components/kids/bibliotecas/quadro/contrato'
import { mapaDeComputacao } from '../../src/components/kids/computacao/catalogo'
import { primeirasParadas } from '../../src/components/kids/computacao/primeiras-paradas'
import { roteiroDoMapa } from '../../src/server/roteiro-do-mapa'
import { abrirTela, FAIXAS, NIVEIS } from '../support/computacao-tela'

for (const faixa of FAIXAS)
  for (const nivel of NIVEIS) {
    test(`Computação ${faixa} ${nivel}: mapa inicial igual ao quadro nas quatro pontuações`, async () => {
      const publicas = await roteiroDoMapa({ faixa, nivel, materia: 'computacao' })
      if (!publicas) throw new Error('Roteiro ausente')
      const itens = publicas.paradas.map(({ nome }) => ({ title: nome }))
      expect(mapaDeComputacao(itens)).toBe(publicas.nivel)
      for (const stars of [0, 1, 2, 3]) {
        const tela = abrirTela(faixa, nivel, { stars })
        await tela.esperar()
        const esperado = lerRecado(tela.enviadas.find(({ type }) => type === 'mapa'))
        expect(esperado?.type).toBe('mapa')
        const inicio = primeirasParadas(
          publicas,
          publicas.nivel,
          itens,
          itens.map(() => stars),
          0,
          {},
          null,
        )
        expect(inicio).toBeDefined()
        expect(lerRecado({ type: 'mapa', ...inicio })).toEqual(esperado)
      }
    })
  }

test('rascunho, treino direto, catálogo divergente ou estrelas inválidas aguardam o jogo', async () => {
  const dados = await roteiroDoMapa({ faixa: 'faisca', nivel: 'basico', materia: 'computacao' })
  if (!dados) throw new Error('Roteiro ausente')
  const itens = dados.paradas.map(({ nome }) => ({ title: nome }))
  const pontos = itens.map(() => 1)
  expect(primeirasParadas(dados, 'basico', itens, pontos, 0, { 0: { r: 0 } }, null)).toBeUndefined()
  expect(primeirasParadas(dados, 'basico', itens, pontos, 0, {}, 2)).toBeUndefined()
  expect(
    primeirasParadas(dados, 'basico', [...itens].reverse(), pontos, 0, {}, null),
  ).toBeUndefined()
  expect(
    primeirasParadas(dados, 'basico', itens, [4, ...pontos.slice(1)], 0, {}, null),
  ).toBeUndefined()
  expect(primeirasParadas(dados, 'intermediario', itens, pontos, 0, {}, null)).toBeUndefined()
  expect(roteiroDoMapa({ faixa: 'faisca', nivel: 'basico', materia: 'matematica' })).toBeUndefined()
})
