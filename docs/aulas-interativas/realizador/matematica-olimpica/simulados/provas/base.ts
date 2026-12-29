import type { ProvaDoRealizador } from './tipos'

/**
 * Prova de base do Realizador: 15 questões de escolha em 3 trechos de 5, da mais fácil à mais
 * difícil, para quem quer retomar a base (troco, desconto, medidas, horários, área, escala, prazos,
 * divisão com sobra, média, proporção, preço por quilo, parcelado, gráfico e estimativa). Contas da
 * vida adulta, com calculadora e consulta permitidas: a dificuldade está em ler, decidir a conta e
 * conferir. Conferidas por `base.test.ts`: cada uma de uma aula diferente (e fora das 20 da prova
 * intermediária), todas com figura que não entrega a resposta, a certa três vezes em cada letra,
 * cada errada um engano real com o porquê e o tipo (refeito por conta no teste), dois caminhos, um
 * "E se…?", "Ler em partes", "Onde isso aparece" e a faixa da estimativa em todas.
 */
export const BASE: ProvaDoRealizador = {
  arquivo: 'base',
  titulo: 'Prova de base',
  pausas: [5, 10],
  questoes: [
    // Trecho 1
    {
      tema: 'Troco',
      aula: 54,
      treino: { nivel: 'basico', jogo: 2, caso: 'mo.realizador.trocas-posicionais.basic.3' },
      enunciado:
        'Na padaria, a compra deu R$ 23,40. A pessoa pagou com uma nota de R$ 50,00. Quanto ela deve receber de troco?',
      figura: {
        desenho: 'rb-troco',
        titulo: 'Troco',
        descricao:
          'Um cupom da padaria com o total de R$ 23,40 ao lado de uma nota de R$ 50,00; o troco está como interrogação.',
        valores: { compra: '23,40', nota: '50,00' },
      },
      alternativas: ['R$ 27,60', 'R$ 33,40', 'R$ 26,60', 'R$ 6,60', 'R$ 73,40'],
      certa: 2,
      porques: {
        0: 'Tirou os centavos sem trocar 1 real por 100 centavos. Confira: 23,40 + 27,60 = 51,00, um real a mais que a nota.',
        1: 'Em cada casa, tirou o algarismo menor do maior. Onde falta, é preciso trocar: R$ 50,00 são 49 reais e 100 centavos.',
        3: 'Completou de R$ 23,40 até R$ 30,00 e parou: faltam os R$ 20,00 de 30 até 50.',
        4: 'Somou a compra e a nota: isso diz quanto dá tudo junto, não o que volta para a pessoa.',
      },
      tipos: { 0: 'testar', 1: 'relacao', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Complete de R$ 23,40 até R$ 50,00: 60 centavos levam a R$ 24,00, e mais R$ 26,00 chegam a R$ 50,00. O troco é 0,60 + 26,00 = R$ 26,60.',
      outroCaminho: {
        rotulo: 'na conta armada',
        texto:
          'Para tirar 40 centavos de 50,00, troque 1 real por 100 centavos: ficam 49 reais e 100 centavos. 100 − 40 = 60 centavos e 49 − 23 = 26 reais. Confira: 23,40 + 26,60 = 50,00.',
      },
      eSe: {
        pergunta: 'E se a pessoa desse R$ 50,40?',
        resposta: 'R$ 27,00: com os 40 centavos a mais, o troco fecha em reais.',
      },
      onde: 'Ao conferir o troco no caixa antes de guardar o dinheiro.',
      estimativa: { faixas: ['menos de R$ 20', 'R$ 20 a R$ 30', 'mais de R$ 30'], certa: 1 },
      lerEmPartes: {
        sei: ['A compra deu R$ 23,40.', 'A pessoa pagou com uma nota de R$ 50,00.'],
        pede: 'Quanto a pessoa deve receber de troco.',
      },
    },
    {
      tema: 'Desconto',
      aula: 20,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.realizador.porcentagem.basic.2' },
      enunciado:
        'Uma panela de pressão custa R$ 85,00 e está com 10% de desconto. Quanto se paga por ela com o desconto?',
      figura: {
        desenho: 'rb-desconto',
        titulo: 'Desconto',
        descricao:
          'A etiqueta de uma panela com o preço de R$ 85,00 e um selo de 10% de desconto; o preço com desconto está como interrogação.',
        valores: { preco: '85,00', desconto: 10 },
      },
      alternativas: ['R$ 8,50', 'R$ 75,00', 'R$ 93,50', 'R$ 84,15', 'R$ 76,50'],
      certa: 4,
      porques: {
        0: 'R$ 8,50 é o desconto. A pergunta é quanto se paga.',
        1: 'Tirou R$ 10 em vez de 10%. 10% de R$ 85,00 são R$ 8,50.',
        2: 'Somou os 10%. Confira: com desconto, o preço fica abaixo de R$ 85,00.',
        3: 'Calculou 1% em vez de 10%: 1% de 85 é 0,85; 10% é 8,50.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'testar', 3: 'relacao' },
      comoPensar:
        '10% é 1 parte de cada 10: R$ 85,00 ÷ 10 = R$ 8,50 de desconto. O preço fica 85,00 − 8,50 = R$ 76,50.',
      outroCaminho: {
        rotulo: 'na calculadora',
        texto: 'Com 10% de desconto, paga-se 90% do preço: 85 × 0,9 = 76,5, ou seja, R$ 76,50.',
      },
      eSe: {
        pergunta: 'E se o desconto fosse de 20%?',
        resposta: 'R$ 68,00: 20% são R$ 17,00, o dobro de R$ 8,50.',
      },
      onde: 'Ao conferir, no caixa, se o desconto anunciado na etiqueta foi mesmo dado.',
      estimativa: { faixas: ['menos de R$ 70', 'R$ 70 a R$ 85', 'mais de R$ 85'], certa: 1 },
      lerEmPartes: {
        sei: ['A panela custa R$ 85,00.', 'Ela está com 10% de desconto.'],
        pede: 'Quanto se paga pela panela com o desconto.',
      },
    },
    {
      tema: 'Litros e copos',
      aula: 5,
      treino: { nivel: 'basico', jogo: 6, caso: 'mo.realizador.medidas-unidades.basic.2' },
      enunciado: 'Uma garrafa tem 1,5 L de suco. Quantos copos de 250 mL dá para encher com ela?',
      figura: {
        desenho: 'rb-garrafa',
        titulo: 'Litros e copos',
        descricao:
          'Uma garrafa de 1,5 L de suco e um copo de 250 mL; quantos copos ela enche está como interrogação.',
        valores: { garrafa: '1,5 L', copo: '250 mL' },
      },
      alternativas: ['6 copos', '0,006 copo', '4 copos', '375 copos', '60 copos'],
      certa: 0,
      porques: {
        1: 'Dividiu 1,5 por 250 sem passar os litros para mL. As duas medidas precisam estar na mesma unidade.',
        2: 'Contou só o primeiro litro: 1.000 mL enchem 4 copos. Falta o meio litro.',
        3: 'Multiplicou 1,5 por 250. Para saber quantos copos cabem na garrafa, a conta é de dividir.',
        4: 'Passou 1,5 L para 15.000 mL. Confira: 1 L tem 1.000 mL, então 1,5 L tem 1.500 mL.',
      },
      tipos: { 1: 'relacao', 2: 'casos', 3: 'relacao', 4: 'testar' },
      comoPensar: '1,5 L são 1.500 mL. Cada copo leva 250 mL: 1.500 ÷ 250 = 6 copos.',
      outroCaminho: {
        rotulo: 'em quartos de litro',
        texto:
          '250 mL é um quarto de litro. 1 L enche 4 copos, e o meio litro enche mais 2. São 6 copos.',
      },
      eSe: {
        pergunta: 'E se os copos fossem de 300 mL?',
        resposta: '5 copos: 1.500 ÷ 300 = 5.',
      },
      onde: 'Ao calcular quantas garrafas de refrigerante comprar para servir um copo a cada pessoa.',
      estimativa: {
        faixas: ['menos de 1 copo', '1 a 10 copos', 'mais de 10 copos'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['A garrafa tem 1,5 L de suco.', 'Cada copo leva 250 mL.'],
        pede: 'Quantos copos dá para encher com a garrafa.',
      },
    },
    {
      tema: 'Horário de saída',
      aula: 2,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.realizador.relogio.basic.2' },
      enunciado:
        'Um turno de trabalho começa às 7h40 e dura 8 horas e 20 minutos, com o almoço incluído. A que horas ele termina?',
      figura: {
        desenho: 'rb-turno',
        titulo: 'Horário de saída',
        descricao:
          'Um relógio marcando 7h40, a entrada, e uma faixa com a duração de 8 horas e 20 minutos, com o almoço incluído; a hora da saída está como interrogação.',
        valores: { inicio: '7h40', duracao: '8 horas e 20 minutos' },
      },
      alternativas: ['15h60', '15h40', '8h20', '16h', '17h'],
      certa: 3,
      porques: {
        0: 'Somou horas e minutos sem trocar. Confira: o relógio não mostra 15h60; 60 minutos formam 1 hora.',
        1: 'Somou as 8 horas e deixou de fora os 20 minutos.',
        2: '8h20 é quanto o turno dura. A pergunta é a hora em que ele termina.',
        4: 'Somou mais 1 hora de almoço. O enunciado diz que o almoço já está incluído.',
      },
      tipos: { 0: 'testar', 1: 'casos', 2: 'pergunta', 4: 'pergunta' },
      comoPensar:
        'Some por partes: 7h40 + 8 horas = 15h40. Mais 20 minutos: 15h40 + 20 minutos = 16h.',
      outroCaminho: {
        rotulo: 'horas com horas, minutos com minutos',
        texto:
          '7 + 8 = 15 horas e 40 + 20 = 60 minutos. 60 minutos formam 1 hora: 15 horas e 60 minutos são 16h.',
      },
      eSe: {
        pergunta: 'E se o turno durasse 8 horas e 30 minutos?',
        resposta: 'Terminaria às 16h10: 10 minutos depois.',
      },
      onde: 'Ao planejar a que horas pegar o ônibus de volta depois de um turno de trabalho.',
      estimativa: {
        faixas: ['antes do meio-dia', 'do meio-dia às 18h', 'depois das 18h'],
        certa: 1,
      },
      lerEmPartes: {
        sei: [
          'O turno começa às 7h40.',
          'Ele dura 8 horas e 20 minutos.',
          'O almoço está incluído.',
        ],
        pede: 'A que horas o turno termina.',
      },
    },
    {
      tema: 'Tabela de horários',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'mo.realizador.relogio.intermediate.1' },
      enunciado:
        'Pela tabela da linha, o ônibus sai do bairro às 6h45 e chega ao centro às 7h30. Quanto tempo dura a viagem?',
      figura: {
        desenho: 'rb-onibus',
        titulo: 'Tabela de horários',
        descricao:
          'A tabela de horários de uma linha de ônibus: sai do bairro às 6h45 e chega ao centro às 7h30; o tempo de viagem está como interrogação.',
        valores: { sai: '6h45', chega: '7h30' },
      },
      alternativas: ['85 minutos', '45 minutos', '1 hora e 15 minutos', '30 minutos', '1 hora'],
      certa: 1,
      porques: {
        0: 'Fez 730 − 645, como números comuns. O relógio não conta de 100 em 100: 1 hora tem 60 minutos.',
        2: 'Nos minutos, fez 45 − 30, ao contrário. De 6h45 a 7h30 não chega a 1 hora.',
        3: 'Contou só de 7h a 7h30 e deixou de fora os 15 minutos de 6h45 a 7h.',
        4: 'Arredondou para a hora cheia. Confira: 6h45 + 1 hora = 7h45, depois da chegada.',
      },
      tipos: { 0: 'relacao', 2: 'relacao', 3: 'casos', 4: 'testar' },
      comoPensar:
        'Complete por partes: de 6h45 a 7h são 15 minutos; de 7h a 7h30, mais 30. São 15 + 30 = 45 minutos.',
      outroCaminho: {
        rotulo: 'tudo em minutos',
        texto:
          '6h45 são 6 × 60 + 45 = 405 minutos depois da meia-noite; 7h30 são 450. 450 − 405 = 45 minutos.',
      },
      eSe: {
        pergunta: 'E se o ônibus saísse às 6h50 e chegasse no mesmo horário?',
        resposta: '40 minutos: 10 até as 7h e mais 30.',
      },
      onde: 'Ao decidir a que horas sair de casa para chegar ao trabalho no horário.',
      estimativa: {
        faixas: ['até meia hora', 'entre meia hora e 1 hora', '1 hora ou mais'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['O ônibus sai do bairro às 6h45.', 'Ele chega ao centro às 7h30.'],
        pede: 'Quanto tempo dura a viagem.',
      },
    },
    // Trecho 2
    {
      tema: 'Piso',
      aula: 11,
      treino: { nivel: 'basico', jogo: 9, caso: 'mo.realizador.area.basic.3' },
      enunciado:
        'Um cômodo retangular mede 3 m por 4 m. Cada caixa de piso cobre 2 m². Quantas caixas são necessárias para cobrir o chão?',
      figura: {
        desenho: 'rb-piso',
        titulo: 'Piso',
        descricao:
          'O chão de um cômodo retangular com os lados de 3 m e 4 m e uma caixa de piso que cobre 2 m²; o número de caixas está como interrogação.',
        valores: { lado: '3 m', outroLado: '4 m', caixa: '2 m²' },
      },
      alternativas: ['7 caixas', '12 caixas', '4 caixas', '6 caixas', '24 caixas'],
      certa: 3,
      porques: {
        0: 'Usou o contorno do cômodo, 14 m, no lugar da área do chão.',
        1: '12 m² é a área do chão. Cada caixa cobre 2 m² dela.',
        2: 'Somou os lados, 3 + 4 = 7, e dividiu por 2. Confira: 4 caixas cobrem 8 m², e o chão tem 12 m².',
        4: 'Multiplicou a área por 2. Cada caixa cobre 2 m²: a área se divide por 2.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'testar', 4: 'relacao' },
      comoPensar: 'A área do chão é 3 × 4 = 12 m². Cada caixa cobre 2 m²: 12 ÷ 2 = 6 caixas.',
      outroCaminho: {
        rotulo: 'pelo desenho',
        texto:
          'Divida o chão em quadrados de 1 m de lado: são 3 fileiras de 4, ou 12 quadrados. Cada caixa cobre 2 deles: 6 caixas.',
      },
      eSe: {
        pergunta: 'E se cada caixa cobrisse 2,5 m²?',
        resposta: '5 caixas: 12 ÷ 2,5 = 4,8, e não se compra parte de caixa.',
      },
      onde: 'Ao calcular, na loja de material de construção, quantas caixas de piso levar para um quarto.',
      estimativa: {
        faixas: ['menos de 5 caixas', '5 a 10 caixas', 'mais de 10 caixas'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['O cômodo é retangular e mede 3 m por 4 m.', 'Cada caixa de piso cobre 2 m².'],
        pede: 'Quantas caixas cobrem o chão.',
      },
    },
    {
      tema: 'Escala de mapa',
      aula: 36,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.realizador.semelhanca.basic.1' },
      enunciado:
        'Num mapa, cada 1 cm representa 2 km. Duas cidades estão a 3,5 cm uma da outra no mapa. Qual é a distância real entre elas?',
      figura: {
        desenho: 'rb-mapa',
        titulo: 'Escala de mapa',
        descricao:
          'Um mapa com duas cidades ligadas por uma linha de 3,5 cm e a escala de 1 cm para 2 km; a distância real está como interrogação.',
        valores: { mapa: '3,5 cm', escala: '1 cm = 2 km' },
      },
      alternativas: ['7 km', '5,5 km', '1,75 km', '70 km', '6 km'],
      certa: 0,
      porques: {
        1: 'Somou 3,5 e 2. Cada centímetro vale 2 km: a conta é de multiplicar.',
        2: 'Dividiu 3,5 por 2. No mapa tudo fica menor: a distância real é maior que a do papel.',
        3: 'A vírgula sumiu na conta. Confira: 3,5 × 2 fica perto de 3 × 2 = 6, não de 60.',
        4: 'Usou só os 3 cm inteiros e deixou de fora o meio centímetro, que vale 1 km.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'testar', 4: 'casos' },
      comoPensar:
        'Cada centímetro vale 2 km. 3 cm valem 6 km, e o meio centímetro vale 1 km. Juntos, 7 km.',
      outroCaminho: {
        rotulo: 'numa tabela',
        texto: '1 cm → 2 km; 2 cm → 4 km; 3 cm → 6 km; 0,5 cm → 1 km. Então 3,5 cm → 7 km.',
      },
      eSe: {
        pergunta: 'E se a escala fosse de 1 cm para 5 km?',
        resposta: '17,5 km: 3,5 × 5.',
      },
      onde: 'Ao estimar, num mapa impresso ou no celular, a distância de uma viagem antes de sair.',
      estimativa: { faixas: ['menos de 5 km', '5 a 10 km', 'mais de 10 km'], certa: 1 },
      lerEmPartes: {
        sei: ['No mapa, cada 1 cm representa 2 km.', 'As cidades estão a 3,5 cm no mapa.'],
        pede: 'A distância real entre as duas cidades.',
      },
    },
    {
      tema: 'Dias até o vencimento',
      aula: 51,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.realizador.calendario.basic.4' },
      enunciado:
        'Hoje é dia 27, e o mês tem 30 dias. Uma conta vence no dia 10 do mês seguinte. Quantos dias faltam para o vencimento?',
      figura: {
        desenho: 'rb-calendario',
        titulo: 'Dias até o vencimento',
        descricao:
          'O fim de um mês de 30 dias, com o dia 27 marcado como hoje, e o começo do mês seguinte até o dia 10, marcado como vencimento; os dias que faltam estão como interrogação.',
        valores: { hoje: 27, fim: 30, vence: 10 },
      },
      alternativas: ['17 dias', '14 dias', '3 dias', '40 dias', '13 dias'],
      certa: 4,
      porques: {
        0: 'Fez 27 − 10, mas os dois dias são de meses diferentes.',
        1: 'Contou o dia de hoje. Os dias que faltam começam amanhã, no dia 28.',
        2: '3 dias é o que falta para este mês acabar. A conta vence no mês seguinte.',
        3: 'Somou os 30 dias do mês e os 10 do outro. Confira: de hoje, dia 27, só faltam 3 dias para o mês acabar.',
      },
      tipos: { 0: 'relacao', 1: 'casos', 2: 'pergunta', 3: 'testar' },
      comoPensar:
        'Conte a partir de amanhã: 28, 29 e 30 são 3 dias neste mês. No mês seguinte, do dia 1 ao dia 10, mais 10. São 3 + 10 = 13 dias.',
      outroCaminho: {
        rotulo: 'continuando a numeração',
        texto:
          'Se o mês seguinte continuasse a numeração, o dia 10 seria o dia 30 + 10 = 40. De 27 até 40: 40 − 27 = 13 dias.',
      },
      eSe: {
        pergunta: 'E se o mês tivesse 31 dias?',
        resposta: '14 dias: entra o dia 31.',
      },
      onde: 'Ao conferir se o salário cai antes do vencimento de um boleto.',
      estimativa: { faixas: ['menos de 7 dias', '7 a 20 dias', 'mais de 20 dias'], certa: 1 },
      lerEmPartes: {
        sei: ['Hoje é dia 27.', 'O mês tem 30 dias.', 'A conta vence no dia 10 do mês seguinte.'],
        pede: 'Quantos dias faltam para o vencimento.',
      },
    },
    {
      tema: 'Divisão que sobra',
      aula: 56,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.realizador.divisao-euclidiana.basic.2' },
      enunciado:
        'Uma excursão vai levar 50 pessoas. Cada van leva no máximo 12 pessoas. Quantas vans são necessárias para levar todo mundo?',
      figura: {
        desenho: 'rb-vans',
        titulo: 'Divisão que sobra',
        descricao:
          'Um grupo de 50 pessoas, desenhadas como bolinhas, e uma van que leva no máximo 12; o número de vans está como interrogação.',
        valores: { pessoas: 50, porVan: 12 },
      },
      alternativas: ['4 vans', '5 vans', '2 vans', '4,17 vans', 'Não dá: 50 não se divide por 12'],
      certa: 1,
      porques: {
        0: 'Arredondou para baixo. Confira: 4 vans levam 48 pessoas, e 2 ficam de fora.',
        2: '2 são as pessoas que sobram depois de 4 vans cheias.',
        3: 'Parou no resultado da calculadora. Não existe parte de van: o 0,17 são pessoas que ainda precisam de lugar.',
        4: 'A divisão não precisa ser exata. O que sobra pede mais uma van.',
      },
      tipos: { 0: 'testar', 2: 'pergunta', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        '4 vans levam 4 × 12 = 48 pessoas. Sobram 2, que precisam de mais uma van: 5 vans.',
      outroCaminho: {
        rotulo: 'na calculadora',
        texto:
          '50 ÷ 12 = 4,17. O que vem depois da vírgula quer dizer que 4 vans não bastam: arredonde para cima, 5.',
      },
      eSe: {
        pergunta: 'E se fossem 61 pessoas?',
        resposta: '6 vans: 5 vans levam 60, e 1 pessoa precisa de mais uma.',
      },
      onde: 'Ao contratar vans para uma excursão ou para levar a equipe a um evento.',
      estimativa: { faixas: ['menos de 3 vans', '3 a 6 vans', 'mais de 6 vans'], certa: 1 },
      lerEmPartes: {
        sei: ['A excursão vai levar 50 pessoas.', 'Cada van leva no máximo 12 pessoas.'],
        pede: 'Quantas vans são necessárias para levar todo mundo.',
      },
    },
    {
      tema: 'Média de gastos',
      aula: 58,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.realizador.dados.basic.2' },
      enunciado:
        'Com transporte, uma pessoa gastou R$ 210 em março, R$ 190 em abril e R$ 260 em maio. Qual foi o gasto médio por mês?',
      figura: {
        desenho: 'rb-gastos',
        titulo: 'Média de gastos',
        descricao:
          'Três colunas com o gasto de transporte: R$ 210 em março, R$ 190 em abril e R$ 260 em maio; a média está como interrogação.',
        valores: { meses: ['março', 'abril', 'maio'], gastos: [210, 190, 260] },
      },
      alternativas: ['R$ 660', 'R$ 210', 'R$ 220', 'R$ 330', 'R$ 225'],
      certa: 2,
      porques: {
        0: 'R$ 660 é o total dos três meses. A média reparte esse total pelos meses.',
        1: 'Ficou com o valor do meio. Confira: R$ 210 por mês dariam R$ 630, menos que os R$ 660 gastos.',
        3: 'Dividiu o total por 2. São 3 meses.',
        4: 'Fez o meio entre o menor e o maior gasto. A média usa os três meses.',
      },
      tipos: { 0: 'pergunta', 1: 'testar', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Some os três meses: 210 + 190 + 260 = 660. Reparta igualmente pelos 3 meses: 660 ÷ 3 = R$ 220.',
      outroCaminho: {
        rotulo: 'nivelando os meses',
        texto:
          'Maio passa de 220 em R$ 40. Dê R$ 10 a março e R$ 30 a abril: os três meses ficam com R$ 220.',
      },
      eSe: {
        pergunta: 'E se junho custasse R$ 300?',
        resposta: 'A média dos quatro meses vai a R$ 240: 960 ÷ 4.',
      },
      onde: 'Ao montar o orçamento do mês com base no que se gastou nos meses anteriores.',
      estimativa: {
        faixas: ['menos de R$ 190', 'R$ 190 a R$ 260', 'mais de R$ 260'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['É o gasto com transporte.', 'Março: R$ 210.', 'Abril: R$ 190.', 'Maio: R$ 260.'],
        pede: 'O gasto médio por mês.',
      },
    },
    // Trecho 3
    {
      tema: 'Receita para mais gente',
      aula: 21,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.realizador.proporcao.basic.2' },
      enunciado:
        'Uma receita de arroz leva 2 xícaras para servir 4 pessoas. Quantas xícaras de arroz são necessárias para servir 10 pessoas?',
      figura: {
        desenho: 'rb-receita',
        titulo: 'Receita para mais gente',
        descricao:
          'À esquerda, 2 xícaras de arroz para 4 pessoas; à direita, 10 pessoas, com as xícaras como interrogação.',
        valores: { xicaras: 2, pessoas: 4, novas: 10 },
      },
      alternativas: ['4 xícaras', '5 xícaras', '2,5 xícaras', '20 xícaras', '8 xícaras'],
      certa: 1,
      porques: {
        0: 'Dobrou a receita: ela serve 8 pessoas. Faltam 2.',
        2: '2,5 é quantas vezes a receita cabe em 10 pessoas. Cada vez leva 2 xícaras.',
        3: 'Contou 2 xícaras por pessoa. As 2 xícaras são para 4 pessoas.',
        4: 'Somou 6 xícaras porque são 6 pessoas a mais. Cada pessoa a mais pede meia xícara.',
      },
      tipos: { 0: 'casos', 2: 'pergunta', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        '2 xícaras para 4 pessoas é meia xícara por pessoa. Para 10 pessoas: 10 × 0,5 = 5 xícaras.',
      outroCaminho: {
        rotulo: 'em grupos de 4',
        texto:
          '4 pessoas → 2 xícaras; 8 pessoas → 4 xícaras. As 2 pessoas que faltam são metade de 4: mais 1 xícara. 4 + 1 = 5.',
      },
      eSe: {
        pergunta: 'E para 6 pessoas?',
        resposta: '3 xícaras: meia xícara para cada uma.',
      },
      onde: 'Ao cozinhar para mais gente do que a receita indica, num almoço de família ou nas marmitas da semana.',
      estimativa: {
        faixas: ['menos de 3 xícaras', '3 a 7 xícaras', 'mais de 7 xícaras'],
        certa: 1,
      },
      lerEmPartes: {
        sei: [
          'A receita leva 2 xícaras de arroz.',
          'Ela serve 4 pessoas.',
          'Agora são 10 pessoas.',
        ],
        pede: 'Quantas xícaras de arroz servem 10 pessoas.',
      },
    },
    {
      tema: 'Preço por quilo',
      aula: 49,
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.realizador.multiplicar-decompor.basic.3' },
      enunciado:
        'Um pacote de 400 g de biscoito custa R$ 6,00. Nesse mesmo preço, quanto custaria 1 kg do biscoito?',
      figura: {
        desenho: 'rb-pacote',
        titulo: 'Preço por quilo',
        descricao:
          'Um pacote de biscoito de 400 g por R$ 6,00 e uma balança com 1 kg; o preço do quilo está como interrogação.',
        valores: { peso: '400 g', preco: '6,00' },
      },
      alternativas: ['R$ 24,00', 'R$ 1,50', 'R$ 2,40', 'R$ 15,00', 'R$ 12,00'],
      certa: 3,
      porques: {
        0: 'Contou 1 kg como 4 pacotes de 400 g. 4 pacotes são 1.600 g; 1 kg tem 2 pacotes e meio.',
        1: 'R$ 1,50 é o preço de 100 g.',
        2: 'Multiplicou o preço por 0,4. Confira: 1 kg é mais que 400 g, então custa mais que R$ 6,00.',
        4: 'Contou 2 pacotes, 800 g. Faltam mais 200 g para 1 kg.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'testar', 4: 'casos' },
      comoPensar:
        '400 g custam R$ 6,00, e a metade, 200 g, custa R$ 3,00. 1 kg = 400 g + 400 g + 200 g: 6 + 6 + 3 = R$ 15,00.',
      outroCaminho: {
        rotulo: 'de 100 em 100 gramas',
        texto: '100 g custam 6,00 ÷ 4 = R$ 1,50. 1 kg são 10 vezes 100 g: 10 × 1,50 = R$ 15,00.',
      },
      eSe: {
        pergunta: 'E se outro pacote, de 500 g, custasse R$ 7,00?',
        resposta: 'O quilo sairia R$ 14,00: mais barato que o do pacote de 400 g.',
      },
      onde: 'Ao ler, na etiqueta da prateleira, o preço do quilo para comparar embalagens de tamanhos diferentes.',
      estimativa: { faixas: ['menos de R$ 6', 'R$ 6 a R$ 20', 'mais de R$ 20'], certa: 1 },
      lerEmPartes: {
        sei: ['O pacote tem 400 g de biscoito.', 'Ele custa R$ 6,00.'],
        pede: 'Quanto custaria 1 kg do biscoito, no mesmo preço.',
      },
    },
    {
      tema: 'Parcelado ou à vista',
      aula: 34,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.realizador.porcentagem.basic.3' },
      enunciado:
        'Uma TV custa R$ 1.500 à vista ou 10 parcelas de R$ 165. Quanto se paga a mais no parcelado, em reais?',
      figura: {
        desenho: 'rb-parcelado',
        titulo: 'Parcelado ou à vista',
        descricao:
          'Uma TV e dois cartões: à vista, R$ 1.500; parcelado, 10 parcelas de R$ 165. Quanto se paga a mais está como interrogação.',
        valores: { avista: '1.500', parcelas: 10, parcela: '165' },
      },
      alternativas: ['R$ 1.650', 'R$ 15', 'R$ 150', 'Nada: é o mesmo preço', 'R$ 1.335'],
      certa: 2,
      porques: {
        0: 'R$ 1.650 é o total do parcelado. A pergunta é quanto ele passa do preço à vista.',
        1: 'Olhou uma parcela só: R$ 15 a mais em cada uma, e são 10 parcelas.',
        3: 'Confira multiplicando: 10 × 165 = 1.650, mais que 1.500.',
        4: 'Tirou uma parcela do preço à vista. Compare o total das 10 parcelas com o preço à vista.',
      },
      tipos: { 0: 'pergunta', 1: 'casos', 3: 'testar', 4: 'relacao' },
      comoPensar:
        'No parcelado, paga-se 10 × 165 = R$ 1.650. A diferença para o preço à vista: 1.650 − 1.500 = R$ 150.',
      outroCaminho: {
        rotulo: 'por parcela',
        texto:
          'O preço à vista dividido em 10 dá 1.500 ÷ 10 = R$ 150 por mês. Cada parcela tem R$ 15 a mais; em 10 parcelas, 10 × 15 = R$ 150.',
      },
      eSe: {
        pergunta: 'E se fossem 12 parcelas de R$ 135?',
        resposta: 'R$ 120 a mais: 12 × 135 = R$ 1.620.',
      },
      onde: 'Ao decidir, na loja, entre pagar à vista ou parcelar no cartão.',
      estimativa: {
        faixas: ['menos de R$ 50', 'R$ 50 a R$ 500', 'mais de R$ 500'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['À vista, a TV custa R$ 1.500.', 'Parcelada, são 10 parcelas de R$ 165.'],
        pede: 'Quanto se paga a mais no parcelado, em reais.',
      },
    },
    {
      tema: 'Gráfico com escala',
      aula: 8,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.realizador.dados.basic.3' },
      enunciado:
        'Um gráfico mostra os visitantes de uma feira por dia. Cada quadradinho vale 50 pessoas. A barra de sábado tem 7 quadradinhos. Quantas pessoas foram à feira no sábado?',
      figura: {
        desenho: 'rb-grafico',
        titulo: 'Gráfico com escala',
        descricao:
          'Um gráfico de barras feitas de quadradinhos, um para cada 50 pessoas. A barra de sábado tem 7 quadradinhos; as de sexta e domingo são mais baixas. O total de sábado está como interrogação.',
        valores: { quadradinho: 50, sabado: 7 },
      },
      alternativas: ['7 pessoas', '57 pessoas', '300 pessoas', '3.500 pessoas', '350 pessoas'],
      certa: 4,
      porques: {
        0: '7 é o número de quadradinhos. Cada um vale 50 pessoas.',
        1: 'Somou 50 e 7. Cada um dos 7 quadradinhos vale 50: a conta é de multiplicar.',
        2: 'Contou 6 quadradinhos. Do chão ao topo, a barra tem 7.',
        3: 'Pôs um zero a mais. Confira: 3.500 pessoas seriam 70 quadradinhos.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'casos', 3: 'testar' },
      comoPensar: 'Cada quadradinho vale 50 pessoas. 7 quadradinhos: 7 × 50 = 350 pessoas.',
      outroCaminho: {
        rotulo: 'contando de 50 em 50',
        texto:
          '50, 100, 150, 200, 250, 300, 350: um número para cada quadradinho, de baixo para cima.',
      },
      eSe: {
        pergunta: 'E se cada quadradinho valesse 20 pessoas?',
        resposta: '140 pessoas: 7 × 20.',
      },
      onde: 'Ao ler um gráfico de público, de vendas ou de atendimentos num relatório de trabalho ou numa reportagem.',
      estimativa: { faixas: ['menos de 100', '100 a 1.000', 'mais de 1.000'], certa: 1 },
      lerEmPartes: {
        sei: [
          'O gráfico mostra os visitantes da feira por dia.',
          'Cada quadradinho vale 50 pessoas.',
          'A barra de sábado tem 7 quadradinhos.',
        ],
        pede: 'Quantas pessoas foram à feira no sábado.',
      },
    },
    {
      tema: 'Estimar antes da conta',
      aula: 55,
      treino: { nivel: 'basico', jogo: 2, caso: 'mo.realizador.trocas-posicionais.basic.4' },
      enunciado:
        'No mercado, uma pessoa leva 4 itens de R$ 19,90 cada. Sem fazer a conta exata, de qual valor o total fica mais perto?',
      figura: {
        desenho: 'rb-compras',
        titulo: 'Estimar antes da conta',
        descricao:
          'Quatro etiquetas iguais, de R$ 19,90 cada, numa cesta de compras; o total aproximado está como interrogação.',
        valores: { itens: 4, preco: '19,90' },
      },
      alternativas: ['R$ 80', 'R$ 20', 'R$ 100', 'R$ 60', 'R$ 800'],
      certa: 0,
      porques: {
        1: 'R$ 20 é perto do preço de um item. A pergunta é o total dos 4.',
        2: 'Fez 4 × 19 = 76 e contou os 4 × 90 centavos como R$ 36. 360 centavos são R$ 3,60.',
        3: 'Contou 3 itens: 3 × 20 = 60. São 4.',
        4: 'Leu R$ 19,90 como R$ 199. Confira: cada item custa perto de R$ 20, e 4 deles não chegam a R$ 100.',
      },
      tipos: { 1: 'pergunta', 2: 'relacao', 3: 'casos', 4: 'testar' },
      comoPensar:
        'R$ 19,90 é quase R$ 20. 4 × 20 = 80: o total fica perto de R$ 80. A conta exata confirma: 4 × 19,90 = R$ 79,60.',
      outroCaminho: {
        rotulo: 'pelo que falta para 20',
        texto:
          'Cada item custa 10 centavos a menos que R$ 20. Os 4 juntos custam 40 centavos a menos que R$ 80: 80,00 − 0,40 = R$ 79,60.',
      },
      eSe: {
        pergunta: 'E se fossem 6 itens de R$ 19,90?',
        resposta: 'Perto de R$ 120: 6 × 20. A conta exata dá R$ 119,40.',
      },
      onde: 'Ao conferir de cabeça se o total do caixa faz sentido antes de pagar.',
      estimativa: {
        faixas: ['menos de R$ 50', 'R$ 50 a R$ 150', 'mais de R$ 150'],
        certa: 1,
      },
      lerEmPartes: {
        sei: ['A pessoa leva 4 itens.', 'Cada item custa R$ 19,90.'],
        pede: 'De qual valor o total dos 4 itens fica mais perto, sem a conta exata.',
      },
    },
  ],
}
