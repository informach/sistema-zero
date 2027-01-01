import { expect, test } from 'bun:test'
import { criarFonteDeCenarioDeEnsaio } from '../../testing/moldaSceneFixture'
import { createEmptyProject } from '../project'
import { compararJogo } from './publicar'
import { lerAssetDeCena3D } from './referencias'

test('publicar, atualizar e restaurar mantém a referência e os scripts', async () => {
  const { host, resumo, fonte } = await criarFonteDeCenarioDeEnsaio(1)
  const signal = new AbortController().signal
  const um = (await fonte.preparar(resumo.id, resumo.revisao, { signal, juntar: false })).pacote
  const edicao = await host.editarCenario(
    resumo.id,
    resumo.revisao,
    [{ tipo: 'cenario.renomear', nome: 'Outra vila' }],
    'troca-de-nome',
  )
  const dois = (await fonte.preparar(resumo.id, edicao.revisao, { signal, juntar: false })).pacote
  const jogo = createEmptyProject('p', 'Meu jogo')
  const primeira = await (await compararJogo(jogo, 'p', um, signal)).montar()
  const plano = await compararJogo(primeira, 'p', dois, signal)
  const segunda = await plano.montar()
  const proxima = await compararJogo(segunda, 'p', dois, signal)
  expect(proxima.igual).toBe(true)
  const volta = await proxima.montar(proxima.anteriores[0]!.id)
  const semCena = (projeto: typeof jogo | typeof primeira) => ({
    ...projeto,
    assets: [],
    updatedAt: 0,
  })
  for (const v of [primeira, segunda, volta]) {
    expect(v.assets.find((a) => a.id === plano.atual!.id)?.name).toBe(primeira.assets.at(-1)!.name)
    expect(semCena(v)).toEqual(semCena(jogo))
  }
  expect(lerAssetDeCena3D(volta.assets.find((a) => a.id === plano.atual!.id)!).cena).toEqual(
    lerAssetDeCena3D(primeira.assets.at(-1)!).cena,
  )
  await expect(compararJogo(jogo, 'outro', um, signal)).rejects.toThrow()
})
