import type { AgeBand } from '@sistemazero/core/age-bands'

export function roteiroDaSemana(band: AgeBand | null) {
  const pequeno = band === 'faisca' || band === 'explorador'
  const jovem = band === 'arquiteto' || band === 'visionario' || band === 'realizador'
  const familia = '/minha-familia'
  const acervo = '/aprender/bibliotecas'
  return [
    [
      'Conheçam o Kids',
      'Escolham juntos o perfil e autorizem o aparelho. Deixem a criança escolher a primeira atividade.',
      familia,
    ],
    [
      'Pensem em uma estratégia',
      pequeno
        ? 'Procurem uma sequência. Peça que ela aponte a próxima peça e conte como descobriu.'
        : 'Escolham um desafio de lógica. Antes de testar, conversem sobre duas formas de resolvê-lo.',
      acervo,
    ],
    [
      'Criem um personagem',
      jovem
        ? 'No Molda, criem um objeto com poucas formas. Qual detalhe ajuda a reconhecer sua função?'
        : 'No Pinta, desenhem um personagem com três formas. Que história ele poderia viver?',
      familia,
    ],
    [
      'Investiguem um problema',
      pequeno
        ? 'Na biblioteca de Matemática, escolham uma contagem e experimentem repetir com objetos da casa.'
        : 'Na biblioteca de Matemática, comparem dois caminhos para chegar à mesma resposta.',
      acervo,
    ],
    [
      'Façam uma escolha',
      pequeno
        ? 'Brinquem de feira com moedas de papel. O que dá para levar com cinco moedas?'
        : 'Em Educação Financeira, montem um orçamento fictício. Qual escolha mudaria se o valor diminuísse?',
      acervo,
    ],
    [
      'Inventem um jogo',
      jovem
        ? 'No Estúdio, criem uma regra de vitória. Joguem uma rodada e ajustem a dificuldade.'
        : 'No Estúdio, escolham uma cena e experimentem mudar um movimento. O que aconteceu?',
      familia,
    ],
    [
      'Contem o que descobriram',
      'Revejam a semana. Peça que a criança mostre uma criação e conte o que faria diferente na próxima vez.',
      familia,
    ],
  ] as const
}
export function diaDaSemana(inicio: string, agora: number) {
  return Math.min(6, Math.max(0, Math.floor((agora - Date.parse(inicio)) / 86400000)))
}
