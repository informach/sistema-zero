import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 8 da revisão de 22/12/2026 (aulas 43 a 47). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os dez momentos repetiam o caso de outra faixa (as aulas 43, 44, 45 e 47 vinham do Visionário
 * com os números do protótipo, iguais aos do Inventor 10 e 18) ou de outra aula do Realizador (a
 * 46 tinha o caso das aulas 19 e 39, “todo triângulo é listrado”, nos dois momentos). Agora cada
 * momento tem números ou cartões que nenhuma faixa usa, com tudo recalculado pela mecânica
 * (`n2.ts`, `w2.ts`, `w4.ts`, `k3.ts`, `n3.ts`) e conferido em
 * `tests/aulas-realizador-casos-8.test.ts`. Duas mecânicas cresceram só por acréscimo: a tabela das
 * moedas aceita `eventos` (os dois clientes, Pix ou cartão) e as pistas aceitam, no momento 1, o
 * cartão de outra forma que a da regra (a conclusão é “não dá para saber”). As dicas, os retornos e
 * as previsões apontam o que conferir, sem dizer a resposta de uma lacuna ainda vazia; a festa
 * (`explanation`) e as falas da situação nova (depois do acerto) podem dizer.
 */

export const CASOS_RV8: CasosDoRealizador = {
  // ── Aula 43 · Escolher coordenadas para revelar relações (`aula_inv_malha`).
  // Antes: B = (12, 16), cada quadrado 4 (AB = 20), e B = (24, 32), cada quadrado 8 (AB = 40), os
  // números do Inventor 10 e dos protótipos. O Arquiteto 14 usa 5 e 15; o Visionário 17, 9 e 12; o
  // Realizador 27, 6 e 8. Agora: cada quadrado 11, B = (44, 33) → 1936 + 1089 = 3025 = 55 × 55: AB
  // = 55 (pela malha, 77). Momento 2: cada quadrado 19, B = (76, 57) → AB = 95: o triângulo é o
  // mesmo, 4 por 3 quadrados, e AB é sempre 5 quadrados; mudou só o valor de cada um. A situação
  // do momento 2 passa a ser a da aula (a ampliação: a diagonal cresce na razão dos lados).
  43: [
    {
      prompt: 'A está em (0, 0). Leve o ponto até B = (44, 33). Cada quadrado vale 11.',
      hints: ['Primeiro x: para a direita até 44. Depois y: para cima até 33.'],
      config: {
        unidade: 11,
        alvo: [4, 3],
        lacunas: [
          { caixas: 4, max: 4 },
          { caixas: 2, max: 4 },
        ],
      },
      solution: {
        registro: [
          {
            certo: 3025,
            erros: [
              { valor: 77, fala: '44 + 33 soma os lados. Aqui some os quadrados dos lados.' },
              { valor: 1936, fala: 'Esse é um quadrado só, o do lado de baixo. Some os dois.' },
              { valor: 1089, fala: 'Esse é um quadrado só, o do lado em pé. Some os dois.' },
            ],
            outro: 'Some os números dos dois quadrados: o de 44 e o de 33.',
          },
          {
            certo: 55,
            erros: [
              { valor: 77, fala: 'Pela malha são 77. AB é a reta, mais curta que o caminho.' },
              { valor: 3025, fala: 'Esse número é AB vezes AB. Falta achar AB.' },
              {
                valor: 44,
                fala: '44 é só o lado de baixo. AB é a reta, mais longa que cada lado.',
              },
            ],
          },
        ],
        realce: [
          { lacuna: 0, valor: 77, marca: 'malha' },
          { lacuna: 0, marca: 'quad' },
          { lacuna: 1, valor: 77, marca: 'malha' },
          { lacuna: 1, marca: 'quad' },
        ],
        explanation: 'Isso! AB = 55. A reta é mais curta que os 77 pela malha.',
      },
      prever: {
        pergunta: 'A em (0, 0) e B em (44, 33). A reta AB mede mais ou menos que 44 + 33?',
        opcoes: ['Mais que 44 + 33', 'Menos que 44 + 33'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora cada quadrado vale 19. Leve o ponto até B.',
      hints: ['O triângulo tem os mesmos quadrados de antes: só o valor de cada um mudou.'],
      config: {
        unidade: 19,
        alvo: [4, 3],
        lacunas: [{ caixas: 2, max: 4 }],
      },
      solution: {
        registro: [
          {
            certo: 95,
            erros: [
              { valor: 133, fala: 'Pela malha são 133. AB é a reta.' },
              { valor: 9025, fala: 'Esse número é AB vezes AB. Falta achar AB.' },
              {
                valor: 55,
                fala: '55 é a AB de antes, com quadrados de 11. Agora cada um vale 19.',
              },
              { valor: 76, fala: '76 é só o lado de baixo. AB é a reta de A até B.' },
            ],
          },
        ],
        realce: [
          { lacuna: 0, valor: 133, marca: 'malha' },
          { lacuna: 0, marca: 'quad' },
        ],
        explanation: 'AB = 95: são 5 quadrados de 19, como antes eram 5 quadrados de 11.',
      },
      prever: {
        pergunta: 'O quadrado passou de 11 para 19. AB muda na mesma razão que os lados?',
        opcoes: ['Na mesma razão', 'Precisa refazer tudo'],
        certo: 0,
      },
      situacao: {
        contexto:
          'A diagonal de um galpão retangular mede 10 m. A reforma multiplica o comprimento e a largura por 1,5. Quanto mede a diagonal nova?',
        metodos: [
          {
            t: 'Multiplicar a diagonal por 1,5',
            fala: 'É a mesma matemática da aula: os dois lados × 1,5, a diagonal também × 1,5. Dá 15 m.',
          },
          {
            t: 'Multiplicar por 1,5 × 1,5',
            fala: '1,5 × 1,5 = 2,25 é o fator da área, não o de um comprimento. A diagonal é comprimento.',
          },
          {
            t: 'Esperar a obra e medir',
            fala: 'Faz sentido na vida, mas não responde: dá para saber antes da obra.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante a diagonal nova?',
        razoes: [
          {
            t: 'A diagonal sempre cresce o mesmo que o comprimento: + 5 m.',
            porque:
              'Cresce na mesma razão, não na mesma quantidade: com os lados × 2, iria a 20 m.',
          },
          {
            t: 'Com os dois lados × 1,5, o triângulo é o mesmo ampliado: a diagonal também × 1,5.',
            porque: '',
          },
          {
            t: 'Toda medida da planta cresce como a área.',
            porque:
              'A área cresce × 2,25; comprimentos crescem × 1,5, e a diagonal é um comprimento.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 44 · Relacionar ângulos e medidas (`aula_vis_trigonometria`).
  // Antes: catetos 15 e 20 (hipotenusa 25, 3/5) e lados 8 e 8 com 30° (altura 4, área 16), os do
  // protótipo do Visionário 19; o Visionário usa 32 e 24 e lados 14. Agora: catetos 45 e 24, θ de
  // frente para o 45 → 2025 + 576 = 2601 = 51 × 51: hipotenusa 51; sen θ = 45/51 = 15/17
  // (dividindo por 3). Momento 2: lados 18 e 18 com 30° → altura 18 · sen 30° = 9; área 18 × 9 ÷ 2
  // = 81. A situação do momento 2 troca os números (a fala do caminho certo não pode citar o 30, que
  // o vídeo diz ao ensinar sen 30°).
  44: [
    {
      prompt: 'Catetos 45 e 24. Qual é o seno de θ, o ângulo oposto ao 45? Primeiro, a hipotenusa.',
      hints: ['Ache o ângulo θ primeiro: o lado oposto fica de frente para ele, longe dele.'],
      config: { oposto: 45, adjacente: 24 },
      solution: {
        registro: [
          {
            certo: 51,
            erros: [
              {
                valor: 69,
                fala: '45 + 24 soma os lados. A hipotenusa sai dos quadrados dos catetos.',
              },
            ],
          },
          {
            certo: 15,
            erros: [
              {
                valor: 45,
                fala: 'Ainda dá para simplificar: há um número que divide 45 e 51 ao mesmo tempo.',
              },
              { valor: 8, fala: '8 vem do 24, o adjacente. Em cima fica o oposto, o 45.' },
              {
                valor: 9,
                fala: '9 vem de dividir por 5, e o 51 não se divide por 5. Use um divisor dos dois.',
              },
            ],
            outro: 'Que número divide 45 e 51 ao mesmo tempo? Divida o 45 por ele.',
          },
          {
            certo: 17,
            erros: [
              { valor: 51, fala: 'Divida o 51 pelo mesmo número que dividiu o 45.' },
              { valor: 8, fala: '8 = 24 ÷ 3 viria do adjacente. Embaixo fica a hipotenusa 51.' },
            ],
            outro: 'Divida o 51 pelo mesmo número que dividiu o 45.',
          },
        ],
        explanation: 'Isso! sen θ = 45/51 = 15/17.',
      },
      prever: {
        pergunta: 'Catetos 45 e 24. A hipotenusa fica mais perto de 45 ou de 45 + 24?',
        opcoes: ['Mais perto de 45', 'Mais perto de 45 + 24'],
        certo: 0,
      },
    },
    {
      prompt: 'Lados 18 e 18 com 30° entre eles. Qual é a área? Comece pela altura.',
      hints: ['No triângulo pequeno, a altura fica de frente para o 30°, e a hipotenusa é 18.'],
      config: { lado: 18 },
      solution: {
        registro: [
          {
            certo: 9,
            erros: [
              {
                valor: 18,
                fala: '18 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
              },
              {
                valor: 16,
                fala: 'Perto de 15,6 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
              },
              {
                valor: 15,
                fala: 'Perto de 15,6 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
              },
            ],
            outro: 'No triângulo pequeno: sen 30° = altura ÷ 18.',
          },
          {
            certo: 81,
            erros: [
              { valor: 27, fala: '18 + 9 soma. A área do triângulo é base × altura ÷ 2.' },
              {
                valor: 18,
                fala: 'Essa é a base. A área usa a base e a altura: base × altura ÷ 2.',
              },
            ],
            outro: 'Área do triângulo: base × altura ÷ 2, com base 18 e a altura que você achou.',
          },
        ],
        explanation: 'Área 81: a altura é 18 · sen 30° = 9, e 18 × 9 ÷ 2 = 81.',
      },
      prever: {
        pergunta: 'Lados 18 e 18 com 30° entre eles, sem ângulo reto. A área dá 18 × 18 ÷ 2?',
        opcoes: ['Dá isso', 'Dá menos'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um terreno triangular tem dois lados de 40 m e 26 m, com ângulo de 30° entre eles. Qual é a área do terreno?',
        metodos: [
          {
            t: 'Fazer 40 × 26 ÷ 2 = 520 m²',
            fala: 'Isso vale com ângulo reto. Sem ele, a altura sobre o lado de 40 m é bem menor que 26 m.',
          },
          {
            t: 'Altura com o seno, depois base × altura ÷ 2',
            fala: 'É a mesma matemática da aula: altura 26 × 1/2 = 13 m; área 40 × 13 ÷ 2 = 260 m².',
          },
          {
            t: 'Pedir a área no cartório',
            fala: 'Faz sentido na vida, mas não responde: a área sai dos lados e do ângulo.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os 260 m²?',
        razoes: [
          {
            t: 'Área de triângulo é sempre lado × lado ÷ 2.',
            porque: 'Só com ângulo reto entre os lados. Aqui, 520 m² é o dobro do real.',
          },
          { t: 'A altura é 26 × sen 30° = 13, e a área é base × altura ÷ 2.', porque: '' },
          {
            t: 'Com 30°, a área é 30% de 40 × 26.',
            porque: 'O ângulo não é porcentagem: 30% de 1040 dá 312, e a área é 260 m².',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 45 · Dependência, condicionamento e equiprobabilidade (`aula_vis_tabela_casos`).
  // Antes: as duas moedas (4 casos, 3 com cara) e a soma 7 de dois dados (6 casas, 1/6), os do
  // protótipo do Visionário 20 (o Visionário fica com as moedas e passa à soma 10). As moedas não têm
  // número para trocar: a mecânica ganhou `eventos` (`w4.ts`, só por acréscimo), e o momento 1 é o de
  // dois clientes que pagam no Pix ou no cartão, meio a meio, um sem influenciar o outro (4 casos, 3
  // com ao menos um Pix). Momento 2: a soma 5 (1 + 4, 2 + 3, 3 + 2, 4 + 1: 4 casas de 36, 1/9), com
  // a previsão contra a soma 8, que ocupa 5 casas (as somas não têm a mesma chance). A situação do
  // momento 2 passa a ser a da ideia do momento (o sorteio pela soma de dois dados: 2 em 36, e não
  // 2 em 11); a de antes (a chance condicionada, 4 em 12) pedia o condicionamento, que o vídeo e o
  // jogo não tratam.
  45: [
    {
      prompt:
        'Cada cliente paga no Pix ou no cartão, meio a meio. Toque num resultado do 1º cliente.',
      hints: ['Cada casa é um par: o resultado do 1º cliente e o do 2º. Preencha as duas linhas.'],
      config: {
        eventos: { nomes: ['1º cliente', '2º cliente'], faces: ['Pix', 'cartão'] },
        plano: ['Todos os casos', 'Tirar sem Pix', 'A chance'],
      },
      solution: {
        registro: [
          {
            certo: 4,
            erros: [
              {
                valor: 3,
                fala: 'Esse total conta 2 Pix, 1 Pix e nenhum Pix. Mas Pix e cartão, e cartão e Pix, são 2 casas.',
              },
              {
                valor: 2,
                fala: '2 são os clientes. Conte as casas da tabela: uma para cada par de resultados.',
              },
            ],
            outro: 'Conte as casas da tabela: cada linha é um resultado do 1º cliente.',
          },
          {
            certo: 3,
            erros: [
              {
                valor: 4,
                fala: 'Esse total conta também cartão e cartão, que não tem Pix.',
              },
              {
                valor: 2,
                fala: 'Pix e cartão, e cartão e Pix, são casos diferentes, e os dois têm Pix.',
              },
              {
                valor: 1,
                fala: 'Ao menos um Pix vale também para as casas com um Pix só.',
              },
            ],
            outro: 'Conte as casas que têm pelo menos um Pix.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'contas-todas' },
          { lacuna: 0, valor: 2, marca: 'contas-todas' },
          { lacuna: 0, marca: 'contas-todas' },
          { lacuna: 1, valor: 4, marca: 'sem-cara' },
          { lacuna: 1, valor: 2, marca: 'contas' },
          { lacuna: 1, valor: 1, marca: 'contas' },
        ],
        explanation: 'Isso! 4 casos com a mesma chance; só cartão e cartão fica sem Pix: 3/4.',
      },
      prever: {
        pergunta: 'Dois clientes, Pix ou cartão: nenhum, 1 ou 2 no Pix têm a mesma chance?',
        opcoes: ['Mesma chance', 'Não têm'],
        certo: 1,
      },
    },
    {
      hints: ['Preencha a tabela e marque cada casa com soma 5; depois compare com as 36.'],
      config: { soma: 5, plano: ['Todos os pares', 'Marcar soma 5', 'A chance'] },
      solution: {
        registro: [
          {
            certo: 9,
            erros: [
              {
                valor: 4,
                fala: '4 são as casas marcadas. A chance compara essas casas com todas, em fração simplificada.',
              },
              {
                valor: 36,
                fala: '36 são todos os pares. A chance compara as casas marcadas com as 36.',
              },
              {
                valor: 5,
                fala: '5 é a soma pedida. A chance vem das casas marcadas, entre as 36.',
              },
              {
                valor: 11,
                fala: 'Há 11 somas possíveis, mas não valem igual: cada soma ocupa um número diferente de casas.',
              },
              {
                valor: 18,
                fala: '18 seria com 2 casas, como se 1 + 4 e 4 + 1 fossem uma só. Conte as casas marcadas.',
              },
            ],
            outro: 'Confira: as casas marcadas sobre todas as casas, simplificado até o 1 em cima.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 4, marca: 'soma' },
          { lacuna: 0, valor: 36, marca: 'soma' },
          { lacuna: 0, valor: 5, marca: 'soma' },
          { lacuna: 0, valor: 11, marca: 'soma' },
          { lacuna: 0, valor: 18, marca: 'soma' },
          { lacuna: 0, marca: 'soma' },
        ],
        explanation: 'Isso! A soma 5 ocupa 4 das 36 casas: 4/36 = 1/9. A soma 8 ocupa 5.',
      },
      prever: {
        pergunta: 'Agora 2 dados. A soma 5 e a soma 8: qual sai mais?',
        opcoes: ['A 5', 'Mesma chance', 'A 8'],
        certo: 2,
      },
      situacao: {
        contexto:
          'Num sorteio da loja, o cliente lança 2 dados: soma 2 ou soma 12 ganha um vale. O gerente diz que a chance é 2 em 11, porque são 11 somas.',
        metodos: [
          {
            t: 'Contar as casas da tabela dos 2 dados',
            fala: 'É a mesma matemática da aula: as somas 2 e 12 ocupam uma casa cada; a chance é 1/18.',
          },
          {
            t: 'Aceitar: 2 somas entre 11',
            fala: 'As 11 somas não valem igual: a soma 7 ocupa 6 casas, e a 2, uma só.',
          },
          {
            t: 'Fazer o sorteio uma vez e ver',
            fala: 'Faz sentido na vida, mas não responde: uma vez só não mede a chance.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que a chance é 2 em 36, e não 2 em 11?',
        razoes: [
          {
            t: 'Os 36 pares têm a mesma chance, e as somas 2 e 12 ocupam 1 casa cada.',
            porque: '',
          },
          {
            t: 'Somas grandes são mais raras que as pequenas.',
            porque: 'A soma 12 é tão rara quanto a 2, e a 7, do meio, é a mais comum.',
          },
          {
            t: 'Com 2 dados, toda soma tem a mesma chance.',
            porque: 'Só os pares valem igual: a soma 7 ocupa 6 casas, e a 2, uma só.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 46 · Argumentos com quantificadores e conectivos (`aula_con_pistas`).
  // Antes: “todo triângulo é listrado” nos dois momentos, o caso das aulas 19 e 39 do Realizador,
  // do Construtor 12 e dos protótipos. Agora, momento 1: “todo quadrado é listrado” e o cartão é um
  // TRIÂNGULO (a mecânica aceita, só por acréscimo, o cartão de outra forma: `aulaConPistasFora`):
  // a regra não fala dele, e a conclusão é “não dá para saber”, sem registro. Momento 2: “todo
  // círculo é liso”, com a resposta Sim / Não (sem a resposta por razão): um liso precisa ser
  // círculo? Não (um quadrado liso respeita a regra). Nenhuma faixa usa esses dois casos. A situação
  // do momento 1 passa a ser a do aviso que fala só do turno da noite.
  46: [
    {
      hints: ['Leia a regra: de que forma ela fala?', 'Compare a forma do cartão com a da regra.'],
      config: { regra: { forma: 'quadrado', pintura: 'listrado' }, cartao: 'triangulo' },
      solution: {
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo quadrado é listrado. Agora toque no cartão.',
          'O cartão é um triângulo. Como ele é por dentro?',
        ],
        conclusao: {
          certa: 'nao',
          erros: [
            {
              valor: 'listrado',
              fala: 'Listrado pode ser, mas confira: de que forma a regra fala? E o cartão, que forma tem?',
            },
            {
              valor: 'liso',
              fala: 'Liso pode ser, mas confira: a regra fala de quadrados, e o cartão é um triângulo.',
            },
          ],
        },
        desenho: undefined,
        explanation:
          'Isso! A regra só fala de quadrados. O cartão é um triângulo: pode ser listrado ou liso.',
      },
      prever: {
        pergunta: 'A regra diz “todo quadrado é listrado”. Pode existir um triângulo liso?',
        opcoes: ['Pode', 'Não pode'],
        certo: 0,
      },
      situacao: {
        contexto:
          'O aviso da empresa diz: todo turno da noite recebe adicional. Um funcionário é do turno da tarde. O aviso diz se ele recebe?',
        metodos: [
          {
            t: 'Concluir que não recebe: não é da noite',
            fala: 'O aviso só fala da noite. Concluir que a tarde não recebe é ler nele o que ele não diz.',
          },
          {
            t: 'Ver que o aviso não fala da tarde',
            fala: 'É a mesma lógica da aula: a regra fala de todo turno da noite; da tarde, não diz nada. Falta outra regra.',
          },
          {
            t: 'Comparar o salário com o de um colega',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o que o aviso garante.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que o aviso não decide o caso da tarde?',
        razoes: [
          { t: 'Uma regra sobre a noite não diz nada sobre os outros turnos.', porque: '' },
          {
            t: 'Se a noite recebe, a tarde não recebe.',
            porque: 'Isso não está no aviso: a tarde pode receber adicional por outra regra.',
          },
          {
            t: 'A tarde é o turno com mais gente.',
            porque: 'Quantas pessoas trabalham à tarde não muda o que o aviso garante.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões lisos de formas diferentes e leia o porquê de cada linha.',
        'Para cada cartão liso, a regra aceita? Olhe a forma de cada um.',
      ],
      config: { regra: { forma: 'circulo', pintura: 'liso' }, respostaPorRazao: undefined },
      solution: {
        falas: [
          'Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra.',
          'Então: um cartão liso precisa ser círculo?',
        ],
        resposta: {
          certa: 'nao',
          erros: [
            {
              valor: 'sim',
              fala: 'Olhe a tabela: os cartões lisos que a regra aceita são todos círculos?',
            },
          ],
        },
        dica: 'Monte um cartão liso de outra forma.',
        explanation:
          'Não precisa! Um liso de outra forma também respeita a regra, que só fala de círculos.',
      },
      prever: {
        pergunta: 'A regra diz “todo círculo é liso”. Então todo cartão liso é círculo?',
        opcoes: ['É', 'Não é'],
        certo: 1,
      },
    },
  ],

  // ── Aula 47 · Escrever para que outra pessoa possa conferir (`aula_inv_invariante`).
  // Antes: de (3, 9) para (5, 8) e o monte de 5 com o alvo 12, os do Inventor 18, dos protótipos
  // e do Realizador 32. O Visionário 22 e 23 usa (6, 15), (7, 12), 10 e 9; o Realizador 32, 13 e
  // (5, 14). Agora: de (3, 14) para (6, 12), em 3 passes: a soma fica 17, e o alvo soma 18; no
  // histórico, o a chega ao 6 com o b em 11. Momento 2: o monte de 7 com o alvo 18 (a sobra 1 no
  // desenho; fica 1), com `semAntecipar`. As dicas pedem a prova que outra pessoa confere (o que a
  // jogada não muda, comparado com o alvo), o ângulo do título da aula.
  47: [
    {
      prompt: 'Passe 1 de b para a, 3 vezes, e tente chegar ao alvo.',
      hints: [
        'Para outra pessoa conferir: a soma do começo, a do alvo e o que a jogada faz com a soma.',
      ],
      config: { montes: [3, 14], alvo: [6, 12], jogadas: 3 },
      solution: {
        registro: [
          {
            certo: 17,
            erros: [
              { valor: 42, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 11, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Some as duas quantidades da 1ª dupla do histórico.',
          },
          {
            certo: 18,
            erros: [
              { valor: 17, fala: 'Essa é a soma do começo. Agora some os dois números do alvo.' },
              { valor: 72, fala: 'Aqui é somar, não multiplicar.' },
              { valor: 6, fala: 'Aqui é somar, não subtrair.' },
            ],
            outro: 'Confira: some os dois números do alvo.',
          },
        ],
        explanation: 'Isso! A soma fica sempre 17, e (6, 12) soma 18. Não dá para chegar.',
      },
      prever: {
        pergunta: 'De (3, 14), passando 1 de b para a, dá para chegar a (6, 12)?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
    },
    {
      prompt:
        'Agora um monte só. Cada jogada põe 2 ou tira 2: jogue 4 vezes e tente chegar ao alvo.',
      hints: ['Para a prova valer para qualquer jogada, escreva o que +2 e −2 fazem com a sobra.'],
      config: { montes: [7], alvo: [18], semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              {
                valor: 0,
                fala: '+2 ou −2 entra ou sai em par: a peça sem par do desenho não sai.',
              },
              { valor: 2, fala: '2 é o que a jogada põe ou tira. A sobra é o que fica sem par.' },
              { valor: 3, fala: '3 são os pares do desenho. A sobra é a peça que fica sem par.' },
            ],
            outro: 'Confira no desenho a peça sem par: alguma jogada mexe nela?',
          },
        ],
        explanation: 'Isso! Todo número do jogo é ímpar, e 18 é par: não dá.',
      },
      prever: {
        pergunta: 'Agora um monte de 7 e jogadas de +2 ou −2. Dá para chegar a 18?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
    },
  ],
}
