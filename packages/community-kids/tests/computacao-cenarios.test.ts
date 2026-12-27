import { expect, test } from 'bun:test'
import { abrirRodada, abrirTela } from './support/computacao-tela'

// Os cenários das propostas acompanham a atividade, inclusive ao voltar na segunda rodada.
for (const [faixa, nivel, titulo, lugar] of [
  ['explorador', 'intermediario', 'Um convite para todos', 'festival'],
  ['construtor', 'avancado', 'Guia do visitante', 'praca'],
  ['inventor', 'avancado', 'Boletim da horta', 'horta'],
  ['inventor', 'avancado', 'Destino das peças', 'oficina'],
  ['arquiteto', 'basico', 'Um alerta inesperado', 'festival'],
  ['arquiteto', 'intermediario', 'A fila do festival', 'festival'],
  ['arquiteto', 'intermediario', 'Cartaz em viagem', 'festival'],
  ['visionario', 'basico', 'Segunda fonte', 'cinema'],
  ['visionario', 'basico', 'O sistema em uma página', 'praca'],
  ['visionario', 'intermediario', 'Do pedido ao serviço', 'praca'],
  ['realizador', 'basico', 'O formulário mínimo', 'sala'],
  ['realizador', 'avancado', 'Auditoria de triagem', 'lab'],
] as const) {
  test(`${faixa} · ${titulo} usa o cenário ${lugar}`, async () => {
    const tela = abrirTela(faixa, nivel, { stars: 1 })
    const jogo = tela.roteiro.games.findIndex((item: { title: string }) => item.title === titulo)
    expect(jogo).toBeGreaterThanOrEqual(0)
    await abrirRodada(tela, faixa, jogo)
    expect(tela.correr('nivel.lugar()')).toBe(lugar)
    expect(tela.page.querySelector('.kz-palco__fundo')).toBeTruthy()
    expect(tela.erros).toHaveLength(0)
  })
}
