import { expect, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { gerarMapas } from '../../scripts/gerar-mapas-computacao'
import { mapaDaEtapa } from '../../src/components/kids/bibliotecas/etapa-com-mapa'
import {
  arquivosDaTela,
  arquivosDoPacote,
  pacotesDaTela,
} from '../../src/components/kids/computacao/arquivos'
import {
  faixaDeComputacao,
  niveisDeComputacao,
  titulos,
} from '../../src/components/kids/computacao/catalogo'

test('o primeiro roteiro de Computação abre o mapa correspondente', () => {
  const atividades = titulos.map((title, i) => ({ title, id: String(i), revisionId: `r${i}` }))
  expect(mapaDaEtapa(atividades)).toMatchObject({
    desenho: { materia: 'computacao' },
  })
})

test('os 21 roteiros mantêm código e arte da edição certa e compartilham só a moldura da faixa', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'computacao-'))
  try {
    await gerarMapas(dir)
    const pacote = async (path: string) => JSON.parse(await readFile(join(dir, path), 'utf8'))
    const original = async (path: string) =>
      readFile(new URL(`../../public${path}`, import.meta.url), 'utf8')
    const molduras = new Set<string>()
    for (const nivel of niveisDeComputacao) {
      const caminhos = arquivosDoPacote(nivel)
      const { arquivos } = arquivosDaTela(nivel)
      const jogo = await pacote(caminhos.jogo)
      const comum = await pacote(caminhos.moldura)
      if (comum.faixa === 'faisca') {
        const v1 = arquivosDoPacote(nivel, true)
        const anterior = await pacote(v1.jogo)
        expect(comum.retratos).toHaveLength(5)
        expect(jogo.images).toEqual([])
        expect({ ...jogo, images: comum.retratos }).toEqual(anterior)
        const { retratos: _retratos, ...moldura } = comum
        expect(moldura).toEqual(await pacote(v1.moldura))
        expect(gzipSync(JSON.stringify(jogo)).length).toBeLessThan(40000)
      } else {
        expect(comum.retratos).toBeUndefined()
      }
      expect(jogo.nivel).toBe(nivel)
      expect(comum.faixa).toBe(faixaDeComputacao(nivel))
      expect(jogo.roteiro).toBe(await original(arquivos.roteiro))
      expect(jogo.jogos).toBe(await original(arquivos.jogos))
      expect(comum.tela).toBe(await original('/computacao-comum/tela.js'))
      expect(comum.baloo.startsWith('data:font/woff2;base64,')).toBe(true)
      expect(comum.moldura.helena.startsWith('data:image/webp;base64,')).toBe(true)
      if (!molduras.has(caminhos.moldura) && !('pronta' in comum.moldura.cena)) {
        const inteira = gzipSync(JSON.stringify(comum)).length
        const { zappy, ...cena } = comum.moldura.cena
        expect(zappy).toBe(comum.moldura.zappy.celebrating)
        const semRepeticao = gzipSync(
          JSON.stringify({ ...comum, moldura: { ...comum.moldura, cena } }),
        ).length
        expect(inteira - semRepeticao).toBeLessThan(1024)
      }
      molduras.add(caminhos.moldura)
    }
    expect(molduras.size).toBe(7)
    expect(await readdir(join(dir, 'computacao-mapas/v2'))).toHaveLength(4)
    expect(await readdir(join(dir, 'computacao-mapas/v1'))).toHaveLength(28)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a edição faz parte da URL pública e se mantém entre níveis da mesma faixa', () => {
  const primeira = pacotesDaTela('basico', 'a'.repeat(40))
  expect(primeira.moldura).toBe(pacotesDaTela('avancado', 'a'.repeat(40)).moldura)
  expect(primeira.moldura).not.toBe(pacotesDaTela('basico', 'b'.repeat(40)).moldura)
  expect(primeira.jogo).toContain('/v2/basico.json?edicao=')
  expect(pacotesDaTela('basico', '')).toEqual(arquivosDoPacote('basico'))
  expect(pacotesDaTela('explorador-basico', '')).toEqual(
    arquivosDoPacote('explorador-basico', true),
  )
})
