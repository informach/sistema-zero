import type { ProvaDoConstrutor } from './tipos'

// Regulamento Mirim 2026, item 12.5. Cada questão tem cinco alternativas e uma resposta.
// Os desenhos e os resultados são os da edição numérica. A ordem vai do mais fácil ao mais difícil:
// contas e medidas primeiro; o cartão girado, a reta e as vistas de cubos ficam no último trecho.
export const MIRIM_2_FASE_2: ProvaDoConstrutor = {
  arquivo: 'mirim-2-fase-2',
  titulo: 'Mirim 2 · 2ª fase',
  pausas: [5, 10],
  questoes: [
    {
      tema: 'Converter horas, dias e escalas',
      aula: 41,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'tempo-e-medidas-2#7' },
      enunciado:
        'Uma viagem de navio durou 3 dias e 5 horas. Quantas horas a viagem durou ao todo?',
      figura: {
        desenho: 'co2-dias-horas',
        titulo: 'Os dias e as horas da viagem',
        descricao:
          'Três cartões, cada um com um sol e uma lua e a legenda 1 dia. Depois, o sinal de mais e um relógio com a legenda 5 horas. Embaixo, a pergunta: ao todo, quantas horas.',
        valores: { dias: 3, horas: 5 },
      },
      comoPensar:
        'Um dia tem 24 horas. Três dias são 24 + 24 + 24 = 72 horas. Com as 5 horas a mais: 72 + 5 = 77 horas.',
      alternativas: ['8', '41', '77', '185', '72'],
      certa: 2,
      porques: {
        '0': 'Somou 3 e 5 sem converter: os dias precisam virar horas antes.',
        '1': 'Contou o dia com 12 horas, só a parte clara. Um dia inteiro tem 24 horas.',
        '3': 'Usou 60, que é dos minutos na hora. Um dia tem 24 horas.',
        '4': 'Você contou os três dias. Faltam as cinco horas do fim da viagem.',
      },
    },
    {
      tema: 'Trocas na conta de somar e subtrair',
      aula: 4,
      treino: {
        nivel: 'intermediario',
        jogo: 20,
        caso: 'mo.construtor.trocas-posicionais.intermediate.1',
      },
      enunciado:
        'A escola juntou 5.003 tampinhas e já levou 2.748 para a reciclagem. Quantas tampinhas ainda faltam levar?',
      figura: {
        desenho: 'co2-conta-armada',
        titulo: 'A conta armada',
        descricao:
          'A conta armada com as casas do milhar, da centena, da dezena e da unidade: 5.003 menos 2.748. Embaixo do traço, quatro casas vazias com ponto de interrogação.',
        valores: { cima: '5003', baixo: '2748', sinal: '−' },
      },
      comoPensar:
        'Não dá para tirar 8 de 3. Troque 1 milhar por 10 centenas, 1 centena por 10 dezenas e 1 dezena por 10 unidades: ficam 4 milhares, 9 centenas, 9 dezenas e 13 unidades. 13 − 8 = 5, 9 − 4 = 5, 9 − 7 = 2 e 4 − 2 = 2: 2.255. Confira: 2.255 + 2.748 = 5.003.',
      alternativas: ['3.745', '3.255', '2.256', '2.255', '2.355'],
      certa: 3,
      porques: {
        '0': 'Tirou o menor do maior em cada coluna. 3 menos 8 não dá: é preciso trocar.',
        '1': 'Fez as trocas pelos zeros, mas não tirou 1 do 5 do milhar.',
        '2': 'Some sua resposta a 2.748. O resultado passa do total por uma tampinha.',
        '4': 'Ao trocar uma centena por dez dezenas, você fica com nove centenas para subtrair.',
      },
    },
    {
      tema: 'Multiplicar decompondo',
      aula: 6,
      treino: { nivel: 'basico', jogo: 20, caso: 'mo.construtor.multiplicar-decompor.basic.3' },
      enunciado:
        'No teatro há 23 fileiras com 46 cadeiras em cada uma. Quantas cadeiras há no teatro?',
      figura: {
        desenho: 'co2-teatro',
        titulo: 'As cadeiras do teatro',
        descricao:
          'O teatro visto de cima: o palco e fileiras de cadeiras, com reticências no meio das fileiras e entre elas. Do lado, 23 fileiras; embaixo, 46 cadeiras em cada fileira.',
        valores: { cadeiras: 46, fileiras: 23 },
      },
      comoPensar:
        'Separe as fileiras em 20 e 3. Em 20 fileiras: 20 vezes 46 dá 920. Em 3 fileiras: 3 vezes 46 dá 138. Juntando: 920 + 138 = 1.058 cadeiras.',
      alternativas: ['818', '938', '920', '966', '1.058'],
      certa: 4,
      porques: {
        '0': 'Fez só 20 vezes 40 e 3 vezes 6: faltaram 20 vezes 6 e 3 vezes 40.',
        '1': 'Fez 20 vezes 46 certo, mas nas outras 3 fileiras contou só 3 vezes 6.',
        '2': 'Essa é a quantidade de cadeiras em 20 fileiras. Faltam três fileiras.',
        '3': 'Você contou 20 fileiras e mais uma. Faltam outras duas de 46 lugares.',
      },
    },
    {
      tema: 'A unidade de medida importa',
      aula: 36,
      treino: { nivel: 'intermediario', jogo: 24, caso: 'tempo-e-medidas-5#1' },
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
      comoPensar:
        'Primeiro a mesma unidade: 5 kg são 5.000 g. Em 1.000 g cabem 4 pacotes de 250 g; em 5.000 g cabem 5 vezes 4, que dá 20 pacotes.',
      alternativas: ['20', '50', '2', '200', '4'],
      certa: 0,
      porques: {
        '1': 'Dividiu 250 por 5: os números estão em unidades diferentes.',
        '2': 'Contou 1 kg como 100 g. Um quilo tem 1.000 gramas.',
        '3': 'Pôs um zero a mais: 5 kg são 5.000 g, não 50.000 g.',
        '4': 'Quatro pacotes formam um quilo. A saca tem cinco quilos.',
      },
    },
    {
      tema: 'Escolher a operação e conferir',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 27, caso: 'mo.construtor.jogo.intermediate.27#3' },
      enunciado:
        'O álbum tem 240 figurinhas. Debinha já colou 96. Cada pacote traz 6 figurinhas, e nenhuma sai repetida. Quantos pacotes faltam para completar o álbum?',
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
      comoPensar:
        'Primeiro o que falta: 240 − 96 = 144 figurinhas. Depois, os pacotes: 144 dividido por 6 dá 24. Confira: 24 pacotes de 6 são 144, e 144 + 96 = 240.',
      alternativas: ['40', '24', '144', '16', '23'],
      certa: 1,
      porques: {
        '0': 'Dividiu as 240 por 6: esqueceu as 96 que já estão coladas.',
        '2': '144 são as figurinhas que faltam; a pergunta é de pacotes.',
        '3': 'Dividiu as 96 coladas por 6: a conta é com as que faltam.',
        '4': 'Com 23 pacotes você ganha 138 figurinhas. Ainda faltam seis.',
      },
    },
    {
      tema: 'Pistas e um contraexemplo',
      aula: 40,
      treino: { nivel: 'avancado', jogo: 25, caso: 'mo.construtor.area.advanced.1' },
      enunciado:
        'Dedé disse: “Todo número de dois algarismos cujos algarismos somam 9 é ímpar.” Qual é o menor número que mostra que ele errou?',
      figura: {
        desenho: 'co2-afirmacao',
        titulo: 'A frase de Dedé',
        descricao:
          'O nome Dedé, com um balão de fala: todo número de dois algarismos cujos algarismos somam 9 é ímpar. Embaixo, os números que ele testou: 27, 45 e 63, todos ímpares. Depois, a pergunta: o menor que desmente.',
        valores: {
          nome: 'Dedé',
          fala: ['Todo número de dois algarismos', 'cujos algarismos somam 9', 'é ímpar!'],
          exemplos: [27, 45, 63],
          legenda: 'o que ele testou:',
          legenda2: 'todos ímpares',
          pergunta: 'o menor que desmente: ?',
        },
      },
      comoPensar:
        'Para desmentir, basta um número par cujos algarismos somam 9. Em ordem: 18, 27, 36… O 18 é par e 1 + 8 = 9. Não há menor: antes dele, só o 9, que tem um algarismo.',
      alternativas: ['27', '18', '90', '36', '9'],
      certa: 1,
      porques: {
        '0': '27 é ímpar: concorda com Dedé, não mostra o erro.',
        '2': '90 desmente Dedé, mas não é o menor: há números menores que também desmentem.',
        '3': 'A soma dá nove e o número é par. Procure um número menor que também sirva.',
        '4': 'O número precisa ter dois algarismos e ser par.',
      },
    },
    {
      tema: 'O número escondido no código',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'balancas-5#6' },
      enunciado: 'Figuras iguais valem números iguais. Olhe as três contas. Quanto vale o sol?',
      figura: {
        desenho: 'cp-codigo',
        titulo: 'As três contas',
        descricao:
          'Três contas com figuras: estrela mais estrela é igual a 14; estrela mais lua é igual a 11; lua mais sol mais sol é igual a 20.',
        valores: { contas: ['estrela estrela = 14', 'estrela lua = 11', 'lua sol sol = 20'] },
      },
      comoPensar:
        'Duas estrelas valem 14: cada estrela vale 7. Estrela e lua valem 11: a lua vale 4. Lua e dois sóis valem 20: os dois sóis valem 16, e cada sol vale 8. Confira: 4 + 8 + 8 = 20.',
      alternativas: ['16', '10', '4', '7', '8'],
      certa: 4,
      porques: {
        '0': '16 é o valor dos dois sóis juntos: falta dividir por 2.',
        '1': 'Dividiu 20 por 2 sem tirar antes a lua da conta.',
        '2': 'Esse é o valor da lua. Tire a lua dos 20 e divida o restante entre dois sóis.',
        '3': 'Esse é o valor da estrela. Descubra a lua antes de procurar o sol.',
      },
    },
    {
      tema: 'Quanto a temperatura mudou no dia',
      aula: 44,
      treino: { nivel: 'avancado', jogo: 39, caso: 'mo.construtor.jogo.advanced.39#3' },
      enunciado:
        'Na quinta, a temperatura mudou o dobro do que mudou na terça. Qual foi a temperatura máxima da quinta?',
      figura: {
        desenho: 'cano-temperaturas',
        titulo: 'O tempo na semana',
        descricao:
          'Um quadro com a máxima e a mínima de quatro dias. Segunda: máxima 22 graus, mínima 14. Terça: 19 e 13. Quarta: 27 e 16. Quinta: máxima com ponto de interrogação, mínima 11.',
        valores: {
          titulo: 'O tempo na semana',
          dias: ['segunda', 'terça', 'quarta', 'quinta'],
          maximas: [22, 19, 27, '?'],
          minimas: [14, 13, 16, 11],
          legenda: 'mudança do dia: da mínima até a máxima',
        },
      },
      comoPensar:
        'Na terça, a temperatura foi de 13 a 19 graus: mudou 6. Na quinta mudou o dobro: 12 graus. Ela começou em 11, e 11 + 12 = 23 graus.',
      alternativas: ['17 °C', '38 °C', '23 °C', '22 °C', '12 °C'],
      certa: 2,
      porques: {
        '0': 'Usou a mesma mudança da terça, 6 graus. Na quinta mudou o dobro.',
        '1': 'Dobrou a máxima da terça. O dobro é da mudança, não da temperatura.',
        '3': 'Dobrou a mínima da quinta. O dobro é da mudança da terça.',
        '4': '12 graus é quanto a temperatura mudou. Falta somar com a mínima.',
      },
    },
    {
      tema: 'Frações equivalentes na reta',
      aula: 17,
      treino: { nivel: 'basico', jogo: 28, caso: 'mo.construtor.jogo.basic.28#1' },
      enunciado:
        'A reta de 0 a 1 está dividida em 12 partes iguais. Contando a partir do 0, em qual tracinho fica o ¾?',
      figura: {
        desenho: 'co2-reta',
        titulo: 'A reta de 0 a 1',
        descricao:
          'Uma reta de 0 a 1 com tracinhos que a dividem em 12 partes iguais; só o 0 e o 1 estão escritos. Embaixo, a pergunta: em qual tracinho fica o três quartos.',
        valores: { partes: 12, marca: '¾' },
      },
      comoPensar:
        'Os 12 pedaços formam 4 quartos iguais, de 3 pedaços cada. Três quartos são 3 + 3 + 3 = 9 pedaços: o ¾ fica no 9º tracinho, o mesmo ponto que nove doze avos.',
      alternativas: ['3', '10', '6', '4', '9'],
      certa: 4,
      porques: {
        '0': 'Contou 3 tracinhos: ¾ são 3 partes de 4, e cada quarto tem 3 pedaços.',
        '1': 'Contou o tracinho do 0 como o primeiro: o 0 é o ponto de partida.',
        '2': 'Esse é o meio da reta. Avance mais um quarto.',
        '3': 'O quatro diz em quantas partes iguais o inteiro foi dividido. Cada quarto ocupa três espaços.',
      },
    },
    {
      tema: 'Partilha com o dobro, em barras',
      aula: 24,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'mo.construtor.igualdade.intermediate.2' },
      enunciado:
        'Debinha, Dedé e Helena dividiram 140 figurinhas. Dedé ficou com o dobro de Debinha. Helena ficou com 20 a mais que Dedé. Quantas ficaram com Helena?',
      figura: {
        desenho: 'co2-partilha',
        titulo: 'A partilha em barras',
        descricao:
          'Três linhas de barras iguais: Debinha tem 1 barra, Dedé tem 2 barras e Helena tem 2 barras e mais um pedaço de 20. Uma chave junta tudo: 140 juntos.',
        valores: {
          nomes: ['Debinha', 'Dedé', 'Helena'],
          barras: [1, 2, 2],
          extras: [0, 0, 20],
          total: 140,
        },
      },
      comoPensar:
        'Desenhe barras: Debinha tem 1, Dedé tem 2 e Helena tem 2 e mais 20. Tirando os 20, sobram 120 em 5 barras iguais: cada barra vale 24. Helena tem 24 + 24 + 20 = 68. Confira: 24 + 48 + 68 = 140.',
      alternativas: ['68', '24', '76', '48', '44'],
      certa: 0,
      porques: {
        '1': '24 é uma barra só: é a parte de Debinha.',
        '2': 'Dividiu 140 em 5 barras sem tirar antes os 20 a mais de Helena.',
        '3': '48 é a parte de Dedé; Helena tem 20 a mais que ele.',
        '4': 'Você acrescentou 20 à parte de Debinha. Helena recebe 20 a mais que Dedé.',
      },
    },
    {
      tema: 'O que se conserva ao girar e espelhar',
      aula: 33,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'orientacao-espacial-3#7' },
      enunciado:
        'O cartão mostra 1986 com algarismos de relógio digital. Debinha gira o cartão meia volta. O traço do 1 continua valendo 1. Que número ela lê?',
      figura: {
        desenho: 'co2-cartao-girado',
        titulo: 'O cartão e a meia volta',
        descricao:
          'Um cartão escuro com o número 1986 em algarismos de relógio digital. Uma seta curva indica meia volta. Ao lado, um cartão tracejado com quatro pontos de interrogação: o que Debinha lê.',
        valores: { numero: '1986', legenda: 'o que Debinha lê' },
      },
      comoPensar:
        'Meia volta põe o último algarismo na frente e deixa cada um de cabeça para baixo. O 6 vira 9, o 8 continua 8, o 9 vira 6 e o 1 continua 1: 9861.',
      alternativas: ['6891', '1689', '1986', '9861', '9681'],
      certa: 3,
      porques: {
        '0': 'Só inverteu a ordem. Girando, cada algarismo fica de cabeça para baixo: o 6 vira 9.',
        '1': 'Trocou o 6 e o 9, mas a meia volta também leva o último algarismo para a frente.',
        '2': 'O cartão girou. Comece a leitura pelo algarismo que ficava à direita.',
        '4': 'As posições também mudam. Depois de girar, o 8 fica logo depois do primeiro algarismo.',
      },
    },
    {
      tema: 'Porcentagem de uma base que muda',
      aula: 23,
      treino: {
        nivel: 'intermediario',
        jogo: 25,
        caso: 'mo.construtor.porcentagem.intermediate.3',
      },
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
      comoPensar:
        '25% é um quarto. Um quarto de 80 é 20: o preço foi a 100. Um quarto de 100 é 25: na promoção ficou 100 − 25 = 75 reais. A base mudou de 80 para 100.',
      alternativas: ['80', '100', '75', '60', '55'],
      certa: 2,
      porques: {
        '0': 'Achou que subir e baixar 25% se anulam. O desconto é sobre 100, não sobre 80.',
        '1': 'Parou no aumento: falta o desconto da promoção.',
        '3': 'Tirou 25% dos 80 e esqueceu o aumento.',
        '4': 'O desconto vale 25 reais. Tire esse valor do preço que já subiu.',
      },
    },
    {
      tema: 'O bloco escondido: menos cubos para duas vistas',
      aula: 35,
      treino: { nivel: 'avancado', jogo: 10, caso: 'mo.construtor.cubos.advanced.1' },
      enunciado:
        'Veja as torres de frente e de lado. Elas começam no chão, sem espaços entre os cubos. Qual é o menor número de cubos possível?',
      figura: {
        desenho: 'vistas-frente-lado',
        titulo: 'As vistas de frente e de lado',
        descricao:
          'Duas vistas de uma construção de cubos. De frente: colunas de 3, 2 e 1 cubo. De lado: colunas de 3, 1 e 1 cubo.',
        valores: { frente: [3, 2, 1], lado: [3, 1, 1] },
      },
      comoPensar:
        'Uma torre de 3 serve à coluna de 3 da frente e à de 3 do lado. A torre de 2 fica na mesma fileira dela. A torre de 1 cobre uma fileira de 1 do lado; a outra fileira de 1 pede mais 1 cubo: 3 + 2 + 1 + 1 = 7.',
      alternativas: ['7', '11', '6', '12', '8'],
      certa: 0,
      porques: {
        '1': 'Somou os quadrados das duas vistas: a mesma torre pode aparecer nas duas.',
        '2': 'Montou só a vista de frente. De lado, ainda falta cubo numa fileira de 1.',
        '3': 'Encheu todos os lugares possíveis: esse é o maior número, não o menor.',
        '4': 'Uma mesma torre de três cubos pode aparecer nas duas vistas. Veja se há um cubo que pode sair.',
      },
    },
    {
      tema: 'Caminhos que evitam uma esquina',
      aula: 29,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'mo.construtor.caminhos.intermediate.1' },
      enunciado:
        'Andando só para a direita ou para cima pelas ruas, sem passar pela esquina fechada, quantos caminhos diferentes levam da casa à escola?',
      figura: {
        desenho: 'co2-ruas',
        titulo: 'As ruas da casa à escola',
        descricao:
          'Uma malha de ruas com 3 quarteirões para a direita e 3 para cima. A casa fica embaixo à esquerda e a escola em cima à direita. A esquina 2 para a direita e 1 para cima está fechada, com um X vermelho. Setas mostram: só para a direita ou para cima.',
        valores: { colunas: 3, linhas: 3, fechada: [2, 1] },
      },
      comoPensar:
        'Escreva em cada esquina quantos caminhos chegam até ela: cada uma soma a de baixo com a da esquerda, e a esquina fechada fica com 0. Na escola chegam 11. Confira: são 20 sem a esquina fechada, e 9 deles passam por ela.',
      alternativas: ['20', '11', '9', '19', '10'],
      certa: 1,
      porques: {
        '0': 'Contou todos os caminhos, inclusive os que passam pela esquina fechada.',
        '2': '9 são os caminhos que passam pela esquina fechada: são os proibidos.',
        '3': 'Tirou um caminho só, mas pela esquina fechada passam vários caminhos.',
        '4': 'Some de novo os dois caminhos de entrada na última esquina. Só a esquina fechada fica com zero.',
      },
    },
    {
      tema: 'Pior caso com duas exigências',
      aula: 10,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.gavetas.intermediate.4' },
      enunciado:
        'Na caixa há 7 bolas vermelhas, 4 azuis e 3 verdes. Sem olhar, quantas bolas preciso tirar para ter certeza de pegar 2 vermelhas e 1 azul?',
      figura: {
        desenho: 'co2-caixa-bolas',
        titulo: 'A caixa de bolas',
        descricao:
          'Uma caixa com 14 bolas: 7 vermelhas, 4 azuis e 3 verdes. Ao lado, a legenda das cores e a pergunta: quantas tirar, sem olhar.',
        valores: { cores: ['vermelha', 'azul', 'verde'], quantas: [7, 4, 3] },
      },
      comoPensar:
        'Pense no pior caso. Podem sair as 7 vermelhas e as 3 verdes: 10 bolas e nenhuma azul. A próxima só pode ser azul, e as 2 vermelhas já saíram: 11. O outro pior caso, 3 verdes, 4 azuis e 1 vermelha, tem só 8 bolas.',
      alternativas: ['9', '3', '14', '11', '10'],
      certa: 3,
      porques: {
        '0': 'Garantiu só as 2 vermelhas. Com 9, podem sair 7 vermelhas e 2 verdes, sem azul.',
        '1': 'Com 3 bolas, só dá certo com sorte: a pergunta pede certeza.',
        '2': 'Tirou todas: dá certo, mas dá com menos.',
        '4': 'Ainda podem ter saído sete vermelhas e três verdes, sem nenhuma azul.',
      },
    },
  ],
}
