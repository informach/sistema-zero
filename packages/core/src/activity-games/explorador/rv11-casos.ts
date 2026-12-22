import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 11 da revisão de 22/12/2026 (aulas 62 a 68). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os sete protótipos repetiam, com os mesmos números, o caso de outra faixa: a 62 e a 63 o
 * Arquiteto 23 e 28; a 64, a 65, a 67 e a 68 o protótipo do Visionário 24, 25, 33 e 34; a 66 o
 * protótipo do Visionário 26 e, no momento 2, a aula 29 do próprio Realizador. Todos os momentos
 * ganharam números próprios, com a previsão e a situação nova reescritas (casos de adulto: muro,
 * portão, plano de celular, lanchonete, entregas, academia, poupança, obra de estrada, casquinha,
 * brita, doação, sorveteria, salão e auditório). As respostas foram recalculadas pela mecânica e
 * conferidas em `packages/core/tests/aulas-realizador-casos-11.test.ts` (e jogadas no DOM no
 * member-shell). As dicas, os retornos e as previsões apontam o que conferir, sem dizer a resposta.
 * A 67 usa a fila longa (`filaLonga`, acréscimo da revisão em `w3.ts`): 7 e 8 peças, porque de 1 a
 * 6 peças os casos de 6, 5, 4 e 3 já são do protótipo e do Visionário, e 1 ou 2 peças não dão um
 * caso de adulto.
 */
export const CASOS_RV11: CasosDoRealizador = {
  // 62 · Reais, raízes e potências sem regras inventadas (`aula_arq_raiz`). Antes: 144 (lado 12) e
  // 196 (14), os números do Arquiteto 23. Agora: 169 (lado 13, a metade 84,5 como erro) e 225 (15).
  // Situações: o muro de um terreno de 400 m² (20 m) e a barra diagonal de um portão, √40.000 =
  // 200 cm (a raiz da soma não é a soma das raízes).
  62: [
    {
      prompt: 'Monte um quadrado de 169 quadradinhos: toque em + borda, ou arraste o canto.',
      hints: ['O lado é a quantidade de quadradinhos de uma fila. Cresça até o quadrado ter 169.'],
      config: { area: 169, plano: ['Montar 169', 'Ler o lado', 'Raiz principal'] },
      solution: {
        lado: 13,
        registro: [
          {
            certo: 13,
            erros: [
              {
                valor: 84,
                fala: '169 ÷ 2 = 84,5 é a metade, não o lado. Confira: lado × lado tem de dar 169.',
              },
              {
                valor: 85,
                fala: '169 ÷ 2 = 84,5 é a metade, não o lado. Confira: lado × lado tem de dar 169.',
              },
            ],
            outro: 'O lado é quantos quadradinhos tem uma fila. Conte a de cima.',
          },
        ],
        ladoErrado: 'Com lado {n} seriam {n} × {n} = {q}, não 169. Conte a fila de cima.',
        negativa:
          '−13 × −13 também dá 169, mas a raiz principal não é negativa. E um lado não mede −13.',
        realce: [{ lacuna: 0, marca: 'fila' }],
        explanation:
          'Isso! 13 × 13 = 169, e 13 não é negativo: √169 = 13. A raiz é o número não negativo que, ao quadrado, dá o valor.',
      },
      prever: {
        pergunta: 'Um quadrado com 169 quadradinhos. O lado fica perto de qual número?',
        opcoes: ['Perto de 10', 'Perto de 50', 'Perto de 85'],
        certo: 0,
      },
      situacao: {
        contexto: 'Um terreno quadrado tem 400 m². Quantos metros de muro vão em cada lado dele?',
        metodos: [
          {
            t: 'Dividir a área pelos 4 lados: 400 ÷ 4',
            fala: '400 ÷ 4 = 100 trata a área como se fosse o contorno: um lado de 100 m daria 10.000 m².',
          },
          {
            t: 'Achar o número que vezes ele mesmo dá 400',
            fala: 'É a mesma matemática da aula: 20 × 20 = 400. Cada lado tem 20 m.',
          },
          {
            t: 'Medir com a trena do pedreiro',
            fala: 'Faz sentido na obra, mas não responde: com a área dada, a conta já acha o lado.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os 20 m?',
        razoes: [
          { t: '20 × 20 = 400, e um lado não é negativo: a raiz principal é 20.', porque: '' },
          {
            t: '400 termina em 00, e a raiz de todo número assim termina em 0.',
            porque:
              'Regra inventada: 1.000 termina em 00 e não tem raiz inteira: 31 × 31 = 961 e 32 × 32 = 1.024.',
          },
          {
            t: '−20 × −20 também dá 400, então tanto faz o sinal.',
            porque: 'Dá 400, mas um muro não mede −20 m: a raiz principal é a não negativa.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora 225 quadradinhos. Monte o quadrado e leia o lado.',
      hints: ['Cresça o quadrado até 225 e conte os quadradinhos de uma fila.'],
      config: { area: 225, plano: ['Montar 225', 'Ler o lado'] },
      solution: {
        lado: 15,
        registro: [
          {
            certo: 15,
            erros: [
              {
                valor: 25,
                fala: '225 termina em 25, mas 25 × 25 = 625. O lado é uma fila: conte a de cima.',
              },
              {
                valor: 45,
                fala: '225 ÷ 5 = 45: dividir não dá o lado. Confira: lado × lado tem de dar 225.',
              },
            ],
            outro: 'O lado é quantos quadradinhos tem uma fila. Conte a de cima.',
          },
        ],
        ladoErrado: 'Com lado {n} seriam {n} × {n} = {q}, não 225. Conte a fila de cima.',
        realce: [{ lacuna: 0, marca: 'fila' }],
        explanation:
          '√225 = 15: 15 × 15 = 225, exato. A raiz de um quadrado perfeito é um inteiro, e não negativo.',
      },
      prever: {
        pergunta: 'De 169 para 225 quadradinhos. O lado ganha quantas fileiras?',
        opcoes: ['1', '2', '56'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um portão tem 120 cm por 160 cm. A barra diagonal mede √(120² + 160²) = √40.000 cm. Quanto mede a barra?',
        metodos: [
          {
            t: 'Achar o número que ao quadrado dá 40.000',
            fala: 'É a mesma matemática da aula: 200 × 200 = 40.000. A barra mede 200 cm.',
          },
          {
            t: 'Tirar a raiz de cada parte: 120 + 160',
            fala: 'A raiz não se distribui na soma: 280 × 280 = 78.400, e não 40.000.',
          },
          {
            t: 'Usar a barra que sobrou da última obra',
            fala: 'Faz sentido na obra, mas não responde: a conta dá a medida exata antes de cortar.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 200 cm?',
        razoes: [
          {
            t: 'A raiz de uma soma é a soma das raízes.',
            porque: 'Regra inventada: √(36 + 64) = √100 = 10, e não 6 + 8 = 14.',
          },
          {
            t: '40.000 tem 4 zeros, então a raiz é 2 com 2 zeros.',
            porque: 'Contar zeros não basta: 90.000 também tem 4 zeros, e √90.000 = 300.',
          },
          { t: '200 × 200 = 40.000 exato, e uma medida não é negativa.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 63 · Duas condições precisam valer ao mesmo tempo (`aula_arq_sistema`). Antes: 28 e 17 (inteiro
  // 11, reduzido 6) e 34 e 21 (13 e 8), os números do Arquiteto 28. Agora: 74 e 45 (inteiro 29,
  // reduzido 16; 74 ÷ 3 não é inteiro e a tentativa dos preços iguais dá 24 ou 25) e 50 e 31 (19 e
  // 12). Situações: o plano de celular com taxa fixa (4 GB R$ 62, 1 GB R$ 47: o giga R$ 5) e os
  // combos da lanchonete (R$ 34 e R$ 25: o suco R$ 9, o lanche R$ 16).
  63: [
    {
      prompt:
        '2 inteiros e 1 reduzido custam 74; 1 inteiro e 1 reduzido, 45. Leve a 2ª barra até a 1ª.',
      hints: ['Compare as barras: o que a 1ª tem a mais que a 2ª é o que sobra quando a 2ª sai.'],
      config: { inteiro: 29, reduzido: 16 },
      solution: {
        registro: [
          {
            certo: 29,
            erros: [
              {
                valor: 24,
                fala: 'Dividir 74 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              {
                valor: 25,
                fala: 'Dividir 74 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              {
                valor: 37,
                fala: '74 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
              },
              { valor: 45, fala: '45 é a 2ª barra toda: inteiro mais reduzido.' },
              { valor: 74, fala: '74 é a 1ª barra toda. Tire dela a 2ª.' },
            ],
            outro: 'Olhe o que sobrou na 1ª barra quando a 2ª saiu.',
          },
          {
            certo: 16,
            erros: [
              { valor: 45, fala: '45 é o inteiro mais o reduzido juntos. Tire o inteiro.' },
              { valor: 29, fala: '29 é o inteiro. O reduzido é o resto da 2ª barra.' },
              { valor: 74, fala: 'Tire, não some: na 2ª barra, inteiro + reduzido = 45.' },
            ],
            outro: 'Na 2ª barra: inteiro + reduzido = 45. Tire o inteiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 24, marca: 'b1' },
          { lacuna: 0, valor: 25, marca: 'b1' },
          { lacuna: 0, valor: 37, marca: 'b1' },
          { lacuna: 0, valor: 45, marca: 'b2' },
          { lacuna: 0, valor: 74, marca: 'b1' },
          { lacuna: 0, marca: 'sobra' },
          { lacuna: 1, valor: 45, marca: 'b2' },
          { lacuna: 1, valor: 29, marca: 'b2' },
          { lacuna: 1, valor: 74, marca: 'b2' },
          { lacuna: 1, marca: 'b2' },
        ],
        explanation:
          'Isso! Inteiro 29, reduzido 16: 2 × 29 + 16 = 74 e 29 + 16 = 45. O mesmo par vale nas duas condições.',
      },
      prever: {
        pergunta: 'Tirando a 2ª barra da 1ª, o que sobra vale mais ou menos que a 2ª barra?',
        opcoes: ['Mais que a 2ª', 'Menos que a 2ª'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um plano de celular cobra uma taxa fixa mais um valor por giga extra. Com 4 GB extras deu R$ 62; com 1 GB, R$ 47. Quanto custa o giga?',
        metodos: [
          {
            t: 'Dividir R$ 62 pelos 4 gigas',
            fala: '62 ÷ 4 = 15,50 põe a taxa dentro do giga. Com 47 ÷ 1 daria 47: não bate.',
          },
          {
            t: 'Tirar uma conta da outra',
            fala: 'É a mesma matemática da aula: a taxa some, e 3 GB custam 62 − 47 = 15. Cada giga, R$ 5.',
          },
          {
            t: 'Ligar para a operadora e perguntar',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o preço do giga nestas contas.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que o giga custa R$ 5?',
        razoes: [
          {
            t: 'A taxa igual some na diferença: 3 GB = R$ 15. E a taxa dá R$ 42 nas duas contas.',
            porque: '',
          },
          {
            t: 'Porque R$ 5 é o preço de giga mais comum.',
            porque: 'Costume não prova: com 4 GB a R$ 62 e 1 GB a R$ 47, quem decide é a conta.',
          },
          {
            t: 'Porque o mês com mais gigas sempre custa mais.',
            porque:
              'Custar mais não diz quanto: com R$ 6 por giga, 3 GB a mais custariam R$ 18, e a diferença é R$ 15.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora 50 e 31. Tire a 2ª da 1ª e ache os dois preços.',
      hints: ['Tire a 2ª da 1ª. No fim, confira o par de preços nas duas barras.'],
      config: { inteiro: 19, reduzido: 12 },
      solution: {
        registro: [
          {
            certo: 19,
            erros: [
              { valor: 81, fala: 'Tire, não some: a 1ª barra menos a 2ª.' },
              {
                valor: 16,
                fala: 'Dividir 50 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              {
                valor: 17,
                fala: 'Dividir 50 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              {
                valor: 25,
                fala: '50 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
              },
              { valor: 31, fala: '31 é a 2ª barra toda: inteiro mais reduzido.' },
              { valor: 50, fala: '50 é a 1ª barra toda. Tire dela a 2ª.' },
            ],
            outro: 'Olhe o que sobrou na 1ª barra quando a 2ª saiu.',
          },
          {
            certo: 12,
            erros: [
              { valor: 31, fala: '31 é o inteiro mais o reduzido juntos. Tire o inteiro.' },
              { valor: 19, fala: '19 é o inteiro. O reduzido é o resto da 2ª barra.' },
              { valor: 50, fala: 'Tire, não some: na 2ª barra, inteiro + reduzido = 31.' },
            ],
            outro: 'Na 2ª barra: inteiro + reduzido = 31. Tire o inteiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 81, marca: 'sobra' },
          { lacuna: 0, valor: 16, marca: 'b1' },
          { lacuna: 0, valor: 17, marca: 'b1' },
          { lacuna: 0, valor: 25, marca: 'b1' },
          { lacuna: 0, valor: 31, marca: 'b2' },
          { lacuna: 0, valor: 50, marca: 'b1' },
          { lacuna: 0, marca: 'sobra' },
          { lacuna: 1, valor: 31, marca: 'b2' },
          { lacuna: 1, valor: 19, marca: 'b2' },
          { lacuna: 1, valor: 50, marca: 'b2' },
          { lacuna: 1, marca: 'b2' },
        ],
        explanation:
          'Inteiro 19, reduzido 12: 38 + 12 = 50 e 19 + 12 = 31. Só esse par serve nas duas condições.',
      },
      prever: {
        pergunta: 'Agora 50 e 31. O inteiro custa mais ou menos que 20?',
        opcoes: ['Mais que 20', 'Menos que 20'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma lanchonete vende 1 lanche e 2 sucos por R$ 34, e 1 lanche e 1 suco por R$ 25. Quanto custa o suco?',
        metodos: [
          {
            t: 'Tirar um combo do outro',
            fala: 'É a mesma matemática da aula: o lanche e um suco somem, e sobra 1 suco: 34 − 25 = 9. Suco: R$ 9.',
          },
          {
            t: 'Dividir R$ 34 pelos 3 itens',
            fala: '34 ÷ 3 dá cerca de 11,33 e supõe 3 preços iguais. Lanche e suco custam diferente.',
          },
          {
            t: 'Pedir o cardápio dos avulsos',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o preço pelos dois combos.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos R$ 9?',
        razoes: [
          {
            t: 'Porque suco costuma custar menos de R$ 10.',
            porque:
              'Costume não fixa o valor: com suco a R$ 8, o lanche seria R$ 17, e 17 + 8 + 8 = 33, não 34.',
          },
          {
            t: '16 + 9 + 9 = 34 e 16 + 9 = 25: o par vale nos dois combos.',
            porque: '',
          },
          {
            t: 'Porque 9 é ímpar, como 25.',
            porque:
              'Ser ímpar não decide: com suco a R$ 7, o lanche seria R$ 18, e 18 + 7 + 7 = 32, não 34.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 64 · Equações funcionais: escolhas que revelam a regra (`aula_vis_funcional`). Antes: f(1) = 6
  // e o alvo f(5) = 30; f(1) = 7 e f(4) = 28 (os do protótipo do Visionário 24). Agora: f(1) = 18 e
  // f(5) = 90 (tabela 0, 18, 36, 54, 72, 90); f(1) = 16 e f(3) = 48, com duas escolhas (1 + 1 e
  // 2 + 1). Situações: 4 entregas pagam R$ 26 (10 entregas, R$ 65: a regra aditiva) e a academia
  // com matrícula (R$ 40 + R$ 90 por mês: 4 meses, R$ 400; a matrícula não soma).
  64: [
    {
      prompt: 'f(x + y) = f(x) + f(y) e f(1) = 18. Escolha x e y para revelar f(5).',
      hints: ['Só revela algo a escolha em que f(x) e f(y) já estão na tabela.'],
      config: { f1: 18 },
      solution: {
        tabela: [0, 18, 36, 54, 72, 90].map((certo) => ({ certo })),
        explanation:
          'Isso! f(5) = 90: cada escolha somou saídas que a tabela já tinha, e f(5) = 5 · f(1).',
      },
      prever: {
        pergunta: 'f(1) = 18. Quanto você acha que vale f(5)?',
        opcoes: ['18 + 4', '5 vezes 18', 'Não dá para saber'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Num app de entregas, o ganho de duas rotas juntas é a soma do de cada uma. 4 entregas pagam R$ 26. Quanto pagam 10 entregas?',
        metodos: [
          {
            t: 'Somar 6 aos R$ 26: são 6 entregas a mais',
            fala: '26 + 6 soma entregas com reais. 6 entregas a mais valem 6 × 6,50 = R$ 39, não R$ 6.',
          },
          {
            t: 'Achar 1 entrega e juntar 10 vezes',
            fala: 'É a mesma matemática da aula: 4 entregas = R$ 26, então 1 entrega = R$ 6,50. 10 entregas = R$ 65.',
          },
          {
            t: 'Esperar o fim do dia e ver no app',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto pagam 10 entregas antes de fazer.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os R$ 65?',
        razoes: [
          {
            t: 'Juntar rotas soma o ganho: 10 entregas são 1 + 1 + … + 1, de R$ 6,50 cada.',
            porque: '',
          },
          {
            t: 'Porque mais entregas sempre pagam mais.',
            porque: 'Pagar mais não diz quanto: R$ 32 também é mais que R$ 26, e está errado.',
          },
          {
            t: 'Porque todo app paga R$ 6,50 por entrega.',
            porque: 'Os R$ 6,50 saíram destes dados: 26 ÷ 4. Em outro app ou outra cidade, muda.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora f(1) = 16. Escolha x e y até revelar f(3).',
      hints: ['Primeiro revele uma entrada nova. Depois use essa entrada para chegar ao alvo.'],
      config: { f1: 16, alvo: 3, plano: ['Escolher x e y', 'Chegar a f(3)'] },
      solution: {
        tabela: [0, 16, 32, 48, 64, 80].map((certo) => ({ certo })),
        explanation: 'Isso! f(3) = 48: f(2) = 16 + 16 e f(3) = f(2) + f(1). Duas escolhas bastam.',
      },
      prever: {
        pergunta: 'Agora f(1) = 16 e o alvo é f(3). Ele passa de 40?',
        opcoes: ['Passa de 40', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma academia cobra R$ 40 de matrícula e R$ 90 por mês. 2 meses custam R$ 220. Quanto custam 4 meses?',
        metodos: [
          {
            t: 'Dobrar: 2 × R$ 220 = R$ 440',
            fala: 'Dobrar cobra a matrícula 2 vezes: 440 = 40 + 40 + 360. A matrícula é uma só.',
          },
          {
            t: 'Separar a matrícula e somar só os meses',
            fala: 'É a mesma matemática da aula: só os meses somam, 4 × 90 = 360. Com a matrícula, R$ 400.',
          },
          {
            t: 'Pagar e ver no recibo',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o valor antes de assinar.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que R$ 400, e não R$ 440?',
        razoes: [
          {
            t: 'Porque academia sempre dá desconto em plano longo.',
            porque:
              'Não é desconto: o mês continua R$ 90. A diferença é a matrícula, paga uma vez.',
          },
          {
            t: 'Só a parte por mês soma: 4 meses = 2 meses + 2 meses. A matrícula é paga uma vez.',
            porque: '',
          },
          {
            t: 'Porque 400 é um número redondo.',
            porque: 'Ser redondo não decide: R$ 420 também é redondo e não fecha a conta.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 65 · Retas, planos e distâncias em três dimensões (`aula_vis_reta3d`). Antes: x + y + z = 36
  // (t = 6) e 24 (t = 4), os do protótipo do Visionário 25. O desenho tem os eixos até 42 e o
  // Visionário ficou com 42 e 30: agora 18 (registro 6 e 3; P = (3, 6, 9)) e 12 (t = 2; P = (2, 4,
  // 6)). Situações: dois amigos guardam R$ 15 e R$ 25 por semana até R$ 280 (7 semanas) e duas
  // equipes asfaltam 1,5 km e 2 km por dia uma estrada de 21 km (6 dias).
  65: [
    {
      prompt:
        'P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 18? Substitua primeiro.',
      hints: ['Troque x, y e z da equação do plano pelas coordenadas de P na reta.'],
      config: { total: 18 },
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 3, fala: 'Só 3t olha o z. Junte os três: t + 2t + 3t.' },
              { valor: 2, fala: 'Só 2t olha o y. Junte os três: t + 2t + 3t.' },
              { valor: 5, fala: 't + 2t + 3t: conte os t de novo, sem esquecer o primeiro.' },
            ],
            outro: 'Junte os termos: t, 2t e 3t são quantos t ao todo?',
          },
          {
            certo: 3,
            erros: [
              { valor: 18, fala: '18 é o lado direito. A reta dá 6t = 18: t é bem menor.' },
              { valor: 12, fala: '18 − 6 tira. 6t quer dizer 6 vezes t.' },
              {
                valor: 6,
                fala: '6 é quantos t há na soma. Agora resolva 6t = 18: que número vezes 6 dá 18?',
              },
              { valor: 9, fala: '2t = 18 olha só o y. A soma toda é 6t.' },
            ],
          },
        ],
        explanation:
          'Isso! t = 3: P = (3, 6, 9) e 3 + 6 + 9 = 18. A reta fura o plano num ponto só.',
      },
      prever: {
        pergunta: 'O t que leva P ao plano x + y + z = 18 fica:',
        opcoes: ['Igual a 18', 'Perto de 9', 'Abaixo de 5'],
        certo: 2,
      },
      situacao: {
        contexto:
          'Dois amigos guardam dinheiro juntos: um põe R$ 15 por semana e o outro, R$ 25. Em quantas semanas chegam a R$ 280?',
        metodos: [
          {
            t: 'Dividir 280 por 25, o maior depósito',
            fala: '280 ÷ 25 = 11,2 olha um depósito só. Os dois entram juntos: R$ 40 por semana.',
          },
          {
            t: 'Escrever o total da semana t e igualar a 280',
            fala: 'É a mesma matemática da aula: 15t + 25t = 40t = 280. São 7 semanas.',
          },
          {
            t: 'Ir guardando e olhar o saldo',
            fala: 'Faz sentido na vida, mas não responde: a pergunta pede o prazo antes de começar.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante as 7 semanas?',
        razoes: [
          { t: 'Em 7 semanas: 105 + 175 = 280. A conta fecha.', porque: '' },
          {
            t: 'Porque dividir por 40 sempre dá um número inteiro.',
            porque: 'Nem sempre: com meta de R$ 300, 300 ÷ 40 = 7,5. Aqui deu inteiro.',
          },
          {
            t: 'Porque quem põe mais, R$ 25, decide o prazo.',
            porque: 'Só com os R$ 25 seriam mais de 11 semanas. Os dois juntos chegam antes.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora o plano é x + y + z = 12. Qual t põe P nele?',
      hints: ['A reta é a mesma: x + y + z continua sendo a mesma conta em t.'],
      config: { total: 12 },
      solution: {
        registro: [
          {
            certo: 2,
            erros: [
              {
                valor: 12,
                fala: '12 é o lado direito. A reta dá t + 2t + 3t = 6t = 12: t é bem menor.',
              },
              {
                valor: 6,
                fala: '6 sai de 12 − 6 ou de 2t = 12. A soma toda é 6t = 12: 6 vezes t.',
              },
              { valor: 4, fala: '3t = 12 olha só o z. A soma toda é t + 2t + 3t.' },
            ],
          },
        ],
        explanation: 'Com t = 2, P = (2, 4, 6) e 2 + 4 + 6 = 12: P está no plano.',
      },
      prever: {
        pergunta:
          'Agora o plano é x + y + z = 12. O ponto P fica mais perto ou mais longe da origem?',
        opcoes: ['Mais perto', 'Mais longe', 'No mesmo lugar'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Duas equipes asfaltam uma estrada de 21 km vindo das pontas: uma faz 1,5 km por dia, a outra 2 km. Em quantos dias se encontram?',
        metodos: [
          {
            t: 'Somar o que as duas fazem em t dias',
            fala: 'É a mesma matemática da aula: 1,5t + 2t = 3,5t = 21. São 6 dias.',
          },
          {
            t: 'Dividir 21 por 2, a equipe mais rápida',
            fala: '21 ÷ 2 = 10,5 dias olha uma equipe só. As duas trabalham ao mesmo tempo.',
          },
          {
            t: 'Esperar e medir no fim de cada dia',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é o prazo antes de começar.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 6 dias?',
        razoes: [
          {
            t: 'Porque obra de estrada leva cerca de uma semana.',
            porque: 'Costume não prova: com 1 km por dia cada uma, levariam 10,5 dias.',
          },
          { t: 'Em 6 dias: 9 km + 12 km = 21 km. A conta fecha.', porque: '' },
          {
            t: 'Porque 21 é múltiplo de 3.',
            porque: '21 também é múltiplo de 7: ser múltiplo não escolhe o dia certo.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 66 · Área e volume nos sólidos usuais (`aula_inv_piramide`). Antes: base 10 × 9 = 90, altura 2
  // (prisma 180, pirâmide 60), o do protótipo do Visionário 26; base 8 × 6 = 48 (32), o do Inventor
  // 13 e da aula 29 do Realizador. Agora: base 8 × 9 = 72, altura 2 (prisma 144, pirâmide 48); base
  // 5 × 9 = 45, altura 2 (prisma 90, pirâmide 30). Situações: a casquinha e o pote de 240 ml de mesma
  // boca e altura (80 ml) e o monte de brita de base 5 m × 5 m e 3 m de altura (25 m³).
  66: [
    {
      prompt: 'Monte o prisma de base 72 e altura 2, uma camada por vez.',
      hints: [
        'Cada camada do prisma tem a área da base. Depois veja quantas pirâmides enchem o prisma.',
      ],
      config: {
        largura: 8,
        profundidade: 9,
        altura: 2,
        lacunas: [
          { caixas: 3, max: 3 },
          { caixas: 2, max: 2 },
        ],
      },
      solution: {
        registro: [
          {
            certo: 144,
            erros: [
              {
                valor: 74,
                fala: '72 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 72.',
              },
              { valor: 72, fala: '72 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte: são 2 camadas iguais à base.',
          },
          {
            certo: 48,
            erros: [
              {
                valor: 72,
                fala: '72 é a área da base, e também a metade do prisma. A pirâmide enche menos que a metade.',
              },
              { valor: 24, fala: '24 é um terço da base: a altura ficou de fora.' },
              { valor: 96, fala: '96 são duas pirâmides. Uma pirâmide enche uma parte só.' },
            ],
            outro: 'Três pirâmides encheram o prisma: reparta o prisma em 3 partes iguais.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'prisma' },
          { lacuna: 1, valor: 72, marca: 'base' },
          { lacuna: 1, valor: 24, marca: 'base' },
          { lacuna: 1, marca: 'prisma' },
        ],
        explanation:
          'Isso! O prisma tem 144, e a pirâmide de mesma base e mesma altura enche um terço: 48.',
      },
      prever: {
        pergunta: 'Base 72 e altura 2. O volume da pirâmide passa da metade da base?',
        opcoes: ['Passa de 36', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma casquinha de sorvete e um pote cilíndrico têm a mesma boca e a mesma altura. O pote leva 240 ml. Quanto leva a casquinha?',
        metodos: [
          {
            t: 'Tirar a metade, porque o cone é mais fino',
            fala: 'A metade daria 120 ml. Com a mesma base e a mesma altura, 3 casquinhas enchem o pote: é um terço.',
          },
          {
            t: 'Dividir o volume do pote por 3',
            fala: 'É a mesma matemática da aula: mesma base e mesma altura, um terço. 240 ÷ 3 = 80 ml.',
          },
          {
            t: 'Encher no olho e conferir',
            fala: 'Faz sentido na cozinha, mas não responde: a pergunta é quantos ml antes de encher.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os 80 ml?',
        razoes: [
          {
            t: 'Porque toda casquinha leva 80 ml.',
            porque:
              'Não há esse padrão: ao lado de um pote de 360 ml, a casquinha igual levaria 120 ml.',
          },
          { t: 'Mesma base e mesma altura: o cone é um terço do cilindro.', porque: '' },
          {
            t: 'Porque a casquinha tem a mesma boca do pote.',
            porque:
              'Só a boca não basta: com a metade da altura, a casquinha levaria 40 ml, não 80.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora a base é 5 × 9 = 45, e a altura é 2. Monte o prisma.',
      hints: [
        'O prisma tem 2 camadas iguais à base. A pirâmide de mesma base e altura enche que parte dele?',
      ],
      config: { largura: 5, profundidade: 9, altura: 2, lacunas: [{ caixas: 2, max: 2 }] },
      solution: {
        registro: [
          {
            certo: 30,
            erros: [
              { valor: 90, fala: '90 é o prisma inteiro. A pirâmide enche só uma parte dele.' },
              { valor: 45, fala: '45 é a área da base, uma camada só.' },
              { valor: 15, fala: '15 é um terço da base: a altura ficou de fora.' },
              { valor: 60, fala: '60 são duas pirâmides: dois terços do prisma.' },
            ],
            outro: 'O prisma tem 2 camadas iguais à base. A pirâmide enche um terço dele.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 90, marca: 'prisma' },
          { lacuna: 0, valor: 45, marca: 'base' },
          { lacuna: 0, valor: 15, marca: 'base' },
          { lacuna: 0, valor: 60, marca: 'prisma' },
          { lacuna: 0, marca: 'prisma' },
        ],
        explanation:
          'A pirâmide tem 30: um terço do prisma de 90. Volume = área da base × altura ÷ 3.',
      },
      prever: {
        pergunta:
          'A base foi de 72 para 45, com a mesma altura. A pirâmide nova passa da metade da de antes?',
        opcoes: ['Passa da metade', 'Fica abaixo da metade'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um monte de brita tem forma de pirâmide, com base quadrada de 5 m por 5 m e 3 m de altura. Quantos m³ de brita há?',
        metodos: [
          {
            t: 'Base vezes altura, dividido por 3',
            fala: 'É a mesma matemática da aula: base 5 × 5 = 25 m², e 25 × 3 ÷ 3 = 25 m³.',
          },
          {
            t: 'Base vezes altura: 25 × 3 = 75 m³',
            fala: '75 m³ é uma caixa com essa base e essa altura. A pirâmide é um terço dela.',
          },
          {
            t: 'Pedir um caminhão e ver se dá',
            fala: 'Faz sentido na obra, mas não responde: a pergunta é quantos m³ há no monte.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dividir por 3 serve aqui?',
        razoes: [
          {
            t: 'Porque volume em m³ sempre se divide por 3.',
            porque: 'Não: uma caixa de 5 × 5 × 3 tem 75 m³, sem dividir. O ÷ 3 é da pirâmide.',
          },
          {
            t: 'A pirâmide é um terço da caixa de mesma base e altura: 75 ÷ 3 = 25.',
            porque: '',
          },
          {
            t: 'Porque a altura do monte é 3 m.',
            porque: 'A altura não decide: com 6 m, ainda seria um terço da caixa, 150 ÷ 3 = 50 m³.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 67 · Quando objetos iguais mudam a contagem (`aula_vis_separadores`). Antes: 6 peças, 8
  // posições, 28 filas; 5 peças, 7 posições, 21 (os do protótipo do Visionário 33; o Visionário
  // ficou com 4 e 3). Com a fila longa (`filaLonga`, acréscimo de `w3.ts`): 7 peças, 9 posições,
  // C(9, 2) = 36 (a lista pede 3 filas); 8 peças, 10 posições, C(10, 2) = 45. Situações: 6 cestas
  // iguais doadas a 3 instituições (C(8, 2) = 28) e 4 bolas de sorvete de 3 sabores (C(6, 2) = 15).
  67: [
    {
      prompt:
        '7 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
      hints: ['Ponha os 2 separadores. As peças entre eles dizem quantas vão em cada caixa.'],
      config: { pecas: 7, listar: 3, filaLonga: true },
      solution: {
        filas: 36,
        registro: [
          {
            certo: 36,
            erros: [
              {
                valor: 72,
                fala: '9 × 8 = 72 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
              },
              {
                valor: 15,
                fala: '15 seria sem caixa vazia. Aqui vale: a fila 7, 0, 0 também conta.',
              },
              { valor: 81, fala: '9 × 9 deixa os 2 separadores na mesma posição. Não pode.' },
              {
                valor: 28,
                fala: '28 = 8 × 7 ÷ 2 esquece uma posição: com 7 peças e 2 separadores, a fila tem 9.',
              },
              {
                valor: 21,
                fala: '21 = 7 × 6 ÷ 2 escolhe entre as 7 peças. Os separadores também ocupam lugar: a fila tem 9 posições.',
              },
            ],
            outro: 'Cada fila é uma escolha de 2 posições entre 9. Confira a conta da tela.',
          },
        ],
        realce: [{ lacuna: 0, valor: 15, marca: 'vazia' }],
        explanation:
          'Isso! 2 separadores em 9 posições: 9 × 8 ÷ 2 = 36. Cada distribuição é uma fila, e cada fila, uma distribuição.',
      },
      prever: {
        pergunta: '7 peças iguais em 3 caixas, caixa vazia vale. As distribuições passam de 30?',
        opcoes: ['Passam de 30', 'Não passam'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Você vai doar 6 cestas básicas iguais para 3 instituições; uma pode ficar sem nenhuma. De quantos jeitos dá para dividir?',
        metodos: [
          {
            t: 'Fazer 8 × 7 = 56',
            fala: '56 conta cada divisão 2 vezes: trocar os 2 separadores dá a mesma fila. Falta ÷ 2.',
          },
          {
            t: 'Pensar em 6 cestas e 2 separadores',
            fala: 'É a mesma matemática da aula: 8 lugares, 2 separadores. 8 × 7 ÷ 2 = 28.',
          },
          {
            t: 'Dar 2 para cada uma, que é justo',
            fala: 'Faz sentido como escolha, mas não conta: a pergunta é quantas divisões existem.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que são 28?',
        razoes: [
          {
            t: 'Porque com 3 instituições são sempre 28 jeitos.',
            porque: 'Depende das cestas: com 4 cestas e as mesmas 3 instituições, são 15.',
          },
          {
            t: 'Cada divisão vira uma única fila com 2 separadores, e cada fila, uma divisão.',
            porque: '',
          },
          {
            t: 'Porque cada instituição recebe no máximo 6 cestas.',
            porque:
              'Vale, mas não conta: 7 opções por instituição dariam 7 × 7 × 7 = 343, sem somar 6.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 8 peças e 10 posições. Monte uma fila com os 2 separadores.',
      hints: ['Onde ficam os 2 separadores, entre as 10 posições, decide a fila.'],
      config: { pecas: 8, filaLonga: true },
      solution: {
        filas: 45,
        registro: [
          {
            certo: 45,
            erros: [
              {
                valor: 90,
                fala: '10 × 9 = 90 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
              },
              {
                valor: 21,
                fala: 'Caixa vazia vale: a fila 8, 0, 0 também conta. 21 é sem caixa vazia.',
              },
              { valor: 36, fala: '36 era com 7 peças, em 9 posições. Agora são 10 posições.' },
              {
                valor: 28,
                fala: '28 = 8 × 7 ÷ 2 escolhe entre as 8 peças. Os separadores também ocupam lugar: são 10 posições.',
              },
            ],
            outro:
              'São 10 posições. Escolha 2 para os separadores e não conte a mesma fila duas vezes.',
          },
        ],
        realce: [{ lacuna: 0, valor: 21, marca: 'vazia' }],
        explanation:
          'Isso! 2 separadores em 10 posições: 10 × 9 ÷ 2 = 45. Uma peça a mais põe uma posição a mais na fila.',
      },
      prever: {
        pergunta: 'De 7 para 8 peças. As distribuições crescem quanto?',
        opcoes: ['Crescem 1', 'Crescem 9', 'Não mudam'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma sorveteria tem 3 sabores. Você pede 4 bolas, podendo repetir o sabor. Quantas escolhas de quantidades há?',
        metodos: [
          {
            t: 'Pensar em 4 bolas e 2 separadores',
            fala: 'É a mesma matemática da aula: 6 lugares, 2 separadores. 6 × 5 ÷ 2 = 15.',
          },
          {
            t: 'Pedir o de sempre',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas escolhas existem.',
          },
          {
            t: 'Contar sem sabor vazio: 3 × 2 ÷ 2 = 3',
            fala: '3 seria levando pelo menos 1 bola de cada sabor. Aqui um sabor pode ficar de fora.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar no 15?',
        razoes: [
          {
            t: 'Porque 15 é ímpar, como os 3 sabores.',
            porque: 'Coincidência: com 3 bolas seriam 5 × 4 ÷ 2 = 10, que é par.',
          },
          {
            t: 'Sabor vazio vale, e cada escolha é uma fila de 4 bolas e 2 separadores.',
            porque: '',
          },
          {
            t: 'Porque a ordem das bolas no copo importa.',
            porque:
              'Se a ordem importasse, seriam 3 × 3 × 3 × 3 = 81. Aqui só contam as quantidades.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 68 · Raízes, estimativas e operações que preservam o valor (`aula_vis_entre_quadrados`). Antes:
  // √37 (36 < 37 < 49, o menor 6) e √90 (9), os do protótipo do Visionário 34, e a fala que pedia o
  // intervalo dizia as duas contas do cartão certo. Agora: √160 (144 < 160 < 169, o menor 12; √160
  // ≈ 12,6 arredonda para 13 e erra), com `semAntecipar`; √70 (64 < 70 < 81, o menor 8; o erro 64 é
  // a área, e o retorno não diz mais o lado dele). Situações: o salão de 130 m² (entre 11 e 12 m) e
  // 110 cadeiras num bloco quadrado (10 filas).
  68: [
    {
      prompt:
        '√160: cresça o quadrado até passar de 160 quadradinhos. Toque em + borda, ou arraste o canto.',
      hints: ['Cresça o quadrado até passar de 160. Depois olhe o quadrado que ainda cabia.'],
      config: {
        numero: 160,
        plano: ['Passar de 160', 'O que cabe', 'Os vizinhos'],
        semAntecipar: true,
      },
      solution: {
        menor: 12,
        registro: [
          {
            certo: 12,
            erros: [
              {
                valor: 13,
                fala: '13 × 13 = 169 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
              },
              { valor: 72, fala: '144 ÷ 2 = 72 é a metade, não a raiz. 72 × 72 = 5.184.' },
              { valor: 80, fala: '80 é a metade de 160, não a raiz. 80 × 80 = 6.400.' },
            ],
            outro: 'A raiz do quadrado que cabe é o lado dele. Conte a fila de cima.',
          },
        ],
        faixas: [
          {
            de: 1,
            ate: 15,
            fala: 'Com lado {n} seriam {n} × {n} = {q}, não 144. Conte a fila de cima.',
            marca: 'fila',
          },
        ],
        abaixo: 'Compare: 160 já passa do quadrado que cabe. A raiz pode ficar antes do lado dele?',
        acima: 'Compare: o quadrado amarelo já passa de 160. A raiz pode chegar ao lado dele?',
        realce: [
          { lacuna: 0, valor: 13, marca: 'fila' },
          { lacuna: 0, marca: 'fila' },
        ],
        explanation:
          'Isso! 144 < 160 < 169: √160 fica entre 12 e 13. O menor é 12, mesmo que √160 ≈ 12,6 arredonde para 13.',
      },
      prever: {
        pergunta: 'Antes de crescer: √160 fica perto da metade de 160, ou abaixo de 20?',
        opcoes: ['Perto de 80', 'Abaixo de 20'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um salão quadrado vai ter 130 m² de piso, e você quer o lado para comprar rodapé. O lado fica entre quais metros inteiros?',
        metodos: [
          {
            t: 'Dividir 130 por 2: o lado tem 65 m',
            fala: '65 × 65 = 4.225 m², muito mais que 130. A metade não é a raiz.',
          },
          {
            t: 'Achar os quadrados vizinhos de 130',
            fala: 'É a mesma matemática da aula: 121 < 130 < 144, então o lado fica entre 11 e 12 m.',
          },
          {
            t: 'Medir com passos e arredondar',
            fala: 'Faz sentido na obra, mas não responde: passos variam, e a pergunta é entre quais metros.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante que fica entre 11 e 12?',
        razoes: [
          {
            t: 'Porque 130 está perto de 121.',
            porque: '"Perto" não decide: 143 fica longe de 121, e o lado ainda fica entre 11 e 12.',
          },
          { t: '11 × 11 = 121 cabe em 130, e 12 × 12 = 144 já passa.', porque: '' },
          {
            t: 'Porque 130 termina em 0.',
            porque:
              'Terminar em 0 não decide: 150 também termina em 0, e o lado fica entre 12 e 13: 144 < 150 < 169.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 70 quadradinhos. Cresça até passar e ache o menor inteiro.',
      hints: ['Cresça até passar de 70. O quadrado de antes ainda cabia.'],
      config: { numero: 70, plano: ['Passar de 70', 'O menor inteiro'] },
      solution: {
        menor: 8,
        registro: [
          {
            certo: 8,
            erros: [
              {
                valor: 9,
                fala: '9 × 9 = 81 já passa de 70. O menor inteiro é o lado de um quadrado que ainda cabe.',
              },
              { valor: 35, fala: '35 é a metade de 70, não a raiz. 35 × 35 = 1.225.' },
              {
                valor: 64,
                fala: '64 é a área do quadrado que cabe, não o lado. Conte a fila de cima sem a borda.',
              },
              { valor: 70, fala: '70 é a quantidade de quadradinhos. A raiz é um lado.' },
            ],
            outro: 'Sem a borda amarela o quadrado cabe em 70. Conte o lado dele.',
          },
        ],
        faixas: [
          {
            de: 1,
            ate: 7,
            fala: '{n} × {n} = {q} cabe em 70, mas um quadrado maior ainda cabe. Há um inteiro maior.',
            marca: 'fila',
          },
          {
            de: 10,
            ate: 99,
            fala: '{n} × {n} = {q} passa bem de 70. Olhe o quadrado que passou primeiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 9, marca: 'fila' },
          { lacuna: 0, valor: 64, marca: 'fila' },
          { lacuna: 0, marca: 'fila' },
        ],
        explanation:
          'Isso! 64 < 70 < 81: √70 fica entre 8 e 9. O menor é 8, o lado do maior quadrado que cabe.',
      },
      prever: {
        pergunta:
          'De 160 para 70 quadradinhos, menos da metade. A raiz também cai para menos da metade?',
        opcoes: ['Cai para menos da metade', 'Não cai tanto'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Num auditório, 110 cadeiras vão formar um bloco quadrado, com filas e colunas iguais. Qual o maior bloco completo? Quantas filas?',
        metodos: [
          {
            t: 'Ir arrumando e ver onde para',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas filas, antes de arrumar.',
          },
          {
            t: 'Fazer 11 filas de 10, que dá 110',
            fala: '11 filas de 10 é um retângulo, não um quadrado: filas e colunas precisam ser iguais.',
          },
          {
            t: 'Achar os quadrados vizinhos de 110',
            fala: 'É a mesma matemática da aula: 100 < 110 < 121. O bloco tem 10 filas de 10, e sobram 10.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'Por que dá para confiar nas 10 filas?',
        razoes: [
          {
            t: 'Porque 10 são os dois primeiros algarismos de 110.',
            porque:
              'Coincidência: com 150 cadeiras os dois primeiros são 15, e o bloco tem 12 filas.',
          },
          { t: '10 × 10 = 100 cabe em 110, e 11 × 11 = 121 já passa.', porque: '' },
          {
            t: 'Porque um bloco sempre deixa cadeiras sobrando.',
            porque: 'Nem sempre: com 121 cadeiras, o bloco 11 × 11 usa todas.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
