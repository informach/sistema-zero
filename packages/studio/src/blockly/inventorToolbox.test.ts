import { expect, test } from 'bun:test'
import { comFichasDoInventor, OBJETOS_NOME } from './inventorToolbox'
import { buildCoreToolbox } from './toolbox'

function nomes(entradas: readonly { kind: string; name?: string; contents?: unknown }[]): string[] {
  return entradas.flatMap((entrada) => [
    ...(entrada.kind === 'category' && entrada.name ? [entrada.name] : []),
    ...(Array.isArray(entrada.contents) ? nomes(entrada.contents) : []),
  ])
}

test('o Inventor vê "Fichas e coleções" no lugar de Objetos, com os mesmos blocos', () => {
  const comum = buildCoreToolbox()
  expect(nomes(comum.contents)).toContain(OBJETOS_NOME)
  const inventor = comFichasDoInventor(comum, '📦 Fichas e coleções')
  expect(nomes(inventor.contents)).toContain('📦 Fichas e coleções')
  expect(nomes(inventor.contents)).not.toContain(OBJETOS_NOME)
  expect(JSON.stringify(inventor).length - JSON.stringify(comum).length).toBe(
    '📦 Fichas e coleções'.length - OBJETOS_NOME.length,
  )
})
