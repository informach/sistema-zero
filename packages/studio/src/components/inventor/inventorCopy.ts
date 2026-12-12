/**
 * Os textos das peças do Inventor no Estúdio (proposta visual de 11/12/2026). ⚠️ Ficam FORA dos
 * dicionários comuns (`core/i18n/shared`) de propósito: os dicionários entram na primeira tela do
 * Estúdio, e o teto do pacote inicial (`initialBundleBudget.test.ts`, 380 kB) não comporta textos
 * que só a faixa Inventor do Kids lê. Só português, como o resto da faixa.
 */
export const INVENTOR_COPY = {
  partes: {
    titulo: 'Partes do projeto:',
    estado: { todo: 'A fazer', testing: 'Testando', done: 'Feito' },
    nova: 'Nova parte do projeto',
    exemplo: 'Ex.: Drones',
    por: 'Pôr parte',
    avancar: (nome: string, estado: string) => `${nome}, ${estado}. Tocar muda o estado`,
    tirar: (nome: string) => `Tirar a parte ${nome}`,
    conta: (feitas: number, total: number) => `${feitas} de ${total} feitas`,
    porPilha: (nome: string) => `Pôr a pilha escolhida na parte ${nome}`,
    semBlocos: 'Abra os blocos do projeto para pôr pilhas e testar a parte.',
    semPilha: 'Escolha um bloco de uma pilha de Eventos ou de Laços e toque em + de novo.',
    pilhaPosta: (pilha: string, parte: string) => `“${pilha}” entrou na parte ${parte}.`,
    testar: (nome: string) => `Testar só ${nome}`,
    testando: (nome: string) => `Testando só: ${nome}. As outras pilhas estão de fora.`,
    voltar: 'Voltar ao jogo inteiro',
    semTeste: {
      'sem-blocos': 'O teste de uma parte vale no projeto de blocos.',
      'sem-pilhas': 'Ponha uma pilha na parte antes de testar.',
      multiplayer: 'Num jogo de Multiplayer, teste o jogo inteiro.',
      inline: 'Neste projeto o código fica dentro da página: teste o jogo inteiro.',
      diferente:
        'O código mudou na Ponte: volte aos blocos e rode de novo antes de testar a parte.',
    },
  },
  ponte: {
    titulo: 'O que o texto quer dizer',
    dica: 'Clique num bloco e a linha dele acende. Antes de mudar um número no texto, diga o que você acha que vai acontecer.',
    palavras: {
      let: 'cria um valor com nome e o valor do começo.',
      if: 'é o bloco “se”: o que está entre parênteses é a condição.',
      compare: 'maior que, menor que, igual a.',
      property: 'uma informação de um personagem: aqui, a posição x do drone.',
      function: 'uma ação com nome que recebe um valor (a ação com valor dos blocos).',
      braces: 'o que fica dentro do bloco, como o encaixe do “se”.',
    },
  },
  fichas: {
    categoria: '📦 Fichas e coleções',
    tabela: (nome: string) => `A coleção ${nome}, uma ficha por linha`,
    mudou: 'O que acendeu mudou; o resto ficou igual.',
    igual: 'Nada mudou desde a leitura anterior.',
  },
  quemMaisUsa: {
    titulo: 'Quem mais usa o que você mudou',
    sozinho: (nome: string) => `Só esta pilha usa ${nome}: mudar aqui não mexe no resto.`,
    outras: (nome: string, n: number) =>
      `${n === 1 ? 'Outra pilha usa' : `Outras ${n} pilhas usam`} ${nome}. Teste ${n === 1 ? 'ela' : 'elas'} também:`,
  },
  ondeEsta: {
    titulo: (nome: string) => `Onde está ${nome} agora`,
    x3d: 'anda para a direita',
    y3d: 'é a altura',
    z3d: 'anda para o fundo',
    x2d: 'anda para a direita',
    y2d: 'anda para baixo',
    mesa: 'A mesa começa no 0, no canto de trás à esquerda. Cada casa vale 1.',
    lenta: 'Câmera lenta',
    lentaParar: 'Parar a câmera lenta',
    vistaDeCima: 'Vista de cima',
  },
  mural: {
    zappy: (n: number) => `blocos com apoio do Zappy (${n})`,
    comoJogar: 'Como jogar',
    comoJogarNota: 'Quem nunca viu o jogo precisa conseguir jogar só com isto.',
    testei: 'O que você fez e testou',
    testeiExemplo: 'Ex.: fiz a patrulha dos drones e testei com velocidade 2 e 6',
  },
} as const
