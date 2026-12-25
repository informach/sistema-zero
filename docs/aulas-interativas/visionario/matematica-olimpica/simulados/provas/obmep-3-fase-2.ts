import type { ProvaDoVisionario } from './tipos'

/** Os dados do vídeo da questão 5 (dias 0 a 16): seguem o modelo no começo e desaceleram perto de
 * um teto de 500 mil. Servem ao Investigue da correção: comparar a previsão com os dados. */
const DADOS_DO_VIDEO = [
  100, 200, 380, 840, 1500, 3300, 6100, 13000, 23900, 47400, 82500, 149700, 220700, 313600, 379300,
  433800, 464600,
] as const

/**
 * OBMEP 3 · 2ª fase do Visionário (versão 2): 6 questões em itens, da mais fácil à mais difícil.
 * a e b com resposta em número (4 e 6 pontos, corrigidos na hora); c é um argumento ou um limite em
 * três partes com rótulos próprios (no do modelo: o que o modelo prevê, por que deixa de valer, o que
 * eu mudaria), escrito, desenhado ou falado (10 pontos, revisado com os critérios). A questão 5
 * é a do protótipo (o vídeo que dobra), com os dados do vídeo no Investigue.
 */
export const OBMEP_3_FASE_2: ProvaDoVisionario = {
  arquivo: 'obmep-3-fase-2',
  titulo: 'OBMEP 3 · 2ª fase',
  pausas: [2, 4],
  questoes: [
    {
      tipo: 'itens',
      tema: 'Juros simples e compostos',
      aula: 7,
      treino: { nivel: 'avancado', jogo: 10, caso: 'recorrencias-5#1' },
      enunciado:
        'Uma dívida começa em 1.000 reais. Plano A, juros simples: mais 120 reais por mês. Plano B, juros compostos: mais 10% da dívida anterior.',
      figura: {
        desenho: 'vf2-juros',
        titulo: 'Os dois planos, mês a mês',
        descricao:
          'Duas fileiras de cartões, uma por plano. Plano A, juros simples: 1.000 reais no mês 0, uma seta com mais 120 e 1.120 no mês 1. Plano B, juros compostos: 1.000 no mês 0, uma seta com mais 10% e 1.100 no mês 1. O mês 2 dos dois planos está em branco, com um ponto de interrogação.',
        valores: { inicial: '1000', acrescimo: 120, taxa: 10, moeda: 'reais' },
      },
      itens: [
        {
          pergunta: 'No plano B, quanto é a dívida no mês 2?',
          resposta: 1210,
          unidade: 'reais',
          erros: [
            {
              valor: 1200,
              porque:
                'Somou 100 reais nos dois meses, como nos juros simples. No mês 2, os 10% são de 1.100, a dívida do mês anterior: 110 reais.',
              tipo: 'relacao',
            },
            {
              valor: 210,
              porque: 'Esses são os juros dos dois meses. A pergunta é quanto é a dívida.',
              tipo: 'pergunta',
            },
            {
              valor: 1240,
              porque: 'Essa é a dívida do plano A no mês 2. A pergunta é sobre o plano B.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Siga mês a mês. Mês 1: 10% de 1.000 são 100, e a dívida vai a 1.100. Mês 2: 10% de 1.100 são 110, e a dívida vai a 1.210 reais. Os juros cresceram porque incidem também sobre os 100 do mês 1.',
          outroCaminho: {
            rotulo: 'pelo fator',
            texto:
              'Somar 10% é multiplicar por 1,1. Dois meses: 1.000 × 1,1 × 1,1 = 1.000 × 1,21 = 1.210 reais.',
          },
        },
        {
          pergunta: 'Em que mês a dívida do plano B passa a ser maior que a do plano A?',
          resposta: 5,
          unidade: '(o número do mês)',
          erros: [
            {
              valor: 3,
              porque:
                'No mês 3, o que o plano B soma (121 reais) passa os 120 do A. Mas a dívida B ainda é menor: 1.331 contra 1.360. Ela só passa a A no mês 5.',
              tipo: 'relacao',
            },
            {
              valor: 1,
              porque:
                'Faltou testar: no mês 1, o plano B soma 100 reais e o A, 120. Os juros compostos começam atrás.',
              tipo: 'testar',
            },
            {
              valor: 1610,
              porque:
                'Essa é a dívida do plano B no mês 5 (1.610,51 reais). A pergunta é em que mês ela passa a do A.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Faça a tabela. Plano A: 1.120, 1.240, 1.360, 1.480, 1.600. Plano B (arredondando): 1.100, 1.210, 1.331, 1.464, 1.611. Nos meses 1 a 4, A é maior; no mês 5, B tem 1.610,51 e A, 1.600. É o mês 5.',
          outroCaminho: {
            rotulo: 'pela diferença',
            texto:
              'Acompanhe A − B: 20, 30, 29, 16 e, no mês 5, −10,51. O que B soma por mês passa os 120 de A no mês 3, mas B ainda leva dois meses para tirar o atraso.',
          },
        },
        {
          pergunta:
            'Regra dos 70: a x% ao mês, a dívida dobra em cerca de 70 ÷ x meses. Vale sempre?',
          partes: [
            {
              rotulo: 'O que eu afirmo',
              dica: 'A regra vale para qualquer taxa? Diga com que taxas ela acerta e com quais erra.',
            },
            {
              rotulo: 'Um caso que a contraria',
              dica: 'Uma taxa em que a regra erra, com a conta da dívida mês a mês.',
            },
            {
              rotulo: 'Onde ela acerta',
              dica: 'Uma taxa em que a regra funciona, conferida com a conta.',
            },
          ],
          investigue: {
            kind: 'compound-doubling',
            label: 'taxa ao mês (%)',
            min: 1,
            max: 100,
            value: 10,
            params: {},
          },
          respostaModelo: {
            afirmacao:
              'Não vale para qualquer taxa. A regra dos 70 acerta bem com taxas pequenas e erra muito com taxas grandes.',
            porque:
              'A 70% ao mês, a regra diz que a dívida dobra em 70 ÷ 70 = 1 mês. Mas 1.000 reais viram 1.700 no 1º mês: não dobrou. Só passa do dobro no 2º mês, com 2.890. A regra é uma aproximação feita para taxas pequenas; com taxas grandes, a dívida cresce aos saltos, um por mês, e 70 ÷ x deixa de acompanhar.',
            conferi:
              'A 10% ao mês, a regra dá 7 meses, e a conta dá 1.949 reais no mês 7 e 2.144 no mês 8: dobra entre os dois, perto de 7. A 1% ao mês, dá 70 meses, e 1,01 elevado a 70 é cerca de 2,007: quase exato.',
          },
          rubrica: {
            dez: 'Responde que não vale para qualquer taxa, dá um contraexemplo com conta (uma taxa grande, como 70% ou 100%) e confere que a regra acerta numa taxa pequena (10% ou 1%).',
            seis: 'Dá um contraexemplo com conta, mas não mostra onde a regra serve; ou diz que ela só serve para taxas pequenas sem calcular nenhum caso em que falha.',
            dois: 'Só diz que não vale (ou que "é aproximada"), sem nenhuma taxa calculada.',
            zero: 'Em branco, ou afirma que vale para qualquer taxa.',
          },
          outroCaminho: {
            rotulo: 'com logaritmo',
            texto:
              'Dobrar pede (1 + x/100)ⁿ = 2, ou n = log 2 ÷ log(1 + x/100). A 10%: 0,301 ÷ 0,041 ≈ 7,3 meses, e a regra diz 7. A 70%: 0,301 ÷ 0,230 ≈ 1,3 mês, e a regra diz 1. Só para x pequeno log(1 + x/100) fica perto de 0,0043 × x, e a conta vira cerca de 70 ÷ x.',
          },
          comparar: {
            respostas: [
              'Vale. Testei a 10%: a regra diz 7 meses, e no mês 7 a dívida é 1.949, quase o dobro. A 5%: diz 14 meses, e 1,05 elevado a 14 dá cerca de 1,98. Funciona.',
              'Não vale para qualquer taxa. A 100% ao mês, a regra diz 0,7 mês, mas a dívida só dobra no fim do 1º mês. A 10%, ela serve: diz 7 meses, e a dívida dobra entre o mês 7 e o 8.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: responde, dá um caso que contraria a regra, com conta, e confere onde ela serve. A 1 só testou taxas pequenas e concluiu que vale sempre: falta o critério 2, procurar um caso que contrarie a regra.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se, no plano A, a dívida subisse 150 reais por mês?',
        resposta:
          'O plano B passaria o A só no mês 9: 2.357,95 contra 2.350 (no mês 8, 2.143,59 contra 2.200). Um acréscimo fixo maior só adia: o fator sempre acaba passando a soma fixa.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Caminhos numa grade',
      aula: 12,
      treino: { nivel: 'avancado', jogo: 17, caso: 'mo.visionario.caminhos.advanced.3' },
      enunciado:
        'Um robô vai de A a B só para a direita ou para cima. A grade tem 4 quarteirões por 3; o cruzamento P está fechado.',
      figura: {
        desenho: 'vf2-grade',
        titulo: 'A grade de ruas, de A até B',
        descricao:
          'Uma grade de ruas com 4 quarteirões na largura e 3 na altura. A fica no canto de baixo, à esquerda; B, no canto de cima, à direita. O cruzamento P, a 2 quarteirões à direita de A e 1 acima, tem um X: está fechado. Ao lado, setas para a direita e para cima.',
        valores: { largura: 4, altura: 3, fechado: [2, 1] },
      },
      itens: [
        {
          pergunta: 'Se P estivesse aberto, quantos caminhos haveria de A a B?',
          resposta: 35,
          unidade: 'caminhos',
          erros: [
            {
              valor: 12,
              porque:
                'Multiplicou 4 × 3, como se contasse quarteirões. Os caminhos são as ordens possíveis dos 7 passos.',
              tipo: 'relacao',
            },
            {
              valor: 7,
              porque:
                'Esse é o número de passos de cada caminho (4 + 3). A pergunta é quantos caminhos há.',
              tipo: 'pergunta',
            },
            {
              valor: 128,
              porque:
                'Contou 2 escolhas em cada um dos 7 passos, 2⁷. Mas todo caminho tem exatamente 4 passos para a direita e 3 para cima.',
              tipo: 'casos',
            },
          ],
          comoPensar:
            'Em cada cruzamento, escreva quantos caminhos chegam até ele: a soma do que chega pela esquerda com o que chega por baixo. De baixo para cima, as linhas ficam 1, 1, 1, 1, 1; 1, 2, 3, 4, 5; 1, 3, 6, 10, 15; e 1, 4, 10, 20, 35. Em B, 35.',
        },
        {
          pergunta: 'Com P fechado, quantos caminhos há de A a B?',
          resposta: 17,
          unidade: 'caminhos',
          erros: [
            {
              valor: 18,
              porque:
                'Esses são os caminhos que passam por P. A pergunta é os que não passam: 35 − 18.',
              tipo: 'pergunta',
            },
            {
              valor: 26,
              porque:
                'Tirou 3 + 6 = 9. Cada um dos 3 caminhos até P continua por qualquer um dos 6 até B: passam por P 3 × 6 = 18.',
              tipo: 'relacao',
            },
            {
              valor: 34,
              porque:
                'Tirou um caminho só. Por P passam muitos caminhos: 3 até P, cada um seguido de 6 até B.',
              tipo: 'casos',
            },
          ],
          comoPensar:
            'Conte os que passam por P e tire do total. De A até P (2 para a direita, 1 para cima): 3 caminhos. De P até B (2 e 2): 6. Cada um dos 3 se emenda em cada um dos 6: 18 passam por P. Sem P: 35 − 18 = 17.',
          outroCaminho: {
            rotulo: 'com 0 em P',
            texto:
              'Refaça a tabela das somas pondo 0 no P: nada passa por ali. As linhas ficam 1, 1, 1, 1, 1; 1, 2, 0, 1, 2; 1, 3, 3, 4, 6; e 1, 4, 7, 11, 17. Em B, 17.',
          },
        },
        {
          pergunta:
            'Numa grade de m por n quarteirões, quantos caminhos há de A a B? Explique por quê.',
          partes: [
            {
              rotulo: 'A minha conta',
              dica: 'A regra para m por n quarteirões, em palavras ou em símbolos.',
            },
            {
              rotulo: 'Por que ela vale',
              dica: 'O que todo caminho tem em comum? Mostre como cada caminho vira uma escolha, sem contar nenhum duas vezes.',
            },
            {
              rotulo: 'Como conferi',
              dica: 'Teste numa grade pequena, desenhando os caminhos, e na grade 4 por 3 do item a.',
            },
          ],
          respostaModelo: {
            afirmacao:
              'Há tantos caminhos quanto jeitos de escolher, entre os m + n passos, quais n são para cima: C(m + n, n) = (m + n)! ÷ (m! × n!).',
            porque:
              'Todo caminho tem exatamente m passos para a direita (D) e n para cima (C), m + n ao todo, numa certa ordem. Escolhidos os lugares dos n passos C, o caminho está decidido; e caminhos diferentes têm esses lugares diferentes. Então contar caminhos é contar essas escolhas.',
            conferi:
              'Na grade 2 por 1 desenhei 3 caminhos (DDC, DCD, CDD), e C(3, 1) = 3. Na 4 por 3: C(7, 3) = 7 × 6 × 5 ÷ (3 × 2 × 1) = 35, como no item a.',
          },
          rubrica: {
            dez: 'Dá a regra (escolher os n passos para cima entre os m + n, em símbolos ou em palavras), explica por que cada caminho corresponde a uma única escolha e confere numa grade pequena e com os 35 do item a.',
            seis: 'Dá a regra certa e confere com casos, sem explicar por que ela conta cada caminho uma vez; ou explica a ideia dos passos sem chegar a uma conta.',
            dois: 'Só lista caminhos de grades pequenas, sem regra; ou dá uma regra que falha, como m × n.',
            zero: 'Em branco, ou uma regra sem relação com os caminhos.',
          },
          outroCaminho: {
            rotulo: 'pela soma dos vizinhos',
            texto:
              'Em cada cruzamento, os caminhos que chegam são a soma dos que chegam ao vizinho da esquerda e ao de baixo, e as bordas têm 1. Os números formam o triângulo de Pascal: no canto m por n aparece C(m + n, n).',
          },
          comparar: {
            respostas: [
              'São C(m + n, n) caminhos. Testei: na 4 por 3 dá 35, e na 2 por 2 dá 6, como desenhei.',
              'Todo caminho tem m passos D e n passos C. Escolher onde ficam os n passos C decide o caminho, então são C(m + n, n). Conferi: na 2 por 2, C(4, 2) = 6, e desenhei os 6.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: dá a regra, explica por que cada caminho é uma escolha dos lugares dos passos C e confere desenhando. A 1 tem a regra e confere, mas não diz por que ela vale: falta o critério 2.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se o cruzamento fechado ficasse logo acima de A, em vez de P?',
        resposta:
          'Sobrariam 20 caminhos. Passam por ali 1 × 15 = 15 (dele até B são 4 passos D e 2 C, C(6, 2) = 15), e 35 − 15 = 20. Confere: os 20 que sobram começam com um passo para a direita, C(6, 3) = 20.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Polígonos que cobrem o piso',
      aula: 14,
      treino: { nivel: 'intermediario', jogo: 27, caso: 'mo.visionario.angulos.intermediate.3' },
      enunciado:
        'Um piso é coberto por peças com forma de polígonos regulares, sem buracos nem sobreposições. Em cada canto, os ângulos das peças que se encontram somam 360°.',
      figura: {
        desenho: 'vf2-ladrilhos',
        titulo: 'Um canto de quadrados e duas peças soltas',
        descricao:
          'À esquerda, quatro quadrados se encontram num canto, marcado com um ponto. No meio, um hexágono regular solto, com um ângulo marcado com um ponto de interrogação. À direita, um pentágono regular solto, também com um ângulo marcado com um ponto de interrogação.',
        valores: { pecas: ['quadrados num canto', 'hexágono regular', 'pentágono regular'] },
      },
      itens: [
        {
          pergunta: 'Quanto mede cada ângulo interno de um hexágono regular?',
          resposta: 120,
          unidade: 'graus',
          erros: [
            {
              valor: 60,
              porque:
                'Esse é o ângulo de cada triângulo no centro do hexágono. No canto, o ângulo interno junta dois deles: 60° + 60°.',
              tipo: 'relacao',
            },
            {
              valor: 720,
              porque: 'Essa é a soma dos 6 ângulos internos. A pergunta é cada um: 720 ÷ 6.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Ligue o centro aos 6 cantos: o hexágono vira 6 triângulos equiláteros, com ângulos de 60°. Em cada canto do hexágono encontram-se dois deles: 60° + 60° = 120°.',
          outroCaminho: {
            rotulo: 'pela soma dos ângulos',
            texto:
              'As diagonais que saem de um canto cortam o hexágono em 4 triângulos: 4 × 180° = 720°. Divididos pelos 6 cantos, 120° cada.',
          },
        },
        {
          pergunta:
            'Noutro piso, cada canto junta um quadrado e dois polígonos regulares iguais. Quantos lados tem cada um?',
          resposta: 8,
          unidade: 'lados',
          erros: [
            {
              valor: 135,
              porque:
                'Esse é o ângulo de cada polígono. A pergunta é quantos lados ele tem: o polígono regular de 135° é o octógono.',
              tipo: 'pergunta',
            },
            {
              valor: 6,
              porque:
                'Faltou testar: com hexágonos, o canto teria 90° + 120° + 120° = 330°, e sobraria um buraco de 30°.',
              tipo: 'testar',
            },
          ],
          comoPensar:
            'O quadrado leva 90° do canto; sobram 270° para os dois iguais, 135° cada. Teste os polígonos regulares: triângulo 60°, quadrado 90°, pentágono 108°, hexágono 120°, heptágono cerca de 128,6°, octógono 135°. São octógonos: 8 lados.',
          outroCaminho: {
            rotulo: 'pelo ângulo de fora',
            texto:
              'Num polígono regular, o que falta ao ângulo interno para 180° é 360° dividido pelo número de lados. Aqui, 180° − 135° = 45°, e 360 ÷ 45 = 8 lados.',
          },
        },
        {
          pergunta: 'Por que não dá para cobrir um piso só com pentágonos regulares?',
          partes: [
            {
              rotulo: 'O que eu afirmo',
              dica: 'O que acontece quando pentágonos regulares se juntam num canto.',
            },
            {
              rotulo: 'Por quê',
              dica: 'De onde vem o ângulo do pentágono e por que nenhum número de peças fecha o canto.',
            },
            {
              rotulo: 'Como conferi',
              dica: 'Compare com um polígono que ladrilha, com a conta dos ângulos.',
            },
          ],
          respostaModelo: {
            afirmacao:
              'Pentágonos regulares iguais nunca fecham um canto: ou deixam um buraco, ou se sobrepõem.',
            porque:
              'O pentágono se divide em 3 triângulos: 3 × 180° = 540°, e cada ângulo mede 540° ÷ 5 = 108°. Num canto, os ângulos têm de somar exatamente 360°. Três pentágonos somam 324° e deixam um buraco de 36°; quatro somam 432° e se sobrepõem. Como 360 não é múltiplo de 108, nenhum número de pentágonos serve. Mesmo se um canto caísse no meio do lado de outra peça, sobrariam 180°, e 180 também não é múltiplo de 108.',
            conferi:
              'Conferi com os que ladrilham: o triângulo tem 60° e 6 × 60° = 360°; o quadrado, 90° e 4 × 90° = 360°; o hexágono, 120° e 3 × 120° = 360°. Os três têm um ângulo que divide 360; o pentágono, não.',
          },
          rubrica: {
            dez: 'Justifica os 108° do pentágono, mostra que 3 peças deixam buraco e 4 se sobrepõem (360 não é múltiplo de 108) e confere com um polígono que ladrilha.',
            seis: 'Mostra que 3 pentágonos dão 324° e 4 dão 432° sem justificar os 108°; ou justifica os 108° e só diz que "não fecha", sem testar 3 e 4 peças.',
            dois: 'Só diz que "os ângulos não encaixam", ou mostra um desenho sem conta.',
            zero: 'Em branco, ou afirma que os pentágonos regulares ladrilham.',
          },
          outroCaminho: {
            rotulo: 'por todos os polígonos',
            texto:
              'Os ângulos dos polígonos regulares crescem com o número de lados: 60°, 90°, 108°, 120°, cerca de 128,6°, 135°… e ficam abaixo de 180°. Para ladrilhar sozinho, o ângulo tem de dividir 360°: só 60°, 90° e 120°, porque acima de 120° caberiam mais de 2 e menos de 3 peças. O 108° fica entre 90° e 120° e não divide 360.',
          },
          comparar: {
            respostas: [
              'Cada ângulo do pentágono regular mede 540° ÷ 5 = 108°. Três somam 324° e deixam um buraco; quatro somam 432° e se sobrepõem. Então o pentágono não ladrilha.',
              'O pentágono se divide em 3 triângulos: 540° ÷ 5 = 108° por ângulo. Num canto precisa dar 360°, mas 3 dão 324° e 4 dão 432°: não ladrilha. Conferi com o hexágono: 3 × 120° = 360°, e ele ladrilha.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: afirma, explica de onde vêm os 108° e por que nenhum número de peças fecha 360°, e confere com o hexágono. A 1 tem a afirmação e o porquê, mas não confere com um polígono que ladrilha: falta o critério 3.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se o piso fosse só de octógonos regulares?',
        resposta:
          'Não ladrilharia: 2 × 135° = 270° deixa buraco e 3 × 135° = 405° se sobrepõe. Por isso o piso do item b precisa dos quadrados: 135° + 135° + 90° = 360°.',
      },
    },
    {
      tipo: 'itens',
      tema: 'O que a média esconde',
      aula: 28,
      treino: { nivel: 'intermediario', jogo: 21, caso: 'mo.visionario.conjuntos.intermediate.1' },
      enunciado:
        'Duas turmas de 8 alunos fizeram a mesma prova, com notas de 0 a 10. A figura mostra a nota de cada aluno.',
      figura: {
        desenho: 'vf2-turmas',
        titulo: 'As notas das duas turmas',
        descricao:
          'Dois gráficos de pontos, cada um com as notas de 0 a 10, e um ponto por aluno. Turma A: duas notas 6, quatro notas 7 e duas notas 8. Turma B: três notas 3, três notas 9 e duas notas 10.',
        valores: { turmaA: [6, 6, 7, 7, 7, 7, 8, 8], turmaB: [3, 3, 3, 9, 9, 9, 10, 10] },
      },
      itens: [
        {
          pergunta: 'Qual é a média das notas da turma B?',
          resposta: 7,
          erros: [
            {
              valor: 56,
              porque: 'Essa é a soma das notas. A média divide a soma pelos 8 alunos.',
              tipo: 'pergunta',
            },
            {
              valor: 9,
              porque:
                '9 é a nota do meio, com as notas em ordem (a mediana). A média soma tudo e divide por 8: 56 ÷ 8.',
              tipo: 'relacao',
            },
            {
              valor: 8,
              porque:
                'Dividiu 56 por 7: contou um aluno a menos. A turma tem 8 pontos no gráfico: 56 ÷ 8 = 7.',
              tipo: 'casos',
            },
          ],
          comoPensar:
            'Some as notas pelo gráfico: três 3 dão 9, três 9 dão 27 e dois 10 dão 20. Total: 9 + 27 + 20 = 56. Média: 56 ÷ 8 = 7.',
          outroCaminho: {
            rotulo: 'pelo equilíbrio',
            texto:
              'Teste o 7: os três 3 ficam 12 pontos abaixo (3 × 4); os três 9 e os dois 10 ficam 6 + 6 = 12 acima. Abaixo e acima se equilibram, então a média é 7.',
          },
        },
        {
          pergunta: 'Na turma B, em média, a quantos pontos cada nota fica da média da turma?',
          resposta: 3,
          unidade: 'pontos',
          erros: [
            {
              valor: 0,
              porque:
                'Somou as diferenças com sinal: as de cima (+2, +2, +2, +3, +3) cancelam as de baixo (−4, −4, −4). Distância não tem sinal.',
              tipo: 'relacao',
            },
            {
              valor: 24,
              porque: 'Essa é a soma das distâncias. Falta dividir pelos 8 alunos.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'A média da turma B é 7. As três notas 3 ficam a 4 pontos dela; as três 9, a 2; as duas 10, a 3. Somam 12 + 6 + 6 = 24. Em média: 24 ÷ 8 = 3 pontos.',
          outroCaminho: {
            rotulo: 'comparando com a turma A',
            texto:
              'Na turma A, as distâncias à média 7 somam 1 + 1 + 0 + 0 + 0 + 0 + 1 + 1 = 4: em média, meio ponto. As médias são iguais, mas as notas da B ficam 6 vezes mais longe.',
          },
        },
        {
          pergunta:
            'A média basta para comparar as duas turmas? Explique o que ela mostra e o que esconde.',
          partes: [
            {
              rotulo: 'O que a média mostra',
              dica: 'O que as duas turmas têm de igual, com os números.',
            },
            {
              rotulo: 'O que ela esconde',
              dica: 'O que a figura mostra e a média não. Use as notas das duas turmas.',
            },
            {
              rotulo: 'O que eu usaria junto',
              dica: 'Uma medida ou um gráfico que mostre a diferença, com os valores das duas turmas.',
            },
          ],
          respostaModelo: {
            afirmacao:
              'Não basta. A média mostra só que as duas turmas somaram o mesmo: 56 pontos em 8 alunos, média 7 nas duas.',
            porque:
              'Ela esconde como as notas se espalham. Na turma A, todos ficaram entre 6 e 8. Na B, três alunos tiraram 3 e os outros cinco, 9 ou 10: os 12 pontos que faltam aos três 3 se compensam com os 12 que sobram nas notas altas. Só pela média, não se veem os três alunos com dificuldade.',
            conferi:
              'Junto da média, eu usaria uma medida de espalhamento: a amplitude (8 − 6 = 2 na A, 10 − 3 = 7 na B) ou a distância média à média (meio ponto na A, 3 na B). E mostraria o gráfico de pontos.',
          },
          rubrica: {
            dez: 'Responde que não, explica que a média esconde o espalhamento (notas baixas e altas se compensam), usa as notas das turmas e propõe uma medida para usar junto (amplitude, distância média, gráfico).',
            seis: 'Mostra que as notas da B são mais espalhadas sem dizer o que a média esconde; ou explica a ideia sem usar as notas nem propor outra medida.',
            dois: 'Só diz que "as notas são diferentes", sem números nem motivo.',
            zero: 'Em branco, ou diz que a média basta.',
          },
          outroCaminho: {
            rotulo: 'com um contraexemplo',
            texto:
              'Basta um exemplo: as notas 7, 7, 7, 7 e as notas 4, 4, 10, 10 têm média 7. Na primeira turma, ninguém ficou abaixo de 7; na segunda, metade tirou 4. A mesma média, situações diferentes.',
          },
          comparar: {
            respostas: [
              'Não basta. A média esconde o espalhamento: na turma B, as notas 3 se compensam com os 9 e 10, enquanto na A todas ficaram perto de 7.',
              'Não basta. A média esconde como as notas se espalham: na B, os três 3 se compensam com os 9 e 10. Eu usaria também a amplitude: 2 na A e 7 na B.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: responde, explica o que a média esconde e propõe uma medida para usar junto, com os números das turmas. A 1 explica bem, mas não diz o que usar além da média: falta o critério 3.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se um aluno da turma B que tirou 3 refizesse a prova e tirasse 7?',
        resposta:
          'A soma iria a 56 − 3 + 7 = 60, e a média, a 60 ÷ 8 = 7,5. A amplitude não mudaria: ainda há notas 3 e 10. Cada medida enxerga uma parte.',
      },
    },
    {
      tipo: 'itens',
      tema: 'Quando o modelo deixa de valer',
      aula: 9,
      treino: { nivel: 'avancado', jogo: 10, caso: 'recorrencias-5#8' },
      enunciado:
        'Um vídeo teve 100 visualizações no dia 0. Um modelo diz que as visualizações dobram a cada dia.',
      figura: {
        desenho: 'vf2-video',
        titulo: 'As visualizações pelo modelo',
        descricao:
          'Colunas das visualizações nos dias 0, 1 e 2: 100, 200 e 400. A coluna do dia 3 está em branco, tracejada, com um ponto de interrogação. Embaixo, a legenda: pelo modelo, cada dia dobra.',
        valores: { inicio: 100, dias: 3 },
      },
      itens: [
        {
          pergunta: 'Pelo modelo, quantas visualizações o vídeo terá no dia 3?',
          resposta: 800,
          unidade: 'visualizações',
          erros: [
            {
              valor: 400,
              porque:
                'Parou no dia 2: contou o dia 0 como uma dobra. Do dia 0 ao dia 3 são 3 dobras: 200, 400, 800.',
              tipo: 'casos',
            },
            {
              valor: 600,
              porque:
                'Fez 100 × 2 × 3, somando dobros. Dobrar 3 vezes é multiplicar por 2 × 2 × 2 = 8.',
              tipo: 'relacao',
            },
          ],
          comoPensar:
            'Siga a figura: cada dia é o dobro do anterior. Dia 1: 200; dia 2: 400; dia 3: 800.',
        },
        {
          pergunta: 'Pelo modelo, em que dia o vídeo passa de 100.000 visualizações?',
          resposta: 10,
          unidade: '(o número do dia)',
          erros: [
            {
              valor: 17,
              porque:
                'Procurou 2ⁿ acima de 100.000 e esqueceu que o vídeo começa com 100. Basta 2ⁿ passar de 1.000.',
              tipo: 'relacao',
            },
            {
              valor: 1000,
              porque:
                'Esse é quantas vezes o número precisa crescer: 100.000 ÷ 100. A pergunta é em que dia isso acontece.',
              tipo: 'pergunta',
            },
            {
              valor: 11,
              porque:
                'Contou o dia 0 como o dia 1. Na tabela, 102.400 aparece no dia 10, e no dia 9 são 51.200.',
              tipo: 'casos',
            },
          ],
          comoPensar:
            'Continue a tabela: dia 4, 1.600; 5, 3.200; 6, 6.400; 7, 12.800; 8, 25.600; 9, 51.200; 10, 102.400. Passa de 100.000 no dia 10.',
          outroCaminho: {
            rotulo: 'por potências de 2',
            texto:
              '100 × 2ⁿ passa de 100.000 quando 2ⁿ passa de 1.000. Como 2⁹ = 512 e 2¹⁰ = 1.024, é o dia 10.',
          },
        },
        {
          pergunta:
            'Em que dia o modelo passa de 200 milhões? Faz sentido? No dia 12, previa 409.600, e o vídeo teve 220.700. Onde ele falha?',
          partes: [
            {
              rotulo: 'O que o modelo prevê',
              dica: 'Ex.: pelo modelo, passa de 200 milhões (a população do Brasil) no dia …',
            },
            {
              rotulo: 'Por que deixa de valer',
              dica: 'O que o modelo esquece sobre a situação real.',
            },
            {
              rotulo: 'O que eu mudaria',
              dica: 'Um teto, um crescimento que desacelera, um dado a conferir…',
            },
          ],
          investigue: {
            kind: 'model-vs-data',
            label: 'dia',
            min: 0,
            max: 24,
            value: 12,
            params: { start: 100, factor: 2, cap: 500000, data: DADOS_DO_VIDEO },
          },
          respostaModelo: {
            afirmacao:
              'Pelo modelo, o vídeo passa de 200 milhões no dia 21: 100 × 2²¹ = 209.715.200, cerca de 210 milhões. No dia 20 seriam 104.857.600.',
            porque:
              'Não faz sentido. O vídeo não tem como ser visto mais vezes do que há pessoas para ver, e quem já viu deixa de trazer gente nova: o crescimento desacelera. No dia 12, o vídeo teve 220.700, pouco mais da metade dos 409.600 do modelo.',
            conferi:
              'Eu poria um teto: um modelo que começa dobrando e fica cada vez mais lento perto de um limite, como 500 mil. E conferiria a previsão com os dados do vídeo, dia a dia, ajustando o teto.',
          },
          rubrica: {
            dez: 'Chega ao dia 21, explica por que o modelo deixa de valer (o público é limitado; o crescimento desacelera) e propõe um ajuste.',
            seis: 'Chega ao dia 21 e diz que não faz sentido sem explicar o limite; ou explica o limite sem a conta.',
            dois: 'Só diz que não faz sentido, sem conta nem motivo.',
            zero: 'Em branco, ou aceita o modelo como está.',
          },
          outroCaminho: {
            rotulo: 'com logaritmo',
            texto:
              '100 × 2ⁿ > 200.000.000 pede 2ⁿ > 2.000.000, ou seja, n > log₂ 2.000.000 ≈ 20,9: o dia 21.',
          },
          comparar: {
            respostas: [
              'Dia 21: 2²¹ passa de 2 milhões. Não faz sentido, porque é muita gente.',
              'Dia 21. Não faz sentido: quem já viu não traz gente nova sem fim, e o público tem tamanho. Eu poria um teto, com o crescimento ficando mais lento.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: diz o que o modelo prevê, explica por que ele deixa de valer e propõe um ajuste. A 1 faz a conta, mas "é muita gente" não explica o limite, e ela não muda nada no modelo: faltam os critérios 2 e 3.',
          },
        },
      ],
      eSe: {
        pergunta: 'E se o modelo dissesse que as visualizações triplicam a cada dia?',
        resposta:
          'Passaria de 200 milhões já no dia 14: 100 × 3¹⁴ ≈ 478 milhões (no dia 13, cerca de 159 milhões). Com um fator maior, o absurdo chega mais cedo.',
      },
    },
    {
      tipo: 'itens',
      tema: 'O que não muda nas jogadas',
      aula: 23,
      treino: { nivel: 'avancado', jogo: 3, caso: 'laboratorio.l10.invariantes#1' },
      enunciado:
        'Uma fila de moedas começa com todas em cara. Cada jogada vira 3 moedas seguidas da fila.',
      figura: {
        desenho: 'vf2-moedas',
        titulo: 'A fila no começo e uma jogada',
        descricao:
          'Em cima, 5 moedas em fila, todas em cara (azuis). Uma chave marca 3 moedas seguidas, da 2ª à 4ª: uma jogada. Embaixo, a mesma fila depois dessa jogada: a 1ª e a 5ª em cara, da 2ª à 4ª em coroa (brancas). Uma legenda mostra a cara azul e a coroa branca.',
        valores: { moedas: 5, bloco: [2, 4] },
      },
      itens: [
        {
          pergunta: 'Com 5 moedas, depois de 2 jogadas, qual é o maior número possível de coroas?',
          resposta: 4,
          unidade: 'coroas',
          erros: [
            {
              valor: 6,
              porque:
                'Somou 3 + 3. Mas só há 5 moedas, e dois blocos de 3 numa fila de 5 sempre se cruzam.',
              tipo: 'relacao',
            },
            {
              valor: 5,
              porque:
                'Faltou testar: dois blocos de 3 numa fila de 5 se cruzam, e a moeda do cruzamento vira duas vezes e volta para cara.',
              tipo: 'testar',
            },
          ],
          comoPensar:
            'Em 5 moedas, os blocos de 3 são 1–3, 2–4 e 3–5. Dois blocos sempre se cruzam, e a moeda do cruzamento volta para cara. O melhor é cruzar numa moeda só: 1–3 e depois 3–5 deixam coroa nas moedas 1, 2, 4 e 5. São 4.',
        },
        {
          pergunta:
            'Com 6 moedas, jogando à vontade, quantas filas diferentes de caras e coroas dá para obter, contando a do começo?',
          resposta: 16,
          unidade: 'filas',
          erros: [
            {
              valor: 64,
              porque:
                'Contou todas as filas de 6 moedas, 2⁶. Mas nem todas se alcançam com blocos de 3 seguidas.',
              tipo: 'casos',
            },
            {
              valor: 15,
              porque: 'Esqueceu a fila do começo, que a pergunta manda contar.',
              tipo: 'casos',
            },
            {
              valor: 4,
              porque:
                'Esses são os lugares do bloco (1–3, 2–4, 3–5, 4–6). Cada um pode ser usado ou não: as combinações é que dão as filas.',
              tipo: 'pergunta',
            },
          ],
          comoPensar:
            'Virar o mesmo bloco duas vezes desfaz, e a ordem das jogadas não muda o resultado. Então a fila só depende de quais dos 4 blocos (1–3, 2–4, 3–5, 4–6) foram usados: 2 × 2 × 2 × 2 = 16 escolhas. E escolhas diferentes dão filas diferentes: da esquerda para a direita, a moeda 1 diz se 1–3 foi usado, a 2 diz se 2–4 foi, e assim por diante.',
        },
        {
          pergunta:
            'Debinha diz: “com um número ímpar de moedas, sempre dá para deixar todas em coroa”. Ela tem razão? Diga o que não muda nas jogadas.',
          partes: [
            {
              rotulo: 'O contraexemplo',
              dica: 'Um número ímpar de moedas em que não dá para deixar todas em coroa.',
            },
            {
              rotulo: 'O que não muda',
              dica: 'Algo que nenhuma jogada altera, seja qual for o bloco, e por que isso impede o objetivo.',
            },
            {
              rotulo: 'A minha conjectura',
              dica: 'Com quantas moedas dá? Diga o que você conjectura no lugar da de Debinha e como testou.',
            },
          ],
          respostaModelo: {
            afirmacao:
              'Debinha não tem razão. Com 5 moedas, que é ímpar, não dá para deixar todas em coroa.',
            porque:
              'Pinte as posições com 3 cores, em sequência: vermelho, azul, verde, vermelho, azul… Três moedas seguidas têm sempre uma de cada cor, então cada jogada vira exatamente uma moeda de cada cor. O que não muda: os números de coroas das três cores são sempre todos pares ou todos ímpares (no começo, 0, 0 e 0). Com 5 moedas, todas em coroa dariam 2 vermelhas, 2 azuis e 1 verde: par, par e ímpar. Impossível.',
            conferi:
              'No lugar da de Debinha, conjecturo: dá exatamente quando o número de moedas é múltiplo de 3. Com 3, 6 e 9 dá, virando blocos lado a lado (e 6 é par). Com 7, as cores ficam 3, 2 e 2, e não dá.',
          },
          rubrica: {
            dez: 'Dá um contraexemplo (5 ou 7 moedas), mostra o que não muda (as cores, ou a conta da esquerda para a direita) e por que isso impede, e propõe e testa uma conjectura melhor (múltiplos de 3).',
            seis: 'Dá o contraexemplo só com tentativas, sem mostrar o que não muda; ou mostra o que não muda sem propor uma conjectura melhor.',
            dois: 'Só diz que Debinha está errada, sem caso nem motivo.',
            zero: 'Em branco, ou concorda com Debinha porque testou 3 e 9 moedas.',
          },
          outroCaminho: {
            rotulo: 'da esquerda para a direita',
            texto:
              'Usar um bloco duas vezes desfaz; conta só se ele foi usado ou não. Com 5 moedas: a 1 só vira no bloco 1–3, então ele é usado; a 2 vira em 1–3 e 2–4, então 2–4 não é usado; a 3 vira em 1–3, 2–4 e 3–5, então 3–5 não é usado. Mas a 5 só vira em 3–5: fica em cara.',
          },
          comparar: {
            respostas: [
              'Debinha erra: com 5 moedas não consegui. Tentei vários jeitos e sempre sobra uma em cara. Acho que só dá com 3, 6, 9…',
              'Debinha erra: com 5 não dá. Pintei as posições de 3 cores; cada jogada vira uma de cada cor, então as coroas das três cores ficam todas pares ou todas ímpares. Com 5, seriam 2, 2 e 1. Acho que só dá com múltiplos de 3: testei 6 e 9.',
            ],
            melhor: 1,
            porque:
              'A resposta 2 cumpre os três critérios: dá o contraexemplo, mostra o que não muda e por que isso impede, e testa uma conjectura melhor. A 1 tem o contraexemplo e a conjectura, mas "não consegui" não mostra que é impossível: falta o critério 2, o que não muda.',
          },
        },
      ],
      eSe: {
        pergunta:
          'E se as 5 moedas estivessem numa roda, e cada jogada virasse 3 seguidas da roda?',
        resposta:
          'Aí dá, com 5 jogadas: use cada um dos 5 blocos da roda uma vez. Cada moeda está em 3 blocos, vira 3 vezes e termina em coroa. Na roda, a pintura de 3 cores não fecha a volta (5 não é múltiplo de 3), e o que não mudava deixa de valer.',
      },
    },
  ],
}
