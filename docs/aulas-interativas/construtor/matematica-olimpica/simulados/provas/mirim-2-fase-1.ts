import type { ProvaDoConstrutor } from './tipos'

/**
 * Mirim 2 · 1ª fase do Construtor (versão 2): as 15 questões autorais do canvas do simulado do
 * Construtor (9 e 10 anos), uma por tema do curso, do mais fácil ao mais difícil, em 3 trechos de
 * 5. A aula é o jogo do Básico do Construtor que a correção abre. A certa aparece três vezes em
 * cada letra.
 */
export const MIRIM_2_FASE_1: ProvaDoConstrutor = {
  arquivo: 'mirim-2-fase-1',
  titulo: 'Mirim 2 · 1ª fase',
  pausas: [5, 10],
  questoes: [
    {
      tema: 'Valor de cada casa, com troca',
      aula: 1,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.construtor.decimal.basic.4' },
      enunciado:
        'No quadro há 3 fichas no milhar, 12 na centena, nenhuma na dezena e 5 na unidade. Que número o quadro mostra?',
      figura: {
        desenho: 'co-quadro-valor',
        titulo: 'O quadro de valor',
        descricao:
          'Um quadro com quatro casas: milhar, centena, dezena e unidade. Embaixo de cada casa, quantas fichas ela tem: 3, 12, 0 e 5.',
        valores: { casas: ['milhar', 'centena', 'dezena', 'unidade'], fichas: [3, 12, 0, 5] },
      },
      alternativas: ['31205', '3125', '4205', '4250', '3205'],
      certa: 2,
      porques: {
        0: 'Você juntou os números sem fazer a troca. Dez das 12 centenas formam um milhar.',
        1: 'Esqueceu o zero das dezenas e a troca das centenas.',
        3: 'Trocou dezenas e unidades: as 5 fichas estão na unidade.',
        4: 'Faltou a troca: 12 centenas são 1 milhar e 2 centenas.',
      },
      comoPensar:
        '12 centenas são 1 milhar e 2 centenas. Com os 3 milhares, ficam 4 milhares, 2 centenas, 0 dezena e 5 unidades: 4205.',
    },
    {
      tema: 'Fração de um inteiro',
      aula: 4,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.construtor.fracoes.basic.3' },
      enunciado:
        'A barra tem 12 quadradinhos. Pintaram ¾ da barra. Quantos quadradinhos ficaram sem pintar?',
      figura: {
        desenho: 'co-barra-fracao',
        titulo: 'A barra de quadradinhos',
        descricao:
          'Uma barra com 12 quadradinhos, sem nenhum pintado. Embaixo, a barra está dividida em 4 partes iguais, cada uma marcada com ¼. A legenda diz: pintaram ¾ da barra.',
        valores: { quadradinhos: 12, partes: 4, parte: '¼', fracao: '¾' },
      },
      alternativas: ['9', '3', '4', '8', '6'],
      certa: 1,
      porques: {
        0: '9 são os pintados. A pergunta é quantos ficaram sem pintar.',
        2: '4 é em quantas partes a barra foi dividida.',
        3: 'Tirou 4 de 12. O ¾ fala de partes, não de 4 quadradinhos.',
        4: '6 seria metade da barra.',
      },
      comoPensar:
        'Cada quarto da barra tem 3 quadradinhos. Pintaram 3 quartos; sobrou 1 quarto: 3 quadradinhos.',
    },
    {
      tema: 'Padrão que cresce',
      aula: 3,
      treino: { nivel: 'avancado', jogo: 16, caso: 'padroes-iniciais-4#3' },
      enunciado:
        'Com palitos, a figura cresce: 1 quadrado usa 4 palitos, 2 quadrados usam 7 e 3 usam 10. Quantos palitos tem a 10ª figura?',
      figura: {
        desenho: 'co-palitos-quadrados',
        titulo: 'Quadrados de palitos',
        descricao:
          'Três figuras de palitos lado a lado: a 1ª é um quadrado (4 palitos), a 2ª são dois quadrados grudados (7 palitos) e a 3ª são três (10 palitos). Depois, reticências e a pergunta: 10ª figura.',
        valores: { palitos: [4, 7, 10], pergunta: 10 },
      },
      alternativas: ['40', '30', '28', '31', '34'],
      certa: 3,
      porques: {
        0: 'Contou 4 palitos para cada quadrado. Quadrados vizinhos dividem um palito.',
        1: 'Faltou o primeiro palito da esquerda.',
        2: '28 é a 9ª figura. Falta mais um passo.',
        4: 'Somou 3 a mais por figura vezes 10 e mais 4. A 1ª já tem os 4.',
      },
      comoPensar:
        'A cada figura entram 3 palitos. A 1ª tem 4; da 1ª à 10ª são mais 9 vezes 3 = 27. São 31 palitos.',
    },
    {
      tema: 'Contorno não é superfície',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 13, caso: 'mo.construtor.perimetro.intermediate.4' },
      enunciado:
        'A figura em forma de L foi feita com quadradinhos de 1 cm. Quantos centímetros tem o contorno dela?',
      figura: {
        desenho: 'co-malha-l',
        titulo: 'O L na malha',
        descricao:
          'Numa malha quadriculada, uma figura em forma de L com 6 quadradinhos pintados: uma coluna de 4 e, embaixo, mais 2 para a direita. O contorno está marcado. Ao lado: cada quadrado tem 1 cm de lado.',
        valores: {
          celulas: [
            [1, 1],
            [1, 2],
            [1, 3],
            [1, 4],
            [2, 4],
            [3, 4],
          ],
          lado: 1,
        },
      },
      alternativas: ['14', '6', '12', '10', '24'],
      certa: 0,
      porques: {
        1: '6 é a área: são 6 quadradinhos. A pergunta é o contorno.',
        2: 'Faltou contar 2 lados do degrau do L.',
        3: 'Contou só os lados de fora de um retângulo menor.',
        4: 'Multiplicou a área por 4: lados encostados não fazem contorno.',
      },
      comoPensar:
        'Ande pelo contorno contando os lados de 1 cm: 1 + 3 + 2 + 1 + 3 + 4 = 14 cm. É o mesmo contorno de um retângulo de 3 por 4.',
    },
    {
      tema: 'Ler o gráfico antes de calcular',
      aula: 11,
      treino: { nivel: 'basico', jogo: 11, caso: 'mo.construtor.dados.basic.3' },
      enunciado:
        'O gráfico mostra o esporte preferido da turma. Quantos alunos a mais escolheram futebol do que vôlei?',
      figura: {
        desenho: 'co-grafico-colunas',
        titulo: 'Esporte preferido da turma',
        descricao:
          'Um gráfico de colunas com o eixo de 0 a 16, de 2 em 2. Futebol chega ao 14, vôlei ao 8, basquete ao 10 e natação ao 6.',
        valores: {
          titulo: 'Esporte preferido da turma',
          nomes: ['futebol', 'vôlei', 'basquete', 'natação'],
          alunos: [14, 8, 10, 6],
          maximo: 16,
          passo: 2,
        },
      },
      alternativas: ['3', '22', '8', '14', '6'],
      certa: 4,
      porques: {
        0: 'Contou as linhas da grade. Cada linha vale 2 alunos.',
        1: 'Somou futebol e vôlei. A pergunta é quantos a mais.',
        2: '8 são os votos do vôlei.',
        3: '14 são os votos do futebol.',
      },
      comoPensar: 'Leia o eixo: futebol chega ao 14 e vôlei ao 8. 14 − 8 = 6 alunos a mais.',
    },
    {
      tema: 'Porcentagem sobre uma base',
      aula: 13,
      treino: {
        nivel: 'intermediario',
        jogo: 25,
        caso: 'mo.construtor.porcentagem.intermediate.2',
      },
      enunciado:
        'Um livro custa 40 reais. Na promoção, ele tem 25% de desconto. Quanto custa o livro na promoção?',
      figura: {
        desenho: 'co-etiqueta',
        titulo: 'A etiqueta da promoção',
        descricao:
          'A etiqueta de um livro com o preço de R$ 40 e, ao lado, um selo rosa: 25% de desconto. Embaixo: promoção da livraria.',
        valores: { item: 'Livro', preco: 40, desconto: 25, rodape: 'promoção da livraria' },
      },
      alternativas: ['15', '10', '30', '35', '65'],
      certa: 2,
      porques: {
        0: 'Tirou 25 reais. 25% é um quarto do preço, não 25 reais.',
        1: '10 reais é o desconto. Falta tirar do preço.',
        3: 'Tirou só 5 reais. Um quarto de 40 é 10.',
        4: 'Somou em vez de descontar.',
      },
      comoPensar: '25% é um quarto. Um quarto de 40 é 10. Na promoção: 40 − 10 = 30 reais.',
    },
    {
      tema: 'Caminhos possíveis',
      aula: 10,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'mo.construtor.caminhos.intermediate.2' },
      enunciado:
        'Da casa até a escola, andando só para a direita ou para cima pelas ruas, quantos caminhos diferentes existem?',
      figura: {
        desenho: 'co-caminhos',
        titulo: 'A malha das ruas',
        descricao:
          'Uma malha de ruas com 3 quadras para a direita e 2 para cima. A casa fica embaixo, à esquerda, e a escola em cima, à direita. Só vale andar para a direita ou para cima.',
        valores: { colunas: 3, linhas: 2 },
      },
      alternativas: ['10', '6', '4', '12', '9'],
      certa: 0,
      porques: {
        1: '6 são só os caminhos que começam para a direita.',
        2: '4 são só os caminhos que começam subindo.',
        3: '12 são as esquinas da malha.',
        4: 'Faltou um. Conte pelas esquinas.',
      },
      comoPensar:
        'Escreva em cada esquina quantos caminhos chegam: cada uma soma a de baixo com a da esquerda. A escola fica com 10.',
    },
    {
      tema: 'Contar pelo que falta',
      aula: 9,
      treino: { nivel: 'avancado', jogo: 17, caso: 'mo.construtor.ciclo.advanced.4' },
      enunciado: 'Quantos números de 1 a 30 não são múltiplos de 3?',
      figura: {
        desenho: 'co-quadro-numeros',
        titulo: 'Os números de 1 a 30',
        descricao:
          'Os números de 1 a 10 em quadrinhos, com o 3, o 6 e o 9 pintados. Depois, reticências e o 30, também pintado. A legenda diz: múltiplos de 3 pintados.',
        valores: { ate: 30, multiplo: 3, mostra: 10 },
      },
      alternativas: ['10', '20', '27', '21', '19'],
      certa: 1,
      porques: {
        0: '10 são os múltiplos de 3. A pergunta é os que não são.',
        2: 'Tirou só 3 números. De 1 a 30 há 10 múltiplos de 3.',
        3: 'Contou um a mais: o 30 é múltiplo de 3.',
        4: 'Contou um a menos. São 30 números ao todo.',
      },
      comoPensar: 'De 3 em 3 até 30 são 10 múltiplos. Os outros: 30 − 10 = 20 números.',
    },
    {
      tema: 'Igualdade na balança',
      aula: 5,
      treino: { nivel: 'intermediario', jogo: 3, caso: 'mo.construtor.igualdade.intermediate.1' },
      enunciado:
        'Na balança, 3 caixas iguais e 4 bolinhas pesam o mesmo que 1 caixa e 12 bolinhas. Quantas bolinhas pesa cada caixa?',
      figura: {
        desenho: 'co-balanca-dupla',
        titulo: 'A balança equilibrada',
        descricao:
          'Uma balança de dois pratos, equilibrada. No prato da esquerda, 3 caixas com ponto de interrogação e 4 bolinhas; no da direita, 1 caixa com ponto de interrogação e 12 bolinhas.',
        valores: { caixasEsquerda: 3, bolinhasEsquerda: 4, caixasDireita: 1, bolinhasDireita: 12 },
      },
      alternativas: ['8', '3', '6', '2', '4'],
      certa: 4,
      porques: {
        0: '8 é o que as 2 caixas pesam juntas.',
        1: 'Com 3 por caixa, um lado teria 13 e o outro 15.',
        2: 'Com 6 por caixa, um lado teria 22 e o outro 18.',
        3: 'Com 2 por caixa, um lado teria 10 e o outro 14.',
      },
      comoPensar:
        'Tire 1 caixa e 4 bolinhas dos dois lados: sobram 2 caixas de um lado e 8 bolinhas do outro. Cada caixa pesa 4.',
    },
    {
      tema: 'Garantir no pior caso',
      aula: 15,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.gavetas.intermediate.3' },
      enunciado:
        'Na caixa há 5 bolas vermelhas, 4 azuis e 3 verdes. Sem olhar, quantas bolas você precisa tirar para ter certeza de 3 da mesma cor?',
      figura: {
        desenho: 'co-caixa-bolas',
        titulo: 'A caixa de bolas',
        descricao:
          'Uma caixa com 12 bolas: 5 vermelhas, 4 azuis e 3 verdes. Ao lado, a legenda com as três cores. Em cima: sem olhar dentro da caixa.',
        valores: { cores: ['vermelhas', 'azuis', 'verdes'], quantidades: [5, 4, 3] },
      },
      alternativas: ['3', '10', '12', '7', '6'],
      certa: 3,
      porques: {
        0: 'Com 3, podem sair cores diferentes.',
        1: 'Com 10 dá certo, mas dá com menos.',
        2: 'Tirou todas. Dá com menos.',
        4: 'Com 6, podem sair 2 de cada cor.',
      },
      comoPensar:
        'No pior caso saem 2 de cada cor: 6 bolas sem 3 iguais. A 7ª completa 3 de alguma cor.',
    },
    {
      tema: 'Conjuntos que se sobrepõem',
      aula: 16,
      treino: { nivel: 'intermediario', jogo: 19, caso: 'mo.construtor.conjuntos.intermediate.1' },
      enunciado:
        'Na turma, 15 alunos gostam de futebol, 12 de vôlei e 5 dos dois. Todos gostam de pelo menos um. Quantos alunos tem a turma?',
      figura: {
        desenho: 'co-venn',
        titulo: 'Os dois grupos',
        descricao:
          'Dois círculos que se cruzam: gostam de futebol, 15, e gostam de vôlei, 12. No meio, onde os dois se cruzam, 5: os dois. Nas outras partes, pontos de interrogação. Embaixo: todos gostam de pelo menos um.',
        valores: { a: 'futebol', totalA: 15, b: 'vôlei', totalB: 12, ambos: 5 },
      },
      alternativas: ['27', '22', '17', '32', '20'],
      certa: 1,
      porques: {
        0: 'Somou 15 e 12: os 5 que gostam dos dois foram contados duas vezes.',
        2: 'Tirou os 5 duas vezes.',
        3: 'Somou os três números.',
        4: '15 + 5: esqueceu quem gosta só de vôlei.',
      },
      comoPensar:
        'Só futebol: 15 − 5 = 10. Só vôlei: 12 − 5 = 7. Com os 5 dos dois: 10 + 7 + 5 = 22.',
    },
    {
      tema: 'Dividir e interpretar o resto',
      aula: 21,
      treino: { nivel: 'basico', jogo: 21, caso: 'mo.construtor.divisao-euclidiana.basic.2' },
      enunciado:
        'Cada van leva no máximo 8 crianças. Quantas vans são necessárias para levar 50 crianças ao passeio?',
      figura: {
        desenho: 'co-vans',
        titulo: 'As vans do passeio',
        descricao:
          'Duas vans de 8 lugares e reticências. Embaixo, uma fila de crianças e reticências: 50 crianças. A legenda diz: cada van leva no máximo 8.',
        valores: { lugares: 8, criancas: 50 },
      },
      alternativas: ['6', '2', '58', '42', '7'],
      certa: 4,
      porques: {
        0: 'Em 6 vans cabem 48. Sobram 2 crianças.',
        1: '2 é o resto: as crianças que sobram.',
        2: 'Somou 50 e 8.',
        3: 'Tirou 8 de 50.',
      },
      comoPensar: '6 vans levam 48 crianças. Sobram 2, que precisam de mais uma van: 7 vans.',
    },
    {
      tema: 'Proporção numa receita',
      aula: 14,
      treino: { nivel: 'basico', jogo: 14, caso: 'mo.construtor.proporcao.basic.2' },
      enunciado:
        'Para 4 bolos, Debinha usa 6 ovos. Do mesmo jeito, quantos ovos ela usa para 10 bolos?',
      figura: {
        desenho: 'co-receita',
        titulo: 'A receita de Debinha',
        descricao: 'O cartão da receita de Debinha: 4 bolos, uma seta com a palavra usam e 6 ovos.',
        valores: { dona: 'Debinha', bolos: 4, ovos: 6 },
      },
      alternativas: ['15', '12', '20', '60', '24'],
      certa: 0,
      porques: {
        1: 'Somou 6 ao 6: dobrou os ovos, mas 10 bolos não são o dobro de 4.',
        2: 'Achou 2 ovos por bolo. São 3 ovos para 2 bolos.',
        3: 'Multiplicou 6 por 10.',
        4: 'Calculou para 16 bolos.',
      },
      comoPensar: '2 bolos usam 3 ovos. 10 bolos são 5 vezes 2 bolos: 5 vezes 3 = 15 ovos.',
    },
    {
      tema: 'Intervalos de tempo',
      aula: 23,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'mo.construtor.calendario.intermediate.2' },
      enunciado: 'O filme começou às 14h50 e durou 1 hora e 35 minutos. A que horas ele terminou?',
      figura: {
        desenho: 'co-relogio-duracao',
        titulo: 'O começo e o fim do filme',
        descricao:
          'Um relógio de ponteiros marcando o começo, 14h50. Uma seta com a palavra durou e 1h35 leva a um segundo relógio, tracejado, com um ponto de interrogação: terminou.',
        valores: { horas: 14, minutos: 50, duracaoHoras: 1, duracaoMinutos: 35 },
      },
      alternativas: ['15h85', '16h15', '15h25', '16h25', '16h45'],
      certa: 3,
      porques: {
        0: 'Somou os minutos sem trocar: 85 minutos são 1 hora e 25.',
        1: 'Faltaram 10 minutos.',
        2: 'Somou só os 35 minutos.',
        4: 'Passou 20 minutos.',
      },
      comoPensar: '14h50 + 1 hora = 15h50. Mais 10 minutos dá 16h; faltam 25: 16h25.',
    },
    {
      tema: 'Saber que não existe melhor',
      aula: 24,
      treino: { nivel: 'basico', jogo: 24, caso: 'mo.construtor.extremos.basic.4' },
      enunciado:
        'Use as cartas 1, 2, 3 e 4 sem repetir nenhuma. Forme dois números de dois algarismos. Qual é a maior soma possível?',
      figura: {
        desenho: 'co-cartas-soma',
        titulo: 'As cartas e a soma',
        descricao:
          'Quatro cartas: 1, 2, 3 e 4, cada uma usada uma vez só. Embaixo, dois números de duas casas vazias somados, igual a um ponto de interrogação: a maior soma possível.',
        valores: { cartas: [1, 2, 3, 4] },
      },
      alternativas: ['64', '75', '73', '70', '43'],
      certa: 2,
      porques: {
        0: '43 + 21: dá para pôr o 3 nas dezenas também.',
        1: 'Não dá 75: as dezenas valem no máximo 4 e 3.',
        3: 'Faltou somar as unidades.',
        4: '43 é o maior número que dá para formar, não a maior soma.',
      },
      comoPensar:
        'O que vale mais é a dezena: 4 e 3 nas dezenas dão 70. O 2 e o 1 nas unidades dão 3. A maior soma é 73.',
    },
  ],
}
