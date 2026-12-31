import type { Controles } from './oficinas/controles'

type Campo = 'nivel' | 'passo'
type Chave = `${Campo}${'A' | 'B'}`
type Pista = Partial<Record<Chave, number>> & { obstaculo?: number }
// Três posições por peça em grupos de quatro. Zero mantém o encaixe original.
export function ajuste(d: Pista, campo: Campo, j: number) {
  const chave: Chave = `${campo}${j < 4 ? 'A' : 'B'}`
  const peso = 3 ** (j % 4)
  const valor = d[chave] ?? 0
  const i = Math.floor(valor / peso) % 3
  return { chave, i, proximo: valor + (((i + 1) % 3) - i) * peso }
}
export function formaDaPeca(d: Pista, j: number) {
  const nivel = ajuste(d, 'nivel', j).i
  const distancia = ajuste(d, 'passo', j).i
  const base = j === 3 ? [0.28, 0.66, 1.02][d.obstaculo ?? 1]! : j % 2 ? 0.58 : 0.16
  return { h: base + [0, 0.38, 0.76][nivel]!, compr: [4, 3.2, 4.8][distancia]! }
}
export function controleDePista({
  e,
  d,
  linha,
  botao,
  mudar,
}: Controles & {
  e: { selecionado: number }
  d: Pista
  mudar: (campo: Chave, valor: number) => void
}) {
  const j = e.selecionado
  const altura = ajuste(d, 'nivel', j)
  const passo = ajuste(d, 'passo', j)
  const escolha = (campo: ReturnType<typeof ajuste>) => () => mudar(campo.chave, campo.proximo)
  linha(
    botao(
      'nivel',
      'Altura · ' + ['Base', 'Média', 'Alta'][altura.i],
      escolha(altura),
      !!altura.i,
      'chevrons-up',
    ),
    j > 0 &&
      botao(
        'passo',
        'Distância · ' + ['Normal', 'Curta', 'Longa'][passo.i],
        escolha(passo),
        !!passo.i,
        'move',
      ),
    botao(
      'plana',
      'Nivelar peça',
      () => {
        mudar(altura.chave, (d[altura.chave] ?? 0) - altura.i * 3 ** (j % 4))
        mudar(passo.chave, (d[passo.chave] ?? 0) - passo.i * 3 ** (j % 4))
      },
      false,
      'undo-2',
    ),
  )
}
