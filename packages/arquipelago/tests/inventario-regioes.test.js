import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { inventario } from '../playground/auditar-regioes.mjs'

test('as referências de uma margem ao acervo da outra impedem descarte indiscriminado', () => {
  const dados = Buffer.from('{"arco":"malha"}')
  const arquivo = 'arquivo-1234123412341234.json'
  const integridade = 'sha256-' + createHash('sha256').update(dados).digest('base64')
  const captura = {
    carga: { tempos: [{ arquivo, integridade, setor: 'faisca' }] },
    referencia: {
      itens: [
        ['arco:0', 0],
        ['arco:1', 1],
        ['arco:2', 1],
      ],
      formas: [],
    },
  }
  const r = inventario(captura, () => dados)
  expect(r.pacotes[0]).toMatchObject({ cruzadas: { arco: 2 }, instancias: [1, 2] })
  expect(() => inventario(captura, () => Buffer.from('{}'))).toThrow('Acervo diferente')
  captura.referencia.itens.push(['ausente:3', 1])
  expect(() => inventario(captura, () => dados)).toThrow('Instância sem pacote')
})
