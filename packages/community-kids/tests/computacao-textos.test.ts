import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseActivityManifestJson } from '@sistemazero/core/activity-manifests'
import { abrirRodada, abrirTela, FAIXAS, NIVEIS } from './support/computacao-tela'

/** Todos os textos de um pedaço do roteiro. */
const textos = (x: unknown): string[] =>
  typeof x === 'string'
    ? [x]
    : x && typeof x === 'object'
      ? Object.values(x).flatMap((v) => textos(v))
      : []

const pastaDa = (faixa: string) =>
  resolve(import.meta.dirname, `../../../docs/aulas-interativas/${faixa}/bibliotecas/computacao`)

for (const faixa of FAIXAS)
  for (const nivel of NIVEIS)
    test(`o pedido do cadastro é o da tela em ${faixa} ${nivel}`, () => {
      const pasta = pastaDa(faixa)
      const manifesto = parseActivityManifestJson(
        readFileSync(resolve(pasta, nivel + '.json'), 'utf8'),
      )
      if (manifesto.kind !== 'library') throw Error()
      // Alguns pedidos são escritos no gerador, para caber na resposta que o servidor confere.
      const gerador = [nivel + '.ts', 'gerar.ts']
        .map((nome) => resolve(pasta, nome))
        .filter((caminho) => existsSync(caminho))
        .map((caminho) => readFileSync(caminho, 'utf8'))
        .join()
      const { roteiro } = abrirTela(faixa, nivel, {})
      expect(manifesto.activities).toHaveLength(roteiro.games.length)
      const daTela = textos(roteiro)
      const diferentes = manifesto.activities.flatMap(({ content }) =>
        content.variants
          .flatMap((v) => v.steps)
          .flatMap(({ workspace }) =>
            workspace.kind === 'interactive' ? [workspace.interaction.prompt] : [],
          )
          // O cadastro junta o título e as opções ao pedido, e o gerador põe entre aspas a escolha feita.
          .filter(
            (pedido) =>
              !daTela.some((t) => pedido.includes(t) && t.length * 3 > pedido.length) &&
              !gerador.includes(pedido.split('“')[0]!),
          ),
      )
      // Mudou o texto do roteiro? Rode o gerador da biblioteca e publique de novo no Admin.
      expect(diferentes).toEqual([])
    })

test('em "O show das luzes", quem pula a bandeira não ouve falar de luz que não acendeu', async () => {
  const tela = abrirTela('explorador', 'avancado', {})
  await abrirRodada(tela, 'explorador', 5)
  for (const passo of ['tostar', 'pinklight', 'toflag', 'bluelight'])
    tela.botao('pick:' + passo)?.click()
  tela.botao('check')?.click()
  await tela.esperar()
  const { texto } = tela.recado()
  expect(texto).toContain('bandeira')
  expect(texto).not.toMatch(/acende|luz/i)
  expect(tela.correr('s.bells')).toBe(0)
})

test('o lugar vazio da feira diz o que se escolhe ali: banca, ação ou quadro', async () => {
  const vazios = async (jogo: number, rodada: number) => {
    const tela = abrirTela('construtor', 'avancado', { stars: 3 })
    await abrirRodada(tela, 'construtor', jogo)
    tela.botao('round:' + rodada)?.click()
    await tela.esperar()
    return [...tela.page.querySelectorAll('main .slot.empty')].map((lugar) =>
      lugar.textContent?.replace(/^\d/, ''),
    )
  }
  expect(await vazios(1, 1)).toEqual(Array(3).fill('Escolha uma banca'))
  expect(await vazios(2, 0)).toEqual(Array(3).fill('Escolha uma ação'))
})
