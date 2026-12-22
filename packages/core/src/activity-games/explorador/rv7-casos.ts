import type { CasosDoRealizador } from './realizador-casos'

/**
 * Os casos próprios do Realizador no módulo 7 da revisão de 22/12/2026 (aulas 37 a 42). Cada aula:
 * `[momento 1, momento 2]`, `null` para não mudar o protótipo (`AULAS_REALIZADOR_BASE`).
 *
 * Os números saem da mecânica (`q1.ts` na aula 37, `q2.ts` na 38, `k3.ts` na 39, `w1.ts` nas 40 a
 * 42) e são conferidos em `tests/aulas-realizador-casos-7.test.ts` (core) e no DOM do member-shell.
 * Os protótipos repetiam os números do Arquiteto e do Visionário (e a aula 39, o caso das aulas 19
 * e 46). As dicas, os retornos de resposta errada e as previsões apontam o que conferir, sem dizer
 * a resposta de uma lacuna ainda vazia nem o resultado; a festa (`explanation`) e as falas da
 * situação nova (que só aparecem depois do acerto) podem. As situações novas são próprias, de
 * adulto, com números que não são os do brinquedo nem os dos vídeos.
 */

const MAQUINA = 'Some as duas entradas da máquina e confira o resultado.'

export const CASOS_RV7: CasosDoRealizador = {
  // ── Aula 37 · Distâncias com triângulos retângulos (`aula_arq_pitagoras`)
  // Antes: lado 10 e diagonal 26 (24) e lado 20 e diagonal 52 (48), os do protótipo do Arquiteto e
  // do Visionário; a dica do momento 2 dava a conta ("2704 − 400"). O Arquiteto usa 8 e 17, 20 e
  // 29; o Visionário, 12 e 37, 60 e 61.
  // Agora: lado 33 e diagonal 65 → 4225 − 1089 = 3136 = 56 × 56 (e não 65 − 33 = 32). Momento 2:
  // lado 39 e diagonal 89 → 7921 − 1521 = 6400 = 80 × 80: o outro lado é maior que o lado dado.
  // `semAntecipar` (`q1.ts`, só a tela): o pedido do lado não diz o quadrado antes do registro.
  37: [
    {
      prompt:
        'Um retângulo tem lado 33 e diagonal 65. Qual é o outro lado? Toque primeiro na hipotenusa.',
      hints: ['O ângulo reto fica no canto do retângulo. Qual lado do triângulo não encosta nele?'],
      config: { lado: 33, diagonal: 65, semAntecipar: true },
      solution: {
        outroLado: 56,
        registro: [
          {
            certo: 3136,
            erros: [
              { valor: 32, fala: 'Isso tira os lados. Aqui são os quadrados, não os lados.' },
              {
                valor: 5314,
                fala: 'Você somou. A diagonal tem o quadrado maior: tire dela o quadrado do lado.',
              },
            ],
            outro: 'Confira a subtração: o quadrado da diagonal menos o quadrado do lado.',
          },
          {
            certo: 56,
            erros: [{ valor: 32, fala: '32 = 65 − 33 tira os lados. 32 × 32 = 1024, não 3136.' }],
          },
        ],
        explanation: 'Isso! O outro lado é 56: 56 × 56 = 3136 = 4225 − 1089.',
      },
      prever: {
        pergunta: 'Lado 33 e diagonal 65. O outro lado passa de 50?',
        opcoes: ['Passa de 50', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um cabo de 10 m vai do alto de um poste de 8 m até o chão. A que distância do poste ele fica preso?',
        metodos: [
          {
            t: 'Fazer 10 − 8 = 2 m',
            fala: 'Tirar os comprimentos não vale: 2² + 8² = 68, não 100. A conta usa os quadrados.',
          },
          {
            t: 'Fazer 10² − 8² = 36 e tirar a raiz',
            fala: 'É a mesma matemática da aula: 100 − 64 = 36, e a raiz é 6. O cabo fica a 6 m do poste.',
          },
          {
            t: 'Esticar o cabo e medir no local',
            fala: 'Faz sentido na obra, mas não responde: a pergunta pede a distância antes de instalar.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que tirar os quadrados aqui?',
        razoes: [
          {
            t: 'O poste fica em pé no chão plano: o ângulo é reto, e o cabo é a hipotenusa.',
            porque: '',
          },
          {
            t: 'Porque todo cabo esticado forma um triângulo.',
            porque: 'Triângulo sem ângulo reto não serve: aí a² + b² = c² não vale.',
          },
          {
            t: 'Porque 6, 8 e 10 são todos pares.',
            porque: 'Ser par não garante: 4, 6 e 8 são pares, e 16 + 36 = 52, não 64.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora lado 39 e diagonal 89. Toque na hipotenusa.',
      hints: ['A diagonal é a maior medida. Tire os quadrados antes de comparar com o lado.'],
      config: { lado: 39, diagonal: 89, semAntecipar: true },
      solution: {
        outroLado: 80,
        registro: [
          {
            certo: 80,
            erros: [
              {
                valor: 50,
                fala: '89 − 39 = 50 tira os lados. 50 × 50 = 2500, e o quadrado do outro lado é 7921 − 1521.',
              },
              { valor: 39, fala: '39 é o lado que já está no retângulo. Falta o outro lado.' },
            ],
          },
        ],
        explanation: 'O outro lado é 80: 7921 − 1521 = 6400 = 80 × 80.',
      },
      prever: {
        pergunta: 'Lado 39 e diagonal 89. O outro lado é maior ou menor que 39?',
        opcoes: ['Maior', 'Menor'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Um painel retangular tem 51 cm de diagonal e 24 cm de altura. Qual é a largura do painel?',
        metodos: [
          {
            t: 'Fazer 51² + 24² e tirar a raiz',
            fala: 'Aqui a diagonal é a hipotenusa. Somar os quadrados dá um lado maior que a própria diagonal.',
          },
          {
            t: 'Perguntar ao vendedor',
            fala: 'Faz sentido na compra, mas não responde: a diagonal e a altura já dão a largura.',
          },
          {
            t: 'Fazer 51² − 24² e tirar a raiz',
            fala: 'É a mesma matemática da aula: 2.601 − 576 = 2.025, e a raiz é 45. São 45 cm.',
          },
        ],
        metodoCerto: 2,
        pergunta: 'O que garante os 45 cm?',
        razoes: [
          {
            t: 'Porque 51 − 24 = 27, e falta pouco.',
            porque: '27 não é a largura: 24² + 27² = 1.305, não 2.601.',
          },
          { t: 'Conferindo: 24² + 45² = 576 + 2.025 = 2.601 = 51².', porque: '' },
          {
            t: 'Porque a largura costuma ser maior que a altura.',
            porque: 'Costume não prova: com 40 cm, 24² + 40² = 2.176, não 2.601.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 38 · Ordem, repetição e restrições (`aula_arq_separadores`)
  // Antes: 2 objetos (6 filas) e 4 objetos (15), os do Arquiteto 19 e dos protótipos; o Visionário
  // 11 usa 1 (3) e 3 (10). Com até 4 objetos, todos os casos já eram de outra faixa: a mecânica
  // cresceu por acréscimo (`q2.ts`, `listar` e `reserva`, até 6 objetos e 8 posições só com eles).
  // Agora: 5 objetos, `listar: 4` → monta 4 filas diferentes e conta sem listar: 7 posições,
  // 7 × 6 ÷ 2 = 21. Momento 2: 9 objetos com pelo menos 1 em cada caixa (`reserva: 1`) → sobram 6,
  // 8 posições, 8 × 7 ÷ 2 = 28 (sem a regra seriam 55: a reserva diminui os jeitos). O realce
  // “caixa vazia vale” do protótipo sai (aqui caixa vazia não vale).
  38: [
    {
      prompt:
        'Ponha os 2 separadores na fila e monte 4 filas diferentes: toque num separador e depois numa posição.',
      hints: [
        'Monte 4 filas diferentes para ver o padrão. Depois conte sem listar: cada fila escolhe 2 posições.',
      ],
      config: {
        objetos: 5,
        listar: 4,
        plano: ['Pôr os separadores', 'Listar 4 filas', 'Contar sem listar'],
      },
      solution: {
        filas: 21,
        registro: [
          {
            certo: 21,
            erros: [
              {
                valor: 42,
                fala: '7 × 6 = 42 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
              },
              { valor: 49, fala: '7 × 7 deixa os 2 separadores na mesma posição. Não pode.' },
              {
                valor: 4,
                fala: '4 são as filas da sua lista. A conta é de todas as filas possíveis.',
              },
              {
                valor: 15,
                fala: '15 seria com 6 posições. Conte as posições da fila: objetos e separadores.',
              },
              {
                valor: 10,
                fala: '10 seria com 5 posições, só os objetos. Os separadores também ocupam posição.',
              },
            ],
            outro:
              'Cada fila é uma escolha de 2 posições para os separadores. Trocar os dois não faz fila nova.',
          },
        ],
        explanation:
          'Isso! Separadores iguais: 7 × 6 conta cada fila 2 vezes, então são 7 × 6 ÷ 2 = 21 filas.',
      },
      prever: {
        pergunta: '5 objetos iguais em 3 caixas. São mais ou menos jeitos que 3 × 5?',
        opcoes: ['Mais', 'Menos'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Uma doação de 4 cestas básicas iguais vai para 3 famílias, e uma pode ficar sem. De quantos jeitos dá para repartir?',
        metodos: [
          {
            t: '3 × 3 × 3 × 3 = 81: cada cesta escolhe',
            fala: 'As cestas são iguais: trocar 2 delas de família não muda nada. 81 conta isso como diferente.',
          },
          {
            t: 'Cestas e 2 separadores: 2 lugares em 6',
            fala: 'É a mesma matemática da aula: 6 × 5 ÷ 2 = 15 jeitos de repartir.',
          },
          {
            t: 'Repartir por ordem de chegada',
            fala: 'Faz sentido na entrega, mas não responde: a pergunta é quantos jeitos existem.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que os separadores contam certo?',
        razoes: [
          {
            t: 'Cada fila de cestas e separadores é um jeito, e cada jeito vira uma só fila.',
            porque: '',
          },
          {
            t: 'Porque são 4 cestas e 3 famílias: 4 × 3 = 12.',
            porque: '12 não conta certo: 4, 0, 0 e 0, 4, 0 já são jeitos diferentes, e são 15.',
          },
          {
            t: 'Porque nenhuma família pode ficar sem cesta.',
            porque: 'Pode ficar: 4, 0, 0 é um jeito, e conta.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt:
        'Agora 9 objetos e pelo menos 1 em cada caixa: sobram 6 para 8 posições. Monte uma fila com os 2 separadores.',
      hints: [
        'Os reservados já estão nas caixas. Conte as filas dos que sobram: 2 posições para os separadores.',
      ],
      config: { objetos: 6, reserva: 1, plano: ['1 em cada, o resto na fila', 'Contar as filas'] },
      solution: {
        filas: 28,
        registro: [
          {
            certo: 28,
            erros: [
              {
                valor: 56,
                fala: '8 × 7 = 56 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
              },
              {
                valor: 55,
                fala: '55 põe os 9 na fila, com caixa vazia. Aqui 3 já estão reservados.',
              },
              { valor: 64, fala: '8 × 8 deixa os 2 separadores na mesma posição. Não pode.' },
              {
                valor: 21,
                fala: '21 seria com 7 posições. Sobram 6 objetos, e a fila tem 8 posições.',
              },
              { valor: 36, fala: '36 seria com 9 posições. Os reservados não entram na fila.' },
            ],
            outro:
              'Conte as posições da fila e escolha 2 para os separadores. Trocar os dois não faz fila nova.',
          },
        ],
        realce: [],
        explanation:
          'Isso! Com 1 reservado em cada caixa, sobram 6 para a fila: 8 × 7 ÷ 2 = 28 jeitos.',
      },
      prever: {
        pergunta: 'Agora pelo menos 1 em cada caixa. Isso dá mais ou menos jeitos que sem a regra?',
        opcoes: ['Mais jeitos', 'Menos jeitos'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um gestor vai dividir 7 horas extras iguais entre 3 técnicos, e cada um faz pelo menos 1. Quantas divisões existem?',
        metodos: [
          {
            t: 'Dar 1 a cada e repartir 4: 2 lugares em 6',
            fala: 'É a mesma matemática da aula: sobram 4, e 6 × 5 ÷ 2 = 15 divisões.',
          },
          {
            t: 'Repartir as 7 direto: 2 lugares em 9',
            fala: '2 lugares em 9 deixa técnico sem hora extra. A regra pede pelo menos 1 para cada.',
          },
          {
            t: 'Dar mais a quem tem mais tempo de casa',
            fala: 'Faz sentido na equipe, mas não responde: a pergunta é quantas divisões existem.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'Por que reservar 1 para cada antes de contar?',
        razoes: [
          {
            t: 'Porque 7 dividido por 3 não é exato.',
            porque: 'A conta exata não importa: com 9 horas também se reserva 1 para cada.',
          },
          {
            t: 'Porque assim ninguém ganha mais de 3 horas.',
            porque: 'Não limita: um técnico pode ficar com 1 + 4 = 5 horas.',
          },
          {
            t: 'Depois de dar 1 a cada, toda divisão das 4 que sobram respeita a regra.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 39 · Dedução em cadeia e análise de procedimentos (`aula_con_pistas`)
  // Antes: “todo triângulo é listrado” nos dois momentos, o caso do Construtor 12, dos protótipos e
  // das aulas 19 e 46 do Realizador. As outras faixas usam: Inventor 17, quadrado liso e círculo
  // listrado (fábrica); Arquiteto 21, círculo liso e quadrado listrado (fábrica); Visionário 21,
  // triângulo liso e quadrado liso (fábrica).
  // Agora: “todo quadrado é listrado” com o cartão quadrado (conclusão: listrado), que nenhuma faixa
  // usa no momento 1; e a volta “um cartão é liso, precisa ser círculo?” com “todo círculo é liso”
  // (não precisa: um triângulo ou um quadrado liso respeita a regra), que nenhuma faixa usa na
  // fábrica com a resposta pelas razões.
  39: [
    {
      hints: [
        'Leia a regra: ela fala de todos os quadrados.',
        'O cartão virado é um quadrado. O que a regra diz de todo quadrado?',
      ],
      config: { regra: { forma: 'quadrado', pintura: 'listrado' }, cartao: 'quadrado' },
      solution: {
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo quadrado é listrado. Agora toque no cartão.',
          'O cartão é um quadrado. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'listrado',
          erros: [
            { valor: 'liso', fala: 'Liso iria contra a regra: ela fala de todos os quadrados.' },
            {
              valor: 'nao',
              fala: 'Dá para saber: a regra cobre todo quadrado, e o cartão é um quadrado.',
            },
          ],
        },
        desenho: {
          certa: 'listrado',
          erros: [
            {
              valor: 'liso',
              fala: 'O registro repete a conclusão: pela regra, um quadrado não pode ser liso.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo quadrado: esse cartão é listrado.',
      },
      prever: {
        pergunta: 'O cartão virado é um quadrado. A regra basta para saber como ele é por dentro?',
        opcoes: ['Basta', 'Só virando'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Na loja, pedido acima de R$ 500 passa pela gerente, e o que passa por ela é registrado. Um pedido de R$ 800 é registrado?',
        metodos: [
          {
            t: 'Encadear: acima de 500 → gerente → registro',
            fala: 'É a mesma ideia da aula, em cadeia: R$ 800 passa de R$ 500, vai à gerente e é registrado.',
          },
          {
            t: 'Não dá: ninguém disse que foi à gerente',
            fala: 'Dá, sim: a 1ª regra manda à gerente todo pedido acima de R$ 500. Aí a 2ª regra vale.',
          },
          {
            t: 'Ligar para a gerente e perguntar',
            fala: 'Faz sentido no trabalho, mas não responde: a pergunta é o que as regras garantem.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante a resposta?',
        razoes: [
          {
            t: 'Pedidos grandes costumam ser registrados.',
            porque:
              'Costume não garante: o que liga o valor ao registro são as 2 regras, uma depois da outra.',
          },
          {
            t: 'Cada regra vale para todos: o pedido entra na 1ª, e o resultado entra na 2ª.',
            porque: '',
          },
          {
            t: 'Todo pedido registrado passou pela gerente.',
            porque:
              'Isso é a recíproca, que ninguém disse: um pedido pequeno também pode ser registrado.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões lisos de formas diferentes e leia a tabela.',
        'Procure um cartão liso que respeite a regra sem ser círculo.',
      ],
      config: { regra: { forma: 'circulo', pintura: 'liso' } },
      solution: {
        falas: ['Um cartão é liso. Precisa ser círculo? Monte cartões e teste a regra.'],
        dica: 'Teste outras formas lisas.',
        explanation: 'Não precisa! Um liso pode ser de outra forma e respeitar a regra.',
      },
      prever: {
        pergunta:
          'Agora a pista vem ao contrário: o cartão é liso. Dá para garantir que é círculo?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Na empresa, todo atestado médico abona a falta. A falta de uma colega foi abonada. Ela apresentou atestado, com certeza?',
        metodos: [
          {
            t: 'Sim: falta abonada é falta com atestado',
            fala: 'Isso troca a regra: ela diz atestado → abono, e não abono → atestado.',
          },
          {
            t: 'Ver se outro motivo também abona falta',
            fala: 'É a mesma ideia da aula: uma falta abonada por doação de sangue não quebra a regra. Não é certeza.',
          },
          {
            t: 'Perguntar a ela, por curiosidade',
            fala: 'Faz sentido entre colegas, mas não responde: a pergunta é o que a regra garante.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que não dá para ter certeza?',
        razoes: [
          {
            t: 'A regra só diz o que o atestado faz: não proíbe outros motivos de abono.',
            porque: '',
          },
          {
            t: 'Quase todo abono vem de atestado.',
            porque:
              'Quase todos não é todos: 1 abono por doação de sangue já basta para dizer não.',
          },
          {
            t: '"Atestado → abono" e "abono → atestado" dizem a mesma coisa.',
            porque: 'Não dizem: um abono por doação de sangue cumpre a 1ª frase e derruba a 2ª.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // ── Aula 40 · Estrutura algébrica para economizar contas (`aula_vis_polinomio`, divisor x − 2)
  // Antes: x³ + 2x + 5 (resto 17) e x³ + 4x + 4 (20), os do protótipo do Visionário; o "outro"
  // das parcelas dizia a conta pronta. O Visionário 8 usa x³ + 3x + 9 e x³ + 7x + 2.
  // Agora: x³ + 6x + 7 → 8, 12 e 27 (a previsão “passa de 30?” não passa). Momento 2:
  // x³ + 5x + 3 → 21: o 6x vira 5x e o 7 vira 3, e o resto diminui.
  40: [
    {
      prompt: 'Qual é o resto de x³ + 6x + 7 por x − 2? Toque o x que zera o divisor.',
      hints: ['Na tabela, procure o x em que o divisor x − 2 vira zero.'],
      config: { linear: 6, constante: 7 },
      solution: {
        resto: 27,
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 6, fala: '2³ não é 3 · 2: são três fatores 2 multiplicados.' },
              { valor: 5, fala: '2³ não é 2 + 3: são três fatores 2 multiplicados.' },
            ],
            outro: 'A potência 2³ multiplica o 2 por ele mesmo, três vezes.',
          },
          {
            certo: 12,
            erros: [
              { valor: 62, fala: '6x é 6 vezes x, não o número 62.' },
              { valor: 8, fala: '6x é uma multiplicação: 6 vezes x, não 6 mais x.' },
              { valor: 36, fala: '6x não é 6 elevado a x: é 6 vezes x.' },
            ],
            outro: 'Na parcela 6x, multiplique o coeficiente 6 pelo valor de x.',
          },
          {
            certo: 27,
            erros: [
              { valor: 19, fala: 'Faltou a parcela 2³: são três parcelas.' },
              { valor: 20, fala: 'Faltou o 7: o termo constante também entra.' },
              { valor: 15, fala: 'Faltou a parcela 6 · 2: são três parcelas.' },
            ],
            outro: 'Some as três parcelas do registro, com o 7 do fim.',
          },
        ],
        explanation: 'Isso! O resto é P(2) = 8 + 12 + 7 = 27.',
      },
      prever: {
        pergunta: 'O resto de x³ + 6x + 7 por x − 2 vai passar de 30?',
        opcoes: ['Passa de 30', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Uma gráfica cobra (n − 2) × R$ 15 + R$ 60 por n cartazes, com n ≥ 2. Quanto custam 2 cartazes?',
        metodos: [
          {
            t: 'Trocar n por 2: o fator n − 2 zera',
            fala: 'É a mesma matemática da aula: em n = 2, n − 2 = 0 e a parcela some. Custam R$ 60.',
          },
          {
            t: 'Fazer 2 × 15 + 60 = R$ 90',
            fala: 'Isso troca n − 2 por 2. Em n = 2, n − 2 vale 0: a conta é 0 × 15 + 60.',
          },
          {
            t: 'Pedir o preço no balcão',
            fala: 'Faz sentido na gráfica, mas não responde: a pergunta é quanto esta regra cobra.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante os R$ 60?',
        razoes: [
          {
            t: 'R$ 60 é o preço mínimo de toda gráfica.',
            porque: 'Isso não está nos dados: o 60 sobra porque (2 − 2) × 15 = 0.',
          },
          {
            t: 'Basta riscar os dois 2 da conta.',
            porque: 'Riscar números não vale: a parcela some porque 0 × 15 = 0, pela conta.',
          },
          { t: 'Em n = 2, n − 2 = 0: a parcela de R$ 15 por cartaz vira 0.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora x³ + 5x + 3 por x − 2, sem as parcelas. Ache o x e o resto.',
      hints: ['O resto por x − 2 é o valor de P no x em que x − 2 vale zero.'],
      config: { linear: 5, constante: 3 },
      solution: {
        resto: 21,
        registro: [
          {
            certo: 21,
            erros: [
              { valor: 9, fala: '9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.' },
              { valor: 27, fala: '27 era o resto de x³ + 6x + 7. Aqui as parcelas mudaram.' },
              { valor: 19, fala: '2³ não é 3 · 2: são três fatores 2 multiplicados.' },
              { valor: 63, fala: '5x é 5 vezes x, não o número 52.' },
              { valor: 11, fala: 'Confira as três parcelas em x = 2: x³, 5x e o 3 do fim.' },
              { valor: 18, fala: 'Faltou o 3: o termo constante também entra.' },
            ],
            outro: 'Troque x por 2 em cada parcela de x³ + 5x + 3 e some.',
          },
        ],
        explanation: 'O resto é P(2) = 8 + 10 + 3 = 21, sem fazer a divisão.',
      },
      prever: {
        pergunta: 'Agora 6x vira 5x e o 7 vira 3. O resto aumenta ou diminui?',
        opcoes: ['Aumenta', 'Diminui', 'Fica igual'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Táxi A: R$ 6 + R$ 3 por km. Táxi B: R$ 4 por km. Numa corrida de 6 km, os dois cobram R$ 24. Cobram sempre igual?',
        metodos: [
          {
            t: 'Sim: deram igual com 6 km',
            fala: 'Igual em 6 km não é igual sempre: com 10 km, A cobra R$ 36 e B, R$ 40.',
          },
          {
            t: 'Testar outra distância, como 10 km',
            fala: 'É a mesma matemática da aula: com 10 km, A = 36 e B = 40. Não cobram sempre igual.',
          },
          {
            t: 'Escolher o que chegar primeiro',
            fala: 'Faz sentido na rua, mas não responde: a pergunta é se as contas batem sempre.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que 1 teste a mais já decide?',
        razoes: [
          {
            t: '10 km é a corrida mais comum.',
            porque:
              'A distância não importa: com 2 km, A cobra R$ 12 e B, R$ 8, também diferentes.',
          },
          {
            t: 'Se as contas batem em 1 valor, batem em todos.',
            porque: 'Não: batem em 6 km, mas em 10 km dão R$ 36 e R$ 40.',
          },
          {
            t: '"Sempre igual" exige bater em todo km: 1 valor diferente já derruba.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],

  // ── Aula 41 · Sequências definidas pelo próximo passo (`aula_vis_recorrencia`, a soma dos dois anteriores)
  // Antes: a₁ = 1, a₂ = 3 (1, 3, 4, 7, 11) e a₁ = 1, a₂ = 4 (1, 4, 5, 9, 14), os do protótipo do
  // Visionário; o "outro" do momento 1 dizia a conta da máquina. O Visionário 9 usa 2 e 5, 3 e 5.
  // Agora: a₁ = 4, a₂ = 7 → 11, 18, 29 (a previsão “passa de 30?” não passa). Momento 2: a₁ = 6,
  // a₂ = 7 → 13, 20, 33: o a₁ subiu 2 e o a₅ subiu 4 (a₅ = 2a₁ + 3a₂).
  41: [
    {
      prompt: 'a₁ = 4 e a₂ = 7. Leve à máquina os dois termos que geram o próximo.',
      hints: ['A máquina recebe os dois termos que vêm logo antes do próximo.'],
      config: { a1: 4, a2: 7 },
      solution: {
        termos: [4, 7, 11, 18, 29],
        registro: [
          {
            certo: 11,
            erros: [
              { valor: 3, fala: 'A máquina soma, não subtrai.' },
              { valor: 47, fala: '47 junta os algarismos. A máquina soma os dois.' },
              { valor: 74, fala: '74 junta os algarismos. A máquina soma os dois.' },
              { valor: 14, fala: '14 = 7 + 7: somou o a₂ com ele mesmo. São dois termos.' },
            ],
            outro: MAQUINA,
          },
          {
            certo: 18,
            erros: [
              { valor: 4, fala: 'A máquina soma, não subtrai.' },
              { valor: 22, fala: '22 = 11 + 11: somou o a₃ com ele mesmo. São dois termos.' },
              {
                valor: 15,
                fala: '15 = 11 + 4: pulou o a₂. A regra usa os dois vizinhos de trás.',
              },
            ],
            outro: MAQUINA,
          },
          {
            certo: 29,
            erros: [
              { valor: 7, fala: 'A máquina soma, não subtrai.' },
              { valor: 36, fala: '36 = 18 + 18: somou o a₄ com ele mesmo. São dois termos.' },
              {
                valor: 25,
                fala: '25 = 18 + 7: pulou o a₃. A regra usa os dois vizinhos de trás.',
              },
            ],
            outro: MAQUINA,
          },
        ],
        explanation: 'Isso! a₃ = 11, a₄ = 18 e a₅ = 29.',
      },
      prever: {
        pergunta: 'Com a₁ = 4 e a₂ = 7, o a₅ vai passar de 30?',
        opcoes: ['Passa de 30', 'Não passa'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Um entregador ganha R$ 120 na semana 1, e o ganho sobe R$ 15 por semana. Quanto ganha na semana 7?',
        metodos: [
          {
            t: 'Fazer 120 + 7 × 15 = R$ 225',
            fala: 'Da semana 1 à 7 são 6 passos, não 7: R$ 225 conta uma semana a mais.',
          },
          {
            t: 'Somar 15 por semana: da 1 à 7, 6 passos',
            fala: 'É a mesma ideia da aula: cada semana vem da anterior + 15. São 6 passos: R$ 210.',
          },
          {
            t: 'Ver quanto um colega ganhou',
            fala: 'Faz sentido entre colegas, mas não responde: o valor vem da regra, semana a semana.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'O que garante os R$ 210?',
        razoes: [
          {
            t: 'Cada semana vem da anterior + 15, e da semana 1 à 7 há 6 passos.',
            porque: '',
          },
          {
            t: 'Todo ganho que cresce soma sempre o mesmo por semana.',
            porque:
              'Nem todo: com porcentagem, cada semana soma mais que a anterior. Aqui a regra fixa é + 15.',
          },
          {
            t: 'São R$ 15 somados 7 vezes, uma por semana.',
            porque: '7 vezes dá R$ 225: a semana 1 já começa com R$ 120, sem passo antes dela.',
          },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora a₁ = 6 e a₂ = 7, sem as entradas da máquina. Digite a₃, a₄ e a₅.',
      hints: ['Cada termo novo soma os dois termos que vêm logo antes dele.'],
      config: { a1: 6, a2: 7 },
      solution: {
        termos: [6, 7, 13, 20, 33],
        registro: [
          {
            certo: 13,
            erros: [
              {
                valor: 14,
                fala: '14 = 7 + 7: somou o último com ele mesmo. A regra soma os dois anteriores.',
              },
              { valor: 1, fala: '1 = 7 − 6: a regra soma, não subtrai.' },
            ],
            outro: 'Some os dois termos logo antes do a₃.',
          },
          {
            certo: 20,
            erros: [
              {
                valor: 26,
                fala: '26 = 13 + 13: somou o último com ele mesmo. A regra soma os dois anteriores.',
              },
              {
                valor: 19,
                fala: '19 = 13 + 6: pulou o a₂. Use os dois termos logo antes do a₄.',
              },
              { valor: 6, fala: '6 = 13 − 7: a regra soma, não subtrai.' },
            ],
            outro: 'Some os dois termos logo antes do a₄.',
          },
          {
            certo: 33,
            erros: [
              {
                valor: 40,
                fala: '40 = 20 + 20: somou o último com ele mesmo. A regra soma os dois anteriores.',
              },
              {
                valor: 27,
                fala: '27 = 20 + 7: pulou o a₃. Use os dois termos logo antes do a₅.',
              },
              { valor: 7, fala: '7 = 20 − 13: a regra soma, não subtrai.' },
            ],
            outro: 'Some os dois termos logo antes do a₅.',
          },
        ],
        explanation: 'a₅ = 33: a sequência é 6, 7, 13, 20, 33.',
      },
      prever: {
        pergunta: 'Agora a₁ = 6 em vez de 4, e a₂ continua 7. Quanto o a₅ muda?',
        opcoes: ['Sobe 2', 'Sobe 4', 'Sobe 6'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa loja online, os clientes de cada mês são os do mês anterior mais os do retrasado. Mês 1: 40; mês 2: 60. E no mês 5?',
        metodos: [
          {
            t: 'Seguir a regra: 100, 160, 260',
            fala: 'É a mesma ideia da aula: cada mês soma os 2 anteriores. São 260 clientes no mês 5.',
          },
          {
            t: 'Somar 20 por mês: 60 + 3 × 20',
            fala: 'Isso trata como PA. A regra soma os 2 meses anteriores: o aumento cresce a cada mês.',
          },
          {
            t: 'Perguntar ao setor de vendas',
            fala: 'Faz sentido na loja, mas não responde: a resposta sai da regra, mês a mês.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante os 260?',
        razoes: [
          {
            t: 'Todo número que cresce aumenta sempre do mesmo tanto.',
            porque: 'Não aqui: de 40 para 60 sobe 20; de 160 para 260 sobe 100.',
          },
          {
            t: 'Com os meses 1 e 2 dados, a regra decide cada mês seguinte, um por vez.',
            porque: '',
          },
          {
            t: 'Basta somar os 2 primeiros meses e multiplicar por 5.',
            porque: '100 × 5 = 500, e o mês 5 tem 260: a regra soma mês a mês, não multiplica.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // ── Aula 42 · Passar de exemplos para uma prova (`aula_vis_inducao`)
  // Antes: os 7 primeiros ímpares (49) e o passo com k = 4 (16 + 9 = 25), os do protótipo do
  // Visionário; o retorno do 14 dizia "O quadrado tem 7 linhas de 7" (a conta pronta). O
  // Visionário 10 usa 6 camadas (36) e k = 6.
  // Agora: os 5 primeiros ímpares, embaralhados (7, 3, 9, 1, 5) → 25 = 5² (a previsão “passa de
  // 20?” passa). Momento 2: o passo com k = 5, do quadrado do momento 1 ao 6 × 6: 25 + 11 = 36; a
  // previsão pergunta se a camada nova é par ou ímpar (2k + 1 é sempre ímpar).
  42: [
    {
      hints: ['Comece pela camada menor. Cada camada abraça o quadrado de antes, com o canto.'],
      config: {
        cartoes: [7, 3, 9, 1, 5],
        plano: ['Camada nova em L', 'Até o lado 5', 'Somar tudo'],
      },
      solution: {
        total: 25,
        registro: [
          {
            certo: 25,
            erros: [
              { valor: 10, fala: '10 = 5 + 5 só conta dois lados. Conte todos os quadradinhos.' },
              { valor: 9, fala: '9 é só a última camada. Some todas, ou conte o quadrado.' },
              { valor: 16, fala: '16 é o quadrado 4 × 4: falta a camada 9.' },
              { valor: 30, fala: '30 = 5 × 6: confira quantas colunas o quadrado tem.' },
            ],
            outro: 'Conte os quadradinhos do quadrado pronto, linha por linha.',
          },
        ],
        explanation: 'Isso! 1 + 3 + 5 + 7 + 9 = 25 = 5².',
      },
      prever: {
        pergunta: 'Somando os 5 primeiros ímpares, o total passa de 20?',
        opcoes: ['Passa de 20', 'Não passa'],
        certo: 0,
      },
      situacao: {
        contexto:
          'Num prédio, quem recebe um aviso sempre repassa ao vizinho do andar de cima. O morador do 1º andar recebeu. O do 12º vai saber?',
        metodos: [
          {
            t: 'Base e passo: o 1º recebeu, e cada um repassa',
            fala: 'É a mesma ideia da aula: a base (1º andar) e o passo (ao de cima) levam a todos. Chega.',
          },
          {
            t: 'Conferir até o 4º andar e concluir',
            fala: 'Até o 4º são só 4 exemplos. O que garante o 12º é o passo valer em todo andar.',
          },
          {
            t: 'Ver se o do 12º está em casa',
            fala: 'Faz sentido no prédio, mas não responde: a pergunta é o que as duas condições garantem.',
          },
        ],
        metodoCerto: 0,
        pergunta: 'O que garante que o aviso chega ao 12º?',
        razoes: [
          {
            t: 'Já chegou a 4 andares sem falhar.',
            porque:
              '4 exemplos não bastam: o que leva ao 12º é repassar de qualquer andar ao de cima.',
          },
          {
            t: 'Prédios assim têm no máximo 12 andares.',
            porque: 'Isso nem está nos dados: com 30 andares, a cadeia também chegaria ao topo.',
          },
          {
            t: 'Começa no 1º e, de qualquer andar, passa ao de cima: a cadeia não para.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'O quadrado antigo tem lado k = 5. Qual camada leva ao lado k + 1?',
      hints: ['A camada nova tem dois braços de k e mais o canto. Conte cada parte.'],
      config: { k: 5, plano: ['Camada nova', 'Fechar o quadrado', 'Conferir com k = 5'] },
      solution: {
        total: 36,
        registro: [
          {
            certo: 36,
            erros: [
              { valor: 35, fala: '25 + 10 esquece o canto: a camada tem 11.' },
              { valor: 26, fala: '26 = 25 + 1: a camada nova tem 11 quadradinhos, não 1.' },
              {
                valor: 30,
                fala: '30 = 25 + 5 cobre um braço só: a camada tem dois braços e o canto.',
              },
              { valor: 11, fala: '11 é só a camada nova. Some a parte antiga também.' },
            ],
            outro: 'Some a parte antiga com a camada nova.',
          },
        ],
        explanation: 'k² + 2k + 1 = (k + 1)². Com k = 5: 25 + 11 = 36 = 6².',
      },
      prever: {
        pergunta:
          'Do 5 × 5 para o 6 × 6, a camada nova tem um número par ou ímpar de quadradinhos?',
        opcoes: ['Par', 'Ímpar'],
        certo: 1,
      },
      situacao: {
        contexto:
          'Numa equipe de 15 pessoas, quem aprende o sistema novo ensina um colega que não sabe. Ninguém aprendeu ainda. Todos vão aprender?',
        metodos: [
          {
            t: 'Sim: cada um ensina o próximo',
            fala: 'O passo existe, mas ninguém aprendeu: sem o 1º caso, a cadeia nem começa.',
          },
          {
            t: 'Conferir se alguém foi treinado primeiro',
            fala: 'É a mesma ideia da aula: sem a base, o passo não leva a ninguém. Assim, ninguém aprende.',
          },
          {
            t: 'Esperar o fim do mês',
            fala: 'Faz sentido no trabalho, mas não responde: a pergunta é o que a regra garante.',
          },
        ],
        metodoCerto: 1,
        pergunta: 'Por que a resposta é não?',
        razoes: [
          {
            t: '15 pessoas é gente demais para um treinamento.',
            porque: 'O número não importa: com um 1º treinado, o repasse chegaria aos 15.',
          },
          {
            t: 'Se todos vão aprender, então alguém já sabia antes.',
            porque: 'Isso usa a conclusão como premissa: parte do que se quer provar.',
          },
          {
            t: 'O passo só leva adiante se a cadeia começar: falta a base, o 1º que aprende.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
  ],
}
