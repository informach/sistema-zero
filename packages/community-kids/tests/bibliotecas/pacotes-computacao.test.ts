import { expect, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { gerarMapas } from '../../scripts/gerar-mapas-computacao'
import { mapaDaEtapa } from '../../src/components/kids/bibliotecas/etapa-com-mapa'
import { arquivosDaTela, pacotesDaTela } from '../../src/components/kids/computacao/arquivos'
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
      const caminhos = pacotesDaTela(nivel)
      const { arquivos } = arquivosDaTela(nivel)
      const jogo = await pacote(caminhos.jogo)
      const comum = await pacote(caminhos.moldura)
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
    expect(await readdir(join(dir, 'computacao-mapas/v1'))).toHaveLength(28)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
