import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('a referência administrativa corresponde à montagem e aos objetivos do jogo', async () => {
  const exec = Bun.spawn([process.execPath, 'scripts/referencia-molda.ts', '--check'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdout: 'inherit',
    stderr: 'inherit',
  })
  expect(await exec.exited).toBe(0)
}, 30000)
test('a leitura da malha é a mesma na oficina e no worker isolado', () => {
  const fonte = (caminho: string) =>
    readFileSync(new URL(caminho, import.meta.url), 'utf8')
      .split('export async function preparar(')[0]!
      .trim()
  expect(fonte('../src/aventura/recursos/decodificar.ts')).toBe(
    fonte('../../molda-cenarios-motor/src/malha-compacta.ts'),
  )
})

import { type Faixa, propostas } from '../src/aventura/faixas'
import { abrirLivro, convidar, convites, cultivar } from '../src/aventura/jornada'
import { estradas } from '../src/aventura/missoes/rota'
import { trilha } from '../src/aventura/patio/terreno'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

for (const faixa of Object.keys(propostas) as Faixa[]) {
  test(faixa + ' · estado anterior ao livro, colheita e ida e volta pela ponte', () => {
    const lote = { ...LOTE_DA_CASA_GRANDE, ocupadas: [] }
    const antigo = restaurarProgresso({ faixa }, lote)
    antigo.phase = 6
    antigo.farm = 2
    const jogo = restaurarProgresso({ faixa, estado: antigo }, lote)
    const livro = abrirLivro(jogo)
    jogo.livro = livro
    expect(cultivar(livro, 0, 'colher')).toContain('cesta')
    jogo.pets = [2]
    for (const animal of convites[faixa].ordem) expect(convidar(livro, faixa, animal)).toBeTrue()
    const rota = estradas(trilha)
    const ponte = { x: 0, z: -310 }
    expect(rota({ x: 70, z: -566 })(ponte).z).toBeLessThan(ponte.z)
    livro.piquenique = true
    expect(rota({ x: -79, z: 11 })(ponte).z).toBeGreaterThan(ponte.z)
    const volta = restaurarProgresso({ faixa, estado: JSON.parse(JSON.stringify(jogo)) }, lote)
    expect(volta.livro).toEqual(livro)
    expect(volta.houses).toEqual(antigo.houses)
    expect(volta.phase).toBe(6)
    expect(antigo.livro).toBeUndefined()
  })
}
