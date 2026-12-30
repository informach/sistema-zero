import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { type Command, reproduzir, simConfig } from '@sistemazero/core/activity-games/simulador'
import { pedidoDoPasso } from '../src/components/simulador/registro'

async function rodada(nivel: string, atividade: number, indice: number) {
  const caminho = resolve(
    import.meta.dir,
    `../../../docs/aulas-interativas/faisca/simuladores/bibliotecas/computacao-faisca-${nivel}.json`,
  )
  const { activities } = await Bun.file(caminho).json()
  const entrada = activities[atividade].content.variants[0].steps[indice]
  const c = simConfig.parse(entrada.workspace.interaction.config)
  return (...acoes: Command[]) => {
    const estado = reproduzir(c, acoes)
    if (!estado) throw Error(c.title)
    return pedidoDoPasso(c, estado)?.pergunta
  }
}

test('A pipoca muda da descoberta para a lupa e só pede o lugar quando ele aparece', async () => {
  const pedido = await rodada('avancado', 1, 1)
  const pipoca: Command[] = [['busca', 'Pipoca']]
  expect(pedido()).toContain('em cima')
  expect(pedido(...pipoca)).toContain('de baixo')
  const grao: Command[] = [...pipoca, ['pagina', 'grao']]
  expect(pedido(...grao)).toContain('milho lá em cima')
  expect(pedido(...grao, ['busca', 'Queijo'])).toContain('milho lá em cima')
  const milho: Command[] = [...grao, ['busca', 'Milho']]
  expect(pedido(...milho)).toContain('Onde o milho cresce')
  expect(pedido(...milho, ['pagina', 'mercado'])).toContain('de baixo')
  expect(pedido(...milho, ['pagina', 'horta'])).toContain('Conferir')
})

test('A lua e o foguete ficam na mesma busca', async () => {
  const pedido = await rodada('avancado', 1, 2)
  expect(pedido(['busca', 'Lua'], ['pagina', 'lua'])).toContain('embaixo')
})

test('A escolha de som explica quem quer ouvir', async () => {
  const pedido = await rodada('basico', 0, 2)
  expect(pedido(['abrir', 'passaro'])).toContain('turma toda')
  expect(pedido(['abrir', 'passaro'], ['saida', 'Caixas'])).toContain('Conferir')
})
