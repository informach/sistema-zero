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

export type Publico = 'just_me' | 'child_later' | 'me_and_child_now'
export type Ideia = 'rotina' | 'chave'
export type Semana = import('@sistemazero/core/family-commerce').FamilyTrialState & {
  sourceId?: string
  convertedUntil?: string
  needsSeat?: boolean
  prepare?: boolean
  muted?: boolean
  reminder?: boolean
  publico?: Publico
  ideia?: Ideia
  marco?: boolean
  cursos?: string[]
  podeLembrar?: boolean
  finalizou?: boolean
}

export function marcoDaSemana(slug: string) {
  if (slug === 'como-ajudar-seu-filho-autista-nas-frustracoes')
    return { aula: 3, ideia: 'rotina' as const }
  if (slug === 'transformando-o-vilao-em-aliado') return { aula: 7, ideia: 'chave' as const }
  return null
}
export function roteiroAdulto(ideia: Ideia, pessoal: boolean) {
  const rotina = ideia === 'rotina'
  return [
    rotina
      ? [
          'Agora e depois',
          'No Pinta, desenhe dois cartões. No primeiro, mostre a brincadeira de agora. No segundo, desenhe o que vem depois, como guardar os brinquedos.',
          '/pinta',
        ]
      : [
          'O desafio da chave',
          'No Estúdio, escolha uma personagem, uma chave e uma porta. Comece pelo movimento. A meta é abrir a porta só depois de pegar a chave.',
          '/estudio',
        ],
    [
      'Teste uma mudança',
      rotina
        ? 'No Pinta, troque a segunda cena por outra transição do dia. Dá para entender a mudança só olhando?'
        : 'No Estúdio, experimente chegar à porta sem a chave. Que regra impede a passagem?',
      '/criar',
    ],
    [
      'Um olhar diferente',
      rotina
        ? 'Em Transformando o vilão em aliado, investigue o que torna tão difícil parar um jogo.'
        : 'Em Frustrações e crises no autismo, observe como antecipar uma mudança de atividade.',
      '/aprender',
    ],
    [
      'Organize uma ideia',
      'No Pensa, faça um quadro com uma situação, o que aconteceu antes e uma alternativa que você quer testar.',
      '/criar',
    ],
    [
      'Uma conversa na Comunidade',
      pessoal
        ? 'Procure uma conversa sobre o tema que você estuda. Que outra perspectiva você encontrou?'
        : 'Veja como outras famílias lidam com mudanças de rotina. Você pode só ler, sem se expor.',
      '/comunidade',
    ],
    [
      'Crie outra versão',
      'Experimente montar um objeto da sua cena com formas simples no Molda. Que detalhe faz diferença?',
      '/criar',
    ],
    [
      'O que vale repetir?',
      pessoal
        ? 'Reveja suas criações e anote uma ideia para levar para a sua prática.'
        : 'Pense no que funcionou em casa e escolha um pequeno combinado para repetir na próxima semana.',
      '/criar',
    ],
  ] as const
}

export function fimDaSemana(endsAt: string) {
  return new Date(endsAt).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
}
