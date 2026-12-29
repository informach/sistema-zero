import type { ProvaDoVisionario } from './tipos'

/**
 * Canguru J do Visionário (versão 2, 1º e 2º anos do Ensino Médio): 30 questões autorais em 3 blocos
 * de 10 (3, 4 e 5 pontos), do mais fácil ao mais difícil dentro de cada bloco. Cada errada é um
 * engano real, com o porquê e o tipo; a correção traz dois caminhos (o primeiro pelo caso) e um
 * "E se…?". Entram aqui, uma vez cada, três temas da prova de hoje: a substituição em P(x) (2ª), as
 * comissões com duas pessoas que não podem ficar juntas (20ª) e o cubo pintado, desenhado (24ª).
 * A estimativa aparece onde a ordem de grandeza separa um engano da certa; o Investigue, só nos
 * juros (16ª). A certa aparece 6 vezes em cada letra.
 */
export const CANGURU_J: ProvaDoVisionario = {
  arquivo: 'canguru-j',
  titulo: 'Canguru J · 1º e 2º anos',
  pausas: [10, 20],
  questoes: [
    // 1–10 · 3 pontos
    {
      tema: 'Unidades e velocidade',
      aula: 36,
      treino: { nivel: 'basico', jogo: 5, caso: 'mo.visionario.medidas-unidades.basic.2' },
      pontos: 3,
      enunciado:
        'Uma ciclista pedala a 18 km/h, sempre na mesma velocidade. Quantos metros ela percorre em 1 minuto?',
      figura: {
        desenho: 'vcj-ciclista',
        titulo: 'A ciclista e o minuto',
        descricao:
          'Uma ciclista com o velocímetro marcando 18 km/h e um relógio marcando 1 minuto. A distância em metros está com um ponto de interrogação.',
        valores: { velocidade: '18 km/h', tempo: '1 min', pergunta: 'em 1 min: ? m' },
      },
      alternativas: ['5 m', '1.080 m', '300 m', '0,3 m', '18.000 m'],
      certa: 2,
      porques: {
        0: '5 m é o que ela anda em 1 segundo, não em 1 minuto.',
        1: 'Multiplicou 18.000 m por 60. Em 1 minuto ela anda 1/60 do que anda em 1 hora.',
        3: 'Achou 0,3 e esqueceu que estava em km: 0,3 km são 300 m.',
        4: '18.000 m é o que ela anda em 1 hora.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 3: 'testar', 4: 'pergunta' },
      comoPensar:
        'Em 1 hora ela anda 18 km = 18.000 m. 1 hora tem 60 minutos: 18.000 ÷ 60 = 300 m por minuto. Confira a ordem de grandeza: a pé se andam uns 80 m por minuto; de bicicleta, algumas centenas.',
      outroCaminho: {
        rotulo: 'por segundo',
        texto: '18 km/h ÷ 3,6 = 5 m/s. Em 60 segundos: 5 × 60 = 300 m.',
      },
      eSe: {
        pergunta: 'E se ela pedalasse a 36 km/h?',
        resposta: '600 m: o dobro da velocidade dá o dobro da distância no mesmo minuto.',
      },
      estimativa: { faixas: ['menos de 50 m', 'de 50 a 1.000 m', 'mais de 1.000 m'], certa: 1 },
    },
    {
      tema: 'Substituir numa expressão',
      aula: 8,
      treino: { nivel: 'basico', jogo: 14, caso: 'mo.visionario.polinomio.basic.2' },
      pontos: 3,
      enunciado:
        'Numa planilha, a coluna B calcula P(x) = x² + 4x − 1, com x na coluna A. Que valor aparece em B quando A tem −3?',
      figura: {
        desenho: 'vcj-planilha',
        titulo: 'A planilha com P(x)',
        descricao:
          'Uma planilha com a coluna A, do x, e a coluna B, de P(x) = x² + 4x − 1. Na linha 2, a coluna A tem −3 e a coluna B está com um ponto de interrogação.',
        valores: { formula: 'B2 = A2² + 4 · A2 − 1', x: -3, colunaA: 'x', colunaB: 'P(x)' },
      },
      alternativas: ['−4', '−22', '20', '−19', '2'],
      certa: 0,
      porques: {
        1: 'Leu (−3)² como −9. O quadrado de um número negativo é positivo: 9.',
        2: 'Usou 3 no lugar de −3: 20 é P(3).',
        3: 'Fez (−3)² = −6: multiplicou por 2 em vez de elevar ao quadrado.',
        4: 'Errou dois sinais: −9 no quadrado e +12 em 4 · (−3).',
      },
      tipos: { 1: 'relacao', 2: 'pergunta', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Troque cada x por (−3), com parênteses: (−3)² + 4 · (−3) − 1 = 9 − 12 − 1 = −4. Confira com um vizinho: P(−2) = 4 − 8 − 1 = −5, perto de −4, como se espera.',
      outroCaminho: {
        rotulo: 'completando o quadrado',
        texto: 'x² + 4x − 1 = (x + 2)² − 5. Com x = −3: (−1)² − 5 = 1 − 5 = −4.',
      },
      eSe: {
        pergunta: 'E se a coluna A tivesse −5?',
        resposta: '4: (−5)² + 4 · (−5) − 1 = 25 − 20 − 1 = 4.',
      },
      estimativa: { faixas: ['negativo', 'de 0 a 10', 'mais de 10'], certa: 0 },
    },
    {
      tema: 'Porcentagem e pontos percentuais',
      aula: 4,
      treino: { nivel: 'basico', jogo: 2, caso: 'mo.visionario.trocas-posicionais.basic.4' },
      pontos: 3,
      enunciado:
        'A taxa de aprovação de uma escola passou de 40% para 50%. Em quantos por cento a taxa aumentou?',
      figura: {
        desenho: 'vcj-taxa',
        titulo: 'A taxa antes e depois',
        descricao:
          'Duas barras: a taxa de aprovação de antes, 40%, e a de depois, 50%. O aumento em por cento está com um ponto de interrogação.',
        valores: { antes: 40, depois: 50, pergunta: 'aumento: ? %' },
      },
      alternativas: ['10%', '20%', '125%', '25%', '0,25%'],
      certa: 3,
      porques: {
        0: '10 é a diferença em pontos percentuais. A pergunta é o aumento em relação aos 40%.',
        1: 'Dividiu o aumento por 50. A base é o valor de antes, 40.',
        2: '50 ÷ 40 = 1,25 diz que a taxa nova é 125% da antiga; o aumento é de 25%.',
        4: 'Achou 10 ÷ 40 = 0,25 e não multiplicou por 100.',
      },
      tipos: { 0: 'pergunta', 1: 'relacao', 2: 'pergunta', 4: 'testar' },
      comoPensar:
        'Pense em 100 alunos: antes 40 aprovados, agora 50. São 10 a mais sobre 40: 10/40 = 1/4 = 25%. A taxa subiu 10 pontos percentuais, que são 25% do que ela era.',
      outroCaminho: { rotulo: 'em símbolos', texto: '(50 − 40) ÷ 40 = 0,25 = 25%.' },
      eSe: {
        pergunta: 'E se a taxa caísse de 50% para 40%?',
        resposta: 'Cairia 20%: 10 de 50. A base agora é 50.',
      },
      estimativa: { faixas: ['menos de 15%', 'de 15% a 50%', 'mais de 50%'], certa: 1 },
    },
    {
      tema: 'Função afim',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 10, caso: 'funcoes-5#3' },
      pontos: 3,
      enunciado:
        'Um patinete de aluguel cobra R$ 4 para desbloquear e R$ 0,50 por minuto. Com R$ 19, quantos minutos, no máximo, dá para andar?',
      figura: {
        desenho: 'vcj-patinete',
        titulo: 'O preço do patinete',
        descricao:
          'Um patinete e a placa de preços: desbloqueio R$ 4 e cada minuto R$ 0,50. Ao lado, R$ 19 e a pergunta de quantos minutos.',
        valores: {
          desbloqueio: 'desbloqueio: R$ 4',
          minuto: 'cada minuto: R$ 0,50',
          tenho: 'tenho R$ 19',
          pergunta: 'quantos minutos?',
        },
      },
      alternativas: ['38 min', '30 min', '46 min', '15 min', '7,5 min'],
      certa: 1,
      porques: {
        0: 'Esqueceu os R$ 4 do desbloqueio: dividiu os R$ 19 todos por 0,50.',
        2: 'Somou os R$ 4 em vez de tirar.',
        3: '15 são os reais que sobram para os minutos, não os minutos.',
        4: 'Multiplicou 15 por 0,50. Para achar os minutos, divide-se pelo preço do minuto.',
      },
      tipos: { 0: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Monte uma tabela: 10 minutos custam 4 + 5 = R$ 9; 20 minutos, R$ 14; 30 minutos, R$ 19. Com R$ 19 dá exatamente 30 minutos.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'P(t) = 4 + 0,5t. 4 + 0,5t = 19 → 0,5t = 15 → t = 30.',
      },
      eSe: {
        pergunta: 'E se o minuto custasse R$ 0,75?',
        resposta: '20 minutos: 15 ÷ 0,75 = 20.',
      },
    },
    {
      tema: 'Equação do 1º grau',
      aula: 6,
      treino: { nivel: 'intermediario', jogo: 8, caso: 'equacoes-em-2#5' },
      pontos: 3,
      enunciado:
        'Um prêmio de R$ 9.000 é dividido entre três jogadores. Debinha recebe o dobro de Dedé, e Helena recebe R$ 600 a mais que Dedé. Quanto recebe Dedé?',
      figura: {
        desenho: 'vcj-premio',
        titulo: 'O prêmio em barras',
        descricao:
          'Três barras: Dedé com uma parte, Debinha com duas partes iguais à de Dedé e Helena com uma parte e mais R$ 600. As três juntas dão R$ 9.000.',
        valores: { total: 'R$ 9.000', nomes: ['Dedé', 'Debinha', 'Helena'], extra: '+ R$ 600' },
      },
      alternativas: ['R$ 2.250', 'R$ 3.000', 'R$ 2.400', 'R$ 4.200', 'R$ 2.100'],
      certa: 4,
      porques: {
        0: 'Dividiu 9.000 por 4 sem tirar antes os R$ 600 de Helena.',
        1: 'Dividiu igualmente entre os três. As partes são diferentes.',
        2: 'Somou os R$ 600 em vez de tirar: 9.600 ÷ 4.',
        3: 'R$ 4.200 é a parte de Debinha, o dobro da de Dedé.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'relacao', 3: 'pergunta' },
      comoPensar:
        'Desenhe barras: Dedé é uma barra, Debinha são duas, Helena é uma barra e mais 600. São 4 barras e 600: 4 barras = 8.400, e cada barra vale 2.100. Confira: 2.100 + 4.200 + 2.700 = 9.000.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'd + 2d + (d + 600) = 9.000 → 4d = 8.400 → d = 2.100.',
      },
      eSe: {
        pergunta: 'E se o prêmio fosse de R$ 12.000?',
        resposta: 'R$ 2.850: 4d = 12.000 − 600 = 11.400.',
      },
    },
    {
      tema: 'Média',
      aula: 28,
      treino: { nivel: 'avancado', jogo: 10, caso: 'mo.visionario.dados.advanced.2' },
      pontos: 3,
      enunciado:
        'A média de Debinha em 4 provas é 7. Que nota ela precisa tirar na 5ª prova para a média das cinco ficar 7,4?',
      figura: {
        desenho: 'vcj-provas',
        titulo: 'As notas de Debinha',
        descricao:
          'Quatro provas com a média 7 marcada embaixo e uma quinta prova com um ponto de interrogação. Embaixo, a média que se quer: 7,4.',
        valores: { media: '7', meta: '7,4', provas: 4 },
      },
      alternativas: ['7,8', '9', '8,6', '37', '1,6'],
      certa: 1,
      porques: {
        0: 'Fez a média entre 7 e a nova nota, como se a nova pesasse tanto quanto as quatro juntas.',
        2: 'Esqueceu que a própria 5ª nota também precisa chegar a 7,4.',
        3: '37 é a soma das cinco notas, não a 5ª nota.',
        4: '1,6 é só o que falta às quatro primeiras.',
      },
      tipos: { 0: 'relacao', 2: 'casos', 3: 'pergunta', 4: 'pergunta' },
      comoPensar:
        'Para a média ser 7,4 em 5 provas, as notas somam 5 × 7,4 = 37. As quatro primeiras somam 4 × 7 = 28. A 5ª é 37 − 28 = 9.',
      outroCaminho: {
        rotulo: 'pelo que falta',
        texto:
          'Cada uma das 4 provas ficou 0,4 abaixo de 7,4: faltam 1,6 no total. A 5ª nota cobre isso e ainda chega a 7,4: 7,4 + 1,6 = 9.',
      },
      eSe: {
        pergunta: 'E para a média das cinco ficar 8?',
        resposta: '12: as cinco somariam 40. Numa prova que vale até 10, não dá.',
      },
      estimativa: { faixas: ['até 7,4', 'de 7,5 a 8,5', 'mais de 8,5'], certa: 2 },
    },
    {
      tema: 'Progressão aritmética',
      aula: 3,
      treino: { nivel: 'basico', jogo: 17, caso: 'recorrencias-1#7' },
      pontos: 3,
      enunciado:
        'Numa progressão aritmética, o 3º termo é 17 e o 8º termo é 42. Qual é o 20º termo?',
      figura: {
        desenho: 'vcj-pa',
        titulo: 'Os termos da progressão',
        descricao:
          'Uma fila de casas numeradas de 1 a 8: a 3ª tem 17 e a 8ª tem 42; as outras estão vazias. Depois, reticências e a casa 20, com um ponto de interrogação.',
        valores: { posicoes: [3, 8], termos: [17, 42], alvo: 20 },
      },
      alternativas: ['105', '97', '142', '102', '100'],
      certa: 3,
      porques: {
        0: 'Supôs proporção: 42 × 20 ÷ 8. Numa progressão aritmética, o termo não é proporcional à posição.',
        1: 'Contou 11 passos do 8º ao 20º. São 12.',
        2: 'Somou 20 vezes a razão ao 8º termo. Do 8º ao 20º são 12 passos.',
        4: 'Fez 20 × 5, como se a sequência começasse em 0 antes do 1º termo. Antes do 7 vem 2.',
      },
      tipos: { 0: 'relacao', 1: 'casos', 2: 'casos', 4: 'relacao' },
      comoPensar:
        'Do 3º ao 8º são 5 passos, e o valor sobe 42 − 17 = 25: cada passo soma 5. Do 8º ao 20º são 12 passos: 42 + 12 × 5 = 102.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'r = (42 − 17) ÷ (8 − 3) = 5; a₁ = 17 − 2 × 5 = 7; a₂₀ = 7 + 19 × 5 = 102.',
      },
      eSe: { pergunta: 'E o 100º termo?', resposta: '502: 7 + 99 × 5.' },
    },
    {
      tema: 'Probabilidade simples',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 22, caso: 'probabilidade-em-1#4' },
      pontos: 3,
      enunciado:
        'Sorteia-se um número inteiro de 1 a 50. Qual é a chance de ele ser múltiplo de 3 ou de 5?',
      figura: {
        desenho: 'vcj-numeros',
        titulo: 'Os números do sorteio',
        descricao:
          'Uma tabela com os números de 1 a 50, em 5 linhas de 10, sem nenhum destacado. A pergunta: múltiplo de 3 ou de 5?',
        valores: { ate: 50, pergunta: 'múltiplo de 3 ou de 5?' },
      },
      alternativas: ['46%', '52%', '6%', '32%', '54%'],
      certa: 0,
      porques: {
        1: 'Somou os 16 múltiplos de 3 e os 10 de 5 e contou 15, 30 e 45 duas vezes.',
        2: '6% é a chance de ser múltiplo de 3 e de 5 ao mesmo tempo.',
        3: 'Contou só os múltiplos de 3.',
        4: '54% é a chance de não ser múltiplo de 3 nem de 5.',
      },
      tipos: { 1: 'casos', 2: 'pergunta', 3: 'casos', 4: 'pergunta' },
      comoPensar:
        'Conte: múltiplos de 3 até 50 são 16 (3, 6, …, 48); de 5, são 10 (5, …, 50). 15, 30 e 45 estão nas duas listas: 16 + 10 − 3 = 23. A chance é 23/50 = 46%.',
      outroCaminho: {
        rotulo: 'por blocos de 15',
        texto:
          'De 1 a 15, servem 3, 5, 6, 9, 10, 12 e 15: são 7. Até 45 são 3 blocos, 21 números. De 46 a 50 entram 48 e 50: 23 de 50.',
      },
      eSe: {
        pergunta: 'E se o sorteio fosse de 1 a 60?',
        resposta: '28/60, cerca de 47%: 20 + 12 − 4 = 28.',
      },
      estimativa: { faixas: ['menos de 25%', 'de 25% a 50%', 'mais de 50%'], certa: 1 },
    },
    {
      tema: 'Ângulos de um polígono regular',
      aula: 14,
      treino: { nivel: 'basico', jogo: 20, caso: 'geometria-plana-1#5' },
      pontos: 3,
      enunciado:
        'Cada ângulo interno de um polígono regular mede 160°. Quantos lados tem esse polígono?',
      figura: {
        desenho: 'vcj-poligono',
        titulo: 'Um pedaço do polígono',
        descricao:
          'Três lados seguidos de um polígono regular, com o ângulo interno de 160° marcado entre dois deles. O resto do polígono está tracejado e apagado.',
        valores: { angulo: 160 },
      },
      alternativas: ['9', '20', '8', '2,25', '18'],
      certa: 4,
      porques: {
        0: 'Usou 180° no lugar de 360°: os ângulos externos somam uma volta inteira.',
        1: '20° é cada ângulo externo, não o número de lados.',
        2: 'Dividiu 160 por 20. Os lados são quantas vezes o externo cabe em 360°.',
        3: 'Dividiu 360 pelo ângulo interno. Um polígono não tem 2,25 lados.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'relacao', 3: 'testar' },
      comoPensar:
        'Ande em volta do polígono: em cada vértice, você vira o ângulo externo, 180° − 160° = 20°. Uma volta inteira é 360°: 360 ÷ 20 = 18 viradas, 18 lados.',
      outroCaminho: {
        rotulo: 'pela soma dos ângulos',
        texto: 'A soma dos internos é 180(n − 2). 160n = 180n − 360 → 20n = 360 → n = 18.',
      },
      eSe: {
        pergunta: 'E se cada ângulo interno medisse 150°?',
        resposta: '12 lados: o externo é 30°, e 360 ÷ 30 = 12.',
      },
    },
    {
      tema: 'Potências e notação científica',
      aula: 34,
      treino: {
        nivel: 'intermediario',
        jogo: 1,
        caso: 'mo.visionario.trocas-posicionais.intermediate.2',
      },
      pontos: 3,
      enunciado:
        'A luz percorre 3 × 10⁸ m por segundo. O Sol está a 1,5 × 10¹¹ m da Terra. Quanto tempo a luz do Sol leva para chegar aqui?',
      figura: {
        desenho: 'vcj-luz',
        titulo: 'Do Sol à Terra',
        descricao:
          'O Sol à esquerda e a Terra à direita, fora de escala, com a distância de 1,5 × 10¹¹ m entre eles. Embaixo, a velocidade da luz, 3 × 10⁸ m/s, e o tempo com um ponto de interrogação.',
        valores: {
          distancia: '1,5 × 10¹¹ m',
          velocidade: 'luz: 3 × 10⁸ m/s',
          pergunta: 'tempo: ?',
        },
      },
      alternativas: ['8,3 s', '5.000 s', '500 s', '2 × 10⁻³ s', '4,5 × 10¹⁹ s'],
      certa: 2,
      porques: {
        0: 'Achou 500 s, dividiu por 60 e esqueceu que 8,3 são minutos.',
        1: 'Fez 1,5 ÷ 3 = 0,5 e escreveu 5 × 10³. Mas 0,5 × 10³ = 5 × 10².',
        3: 'Dividiu ao contrário: a velocidade pela distância.',
        4: 'Multiplicou a distância pela velocidade.',
      },
      tipos: { 0: 'testar', 1: 'relacao', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Teste com números pequenos: 600 m a 3 m/s levam 200 s; tempo = distância ÷ velocidade. Aqui: 1,5 × 10¹¹ ÷ (3 × 10⁸) = 0,5 × 10³ = 500 s, pouco mais de 8 minutos.',
      outroCaminho: {
        rotulo: 'pela ordem de grandeza',
        texto:
          '10¹¹ ÷ 10⁸ = 10³: mil segundos. E 1,5 ÷ 3 = 0,5: metade disso, 500 s. Pouco mais de 8 minutos, nem segundos nem horas.',
      },
      eSe: {
        pergunta: 'E até Marte, a 2,25 × 10¹¹ m do Sol?',
        resposta: '750 s, 12,5 minutos: 2,25 ÷ 3 = 0,75, e 0,75 × 10³ = 750.',
      },
      estimativa: {
        faixas: ['menos de 1 minuto', 'de 1 minuto a 1 hora', 'mais de 1 hora'],
        certa: 1,
      },
    },
    // 11–20 · 4 pontos
    {
      tema: 'Semelhança e área',
      aula: 15,
      treino: { nivel: 'basico', jogo: 15, caso: 'mo.visionario.semelhanca.basic.2' },
      pontos: 4,
      enunciado:
        'Uma foto de 10 cm por 15 cm é ampliada sem deformar: o lado de 10 cm passa a medir 25 cm. Por quanto foi multiplicada a área da foto?',
      figura: {
        desenho: 'vcj-foto',
        titulo: 'A foto e a ampliação',
        descricao:
          'Uma foto pequena de 10 cm por 15 cm e, ao lado, a ampliada, com o lado de 25 cm marcado e o outro lado com um ponto de interrogação.',
        valores: { antes: [10, 15], largura: 25 },
      },
      alternativas: ['6,25', '2,5', '5', '15,625', '0,16'],
      certa: 0,
      porques: {
        1: '2,5 é quanto cada lado cresce. A área cresce nas duas direções.',
        2: 'Somou 15 cm aos dois lados. Ampliar sem deformar multiplica os lados, não soma.',
        3: 'Elevou 2,5 ao cubo, como num volume. A área cresce 2,5².',
        4: 'Dividiu ao contrário: 0,16 é a área pequena em relação à grande.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Os lados ficam 2,5 vezes maiores: a foto nova tem 25 cm por 37,5 cm. Áreas: 10 × 15 = 150 cm² e 25 × 37,5 = 937,5 cm². 937,5 ÷ 150 = 6,25.',
      outroCaminho: {
        rotulo: 'pela razão de semelhança',
        texto: 'Se os comprimentos multiplicam por k = 2,5, as áreas multiplicam por k² = 6,25.',
      },
      eSe: {
        pergunta: 'E se o lado de 10 cm passasse a medir 30 cm?',
        resposta: '9 vezes: k = 3 e k² = 9.',
      },
      estimativa: {
        faixas: ['menos de 3 vezes', 'de 3 a 10 vezes', 'mais de 10 vezes'],
        certa: 1,
      },
    },
    {
      tema: 'Seno no triângulo retângulo',
      aula: 19,
      treino: { nivel: 'intermediario', jogo: 29, caso: 'trigonometria-recuperacao-2#2' },
      pontos: 4,
      enunciado:
        'Uma rampa reta vence 1,5 m de altura e faz 30° com o chão. Qual é o comprimento da rampa? Use sen 30° = 0,5 e cos 30° ≈ 0,87.',
      figura: {
        desenho: 'vcj-rampa',
        titulo: 'A rampa',
        descricao:
          'Um triângulo retângulo: o chão embaixo, a altura de 1,5 m à direita e a rampa inclinada, com o ângulo de 30° junto ao chão. O comprimento da rampa está com um ponto de interrogação.',
        valores: { altura: '1,5 m', angulo: 30 },
      },
      alternativas: ['0,75 m', 'cerca de 2,6 m', '45 m', 'cerca de 1,7 m', '3 m'],
      certa: 4,
      porques: {
        0: 'Multiplicou a altura pelo seno. A rampa é a hipotenusa, maior que a altura.',
        1: 'Esse é o caminho no chão, a base do triângulo, não a rampa.',
        2: 'Multiplicou 1,5 por 30: o ângulo não entra direto na conta.',
        3: 'Dividiu pelo cosseno. O cosseno liga a rampa ao chão, não à altura.',
      },
      tipos: { 0: 'relacao', 1: 'pergunta', 2: 'relacao', 3: 'relacao' },
      comoPensar:
        'Desenhe o triângulo: a altura é o lado oposto ao ângulo de 30°, e a rampa é a hipotenusa. sen 30° = 0,5 quer dizer que a altura é metade da rampa: a rampa mede 2 × 1,5 = 3 m.',
      outroCaminho: {
        rotulo: 'pelo triângulo equilátero',
        texto:
          'Reflita o triângulo pelo chão. Junto com o original, ele forma um triângulo de ângulos 60°, 60° e 60°: equilátero. Um lado é a altura dobrada, 3 m; a rampa é outro lado, 3 m.',
      },
      eSe: {
        pergunta: 'E se a rampa fizesse 45° com o chão?',
        resposta: 'Cerca de 2,1 m: 1,5 ÷ sen 45° ≈ 1,5 ÷ 0,71.',
      },
      estimativa: { faixas: ['menos de 1,5 m', 'de 1,5 a 4 m', 'mais de 4 m'], certa: 1 },
    },
    {
      tema: 'Progressão geométrica',
      aula: 3,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'recorrencias-3#5' },
      pontos: 4,
      enunciado:
        'Uma bola cai de 256 cm de altura. Em cada quique, ela sobe 3/4 da altura anterior. Que altura ela atinge no 4º quique?',
      figura: {
        desenho: 'vcj-quiques',
        titulo: 'Os quiques da bola',
        descricao:
          'Uma bola que cai de 256 cm e quica quatro vezes, cada vez mais baixo, fora de escala. A regra: cada quique sobe 3/4 da altura anterior. A altura do 4º quique está com um ponto de interrogação.',
        valores: {
          inicio: '256 cm',
          regra: 'cada quique: 3/4 da altura anterior',
          pergunta: '4º quique: ?',
        },
      },
      alternativas: ['108 cm', '0 cm', '81 cm', '192 cm', 'cerca de 61 cm'],
      certa: 2,
      porques: {
        0: 'Parou no 3º quique.',
        1: 'Tirou sempre 64 cm, 1/4 de 256. Cada quique perde 1/4 da altura daquele momento, que vai diminuindo.',
        3: '192 cm é a altura do 1º quique.',
        4: 'Contou um quique a mais: essa é a altura do 5º.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 3: 'pergunta', 4: 'casos' },
      comoPensar:
        'Quique por quique: 256 × 3/4 = 192; 192 × 3/4 = 144; 144 × 3/4 = 108; 108 × 3/4 = 81 cm.',
      outroCaminho: { rotulo: 'em símbolos', texto: '256 · (3/4)⁴ = 256 · 81/256 = 81.' },
      eSe: {
        pergunta: 'E se cada quique subisse a metade da altura anterior?',
        resposta: '16 cm: 256 ÷ 2⁴ = 16.',
      },
      estimativa: {
        faixas: ['menos de 50 cm', 'de 50 a 150 cm', 'mais de 150 cm'],
        certa: 1,
      },
    },
    {
      tema: 'Área do círculo',
      aula: 14,
      treino: { nivel: 'basico', jogo: 21, caso: 'mo.visionario.circulo.basic.3' },
      pontos: 4,
      enunciado:
        'Uma pizza de 30 cm de diâmetro custa o mesmo que duas de 20 cm. Quanto de pizza a grande tem a mais que as duas pequenas juntas?',
      figura: {
        desenho: 'vcj-pizzas',
        titulo: 'Uma grande ou duas pequenas',
        descricao:
          'Uma pizza grande com o diâmetro de 30 cm marcado e, ao lado, duas pizzas pequenas com o diâmetro de 20 cm. Entre elas, um sinal de igual no preço.',
        valores: { grande: '30 cm', pequena: '20 cm' },
      },
      alternativas: ['100π cm²', 'nada: as pequenas têm mais', '125π cm²', '25π cm²', '25 cm²'],
      certa: 3,
      porques: {
        0: 'Usou o diâmetro como raio: 900π − 800π.',
        1: 'Somou os diâmetros, 40 cm contra 30 cm. A área depende do raio ao quadrado.',
        2: 'Comparou a grande com uma pizza pequena só.',
        4: 'Esqueceu o π: 25π cm² são cerca de 79 cm².',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'casos', 4: 'testar' },
      comoPensar:
        'Compare os raios ao quadrado. A grande tem raio 15: 15² = 225. Cada pequena tem raio 10: 10² = 100, e as duas, 200. A grande tem 225π − 200π = 25π cm² a mais, cerca de 79 cm².',
      outroCaminho: {
        rotulo: 'pela razão das áreas',
        texto:
          'O diâmetro da grande é 1,5 vez o da pequena; a área, 1,5² = 2,25 vezes. Duas pequenas são 2 vezes: sobra 0,25 de uma pequena, 0,25 × 100π = 25π cm².',
      },
      eSe: {
        pergunta: 'E se fossem três pizzas de 20 cm pelo mesmo preço?',
        resposta: 'As pequenas ganhariam: 300π contra 225π, 75π cm² a mais.',
      },
      estimativa: {
        faixas: ['nada: as pequenas têm mais', 'até 100 cm² a mais', 'mais de 100 cm² a mais'],
        certa: 1,
      },
    },
    {
      tema: 'Sistema de equações e retas',
      aula: 31,
      treino: { nivel: 'intermediario', jogo: 14, caso: 'coordenadas-em-3#1' },
      pontos: 4,
      enunciado:
        'As retas y = 2x + 1 e y = −x + 10 se cruzam num ponto. Quais são as coordenadas desse ponto?',
      figura: {
        desenho: 'vcj-retas',
        titulo: 'Duas retas que se cruzam',
        descricao:
          'Os eixos x e y, sem escala, e duas retas: y = 2x + 1, que sobe, e y = −x + 10, que desce. O ponto onde se cruzam está com um ponto de interrogação.',
        valores: { reta1: 'y = 2x + 1', reta2: 'y = −x + 10' },
      },
      alternativas: ['(7, 3)', '(3, 7)', '(9, 19)', '(0, 10)', '(11/3, 25/3)'],
      certa: 1,
      porques: {
        0: 'Trocou a ordem: com x = 7, a primeira reta dá y = 15, não 3. O x vem primeiro.',
        2: 'Passou o −x para o outro lado sem trocar o sinal: 2x − x = 10 − 1.',
        3: '(0, 10) é onde a segunda reta corta o eixo y, não o encontro das duas.',
        4: 'Passou o 1 para o outro lado sem trocar o sinal: 3x = 10 + 1.',
      },
      tipos: { 0: 'testar', 2: 'relacao', 3: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Faça uma tabela das duas retas: x = 0 dá 1 e 10; x = 1 dá 3 e 9; x = 2 dá 5 e 8; x = 3 dá 7 e 7. Em x = 3 as duas valem 7: o ponto é (3, 7).',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '2x + 1 = −x + 10 → 3x = 9 → x = 3, e y = 2 · 3 + 1 = 7.',
      },
      eSe: {
        pergunta: 'E se a segunda reta fosse y = −x + 13?',
        resposta: '(4, 9): 3x = 12.',
      },
    },
    {
      tema: 'Juros simples e compostos',
      aula: 7,
      treino: { nivel: 'intermediario', jogo: 5, caso: 'recorrencias-3#6' },
      pontos: 4,
      enunciado:
        'No banco de um jogo, 2.000 moedas rendem 10% ao mês. Em 3 meses, quanto os juros compostos rendem a mais que os juros simples?',
      figura: {
        desenho: 'vcj-banco',
        titulo: 'O banco do jogo',
        descricao:
          'Um cofre do jogo com 2.000 moedas e a taxa de 10% ao mês. Duas colunas, juros simples e juros compostos, ao longo de 3 meses; a diferença está com um ponto de interrogação.',
        valores: { inicio: '2.000 moedas', taxa: '10% ao mês', meses: 3 },
      },
      alternativas: ['20 moedas', 'nada: rendem igual', '662 moedas', '2.662 moedas', '62 moedas'],
      certa: 4,
      porques: {
        0: 'Parou no 2º mês: 2.420 contra 2.400.',
        1: 'Nos compostos, os 10% valem sobre o total, que cresce; nos simples, sempre sobre 2.000.',
        2: '662 moedas é quanto os compostos rendem, não a diferença.',
        3: '2.662 é o total depois de 3 meses nos compostos.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 2: 'pergunta', 3: 'pergunta' },
      comoPensar:
        'Mês a mês, nos compostos: 2.000 → 2.200 → 2.420 → 2.662. Nos simples, são 200 por mês: 2.600. A diferença é 2.662 − 2.600 = 62 moedas, os juros dos juros.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '2.000 · 1,1³ − 2.000 · (1 + 3 · 0,1) = 2.662 − 2.600 = 62.',
      },
      eSe: {
        pergunta: 'E em 4 meses?',
        resposta: 'Cerca de 128 moedas: 2.928,20 contra 2.800.',
      },
      estimativa: {
        faixas: ['menos de 100 moedas', 'de 100 a 1.000 moedas', 'mais de 1.000 moedas'],
        certa: 0,
      },
      investigue: {
        kind: 'linear-vs-factor',
        label: 'meses',
        min: 0,
        max: 24,
        value: 3,
        params: { start: 2000, add: 200, ratePercent: 10, names: ['simples', 'compostos'] },
      },
    },
    {
      tema: 'Probabilidade em duas etapas',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 23, caso: 'laboratorio.l13.espaco-amostral#1' },
      pontos: 4,
      enunciado:
        'Uma caixa tem 3 bolas azuis e 2 vermelhas. Tira-se uma, ela volta para a caixa, e tira-se outra. Qual é a chance de saírem cores diferentes?',
      figura: {
        desenho: 'vcj-caixa',
        titulo: 'A caixa de bolas',
        descricao:
          'Uma caixa com 3 bolas azuis e 2 vermelhas. Uma seta mostra a bola tirada voltando para a caixa antes da segunda retirada.',
        valores: { azuis: 3, vermelhas: 2, pergunta: 'cores diferentes: ?' },
      },
      alternativas: ['6/25', '1/2', '12/25', '13/25', '3/5'],
      certa: 2,
      porques: {
        0: 'Contou só azul e depois vermelha. Vermelha e depois azul também serve.',
        1: 'Supôs que cores iguais e cores diferentes têm a mesma chance. Há mais azuis.',
        3: '13/25 é a chance de as cores serem iguais.',
        4: 'Fez a conta sem devolver a bola: 3/5 × 2/4 × 2. Aqui a bola volta.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 3: 'pergunta', 4: 'testar' },
      comoPensar:
        'Numere as bolas: são 5 × 5 = 25 retiradas igualmente prováveis. Azul e depois vermelha: 3 × 2 = 6; vermelha e depois azul: 2 × 3 = 6. São 12 de 25.',
      outroCaminho: {
        rotulo: 'pelo complementar',
        texto:
          'Iguais: 3/5 × 3/5 + 2/5 × 2/5 = 9/25 + 4/25 = 13/25. Diferentes: 1 − 13/25 = 12/25.',
      },
      eSe: {
        pergunta: 'E sem devolver a primeira bola?',
        resposta: '3/5: 3/5 × 2/4 + 2/5 × 3/4 = 12/20.',
      },
      estimativa: { faixas: ['menos de 30%', 'de 30% a 49%', '50% ou mais'], certa: 1 },
    },
    {
      tema: 'Função quadrática',
      aula: 8,
      treino: { nivel: 'avancado', jogo: 9, caso: 'funcoes-5#6' },
      pontos: 4,
      enunciado:
        'Uma bola é chutada para cima. Sua altura, em metros, é h(t) = 30t − 5t², com t em segundos. Quanto tempo ela fica no ar?',
      figura: {
        desenho: 'vcj-trajetoria',
        titulo: 'A bola no ar',
        descricao:
          'A trajetória da bola, que sobe e desce até o chão, sem escala e sem o ponto mais alto marcado. Ao lado, h(t) = 30t − 5t², com t em segundos e h em metros.',
        valores: { formula: 'h(t) = 30t − 5t²', unidades: 't em segundos, h em metros' },
      },
      alternativas: ['6 s', '3 s', '45 s', 'cerca de 0,17 s', '25 s'],
      certa: 0,
      porques: {
        1: 'Em 3 s ela está no ponto mais alto: ainda falta descer.',
        2: 'Usou a altura máxima, h(3) = 45 m, como tempo.',
        3: 'Resolveu 30 = 5t ao contrário: t = 5 ÷ 30.',
        4: 'Juntou 30t − 5t² como se fosse 25t.',
      },
      tipos: { 1: 'pergunta', 2: 'pergunta', 3: 'relacao', 4: 'relacao' },
      comoPensar:
        'Faça a tabela: h(0) = 0, h(1) = 25, h(2) = 40, h(3) = 45, h(4) = 40, h(5) = 25, h(6) = 0. A bola sai do chão em t = 0 e volta em t = 6: fica 6 s no ar.',
      outroCaminho: { rotulo: 'pelos zeros', texto: 'h(t) = 5t(6 − t): zera em t = 0 e em t = 6.' },
      eSe: {
        pergunta: 'E com h(t) = 20t − 5t²?',
        resposta: '4 s: 5t(4 − t) zera em t = 4.',
      },
    },
    {
      tema: 'Logaritmo como expoente',
      aula: 34,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'equacoes-em-4#5' },
      pontos: 4,
      enunciado:
        'Uma colônia tem 1.000 bactérias e dobra a cada 20 minutos. Em quanto tempo ela chega a 64.000 bactérias?',
      figura: {
        desenho: 'vcj-colonia',
        titulo: 'A colônia que dobra',
        descricao:
          'Uma placa com a colônia: começa com 1.000 bactérias, dobra a cada 20 minutos e deve chegar a 64.000. O tempo está com um ponto de interrogação.',
        valores: { inicio: '1.000', fim: '64.000', regra: 'dobra a cada 20 min' },
      },
      alternativas: ['6 min', '1 h 40 min', '21 h', '2 h', '36 min'],
      certa: 3,
      porques: {
        0: '6 é o número de dobras, não de minutos.',
        1: 'Contou 5 dobras: 2⁵ = 32, e 32.000 ainda não é 64.000.',
        2: 'Somou 1.000 a cada 20 minutos: isso é crescer por acréscimo, não por fator.',
        4: 'Usou o logaritmo de base 10: log 64 ≈ 1,8. As dobras contam o expoente de 2.',
      },
      tipos: { 0: 'pergunta', 1: 'casos', 2: 'relacao', 4: 'relacao' },
      comoPensar:
        'Dobre e conte: 1.000, 2.000, 4.000, 8.000, 16.000, 32.000, 64.000. São 6 dobras de 20 minutos: 120 minutos, 2 horas.',
      outroCaminho: {
        rotulo: 'pelo logaritmo',
        texto:
          '64.000 ÷ 1.000 = 64 = 2⁶, então o número de dobras é log₂ 64 = 6. 6 × 20 = 120 min.',
      },
      eSe: {
        pergunta: 'E para chegar a 1.024.000 bactérias?',
        resposta: '3 h 20 min: 1.024 = 2¹⁰, 10 dobras de 20 minutos.',
      },
      estimativa: {
        faixas: ['menos de 1 hora', 'de 1 a 5 horas', 'mais de 5 horas'],
        certa: 1,
      },
    },
    {
      tema: 'Combinações com uma condição',
      aula: 11,
      treino: { nivel: 'avancado', jogo: 17, caso: 'mo.visionario.combinatoria.advanced.1' },
      pontos: 4,
      enunciado:
        'Num grupo de 8 pessoas, forma-se uma comissão de 3. Dedé e Júlio não podem ficar juntos na comissão. Quantas comissões são possíveis?',
      figura: {
        desenho: 'vcj-comissao',
        titulo: 'O grupo e a comissão',
        descricao:
          'Oito pessoas em roda: Dedé, Júlio e mais seis, com os números de 3 a 8. Dedé e Júlio estão ligados por um traço vermelho cortado: não podem ficar juntos. Embaixo, a comissão de 3.',
        valores: {
          nomes: ['Dedé', 'Júlio', '3', '4', '5', '6', '7', '8'],
          tamanho: 3,
        },
      },
      alternativas: ['56', '50', '55', '20', '300'],
      certa: 1,
      porques: {
        0: 'Contou todas: não tirou as que têm Dedé e Júlio juntos.',
        2: 'Tirou uma comissão só. Com Dedé e Júlio, a terceira pessoa pode ser qualquer uma das outras 6.',
        3: 'Tirou Dedé e Júlio de todas. Cada um pode entrar; só não os dois juntos.',
        4: 'Contou a ordem: 8 × 7 × 6 − 36. Numa comissão, a ordem não importa.',
      },
      tipos: { 0: 'pergunta', 2: 'casos', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Conte as proibidas: Dedé, Júlio e mais um dos outros 6, são 6 comissões. Todas as comissões de 3 são 8 × 7 × 6 ÷ 6 = 56. Permitidas: 56 − 6 = 50.',
      outroCaminho: {
        rotulo: 'por casos',
        texto:
          'Sem Dedé e sem Júlio: C(6, 3) = 20. Com Dedé e sem Júlio: C(6, 2) = 15. Com Júlio e sem Dedé: 15. Total: 20 + 15 + 15 = 50.',
      },
      eSe: {
        pergunta: 'E se a comissão fosse de 4?',
        resposta: '55: C(8, 4) = 70, menos as C(6, 2) = 15 com os dois juntos.',
      },
    },
    // 21–30 · 5 pontos
    {
      tema: 'Garantir pelo pior caso',
      aula: 13,
      treino: { nivel: 'avancado', jogo: 18, caso: 'mo.visionario.gavetas.advanced.1' },
      pontos: 5,
      enunciado:
        'Um baralho tem 52 cartas, 13 de cada naipe. Sem olhar, quantas cartas é preciso tirar para garantir 4 cartas do mesmo naipe?',
      figura: {
        desenho: 'vcj-naipes',
        titulo: 'Os quatro naipes',
        descricao:
          'Quatro montes de cartas viradas para baixo, um por naipe: espadas, copas, ouros e paus, com 13 cartas cada. A pergunta: quantas tirar para garantir 4 do mesmo naipe?',
        valores: { naipes: ['espadas', 'copas', 'ouros', 'paus'], cada: 13 },
      },
      alternativas: ['16', '12', '43', '13', '5'],
      certa: 3,
      porques: {
        0: 'Tirou 4 de cada naipe. Com 3 de cada já não há 4 iguais, e a próxima carta garante.',
        1: 'Com 12 podem sair 3 de cada naipe: ainda não garante.',
        2: '43 garante 4 de um naipe escolhido antes, como copas. Aqui serve qualquer naipe.',
        4: 'Somou 4 + 1, como se as cartas viessem todas do mesmo naipe.',
      },
      tipos: { 0: 'relacao', 1: 'casos', 2: 'pergunta', 4: 'relacao' },
      comoPensar:
        'Pense no pior azar: 3 de cada naipe, 12 cartas, sem 4 iguais. A 13ª carta cai num naipe que já tem 3: com 13, está garantido.',
      outroCaminho: {
        rotulo: 'pelas gavetas',
        texto: 'São 4 gavetas, os naipes. Para garantir 4 numa gaveta: 4 × 3 + 1 = 13.',
      },
      eSe: { pergunta: 'E para garantir 5 do mesmo naipe?', resposta: '17: 4 × 4 + 1.' },
    },
    {
      tema: 'Contraexemplo',
      aula: 23,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'argumentacao-em-1#8' },
      pontos: 5,
      enunciado:
        'Debinha diz: “se a e b são irracionais, então a + b é irracional”. Qual par mostra que ela está errada?',
      figura: {
        desenho: 'vcj-frase',
        titulo: 'A frase de Debinha',
        descricao:
          'Um balão com a frase de Debinha: se a e b são irracionais, então a + b é irracional. Embaixo, a pergunta: qual par derruba a frase?',
        valores: {
          nome: 'Debinha',
          linhas: ['Se a e b são irracionais,', 'então a + b é irracional.'],
          pergunta: 'qual par derruba a frase?',
        },
      },
      alternativas: ['√2 e √3', '√2 e −√2', '√2 e √8', '√4 e √9', 'nenhum: a frase vale sempre'],
      certa: 1,
      porques: {
        0: '√2 + √3 é irracional: o par cumpre a frase.',
        2: '√8 = 2√2, e √2 + 2√2 = 3√2, que é irracional.',
        3: '√4 = 2 e √9 = 3 são racionais: o par não cumpre o “se”.',
        4: 'O par √2 e −√2 cumpre o “se” e dá soma 0, que é racional.',
      },
      tipos: { 0: 'testar', 2: 'testar', 3: 'relacao', 4: 'testar' },
      comoPensar:
        'Um contraexemplo cumpre o “se” e falha no “então”. √2 e −√2 são irracionais, e a soma é 0, racional. Um caso basta para derrubar a frase.',
      outroCaminho: {
        rotulo: 'construindo o par',
        texto:
          'Tome qualquer irracional a e b = 5 − a: b também é irracional, e a + b = 5. A frase falha para muitos pares.',
      },
      eSe: {
        pergunta: 'E a frase “se a e b são irracionais, então a · b é irracional”?',
        resposta: 'Também é falsa: √2 · √2 = 2.',
      },
    },
    {
      tema: 'Gráfico enganoso',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 25, caso: 'mo.visionario.semelhanca.intermediate.2' },
      pontos: 5,
      enunciado:
        'As vendas subiram 50%. O infográfico aumentou o lado do quadrado em 50%, e a área exagerou. Por quanto multiplicar o lado para a área também subir 50%?',
      figura: {
        desenho: 'vcj-infografico',
        titulo: 'O infográfico das vendas',
        descricao:
          'Dois quadrados: o de 100 mil e o de 150 mil, com o lado 50% maior. A pergunta é por quanto multiplicar o lado para a área não exagerar.',
        valores: {
          antes: '100 mil',
          depois: '150 mil',
          lados: [2, 3],
          pergunta: 'lado certo: × ?',
        },
      },
      alternativas: ['1,5', '1,25', '2,25', '0,75', 'cerca de 1,22'],
      certa: 4,
      porques: {
        0: 'É o que o infográfico fez: com 1,5, a área fica 1,5 × 1,5 = 2,25 vezes a antiga.',
        1: 'Repartiu os 50% em duas metades. Com 1,25, a área fica 1,25 × 1,25 ≈ 1,56 vez a antiga.',
        2: '2,25 é quantas vezes a área cresceu no infográfico, não o número do lado.',
        3: 'Dividiu 1,5 por 2. Com 0,75, o quadrado encolhe.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 2: 'pergunta', 3: 'testar' },
      comoPensar:
        'Teste com lado 10 e área 100. A área justa é 150. Que lado dá 150? 12 × 12 = 144 é pouco, e 12,5 × 12,5 = 156,25 é muito. Fica perto de 12,2: o lado cresce só uns 22%.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'Se o lado é multiplicado por k, a área é multiplicada por k². k² = 1,5 → k = √1,5 ≈ 1,22.',
      },
      eSe: {
        pergunta: 'E se as vendas dobrassem?',
        resposta: 'O lado seria multiplicado por √2, cerca de 1,41, e não por 2.',
      },
      estimativa: { faixas: ['menos de 1,1', 'de 1,1 a 1,4', 'mais de 1,4'], certa: 1 },
    },
    {
      tema: 'O cubo pintado',
      aula: 18,
      treino: { nivel: 'basico', jogo: 24, caso: 'mo.visionario.cubos.basic.3' },
      pontos: 5,
      enunciado:
        'Um cubo 5 × 5 × 5, montado com cubinhos, tem as faces de fora pintadas e depois é desmontado. Quantos cubinhos têm exatamente duas faces pintadas?',
      figura: {
        desenho: 'vcj-cubo',
        titulo: 'O cubo pintado',
        descricao:
          'Um cubo 5 × 5 × 5 feito de cubinhos, com as três faces visíveis pintadas e a malha dos cubinhos desenhada.',
        valores: { n: 5 },
      },
      alternativas: ['36', '60', '54', '8', '48'],
      certa: 0,
      porques: {
        1: 'Contou 5 cubinhos por aresta. Os das pontas são cantos, com três faces.',
        2: '54 são os cubinhos com uma face pintada só.',
        3: '8 são os cantos, com três faces pintadas.',
        4: 'Tirou um canto só de cada aresta. Cada aresta tem dois.',
      },
      tipos: { 1: 'casos', 2: 'pergunta', 3: 'pergunta', 4: 'casos' },
      comoPensar:
        'Duas faces pintadas ficam nas arestas, fora dos cantos. Cada aresta tem 5 cubinhos, e 2 são cantos: sobram 3. O cubo tem 12 arestas, todas iguais: 12 × 3 = 36.',
      outroCaminho: {
        rotulo: 'conferindo o total',
        texto:
          'Cantos 8, arestas 36, faces 6 × 3 × 3 = 54 e miolo 3 × 3 × 3 = 27: 8 + 36 + 54 + 27 = 125 = 5³.',
      },
      eSe: {
        pergunta: 'E num cubo 10 × 10 × 10?',
        resposta: '96: 12 arestas com 8 cubinhos cada.',
      },
    },
    {
      tema: 'Volumes do cilindro e do cone',
      aula: 26,
      treino: { nivel: 'intermediario', jogo: 33, caso: 'espaco-3#2' },
      pontos: 5,
      enunciado:
        'Uma vela em cilindro, de raio 3 cm e altura 12 cm, é derretida para fazer cones de raio 3 cm e altura 4 cm. Quantos cones saem, sem sobra?',
      figura: {
        desenho: 'vcj-velas',
        titulo: 'A vela e os cones',
        descricao:
          'Uma vela em cilindro, com raio 3 cm e altura 12 cm, e uma vela em cone, com raio 3 cm e altura 4 cm. A quantidade de cones está com um ponto de interrogação.',
        valores: { cilindro: [3, 12], cone: [3, 4] },
      },
      alternativas: ['3', '6', '9', '27', '108'],
      certa: 2,
      porques: {
        0: 'Comparou só as alturas: 12 ÷ 4. O cone tem um terço do cilindro de mesma base e altura.',
        1: 'Supôs que o cone é metade do cilindro de mesma base e altura. É um terço.',
        3: 'Usou 3³, como se os sólidos fossem ampliações um do outro.',
        4: '108π cm³ é o volume da vela grande, não o número de cones.',
      },
      tipos: { 0: 'relacao', 1: 'relacao', 3: 'relacao', 4: 'pergunta' },
      comoPensar:
        'Corte a vela grande em 3 cilindros de 4 cm de altura. Cada um tem a mesma base e a mesma altura do cone, e o cone é um terço dele: cada pedaço dá 3 cones. 3 × 3 = 9.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'Cilindro: π · 3² · 12 = 108π. Cone: ⅓ · π · 3² · 4 = 12π. 108π ÷ 12π = 9.',
      },
      eSe: {
        pergunta: 'E se os cones tivessem 6 cm de altura?',
        resposta: '6: cada cone teria 18π cm³, e 108π ÷ 18π = 6.',
      },
      estimativa: { faixas: ['menos de 5', 'de 5 a 15', 'mais de 15'], certa: 1 },
    },
    {
      tema: 'Quem diz a verdade',
      aula: 21,
      treino: { nivel: 'avancado', jogo: 22, caso: 'laboratorio.l15.verdade-mentira#1' },
      pontos: 5,
      enunciado:
        'Cada um ou sempre diz a verdade ou sempre mente. Debinha: “Dedé mente.” Dedé: “Helena mente.” Helena: “Os dois mentem.” Quem diz a verdade?',
      figura: {
        desenho: 'vcj-falas',
        titulo: 'As três falas',
        descricao:
          'Três balões, cada um com o nome de quem fala: Debinha diz “Dedé mente.”, Dedé diz “Helena mente.” e Helena diz “Os dois mentem.”. Embaixo, a pergunta: quem diz a verdade?',
        valores: {
          nomes: ['Debinha', 'Dedé', 'Helena'],
          falas: ['Dedé mente.', 'Helena mente.', 'Os dois mentem.'],
          regra: 'quem diz a verdade?',
        },
      },
      alternativas: ['só Helena', 'só Debinha', 'não dá para saber', 'Debinha e Helena', 'só Dedé'],
      certa: 4,
      porques: {
        0: 'Se Dedé mente, Debinha diz a verdade. Aí Helena, que disse “os dois mentem”, mentiu.',
        1: 'Se Dedé mente, a fala dele é falsa, e Helena também diz a verdade. Não seria só Debinha.',
        2: 'Suponha que Helena diz a verdade e siga: não fecha. Suponha que ela mente: fecha de um jeito só.',
        3: 'Se Helena diz a verdade, Debinha mente. As duas não podem dizer a verdade juntas.',
      },
      tipos: { 0: 'testar', 1: 'testar', 2: 'testar', 3: 'relacao' },
      comoPensar:
        'Suponha que Helena diz a verdade: Debinha e Dedé mentem. Mas, se Dedé mente, Debinha diz a verdade. Não fecha. Então Helena mente, Dedé diz a verdade e Debinha mente. Confira as três falas: agora fecha.',
      outroCaminho: {
        rotulo: 'começando por Dedé',
        texto:
          'Se Dedé mente, Helena diz a verdade, e Debinha também. Mas Helena disse que Debinha mente: não fecha. Então Dedé diz a verdade, e as outras duas mentem.',
      },
      eSe: {
        pergunta: 'E se Helena dissesse “Debinha diz a verdade”?',
        resposta:
          'Não daria para saber: fecha com só Dedé dizendo a verdade e fecha com Debinha e Helena.',
      },
    },
    {
      tema: 'Área no plano cartesiano',
      aula: 17,
      treino: { nivel: 'intermediario', jogo: 26, caso: 'geometria-plana-3#1' },
      pontos: 5,
      enunciado:
        'No plano cartesiano, os pontos A(0, 0), B(6, 2) e C(2, 6) são os vértices de um triângulo. Qual é a área desse triângulo?',
      figura: {
        desenho: 'vcj-plano',
        titulo: 'O triângulo no plano',
        descricao:
          'Um plano quadriculado com os pontos A em (0, 0), B em (6, 2) e C em (2, 6), ligados formando um triângulo.',
        valores: {
          pontos: [
            [0, 0],
            [6, 2],
            [2, 6],
          ],
          nomes: ['A', 'B', 'C'],
        },
      },
      alternativas: ['16', '20', '32', '36', '24'],
      certa: 0,
      porques: {
        1: 'Fez AB × AC ÷ 2, como se o ângulo em A fosse reto. Ele não é.',
        2: 'Esqueceu a metade: a conta em cruz dá 32, e a área é a metade dela.',
        3: '36 é o quadrado de 6 por 6 em volta do triângulo.',
        4: 'Tirou só dois dos três triângulos de fora.',
      },
      tipos: { 1: 'relacao', 2: 'relacao', 3: 'pergunta', 4: 'casos' },
      comoPensar:
        'Ponha o triângulo num quadrado de 6 por 6, de área 36. Tire os três triângulos de fora: 6 × 2 ÷ 2 = 6, mais 2 × 6 ÷ 2 = 6, mais 4 × 4 ÷ 2 = 8. Sobra 36 − 20 = 16.',
      outroCaminho: {
        rotulo: 'em cruz',
        texto: 'Com A na origem: ½ · |6 · 6 − 2 · 2| = ½ · 32 = 16.',
      },
      eSe: { pergunta: 'E com C em (2, 8)?', resposta: '22: ½ · |6 · 8 − 2 · 2| = 22.' },
    },
    {
      tema: 'O que não muda',
      aula: 22,
      treino: { nivel: 'avancado', jogo: 3, caso: 'argumentacao-em-3#5' },
      pontos: 5,
      enunciado:
        'No quadro estão os números de 1 a 10. A cada passo, apagam-se dois deles, a e b, e escreve-se a + b − 1. Que número sobra no fim?',
      figura: {
        desenho: 'vcj-quadro',
        titulo: 'O quadro e a regra',
        descricao:
          'Um quadro com os números de 1 a 10 e a regra: apaga a e b e escreve a + b − 1. O número que sobra está com um ponto de interrogação.',
        valores: { de: 1, ate: 10, regra: 'apaga a e b, escreve a + b − 1' },
      },
      alternativas: ['55', 'depende da ordem', '46', '45', '64'],
      certa: 2,
      porques: {
        0: 'Esqueceu o −1 de cada passo.',
        1: 'A soma perde 1 a cada passo, qualquer que seja o par: o fim não depende da ordem.',
        3: 'Tirou 10, um por número. São 9 passos.',
        4: 'Somou 1 a cada passo em vez de tirar.',
      },
      tipos: { 0: 'relacao', 1: 'testar', 3: 'casos', 4: 'relacao' },
      comoPensar:
        'Teste com 1, 2 e 3: 1 + 2 − 1 = 2, e ficam 2 e 3; depois 2 + 3 − 1 = 4. A soma era 6 e caiu 1 por passo. De 1 a 10 a soma é 55, e são 9 passos: 55 − 9 = 46.',
      outroCaminho: {
        rotulo: 'pelo que não muda',
        texto:
          'A soma menos a quantidade de números no quadro não muda: 55 − 10 = 45 no começo. No fim, x − 1 = 45, e x = 46.',
      },
      eSe: {
        pergunta: 'E se escrevesse a + b + 1?',
        resposta: '64: a soma ganha 1 em cada um dos 9 passos.',
      },
    },
    {
      tema: 'Máximo de uma receita',
      aula: 38,
      treino: { nivel: 'avancado', jogo: 9, caso: 'funcoes-5#1' },
      pontos: 5,
      enunciado:
        'Um cinema cobra R$ 20 e vende 300 ingressos. O preço pode subir em passos de R$ 0,50. A cada passo, são vendidos 5 ingressos a menos. Cada pessoa gasta R$ 5 em pipoca. Que preço dá a maior receita?',
      figura: {
        desenho: 'vcj-cinema',
        titulo: 'O preço do ingresso',
        descricao:
          'Um ingresso de cinema de R$ 20 e 300 ingressos vendidos. Uma seta: cada R$ 1 a mais, 10 ingressos a menos. O preço da maior receita está com um ponto de interrogação.',
        valores: {
          preco: 'R$ 20',
          vendidos: '300 ingressos',
          regra: '+ R$ 1 → − 10 ingressos',
        },
      },
      alternativas: ['R$ 20', 'R$ 22,50', 'R$ 25', 'R$ 27,50', 'R$ 7.562,50'],
      certa: 1,
      porques: {
        0: 'Não testou: com R$ 21, a receita já sobe de R$ 7.500 para 290 × 26 = R$ 7.540.',
        2: 'R$ 25 seria o melhor preço sem a pipoca. Com ela, perder uma pessoa custa mais.',
        3: 'R$ 27,50 é o que cada pessoa gasta ao todo, com a pipoca. A pergunta é o preço do ingresso.',
        4: 'R$ 7.562,50 é a maior receita, não o preço.',
      },
      tipos: { 0: 'testar', 2: 'relacao', 3: 'pergunta', 4: 'pergunta' },
      comoPensar:
        'Cada pessoa deixa o preço do ingresso e mais R$ 5. R$ 20 → 300 × 25 = 7.500; R$ 25 → 250 × 30 = 7.500. Os dois empatam, e a receita é simétrica: o máximo fica no meio, R$ 22,50.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'Com x reais a mais: R = (25 + x)(300 − 10x) = 10(25 + x)(30 − x). Os zeros são −25 e 30; o vértice fica no meio, x = 2,5: R$ 22,50.',
      },
      eSe: {
        pergunta: 'E se ninguém comprasse pipoca?',
        resposta: 'R$ 25: (20 + x)(300 − 10x) zera em −20 e 30, e o meio é x = 5.',
      },
    },
    {
      tema: 'Recorrência',
      aula: 9,
      treino: { nivel: 'intermediario', jogo: 6, caso: 'mo.visionario.recorrencia.intermediate.4' },
      pontos: 5,
      enunciado:
        'Uma escada tem 8 degraus. A cada passo, sobe-se 1 ou 2 degraus. De quantos jeitos diferentes dá para subir a escada toda?',
      figura: {
        desenho: 'vcj-escada',
        titulo: 'A escada',
        descricao:
          'Uma escada de 8 degraus, numerados de 1 a 8, com uma pessoa embaixo. A regra: 1 ou 2 degraus por passo.',
        valores: { degraus: 8, regra: '1 ou 2 degraus por passo' },
      },
      alternativas: ['21', '256', '5', '34', '55'],
      certa: 3,
      porques: {
        0: 'Parou no 7º degrau: 21 são os jeitos de subir 7.',
        1: 'Escolheu 1 ou 2 em cada degrau. Um passo de 2 pula um degrau: não há escolha em todos.',
        2: 'Contou só quantos passos de 2 (de 0 a 4), sem a ordem deles.',
        4: 'Contou um degrau a mais: 55 são os jeitos de subir 9.',
      },
      tipos: { 0: 'casos', 1: 'relacao', 2: 'casos', 4: 'casos' },
      comoPensar:
        'Comece pequeno: 1 degrau, 1 jeito; 2 degraus, 2; 3 degraus, 3. O último passo sai de um degrau ou de dois abaixo do topo: cada número é a soma dos dois anteriores. 1, 2, 3, 5, 8, 13, 21, 34.',
      outroCaminho: {
        rotulo: 'pelo número de passos de 2',
        texto: 'Com k passos de 2, há 8 − 2k de 1, e C(8 − k, k) ordens: 1 + 7 + 15 + 10 + 1 = 34.',
      },
      eSe: {
        pergunta: 'E com 10 degraus?',
        resposta: '89: 9 degraus dão 21 + 34 = 55, e 10 dão 34 + 55 = 89.',
      },
    },
  ],
}
