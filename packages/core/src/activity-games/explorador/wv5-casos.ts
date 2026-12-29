import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 20 a 23 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * A aula 20 é do próprio Visionário (`aula_vis_tabela_casos`; o Realizador 45 parte dela): as
 * moedas ficam (a mecânica não tem número para trocar) e mudam os retornos; os dados passam da
 * soma 7, o exemplo de todo livro, para a soma 10, em que 4 + 6 e 6 + 4 são duas casas e 5 + 5 é
 * uma só. A 21 repetia o Construtor 12 (“todo triângulo é listrado”, nos dois momentos). A 22 e
 * a 23 repetiam o Inventor 18 e uma à outra (o momento 1 da 23 era o 2 da 22, e o 2 da 23 quase
 * o 1 da 22): agora são quatro casos diferentes entre si e de todas as faixas, e a 23 usa o
 * brinquedo pela prova escrita (a fronteira dela pergunta o que falta ao argumento). Nos dois
 * jogos de um monte, `semAntecipar` tira das falas fixas a sobra ainda vazia (`n3.ts`).
 */
export const CASOS_WV5: CasosDoVisionario = {
  // ── Aula 20 · Dependência, condicionamento e equiprobabilidade (aula_vis_tabela_casos).
  // Momento 1: as duas moedas ficam (4 casos, 3 com cara); mudam os retornos que davam a conta
  // (“conte as casas, 2 linhas de 2”). Momento 2: antes, a soma 7 (6 casas de 36, 1/6); agora, a
  // soma 10 (4 + 6, 5 + 5, 6 + 4: 3 casas de 36, 1/12), com o erro de contar 4 + 6 e 6 + 4 como
  // uma casa só (18). A previsão compara a soma 10 com a 11 (3 casas contra 2).
  20: [
    {
      solution: {
        registro: [
          {
            certo: 4,
            erros: [
              {
                valor: 3,
                fala: 'Esse total conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
              },
              {
                valor: 2,
                fala: '2 são as moedas. Conte as casas da tabela: uma para cada par de faces.',
              },
            ],
            outro: 'Conte as casas da tabela: cada linha é uma face da 1ª moeda.',
          },
          {
            certo: 3,
            erros: [
              { valor: 4, fala: '4 conta também coroa-coroa, que não tem cara. Tire esse caso.' },
              {
                valor: 2,
                fala: 'Cara-coroa e coroa-cara são casos diferentes, e os dois têm cara.',
              },
              {
                valor: 1,
                fala: 'Ao menos uma cara vale também para as casas com uma cara só.',
              },
            ],
            outro: 'Conte as casas que têm pelo menos uma cara.',
          },
        ],
      },
    },
    {
      hints: ['Preencha a tabela e marque cada casa com soma 10; depois compare com as 36.'],
      config: { soma: 10, plano: ['Todos os pares', 'Marcar soma 10', 'A chance'] },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              {
                valor: 18,
                fala: '18 seria com 2 casas, como se 4 + 6 e 6 + 4 fossem uma só. Conte as casas marcadas.',
              },
              {
                valor: 36,
                fala: '36 são todos os pares. A chance compara as casas marcadas com as 36.',
              },
              {
                valor: 10,
                fala: '10 é a soma pedida. A chance vem das casas marcadas, entre as 36.',
              },
              {
                valor: 11,
                fala: 'Há 11 somas possíveis, mas não valem igual: cada soma ocupa um número diferente de casas.',
              },
              {
                valor: 3,
                fala: '3 são as casas marcadas. A pergunta é outra: 3 em 36 é 1 em quantas?',
              },
            ],
            outro: 'Confira: 3 casas em 36. Quantas vezes o 3 cabe no 36?',
          },
        ],
        realce: [
          { lacuna: 0, valor: 18, marca: 'soma' },
          { lacuna: 0, valor: 36, marca: 'soma' },
          { lacuna: 0, valor: 10, marca: 'soma' },
          { lacuna: 0, valor: 11, marca: 'soma' },
          { lacuna: 0, valor: 3, marca: 'soma' },
          { lacuna: 0, marca: 'soma' },
        ],
        explanation: 'Isso! A soma 10 ocupa 3 das 36 casas: 3/36 = 1/12. A soma 11 ocupa só 2.',
      },
      prever: {
        pergunta: 'Agora 2 dados. A soma 10 e a soma 11 têm a mesma chance?',
        opcoes: ['Mesma chance', 'A 10 tem mais', 'A 11 tem mais'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Resultados que dá para listar têm sempre a mesma chance.',
        casos: [
          {
            t: 'Os 36 pares da tabela',
            fala: 'Cada par é uma casa: 1/36 para cada um. Este caso só confirma.',
          },
          {
            t: 'As 6 faces de 1 dado',
            fala: 'Dado justo: 1/6 para cada face. Este caso também só confirma.',
          },
          {
            t: 'As 11 somas de 2 dados',
            fala: 'A soma 2 tem 1 casa e a soma 10 tem 3: chances diferentes. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando os resultados listados têm a mesma chance?',
        condicoes: [
          { t: 'Quando cada resultado ocupa uma só casa da tabela.', porque: '' },
          {
            t: 'Quando os dados são justos.',
            porque: 'Os dados são justos, e a soma 10 tem 3 casas contra 1 da soma 2.',
          },
          {
            t: 'Quando há menos de 12 resultados.',
            porque: 'São só 11 somas, e a 10 tem 3 casas contra 1 da soma 2.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 21 · Argumentos com quantificadores e conectivos (aula_con_pistas).
  // Antes: “todo triângulo é listrado” nos dois momentos (a regra do Construtor 12). As outras
  // regras já são de outras faixas (Inventor 17: todo quadrado é liso, todo círculo é listrado;
  // Arquiteto 21: todo círculo é liso, todo quadrado é listrado). Agora: “todo triângulo é liso”,
  // com o cartão triângulo (conclusão: liso), a única regra que nenhuma faixa usa; e a volta “um cartão
  // é liso, precisa ser quadrado?” com “todo quadrado é liso” (não precisa: um triângulo ou um
  // círculo liso respeita a regra), que nenhuma faixa usa na fábrica.
  21: [
    {
      hints: [
        'Leia a regra: ela fala de todo triângulo.',
        'O cartão é um triângulo. O que a regra garante para ele?',
      ],
      config: { regra: { forma: 'triangulo', pintura: 'liso' }, cartao: 'triangulo' },
      solution: {
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo triângulo é liso. Agora toque no cartão.',
          'O cartão é um triângulo. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'liso',
          erros: [
            {
              valor: 'listrado',
              fala: 'Listrado contradiz a regra: ela vale para todo triângulo, sem exceção.',
            },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim: o cartão é triângulo, e a regra não deixa nenhum triângulo de fora.',
            },
          ],
        },
        desenho: {
          certa: 'liso',
          erros: [
            {
              valor: 'listrado',
              fala: 'Listrado contradiz a regra: o cartão é triângulo, e ela vale para todo triângulo.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo triângulo: esse cartão é liso.',
      },
      prever: {
        pergunta:
          'Uma regra descreve a textura de todos os triângulos. Ela determina a textura dos quadrados?',
        opcoes: ['Diz', 'Não diz'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Pela regra, um cartão que não é triângulo é listrado.',
        casos: [
          {
            t: 'Círculo listrado',
            fala: 'Não é triângulo e é listrado: este caso só confirma.',
          },
          {
            t: 'Triângulo liso',
            fala: 'É triângulo: a afirmação fala dos outros. Este caso nem testa.',
          },
          {
            t: 'Círculo liso',
            fala: 'Não é triângulo, é liso e respeita a regra. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Para a afirmação valer, o que a regra teria de dizer?',
        condicoes: [
          { t: 'Só os triângulos são lisos.', porque: '' },
          {
            t: 'Todos os triângulos são lisos.',
            porque: 'Essa é a regra de agora, e o círculo liso a respeita.',
          },
          {
            t: 'Há pelo menos um triângulo na mesa.',
            porque: 'Com triângulos na mesa, o círculo liso ainda respeita a regra.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Um cartão é liso. Precisa ser quadrado? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões lisos de várias formas e veja a tabela.',
        'Leia o porquê de cada linha da tabela: o que a regra proíbe de verdade?',
      ],
      config: { regra: { forma: 'quadrado', pintura: 'liso' } },
      solution: {
        falas: ['Um cartão é liso. Precisa ser quadrado? Monte cartões e teste a regra.'],
        dica: 'Teste outras formas lisas.',
        explanation: 'Não precisa! Um liso pode ser de outra forma e respeitar a regra.',
      },
      prever: {
        pergunta: 'A única regra é que todo quadrado é liso. Um cartão liso precisa ser quadrado?',
        opcoes: ['Precisa', 'Não precisa'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Para negar "todo quadrado é liso", diga "nenhum quadrado é liso".',
        casos: [
          {
            t: '1 quadrado liso, 1 listrado',
            fala: 'A regra falha, e "nenhum é liso" também: há 1 liso. A afirmação cai!',
          },
          {
            t: '2 quadrados lisos',
            fala: 'A regra vale e "nenhum é liso" falha. Este caso só confirma.',
          },
          {
            t: '2 quadrados listrados',
            fala: 'A regra falha e "nenhum é liso" vale. Também só confirma.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando "nenhum é liso" nega a regra de verdade?',
        condicoes: [
          {
            t: 'Quando há quadrados na mesa.',
            porque: 'Com 1 liso e 1 listrado há quadrados, e "nenhum" não nega a regra.',
          },
          {
            t: 'Quando todos os cartões são quadrados.',
            porque: '1 liso e 1 listrado são todos quadrados, e "nenhum" não nega.',
          },
          { t: 'Quando há um só quadrado na mesa.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 22 · O que uma transformação não consegue mudar (aula_inv_invariante).
  // Antes: começa com 5, alvo 12, e de (3, 9) para (5, 8), os do Inventor 18 (a 23 repetia o
  // segundo). Agora: começa com 10, alvo 13 (todos pares: a sobra é 0 e fica 0; quem decorou
  // “o jogo só tem ímpares” erra a sobra; a lacuna de 1 algarismo não deixa digitar o 10), e de (6, 15) para (8, 12): a soma fica 21 e o alvo soma
  // 20; no histórico, o a passa pelo 8 quando o b está em 13, e o b passa pelo 12 quando o a está
  // em 9.
  22: [
    {
      prompt: 'Cada jogada põe 2 ou tira 2. Jogue e tente chegar a 13.',
      config: { montes: [10], alvo: [13], semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 0,
            erros: [
              { valor: 5, fala: '5 são os pares. A sobra é o que fica sem par.' },
              { valor: 1, fala: 'Olhe o desenho: conte as peças que ficaram sem par.' },
            ],
            outro: 'A sobra é o que fica sem par quando você junta as peças de 2 em 2.',
          },
          {
            certo: 0,
            erros: [
              { valor: 1, fala: '+2 ou −2 põe ou tira um par inteiro: não cria peça sem par.' },
              { valor: 2, fala: 'Os 2 que entram formam um par novo: a sobra não muda.' },
            ],
            outro: 'A jogada mexe só em pares: a sobra continua a de antes.',
          },
        ],
        explanation: 'Isso! A sobra é sempre 0: todo número do jogo é par. 13 é ímpar: não dá.',
      },
      prever: {
        pergunta: 'Começando em 10, com +2 e −2, dá para chegar a 13?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Com +2 e −2, o monte nunca chega a um número ímpar.',
        casos: [
          {
            t: 'Começar com 10, alvo 13',
            fala: 'De 10 só saem pares: 8, 12, 14… O 13 nunca aparece. Este caso só confirma.',
          },
          {
            t: 'Começar com 9, alvo 13',
            fala: '9, 11, 13: chegou a um ímpar. A afirmação cai!',
          },
          {
            t: 'Começar com 8, alvo 4',
            fala: 'O 4 é par: este caso nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Para a afirmação valer, como o monte precisa começar?',
        condicoes: [
          { t: 'Com um número par de peças.', porque: '' },
          {
            t: 'Com mais de 8 peças.',
            porque: '9 é mais que 8, e de 9 se chega a 13: 9, 11, 13.',
          },
          {
            t: 'Só usando o +2, sem o −2.',
            porque: 'Só com +2, de 9 se chega a 13: 9, 11, 13.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora dois montes: a = 6 e b = 15. Passe 1 de b para a, 3 vezes. Alvo: (8, 12).',
      config: { montes: [6, 15], alvo: [8, 12] },
      solution: {
        registro: [
          {
            certo: 21,
            erros: [
              { valor: 90, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 9, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Some as duas quantidades da 1ª dupla do histórico.',
          },
          {
            certo: 20,
            erros: [
              { valor: 21, fala: '21 é a soma do começo. Agora some as duas quantidades do alvo.' },
              { valor: 96, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 4, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Confira: some as duas quantidades do alvo.',
          },
        ],
        explanation: 'Isso! A soma fica sempre 21, e (8, 12) soma 20. Não dá para chegar.',
      },
      prever: {
        pergunta: 'De (6, 15), passando 1 de cada vez, dá para chegar a (8, 12)?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Toda jogada que mexe em a e em b conserva a soma.',
        casos: [
          {
            t: 'a + 1 e b − 1',
            fala: '(6, 15) vira (7, 14): a soma fica 21. Este caso só confirma.',
          },
          {
            t: 'a − 1 e b + 1',
            fala: '(6, 15) vira (5, 16): soma 21 de novo. Também só confirma.',
          },
          {
            t: 'a + 2 e b − 1',
            fala: '(6, 15) vira (8, 14): a soma passa a 22. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando a jogada conserva a soma de verdade?',
        condicoes: [
          {
            t: 'Quando a jogada mexe nos dois montes.',
            porque: 'a + 2 e b − 1 mexe nos dois, e a soma vira 22.',
          },
          { t: 'Quando o que entra em a é o que sai de b.', porque: '' },
          {
            t: 'Quando a cresce e b diminui.',
            porque: 'a + 2 e b − 1 faz isso, e (6, 15) vira (8, 14): soma 22.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 23 · Escrever para que outra pessoa possa conferir (aula_inv_invariante).
  // Antes: de (3, 9) para (5, 8) e o monte de 5 com o alvo 12 (os da 22 trocados, do Inventor 18).
  // Agora: de (7, 12) para (10, 10), em 4 passes (a soma fica 19 e o alvo soma 20; o a passa pelo
  // 10 quando o b está em 9), e o monte de 9 com o alvo 16 (a sobra 1 no desenho; fica 1). O
  // brinquedo é o mesmo da 22, um degrau acima: as dicas pedem a prova que outra pessoa confere, e
  // as fronteiras perguntam o que falta a um argumento (a soma igual é necessária, mas não basta;
  // “não chegou em 10 jogadas” não prova “nunca chega”).
  23: [
    {
      prompt: 'Dois montes: a = 7 e b = 12. Passe 1 de b para a, 4 vezes. Alvo: (10, 10).',
      hints: [
        'Uma prova que outra pessoa confere: a soma do começo, a do alvo e o que a jogada faz com a soma.',
      ],
      config: { montes: [7, 12], alvo: [10, 10], jogadas: 4 },
      solution: {
        registro: [
          {
            certo: 19,
            erros: [
              { valor: 84, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 5, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Some as duas quantidades da 1ª dupla do histórico.',
          },
          {
            certo: 20,
            erros: [
              { valor: 19, fala: '19 é a soma do começo. Agora some as duas quantidades do alvo.' },
              { valor: 0, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Confira: some as duas quantidades do alvo.',
          },
        ],
        explanation: 'Isso! A soma fica sempre 19, e (10, 10) soma 20. Não dá para chegar.',
      },
      prever: {
        pergunta: 'De (7, 12), passando 1 de cada vez, dá para chegar a (10, 10)?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Toda dupla que soma 19 pode ser alcançada de (7, 12).',
        casos: [
          {
            t: '(10, 10)',
            fala: '10 + 10 = 20, e não 19: este caso nem testa a afirmação.',
          },
          {
            t: '(9, 10)',
            fala: '(7, 12), (8, 11), (9, 10): chegou em 2 jogadas. Este caso só confirma.',
          },
          {
            t: '(5, 14)',
            fala: 'Soma 19, mas a teria de descer de 7 para 5, e a só sobe. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Além da soma 19, o que a dupla precisa ter?',
        condicoes: [
          { t: 'O número a entre 7 e 19.', porque: '' },
          {
            t: 'Os dois números positivos.',
            porque: '(5, 14) tem os dois positivos, e a teria de descer de 7 para 5.',
          },
          {
            t: 'O número b maior que o a.',
            porque: '(5, 14) tem b maior que a, e a teria de descer de 7 para 5.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora um monte de 9. Cada jogada põe 2 ou tira 2: tente chegar a 16.',
      hints: [
        'Para a prova valer para qualquer jogada, olhe o que +2 e −2 fazem com a sobra, não só o histórico.',
      ],
      config: { montes: [9], alvo: [16], semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.' },
              { valor: 3, fala: 'Os 2 que entram formam um par novo: a sobra não muda.' },
            ],
            outro: 'A jogada mexe só em pares: a sobra continua a de antes.',
          },
        ],
        explanation: 'Isso! Todo número do jogo é ímpar, e 16 é par: não dá.',
      },
      prever: {
        pergunta: 'Agora um monte de 9 e jogadas de +2 ou −2. Dá para chegar a 16?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Se não chegou ao alvo em 10 jogadas, nunca vai chegar.',
        casos: [
          {
            t: 'Alvo 13',
            fala: '9, 11, 13: chegou em 2 jogadas. Este caso nem testa a afirmação.',
          },
          {
            t: 'Alvo 35',
            fala: 'Em 10 jogadas, no máximo 29. Com 13 jogadas de +2: 9 + 26 = 35. A afirmação cai!',
          },
          {
            t: 'Alvo 16',
            fala: 'Não chega mesmo: 16 é par, e o jogo só tem ímpares. Só confirma.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando "não chegou" prova "nunca chega"?',
        condicoes: [
          {
            t: 'Depois de testar 20 jogadas.',
            porque: 'O alvo 51 pede 21 jogadas de +2: 20 testes ainda não chegam lá.',
          },
          {
            t: 'Quando o alvo é maior que 9.',
            porque: '35 é maior que 9 e o jogo chega lá, com 13 jogadas de +2.',
          },
          { t: 'Quando o alvo é par: o jogo só tem ímpares.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],
}
