// Três posições por peça em grupos de quatro. Zero mantém o encaixe original.
export function ajuste(d, campo, j) {
  const chave = campo + (j < 4 ? 'A' : 'B')
  const peso = 3 ** (j % 4)
  const valor = d[chave] ?? 0
  const i = Math.floor(valor / peso) % 3
  return { chave, i, proximo: valor + (((i + 1) % 3) - i) * peso }
}
export function formaDaPeca(d, j) {
  const nivel = ajuste(d, 'nivel', j).i
  const distancia = ajuste(d, 'passo', j).i
  const base = j === 3 ? [0.28, 0.66, 1.02][d.obstaculo] : j % 2 ? 0.58 : 0.16
  return { h: base + [0, 0.38, 0.76][nivel], compr: [4, 3.2, 4.8][distancia] }
}
export function controleDePista({ e, d, linha, botao, mudar }) {
  const j = e.selecionado
  const altura = ajuste(d, 'nivel', j)
  const passo = ajuste(d, 'passo', j)
  const escolha = (campo) => () => mudar(campo.chave, campo.proximo)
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
        mudar(altura.chave, d[altura.chave] - altura.i * 3 ** (j % 4))
        mudar(passo.chave, d[passo.chave] - passo.i * 3 ** (j % 4))
      },
      false,
      'undo-2',
    ),
  )
}
