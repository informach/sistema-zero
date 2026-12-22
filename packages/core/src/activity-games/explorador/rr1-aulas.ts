import { AULAS_VISIONARIO_BASE } from '../aulas-visionario'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type MudaRea, momentoDe, type PassoRea, realizador, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador do grupo rr1, que reaproveitam o brinquedo do
 * Visionário: R01←V01, R02←V03, R07←V12, R12←V03, R13←V13, R15←V02, R18←V12, R19←V21, R21←V04,
 * R24←V05, R26←V03, R30←V12, R39←V21 e R46←V21.
 *
 * Os protótipos (`gen-aulas-rea/rNN.py`, canvas de 19/12/2026) foram conferidos linha a linha
 * contra os do Visionário (`gen-aulas-vis/vNN.py`). Em todas as aulas mudam o tema (o do módulo
 * do Realizador), a previsão (`PREVER`) e o passo final: no lugar da fronteira, a situação nova
 * (`SITUACAO`). A fala da razão certa é a da festa (`explanation`). Por isso cada momento parte do
 * momento do Visionário e passa por `realizador`. O que mais mudou vai em `muda`:
 *
 * - R12 M1 (ciclo, Parte 5 do vídeo): a posição 24, que fecha o 8º bloco (`sobraZero`): registro
 *   “24 = 8 blocos de 3 + ☐” → 0, os erros 3 (outro bloco) e o resto, a estrela (sobra 0 não é o
 *   começo) e o círculo (meio do bloco); a 1ª fala, a dica, o “No vídeo:” e a festa.
 * - R18 M1 (tabela, Parte 5): 3 símbolos × 6 molduras (a 6ª é o pentágono), 18 − 1 = 17; os erros
 *   9, 17, 18 e 16; o “No vídeo:” e a festa.
 * - R26 M1 (ciclo, Parte 6): a posição 25 (8 blocos + 1: estrela) e o passo novo “Mesmo símbolo”
 *   (`mesmo`: de 26 a 30, só o 28 tem estrela); o plano de 4 passos, a régua até 30, o registro
 *   → 1 com os erros 3, 0 e o resto, os porquês do círculo e do quadrado; a 1ª fala, a dica, o
 *   “No vídeo:” e a festa.
 * - R30 M1 (tabela, Parte 2): 5 símbolos (o 5º é o raio) × 3 molduras, sem par proibido
 *   (`proibido: null`): registro “5 × 3 = ☐☐” → 15, os erros 8, 3 e 5; o plano “Todos os pares ·
 *   5 × 3 · Contar”, a 1ª fala, o “No vídeo:” e a festa.
 *
 * Nas outras aulas e nos momentos 2, o brinquedo, os números e as falas são os da base.
 */

const par = (
  aula: number,
  aulaVisionario: number,
  [m1, m2]: readonly [PassoRea, PassoRea],
  [muda1, muda2]: readonly [MudaRea?, MudaRea?] = [],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  realizador(momentoDe(AULAS_VISIONARIO_BASE, aulaVisionario, 1), temaRealizador(aula), m1, muda1),
  realizador(momentoDe(AULAS_VISIONARIO_BASE, aulaVisionario, 2), temaRealizador(aula), m2, muda2),
]

// ── O que muda no brinquedo de base ─────────────────────────────────────────────────────────

/** R12 M1: a posição 24 fecha o 8º bloco; a sobra é 0 e o símbolo, o quadrado. */
const R12_MUDA_M1: MudaRea = {
  prompt:
    'Estrela, círculo, quadrado... Qual fica na posição 24? Primeiro toque no bloco que se repete.',
  hints: ['Pule de bloco em bloco até o 24. Depois veja se sobra alguma posição.'],
  rever:
    'No vídeo: use o resto da posição na divisão por três; resto zero indica o terceiro símbolo.',
  explanation: 'Isso! 24 = 8 blocos de 3 + 0. Sem sobra, o 24 fecha o bloco: quadrado.',
  config: { posicao: 24, sobraZero: true },
  solution: {
    figura: 'quadrado',
    registro: [
      {
        certo: 0,
        erros: [
          { valor: 3, fala: 'Com mais 3 seria outro bloco, até o 27. O 8º bloco já chega ao 24.' },
        ],
        outro: 'Veja onde termina o 8º bloco. Passa alguma posição até o 24?',
      },
    ],
    realce: [
      { lacuna: 0, valor: 3, marca: 'outro' },
      { lacuna: 0, marca: 'ultimo' },
    ],
    porques: [
      {
        figura: 'estrela',
        text: 'Sobra 0 não é o começo: o 24 fecha o 8º bloco. A estrela volta no 25.',
        marca: 'ultimo',
      },
      {
        figura: 'circulo',
        text: 'Círculo fica no meio do bloco. Sobra 0: o 24 fecha o bloco.',
        marca: 'meio',
      },
    ],
  },
}

/** R18 M1: 3 símbolos × 6 molduras (mais o pentágono), um proibido: 18 − 1 = 17. */
const R18_MUDA_M1: MudaRea = {
  rever: 'No vídeo: 3 símbolos e 6 molduras. Conte todos os pares e tire o proibido.',
  explanation: 'Isso! 18 pares ao todo, menos 1 proibido: 17.',
  config: {
    simbolos: ['estrela', 'lua', 'coracao'],
    molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono', 'pentagono'],
  },
  solution: {
    lacunas: [
      {
        certo: 18,
        erros: [
          { valor: 9, fala: '3 mais 6 conta as peças, não os pares. Cada linha tem 6 casas.' },
          {
            valor: 17,
            fala: '17 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
          },
        ],
        outro: 'Conte as casas: 3 linhas de 6.',
      },
      {
        certo: 17,
        erros: [
          { valor: 18, fala: '18 conta o proibido também. Tire só ele.' },
          { valor: 16, fala: 'Só um par é proibido. Tire só ele, não dois.' },
        ],
        outro: 'Confira: 18 menos o par proibido.',
      },
    ],
    proximos: ['Isso, 18 pares ao todo. Agora tire o proibido: 18 − 1.'],
  },
}

/** R26 M1: a posição 25 (sobra 1: estrela) e o passo “Mesmo símbolo”, de 26 a 30 (o 28). */
const R26_MUDA_M1: MudaRea = {
  prompt: 'Estrela, círculo, quadrado... O 25 tem estrela? Primeiro toque no bloco que se repete.',
  hints: ['Pule de bloco em bloco sem passar do 25. Depois veja quantas posições sobram.'],
  rever: 'No vídeo: posições com diferença múltipla de três têm o mesmo símbolo: 25 e 28.',
  explanation: 'Isso! 25 e 28 têm estrela: a diferença, 3, é um bloco inteiro.',
  config: {
    posicao: 25,
    mesmo: { de: 26, ate: 30 },
    plano: ['O bloco', 'Pular blocos', 'A sobra', 'Mesmo símbolo'],
  },
  solution: {
    figura: 'estrela',
    registro: [
      {
        certo: 1,
        erros: [
          { valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 27.' },
          { valor: 0, fala: 'Os blocos param no 24, e o 25 vem depois: sobra alguma posição.' },
        ],
        outro: 'De 24 até 25 faltam quantas?',
      },
    ],
    realce: [
      { lacuna: 0, valor: 3, marca: 'outro' },
      { lacuna: 0, marca: 'sobra' },
    ],
    porques: [
      { figura: 'circulo', text: 'Sobra 1: é o 1º do bloco, não o 2º.', marca: 'sobra' },
      { figura: 'quadrado', text: 'O quadrado fecha o bloco. Sobra 1: é o 1º.', marca: 'sobra' },
    ],
    mesmo: {
      pedido: 'Isso: sobra 1, o 1º do bloco. Agora generalize: de 26 a 30, onde mais há estrela?',
      porques: [
        { posicao: 26, text: '26 − 25 = 1: anda 1 dentro do bloco. É círculo.' },
        { posicao: 27, text: '27 − 25 = 2: anda 2 dentro do bloco. É quadrado.' },
        { posicao: 29, text: '29 − 25 = 4: um bloco e mais 1. É círculo.' },
        {
          posicao: 30,
          text: '30 − 25 = 5, que não é múltiplo de 3. O 30 fecha bloco: quadrado.',
        },
      ],
    },
  },
}

/** R30 M1: 5 símbolos (mais o raio) × 3 molduras, sem proibido: 5 × 3 = 15. */
const R30_MUDA_M1: MudaRea = {
  prompt: 'Toque num símbolo para testar cada moldura. Aqui todo par vale.',
  rever: 'No vídeo: para cada símbolo há 3 molduras; 5 × 3 = 15.',
  explanation: 'Isso! 5 símbolos, cada um com 3 molduras: 5 × 3 = 15 pares.',
  config: {
    simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
    molduras: ['circulo', 'quadrado', 'triangulo'],
    proibido: null,
    contas: ['todos'],
    registro: [2],
    plano: ['Todos os pares', '5 × 3', 'Contar'],
  },
  solution: {
    lacunas: [
      {
        certo: 15,
        erros: [
          { valor: 8, fala: '5 mais 3 conta as peças, não os pares. Cada linha tem 3 casas.' },
          { valor: 3, fala: '3 é uma linha só. São 5 linhas de 3.' },
          { valor: 5, fala: '5 são os símbolos. Cada um faz 3 pares.' },
        ],
        outro: 'Conte as casas: 5 linhas de 3.',
      },
    ],
    proximos: [],
  },
}

// ── A previsão e a situação nova de cada momento (`PREVER` e `SITUACAO` do protótipo) ────────

const R01_M1: PassoRea = {
  prever: {
    perg: 'Com 0, 3 e 4, o maior número vai passar de 400?',
    ops: ['Passa de 400', 'Não passa'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um aplicativo pede um código de 3 dígitos usando 2, 7 e 0, cada um uma vez. Qual é o maior código possível?',
    metodos: [
      {
        t: 'Somar os dígitos: 2 + 7 + 0',
        fala: 'Somar dá 9, mas a pergunta é a posição: cada casa vale diferente.',
      },
      {
        t: 'Pôr o maior dígito na casa que vale mais',
        fala: 'É a mesma matemática da aula: 7 na centena, 2 na dezena, 0 na unidade. Dá 720.',
      },
      {
        t: 'Usar um código fácil de lembrar',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é sobre o valor das casas.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que esse caminho dá o maior código?',
    razoes: [
      {
        t: 'Cada casa vale 10 vezes a da direita: o maior dígito rende mais à esquerda.',
        porque: '',
      },
      {
        t: 'Porque códigos sempre começam pelo maior dígito.',
        porque:
          'Não há essa regra: 270 também é um código. 720 é o maior por causa do valor das casas.',
      },
      {
        t: 'Porque o zero não conta em nenhuma casa.',
        porque: 'O zero conta: em 720 ele ocupa a unidade e mantém o 7 nas centenas.',
      },
    ],
    certa: 0,
  },
}

const R01_M2: PassoRea = {
  prever: {
    perg: 'Agora o 3 vira 5. O maior número muda?',
    ops: ['Fica maior', 'Fica igual', 'Fica menor'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma conta de R$ 405 vai ser paga com notas de 100, de 10 e moedas de 1, usando o mínimo de peças. Quantas notas de 100?',
    metodos: [
      {
        t: 'Contar os algarismos de 405: 3',
        fala: '3 é quantos algarismos há, não quantas notas de 100.',
      },
      {
        t: 'Pagar com o que estiver na carteira',
        fala: 'Resolve na prática, mas não diz quantas notas de 100 o valor pede.',
      },
      {
        t: 'Ler o algarismo da casa das centenas',
        fala: 'É a mesma matemática da aula: o 4 está nas centenas. São 4 notas de 100.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante que são 4 notas de 100?',
    razoes: [
      {
        t: 'O 4 é o maior algarismo de 405.',
        porque: 'Em 459 o maior é 9, e ele está na unidade: o que conta é a casa, não o tamanho.',
      },
      { t: 'O 4 está na casa das centenas: vale 4 × 100 = 400.', porque: '' },
      {
        t: 'O zero do meio pode ser ignorado.',
        porque: 'Sem o zero, 405 viraria 45: o zero segura a casa das dezenas.',
      },
    ],
    certa: 1,
  },
}

const R02_M1: PassoRea = {
  prever: {
    perg: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
    ops: ['Começo', 'Meio', 'Fim'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma escala de trabalho repete manhã, tarde, noite, um turno por dia. O dia 1 é manhã. Qual turno cai no dia 23?',
    metodos: [
      {
        t: 'Dividir 23 por 3 e olhar a sobra',
        fala: 'É a mesma matemática da aula: 23 = 7 blocos de 3 + 2. Sobra 2: tarde.',
      },
      {
        t: 'Perguntar a quem já fez essa escala',
        fala: 'Faz sentido na vida, mas não responde: a escala tem regra, e a conta confere o dia.',
      },
      {
        t: 'Olhar o último algarismo: 3 é noite',
        fala: 'O algarismo final engana: o dia 13 também termina em 3 e cai de manhã.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que esse caminho serve?',
    razoes: [
      { t: 'A escala recomeça a cada 3 dias: os blocos inteiros não mudam o turno.', porque: '' },
      {
        t: 'Porque 23 é um número ímpar.',
        porque: 'Ser ímpar não decide: o dia 21 também é ímpar e cai à noite.',
      },
      {
        t: 'Porque dividir sempre resolve escala.',
        porque: 'Dividir por 7 daria outra sobra. Só serve dividir pelo tamanho do bloco: 3.',
      },
    ],
    certa: 0,
  },
}

const R02_M2: PassoRea = {
  prever: { perg: 'Na posição 30, o resto por 3 vai ser zero?', ops: ['Sim', 'Não'], certo: 0 },
  situacao: {
    contexto:
      'Na academia, a ficha repete perna, braço, costas, um treino por dia. O dia 1 é perna. Qual treino cai no dia 30?',
    metodos: [
      {
        t: 'Fazer o treino que der vontade no dia',
        fala: 'Faz sentido na vida, mas não responde: a ficha tem ordem, e a conta diz o treino.',
      },
      {
        t: 'Sobra 0: volta ao começo, perna',
        fala: 'Sobra 0 não é o 1º: o dia 30 fecha o 10º bloco. Perna volta no dia 31.',
      },
      {
        t: 'Dividir 30 por 3 e olhar a sobra',
        fala: 'É a mesma matemática da aula: 30 = 10 blocos de 3, sem sobra. Fecha o bloco: costas.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante que o dia 30 é costas?',
    razoes: [
      {
        t: 'Porque 30 é múltiplo de 10.',
        porque: 'Não decide: o dia 20 também é múltiplo de 10 e cai em braço.',
      },
      { t: 'Sem sobra, o dia 30 fecha um bloco: é o último dele, costas.', porque: '' },
      {
        t: 'Porque o mês tem 30 dias.',
        porque: 'O tamanho do mês não entra: num mês de 31 dias, o dia 30 também é costas.',
      },
    ],
    certa: 1,
  },
}

const R07_M1: PassoRea = {
  prever: {
    perg: '2 símbolos e 5 molduras: há mais de 7 pares?',
    ops: ['Mais de 7', 'Até 7'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma lanchonete tem 3 tipos de pão e 4 recheios, mas o pão integral não vai com atum. Quantos lanches diferentes dá para montar?',
    metodos: [
      {
        t: 'Multiplicar 3 × 4 e pronto',
        fala: '3 × 4 = 12 conta também o integral com atum, que não pode sair. Falta conferir o proibido.',
      },
      {
        t: 'Montar só os lanches de costume',
        fala: 'Faz sentido na vida, mas não responde: o costume não conta todas as opções do cardápio.',
      },
      {
        t: 'Contar todos os pares e tirar o proibido',
        fala: 'É a mesma matemática da aula: 3 × 4 = 12 pares, menos 1 proibido. São 11 lanches.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que esse caminho serve?',
    razoes: [
      {
        t: 'Porque cardápio de lanche sempre tem 11 opções.',
        porque: 'Não há essa regra: com 5 recheios seriam 3 × 5 − 1 = 14 lanches.',
      },
      { t: 'Cada pão vai com cada recheio uma vez; só o par proibido sai da conta.', porque: '' },
      {
        t: 'Porque basta somar 3 + 4 e tirar 1.',
        porque: '3 + 4 − 1 = 6, mas um pão só já monta 4 lanches: somar conta peças, não pares.',
      },
    ],
    certa: 1,
  },
}

const R07_M2: PassoRea = {
  prever: {
    perg: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
    ops: ['Passa', 'Não passa'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um técnico atende em 4 dias e 4 horários, mas sexta às 8h já está ocupado. Quantas opções de agendamento ainda existem?',
    metodos: [
      {
        t: 'Fazer a tabela dia × horário e riscar a ocupada',
        fala: 'É a mesma matemática da aula: 4 × 4 = 16 opções, menos a ocupada. São 15.',
      },
      {
        t: 'Somar 4 dias + 4 horários',
        fala: '4 + 4 = 8 conta dias e horários, não os encontros: só a segunda já tem 4 opções.',
      },
      {
        t: 'Marcar no primeiro horário livre',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas opções existem.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante que são 15?',
    razoes: [
      {
        t: 'Porque 15 é ímpar, e um horário saiu.',
        porque: 'Ser ímpar não prova nada: com 2 horários ocupados seriam 14.',
      },
      {
        t: 'Porque 4 × 4 dá 15 opções.',
        porque: '4 × 4 = 16. É a sexta às 8h que sai e deixa 15.',
      },
      { t: 'A tabela tem cada dia com cada horário uma vez; só a ocupada sai.', porque: '' },
    ],
    certa: 2,
  },
}

const R12_M1: PassoRea = {
  prever: {
    perg: 'Até a posição 24, quantos blocos de 3 cabem inteiros?',
    ops: ['7 blocos', '8 blocos', '9 blocos'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Num prédio, a limpeza da escada é um rodízio de 4 andares: 1º, 2º, 3º, 4º e recomeça. A semana 1 é do 1º. Quem cuida na semana 24?',
    metodos: [
      {
        t: 'Sobra 0: é a vez do 1º andar',
        fala: 'Sobra 0 não é o começo: a semana 24 fecha a 6ª volta. O 1º andar volta na 25.',
      },
      {
        t: 'Dividir 24 por 4 e olhar a sobra',
        fala: 'É a mesma matemática da aula: 24 = 6 voltas de 4, sem sobra. Fecha a volta: 4º andar.',
      },
      {
        t: 'Esperar o aviso no grupo do prédio',
        fala: 'Faz sentido na vida, mas não responde: o rodízio tem regra, e a conta diz de quem é a vez.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que é o 4º andar?',
    razoes: [
      {
        t: 'Porque 24 é par.',
        porque: 'Ser par não decide: a semana 22 também é par e cai no 2º andar.',
      },
      {
        t: 'Porque 24 dividido por 3 dá exato.',
        porque: 'O bloco aqui tem 4 andares, não 3. A semana 21 divide por 3 e cai no 1º andar.',
      },
      { t: 'O rodízio repete a cada 4 semanas: sem sobra, a 24 é a última da volta.', porque: '' },
    ],
    certa: 2,
  },
}

const R12_M2: PassoRea = {
  prever: {
    perg: 'Do 24 ao 30 são mais 6 posições. O símbolo muda?',
    ops: ['Muda', 'Continua quadrado'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Numa planilha, as linhas repetem as cores azul, cinza, branco. A linha 1 é azul. Qual é a cor da linha 30?',
    metodos: [
      {
        t: 'Ver a sobra de 30 na divisão por 3',
        fala: 'É a mesma matemática da aula: 30 = 10 blocos de 3, sem sobra. Fecha o bloco: branco.',
      },
      {
        t: 'Pegar a cor que mais aparece na tela',
        fala: 'Faz sentido na vida, mas não responde: as 3 cores se repetem igual; a vez vem da conta.',
      },
      {
        t: '30 ÷ 3 = 10: a 10ª cor',
        fala: '10 é quantos blocos cabem, não o lugar dentro do bloco. O lugar vem da sobra.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar na resposta?',
    razoes: [
      { t: 'A linha 30 fecha o 10º bloco, e todo bloco termina no branco.', porque: '' },
      {
        t: 'Porque 30 é um número redondo.',
        porque: 'Redondo não decide: a linha 10 também é redonda e é azul.',
      },
      {
        t: 'Porque a planilha começa no azul.',
        porque: 'O começo só diz o 1º do bloco. Quem decide a linha 30 é a sobra da divisão por 3.',
      },
    ],
    certa: 0,
  },
}

const R13_M1: PassoRea = {
  prever: {
    perg: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
    ops: ['Bastam', 'Precisa mais'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Numa gaveta escura há meias pretas e brancas, misturadas. Quantas meias tirar, sem olhar, para garantir 4 da mesma cor?',
    metodos: [
      {
        t: 'Pior caso: 3 de cada cor, e mais 1',
        fala: 'É a mesma matemática da aula: 3 pretas e 3 brancas são 6 sem 4 iguais. A 7ª garante.',
      },
      {
        t: 'Tirar 4: pode sair tudo da mesma cor',
        fala: 'Pode sair, mas não é garantido: 2 pretas e 2 brancas também são 4 meias.',
      },
      {
        t: 'Acender a luz e escolher',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas tirar sem olhar.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante 4 iguais com 7 meias?',
    razoes: [
      {
        t: 'Na média, 7 meias dão 3,5 de cada cor.',
        porque: 'Média não garante: o pior caso com 6 é 3 e 3, e nenhuma cor chega a 4.',
      },
      { t: 'Com 6, ainda pode ser 3 e 3; a 7ª meia força uma cor a ter 4.', porque: '' },
      {
        t: 'Porque são só 2 cores.',
        porque: 'As 2 cores entram na conta, mas sozinhas não dão o 7: são 2 × 3 + 1.',
      },
    ],
    certa: 1,
  },
}

const R13_M2: PassoRea = {
  prever: {
    perg: 'Com 4 caixas, precisa de 14 peças ou mais?',
    ops: ['Menos de 14', '14 ou mais'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Num grupo, cada pessoa nasceu numa das 4 estações do ano. Quantas pessoas garantem 4 nascidas na mesma estação?',
    metodos: [
      {
        t: 'Fazer uma enquete no grupo',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas pessoas garantem, em qualquer grupo.',
      },
      {
        t: '4 pessoas por estação: 4 × 4 = 16',
        fala: '16 garante, mas não é o menor: com 13 já não dá para ter só 3 em cada estação.',
      },
      {
        t: 'Pior caso: 3 por estação, e mais 1',
        fala: 'É a mesma matemática da aula: 3 × 4 = 12 ainda pode ter 3 em cada. A 13ª pessoa garante 4.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que dá para confiar em 13?',
    razoes: [
      { t: 'Com 12 pode haver 3 em cada estação; com 13, alguma passa de 3.', porque: '' },
      {
        t: 'Porque 13 é o dobro de 6, mais 1.',
        porque: 'É conta solta: 2 × 6 + 1 = 13 por acaso. O que conta é 4 estações × 3 + 1.',
      },
      {
        t: 'Porque cada estação tem 3 meses.',
        porque: 'Os meses não entram: com 6 estações seriam 6 × 3 + 1 = 19 pessoas.',
      },
    ],
    certa: 0,
  },
}

const R15_M1: PassoRea = {
  prever: {
    perg: 'Vão sobrar mais ou menos que 6 peças?',
    ops: ['Mais que 6', 'Menos que 6'],
    certo: 1,
  },
  situacao: {
    contexto:
      'De um salário de R$ 1.800, metade vai para o aluguel e 1/3 do que sobra vai para o mercado. Quanto fica livre?',
    metodos: [
      {
        t: 'Tirar 1/2 e 1/3 de R$ 1.800',
        fala: '1/3 de 1.800 é 600, mas o mercado é 1/3 do que sobrou: depois do aluguel, o inteiro é outro.',
      },
      {
        t: 'Gastar e ver o que sobra no fim do mês',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quanto fica livre antes de gastar.',
      },
      {
        t: 'Metade, depois 1/3 do que restou',
        fala: 'É a mesma matemática da aula: sobram 900; 1/3 de 900 é 300. Ficam R$ 600 livres.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que esse caminho serve?',
    razoes: [
      { t: 'Depois do aluguel, o inteiro passa a ser o que sobrou: R$ 900.', porque: '' },
      {
        t: 'Porque 1/2 + 1/3 = 2/5 do salário.',
        porque: 'Somar denominadores não vale: 1/2 + 1/3 = 5/6. E o terço nem é do salário todo.',
      },
      {
        t: 'Porque toda fração é do valor do começo.',
        porque: 'Não aqui: 1/3 de 1.800 daria R$ 600 de mercado, e sobrariam só R$ 300.',
      },
    ],
    certa: 0,
  },
}

const R15_M2: PassoRea = {
  prever: {
    perg: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
    ops: ['Sim, o dobro', 'Não'],
    certo: 0,
  },
  situacao: {
    contexto:
      'O tanque do carro tem 48 litros. A ida gasta metade, e a volta, 1/3 do que restou. Quantos litros sobram no tanque?',
    metodos: [
      {
        t: 'Atualizar o inteiro a cada etapa',
        fala: 'É a mesma matemática da aula: sobram 24; 1/3 de 24 é 8. Restam 16 litros.',
      },
      {
        t: 'Olhar o ponteiro do painel na volta',
        fala: 'Faz sentido na vida, mas não responde: o ponteiro mostra depois; a conta prevê antes de sair.',
      },
      {
        t: 'Somar 1/2 + 1/3 = 2/5 do tanque',
        fala: 'Somar denominadores não vale, e o 1/3 é do que restou, não do tanque cheio.',
      },
    ],
    metodoCerto: 0,
    perg: 'Como conferir os 16 litros?',
    razoes: [
      {
        t: 'A volta gasta menos que a ida.',
        porque: 'Gastar menos não diz quanto: com 1/4 do resto na volta, sobrariam 18 litros.',
      },
      {
        t: 'O tanque fica abaixo da metade.',
        porque: 'Abaixo da metade não dá o número: 10 ou 20 litros também ficam abaixo de 24.',
      },
      { t: 'Reconstruindo: 16 que sobram + 8 da volta + 24 da ida = 48 litros.', porque: '' },
    ],
    certa: 2,
  },
}

const R18_M1: PassoRea = {
  prever: {
    perg: '3 símbolos, 6 molduras e 1 par proibido. Passa de 15 pares?',
    ops: ['Passa de 15', 'Até 15'],
    certo: 0,
  },
  situacao: {
    contexto:
      'O uniforme da loja combina 1 de 4 camisas com 1 de 3 calças. Camisa verde com calça bege não pode. Quantas combinações valem?',
    metodos: [
      {
        t: 'Somar as peças: 4 + 3 − 1',
        fala: '4 + 3 − 1 = 6 conta peças, não combinações: cada camisa vai com as 3 calças.',
      },
      {
        t: 'Contar todas, 4 × 3, e tirar a proibida',
        fala: 'É a mesma matemática da aula: 4 × 3 = 12 combinações, menos 1 proibida. Valem 11.',
      },
      {
        t: 'Vestir o que estiver limpo no dia',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas combinações valem.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que esse caminho serve?',
    razoes: [
      {
        t: 'Porque tirar 1 no fim sempre acerta a conta.',
        porque: 'Só porque há 1 combinação proibida. Com 2 proibidas, seriam 12 − 2 = 10.',
      },
      {
        t: 'Porque há mais camisas que calças.',
        porque: 'Com 3 camisas e 4 calças daria o mesmo: 3 × 4 = 12, menos 1. A ordem não muda.',
      },
      { t: 'Cada camisa vai com cada calça: 4 × 3 conta todas, e só a proibida sai.', porque: '' },
    ],
    certa: 2,
  },
}

const R18_M2: PassoRea = {
  prever: {
    perg: 'Agora 4 × 4, com 1 proibido. Dá mais ou menos que os 17 de antes?',
    ops: ['Mais que 17', 'Menos que 17', 'Igual'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Um restaurante monta pratos com 1 de 5 carnes e 1 de 3 acompanhamentos. 2 desses pratos saíram do cardápio. Quantos restam?',
    metodos: [
      {
        t: 'Perguntar ao cozinheiro o que mais sai',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos pratos ainda existem.',
      },
      {
        t: 'Tirar 2 carnes: 3 × 3',
        fala: '3 × 3 = 9 tira 6 pratos, as carnes inteiras. Só 2 pratos saíram, não 2 carnes.',
      },
      {
        t: 'Fazer 5 × 3 e tirar os 2 que saíram',
        fala: 'É a mesma matemática da aula: 5 × 3 = 15 pratos, menos 2 fora do cardápio. Restam 13.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante que restam 13?',
    razoes: [
      {
        t: '5 × 3 conta cada prato uma vez; tirar os 2 que saíram deixa os que valem.',
        porque: '',
      },
      {
        t: 'Porque 13 é ímpar, como 15.',
        porque: 'Ser ímpar não prova nada: se saíssem 3 pratos, o certo seria 12, um número par.',
      },
      {
        t: 'Porque contar o que falta é sempre mais rápido.',
        porque: 'Rapidez não garante: a conta vale porque 5 × 3 inclui cada prato uma única vez.',
      },
    ],
    certa: 0,
  },
}

const R19_M1: PassoRea = {
  prever: {
    perg: 'Todo triângulo é listrado e o cartão é triângulo. "É listrado" é:',
    ops: ['Certeza', 'Só uma possibilidade'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Uma loja garante: toda compra acima de R$ 200 tem frete grátis. Sua compra deu R$ 250. O frete vai ser cobrado?',
    metodos: [
      {
        t: 'Ligar para a loja e perguntar',
        fala: 'Faz sentido na vida, mas não responde: a regra escrita já garante a resposta.',
      },
      {
        t: 'Dizer que não dá para saber',
        fala: 'Dá para saber: a regra fala de toda compra acima de 200, e 250 está nesse grupo.',
      },
      {
        t: 'Aplicar a regra: 250 passa de 200',
        fala: 'É a mesma matemática da aula: a regra vale para toda compra acima de 200. O frete é grátis.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante o frete grátis?',
    razoes: [
      {
        t: 'A maioria das lojas dá frete grátis.',
        porque: 'Isso é costume, não garantia: sem a regra, a loja poderia cobrar o frete.',
      },
      { t: 'A regra vale para toda compra acima de 200, e R$ 250 está nesse grupo.', porque: '' },
      {
        t: 'Quem tem frete grátis sempre gastou mais de 200.',
        porque: 'Isso inverte a regra: uma promoção pode dar frete grátis numa compra de R$ 80.',
      },
    ],
    certa: 1,
  },
}

const R19_M2: PassoRea = {
  prever: {
    perg: 'Agora o cartão é listrado. "É triângulo" passa a ser:',
    ops: ['Certeza', 'Só uma possibilidade'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Na empresa, todo funcionário do turno da noite recebe adicional. Um contracheque veio com adicional. A pessoa precisa ser da noite?',
    metodos: [
      {
        t: 'Achar um caso com adicional fora da noite',
        fala: 'É a mesma matemática da aula: hora extra de dia também paga adicional. Não precisa ser da noite.',
      },
      {
        t: 'Inverter: quem tem adicional é da noite',
        fala: 'Isso troca a regra de lado: ela fala do turno da noite, não de todo adicional.',
      },
      {
        t: 'Perguntar a um colega como funciona',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a regra obriga.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar na resposta "não precisa"?',
    razoes: [
      {
        t: 'Quase todo mundo com adicional trabalha à noite.',
        porque:
          '"Quase todos" não é "todos": um caso de dia com adicional já basta para dizer não.',
      },
      {
        t: 'A regra vale nos dois sentidos.',
        porque: 'Não vale: todo triângulo é listrado, e mesmo assim existe quadrado listrado.',
      },
      { t: 'Um caso que respeita a regra e não é da noite mostra que não precisa.', porque: '' },
    ],
    certa: 2,
  },
}

const R21_M1: PassoRea = {
  prever: {
    perg: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
    ops: ['Mais de 100 m', 'Menos de 100 m'],
    certo: 1,
  },
  situacao: {
    contexto:
      'A planta de um apartamento está na escala 1 : 50. A sala mede 8 cm na planta. Quantos metros ela tem de verdade?',
    metodos: [
      {
        t: 'Medir a sala com passos',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a planta informa.',
      },
      {
        t: 'Fazer 8 × 50 = 400 e dizer 400 m',
        fala: '400 está em cm, a unidade da planta. 400 cm são 4 m, não 400 m.',
      },
      {
        t: 'Fazer 8 × 50 cm e passar para metros',
        fala: 'É a mesma matemática da aula: 8 × 50 = 400 cm, que são 4 m.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que esse caminho serve?',
    razoes: [
      {
        t: 'Porque planta de casa sempre usa metros.',
        porque: 'A escala 1 : 50 não tem unidade: 1 cm vale 50 cm. O metro só entra ao converter.',
      },
      { t: 'Cada cm da planta vale 50 cm reais; depois, 100 cm = 1 m.', porque: '' },
      {
        t: 'Porque multiplicar sempre aumenta a medida.',
        porque: 'Aumentar não basta: 8 × 5 também aumenta e dá 40 cm, que está errado.',
      },
    ],
    certa: 1,
  },
}

const R21_M2: PassoRea = {
  prever: {
    perg: 'A escala passou para 1 : 4000. E a distância de verdade?',
    ops: ['Dobra', 'Fica igual', 'Cai pela metade'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Um táxi cobra R$ 5 fixos mais R$ 3 por km. Uma corrida de 4 km custou R$ 17. Uma de 8 km vai custar R$ 34?',
    metodos: [
      {
        t: 'Refazer a conta: 5 + 8 × 3',
        fala: 'É a mesma matemática da aula: só a parte por km é proporcional. 5 + 24 = R$ 29.',
      },
      {
        t: 'Dobrar o preço: 2 × 17 = 34',
        fala: 'Dobrar paga os R$ 5 fixos duas vezes, mas eles entram uma vez só. Dá R$ 29.',
      },
      {
        t: 'Lembrar quanto pagou da última vez',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o preço com estas tarifas.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que decide se dá para dobrar?',
    razoes: [
      {
        t: 'Corridas maiores sempre custam o dobro.',
        porque: '4 km custam R$ 17 e 8 km custam R$ 29: a parte fixa de R$ 5 não dobra.',
      },
      {
        t: 'Os dois números são inteiros.',
        porque: '17 e 34 são inteiros, e mesmo assim o dobro falha: o problema é a parte fixa.',
      },
      { t: 'Só dobra se a razão preço por km for constante, sem parte fixa.', porque: '' },
    ],
    certa: 2,
  },
}

const R24_M1: PassoRea = {
  prever: {
    perg: 'Os sinais voltam a tocar juntos antes de 1 minuto?',
    ops: ['Antes', 'Depois'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Para um evento no trabalho, copos vêm em pacotes de 8 e pratos em pacotes de 12. Qual a menor quantidade igual de copos e pratos?',
    metodos: [
      {
        t: 'Multiplicar: 8 × 12 = 96',
        fala: '96 também serve, mas não é a menor: 24 já aparece nas duas listas.',
      },
      {
        t: 'Comprar a mais e guardar o que sobrar',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é a menor quantidade igual.',
      },
      {
        t: 'Listar múltiplos de 8 e de 12 até coincidir',
        fala: 'É a mesma matemática da aula: 8, 16, 24 e 12, 24. O MMC é 24: 3 pacotes e 2 pacotes.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante que 24 é a menor quantidade?',
    razoes: [
      { t: '24 é o primeiro número que aparece nas duas listas de múltiplos.', porque: '' },
      {
        t: 'Porque 24 é o dobro de 12.',
        porque:
          'Ser o dobro é coincidência: com 8 e 10, o dobro de 10 é 20, e 20 não é múltiplo de 8.',
      },
      {
        t: 'Porque 8 + 12 = 20 fica perto de 24.',
        porque: 'Somar não dá múltiplo: 20 copos seriam 2 pacotes e meio de 8.',
      },
    ],
    certa: 0,
  },
}

const R24_M2: PassoRea = {
  prever: {
    perg: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
    ops: ['Antes', 'Só em 16 × 24'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Numa oficina, o óleo de uma máquina é trocado a cada 6 semanas e o filtro a cada 8. Hoje trocaram os dois. Quando trocam juntos de novo?',
    metodos: [
      {
        t: 'Achar o MMC: múltiplos de 6 e de 8',
        fala: 'É a mesma matemática da aula: 6, 12, 18, 24 e 8, 16, 24. Juntos de novo em 24 semanas.',
      },
      {
        t: 'Somar os prazos: 6 + 8 = 14',
        fala: 'Na semana 14 não há troca nenhuma: 14 não é múltiplo de 6 nem de 8.',
      },
      {
        t: 'Trocar tudo junto quando lembrar',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quando as duas trocas caem juntas.',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que dá para confiar em 24 semanas?',
    razoes: [
      {
        t: 'Porque 6 × 8 = 48, e a metade é 24.',
        porque:
          'A metade é coincidência: com 3 e 5 semanas, a metade de 15 é 7,5, e o encontro é em 15.',
      },
      { t: '24 é múltiplo de 6 e de 8, e nenhum número menor é.', porque: '' },
      {
        t: 'Porque 24 é múltiplo do prazo maior, 8.',
        porque: '16 também é múltiplo de 8, mas não de 6: precisa ser múltiplo dos dois.',
      },
    ],
    certa: 1,
  },
}

const R26_M1: PassoRea = {
  prever: {
    perg: 'O 25 tem estrela. De 26 a 30, quantas posições também têm?',
    ops: ['Nenhuma', 'Uma', 'Duas'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma escala repete sempre: manhã, tarde, noite. O dia 1 é de manhã. Em quais dias, de 10 a 15, o turno é de manhã?',
    metodos: [
      {
        t: 'Ver quais diferem do dia 1 por múltiplo de 3',
        fala: 'É a mesma matemática da aula: 10 − 1 = 9 e 13 − 1 = 12. Manhã nos dias 10 e 13.',
      },
      {
        t: 'Os dias que terminam em 1: só o 11',
        fala: 'O final do número não decide: 11 − 1 = 10, que não é múltiplo de 3. O 11 é tarde.',
      },
      {
        t: 'Conferir a escala do mês passado',
        fala: 'Faz sentido na vida, mas não responde: o mês passado pode ter começado em outro turno.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante que 10 e 13 são de manhã?',
    razoes: [
      {
        t: 'Porque 10 e 13 estão perto um do outro.',
        porque: '11 e 12 estão ainda mais perto, e são tarde e noite.',
      },
      {
        t: 'Testei os dias 1, 4 e 7, e deu certo.',
        porque:
          'Testar casos ajuda, mas não prova. O que garante é o bloco de 3 que se repete sempre.',
      },
      { t: 'O turno repete a cada 3 dias: diferença múltipla de 3, mesmo turno.', porque: '' },
    ],
    certa: 2,
  },
}

const R26_M2: PassoRea = {
  prever: {
    perg: 'Se o 25 tem estrela, o 30 também tem?',
    ops: ['Tem estrela', 'Não tem'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Um aplicativo de treino repete 3 exercícios: flexão, agachamento, prancha. Qual é o 30º exercício do mês?',
    metodos: [
      {
        t: 'Fazer o que tiver vontade no dia',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que a sequência marca no 30º.',
      },
      {
        t: '30 é par: cai no 2º, o agachamento',
        fala: 'Par ou ímpar não decide: o bloco tem 3. 30 ÷ 3 = 10, sem sobra.',
      },
      {
        t: 'Dividir 30 por 3 e olhar o resto',
        fala: 'É a mesma matemática da aula: 30 = 10 blocos de 3, resto 0. É o 3º: prancha.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que o resto 0 leva à prancha?',
    razoes: [
      { t: 'Resto 0 quer dizer que o 30 fecha um bloco: é o último, a prancha.', porque: '' },
      {
        t: 'Porque o resto 0 indica o primeiro do bloco.',
        porque:
          'Resto 1 é o primeiro: 1º, 4º, 7º. Os que fecham bloco, como 3º, 6º e 30º, têm resto 0.',
      },
      {
        t: 'Porque 30 é um número redondo.',
        porque: 'Redondo não decide: 20 = 6 blocos de 3 + 2, e o 20º é o agachamento.',
      },
    ],
    certa: 0,
  },
}

const R30_M1: PassoRea = {
  prever: {
    perg: 'Cada símbolo vai com 3 molduras. O total sai de qual conta?',
    ops: ['5 + 3', '5 × 3'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma lanchonete monta lanches com 1 de 4 pães e 1 de 6 recheios. Quantos lanches diferentes ela pode anunciar?',
    metodos: [
      {
        t: 'Somar as opções: 4 + 6',
        fala: '4 + 6 = 10 conta as opções, não os lanches. Cada pão vai com cada um dos 6 recheios.',
      },
      {
        t: 'Contar os lanches que mais saem',
        fala: 'Faz sentido no balcão, mas não responde: a pergunta é quantos lanches diferentes existem.',
      },
      {
        t: 'Cada pão com cada recheio: 4 × 6',
        fala: 'É a mesma matemática da aula: 4 linhas de 6. São 24 lanches diferentes.',
      },
    ],
    metodoCerto: 2,
    perg: 'Por que multiplicar dá todos os lanches?',
    razoes: [
      {
        t: 'Cada um dos 4 pães combina com os 6 recheios: 4 linhas de 6, sem repetir.',
        porque: '',
      },
      {
        t: 'Multiplicar sempre dá mais que somar.',
        porque:
          'Nem sempre: 1 × 6 = 6 é menos que 1 + 6 = 7. Multiplica porque cada pão vai com cada recheio.',
      },
      {
        t: 'São duas escolhas, então o total dobra.',
        porque: 'Dobrar daria 2 × 10 = 20. Cada um dos 4 pães abre 6 recheios: 4 × 6.',
      },
    ],
    certa: 0,
  },
}

const R30_M2: PassoRea = {
  prever: {
    perg: 'Agora há 1 par proibido. Ele tira quantos pares da tabela?',
    ops: ['Só 1', 'Uma linha inteira'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Para chegar ao trabalho, você pega 1 de 3 ônibus e depois 1 de 4 trens. Um ônibus não conecta com um trem. Quantos trajetos servem?',
    metodos: [
      {
        t: 'Tirar um ônibus inteiro: 3 × 4 − 4',
        fala: 'Só aquele par não conecta. 12 − 4 joga fora 3 trajetos que servem.',
      },
      {
        t: 'Todos menos o que não serve: 3 × 4 − 1',
        fala: 'É a mesma matemática da aula: 3 × 4 = 12 trajetos, menos o que não conecta: 11.',
      },
      {
        t: 'Ir sempre pelo trajeto de costume',
        fala: 'Faz sentido no dia a dia, mas não responde: a pergunta é quantos trajetos servem.',
      },
    ],
    metodoCerto: 1,
    perg: 'O que garante que são 11 trajetos?',
    razoes: [
      {
        t: 'Um par que não conecta tira o ônibus inteiro.',
        porque: 'Esse ônibus ainda conecta com os outros 3 trens: só aquele par sai.',
      },
      {
        t: 'Porque 3 + 4 + 4 = 11.',
        porque:
          'Bate por acaso: com 2 pares que não conectam, 3 + 4 + 4 ainda daria 11, mas são 10.',
      },
      { t: 'A tabela 3 × 4 tem 12 trajetos, cada um uma vez; só 1 par sai: 11.', porque: '' },
    ],
    certa: 2,
  },
}

const R39_M1: PassoRea = {
  prever: {
    perg: 'O cartão é triângulo. Dá para saber como ele é por dentro sem virar?',
    ops: ['Dá, pela regra', 'Só virando'],
    certo: 0,
  },
  situacao: {
    contexto:
      'Regras do condomínio: toda vaga coberta tem tomada, e toda vaga com tomada aceita carro elétrico. A vaga 12 é coberta. Aceita?',
    metodos: [
      {
        t: 'Encadear: coberta → tomada → elétrico',
        fala: 'É a mesma dedução da aula, em cadeia: coberta dá tomada, e tomada dá carro elétrico. Aceita.',
      },
      {
        t: 'Não dá para saber se a vaga tem tomada',
        fala: 'Dá, sim: a 1ª regra garante a tomada em toda vaga coberta. Aí a 2ª regra vale.',
      },
      {
        t: 'Perguntar ao síndico',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que as regras garantem.',
      },
    ],
    metodoCerto: 0,
    perg: 'O que garante a resposta?',
    razoes: [
      { t: 'Cada regra vale para todas: a 12 entra na 1ª, e o resultado entra na 2ª.', porque: '' },
      {
        t: 'Vagas cobertas costumam ser as melhores.',
        porque:
          'Costume não garante: o que liga coberta a elétrico são as 2 regras, uma após a outra.',
      },
      {
        t: 'Toda vaga que aceita elétrico é coberta.',
        porque:
          'Isso é a recíproca, que ninguém disse: uma vaga descoberta com tomada também aceita.',
      },
    ],
    certa: 0,
  },
}

const R39_M2: PassoRea = {
  prever: {
    perg: 'Agora a pista vem ao contrário: o cartão é listrado. A conclusão continua garantida?',
    ops: ['Continua', 'Não continua'],
    certo: 1,
  },
  situacao: {
    contexto:
      'O procedimento do estoque manda todo item vencido para a caixa vermelha. Um item está na caixa vermelha. Ele está vencido, com certeza?',
    metodos: [
      {
        t: 'Sim: a caixa vermelha é dos vencidos',
        fala: 'Isso troca a hipótese: o procedimento diz vencido → vermelha, e não vermelha → vencido.',
      },
      {
        t: 'Ver se outro item pode ir para a vermelha',
        fala: 'É a mesma ideia da aula: um item avariado na vermelha não quebra o procedimento. Não é certeza.',
      },
      {
        t: 'Cheirar o produto para ver',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que o procedimento garante.',
      },
    ],
    metodoCerto: 1,
    perg: 'Por que dá para confiar na resposta?',
    razoes: [
      {
        t: 'A maioria dos itens da caixa vermelha está vencida.',
        porque: 'Maioria não é todos: 1 item avariado na vermelha já basta para dizer não.',
      },
      {
        t: '"Vencido → vermelha" e "vermelha → vencido" dizem a mesma coisa.',
        porque: 'Não dizem: um item avariado na vermelha cumpre a 1ª frase e derruba a 2ª.',
      },
      { t: 'O procedimento só diz para onde vão os vencidos: não proíbe outros ali.', porque: '' },
    ],
    certa: 2,
  },
}

const R46_M1: PassoRea = {
  prever: {
    perg: 'A regra diz "todo triângulo é listrado". Pode existir um triângulo liso?',
    ops: ['Pode', 'Não pode'],
    certo: 1,
  },
  situacao: {
    contexto:
      'No contrato, toda parcela paga depois do dia 10 tem multa de R$ 5. A parcela de março foi paga no dia 14. Ela tem multa?',
    metodos: [
      {
        t: 'Lembrar se já pagou multa antes',
        fala: 'Faz sentido na vida, mas não responde: quem decide é a regra para esta parcela.',
      },
      {
        t: 'Nem toda parcela tem multa: então não',
        fala: 'Nem toda tem, mas a regra fala de toda parcela paga depois do dia 10. E 14 é depois.',
      },
      {
        t: 'Aplicar o "toda": 14 é depois do dia 10',
        fala: 'É a mesma lógica da aula: toda parcela depois do dia 10 tem multa, e 14 > 10. Tem multa de R$ 5.',
      },
    ],
    metodoCerto: 2,
    perg: 'O que garante a multa?',
    razoes: [
      {
        t: '14 é maior que 10 e é par.',
        porque: 'Ser par não importa: paga no dia 13, ímpar, a parcela também teria multa.',
      },
      { t: '"Toda" não deixa exceção: qualquer parcela paga depois do dia 10 entra.', porque: '' },
      {
        t: 'Quem atrasa uma vez sempre paga multa.',
        porque: 'A regra é por parcela: uma outra paga no dia 8 não teria multa.',
      },
    ],
    certa: 1,
  },
}

const R46_M2: PassoRea = {
  prever: {
    perg: 'Se é triângulo, então é listrado. E "se é listrado, então é triângulo" também vale?',
    ops: ['Vale também', 'Não vale'],
    certo: 1,
  },
  situacao: {
    contexto:
      'O gerente diz: todos os 8 caixas aceitam cartão. Um cliente quer mostrar que ele está errado. O que basta mostrar?',
    metodos: [
      {
        t: 'Achar 1 caixa que não aceita cartão',
        fala: 'É a mesma lógica da aula: para negar "todos", basta 1 contraexemplo. Um caixa sem cartão.',
      },
      {
        t: 'Mostrar que nenhum caixa aceita cartão',
        fala: 'É mais do que precisa: com 7 aceitando e 1 não, o gerente já errou.',
      },
      {
        t: 'Juntar reclamações de outros clientes',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o que derruba o "todos".',
      },
    ],
    metodoCerto: 0,
    perg: 'Por que 1 caixa basta?',
    razoes: [
      {
        t: '1 em 8 é pouco e não muda a média.',
        porque: 'Não é média: "todos" cai com 1 caixa fora, seja em 8 ou em 100.',
      },
      {
        t: '"Todos" e "nenhum" são o contrário um do outro.',
        porque: 'Não são a negação: com 7 aceitando e 1 não, as duas frases são falsas.',
      },
      { t: 'Negar "todos aceitam" é dizer "pelo menos 1 não aceita".', porque: '' },
    ],
    certa: 2,
  },
}

export const RR1_AULAS: AulasFaiscaDoGrupo = {
  // R01 · As casas do número (base V01)
  1: par(1, 1, [R01_M1, R01_M2]),
  // R02 · A posição no ciclo (base V03)
  2: par(2, 3, [R02_M1, R02_M2]),
  // R07 · A tabela dos pares (base V12)
  7: par(7, 12, [R07_M1, R07_M2]),
  // R12 · A posição no ciclo, sobra zero (base V03; muda o M1)
  12: par(12, 3, [R12_M1, R12_M2], [R12_MUDA_M1]),
  // R13 · O pior caso nas caixas (base V13)
  13: par(13, 13, [R13_M1, R13_M2]),
  // R15 · A barra que se reparte (base V02)
  15: par(15, 2, [R15_M1, R15_M2]),
  // R18 · A tabela dos pares, 3 × 6 (base V12; muda o M1)
  18: par(18, 12, [R18_M1, R18_M2], [R18_MUDA_M1]),
  // R19 · Pistas e contraexemplo: certeza × possibilidade (base V21)
  19: par(19, 21, [R19_M1, R19_M2]),
  // R21 · A escala do mapa (base V04)
  21: par(21, 4, [R21_M1, R21_M2]),
  // R24 · Os sinais que coincidem (base V05)
  24: par(24, 5, [R24_M1, R24_M2]),
  // R26 · A posição no ciclo e o mesmo símbolo (base V03; muda o M1)
  26: par(26, 3, [R26_M1, R26_M2], [R26_MUDA_M1]),
  // R30 · A tabela dos pares, 5 × 3 sem proibido (base V12; muda o M1)
  30: par(30, 12, [R30_M1, R30_M2], [R30_MUDA_M1]),
  // R39 · Pistas e contraexemplo: dedução em cadeia (base V21)
  39: par(39, 21, [R39_M1, R39_M2]),
  // R46 · Pistas e contraexemplo: “todo”, a recíproca e a negação (base V21)
  46: par(46, 21, [R46_M1, R46_M2]),
}
