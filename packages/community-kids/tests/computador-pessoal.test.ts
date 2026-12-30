import { expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { ambienteLivre } from '@sistemazero/member-shell/components/simulador/meu-computador'
import {
  atalhos,
  catalogo,
  nome,
} from '../../member-shell/src/components/simulador/pessoal/catalogo'
import {
  avaliar,
  calcular,
  csv,
  importarCSV,
} from '../../member-shell/src/components/simulador/pessoal/contas'
import { importar } from '../../member-shell/src/components/simulador/pessoal/disco'
import {
  copia,
  criar,
  dependentes,
} from '../../member-shell/src/components/simulador/pessoal/modelo'

test('As sete mesas são independentes das missões', () => {
  expect(AGE_BANDS.map((b) => catalogo(b).length)).toEqual([4, 5, 7, 10, 10, 10, 10])
  for (const b of AGE_BANDS) {
    const antes = JSON.stringify(ambienteLivre(b))
    expect(atalhos[b].every((a) => catalogo(b).includes(a))).toBe(true)
    expect(catalogo(b).map((a) => nome(b, a))).not.toContain('Caixa')
    expect(catalogo(b)).not.toContain('Banco')
    expect(ambienteLivre(b).config.apps).toContain('Banco')
    expect(JSON.stringify(ambienteLivre(b))).toBe(antes)
  }
})
test('Leitura do computador antigo preserva originais, sem misturar os exemplos da aula', () => {
  const { config } = ambienteLivre('realizador')
  const passos = [['salvar:pc', 'texto|Meu texto|Primeiro projeto']]
  const dados = importar(config, JSON.stringify(passos))
  expect(dados.arquivos.map((f) => [f.nome, f.dados.texto])).toEqual([
    ['Meu texto', 'Primeiro projeto'],
  ])
  expect(importar(config, null).arquivos).toEqual([])
  expect(() => importar(config, 'inválido')).toThrow()
})
test('Versões restauram uma cópia e mantêm os vínculos sem perder o original', () => {
  const arte = criar('Desenho', [])
  const f = criar('Texto', [arte], { imagem: arte.id, texto: 'Hoje' })
  const g = copia(f, [arte, f], { texto: 'Ontem' })
  expect(g.id).not.toBe(f.id)
  expect(f.dados.texto).toBe('Hoje')
  expect(g.dados.texto).toBe('Ontem')
  expect(dependentes(arte, [f, g])).toEqual([f])
})
test('Contas decimais e limites', () => {
  expect(calcular('2*(3+2,5)')).toBe(11)
  expect(calcular('100*15%')).toBe(15)
  expect(calcular('2^3')).toBe(8)
  for (const t of ['1/0', '(12+', 'teste', '2^99999']) expect(() => calcular(t)).toThrow()
})
test('Planilha recalcula, indica células vazias, referências circulares e condições', () => {
  const g = [
    ['Preço', 'Quantidade', 'Venda'],
    ['1,5', '10', '=A1*B1'],
    ['4', '3', '=A2*B2'],
    ['=SOMA(C1:C2)', '=MÉDIA(C1:C2)', '=SE(A3>20;1;0)'],
  ]
  expect(avaliar(g)[3]?.map((c) => c.valor)).toEqual([27, 13.5, 1])
  g[1]![0] = '0'
  expect(avaliar(g)[3]?.map((c) => c.valor)).toEqual([12, 6, 0])
  expect(avaliar([['N'], ['=A1']])[1]?.[0]?.erro).toContain('circular')
  expect(avaliar([['N'], ['=A2']])[1]?.[0]?.erro).toContain('A2')
})
test('CSV preserva aspas e decimais e exporta valores em vez de executar fórmulas externas', () => {
  const linhas = [
    ['Produto', 'Valor'],
    ['Maçã; "Gala"', '3,5'],
  ]
  expect(importarCSV(csv(linhas))).toEqual(linhas)
  expect(importarCSV('A,B\n"Item, teste",4')).toEqual([
    ['A', 'B'],
    ['Item, teste', '4'],
  ])
  expect(csv([['N'], ['=1+1']])).not.toContain('=1+1')
  expect(() => importarCSV('A;B\n"sem fechar')).toThrow()
})
