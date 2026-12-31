import { expect, test } from 'bun:test'
import { dependencias, verificarFronteiras } from '../scripts/fronteiras.mjs'

function grafo(codigo: string, outra: string) {
  const mapa = new Map(
    [
      'entrada',
      'jogo',
      'classico',
      'aventura/index',
      'aventura/ilhas',
      'aventura/inspecao',
      'aventura/recursos/decodificador.worker',
      'aventura/aguas',
      'modulo',
    ].map((id) => [
      id,
      dependencias(id + '.ts', id === 'aventura/aguas' ? codigo : id === 'modulo' ? outra : ''),
    ]),
  )
  return mapa
}
test('import por tipo não antecipa a carga e ciclos de tipo continuam proibidos', () => {
  const tipo = "export {type Agua} from 'modulo'"
  expect(() => verificarFronteiras(grafo(tipo, "type V=import('three').Vector3"))).not.toThrow()
  expect(() => verificarFronteiras(grafo(tipo, "type V=import('aventura/aguas').V"))).toThrow(
    'Ciclo',
  )
})
test('reexportações e import dinâmico indireto não contornam o domínio', () => {
  expect(() =>
    verificarFronteiras(grafo("export * from 'modulo'", "void import('three')")),
  ).toThrow('Fronteira')
  const g = grafo('', '')
  g.set('entrada', dependencias('entrada.ts', "export * from 'classico'"))
  expect(() => verificarFronteiras(g)).toThrow('classico')
  expect(() => dependencias('a.ts', 'import(variavel)')).toThrow('literal')
})
