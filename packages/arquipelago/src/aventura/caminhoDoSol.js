// O caminho assistido usa o mesmo molde, o mesmo enigma e a mesma estreia.
export function passoSolar(d) {
  if (d.etapa === 1) return d.achados & 1 ? 1 : 0
  if (d.etapa === 3) return 2
  return 3
}
export const salasDoSol = [
  {
    sala: 'trono',
    pista: 'No salão, examine a estrela no trono.',
    curta: 'O rei viu a primeira ponta.',
    acao: 'Examinar o trono',
  },
  {
    sala: 'livros',
    pista: 'À esquerda do trono, procure o livro vazado.',
    curta: 'As páginas guardam o recorte.',
    acao: 'Pegar o recorte',
  },
  {
    sala: 'mirante',
    pista: 'Suba a torre e atravesse até a luneta.',
    curta: 'A outra torre enxerga a roda.',
    acao: 'Montar a luneta',
  },
  {
    sala: 'castelo',
    pista: 'Desça ao pátio e procure a sombra na entrada.',
    curta: 'Onde a luz termina?',
    acao: 'Erguer o palco',
  },
]
export function escolherCaminho({ e, d, linha, botao, caminhar }) {
  if (!caminhar || e.visitante || e.id !== 9 || e.visorFixo) return false
  if (![1, 3, 4].includes(d.etapa) || d.achados & (1 << passoSolar(d))) return false
  const etapa = salasDoSol[passoSolar(d)]
  linha(
    botao('buscar', etapa.acao, caminhar, false, 'footprints', true),
    botao(
      'fixo',
      'Usar visor fixo',
      () => {
        e.visorFixo = true
        e.recado = 'Acompanhe a luz com a câmera parada.'
        if (d.etapa === 4) e.concluido = true
      },
      false,
      'eye',
    ),
  )
  return true
}
