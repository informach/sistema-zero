import { expect, test } from 'bun:test'
import { type PensaBoardNode, pensaBoardNode } from '@sistemazero/core/pensa'
import { doRegistro, igualAoRegistro, mudancaDoRascunho } from './rascunho'

const node: PensaBoardNode = { ...pensaBoardNode('text'), labels: ['decisão, etapa 1'] }

test('uma etiqueta antiga com vírgula continua inteira quando só o texto muda', () => {
  const rascunho = { ...doRegistro(node), text: 'Minha floresta' }
  expect(igualAoRegistro(rascunho, node)).toBe(false)
  expect(mudancaDoRascunho(rascunho, node)).toMatchObject({
    text: 'Minha floresta',
    labels: ['decisão, etapa 1'],
  })
  expect(mudancaDoRascunho({ ...rascunho, labels: ' porta , , chave' }, node)?.labels).toEqual([
    'porta',
    'chave',
  ])
})

test('só guarda um endereço https que abre', () => {
  const com = (reference: string) => mudancaDoRascunho({ ...doRegistro(node), reference }, node)
  expect(com('https://exemplo.org/')?.reference).toBe('https://exemplo.org/')
  expect(com('')?.reference).toBe(null)
  for (const torto of ['http://exemplo.org', 'javascript:alert(1)', 'exemplo'])
    expect(com(torto)).toBe(null)
})
