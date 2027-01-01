export function feminine(text: string) {
  return text
    .replace(
      /\b(do|no|pro|o) seu filho/g,
      (_, prep: string) => ({ do: 'da', no: 'na', pro: 'pra', o: 'a' })[prep] + ' sua filha',
    )
    .replaceAll('seu filho', 'sua filha')
    .replace(/\bele\b/g, 'ela')
    .replace(/\bdele\b/g, 'dela')
    .replace(/\bsozinho\b/g, 'sozinha')
    .replace(/\bbravo\b/g, 'brava')
}
export const lessons = [
  {
    title: 'Antes de começar',
    instructions:
      'Quatro perguntas, dois minutos. No fim do curso você responde de novo e compara.',
    goal: '',
  },
  {
    title: 'Mapa de interesses do meu filho',
    instructions:
      'Diga quem é seu filho e do que ele gosta. O curso inteiro vai usar o que você marcar aqui.',
    goal: 'Descobrir o interesse que vai fazer a tela trabalhar a favor do seu filho.',
  },
  {
    title: 'O que entrou em ação?',
    instructions: 'Seis cenas de crianças usando a tela. O que cada uma tá exercitando?',
    goal: 'Reconhecer, no que seu filho faz na tela, as habilidades que ele precisa desenvolver.',
  },
  {
    title: 'O que a tela pode ajudar seu filho a treinar',
    instructions: 'Marque uma ou duas coisas que ele ainda acha difíceis.',
    goal: 'Escolher a habilidade que a tela vai ajudar seu filho a treinar.',
  },
  {
    title: 'Três jeitos de ajudar',
    instructions: 'Quatro momentos de uma semana comum. Como você entra em cada um, e o que diz?',
    goal: 'Escolher a ajuda que faz a tela trabalhar a favor do seu filho, no tempo que você tem.',
  },
  {
    title: 'Assiste comigo?',
    instructions:
      'Um desenho de um minuto e três momentos com a Debinha. Em cada um, escolha o que você diz.',
    goal: 'Treinar o que dizer pro seu filho voltar o vídeo, descobrir e explicar.',
  },
  {
    title: 'Uma rodada do seu lado',
    instructions:
      'O Dedé tá num jogo que você nunca viu. Olhe uma rodada inteira e escolha o que dizer.',
    goal: 'Treinar a pista que ajuda seu filho num jogo, mesmo sem entender do jogo.',
  },
  {
    title: 'Quem tá do outro lado?',
    instructions: 'Três conversas que acontecem pela tela. Em cada uma, escolha o que você diz.',
    goal: 'Treinar o que dizer pro seu filho pensar em quem vai receber.',
  },
  {
    title: 'Dá pra concluir isso?',
    instructions: 'O Dedé fez uma pergunta e apareceram três respostas. Em qual dá pra confiar?',
    goal: 'Usar uma pesquisa pra ajudar seu filho a descobrir em qual resposta dá pra confiar.',
  },
  {
    title: 'Ateliê de ideias',
    instructions: 'Veja três pedidos, responda um “ficou bom?” e leve um pedido pronto pra casa.',
    goal: 'Treinar o pedido e a pista que deixam a ideia com o seu filho.',
  },
  {
    title: 'O esconderijo do filhote',
    instructions:
      'Um jogo de três telas pro seu filho jogar. Você responde as perguntas, e ele vai aparecendo.',
    goal: 'Sentir o que seu filho exercita quando cria um jogo, criando um.',
  },
  {
    title: 'Antes de ir',
    instructions: 'As mesmas perguntas da primeira aula. Responda do jeito que você pensa hoje.',
    goal: '',
  },
] as const
