import type { ProvaDoVisionario } from './tipos'

/**
 * OBMEP 3 · 1ª fase do Visionário (versão 2): 20 questões de escolha em 4 trechos de 5, da mais fácil
 * à mais difícil, as do protótipo aprovado (canvas do Visionário), conferidas por script
 * (`gen-vis/questoes.py`): cada uma de uma aula diferente, todas com figura, a certa quatro vezes em
 * cada letra, cada errada um engano real com o porquê e o tipo, dois caminhos, um "E se…?", 17 com
 * a faixa da estimativa e 4 com o Investigue.
 */
export const OBMEP_3_FASE_1: ProvaDoVisionario = {
  arquivo: 'obmep-3-fase-1',
  titulo: 'OBMEP 3 · 1ª fase',
  pausas: [5, 10, 15],
  questoes: [
    {
      tema: 'Unidades e ordem de grandeza',
      aula: 36,
      treino: {
        nivel: 'intermediario',
        jogo: 4,
        caso: 'mo.visionario.medidas-unidades.intermediate.2',
      },
      enunciado:
        'Um vídeo de 2 minutos ocupa 150 MB. Quantos GB ocupam 40 horas de vídeo na mesma qualidade? Use 1 GB = 1.000 MB.',
      figura: {
        desenho: 'vf1-unidades-e-ordem-de',
        titulo: 'Unidades e ordem de grandeza',
        descricao:
          'Um vídeo de 2 minutos com 150 MB, e 40 horas de vídeo em GB a descobrir; 1 GB vale 1.000 MB.',
        valores: {},
      },
      alternativas: ['360 GB', '6 GB', '180 GB', '3 GB', '180.000 GB'],
      certa: 2,
      porques: {
        '0': 'Contou 150 MB por minuto. São 150 MB a cada 2 minutos.',
        '1': 'Tratou cada hora como um vídeo de 2 minutos: 40 × 150 MB.',
        '3': 'Misturou horas e minutos: 40 ÷ 2 = 20 vídeos.',
        '4': 'Esse número está em MB. Falta dividir por 1.000.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '3': 'relacao',
        '4': 'testar',
      },
      comoPensar:
        'Em 40 horas cabem 40 × 60 ÷ 2 = 1.200 vídeos de 2 minutos. 1.200 × 150 MB = 180.000 MB = 180 GB.',
      outroCaminho: {
        rotulo: 'por minuto',
        texto:
          '150 MB em 2 minutos são 75 MB por minuto. 40 horas são 2.400 minutos: 2.400 × 75 = 180.000 MB = 180 GB.',
      },
      eSe: {
        pergunta: 'E se usarmos 1 GB = 1.024 MB, como alguns aparelhos?',
        resposta: 'Cerca de 176 GB: 180.000 ÷ 1.024 ≈ 175,8.',
      },
      estimativa: {
        faixas: ['menos de 10 GB', '10 a 1.000 GB', 'mais de 1.000 GB'],
        certa: 1,
      },
    },
    {
      tema: 'Crescer por acréscimo ou por fator',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 10, caso: 'recorrencias-5#1' },
      enunciado:
        'Um aplicativo tem 1.000 usuários. No plano B, o número cresce 20% ao mês sobre o total. Quantos usuários terá daqui a 3 meses?',
      figura: {
        desenho: 'vf1-crescer-por-acrescimo-ou',
        titulo: 'Crescer por acréscimo ou por fator',
        descricao:
          'Dois planos: A soma 300 usuários por mês; B cresce 20% ao mês sobre o total. Hoje são 1.000 usuários.',
        valores: {},
      },
      alternativas: ['1.728', '1.600', '1.440', '1.900', '2.074'],
      certa: 0,
      porques: {
        '1': 'Somou 20% de 1.000 em cada mês: isso é crescer por acréscimo, não por fator.',
        '2': 'Parou no 2º mês.',
        '3': '1.900 é o plano A.',
        '4': 'Contou um mês a mais: 1.000 × 1,2⁴.',
      },
      tipos: {
        '1': 'relacao',
        '2': 'pergunta',
        '3': 'pergunta',
        '4': 'casos',
      },
      comoPensar:
        'Mês a mês: 1.000 → 1.200 → 1.440 → 1.728. A cada mês, o aumento é 20% do que já existe, e por isso cresce.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '1.000 · 1,2³ = 1.000 · 1,728 = 1.728.',
      },
      eSe: {
        pergunta: 'E daqui a 6 meses?',
        resposta: 'Cerca de 2.986: depois de 3 meses o fator é 1,728; depois de 6, 1,728² ≈ 2,986.',
      },
      estimativa: {
        faixas: ['menos de 1.500', '1.500 a 2.000', 'mais de 2.000'],
        certa: 1,
      },
      investigue: {
        kind: 'linear-vs-factor',
        label: 'meses',
        min: 0,
        max: 12,
        value: 3,
        params: {
          start: 1000,
          add: 300,
          ratePercent: 20,
          names: ['plano A', 'plano B'],
        },
      },
    },
    {
      tema: 'Média e mediana',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'mo.visionario.dados.intermediate.4' },
      enunciado: 'Cinco pessoas ganham 2, 2, 3, 3 e 20 mil reais. Quanto a média passa da mediana?',
      figura: {
        desenho: 'vf1-media-e-mediana',
        titulo: 'Média e mediana',
        descricao:
          'Cinco colunas de salários: 2, 2, 3, 3 e 20 mil reais; a última é muito mais alta.',
        valores: {},
      },
      alternativas: [
        'nada: são iguais',
        '4 mil reais',
        '6 mil reais',
        '3 mil reais',
        '17 mil reais',
      ],
      certa: 3,
      porques: {
        '0': 'Num grupo com um valor muito alto, a média e a mediana se separam.',
        '1': 'Comparou a média com a moda, 2.',
        '2': '6 mil é a própria média.',
        '4': 'Subtraiu a mediana do maior salário.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'pergunta',
        '2': 'pergunta',
        '4': 'relacao',
      },
      comoPensar:
        'Em ordem, a do meio é 3: a mediana. A soma é 30, e 30 ÷ 5 = 6: a média. O salário alto puxa a média, não a mediana. 6 − 3 = 3 mil.',
      outroCaminho: {
        rotulo: 'pela soma',
        texto:
          'Para a média ser 3, a soma teria de ser 15. Ela é 30: sobram 15 mil, divididos por 5 pessoas, 3 mil a mais na média.',
      },
      eSe: {
        pergunta: 'E se o maior salário fosse 40 mil?',
        resposta: 'A mediana continua 3; a média vai a 10. Passa 7 mil.',
      },
      estimativa: {
        faixas: ['a média é menor', 'são iguais', 'a média é maior'],
        certa: 2,
      },
    },
    {
      tema: 'Chance em duas etapas',
      aula: 20,
      treino: {
        nivel: 'intermediario',
        jogo: 22,
        caso: 'mo.visionario.condicional.intermediate.1',
      },
      enunciado:
        'Numa turma, 60% fazem esporte. Destes, 50% tocam um instrumento; dos outros, 25%. Sorteando um aluno, qual é a chance de ele tocar?',
      figura: {
        desenho: 'vf1-chance-em-duas-etapas',
        titulo: 'Chance em duas etapas',
        descricao:
          'Uma barra dividida em 60% que fazem esporte e 40% que não fazem; metade dos primeiros e um quarto dos outros tocam instrumento.',
        valores: {},
      },
      alternativas: ['75%', '40%', '37,5%', '30%', '50%'],
      certa: 1,
      porques: {
        '0': 'Somou 50% e 25%. Cada porcentagem é de um grupo diferente.',
        '2': 'Fez a média de 50% e 25% sem pesar o tamanho de cada grupo.',
        '3': 'Contou só os que fazem esporte.',
        '4': 'Usou só a porcentagem do primeiro grupo.',
      },
      tipos: {
        '0': 'relacao',
        '2': 'relacao',
        '3': 'casos',
        '4': 'pergunta',
      },
      comoPensar:
        'Pense em 100 alunos: 60 fazem esporte e 30 deles tocam; dos 40 outros, 10 tocam. São 40 de 100.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '0,6 · 0,5 + 0,4 · 0,25 = 0,3 + 0,1 = 0,4.',
      },
      eSe: {
        pergunta: 'E se fossem 80% fazendo esporte?',
        resposta: '45%: 0,8 · 0,5 + 0,2 · 0,25 = 0,45.',
      },
      estimativa: {
        faixas: ['menos de 25%', '25% a 50%', 'mais de 50%'],
        certa: 1,
      },
    },
    {
      tema: 'Área com o ângulo',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 31, caso: 'trigonometria-4#1' },
      enunciado:
        'Um terreno triangular tem dois lados de 10 m e 12 m, que formam um ângulo de 30°. Qual é a área do terreno?',
      figura: {
        desenho: 'vf1-area-com-o-angulo',
        titulo: 'Área com o ângulo',
        descricao: 'Um triângulo com lados de 10 e 12 metros e um ângulo de 30 graus entre eles.',
        valores: {},
      },
      alternativas: ['60 m²', '120 m²', 'cerca de 52 m²', '11 m²', '30 m²'],
      certa: 4,
      porques: {
        '0': 'Esqueceu de dividir por 2.',
        '1': 'Multiplicou os dois lados, como num retângulo.',
        '2': 'Usou o cosseno de 30° no lugar do seno.',
        '3': 'Somou os lados e dividiu por 2: isso não é área.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'relacao',
        '3': 'relacao',
      },
      comoPensar:
        'A altura em relação ao lado de 12 m é 10 · sen 30° = 5 m (em 30°, o lado oposto é metade da hipotenusa). Área = 12 × 5 ÷ 2 = 30 m².',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'A = ½ · 10 · 12 · sen 30° = ½ · 120 · ½ = 30.',
      },
      eSe: {
        pergunta: 'E se o ângulo fosse 90°?',
        resposta: '60 m²: sen 90° = 1, a maior área possível com esses dois lados.',
      },
      estimativa: {
        faixas: ['menos de 50 m²', '50 a 100 m²', 'mais de 100 m²'],
        certa: 0,
      },
    },
    {
      tema: 'Contar com uma condição',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 18, caso: 'mo.visionario.contagem.intermediate.4' },
      enunciado:
        'Uma senha tem 4 dígitos diferentes, de 0 a 9, e termina em número par. Quantas senhas assim existem?',
      figura: {
        desenho: 'vf1-contar-com-uma-condicao',
        titulo: 'Contar com uma condição',
        descricao: 'Quatro casas para dígitos de 0 a 9 sem repetir; a última precisa ser par.',
        valores: {},
      },
      alternativas: ['5.040', '2.520', '5.000', '2.296', '504'],
      certa: 1,
      porques: {
        '0': 'Contou todas, sem exigir que termine em par.',
        '2': 'Deixou os dígitos se repetirem.',
        '3': 'Proibiu o 0 no começo. A senha pode começar com 0.',
        '4': 'Contou só as três primeiras casas.',
      },
      tipos: {
        '0': 'pergunta',
        '2': 'casos',
        '3': 'casos',
        '4': 'casos',
      },
      comoPensar:
        'Escolha primeiro o último: 5 pares. Sobram 9, 8 e 7 opções para as outras casas: 5 × 9 × 8 × 7 = 2.520.',
      outroCaminho: {
        rotulo: 'por simetria',
        texto:
          'Sem a condição são 10 × 9 × 8 × 7 = 5.040. Metade dos dígitos são pares, e cada um tem a mesma chance de ficar no fim: 5.040 ÷ 2 = 2.520.',
      },
      eSe: {
        pergunta: 'E se os dígitos pudessem se repetir?',
        resposta: '5.000: 10 × 10 × 10 × 5.',
      },
      estimativa: {
        faixas: ['menos de 1.000', '1.000 a 4.000', 'mais de 4.000'],
        certa: 1,
      },
    },
    {
      tema: 'Soma de uma progressão',
      aula: 3,
      treino: { nivel: 'basico', jogo: 17, caso: 'recorrencias-recuperacao-1#1' },
      enunciado:
        'Uma arquibancada tem 20 filas. A 1ª tem 12 lugares e cada fila tem 3 lugares a mais que a anterior. Quantos lugares há ao todo?',
      figura: {
        desenho: 'vf1-soma-de-uma-progressao',
        titulo: 'Soma de uma progressão',
        descricao:
          'Filas que crescem: 12 lugares na 1ª, depois 15, 18 e assim por diante, em 20 filas.',
        valores: {},
      },
      alternativas: ['69', '1.620', '840', '810', '1.380'],
      certa: 3,
      porques: {
        '0': '69 são os lugares só da última fila.',
        '1': 'Somou os pares de filas sem dividir por 2.',
        '2': 'Somou 3 vinte vezes: a 20ª fila tem 19 acréscimos.',
        '4': 'Multiplicou a última fila por 20, como se todas fossem iguais a ela.',
      },
      tipos: {
        '0': 'pergunta',
        '1': 'relacao',
        '2': 'casos',
        '4': 'relacao',
      },
      comoPensar:
        'Junte a 1ª e a 20ª fila: 12 + 69 = 81. A 2ª e a 19ª também: 15 + 66 = 81. São 10 pares: 810.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'aₙ = 12 + 3(n − 1), a₂₀ = 69; S = (12 + 69) · 20 ÷ 2 = 810.',
      },
      eSe: {
        pergunta: 'E com 30 filas?',
        resposta: '1.665: a 30ª fila tem 99 lugares, e (12 + 99) · 30 ÷ 2 = 1.665.',
      },
      estimativa: {
        faixas: ['menos de 500', '500 a 1.000', 'mais de 1.000'],
        certa: 1,
      },
    },
    {
      tema: 'Escala de potências de 10',
      aula: 34,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'equacoes-em-4#1' },
      enunciado:
        'Numa escala, cada nível a mais significa 10 vezes mais energia. Um sinal de nível 7 tem quantas vezes a energia de um de nível 4?',
      figura: {
        desenho: 'vf1-escala-de-potencias-de',
        titulo: 'Escala de potências de 10',
        descricao:
          'Uma reta com os níveis de 1 a 9; os níveis 4 e 7 estão marcados. Cada nível a mais é 10 vezes mais energia.',
        valores: {},
      },
      alternativas: ['1.000', '3', '30', '1,75', '10.000'],
      certa: 0,
      porques: {
        '1': 'Subtraiu os níveis. A escala conta fatores, não diferenças.',
        '2': 'Multiplicou 10 por 3 em vez de multiplicar 10 três vezes.',
        '3': 'Dividiu 7 por 4. A escala não é proporcional.',
        '4': 'Contou um degrau a mais.',
      },
      tipos: {
        '1': 'relacao',
        '2': 'relacao',
        '3': 'relacao',
        '4': 'casos',
      },
      comoPensar:
        'De 4 para 5: × 10. De 5 para 6: × 10. De 6 para 7: × 10. Três degraus: 10 × 10 × 10 = 1.000.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '10⁷ ÷ 10⁴ = 10³: a diferença dos níveis é o logaritmo da razão.',
      },
      eSe: {
        pergunta: 'E entre os níveis 7 e 7,5?',
        resposta: 'Cerca de 3,2 vezes: 10^0,5 = √10 ≈ 3,16.',
      },
      estimativa: {
        faixas: ['menos de 10', '10 a 100', 'mais de 100'],
        certa: 2,
      },
    },
    {
      tema: 'Chance contando pares',
      aula: 12,
      treino: { nivel: 'intermediario', jogo: 23, caso: 'probabilidade-em-2#3' },
      enunciado:
        'Escolhem-se ao acaso dois vértices diferentes de um hexágono regular. Qual é a chance de eles serem vizinhos?',
      figura: {
        desenho: 'vf1-chance-contando-pares',
        titulo: 'Chance contando pares',
        descricao: 'Um hexágono regular com os seis vértices marcados.',
        valores: {},
      },
      alternativas: ['1/3', '2/5', '1/5', '3/5', '1/6'],
      certa: 1,
      porques: {
        '0': 'Dividiu os 2 vizinhos pelos 6 vértices. O segundo vértice sai dos 5 que sobram.',
        '2': 'Contou só um vizinho.',
        '3': '3/5 é a chance de não serem vizinhos.',
        '4': 'Contou como se o mesmo vértice pudesse sair duas vezes.',
      },
      tipos: {
        '0': 'relacao',
        '2': 'casos',
        '3': 'pergunta',
        '4': 'casos',
      },
      comoPensar: 'Fixe o primeiro vértice. Sobram 5, e 2 deles são vizinhos: 2/5.',
      outroCaminho: {
        rotulo: 'contando pares',
        texto: 'São C(6, 2) = 15 pares de vértices, e 6 deles são lados: 6/15 = 2/5.',
      },
      eSe: {
        pergunta: 'E num octógono?',
        resposta: '2/7: dos 7 vértices que sobram, 2 são vizinhos.',
      },
      estimativa: {
        faixas: ['menos de 1/4', '1/4 a 1/2', 'mais de 1/2'],
        certa: 1,
      },
    },
    {
      tema: 'Garantir pelo pior caso',
      aula: 13,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.visionario.gavetas.basic.2' },
      enunciado:
        'Uma escola tem 400 alunos. Qual é o maior número que se pode garantir de alunos fazendo aniversário num mesmo mês?',
      figura: {
        desenho: 'vf1-garantir-pelo-pior-caso',
        titulo: 'Garantir pelo pior caso',
        descricao: 'Os doze meses do ano e 400 alunos.',
        valores: {},
      },
      alternativas: ['33', '35', '2', '12', '34'],
      certa: 4,
      porques: {
        '0': 'Arredondou para baixo. Com 33 em cada mês sobram 4 alunos.',
        '1': 'Dá para distribuir 400 alunos sem nenhum mês com 35.',
        '2': 'Dividiu pelos 365 dias. A pergunta é sobre os meses.',
        '3': '12 é o número de meses.',
      },
      tipos: {
        '0': 'casos',
        '1': 'testar',
        '2': 'pergunta',
        '3': 'pergunta',
      },
      comoPensar:
        'Pense no pior caso: repartir o mais igual possível. 12 × 33 = 396; sobram 4 alunos, que vão para meses que já têm 33. Algum mês fica com 34.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '⌈400 ÷ 12⌉ = ⌈33,3…⌉ = 34.',
      },
      eSe: {
        pergunta: 'E com 397 alunos?',
        resposta: 'Ainda 34: 12 × 33 = 396 e sobra 1.',
      },
      estimativa: {
        faixas: ['menos de 10', '10 a 50', 'mais de 50'],
        certa: 1,
      },
    },
    {
      tema: 'Duas condições ao mesmo tempo',
      aula: 31,
      treino: { nivel: 'basico', jogo: 12, caso: 'mo.visionario.sistemas.basic.2' },
      enunciado:
        'Uma loja vende camisetas a R$ 30 e bonés a R$ 20. Num dia vendeu 45 peças e faturou R$ 1.150. Quantos bonés vendeu?',
      figura: {
        desenho: 'vf1-duas-condicoes-ao-mesmo',
        titulo: 'Duas condições ao mesmo tempo',
        descricao: 'Camiseta a 30 reais, boné a 20 reais; 45 peças vendidas e 1.150 reais no dia.',
        valores: {},
      },
      alternativas: ['25', '22,5', '57,5', '35', '20'],
      certa: 4,
      porques: {
        '0': '25 são as camisetas.',
        '1': 'Dividiu as peças ao meio sem olhar o faturamento.',
        '2': 'Dividiu 1.150 por 20, como se tudo fosse boné.',
        '3': 'Usou R$ 1.000 em vez de R$ 1.150.',
      },
      tipos: {
        '0': 'pergunta',
        '1': 'relacao',
        '2': 'relacao',
        '3': 'testar',
      },
      comoPensar:
        'Se as 45 fossem bonés, seriam R$ 900. Faltam R$ 250, e cada camiseta no lugar de um boné soma R$ 10: 25 camisetas e 20 bonés. Confira: 750 + 400 = 1.150.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'c + b = 45 e 30c + 20b = 1.150 → c = 25 e b = 20.',
      },
      eSe: {
        pergunta: 'E se o faturamento fosse R$ 1.000?',
        resposta: '35 bonés e 10 camisetas: faltariam só R$ 100 para os R$ 900.',
      },
      estimativa: {
        faixas: ['menos da metade', 'metade', 'mais da metade'],
        certa: 0,
      },
    },
    {
      tema: 'Volume do cone',
      aula: 26,
      treino: { nivel: 'intermediario', jogo: 33, caso: 'espaco-3#2' },
      enunciado:
        'Uma taça em forma de cone tem a mesma base e a mesma altura de um copo cilíndrico de 300 mL. Quantas taças cheias enchem o copo?',
      figura: {
        desenho: 'vf1-volume-do-cone',
        titulo: 'Volume do cone',
        descricao:
          'Uma taça em cone e um copo em cilindro, com a mesma base e a mesma altura; o copo tem 300 mL.',
        valores: {},
      },
      alternativas: ['3', '1', '2', '9', '100'],
      certa: 0,
      porques: {
        '1': 'Mesma base e mesma altura não dão o mesmo volume.',
        '2': 'Supôs que o cone é metade do cilindro.',
        '3': 'Elevou 3 ao quadrado, como numa ampliação.',
        '4': '100 mL é o volume de cada taça.',
      },
      tipos: {
        '1': 'relacao',
        '2': 'relacao',
        '3': 'relacao',
        '4': 'pergunta',
      },
      comoPensar:
        'O cone tem um terço do volume do cilindro de mesma base e altura: 300 ÷ 3 = 100 mL por taça, e 3 taças enchem o copo.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'V(cone) = ⅓ · π r² h e V(cilindro) = π r² h: a razão é 3.',
      },
      eSe: {
        pergunta: 'E se a taça tivesse a metade da altura do copo?',
        resposta: '6 taças: o cone fica com metade do volume, 50 mL.',
      },
      estimativa: {
        faixas: ['1 ou 2', '3 a 5', 'mais de 5'],
        certa: 1,
      },
    },
    {
      tema: 'Um contraexemplo',
      aula: 23,
      treino: { nivel: 'avancado', jogo: 15, caso: 'inducao-5#2' },
      enunciado:
        'Júlio afirma: “n² + n + 41 é primo para todo n natural”. Qual destes valores de n mostra que ele está errado?',
      figura: {
        desenho: 'vf1-um-contraexemplo',
        titulo: 'Um contraexemplo',
        descricao:
          'A frase de Júlio e três testes: n igual a 1, 2 e 3 dão 43, 47 e 53, todos primos.',
        valores: {},
      },
      alternativas: ['40', '10', '20', '30', '39'],
      certa: 0,
      porques: {
        '1': 'Com n = 10 dá 151, que é primo.',
        '2': 'Com n = 20 dá 461, que é primo.',
        '3': 'Com n = 30 dá 971, que é primo.',
        '4': 'Com n = 39 dá 1.601, que é primo.',
      },
      tipos: {
        '1': 'testar',
        '2': 'testar',
        '3': 'testar',
        '4': 'testar',
      },
      comoPensar:
        'Teste n = 40: 1.600 + 40 + 41 = 1.681 = 41 × 41. Um caso basta para derrubar “para todo n”.',
      outroCaminho: {
        rotulo: 'olhando a forma',
        texto: 'Com n = 40: n² + n + 41 = 40 · 41 + 41 = 41 · 41. A forma já mostra o fator 41.',
      },
      eSe: {
        pergunta: 'E n = 41 também derruba?',
        resposta: 'Sim: 41² + 41 + 41 = 41 × 43.',
      },
    },
    {
      tema: 'Se, então',
      aula: 21,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'mo.visionario.logica.intermediate.1' },
      enunciado:
        'Regra: “se tem convite, então tem senha”. Debinha tem senha, Dedé não tem convite, Helena não tem senha e Júlio tem convite. Quem com certeza tem os dois?',
      figura: {
        desenho: 'vf1-se-entao',
        titulo: 'Se, então',
        descricao:
          'A regra “se tem convite, então tem senha” e quatro cartões: Debinha tem senha, Dedé sem convite, Helena sem senha, Júlio tem convite.',
        valores: {},
      },
      alternativas: ['Debinha e Júlio', 'Só Debinha', 'Ninguém', 'Só Júlio', 'Todos, menos Helena'],
      certa: 3,
      porques: {
        '0': 'Ter senha não garante ter convite: a regra só vai num sentido.',
        '1': 'A regra não diz nada sobre quem tem senha.',
        '2': 'Júlio tem convite: pela regra, tem senha.',
        '4': 'Dedé não tem convite, e Debinha pode não ter.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'testar',
        '4': 'relacao',
      },
      comoPensar:
        'Teste cada um. Júlio tem convite: pela regra, tem senha. Debinha tem senha, mas pode não ter convite. Dedé não tem convite. Helena, sem senha, também não tem convite.',
      outroCaminho: {
        rotulo: 'pela contrária que vale',
        texto:
          '“Convite ⇒ senha” equivale a “sem senha ⇒ sem convite”. Não equivale a “senha ⇒ convite”.',
      },
      eSe: {
        pergunta: 'E se a regra fosse “tem convite se, e só se, tem senha”?',
        resposta: 'Debinha e Júlio teriam os dois.',
      },
    },
    {
      tema: 'Juros sobre juros',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'recorrencias-3#7' },
      enunciado:
        'Uma dívida de R$ 1.000 cresce 10% ao mês sobre o total. Em quantos meses ela passa a ser mais que o dobro do valor inicial?',
      figura: {
        desenho: 'vf1-juros-sobre-juros',
        titulo: 'Juros sobre juros',
        descricao:
          'Colunas de uma dívida que começa em 1.000 reais e cresce 10% ao mês: 1.100, 1.210, 1.331 e assim por diante.',
        valores: {},
      },
      alternativas: ['10', '8', '7', '20', '9'],
      certa: 1,
      porques: {
        '0': 'Usou juros simples: 10% de 1.000 a cada mês.',
        '2': 'No 7º mês a dívida é R$ 1.949: ainda não passou de R$ 2.000.',
        '3': 'Dividiu 2 por 0,1.',
        '4': 'Contou o mês de partida como o 1º.',
      },
      tipos: {
        '0': 'relacao',
        '2': 'testar',
        '3': 'relacao',
        '4': 'casos',
      },
      comoPensar:
        'Mês a mês: 1.100, 1.210, 1.331, 1.464, 1.611, 1.772, 1.949, 2.144. No 8º mês passa de R$ 2.000.',
      outroCaminho: {
        rotulo: 'pela regra dos 70',
        texto:
          'Para dobrar a 10%, a regra prática dá 70 ÷ 10 = 7 meses. A conta mostra que no 7º ainda falta um pouco: 8.',
      },
      eSe: {
        pergunta: 'E com juros simples de 10% ao mês?',
        resposta: 'No 10º mês chega exatamente a R$ 2.000; passa no 11º.',
      },
      estimativa: {
        faixas: ['menos de 6', '6 a 12', 'mais de 12'],
        certa: 1,
      },
      investigue: {
        kind: 'compound-doubling',
        label: 'taxa ao mês (%)',
        min: 2,
        max: 20,
        value: 10,
        params: {},
      },
    },
    {
      tema: 'Raízes de um polinômio',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 12, caso: 'mo.visionario.polinomio.intermediate.3' },
      enunciado:
        'Os números 2 e 3 são raízes do polinômio x³ − 6x² + ax + b. Qual é a terceira raiz?',
      figura: {
        desenho: 'vf1-raizes-de-um-polinomio',
        titulo: 'Raízes de um polinômio',
        descricao:
          'O polinômio x ao cubo menos 6 x ao quadrado mais a x mais b, com as raízes 2 e 3 e a terceira a descobrir.',
        valores: {},
      },
      alternativas: ['−1', '6', '5', '1', '−5'],
      certa: 3,
      porques: {
        '0': 'Trocou o sinal: as três raízes somam 6, não −6.',
        '1': '6 é a soma das três raízes.',
        '2': '5 é a soma de 2 e 3.',
        '4': 'Somou 2 e 3 e trocou o sinal.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'pergunta',
        '2': 'pergunta',
        '4': 'relacao',
      },
      comoPensar:
        'Escreva (x − 2)(x − 3)(x − r). O termo em x² vem de −2 − 3 − r, que tem de ser −6: r = 1.',
      outroCaminho: {
        rotulo: 'conferindo o polinômio',
        texto: 'Com r = 1: (x − 1)(x − 2)(x − 3) = x³ − 6x² + 11x − 6. O x² bate.',
      },
      eSe: {
        pergunta: 'E se o termo fosse −10x²?',
        resposta: '5: 2 + 3 + r = 10.',
      },
      estimativa: {
        faixas: ['negativa', 'entre 0 e 5', 'maior que 5'],
        certa: 1,
      },
    },
    {
      tema: 'O maior possível',
      aula: 38,
      treino: { nivel: 'intermediario', jogo: 11, caso: 'funcoes-3#7' },
      enunciado:
        'Com 40 m de cerca, quer-se cercar um canteiro retangular encostado num muro, que fecha um dos lados. Qual é a maior área possível?',
      figura: {
        desenho: 'vf1-o-maior-possivel',
        titulo: 'O maior possível',
        descricao:
          'Um muro em cima e uma cerca em três lados de um retângulo; os dois lados perpendiculares ao muro medem x.',
        valores: {},
      },
      alternativas: ['100 m²', 'cerca de 178 m²', '200 m²', '400 m²', '192 m²'],
      certa: 2,
      porques: {
        '0': 'Cercou os quatro lados, sem usar o muro.',
        '1': 'Fez os três lados iguais. Não é o melhor formato.',
        '3': 'Usou 20 m para dois lados e 20 m para o terceiro: passa dos 40 m de cerca.',
        '4': 'Parou em x = 8. Testando mais um pouco, a área ainda cresce.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'testar',
        '3': 'testar',
        '4': 'testar',
      },
      comoPensar:
        'Teste a largura x: x = 8 dá 8 × 24 = 192; x = 10 dá 10 × 20 = 200; x = 12 dá 12 × 16 = 192. O maior é 200, com x = 10.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'A = x(40 − 2x) = −2(x − 10)² + 200: o máximo é 200, em x = 10.',
      },
      eSe: {
        pergunta: 'E sem o muro, com cerca nos quatro lados?',
        resposta: '100 m²: um quadrado de lado 10.',
      },
      estimativa: {
        faixas: ['menos de 150 m²', '150 a 300 m²', 'mais de 300 m²'],
        certa: 1,
      },
      investigue: {
        kind: 'fence-area',
        label: 'largura (m)',
        min: 1,
        max: 19,
        value: 8,
        params: {
          fence: 40,
        },
      },
    },
    {
      tema: 'Contar por tamanho',
      aula: 10,
      treino: { nivel: 'avancado', jogo: 12, caso: 'inducao-3#1' },
      enunciado:
        'Numa malha de 5 por 5 quadradinhos, quantos quadrados de todos os tamanhos têm os lados sobre as linhas da malha?',
      figura: {
        desenho: 'vf1-contar-por-tamanho',
        titulo: 'Contar por tamanho',
        descricao: 'Uma malha de 5 por 5 quadradinhos, com dois quadrados maiores destacados.',
        valores: {},
      },
      alternativas: ['25', '30', '15', '225', '55'],
      certa: 4,
      porques: {
        '0': 'Contou só os quadradinhos de lado 1.',
        '1': 'Parou nos quadrados de lado 4.',
        '2': 'Somou 1 + 2 + … + 5 em vez dos quadrados.',
        '3': 'Contou os retângulos, não só os quadrados.',
      },
      tipos: {
        '0': 'casos',
        '1': 'casos',
        '2': 'relacao',
        '3': 'pergunta',
      },
      comoPensar:
        'Por tamanho: 25 de lado 1, 16 de lado 2, 9 de lado 3, 4 de lado 4 e 1 de lado 5: 55.',
      outroCaminho: {
        rotulo: 'pelo padrão',
        texto:
          'Numa malha n × n, os quadrados de lado k cabem em (n − k + 1)² posições. Para n = 1, 2, 3: 1, 5, 14; cada malha soma n².',
      },
      eSe: {
        pergunta: 'E na malha 6 × 6?',
        resposta: '91: 55 + 36.',
      },
      estimativa: {
        faixas: ['menos de 30', '30 a 100', 'mais de 100'],
        certa: 1,
      },
    },
    {
      tema: 'O que não muda',
      aula: 22,
      treino: { nivel: 'avancado', jogo: 24, caso: 'argumentacao-em-3#4' },
      enunciado:
        'Num tabuleiro 8 × 8 tiram-se dois cantos opostos. Dá para cobrir o que sobra com dominós 2 × 1, sem sobrepor?',
      figura: {
        desenho: 'vf1-o-que-nao-muda',
        titulo: 'O que não muda',
        descricao:
          'Um tabuleiro de xadrez 8 por 8 sem dois cantos opostos, e um dominó que cobre duas casas vizinhas.',
        valores: {},
      },
      alternativas: [
        'Sim: são 62 casas, 31 dominós',
        'Não: 62 não é múltiplo de 4',
        'Não: sobram 32 casas de uma cor e 30 da outra',
        'Sim, se os dominós puderem girar',
        'Não: 62 é ímpar',
      ],
      certa: 2,
      porques: {
        '0': 'Contar as casas não basta: o formato importa.',
        '1': 'Cada dominó cobre 2 casas, não 4.',
        '3': 'Girar não muda as cores que cada dominó cobre.',
        '4': '62 é par.',
      },
      tipos: {
        '0': 'testar',
        '1': 'relacao',
        '3': 'relacao',
        '4': 'testar',
      },
      comoPensar:
        'Pinte como xadrez: os dois cantos opostos têm a mesma cor. Sobram 32 casas de uma cor e 30 da outra. Cada dominó cobre uma de cada cor; 31 dominós cobririam 31 e 31.',
      outroCaminho: {
        rotulo: 'num tabuleiro pequeno',
        texto:
          'No 2 × 2 sem dois cantos opostos sobram duas casas que não se tocam: nenhum dominó cabe. A cor explica o mesmo no 8 × 8.',
      },
      eSe: {
        pergunta: 'E se tirarmos dois cantos da mesma linha?',
        resposta: 'Aí dá: as duas casas têm cores diferentes, e o resto se cobre linha por linha.',
      },
    },
    {
      tema: 'Período de um ciclo',
      aula: 19,
      treino: {
        nivel: 'intermediario',
        jogo: 29,
        caso: 'mo.visionario.trigonometria.intermediate.2',
      },
      enunciado:
        'A altura de uma cadeira de roda-gigante é h(t) = 12 + 10 · sen(πt/15), com t em minutos. Quanto tempo dura uma volta?',
      figura: {
        desenho: 'vf1-periodo-de-um-ciclo',
        titulo: 'Período de um ciclo',
        descricao:
          'Uma roda-gigante e a fórmula h de t igual a 12 mais 10 vezes seno de pi t sobre 15, com t em minutos.',
        valores: {},
      },
      alternativas: [
        '15 minutos',
        '10 minutos',
        '30 minutos',
        '12 minutos',
        'cerca de 0,21 minuto',
      ],
      certa: 2,
      porques: {
        '0': 'Tomou o 15 do denominador como período: isso é meia volta.',
        '1': '10 é a amplitude, em metros.',
        '3': '12 é a altura do centro, em metros.',
        '4': 'Tomou π/15 ≈ 0,21 como o período.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'pergunta',
        '3': 'pergunta',
        '4': 'relacao',
      },
      comoPensar:
        'O seno se repete quando o que está dentro dele anda 2π. πt/15 anda 2π quando t anda 30. Confira: em t = 0 e t = 30, a altura é 12.',
      outroCaminho: {
        rotulo: 'pelos picos',
        texto: 'O máximo, 22 m, acontece em t = 7,5 e de novo em t = 37,5: 30 minutos entre eles.',
      },
      eSe: {
        pergunta: 'E com h(t) = 12 + 10 · sen(πt/20)?',
        resposta: '40 minutos: πt/20 anda 2π quando t anda 40.',
      },
      estimativa: {
        faixas: ['menos de 20 min', '20 a 60 min', 'mais de 60 min'],
        certa: 1,
      },
      investigue: {
        kind: 'sine-period',
        label: 'k em sen(πt/k)',
        min: 5,
        max: 30,
        value: 15,
        params: {
          center: 12,
        },
      },
    },
  ],
}
