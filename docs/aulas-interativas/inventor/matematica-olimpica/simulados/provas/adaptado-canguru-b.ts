import type { ProvaDoInventor } from './tipos'

/**
 * Canguru B adaptado do Inventor (versão 2, 7º ano): 30 questões autorais em 3 blocos de 10 (3, 4 e
 * 5 pontos), do mais fácil ao mais difícil, na linguagem da faixa: sem álgebra para resolver (a
 * expressão, quando ajuda, fica só em "símbolos"), plano só no 1º quadrante, gráfico com escala e
 * unidade. A criança não vê pontos nem desconto. A certa aparece 6 vezes em cada letra.
 */
export const ADAPTADO_CANGURU_B: ProvaDoInventor = {
  arquivo: 'adaptado-canguru-b',
  titulo: 'Canguru B adaptado',
  pausas: [10, 20],
  questoes: [
    // 1–10 · 3 pontos
    {
      tema: 'Números negativos no termômetro',
      aula: 21,
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.inventor.medidas-unidades.basic.1' },
      pontos: 3,
      enunciado:
        'Às 6 h, o termômetro marcava −4 °C. Até o meio-dia, a temperatura subiu 2 graus a cada hora. Que temperatura ele marcava ao meio-dia?',
      figura: {
        desenho: 'inb-termometro',
        titulo: 'O termômetro da manhã',
        descricao:
          'Um termômetro de −10 a 15 graus, marcando −4 graus às 6 horas. Ao lado: sobe 2 graus a cada hora; ao meio-dia, um ponto de interrogação.',
        valores: {
          marca: -4,
          linhas: ['às 6 h: −4 °C', 'sobe 2 graus por hora', 'ao meio-dia: ?'],
        },
      },
      alternativas: ['16 °C', '−2 °C', '8 °C', '12 °C', '6 °C'],
      certa: 2,
      porques: {
        0: 'Começou em 4 °C. A manhã começou abaixo de zero, em −4 °C.',
        1: 'Subiu só 2 graus. Foram 2 graus em cada uma das 6 horas.',
        3: '12 graus é quanto a temperatura subiu. Falta partir de −4 °C.',
        4: 'Contou 5 horas. Das 6 h ao meio-dia são 6 horas.',
      },
      comoPensar:
        'Das 6 h ao meio-dia são 6 horas: a temperatura sobe 6 vezes 2 graus, 12 graus ao todo. No termômetro, de −4 subir 4 chega ao zero; faltam 8: ao meio-dia, 8 °C.',
      simbolos: '−4 + 6 × 2 = −4 + 12 = 8',
    },
    {
      tema: 'Fração e porcentagem',
      aula: 3,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.inventor.porcentagem.basic.4' },
      pontos: 3,
      enunciado:
        'Numa turma de 32 alunos, 3/8 vão de bicicleta para a escola. Que porcentagem da turma vai de bicicleta?',
      figura: {
        desenho: 'inb-barra',
        titulo: 'A turma numa barra',
        descricao:
          'Uma barra que representa a turma de 32 alunos, dividida em 8 partes iguais, com 3 partes pintadas: os que vão de bicicleta.',
        valores: { partes: 8, pintadas: 3, rotulo: 'turma: 32 alunos', legenda: 'pintado: 3/8' },
      },
      alternativas: ['37,5%', '12%', '62,5%', '38%', '30%'],
      certa: 0,
      porques: {
        1: '12 são os alunos que vão de bicicleta, não a porcentagem.',
        2: '62,5% é a parte da turma que não vai de bicicleta.',
        3: 'Juntou o 3 e o 8. Três oitavos não é 38%.',
        4: 'Trocou oitavos por décimos. 3/10 seria 30%.',
      },
      comoPensar:
        'Um oitavo de 32 é 4, então 3/8 são 12 alunos. Um oitavo de 100% é 12,5%; três oitavos são 37,5%. Confira: 12 de 32 alunos é o mesmo que 37,5 de 100.',
      simbolos: '3 ÷ 8 = 0,375 = 37,5%',
    },
    {
      tema: 'Escala de uma planta',
      aula: 4,
      treino: { nivel: 'basico', jogo: 4, caso: 'mo.inventor.proporcao.basic.2' },
      pontos: 3,
      enunciado:
        'Na planta da escola, cada 1 cm vale 200 cm de verdade (escala 1 : 200). A quadra mede 14 cm na planta. Quanto ela mede de verdade?',
      figura: {
        desenho: 'inb-planta',
        titulo: 'A planta da escola',
        descricao:
          'A planta da escola, com a quadra desenhada. O comprimento da quadra na planta é 14 cm. Embaixo: escala 1 : 200, ou seja, 1 cm na planta vale 200 cm.',
        valores: { medida: '14 cm', escala: 'escala 1 : 200', legenda: '1 cm na planta = 200 cm' },
      },
      alternativas: ['2,8 m', '280 m', '14 m', '2 800 m', '28 m'],
      certa: 4,
      porques: {
        0: '2 800 cm são 28 m, não 2,8 m. Um metro tem 100 cm.',
        1: 'Dividiu 2 800 por 10. Um metro tem 100 cm.',
        2: 'Usou 1 cm para 1 m. Na escala 1 : 200, 1 cm vale 2 m.',
        3: 'Leu 1 cm como 200 metros. São 200 centímetros.',
      },
      comoPensar:
        'Cada centímetro da planta vale 200 cm, que são 2 m. A quadra tem 14 cm na planta: 14 vezes 2 m = 28 m. Confira em centímetros: 14 × 200 = 2 800 cm = 28 m.',
    },
    {
      tema: 'Potências pequenas',
      aula: 7,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.inventor.potencias.basic.2' },
      pontos: 3,
      enunciado:
        'Na 1ª rodada, Debinha manda um recado para 3 amigos. Em cada rodada seguinte, cada um que acabou de receber manda para 3 pessoas novas. Quantas recebem na 4ª rodada?',
      figura: {
        desenho: 'inb-rodadas',
        titulo: 'O recado em rodadas',
        descricao:
          'Debinha à esquerda, com setas para 3 amigos na 1ª rodada. Cada amigo manda para 3 pessoas na 2ª rodada. Depois, a 3ª rodada com reticências e a 4ª rodada com um ponto de interrogação.',
        valores: { nome: 'Debinha', cada: 3 },
      },
      alternativas: ['12', '81', '120', '27', '64'],
      certa: 1,
      porques: {
        0: 'Fez 3 × 4. Em cada rodada, o número de pessoas é multiplicado por 3.',
        2: '120 são todas as pessoas das 4 rodadas juntas.',
        3: '27 são as pessoas da 3ª rodada. Falta uma rodada.',
        4: 'Fez 4 × 4 × 4. Cada rodada multiplica por 3, quatro vezes.',
      },
      comoPensar:
        'Monte a tabela das rodadas: 1ª, 3 pessoas; 2ª, 3 × 3 = 9; 3ª, 9 × 3 = 27; 4ª, 27 × 3 = 81. A cada rodada, o número triplica.',
      simbolos: '3 × 3 × 3 × 3 = 3⁴ = 81',
    },
    {
      tema: 'Ângulos entre paralelas',
      aula: 11,
      treino: { nivel: 'basico', jogo: 18, caso: 'mo.inventor.poligonos.basic.1' },
      pontos: 3,
      enunciado:
        'Duas ruas paralelas são cortadas por uma avenida. Na rua de cima, o ângulo marcado mede 65°. Quanto mede o ângulo marcado com ? na rua de baixo?',
      figura: {
        desenho: 'inb-paralelas',
        titulo: 'Duas ruas e uma avenida',
        descricao:
          'Duas ruas paralelas na horizontal, cortadas por uma avenida que sobe para a direita. Na rua de cima, 65° entre a avenida, subindo, e a rua, à direita. Na de baixo, ? entre a avenida, subindo, e a rua, à esquerda.',
        valores: { angulo: 65 },
      },
      alternativas: ['65°', '25°', '130°', '115°', '295°'],
      certa: 3,
      porques: {
        0: '65° fica do lado direito da avenida. O ? fica do lado esquerdo.',
        1: 'Completou 90°. Os dois ângulos juntos formam uma meia-volta, 180°.',
        2: 'Dobrou o 65°. O ? completa o 65° até 180°.',
        4: 'Completou uma volta inteira, 360°. Aqui é meia-volta.',
      },
      comoPensar:
        'Na rua de baixo, a avenida faz o mesmo desenho que na de cima: entre a avenida e a rua, à direita, também há 65°. O ? fica ao lado dele, na mesma rua reta: os dois juntos fazem 180°. 180 − 65 = 115°.',
    },
    {
      tema: 'O cartão que gira meia volta',
      aula: 10,
      treino: { nivel: 'basico', jogo: 19, caso: 'simetria-1#5' },
      pontos: 3,
      enunciado:
        'O cartão mostra 1698 com algarismos de relógio digital. Ele gira meia volta, sem virar para o outro lado. Que número aparece?',
      figura: {
        desenho: 'co2-cartao-girado',
        titulo: 'O cartão e a meia volta',
        descricao:
          'Um cartão escuro com o número 1698 em algarismos de relógio digital. Uma seta curva indica meia volta. Ao lado, um cartão tracejado com quatro pontos de interrogação.',
        valores: { numero: '1698', legenda: 'depois de girar' },
      },
      alternativas: ['8691', '8961', '1968', '1698', '8619'],
      certa: 0,
      porques: {
        1: 'Só leu de trás para a frente. Ao girar, o 6 vira 9, e o 9 vira 6.',
        2: 'Trocou o 6 e o 9, mas não mudou a ordem. O último algarismo passa para a frente.',
        3: 'O cartão girou: o 8, que estava no fim, agora vem primeiro.',
        4: 'O 8 e o 6 estão certos. Depois vem o 6 do cartão, que vira 9, e só no fim o 1.',
      },
      comoPensar:
        'A meia volta faz duas coisas: põe o último algarismo na frente e deixa cada um de cabeça para baixo. De trás para a frente, o cartão tem 8, 9, 6 e 1. De cabeça para baixo, o 8 continua 8, o 9 vira 6, o 6 vira 9 e o 1 continua 1. Aparece 8691.',
    },
    {
      tema: 'Média e amplitude',
      aula: 20,
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.inventor.dados.basic.3' },
      pontos: 3,
      enunciado:
        'Nos 5 jogos do campeonato, o time fez 3, 0, 5, 2 e 5 gols. Qual é a média de gols por jogo e qual é a amplitude?',
      figura: {
        desenho: 'inb-colunas',
        titulo: 'Gols por jogo',
        descricao:
          'Um gráfico de colunas, com escala de 0 a 6 gols: jogo 1, 3 gols; jogo 2, nenhum gol; jogo 3, 5 gols; jogo 4, 2 gols; jogo 5, 5 gols.',
        valores: {
          numeros: [3, 0, 5, 2, 5],
          rotulos: ['jogo 1', 'jogo 2', 'jogo 3', 'jogo 4', 'jogo 5'],
          titulo: 'gols por jogo',
        },
      },
      alternativas: [
        'média 5 e amplitude 5',
        'média 3 e amplitude 3',
        'média 3,75 e amplitude 5',
        'média 3 e amplitude 5',
        'média 15 e amplitude 5',
      ],
      certa: 3,
      porques: {
        0: '5 é o número de gols que mais aparece, não a média.',
        1: 'Usou o 2 como o menor. O jogo sem gols também conta: o menor é 0.',
        2: 'Dividiu por 4, sem o jogo de 0 gols. Ele também é um jogo.',
        4: '15 é o total de gols. Falta repartir pelos 5 jogos.',
      },
      comoPensar:
        'Juntando os gols: 3 + 0 + 5 + 2 + 5 = 15. Repartindo pelos 5 jogos, a média é 3 gols por jogo. A amplitude é o maior menos o menor: 5 − 0 = 5.',
    },
    {
      tema: 'Divisores',
      aula: 7,
      treino: { nivel: 'basico', jogo: 9, caso: 'mo.inventor.mdc.basic.2' },
      pontos: 3,
      enunciado:
        '36 alunos vão formar grupos do mesmo tamanho, sem sobrar ninguém. Cada grupo terá de 2 a 12 alunos. Quantos tamanhos de grupo são possíveis?',
      figura: {
        desenho: 'inb-alunos',
        titulo: 'Os 36 alunos',
        descricao:
          '36 bolinhas, uma para cada aluno, em 3 fileiras de 12. Embaixo: grupos do mesmo tamanho, de 2 a 12 alunos, sem sobrar ninguém.',
        valores: { total: 36, legenda: 'grupos iguais, de 2 a 12 alunos' },
      },
      alternativas: ['9', '11', '6', '12', '3'],
      certa: 2,
      porques: {
        0: '9 são todos os divisores de 36. O 1, o 18 e o 36 ficam fora da regra.',
        1: 'Contou todos os tamanhos de 2 a 12. Com 5 alunos por grupo, por exemplo, sobra gente.',
        3: '12 é o maior grupo possível, não quantos tamanhos há.',
        4: 'Parou no 2, 3 e 4. O 6, o 9 e o 12 também dividem 36.',
      },
      comoPensar:
        'Teste cada tamanho de 2 a 12: 36 ÷ 2 = 18, 36 ÷ 3 = 12, 36 ÷ 4 = 9, 36 ÷ 6 = 6, 36 ÷ 9 = 4, 36 ÷ 12 = 3. Com 5, 7, 8, 10 e 11 sobra gente. São 6 tamanhos.',
    },
    {
      tema: 'Balança em equilíbrio',
      aula: 8,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.inventor.igualdade.basic.3' },
      pontos: 3,
      enunciado:
        'A balança está equilibrada: num prato, 4 caixas iguais e um peso de 3 kg; no outro, pesos de 8 kg e de 7 kg. Quanto pesa cada caixa?',
      figura: {
        desenho: 'inb-balanca',
        titulo: 'A balança em equilíbrio',
        descricao:
          'Uma balança de dois pratos, equilibrada. No prato da esquerda, 4 caixas iguais e um peso de 3 kg. No da direita, um peso de 8 kg e um de 7 kg.',
        valores: { caixas: 4, esquerda: ['3 kg'], direita: ['8 kg', '7 kg'] },
      },
      alternativas: ['15 kg', '12 kg', '4,5 kg', '3,75 kg', '3 kg'],
      certa: 4,
      porques: {
        0: '15 kg é o prato da direita inteiro.',
        1: '12 kg são as 4 caixas juntas. Falta dividir por 4.',
        2: 'Somou os 3 kg em vez de tirar.',
        3: 'Dividiu 15 por 4 e esqueceu o peso de 3 kg ao lado das caixas.',
      },
      comoPensar:
        'Do lado direito há 8 + 7 = 15 kg. Tire 3 kg dos dois pratos: a balança continua em equilíbrio, e as 4 caixas pesam 12 kg. Cada caixa pesa 12 ÷ 4 = 3 kg. Confira: 4 × 3 + 3 = 15.',
      simbolos: '4 × caixa + 3 = 15 → 4 × caixa = 12 → caixa = 3',
    },
    {
      tema: 'Unidades de capacidade',
      aula: 30,
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.inventor.medidas-unidades.basic.4' },
      pontos: 3,
      enunciado:
        'Um bolo leva 750 mL de leite. Para fazer 6 bolos, quantas caixas de 1 litro de leite é preciso comprar, no mínimo?',
      figura: {
        desenho: 'inb-receita',
        titulo: 'A receita e o leite',
        descricao:
          'Um cartão de receita: 1 bolo leva 750 mL de leite. Ao lado, uma caixa de leite de 1 litro e o pedido: 6 bolos.',
        valores: { receita: '1 bolo: 750 mL de leite', caixa: '1 litro', pedido: '6 bolos' },
      },
      alternativas: ['4', '5', '45', '4 500', '8'],
      certa: 1,
      porques: {
        0: '4 caixas dão 4 litros. Ainda faltam 500 mL.',
        2: 'Dividiu 4 500 por 100. Um litro tem 1 000 mL.',
        3: '4 500 são os mililitros, não as caixas.',
        4: 'Dividiu 6 por 0,75. Era multiplicar 750 mL por 6.',
      },
      comoPensar:
        '6 bolos levam 6 × 750 = 4 500 mL. Cada caixa tem 1 litro, que são 1 000 mL. 4 caixas dão 4 000 mL e ainda faltam 500 mL: é preciso abrir a 5ª caixa.',
    },
    // 11–20 · 4 pontos
    {
      tema: 'Equação de 1º grau conferida no caso',
      aula: 8,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.inventor.equacao.basic.2' },
      pontos: 4,
      enunciado:
        'Um táxi cobra 6 reais de saída e mais 4 reais por quilômetro. Uma corrida custou 50 reais. Quantos quilômetros teve a corrida?',
      figura: {
        desenho: 'inb-taxi',
        titulo: 'A tabela do táxi',
        descricao:
          'Um táxi e a tabela de preços: saída, 6 reais; cada quilômetro, 4 reais. Embaixo, o total da corrida: 50 reais.',
        valores: { linhas: ['saída: R$ 6', 'cada km: R$ 4'], total: 'corrida: R$ 50' },
      },
      alternativas: ['14 km', '5 km', '12,5 km', '44 km', '11 km'],
      certa: 4,
      porques: {
        0: 'Somou os 6 reais da saída em vez de tirar.',
        1: 'Somou 6 e 4 e dividiu 50 por 10. A saída é paga uma vez só.',
        2: 'Dividiu 50 por 4 sem tirar os 6 reais da saída.',
        3: '44 reais é o que a corrida custou além da saída. Falta dividir por 4.',
      },
      comoPensar:
        'Tire a saída: 50 − 6 = 44 reais, que foram só dos quilômetros. Cada quilômetro custa 4: 44 ÷ 4 = 11. Confira no caso: 6 + 4 × 11 = 6 + 44 = 50 reais.',
      simbolos: '6 + 4 × ? = 50 → 4 × ? = 44 → ? = 11',
    },
    {
      tema: 'As marcas da folha dobrada',
      aula: 31,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.inventor.potencias.basic.1' },
      pontos: 4,
      enunciado:
        'Uma folha comprida é dobrada ao meio 5 vezes, sempre na mesma direção. Depois, ela é aberta. Quantas marcas de dobra aparecem?',
      figura: {
        desenho: 'vcs-dobras',
        titulo: 'As camadas da folha dobrada',
        descricao:
          'Três pilhas vistas de lado: a folha, com 1 camada; depois de 1 dobra, 2 camadas; depois de 2 dobras, 4 camadas. Reticências e a pergunta: 5 dobras, quantas marcas?',
        valores: { pergunta: '5 dobras: ? marcas' },
      },
      alternativas: ['10', '31', '32', '16', '5'],
      certa: 1,
      porques: {
        0: 'Contou 2 marcas em cada dobra. A dobra marca todas as camadas, e elas aumentam.',
        2: '32 são os pedaços entre as marcas. As marcas são uma a menos.',
        3: '16 são só as marcas da 5ª dobra. Faltam as das outras quatro.',
        4: '5 são as dobras. Da 2ª em diante, cada dobra marca mais de uma camada.',
      },
      comoPensar:
        'Cada dobra marca todas as camadas que existem. A 1ª marca 1 camada. A folha fica com 2 camadas, e a 2ª dobra faz 2 marcas. Depois são 4, 8 e 16 marcas. Ao todo: 1 + 2 + 4 + 8 + 16 = 31. Confira: 5 dobras fazem 32 pedaços, e entre 32 pedaços há 31 marcas.',
      simbolos: '2 × 2 × 2 × 2 × 2 − 1 = 31',
    },
    {
      tema: 'Área do trapézio por decomposição',
      aula: 12,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.inventor.area.basic.2' },
      pontos: 4,
      enunciado:
        'Um canteiro tem a forma de um trapézio. Os lados paralelos medem 10 m e 6 m, e a distância entre eles é 4 m. Qual é a área?',
      figura: {
        desenho: 'inb-trapezio',
        titulo: 'O canteiro em trapézio',
        descricao:
          'Um trapézio com a base de baixo de 10 m e a de cima de 6 m, centrada. Uma linha tracejada mostra a distância de 4 m entre as duas bases.',
        valores: { bases: [10, 6], altura: 4, unidade: 'm' },
      },
      alternativas: ['32 m²', '40 m²', '64 m²', '28 m²', '24 m²'],
      certa: 0,
      porques: {
        1: '40 é o retângulo de 10 por 4. Os dois cantos não fazem parte do canteiro.',
        2: 'Somou as bases e multiplicou por 4, sem dividir por 2.',
        3: 'Contou só um dos dois triângulos dos lados.',
        4: '24 é só o retângulo do meio. Faltam os dois triângulos.',
      },
      comoPensar:
        'Corte o canteiro em um retângulo de 6 por 4, com 24 metros quadrados, e dois triângulos nos lados. Sobram 10 − 6 = 4 m de base, 2 m para cada triângulo. Cada um é metade de um retângulo de 2 por 4: 4 metros quadrados. 24 + 4 + 4 = 32.',
      simbolos: '(10 + 6) × 4 ÷ 2 = 32',
    },
    {
      tema: 'Comprimento da circunferência',
      aula: 12,
      treino: { nivel: 'basico', jogo: 17, caso: 'mo.inventor.area.basic.3' },
      pontos: 4,
      enunciado:
        'A roda de uma bicicleta tem 60 cm de diâmetro. Usando π ≈ 3, quantos metros a bicicleta anda enquanto a roda dá 50 voltas?',
      figura: {
        desenho: 'inb-roda',
        titulo: 'A roda da bicicleta',
        descricao:
          'Uma roda com o diâmetro marcado: 60 cm. Ao lado: π ≈ 3, 50 voltas, e um ponto de interrogação na distância em metros.',
        valores: { diametro: '60 cm', linhas: ['π ≈ 3', '50 voltas', 'distância: ? m'] },
      },
      alternativas: ['180 m', '30 m', '9 m', '90 m', '45 m'],
      certa: 3,
      porques: {
        0: 'Usou 60 cm como o raio. O raio é 30 cm.',
        1: 'Contou só o diâmetro em cada volta. A volta é cerca de 3 diâmetros.',
        2: 'Errou a troca: 9 000 cm são 90 m, porque 1 m tem 100 cm.',
        4: 'Multiplicou o raio por 3. A volta é 3 vezes o diâmetro.',
      },
      comoPensar:
        'Uma volta da roda mede cerca de 3 diâmetros: 3 × 60 = 180 cm. Em 50 voltas: 50 × 180 = 9 000 cm. Como 1 m tem 100 cm, são 90 m.',
      simbolos: 'C = π × d ≈ 3 × 60 = 180 cm; 50 × 180 = 9 000 cm = 90 m',
    },
    {
      tema: 'Contagem com restrição',
      aula: 14,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.operacoes.basic.4' },
      pontos: 4,
      enunciado:
        'Com os cartões 0, 2, 5 e 7, sem repetir cartão, quantos números de três algarismos dá para formar? Número de três algarismos não começa com 0.',
      figura: {
        desenho: 'inb-cartoes',
        titulo: 'Os quatro cartões',
        descricao:
          'Quatro cartões com os algarismos 0, 2, 5 e 7. Embaixo, três casas vazias: centena, dezena e unidade.',
        valores: { cartoes: [0, 2, 5, 7], casas: ['centena', 'dezena', 'unidade'] },
      },
      alternativas: ['24', '6', '18', '48', '9'],
      certa: 2,
      porques: {
        0: '24 conta também os que começam com 0, como 025.',
        1: 'Deixou o 0 fora de todas as casas. Ele pode ficar na dezena ou na unidade.',
        3: 'Repetiu cartões. Cada cartão é usado uma vez só.',
        4: 'Contou só as duas primeiras casas. Falta escolher a unidade.',
      },
      comoPensar:
        'Na centena, 3 escolhas: 2, 5 ou 7. Na dezena, sobram 3 cartões, agora com o 0. Na unidade, sobram 2. São 3 × 3 × 2 = 18 números. Confira: com o 2 na frente, são 6 números (205, 207, 250, 257, 270, 275).',
    },
    {
      tema: 'Chance com dois cartões',
      aula: 16,
      treino: { nivel: 'basico', jogo: 22, caso: 'mo.inventor.probabilidade.basic.3' },
      pontos: 4,
      enunciado:
        'Cinco cartões iguais têm os números de 1 a 5. Sem olhar, Júlio tira dois cartões de uma vez. Qual é a chance de a soma ser 7?',
      figura: {
        desenho: 'cp-cartas',
        titulo: 'Os cinco cartões',
        descricao:
          'Cinco cartões com os números 1, 2, 3, 4 e 5. Embaixo, duas casas vazias para os cartões tirados. Legenda: a soma precisa ser 7.',
        valores: { cartas: [1, 2, 3, 4, 5], vazias: 2, legenda: 'a soma precisa ser 7' },
      },
      alternativas: ['1/10', '1/5', '1/7', '4/25', '2/5'],
      certa: 1,
      porques: {
        0: 'Contou um par só. A soma 7 sai de dois pares: 2 e 5, e 3 e 4.',
        2: 'Usou o 7 da soma como total. O total são todos os pares que podem sair: 10.',
        3: 'Contou como se o primeiro cartão voltasse para a mesa. Aqui os dois saem juntos.',
        4: 'Os 2 pares estão certos, mas o total não são os 5 cartões: são os 10 pares.',
      },
      comoPensar:
        'Liste os pares: com o 1, são 4 (1 e 2, 1 e 3, 1 e 4, 1 e 5); com o 2, mais 3; com o 3, mais 2; com o 4, mais 1. São 10 pares, todos com a mesma chance. A soma 7 sai em 2: 2 e 5, 3 e 4. A chance é 2 em 10, que é 1 em 5: 1/5.',
    },
    {
      tema: 'Três conjuntos no diagrama',
      aula: 22,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.operacoes.basic.2' },
      pontos: 4,
      enunciado:
        'No diagrama, cada aluno da turma pratica pelo menos um dos três esportes. Ao todo, 16 alunos jogam futebol. Quantos alunos tem a turma?',
      figura: {
        desenho: 'inb-venn',
        titulo: 'Os esportes da turma',
        descricao:
          'Três círculos: futebol, vôlei e natação. Só futebol, 7; só vôlei, 5; só natação, 4; futebol e vôlei, 3; futebol e natação, 2; vôlei e natação, 4; os três, ?.',
        valores: {
          nomes: ['futebol', 'vôlei', 'natação'],
          so: [7, 5, 4],
          pares: [3, 2, 4],
          nota: '16 ao todo',
        },
      },
      alternativas: ['25', '34', '29', '4', '33'],
      certa: 2,
      porques: {
        0: 'Esqueceu os alunos do meio, que praticam os três.',
        1: 'Somou os 16 do futebol com todas as partes. O 3 e o 2 já estão nos 16.',
        3: '4 são só os alunos do meio. A pergunta é a turma inteira.',
        4: 'Contou os 4 do meio duas vezes.',
      },
      comoPensar:
        'Dentro do futebol há 7 + 3 + 2 + o meio = 16, então o meio tem 4. Agora some cada parte uma vez: 7 + 5 + 4 + 3 + 2 + 4 + 4 = 29. Confira: os 16 do futebol e mais quem está fora dele, 5 + 4 + 4 = 13, dão 29.',
    },
    {
      tema: 'A conta do meio do colar',
      aula: 5,
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#3' },
      pontos: 4,
      enunciado:
        'Um colar tem 41 contas em fila. A ordem é vermelha, laranja, amarela, verde, azul, roxa, e recomeça. Qual é a cor da conta do meio?',
      figura: {
        desenho: 'inb-colar',
        titulo: 'O colar de contas',
        descricao:
          'As 12 primeiras contas do colar, numeradas: vermelha, laranja, amarela, verde, azul, roxa, e de novo a mesma ordem. Depois, reticências e a conta do meio com um ponto de interrogação.',
        valores: {
          cores: ['vermelha', 'laranja', 'amarela', 'verde', 'azul', 'roxa'],
          mostrar: 12,
          pergunta: 'a do meio',
        },
      },
      alternativas: ['verde', 'roxa', 'azul', 'laranja', 'amarela'],
      certa: 4,
      porques: {
        0: 'Verde é a 22ª conta. Ela tem 21 contas antes e só 19 depois.',
        1: 'Roxa é a última da volta. A 18ª e a 24ª são roxas, mas nenhuma delas é a do meio.',
        2: 'Azul é a 41ª, a última do colar. A pergunta é a do meio.',
        3: 'Laranja é a 20ª conta. Ela tem 19 antes e 21 depois.',
      },
      comoPensar:
        'Ache a posição do meio: tirando essa conta, sobram 40, 20 de cada lado. Então ela é a 21ª. A cada 6 contas a ordem recomeça, e a 18ª é roxa. Depois vêm a 19ª vermelha, a 20ª laranja e a 21ª amarela.',
      simbolos: '41 = 20 + 1 + 20; 21 = 3 × 6 + 3 → resto 3: a 3ª cor, amarela',
    },
    {
      tema: 'Divisibilidade por 3 e por 9',
      aula: 5,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.inventor.divisao-euclidiana.basic.3' },
      pontos: 4,
      enunciado:
        'No número 3■52, o ■ é um algarismo. O número é divisível por 3, mas não é divisível por 9. Que valores o ■ pode ter?',
      figura: {
        desenho: 'inb-algarismo',
        titulo: 'O número com uma casa escondida',
        descricao:
          'O número 3■52, com o ■ numa casa tracejada. Ao lado: divisível por 3, sim; divisível por 9, não.',
        valores: {
          antes: '3',
          depois: '52',
          linhas: ['divisível por 3: sim', 'divisível por 9: não'],
        },
      },
      alternativas: ['2 e 5', '2, 5 e 8', '0, 3, 6 e 9', '8', '5 e 8'],
      certa: 0,
      porques: {
        1: 'Com 8, a soma dos algarismos é 18: o número é divisível por 9.',
        2: 'Olhou só o ■. Para dividir por 3, conta a soma de todos os algarismos.',
        3: 'Inverteu: o 8 é o único que faz o número ser divisível por 9.',
        4: 'Esqueceu o 2: 3 + 2 + 5 + 2 = 12 também é múltiplo de 3.',
      },
      comoPensar:
        'Some os algarismos conhecidos: 3 + 5 + 2 = 10. Para dividir por 3, a soma toda tem que ser 12, 15 ou 18: o ■ é 2, 5 ou 8. Com 8, a soma é 18, que é múltiplo de 9: esse sai. Sobram 2 e 5.',
    },
    {
      tema: 'Dois sinais na linha do tempo',
      aula: 31,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.inventor.ciclo.basic.3' },
      pontos: 4,
      enunciado:
        'Dois sinais acenderam juntos agora. Um acende a cada 6 minutos, e o outro, a cada 8 minutos. Daqui a quantos minutos eles acendem juntos de novo?',
      figura: {
        desenho: 'inb-linha-tempo',
        titulo: 'Os dois sinais na linha do tempo',
        descricao:
          'Uma linha do tempo de 0 a 30 minutos para cada sinal. O sinal azul está marcado em 0, 6 e 12; o vermelho, em 0 e 8. Depois, reticências.',
        valores: { ate: 30, passos: [6, 8], marcas: [3, 2], nomes: ['azul', 'vermelho'] },
      },
      alternativas: ['48', '14', '12', '24', '2'],
      certa: 3,
      porques: {
        0: '48 também serve, mas antes disso eles já acendem juntos.',
        1: 'Somou 6 e 8. É preciso um tempo que seja múltiplo dos dois.',
        2: '12 é múltiplo de 6, mas não de 8.',
        4: '2 é o maior número que divide 6 e 8. A pergunta pede um múltiplo dos dois.',
      },
      comoPensar:
        'Continue as marcas na linha. Azul: 6, 12, 18, 24, 30. Vermelho: 8, 16, 24, 32. A primeira marca nas duas linhas é 24: daqui a 24 minutos.',
      simbolos: 'menor múltiplo comum de 6 e 8 = 24',
    },
    // 21–30 · 5 pontos
    {
      tema: 'Pior caso com duas condições',
      aula: 15,
      treino: { nivel: 'avancado', jogo: 5, caso: 'mo.inventor.gavetas.advanced.4' },
      pontos: 5,
      enunciado:
        'Uma gaveta tem 6 meias azuis, 8 pretas e 10 brancas. No escuro, quantas meias é preciso tirar para garantir pelo menos 2 brancas e 1 preta?',
      figura: {
        desenho: 'inb-gaveta',
        titulo: 'As meias da gaveta',
        descricao:
          'Uma gaveta com 6 meias azuis, 8 meias pretas e 10 meias brancas. Embaixo: quero pelo menos 2 brancas e 1 preta.',
        valores: {
          cores: ['azul', 'preta', 'branca'],
          quantas: [6, 8, 10],
          meta: 'quero: 2 brancas e 1 preta',
        },
      },
      alternativas: ['16', '3', '9', '17', '24'],
      certa: 3,
      porques: {
        0: '16 garante as 2 brancas, mas podem sair as 6 azuis e as 10 brancas, sem preta.',
        1: '3 só dá certo com sorte. A pergunta é ter certeza.',
        2: 'Tirou as azuis e depois contou só as 3 que quer. Podem sair muitas de outra cor.',
        4: '24 são todas as meias. Garante, mas dá com menos.',
      },
      comoPensar:
        'Pense no pior azar para cada parte. Para não vir preta, podem sair as 6 azuis e as 10 brancas: 16 meias. Para não vir 2 brancas, podem sair 6 azuis, 8 pretas e 1 branca: 15 meias. O pior azar é 16; a 17ª meia resolve as duas.',
    },
    {
      tema: 'Tabela de possibilidades',
      aula: 17,
      treino: { nivel: 'basico', jogo: 14, caso: 'mo.inventor.fila.basic.4' },
      pontos: 5,
      enunciado:
        'Os times Azul, Verde, Rosa e Roxo treinam, cada um, um esporte diferente: natação, judô, vôlei ou xadrez. Use as pistas do quadro. Que time treina judô?',
      figura: {
        desenho: 'inb-tabela-logica',
        titulo: 'As pistas e a tabela',
        descricao:
          'Uma tabela vazia com os times Azul, Verde, Rosa e Roxo nas linhas e natação, judô, vôlei e xadrez nas colunas. Pistas: 1. Azul não faz judô nem joga xadrez. 2. Verde não faz judô. 3. Rosa faz um esporte na piscina.',
        valores: {
          nomes: ['Azul', 'Verde', 'Rosa', 'Roxo'],
          esportes: ['natação', 'judô', 'vôlei', 'xadrez'],
          pistas: [
            '1. Azul não faz judô',
            'nem joga xadrez.',
            '2. Verde não faz judô.',
            '3. Rosa faz um esporte',
            'na piscina.',
          ],
        },
      },
      alternativas: ['Azul', 'Verde', 'Não dá para saber', 'Rosa', 'Roxo'],
      certa: 4,
      porques: {
        0: 'A pista 1 tira o judô do time Azul.',
        1: 'A pista 2 tira o judô do time Verde.',
        2: 'Dá, sim. As pistas não falam do time Roxo, mas a tabela fecha cada esporte.',
        3: 'O time Rosa faz o esporte da piscina: natação.',
      },
      comoPensar:
        'Pela pista 3, o Rosa faz natação. O Azul não faz judô nem xadrez, e a natação já é do Rosa: ele joga vôlei. O Verde não faz judô: sobra o xadrez para ele. O judô fica com o time Roxo.',
    },
    {
      tema: 'Padrão: dos casos à expressão',
      aula: 9,
      treino: { nivel: 'basico', jogo: 11, caso: 'padroes-1#6' },
      pontos: 5,
      enunciado:
        'As bordas são feitas de quadradinhos: a 1ª figura usa 8, a 2ª usa 12 e a 3ª usa 16. Quantos quadradinhos usa a 25ª figura?',
      figura: {
        desenho: 'coe-bordas',
        titulo: 'As bordas de quadradinhos',
        descricao:
          'Três bordas de quadrado feitas de quadradinhos, vazias por dentro: a 1ª figura tem 3 quadradinhos de lado, a 2ª tem 4 e a 3ª tem 5. Depois, reticências e a pergunta: 25ª figura, quantos quadradinhos?',
        valores: { mostra: 3, legenda: '25ª figura: quantos quadradinhos?' },
      },
      alternativas: ['100', '104', '200', '108', '729'],
      certa: 1,
      porques: {
        0: 'Fez 4 × 25. A 1ª figura já tem 8 quadradinhos, não 4.',
        2: 'Fez 8 × 25. Cada figura ganha 4 quadradinhos, não 8.',
        3: 'Fez 4 lados de 27 e contou cada canto duas vezes.',
        4: '729 é o quadrado cheio, de 27 por 27. A figura é só a borda.',
      },
      comoPensar:
        'A 1ª figura tem 3 quadradinhos de lado; a 2ª, 4; a 3ª, 5. A 25ª tem 27. Em cada lado, conte até antes do próximo canto: 26. São 4 lados: 4 × 26 = 104. Confira na 1ª: 4 × 2 = 8. Outro jeito: do 8 são mais 24 saltos de 4, e 8 + 96 = 104.',
      simbolos: 'figura n → 4 × (n + 1) quadradinhos; 4 × 26 = 104',
    },
    {
      tema: 'Procurar o maior com tabela',
      aula: 32,
      treino: { nivel: 'basico', jogo: 17, caso: 'medidas-recuperacao-2#2' },
      pontos: 5,
      enunciado:
        'Uma cantina vende 60 lanches por dia, a 8 reais cada. A cada 1 real a mais no preço, vende 5 lanches a menos. Qual é a maior arrecadação possível?',
      figura: {
        desenho: 'inb-tabela',
        titulo: 'Preço e lanches vendidos',
        descricao:
          'Uma tabela com o preço do lanche, os lanches vendidos e a arrecadação. A 8 reais, 60 lanches; a 9 reais, 55 lanches. As outras casas estão vazias.',
        valores: {
          colunas: ['preço', 'lanches', 'arrecadação'],
          precos: ['R$ 8', 'R$ 9', 'R$ 10', 'R$ 11', '…'],
          lanches: ['60', '55'],
        },
      },
      alternativas: ['480 reais', '600 reais', '500 reais', '450 reais', '495 reais'],
      certa: 2,
      porques: {
        0: '480 é o que a cantina já ganha, a 8 reais.',
        1: 'Subiu para 10 reais, mas manteve 60 lanches. Ela vende 50.',
        3: 'Tirou 15 lanches para 2 reais a mais. São 10 a menos.',
        4: '495 sai a 9 ou a 11 reais. A 10 reais é mais.',
      },
      comoPensar:
        'Complete a tabela: a 8 reais, 60 × 8 = 480; a 9, 55 × 9 = 495; a 10, 50 × 10 = 500; a 11, 45 × 11 = 495; a 12, 40 × 12 = 480. Sobe até 10 reais e depois desce: a maior é 500 reais.',
    },
    {
      tema: 'Planificação do cubo',
      aula: 13,
      treino: { nivel: 'basico', jogo: 25, caso: 'mo.inventor.oficina-pecas.basic#1' },
      pontos: 5,
      enunciado:
        'A planificação é dobrada e forma um cubo. Que figura fica na face oposta à da estrela?',
      figura: {
        desenho: 'inb-planificacao',
        titulo: 'A planificação em escada',
        descricao:
          'Seis quadrados em escada. Fileira de cima: estrela e, à direita, lua. Do meio: sol, embaixo da lua, e nuvem à direita. De baixo: coração, embaixo da nuvem, e bola à direita.',
        valores: { faces: ['estrela', 'lua', 'sol', 'nuvem', 'coracao', 'bola'] },
      },
      alternativas: ['nuvem', 'lua', 'sol', 'coração', 'bola'],
      certa: 0,
      porques: {
        1: 'A lua está colada na estrela. No cubo, as duas encostam.',
        2: 'Estrela e sol têm a lua no meio, mas não em linha reta. Dobrando, o sol fica ao lado.',
        3: 'O coração fica longe na planificação, mas encosta na estrela quando o cubo fecha.',
        4: 'A bola fica longe na planificação, mas encosta na estrela quando o cubo fecha.',
      },
      comoPensar:
        'Ponha a estrela no chão. A lua dobra para cima e vira uma parede. O sol dobra e vira outra parede, encostada na lua. A nuvem, presa ao sol, dobra por cima e tampa o cubo: fica de frente para a estrela.',
    },
    {
      tema: 'Código com pistas',
      aula: 19,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.inventor.contagem.basic.3' },
      pontos: 5,
      enunciado:
        'A senha do cadeado tem 3 algarismos e segue as três pistas do cartão. Qual é a senha?',
      figura: {
        desenho: 'inb-cadeado',
        titulo: 'O cadeado e as pistas',
        descricao:
          'Um cadeado com três casas vazias. Pistas: 1. A senha é um número par. 2. O algarismo das centenas é o dobro do das unidades. 3. O das dezenas é a soma dos outros dois.',
        valores: {
          casas: 3,
          pistas: [
            '1. É um número par.',
            '2. Centenas: o dobro',
            'das unidades.',
            '3. Dezenas: a soma',
            'dos outros dois.',
          ],
        },
      },
      alternativas: ['264', '639', '462', '482', '426'],
      certa: 2,
      porques: {
        0: 'Trocou: aqui as unidades são o dobro das centenas.',
        1: '639 segue as pistas 2 e 3, mas é ímpar.',
        3: 'Usou o dobro também nas dezenas. As dezenas são a soma: 4 + 2 = 6.',
        4: 'Trocou as dezenas e as unidades: as centenas, 4, não são o dobro de 6.',
      },
      comoPensar:
        'Teste as unidades. Com 1, as centenas são 2 e as dezenas 3: 231, ímpar. Com 2: 4 e 6, 462, par. Com 3: 639, ímpar. Com 4, as centenas seriam 8 e as dezenas 12: não cabe. A senha é 462.',
    },
    {
      tema: 'Soma dos ângulos pela decomposição em triângulos',
      aula: 26,
      treino: { nivel: 'basico', jogo: 18, caso: 'mo.inventor.poligonos.basic.3' },
      pontos: 5,
      enunciado:
        'Num pentágono, quatro ângulos medem 100°, 120°, 95° e 115°. Quanto mede o quinto ângulo?',
      figura: {
        desenho: 'inb-pentagono',
        titulo: 'O pentágono',
        descricao:
          'Um pentágono com quatro ângulos marcados: 100°, 120°, 95° e 115°. O quinto ângulo tem um ponto de interrogação.',
        valores: { angulos: [100, 120, 95, 115] },
      },
      alternativas: ['110°', '290°', '430°', '108°', '470°'],
      certa: 0,
      porques: {
        1: 'Usou 4 triângulos, 720°. De um canto, as diagonais fazem 3 triângulos.',
        2: '430° é a soma dos quatro ângulos conhecidos.',
        3: 'Dividiu 540° em 5 partes iguais. Os ângulos deste pentágono não são iguais.',
        4: 'Fez 5 triângulos a partir do centro e não tirou a volta de 360° do meio.',
      },
      comoPensar:
        'De um canto, trace as duas diagonais: o pentágono vira 3 triângulos. Cada triângulo soma 180°, então os cinco ângulos somam 3 × 180 = 540°. Os quatro conhecidos somam 430°: o quinto mede 540 − 430 = 110°.',
    },
    {
      tema: 'Cubo pintado 3 × 3 × 3',
      aula: 13,
      treino: { nivel: 'basico', jogo: 25, caso: 'mo.inventor.oficina-pecas.basic#3' },
      pontos: 5,
      enunciado:
        'Um cubo 3 × 3 × 3, feito de 27 cubinhos, foi pintado por fora, menos a base, que estava no chão. Quantos cubinhos ficaram com exatamente uma face pintada?',
      figura: {
        desenho: 'inb-cubo',
        titulo: 'O cubo pintado',
        descricao:
          'Um cubo de 3 por 3 por 3 cubinhos apoiado no chão. A face de cima e as quatro laterais estão pintadas; a base, encostada no chão, ficou sem tinta.',
        valores: {
          lado: 3,
          linhas: ['pintado: em cima', 'e nas 4 laterais', 'a base, no chão,', 'ficou sem tinta'],
        },
      },
      alternativas: ['6', '5', '12', '9', '8'],
      certa: 3,
      porques: {
        0: 'Contou um por face, como se a base também tivesse tinta.',
        1: 'Contou só o do meio de cada face. Nas laterais, o de baixo do meio também tem uma face só.',
        2: '12 são os cubinhos com duas faces pintadas.',
        4: 'Esqueceu o cubinho do meio da face de cima.',
      },
      comoPensar:
        'Conte por face. Em cima, só o do meio tem uma face pintada: 1. Em cada lateral, a coluna do meio tem 3 cubinhos: o de cima também tem tinta em cima, mas o do meio e o de baixo têm uma face só (a base não foi pintada). São 2 por lateral: 4 × 2 + 1 = 9.',
    },
    {
      tema: 'Dominós e cores',
      aula: 6,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.inventor.paridade.basic.3' },
      pontos: 5,
      enunciado:
        'O tabuleiro 6 × 6, pintado como o de xadrez, perdeu 4 casas pretas. Cada dominó cobre duas casas vizinhas. No máximo, quantos dominós cabem nele, sem sobrepor?',
      figura: {
        desenho: 'inb-tabuleiro',
        titulo: 'O tabuleiro sem 4 casas',
        descricao:
          'Um tabuleiro de 6 por 6 casas pretas e brancas. Foram tiradas 4 casas pretas, todas na diagonal que liga dois cantos: os dois cantos e as duas casas do centro. Ao lado, um dominó de duas casas.',
        valores: {
          lado: 6,
          tiradas: [
            [0, 0],
            [2, 2],
            [3, 3],
            [5, 5],
          ],
        },
      },
      alternativas: ['16', '14', '18', '32', '9'],
      certa: 1,
      porques: {
        0: 'Dividiu as 32 casas por 2. Mas cada dominó precisa de uma casa preta, e só há 14.',
        2: 'Dividiu as 36 casas por 2 e esqueceu as casas tiradas.',
        3: '32 são as casas que sobraram, não os dominós.',
        4: 'Dividiu as 18 brancas por 2. Cada dominó usa só uma branca.',
      },
      comoPensar:
        'Duas casas vizinhas têm sempre cores diferentes: cada dominó cobre uma branca e uma preta. Sobraram 18 brancas e só 14 pretas. Então cabem no máximo 14 dominós, e dá para encaixar os 14: sobram 4 brancas descobertas.',
    },
    {
      tema: 'Ciclos longos',
      aula: 25,
      treino: { nivel: 'basico', jogo: 7, caso: 'mo.inventor.divisao-euclidiana.basic.4' },
      pontos: 5,
      enunciado:
        'Uma sequência repete sempre o bloco 3, 1, 4, 1, 5: 3, 1, 4, 1, 5, 3, 1, 4, … Qual é a soma dos 102 primeiros números?',
      figura: {
        desenho: 'inb-sequencia',
        titulo: 'O bloco que se repete',
        descricao:
          'Os números 3, 1, 4, 1, 5 em caixas, repetidos duas vezes, com o primeiro bloco destacado. Depois, reticências e a pergunta: soma dos 102 primeiros.',
        valores: { bloco: [3, 1, 4, 1, 5], pergunta: 'soma dos 102 primeiros: ?' },
      },
      alternativas: ['280', '1 428', '288', '294', '284'],
      certa: 4,
      porques: {
        0: 'Somou só os 20 blocos inteiros. Faltam os 2 números do fim.',
        1: 'Multiplicou 102 pela soma de um bloco. São 102 números, não 102 blocos.',
        2: 'Somou 3 números depois dos 20 blocos. Sobram só 2.',
        3: 'Contou 21 blocos inteiros. 102 números dão 20 blocos e mais 2.',
      },
      comoPensar:
        'Cada bloco tem 5 números e soma 3 + 1 + 4 + 1 + 5 = 14. Em 102 números cabem 20 blocos (100 números) e sobram 2, que são 3 e 1. A soma é 20 × 14 + 3 + 1 = 280 + 4 = 284.',
      simbolos: '102 = 20 × 5 + 2 → 20 × 14 + (3 + 1) = 284',
    },
  ],
}
