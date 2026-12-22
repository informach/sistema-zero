import { expect, test } from 'bun:test'
import { template, templates } from './modelos'
import { catalog, inspect, recipe } from './receita'

// Um clipe sem fala do Zappy: com ela, a receita também precisa de `dialogos`.
const e = catalog().find((e) => e.curso === 'computacao-faisca' && !e.c.elenco.includes('zappy'))!
const input = { ator: 'helena', a: 'flor', b: 'abelha', n: 5, valor: 2, inicio: 1, fim: 7 }
for (const tipo of templates)
  test('Bloco editável · ' + tipo, () => {
    const patch = template({ ...input, tipo })
    const r = recipe.parse({
      versao: 1,
      cenario: 'jardim',
      atores: e.c.elenco.map((id: string, i: number) => ({ id, x: 220 + i * 1450, y: 210 })),
      ...patch,
    })
    expect(() => inspect(e, r)).not.toThrow()
    if (tipo === 'Fila com lacunas')
      expect(r.pecas.map((p) => p.arte)).toEqual([
        'flor',
        'abelha',
        'flor',
        'abelha',
        'vazio',
        'vazio',
      ])
    if (tipo === 'Saltar na reta')
      expect(r.pecas[1]!.mover.map((p) => p.x)).toEqual([829, 733, 637])
    if (tipo === 'Copiar em arco') expect(r.pecas[0]!.mover.length).toBe(0)
    if (tipo === 'Orçamento')
      expect(r.pecas.filter((p) => p.arte === 'bloco-reservado').length).toBe(2)
  })
test('Não cria um resultado inválido nem um movimento cortado', () => {
  expect(() => template({ ...input, tipo: 'Saltar na reta', n: 0, valor: 10 })).toThrow()
  expect(() => template({ ...input, tipo: 'Orçamento', valor: 7 })).toThrow()
})
