import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 4 da revisão de 22/12/2026 (aulas 19 a 24). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os protótipos repetiam, com os mesmos números, o Construtor 12 a 14 (pistas, porcentagem e
 * escala), o Inventor 5 a 7 (restos, paridade e sinais) e o Arquiteto 6 a 8 e 11 e 12. Aqui cada
 * momento ganha um caso que nenhuma outra faixa nem outra aula do Realizador usa (a config sem o
 * que é só da faixa), com tudo o que depende dos números recalculado pela mecânica (`k3.ts`,
 * `n1.ts`): a fala do começo, as dicas, a config, a solução, a previsão e, quando a situação nova
 * citava o brinquedo ou ficava fraca, a situação. As dicas, os retornos e as falas fixas apontam o
 * que conferir, sem dizer a resposta; a festa e as falas da situação (depois do acerto) podem dizer.
 */

const METROS = 'Cada 100 cm é 1 m. Divida os centímetros por 100.'
const SEGMENTO_4 = {
  certo: 4,
  erros: [
    { valor: 3, fala: 'O segmento passa do 3. Olhe na régua onde ele termina.' },
    { valor: 5, fala: 'O segmento termina antes do 5. Olhe na régua.' },
  ],
} as const
const SOMA_DE_DOIS = (n: number) => ({
  valor: n,
  fala: `${n} é a soma de só dois cartões. Falta o terceiro.`,
})
const RESTO_DA_MAQUINA = {
  certo: 3,
  erros: [
    {
      valor: 9,
      fala: '9 é 4 × 2 + 1, mas o resto por 6 nunca passa de 5. Olhe onde o ponteiro parou.',
    },
  ],
  outro: 'Olhe a casa onde o ponteiro parou.',
} as const

export const CASOS_RV4: CasosDoRealizador = {
  // ── Aula 19 · Pistas, certezas e contraexemplos (`aula_con_pistas`)
  // Antes: “todo triângulo é listrado” nos dois momentos, a regra do Construtor 12 (e das aulas 39
  // e 46 do Realizador). Das seis regras que a mecânica aceita (três formas, duas pinturas), o
  // momento 1 (com o cartão virado) só tinha livres “todo círculo é listrado” e “todo quadrado é
  // listrado”; a fábrica do momento 2 (com a resposta por razão), “todo triângulo é liso” e “todo
  // círculo é liso”. Agora: “todo círculo é listrado”, com o cartão círculo (conclusão: listrado,
  // certeza pela regra); e a volta “um cartão é liso, precisa ser triângulo?” com “todo triângulo é
  // liso” (não precisa: um quadrado ou um círculo liso respeita a regra). A situação do momento 2
  // citava o triângulo listrado de antes: ganhou outra, a vaga coberta do condomínio.
  19: [
    {
      hints: [
        'Leia a regra: ela fala de todo círculo.',
        'O cartão é um círculo. O que a regra garante para ele?',
      ],
      config: { regra: { forma: 'circulo', pintura: 'listrado' }, cartao: 'circulo' },
      solution: {
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo círculo é listrado. Agora toque no cartão.',
          'O cartão é um círculo. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'listrado',
          erros: [
            {
              valor: 'liso',
              fala: 'Liso contradiz a regra: ela vale para todo círculo, sem exceção.',
            },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim: o cartão é círculo, e a regra não deixa nenhum círculo de fora.',
            },
          ],
        },
        desenho: {
          certa: 'listrado',
          erros: [
            {
              valor: 'liso',
              fala: 'Liso contradiz a regra: o cartão é círculo, e ela vale para todo círculo.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo círculo: esse cartão é listrado.',
      },
      prever: {
        pergunta: 'A regra fala de todo círculo, e o cartão é um círculo. A pintura dele é:',
        opcoes: ['Certa pela regra', 'Só um palpite'],
        certo: 0,
      },
    },
    {
      prompt: 'Um cartão é liso. Precisa ser triângulo? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões lisos de várias formas e veja a tabela.',
        'Leia o porquê de cada linha da tabela: o que a regra proíbe de verdade?',
      ],
      config: { regra: { forma: 'triangulo', pintura: 'liso' } },
      solution: {
        falas: ['Um cartão é liso. Precisa ser triângulo? Monte cartões e teste a regra.'],
        dica: 'Teste outras formas lisas.',
        explanation: 'Não precisa! Um liso pode ser de outra forma e respeitar a regra.',
      },
      prever: {
        pergunta: 'Agora a regra é: todo triângulo é liso. Um cartão liso precisa ser triângulo?',
        opcoes: ['Precisa', 'Não precisa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'No condomínio, todo apartamento do bloco B tem vaga coberta. Um carro está numa vaga coberta. O dono precisa morar no bloco B?',
        metodos: [
          {
            t: 'Ver se a regra proíbe vaga coberta em outro bloco',
            fala: 'É a mesma matemática da aula: a regra só fala do bloco B e não proíbe vaga coberta nos outros. Não precisa.',
          },
          {
            t: 'Inverter: vaga coberta é do bloco B',
            fala: 'Isso troca a regra de lado: ela fala de quem mora no bloco B, não de toda vaga coberta.',
          },
          {
            t: 'Perguntar ao porteiro de quem é o carro',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a regra obriga.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para responder “não precisa”?',
        razoes: [
          {
            t: 'A maioria das vagas cobertas é do bloco B.',
            porque:
              '“A maioria” não é “todas”: uma vaga coberta do bloco A já basta para dizer não.',
          },
          {
            t: 'Se todo B tem vaga coberta, toda vaga coberta é do B.',
            porque:
              'Essa é a volta da regra, e ela não vem junto: a regra só fala de quem mora no B.',
          },
          { t: 'A regra não proíbe vaga coberta fora do bloco B.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 20 · A porcentagem precisa de uma base (`aula_con_porcento`)
  // Antes: 200 com +20% e −25% (40, 240, 60, 180) e 400 com +20% e −25% (360), os do Construtor 13
  // e do protótipo do Arquiteto 11 (e do Realizador 34). Agora: 650 com +20% e −25%, o registro
  // inteiro em 3 algarismos (130, 780, 195 e 585: 650 × 1,2 × 0,75 = 585, abaixo de 650); momento 2
  // com 360, +30% e −25% (468, um quarto é 117, fica 351: o fator 1,3 × 0,75 = 0,975 não passa de 1).
  20: [
    {
      prompt: 'A barra toda é 100% = 650. Aumente 20%: toque nas colunas novas.',
      hints: [
        'Cada coluna da barra é 10% de 650.',
        'Depois do aumento, a nova barra é o novo valor: tire um quarto dela.',
      ],
      config: { base: 650, aumento: 20, lacunas: [3, 3, 3, 3] },
      solution: {
        registro: [
          {
            certo: 130,
            erros: [{ valor: 65, fala: '65 é 10%, uma coluna só. 20% são duas colunas.' }],
            outro: 'Cada coluna é 10% de 650. Quanto valem duas?',
          },
          {
            certo: 780,
            erros: [
              { valor: 670, fala: 'Somou 20, mas o aumento é 20% de 650, em reais.' },
              { valor: 520, fala: 'Isso tira 20%. A barra ganhou colunas: some o aumento.' },
            ],
            outro: 'Confira: some ao valor de antes o aumento que você achou.',
          },
          {
            certo: 195,
            erros: [
              {
                valor: 130,
                fala: 'Esse é o aumento. Agora os 25% são do novo valor, a barra nova.',
              },
            ],
            outro: '25% é um quarto: reparta o novo valor em 4 partes iguais.',
          },
          {
            certo: 585,
            erros: [
              { valor: 650, fala: 'Aumentar 20% e tirar 25% não se anulam.' },
              { valor: 455, fala: 'Tire o quarto do novo valor, não da base de antes.' },
            ],
            outro: 'Confira: o novo valor menos o quarto que saiu.',
          },
        ],
        falas: [
          'A barra toda é 100% = 650. Aumente 20%: toque nas colunas novas.',
          'Duas colunas novas: 20%. Quanto é 20% de 650? Use o teclado.',
          'Isso. Agora some o aumento ao valor de antes.',
          '650 aumentou. A base mudou: toque em Nova barra.',
          'Agora 100% são o novo valor. Tire 25%, um quarto: toque num quarto da barra.',
          'Você tirou um quarto. Quanto é 25% do novo valor?',
          'Isso. Agora o novo valor menos o quarto que saiu.',
        ],
        explanation: 'Isso! 650 virou 780, e 25% de 780 é 195: sobram 585.',
      },
      prever: {
        pergunta: 'Sobe 20% e depois cai 25%. Volta a 650?',
        opcoes: ['Volta a 650', 'Fica acima', 'Fica abaixo'],
        certo: 2,
      },
    },
    {
      prompt: 'Agora 360 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
      hints: [
        'Primeiro aumente, depois faça a nova barra e tire um quarto dela.',
        'Os 25% são do novo valor, não de 360.',
      ],
      config: {
        base: 360,
        aumento: 30,
        lacunas: [3],
        plano: ['Aumentar 30%', 'Nova base', 'Tirar 25%'],
      },
      solution: {
        registro: [
          {
            certo: 351,
            erros: [
              { valor: 270, fala: 'Faltou o aumento: os 25% saem do novo valor, não de 360.' },
              { valor: 378, fala: 'Os 25% são do novo valor, a barra nova, não de 360.' },
              { valor: 360, fala: 'Aumentar 30% e tirar 25% não se anulam.' },
              { valor: 468, fala: 'Esse é depois do aumento. Falta tirar 25%.' },
            ],
            outro: 'Confira: 30% de 360 a mais, depois tire um quarto do novo valor.',
          },
        ],
        falas: [
          'Agora 360 aumenta 30% e depois perde 25% do novo valor. Use a barra.',
          'Três colunas: 30% a mais. Agora a base mudou: toque em Nova barra.',
          'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
          'Agora digite o resultado: quanto ficou?',
        ],
        explanation: 'Isso! 360 virou 468, e um quarto de 468 é 117: fica 351, abaixo de 360.',
      },
      prever: {
        pergunta: 'Com +30% e −25%, a conta é 360 × 1,3 × 0,75. O fator 1,3 × 0,75 passa de 1?',
        opcoes: ['Passa de 1', 'Não passa'],
        certo: 1,
      },
    },
  ],

  // ── Aula 21 · Razões, proporcionalidade e situações que não são proporcionais (`aula_con_escala`)
  // Antes: 3 cm em 1 : 2000 (60 m) e em 1 : 4000 (120 m), os do Construtor 14 e do protótipo do
  // Visionário 4. Agora: 4 cm em 1 : 6000 → 4 × 6000 = 24000 cm = 240 m; momento 2 com o mesmo
  // segmento em 1 : 1500 → 6000 cm = 60 m, um quarto dos 240 m, como 1500 é um quarto de 6000 (com
  // o mesmo segmento, a distância real acompanha o número da escala). A previsão do momento 1 não
  // diz a medida da régua.
  21: [
    {
      prompt: 'Escala 1 : 6000. Leve a régua até o começo do segmento, ou toque nela.',
      hints: [
        'Ponha o 0 da régua no começo do segmento.',
        'Cada cm do mapa vale 6000 cm de verdade. E 100 cm = 1 m.',
      ],
      config: {
        escala: 6000,
        cm: 4,
        cartas: [3, 4, 5],
        lacunas: [5, 5],
        plano: ['Medir no mapa', 'Cada cm vale 6000', 'Passar a metros'],
      },
      solution: {
        medida: SEGMENTO_4,
        registro: [
          {
            certo: 24000,
            erros: [
              {
                valor: 2400,
                fala: 'Faltou um zero? Confira quanto vale cada um dos cm do segmento.',
              },
            ],
            outro: 'Olhe o contador: quanto vale, de verdade, cada cm do segmento?',
          },
          {
            certo: 240,
            erros: [
              { valor: 24000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 2400, fala: '1 m tem 100 cm, não 10.' },
              { valor: 24, fala: '1 m tem 100 cm, não 1000.' },
            ],
            outro: METROS,
          },
        ],
        falas: [
          'Escala 1 : 6000. Leve a régua até o começo do segmento, ou toque nela.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 4 cm. Cada cm do mapa vale 6000 cm de verdade. Toque em cada cm.',
          'Quatro cm no mapa: complete o registro. Quantos cm são de verdade?',
          'Isso: 24000 cm. Agora passe para metros: 100 cm = 1 m.',
        ],
        explanation: 'Isso! 4 × 6000 cm = 24000 cm, que são 240 m.',
      },
      prever: {
        pergunta: 'Na escala 1 : 6000, o segmento do mapa dá mais ou menos que 200 m na rua?',
        opcoes: ['Mais de 200 m', 'Menos de 200 m'],
        certo: 0,
      },
    },
    {
      prompt: 'Agora a escala é 1 : 1500. Meça o segmento com a régua.',
      hints: [
        'Meça, conte os cm e passe para metros: 100 cm = 1 m.',
        'Com 1 : 1500, cada cm do mapa vale 1500 cm de verdade.',
      ],
      config: {
        escala: 1500,
        cm: 4,
        cartas: [3, 4, 5],
        lacunas: [4],
        plano: ['Medir no mapa', 'Cada cm vale 1500', 'Passar a metros'],
      },
      solution: {
        medida: SEGMENTO_4,
        registro: [
          {
            certo: 60,
            erros: [
              { valor: 6000, fala: 'Isso está em centímetros. A pergunta pede metros.' },
              { valor: 600, fala: '1 m tem 100 cm, não 10.' },
              { valor: 6, fala: '1 m tem 100 cm, não 1000.' },
              {
                valor: 240,
                fala: 'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
              },
            ],
            outro: METROS,
          },
        ],
        falas: [
          'Agora a escala é 1 : 1500. Meça o segmento com a régua.',
          'O 0 está no começo. Quanto mede o segmento no mapa?',
          'Isso: 4 cm. Cada cm do mapa vale 1500 cm de verdade. Toque em cada cm.',
          'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
        ],
        explanation:
          'Isso! 4 × 1500 cm = 6000 cm, que são 60 m: um quarto dos 240 m, como 1500 é um quarto de 6000.',
      },
      prever: {
        pergunta: 'De 1 : 6000 para 1 : 1500, com o mesmo segmento. A distância real fica:',
        opcoes: ['Quatro vezes maior', 'Igual', 'Quatro vezes menor'],
        certo: 2,
      },
    },
  ],

  // ── Aula 22 · Divisibilidade e o que sobra (`aula_inv_restos`)
  // Antes: 16 em grupos de 3 → 5 e 1; resto 2 por 5 com a máquina × 3 + 1 (cartões 7, 12 e 17) →
  // resto 2, os do Inventor 5 e do protótipo do Arquiteto 7. Agora: 20 em grupos de 6 → 3 e 2
  // (20 = 6 × 3 + 2); resto 2 por 6 com a máquina × 4 + 1 (cartões 8, 14 e 20 → 33, 57 e 81) →
  // resto sempre 3 (n = 6q + 2 dá 4n + 1 = 6(4q + 1) + 3). `semAntecipar`: as falas fixas não dizem
  // os grupos, a sobra nem o resto da conclusão antes da lacuna.
  22: [
    {
      prompt: '20 peças. Faça grupos de 6: toque em "+1 grupo de 6".',
      hints: ['Feche grupos de 6 enquanto der. O que fica solto precisa ser menor que 6.'],
      config: {
        divisor: 6,
        pecas: 20,
        plano: ['Grupos de 6', 'Ver a sobra', 'Registrar'],
        semAntecipar: true,
      },
      solution: {
        resto: 2,
        quociente: 3,
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 2, fala: 'Com 8 sobrando, ainda cabe um grupo de 6.' },
              { valor: 4, fala: '4 grupos de 6 pedem 24 peças, e só há 20.' },
            ],
            outro: 'Conte as bandejas cheias.',
          },
          {
            certo: 2,
            erros: [{ valor: 0, fala: 'Ainda tem peça fora das bandejas. Olhe a sobra.' }],
            outro: 'Conte as peças que ficaram fora das bandejas.',
          },
        ],
        grande: 'O resto é sempre menor que 6. Com {n} soltas, ainda cabe um grupo.',
        realce: [
          { lacuna: 0, valor: 2, marca: 'sobra' },
          { lacuna: 1, valor: 0, marca: 'sobra' },
          { lacuna: 1, marca: 'sobra' },
        ],
        explanation: 'Isso! 20 = 6 × 3 + 2. O resto, 2, é menor que 6.',
      },
      prever: {
        pergunta: '20 peças em grupos de 6: vai sobrar alguma peça?',
        opcoes: ['Sobra', 'Não sobra'],
        certo: 0,
      },
    },
    {
      prompt: 'Os cartões deixam resto 2 por 6. Toque num deles e veja a máquina.',
      hints: ['Teste um cartão, depois outro. Compare onde o ponteiro para nos dois.'],
      config: { divisor: 6, cartoes: [8, 14, 20], vezes: 4, mais: 1, semAntecipar: true },
      solution: {
        resto: 3,
        registro: [
          RESTO_DA_MAQUINA,
          RESTO_DA_MAQUINA,
          { ...RESTO_DA_MAQUINA, outro: 'Nos dois testes o ponteiro parou na mesma casa. Qual?' },
        ],
        grande: 'O resto por 6 vai de 0 a 5.',
        voltas: '{n} são as voltas completas. O resto é onde o ponteiro parou.',
        explanation: 'O resto é sempre 3: n = 6q + 2 dá 4n + 1 = 6(4q + 1) + 3.',
      },
      prever: {
        pergunta: 'Um número deixa resto 2 por 6. Quatro vezes ele, mais 1, deixa que resto?',
        opcoes: ['Sempre o mesmo', 'Depende do número'],
        certo: 0,
      },
    },
  ],

  // ── Aula 23 · Pares, ímpares e impossibilidades (`aula_inv_paridade`)
  // Antes: os trios 3, 5, 7 e 1, 9, 11 → 15; o tabuleiro 5×5 → sobra 1 (o Inventor 6 e o protótipo
  // do Arquiteto 8). Agora: os trios 5, 11, 13 e 3, 7, 9 → 29 (e 19, ímpar também); o tabuleiro 7×7
  // (49 casas) → sobra 1. A mecânica aceita só os lados 3, 5 e 7, e o 3 é do Arquiteto 8: o 7×7
  // pedia a casa menor no componente `n1-paridade` (ver o review). `semAntecipar`: a fala e o cartão
  // dos três juntos não dizem a soma antes do registro; o tabuleiro cheio não diz quantas casas
  // ficaram sem dominó.
  23: [
    {
      hints: ['Desenhe cada ímpar como pares de bolinhas e uma sozinha. Junte e siga as sozinhas.'],
      config: {
        trios: [
          [5, 11, 13],
          [3, 7, 9],
        ],
        semAntecipar: true,
      },
      solution: {
        resposta: 29,
        registro: [
          {
            certo: 29,
            erros: [SOMA_DE_DOIS(16), SOMA_DE_DOIS(18), SOMA_DE_DOIS(24)],
            outro: 'Some os três cartões: junte dois e depois o terceiro.',
          },
        ],
        explanation: 'Isso! 5 + 11 + 13 = 29, ímpar. E 3 + 7 + 9 = 19, ímpar também.',
      },
      prever: {
        pergunta: '5, 11 e 13 são ímpares. A soma dos três pode ser par?',
        opcoes: ['Pode', 'Não pode'],
        certo: 1,
      },
    },
    {
      hints: ['Ponha alguns dominós. Depois conte as casas do tabuleiro: cada dominó cobre duas.'],
      config: { lado: 7, semAntecipar: true },
      solution: {
        resposta: 1,
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 0, fala: '49 é ímpar: de 2 em 2, não fecha. Olhe a casa 49.' },
              {
                valor: 24,
                fala: '24 são os dominós que cabem. A pergunta é quantas casas sobram.',
              },
            ],
            outro: 'Se sobram {n}, ainda cabe mais um dominó.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 0, marca: 'sobra' },
          { lacuna: 0, valor: 24, marca: 'sobra' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation:
          'Não dá: 49 casas é ímpar, e dominós cobrem sempre um número par de casas. Sobra 1.',
      },
      prever: {
        pergunta: 'Dá para cobrir o tabuleiro 7×7 com dominós, sem sobrar casa?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
    },
  ],

  // ── Aula 24 · Fatores, primos, representações e relações (`aula_inv_sinais`)
  // Antes: 12 e 18 s → 36; 16 e 24 s → 48, os do Inventor 7 e dos protótipos do Arquiteto 6 e do
  // Visionário 5; três retornos do momento 2 diziam a resposta. Agora: 15 e 25 s → o 3º toque de
  // A, 45, e o encontro 75 (15 = 3 × 5 e 25 = 5²: o 5 comum entra uma vez, 3 × 5² = 75, longe do
  // produto 375); 24 e 32 s → 96 (24 = 2³ × 3 e 32 = 2⁵: cada primo com o maior expoente, 2⁵ × 3),
  // que não é o 32, embora 32 seja potência de 2. A situação do momento 2 (óleo e filtro, 24
  // semanas) dava a mesma resposta da do momento 1: ganhou outra, pela decomposição (20 e 30 dias).
  24: [
    {
      prompt: 'O sino A toca a cada 15 s e o apito B a cada 25 s. Toque em +15 s para marcar A.',
      hints: [
        'Marque os toques das duas trilhas. O primeiro encontro é o menor múltiplo comum, não o produto.',
      ],
      config: { a: 15, b: 25, ate: 75, marca: 5 },
      solution: {
        encontro: 75,
        registro: [
          {
            certo: 45,
            erros: [{ valor: 55, fala: '55 é 30 + 25, o passo de B. A toca a cada 15 s.' }],
            outro: 'Os toques de A vão de 15 em 15. Siga a trilha de A.',
          },
          {
            certo: 75,
            erros: [
              { valor: 375, fala: '15 × 25 também é um encontro, mas não o primeiro.' },
              { valor: 5, fala: '5 divide os dois. A pergunta é quando tocam juntos.' },
              { valor: 40, fala: 'Somar não dá o encontro: 40 não é múltiplo de 15.' },
            ],
            outro: 'Procure a primeira marca que brilha nas duas trilhas.',
          },
        ],
        toques: {
          ambos: '{n} também é encontro, mas antes já tocaram juntos.',
          soA: 'Aos {n} s só o sino A toca.',
          soB: 'Aos {n} s só o apito B toca.',
        },
        realce: [
          { lacuna: 0, valor: 55, marca: 'trilha-a' },
          { lacuna: 0, marca: 'trilha-a' },
        ],
        explanation: 'Isso! 75 está nas duas listas: 15 = 3 × 5 e 25 = 5², e o MMC é 3 × 5² = 75.',
      },
      prever: {
        pergunta: 'Com 15 s e 25 s, os sinais voltam a tocar juntos antes de 1 minuto?',
        opcoes: ['Antes', 'Depois'],
        certo: 1,
      },
    },
    {
      prompt: 'Agora 24 s e 32 s, sem o registro do meio. Marque os toques de A.',
      hints: ['Decomponha 24 e 32 em fatores primos. Depois confira nas trilhas.'],
      config: { a: 24, b: 32, ate: 96, marca: 8 },
      solution: {
        encontro: 96,
        registro: [
          {
            certo: 96,
            erros: [
              { valor: 768, fala: 'Também é encontro, mas antes já tocaram juntos.' },
              { valor: 8, fala: 'Aos 8 s nenhum sinal toca.' },
              { valor: 32, fala: 'A toca aos 24, 48, 72: não toca aos 32.' },
              { valor: 56, fala: 'Somar não dá o encontro: A não toca aos 56.' },
            ],
            outro: 'Compare as marcas: quando as duas trilhas tocam juntas?',
          },
        ],
        toques: {
          ambos: 'Também é encontro, mas antes já tocaram juntos.',
          soA: 'A toca aos {n}, mas B não: confira os toques de B, de 32 em 32.',
          soB: 'B toca aos {n}, mas A não: confira os toques de A, de 24 em 24.',
        },
        explanation: '96 s! 24 = 2³ × 3 e 32 = 2⁵: cada primo com o maior expoente, 2⁵ × 3 = 96.',
      },
      prever: {
        pergunta: 'O primeiro encontro de 24 s e 32 s é um múltiplo de 32. É o próprio 32?',
        opcoes: ['É o 32', 'Vem depois'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na fábrica, uma máquina para para manutenção a cada 20 dias; outra, a cada 30. Hoje as duas pararam juntas. Quando param juntas de novo?',
        metodos: [
          {
            t: 'Decompor: 20 = 2² × 5 e 30 = 2 × 3 × 5',
            fala: 'É a mesma matemática da aula: cada primo com o maior expoente, 2² × 3 × 5 = 60. Juntas de novo em 60 dias.',
          },
          {
            t: 'Multiplicar: 20 × 30 = 600 dias',
            fala: '600 também é um encontro, mas não o primeiro: o 2 e o 5 comuns entraram duas vezes.',
          },
          {
            t: 'Marcar a revisão quando der',
            fala: 'Faz sentido na vida, mas não responde: a pergunta é quando as duas paradas coincidem.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que dá para confiar nos 60 dias?',
        razoes: [
          {
            t: 'Porque 20 + 30 = 50 fica perto de 60.',
            porque: 'Somar não dá múltiplo comum: 50 não é múltiplo de 20 nem de 30.',
          },
          {
            t: 'O encontro tem os primos dos dois, cada um com o maior expoente: nada menor serve.',
            porque: '',
          },
          {
            t: 'Porque 60 é múltiplo do prazo maior, 30.',
            porque: '90 também é múltiplo de 30 e não é de 20: precisa ser múltiplo dos dois.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
