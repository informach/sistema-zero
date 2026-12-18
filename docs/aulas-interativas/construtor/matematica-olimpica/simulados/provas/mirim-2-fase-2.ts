import type { ProvaDoConstrutor } from './tipos'

/**
 * Mirim 2 · 2ª fase do Construtor (versão 2), no padrão do canvas do simulado do Construtor: 15
 * questões autorais de resposta em número (a criança escreve no teclado da tela), uma por tema da
 * lista da 2ª fase, do mais fácil ao mais difícil, em 3 trechos de 5. Cada questão traz até 3 erros
 * típicos, com o que cada um indica.
 */
export const MIRIM_2_FASE_2: ProvaDoConstrutor = {
  arquivo: 'mirim-2-fase-2',
  titulo: 'Mirim 2 · 2ª fase',
  pausas: [5, 10],
  questoes: [
    {
      tipo: 'numero',
      tema: 'Converter horas, dias e escalas',
      aula: 2,
      enunciado:
        'Uma viagem de navio durou 3 dias e 5 horas. Quantas horas a viagem durou ao todo?',
      figura: {
        desenho: 'co2-dias-horas',
        titulo: 'Os dias e as horas da viagem',
        descricao:
          'Três cartões, cada um com um sol e uma lua e a legenda 1 dia. Depois, o sinal de mais e um relógio com a legenda 5 horas. Embaixo, a pergunta: ao todo, quantas horas.',
        valores: { dias: 3, horas: 5 },
      },
      resposta: 77,
      unidade: 'horas',
      erros: [
        { valor: 8, porque: 'Somou 3 e 5 sem converter: os dias precisam virar horas antes.' },
        {
          valor: 41,
          porque: 'Contou o dia com 12 horas, só a parte clara. Um dia inteiro tem 24 horas.',
        },
        { valor: 185, porque: 'Usou 60, que é dos minutos na hora. Um dia tem 24 horas.' },
      ],
      comoPensar:
        'Um dia tem 24 horas. Três dias são 24 + 24 + 24 = 72 horas. Com as 5 horas a mais: 72 + 5 = 77 horas.',
    },
    {
      tipo: 'numero',
      tema: 'O bloco escondido: menos cubos para duas vistas',
      aula: 6,
      enunciado:
        'Veja as torres de frente e de lado. Elas começam no chão, sem espaços entre os cubos. Qual é o menor número de cubos possível?',
      figura: {
        desenho: 'vistas-frente-lado',
        titulo: 'As vistas de frente e de lado',
        descricao:
          'Duas vistas de uma construção de cubos. De frente: colunas de 3, 2 e 1 cubo. De lado: colunas de 3, 1 e 1 cubo.',
        valores: { frente: [3, 2, 1], lado: [3, 1, 1] },
      },
      resposta: 7,
      unidade: 'cubos',
      erros: [
        {
          valor: 11,
          porque: 'Somou os quadrados das duas vistas: a mesma torre pode aparecer nas duas.',
        },
        {
          valor: 6,
          porque: 'Montou só a vista de frente. De lado, ainda falta cubo numa fileira de 1.',
        },
        {
          valor: 12,
          porque: 'Encheu todos os lugares possíveis: esse é o maior número, não o menor.',
        },
      ],
      comoPensar:
        'Uma torre de 3 serve à coluna de 3 da frente e à de 3 do lado. A torre de 2 fica na mesma fileira dela. A torre de 1 cobre uma fileira de 1 do lado; a outra fileira de 1 pede mais 1 cubo: 3 + 2 + 1 + 1 = 7.',
    },
    {
      tipo: 'numero',
      tema: 'O que se conserva ao girar e espelhar',
      aula: 7,
      enunciado:
        'O cartão mostra 1986 com algarismos de relógio digital. A Lia gira o cartão meia volta. O traço do 1 continua valendo 1. Que número ela lê?',
      figura: {
        desenho: 'co2-cartao-girado',
        titulo: 'O cartão e a meia volta',
        descricao:
          'Um cartão escuro com o número 1986 em algarismos de relógio digital. Uma seta curva indica meia volta. Ao lado, um cartão tracejado com quatro pontos de interrogação: o que a Lia lê.',
        valores: { numero: '1986', legenda: 'o que a Lia lê' },
      },
      resposta: 9861,
      erros: [
        {
          valor: 6891,
          porque:
            'Só inverteu a ordem. Girando, cada algarismo fica de cabeça para baixo: o 6 vira 9.',
        },
        {
          valor: 1689,
          porque:
            'Trocou o 6 e o 9, mas a meia volta também leva o último algarismo para a frente.',
        },
      ],
      comoPensar:
        'Meia volta põe o último algarismo na frente e deixa cada um de cabeça para baixo. O 6 vira 9, o 8 continua 8, o 9 vira 6 e o 1 continua 1: 9861.',
    },
    {
      tipo: 'numero',
      tema: 'Pistas e um contraexemplo',
      aula: 12,
      enunciado:
        'O Leo disse: “Todo número de dois algarismos cujos algarismos somam 9 é ímpar.” Qual é o menor número que mostra que ele errou?',
      figura: {
        desenho: 'co2-afirmacao',
        titulo: 'A frase do Leo',
        descricao:
          'O Leo, com um balão de fala: todo número de dois algarismos cujos algarismos somam 9 é ímpar. Embaixo, os números que ele testou: 27, 45 e 63, todos ímpares. Depois, a pergunta: o menor que desmente.',
        valores: {
          nome: 'Leo',
          fala: ['Todo número de dois algarismos', 'cujos algarismos somam 9', 'é ímpar!'],
          exemplos: [27, 45, 63],
          legenda: 'o que ele testou:',
          legenda2: 'todos ímpares',
          pergunta: 'o menor que desmente: ?',
        },
      },
      resposta: 18,
      erros: [
        { valor: 27, porque: '27 é ímpar: concorda com o Leo, não mostra o erro.' },
        {
          valor: 90,
          porque: '90 desmente o Leo, mas não é o menor: há números menores que também desmentem.',
        },
      ],
      comoPensar:
        'Para desmentir, basta um número par cujos algarismos somam 9. Em ordem: 18, 27, 36… O 18 é par e 1 + 8 = 9. Não há menor: antes dele, só o 9, que tem um algarismo.',
    },
    {
      tipo: 'numero',
      tema: 'O número escondido no código',
      aula: 17,
      enunciado: 'Figuras iguais valem números iguais. Olhe as três contas. Quanto vale o sol?',
      figura: {
        desenho: 'cp-codigo',
        titulo: 'As três contas',
        descricao:
          'Três contas com figuras: estrela mais estrela é igual a 14; estrela mais lua é igual a 11; lua mais sol mais sol é igual a 20.',
        valores: {
          contas: ['estrela estrela = 14', 'estrela lua = 11', 'lua sol sol = 20'],
        },
      },
      resposta: 8,
      erros: [
        { valor: 16, porque: '16 é o valor dos dois sóis juntos: falta dividir por 2.' },
        { valor: 10, porque: 'Dividiu 20 por 2 sem tirar antes a lua da conta.' },
      ],
      comoPensar:
        'Duas estrelas valem 14: cada estrela vale 7. Estrela e lua valem 11: a lua vale 4. Lua e dois sóis valem 20: os dois sóis valem 16, e cada sol vale 8. Confira: 4 + 8 + 8 = 20.',
    },
    {
      tipo: 'numero',
      tema: 'Escolher a operação e conferir',
      aula: 18,
      enunciado:
        'O álbum tem 240 figurinhas. A Lia já colou 96. Cada pacote traz 6 figurinhas, e nenhuma sai repetida. Quantos pacotes faltam para completar o álbum?',
      figura: {
        desenho: 'co2-cartoes',
        titulo: 'O álbum e os pacotes',
        descricao:
          'Três cartões: 240 lugares no álbum, 96 já coladas e 6 em cada pacote. Embaixo, a pergunta: pacotes que faltam.',
        valores: {
          valores: ['240', '96', '6'],
          legendas: ['lugares no álbum', 'já coladas', 'em cada pacote'],
          pergunta: 'pacotes que faltam: ?',
        },
      },
      resposta: 24,
      unidade: 'pacotes',
      erros: [
        { valor: 40, porque: 'Dividiu as 240 por 6: esqueceu as 96 que já estão coladas.' },
        { valor: 144, porque: '144 são as figurinhas que faltam; a pergunta é de pacotes.' },
        { valor: 16, porque: 'Dividiu as 96 coladas por 6: a conta é com as que faltam.' },
      ],
      comoPensar:
        'Primeiro o que falta: 240 − 96 = 144 figurinhas. Depois, os pacotes: 144 dividido por 6 dá 24. Confira: 24 pacotes de 6 são 144, e 144 + 96 = 240.',
    },
    {
      tipo: 'numero',
      tema: 'Trocas na conta de somar e subtrair',
      aula: 19,
      enunciado:
        'A escola juntou 5003 tampinhas e já levou 2748 para a reciclagem. Quantas tampinhas ainda faltam levar?',
      figura: {
        desenho: 'co2-conta-armada',
        titulo: 'A conta armada',
        descricao:
          'A conta armada com as casas do milhar, da centena, da dezena e da unidade: 5003 menos 2748. Embaixo do traço, quatro casas vazias com ponto de interrogação.',
        valores: { cima: '5003', baixo: '2748', sinal: '−' },
      },
      resposta: 2255,
      unidade: 'tampinhas',
      erros: [
        {
          valor: 3745,
          porque: 'Tirou o menor do maior em cada coluna. 3 menos 8 não dá: é preciso trocar.',
        },
        {
          valor: 3255,
          porque: 'Fez as trocas pelos zeros, mas não tirou 1 do 5 do milhar.',
        },
      ],
      comoPensar:
        'Não dá para tirar 8 de 3. Troque 1 milhar por 10 centenas, 1 centena por 10 dezenas e 1 dezena por 10 unidades: ficam 4 milhares, 9 centenas, 9 dezenas e 13 unidades. 13 − 8 = 5, 9 − 4 = 5, 9 − 7 = 2 e 4 − 2 = 2: 2255. Confira: 2255 + 2748 = 5003.',
    },
    {
      tipo: 'numero',
      tema: 'Multiplicar decompondo',
      aula: 20,
      enunciado:
        'No teatro há 23 fileiras com 46 cadeiras em cada uma. Quantas cadeiras há no teatro?',
      figura: {
        desenho: 'co2-teatro',
        titulo: 'As cadeiras do teatro',
        descricao:
          'O teatro visto de cima: o palco e fileiras de cadeiras, com reticências no meio das fileiras e entre elas. Do lado, 23 fileiras; embaixo, 46 cadeiras em cada fileira.',
        valores: { cadeiras: 46, fileiras: 23 },
      },
      resposta: 1058,
      unidade: 'cadeiras',
      erros: [
        {
          valor: 818,
          porque: 'Fez só 20 vezes 40 e 3 vezes 6: faltaram 20 vezes 6 e 3 vezes 40.',
        },
        {
          valor: 938,
          porque: 'Fez 20 vezes 46 certo, mas nas outras 3 fileiras contou só 3 vezes 6.',
        },
      ],
      comoPensar:
        'Separe as fileiras em 20 e 3. Em 20 fileiras: 20 vezes 46 dá 920. Em 3 fileiras: 3 vezes 46 dá 138. Juntando: 920 + 138 = 1058 cadeiras.',
    },
    {
      tipo: 'numero',
      tema: 'A unidade de medida importa',
      aula: 22,
      enunciado:
        'Uma saca com 5 kg de arroz vai ser dividida em pacotes de 250 g. Quantos pacotes dá para encher?',
      figura: {
        desenho: 'co2-cartoes',
        titulo: 'A saca e o pacote',
        descricao:
          'Dois cartões: 5 kg, a saca de arroz, e 250 g, cada pacote. Embaixo, a pergunta: quantos pacotes.',
        valores: {
          valores: ['5 kg', '250 g'],
          legendas: ['a saca de arroz', 'cada pacote'],
          pergunta: 'pacotes: ?',
        },
      },
      resposta: 20,
      unidade: 'pacotes',
      erros: [
        { valor: 50, porque: 'Dividiu 250 por 5: os números estão em unidades diferentes.' },
        { valor: 2, porque: 'Contou 1 kg como 100 g. Um quilo tem 1000 gramas.' },
        { valor: 200, porque: 'Pôs um zero a mais: 5 kg são 5000 g, não 50000 g.' },
      ],
      comoPensar:
        'Primeiro a mesma unidade: 5 kg são 5000 g. Em 1000 g cabem 4 pacotes de 250 g; em 5000 g cabem 5 vezes 4, que dá 20 pacotes.',
    },
    {
      tipo: 'numero',
      tema: 'Lados, cantos e polígonos',
      aula: 25,
      enunciado:
        'Uma diagonal liga dois cantos que não são vizinhos. Quantas diagonais tem um hexágono, o polígono de 6 lados?',
      figura: {
        desenho: 'co2-poligono',
        titulo: 'O hexágono',
        descricao:
          'Um hexágono com os 6 cantos marcados e uma diagonal tracejada de exemplo. Ao lado, a pergunta: quantas diagonais.',
        valores: {
          lados: 6,
          diagonais: [[0, 2]],
          legenda: 'tracejada:',
          legenda2: 'uma diagonal',
          pergunta: 'diagonais: ?',
        },
      },
      resposta: 9,
      unidade: 'diagonais',
      erros: [
        { valor: 6, porque: '6 são os lados: eles ligam cantos vizinhos.' },
        {
          valor: 18,
          porque: 'Contou 3 por canto, mas assim cada diagonal entrou duas vezes, uma por ponta.',
        },
        { valor: 3, porque: '3 são só as diagonais que saem de um canto.' },
      ],
      comoPensar:
        'De cada canto saem 3 diagonais: ele não se liga a si mesmo nem aos 2 vizinhos. São 6 cantos com 3 cada, 18, mas assim cada diagonal foi contada pelas duas pontas: 18 dividido por 2 dá 9.',
    },
    {
      tipo: 'numero',
      tema: 'Frações equivalentes na reta',
      aula: 4,
      enunciado:
        'A reta de 0 a 1 está dividida em 12 partes iguais. Contando a partir do 0, em qual tracinho fica o ¾?',
      figura: {
        desenho: 'co2-reta',
        titulo: 'A reta de 0 a 1',
        descricao:
          'Uma reta de 0 a 1 com tracinhos que a dividem em 12 partes iguais; só o 0 e o 1 estão escritos. Embaixo, a pergunta: em qual tracinho fica o três quartos.',
        valores: { partes: 12, marca: '¾' },
      },
      resposta: 9,
      erros: [
        {
          valor: 3,
          porque: 'Contou 3 tracinhos: ¾ são 3 partes de 4, e cada quarto tem 3 pedaços.',
        },
        {
          valor: 10,
          porque: 'Contou o tracinho do 0 como o primeiro: o 0 é o ponto de partida.',
        },
      ],
      comoPensar:
        'Os 12 pedaços formam 4 quartos iguais, de 3 pedaços cada. Três quartos são 3 + 3 + 3 = 9 pedaços: o ¾ fica no 9º tracinho, o mesmo ponto que nove doze avos.',
    },
    {
      tipo: 'numero',
      tema: 'Porcentagem de uma base que muda',
      aula: 13,
      enunciado:
        'Uma camiseta custava 80 reais. O preço subiu 25%. Depois, na promoção, baixou 25% do preço novo. Quanto ela custa agora?',
      figura: {
        desenho: 'co2-etiquetas',
        titulo: 'O preço da camiseta',
        descricao:
          'Uma etiqueta com 80 reais. Uma seta com sobe 25% leva a uma etiqueta com ponto de interrogação; outra seta com baixa 25% leva à última etiqueta, agora, também com ponto de interrogação.',
        valores: {
          inicio: '80 reais',
          passos: ['sobe 25%', 'baixa 25%'],
          legenda: 'o preço da camiseta',
        },
      },
      resposta: 75,
      unidade: 'reais',
      erros: [
        {
          valor: 80,
          porque: 'Achou que subir e baixar 25% se anulam. O desconto é sobre 100, não sobre 80.',
        },
        { valor: 100, porque: 'Parou no aumento: falta o desconto da promoção.' },
        { valor: 60, porque: 'Tirou 25% dos 80 e esqueceu o aumento.' },
      ],
      comoPensar:
        '25% é um quarto. Um quarto de 80 é 20: o preço foi a 100. Um quarto de 100 é 25: na promoção ficou 100 − 25 = 75 reais. A base mudou de 80 para 100.',
    },
    {
      tipo: 'numero',
      tema: 'Caminhos que evitam uma esquina',
      aula: 10,
      enunciado:
        'Andando só para a direita ou para cima pelas ruas, sem passar pela esquina fechada, quantos caminhos diferentes levam da casa à escola?',
      figura: {
        desenho: 'co2-ruas',
        titulo: 'As ruas da casa à escola',
        descricao:
          'Uma malha de ruas com 3 quarteirões para a direita e 3 para cima. A casa fica embaixo à esquerda e a escola em cima à direita. A esquina 2 para a direita e 1 para cima está fechada, com um X vermelho. Setas mostram: só para a direita ou para cima.',
        valores: { colunas: 3, linhas: 3, fechada: [2, 1] },
      },
      resposta: 11,
      unidade: 'caminhos',
      erros: [
        {
          valor: 20,
          porque: 'Contou todos os caminhos, inclusive os que passam pela esquina fechada.',
        },
        {
          valor: 9,
          porque: '9 são os caminhos que passam pela esquina fechada: são os proibidos.',
        },
        {
          valor: 19,
          porque: 'Tirou um caminho só, mas pela esquina fechada passam vários caminhos.',
        },
      ],
      comoPensar:
        'Escreva em cada esquina quantos caminhos chegam até ela: cada uma soma a de baixo com a da esquerda, e a esquina fechada fica com 0. Na escola chegam 11. Confira: são 20 sem a esquina fechada, e 9 deles passam por ela.',
    },
    {
      tipo: 'numero',
      tema: 'Pior caso com duas exigências',
      aula: 15,
      enunciado:
        'Na caixa há 7 bolas vermelhas, 4 azuis e 3 verdes. Sem olhar, quantas bolas preciso tirar para ter certeza de pegar 2 vermelhas e 1 azul?',
      figura: {
        desenho: 'co2-caixa-bolas',
        titulo: 'A caixa de bolas',
        descricao:
          'Uma caixa com 14 bolas: 7 vermelhas, 4 azuis e 3 verdes. Ao lado, a legenda das cores e a pergunta: quantas tirar, sem olhar.',
        valores: { cores: ['vermelha', 'azul', 'verde'], quantas: [7, 4, 3] },
      },
      resposta: 11,
      unidade: 'bolas',
      erros: [
        {
          valor: 9,
          porque: 'Garantiu só as 2 vermelhas. Com 9, podem sair 7 vermelhas e 2 verdes, sem azul.',
        },
        { valor: 3, porque: 'Com 3 bolas, só dá certo com sorte: a pergunta pede certeza.' },
        { valor: 14, porque: 'Tirou todas: dá certo, mas dá com menos.' },
      ],
      comoPensar:
        'Pense no pior caso. Podem sair as 7 vermelhas e as 3 verdes: 10 bolas e nenhuma azul. A próxima só pode ser azul, e as 2 vermelhas já saíram: 11. O outro pior caso, 3 verdes, 4 azuis e 1 vermelha, tem só 8 bolas.',
    },
    {
      tipo: 'numero',
      tema: 'Partilha com o dobro, em barras',
      aula: 5,
      enunciado:
        'Ana, Bia e Caio dividiram 140 figurinhas. A Bia ficou com o dobro da Ana. O Caio ficou com 20 a mais que a Bia. Quantas ficaram com o Caio?',
      figura: {
        desenho: 'co2-partilha',
        titulo: 'A partilha em barras',
        descricao:
          'Três linhas de barras iguais: a Ana tem 1 barra, a Bia tem 2 barras e o Caio tem 2 barras e mais um pedaço de 20. Uma chave junta tudo: 140 juntos.',
        valores: {
          nomes: ['Ana', 'Bia', 'Caio'],
          barras: [1, 2, 2],
          extras: [0, 0, 20],
          total: 140,
        },
      },
      resposta: 68,
      unidade: 'figurinhas',
      erros: [
        { valor: 24, porque: '24 é uma barra só: é a parte da Ana.' },
        {
          valor: 76,
          porque: 'Dividiu 140 em 5 barras sem tirar antes os 20 a mais do Caio.',
        },
        { valor: 48, porque: '48 é a parte da Bia; o Caio tem 20 a mais que ela.' },
      ],
      comoPensar:
        'Desenhe barras: a Ana tem 1, a Bia tem 2 e o Caio tem 2 e mais 20. Tirando os 20, sobram 120 em 5 barras iguais: cada barra vale 24. O Caio tem 24 + 24 + 20 = 68. Confira: 24 + 48 + 68 = 140.',
    },
  ],
}
