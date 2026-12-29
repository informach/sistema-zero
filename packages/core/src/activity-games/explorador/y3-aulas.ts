import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoRea, reaConfig, reaSolucao, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador com as mecânicas novas do grupo y3, com as falas, os
 * números, as previsões e as situações novas dos protótipos do canvas de 19/12/2026
 * (`gen-aulas-rea/r08.py`, `r09.py`, `r16.py`). Nenhuma reaproveita brinquedo de outro curso:
 * - R08 (nova, `aula_rea_mediana`): ideia do C11 do Construtor e do E08 do Explorador (ler o
 *   gráfico), refeita com a escala de 2 em 2 e a fila em ordem;
 * - R09 (nova, `aula_rea_balanca`): a balança do C05 do Construtor (que veio do E09), refeita com
 *   caixas iguais e pesos de 1 kg;
 * - R16 (nova, `aula_rea_giros`): ideia do C07 do Construtor e do E06 do Explorador, a roda de
 *   quarto em quarto de volta.
 * O `prompt` é a primeira fala do Zappy no momento (depois da previsão); `hints`, a dica do
 * momento; `rever`, a frase do vídeo; a `explanation` da solução e a fala da razão certa da
 * situação, a fala da festa (no momento 1, `MSG.ok`; no momento 2, `MSG.fim`).
 */

/** Um momento: os textos, a config e a solução do brinquedo, mais o passo do Realizador. */
function momento(
  aula: number,
  textos: Readonly<{ prompt: string; hint: string; rever: string; festa: string }>,
  config: Record<string, unknown>,
  solution: Record<string, unknown>,
  passo: PassoRea,
): AulaFaiscaMomento {
  return {
    prompt: textos.prompt,
    hints: [textos.hint],
    rever: textos.rever,
    config: {
      ...config,
      tema: temaRealizador(aula),
      ...reaConfig(passo),
    } as unknown as FaiscaGameConfig,
    solution: {
      ...solution,
      explanation: textos.festa,
      ...reaSolucao(passo, textos.festa),
    } as unknown as FaiscaGameSolution,
  }
}

// ── R08 · A medida do centro ────────────────────────────────────────────────────────────────
const OK_08 = 'Isso! Em ordem, 2, 4 e 9: a mediana é 4, a medida do centro.'
const FIM_08 = 'Isso! Em ordem, 4, 6 e 11: a mediana é 6.'
const PASSO_08: readonly [PassoRea, PassoRea] = [
  {
    prever: {
      perg: 'Nas barras A, B e C, a mediana é a barra do meio, a B?',
      ops: ['É a B', 'Não é a B'],
      certo: 1,
    },
    situacao: {
      contexto:
        'Três orçamentos para consertar o celular: R$ 180, R$ 90 e R$ 120. Qual é o orçamento mediano?',
      metodoCerto: 1,
      metodos: [
        {
          t: 'Pegar o do meio da lista: R$ 90',
          fala: 'R$ 90 está no meio da lista, mas a lista não está em ordem. Em ordem: 90, 120, 180.',
        },
        {
          t: 'Pôr em ordem e pegar o do centro',
          fala: 'É a mesma matemática da aula: em ordem, 90, 120 e 180. A mediana é R$ 120.',
        },
        {
          t: 'Escolher a loja mais conhecida',
          fala: 'Faz sentido na vida, mas não responde: a pergunta é o valor mediano.',
        },
      ],
      perg: 'O que garante que R$ 120 é a mediana?',
      certa: 2,
      razoes: [
        {
          t: 'Porque 120 é a média dos três.',
          porque: 'A média é 390 ÷ 3 = 130, não 120. A mediana é o valor do centro.',
        },
        {
          t: 'Porque estava na última posição da lista.',
          porque: 'A posição na lista não decide: o centro só aparece depois de ordenar.',
        },
        { t: 'Em ordem, um valor fica abaixo e um acima dele: é o centro.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora cada medida tem 2 cm a mais. A mediana também aumenta 2?',
      ops: ['Aumenta 2', 'Não muda', 'Aumenta mais de 2'],
      certo: 0,
    },
    situacao: {
      contexto:
        'O ônibus levou 30, 25 e 95 minutos em três dias; no de 95 houve um acidente. Qual é o tempo mediano?',
      metodoCerto: 2,
      metodos: [
        {
          t: 'Contar com o pior dia, por segurança',
          fala: 'Faz sentido na vida, mas não responde: planejar folga é outra decisão. A pergunta é a mediana.',
        },
        {
          t: 'Somar e dividir por 3: 150 ÷ 3 = 50',
          fala: '50 é a média, puxada pelo dia de 95. A mediana é o valor do centro, em ordem.',
        },
        {
          t: 'Ordenar 25, 30, 95 e pegar o centro',
          fala: 'É a mesma matemática da aula: em ordem, 25, 30 e 95. O tempo mediano é 30 minutos.',
        },
      ],
      perg: 'Por que a mediana é 30, e não 50?',
      certa: 0,
      razoes: [
        {
          t: 'Um valor extremo não move o centro: com 95 ou 200, a mediana segue 30.',
          porque: '',
        },
        {
          t: 'Porque 30 é o tempo que mais se repete.',
          porque: 'Nenhum tempo se repete aqui. O que mais se repete é a moda, não a mediana.',
        },
        {
          t: 'Porque sempre se descarta o maior valor.',
          porque: 'Nada é descartado: o 95 fica no fim da fila. A mediana é a do centro.',
        },
      ],
    },
  },
]
const LINHA_08 = 'A barra passa da linha do 8 e não chega à do 10: para no meio. Cada linha vale 2.'
const CENTRO_08 = 'Olhe a barra do centro da fila e leia o valor dela na escala.'

// ── R09 · A balança ─────────────────────────────────────────────────────────────────────────
const OK_09 = 'Isso! Tirando 2 kg dos dois lados, sobram 10. 10 ÷ 2 = 5: cada caixa pesa 5 kg.'
const FIM_09 = 'Isso! Tirando 4 kg dos dois lados, 2 caixas pesam 8. Cada caixa pesa 4 kg.'
const PASSO_09: readonly [PassoRea, PassoRea] = [
  {
    prever: {
      perg: 'Se você tirar 2 kg só do prato da esquerda, a balança continua igual?',
      ops: ['Continua igual', 'Inclina'],
      certo: 1,
    },
    situacao: {
      contexto:
        'Duas diárias iguais de estacionamento mais R$ 6 de taxa deram R$ 30. Quanto custou cada diária?',
      metodoCerto: 1,
      metodos: [
        {
          t: 'Dividir tudo por 2: 30 ÷ 2',
          fala: '30 ÷ 2 = 15 reparte a taxa junto. Primeiro tire os R$ 6 do total, depois reparta.',
        },
        {
          t: 'Tirar a taxa e repartir: (30 − 6) ÷ 2',
          fala: 'É a mesma matemática da aula: tirar 6 dos dois lados deixa 24; 24 ÷ 2 = R$ 12.',
        },
        {
          t: 'Usar o preço da última vez',
          fala: 'Faz sentido na vida, mas não responde: o preço muda, e a conta diz quanto foi desta vez.',
        },
      ],
      perg: 'Por que dá para confiar nos R$ 12?',
      certa: 2,
      razoes: [
        {
          t: 'R$ 12 é um preço comum de estacionamento.',
          porque: 'Ser comum não prova nada: o que prova é recolocar o valor na conta da nota.',
        },
        {
          t: 'Tirar R$ 6 de um lado só não muda a conta.',
          porque: 'Muda: 2 diárias + 6 = 30; tirando 6 só de um lado, fica 2 diárias contra 30.',
        },
        { t: 'Conferindo: 12 + 12 + 6 = 30, o mesmo total da nota.', porque: '' },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora são 4 kg junto às caixas, e não 2. Cada caixa vai pesar…',
      ops: ['Mais que 5 kg', 'Menos que 5 kg', 'Os mesmos 5 kg'],
      certo: 1,
    },
    situacao: {
      contexto:
        'Na feira, 3 sacos iguais de feijão e um peso de 2 kg equilibram 11 kg na balança. Quanto pesa cada saco?',
      metodoCerto: 2,
      metodos: [
        {
          t: 'Levantar um saco e estimar',
          fala: 'Faz sentido na feira, mas não responde: estimar na mão não dá o peso exato.',
        },
        {
          t: 'Repartir 11 por 3, sem tirar os 2 kg',
          fala: '11 ÷ 3 nem dá exato: o peso de 2 kg está junto. Tire os 2 kg dos dois lados primeiro.',
        },
        {
          t: 'Tirar 2 kg dos dois pratos e repartir em 3',
          fala: 'É a mesma matemática da aula: 11 − 2 = 9; 9 ÷ 3 = 3 kg cada saco.',
        },
      ],
      perg: 'O que garante que cada saco pesa 3 kg?',
      certa: 0,
      razoes: [
        {
          t: 'Tirar 2 kg dos dois pratos mantém o equilíbrio: 3 sacos valem 9 kg.',
          porque: '',
        },
        {
          t: 'Cada saco pesa o mesmo que o peso de 2 kg.',
          porque:
            'Se cada saco tivesse 2 kg, 3 sacos + 2 kg dariam 8 kg, não 11. Os pesos são diferentes.',
        },
        {
          t: 'Os sacos ocupam mais espaço, então pesam mais.',
          porque:
            'Mais volume não quer dizer mais massa: quem decide é a balança em equilíbrio e a conta.',
        },
      ],
    },
  },
]

// ── R16 · A roda que gira ───────────────────────────────────────────────────────────────────
const OK_16 = 'Isso! 12 passos = 3 voltas + 0 quartos. A seta volta para cima.'
const FIM_16 = 'Isso! 14 passos = 3 voltas + 2 quartos. Sobram 2 quartos.'
const PASSO_16: readonly [PassoRea, PassoRea] = [
  {
    prever: {
      perg: '12 quartos de volta. A seta termina na posição do início?',
      ops: ['Na mesma posição', 'Em outra posição'],
      certo: 0,
    },
    situacao: {
      contexto:
        'Uma escala de 4 dias se repete: manhã, tarde, noite, folga. Hoje é manhã. Daqui a 12 dias, qual será o turno?',
      metodoCerto: 1,
      metodos: [
        {
          t: 'Perguntar à chefia qual é o turno',
          fala: 'Faz sentido na vida, mas não responde: a escala que se repete já dá o turno pela conta.',
        },
        {
          t: 'Dividir 12 por 4 e olhar o resto: 0',
          fala: 'É a mesma matemática da aula: 12 = 3 × 4 + 0. Resto 0: volta ao início, manhã.',
        },
        {
          t: 'Fazer 12 ÷ 4 = 3 e ir ao 3º turno: noite',
          fala: '3 são as voltas inteiras da escala. Quem diz o turno é o que sobra delas.',
        },
      ],
      perg: 'Por que o resto decide o turno?',
      certa: 2,
      razoes: [
        {
          t: 'Porque 12 é um número par.',
          porque: '14 também é par, e daqui a 14 dias é noite, não manhã: resto 2.',
        },
        {
          t: 'Porque a escala sempre começa de manhã.',
          porque: 'Começar de manhã é só o ponto de partida: daqui a 13 dias é tarde, não manhã.',
        },
        {
          t: 'A cada 4 dias a escala volta à manhã: as voltas inteiras não mudam o turno.',
          porque: '',
        },
      ],
    },
  },
  {
    prever: {
      perg: 'Agora são 14 passos, 2 a mais. Para onde a seta vai apontar?',
      ops: ['Para cima', 'Para baixo', 'Para a direita'],
      certo: 1,
    },
    situacao: {
      contexto:
        'Hoje é segunda-feira e uma parcela vence daqui a 30 dias. Em que dia da semana ela vence?',
      metodoCerto: 2,
      metodos: [
        {
          t: 'Fazer 30 ÷ 7 e usar o 4: sexta-feira',
          fala: '4 são as semanas inteiras. O dia da semana vem do que sobra delas.',
        },
        {
          t: 'Ver a data no aplicativo do banco',
          fala: 'Faz sentido na vida, mas não responde: a conta dos dias já dá o dia da semana.',
        },
        {
          t: 'Tirar as semanas inteiras e contar o resto',
          fala: 'É a mesma matemática da aula: 30 = 4 × 7 + 2. Segunda mais 2 dias: quarta-feira.',
        },
      ],
      perg: 'Por que tirar as semanas inteiras funciona?',
      certa: 1,
      razoes: [
        {
          t: 'Porque todo mês tem 30 dias.',
          porque:
            'Nem todo mês tem 30 dias, e a conta nem usa o mês: usa 30 dias a partir de hoje.',
        },
        {
          t: 'A cada 7 dias o dia da semana se repete: só os 2 dias que sobram mudam o dia.',
          porque: '',
        },
        {
          t: 'Porque 30 é um número par.',
          porque:
            'Ser par não decide: daqui a 28 dias, que é par, cai numa segunda, não numa quarta.',
        },
      ],
    },
  },
]
const VOLTA_16 = 'Cada 4 quartos é uma volta e a roda volta ao início.'

export const Y3_AULAS: AulasFaiscaDoGrupo = {
  // R08 · A medida do centro (nova; gráfico de barras com escala de 2 em 2 + fila em ordem)
  8: [
    momento(
      8,
      {
        prompt:
          'Três medidas no gráfico. Primeiro leia a escala: quanto mede a barra A? Use o teclado.',
        hint: 'Cada linha da escala vale 2. Depois toque nas barras da menor para a maior.',
        rever: 'No vídeo: as medidas são 2, 4 e 9. Estão em ordem; a mediana é a do centro: 4.',
        festa: OK_08,
      },
      {
        mechanic: 'aula_rea_mediana',
        momento: 1,
        medidas: [9, 2, 4],
        ler: 0,
        plano: ['Ler a escala', 'Pôr em ordem', 'Achar o centro'],
      },
      {
        mechanic: 'aula_rea_mediana',
        mediana: 4,
        registro: [
          {
            certo: 9,
            erros: [
              { valor: 8, fala: LINHA_08 },
              { valor: 10, fala: LINHA_08 },
              {
                valor: 4,
                fala: '4 é contar linhas. Cada linha vale 2: leia os números da escala.',
              },
              {
                valor: 5,
                fala: '5 é contar linhas. Cada linha vale 2: leia os números da escala.',
              },
            ],
            outro: 'Leia na escala, à esquerda: onde fica o topo da barra A?',
          },
          {
            certo: 4,
            erros: [
              { valor: 5, fala: '5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.' },
              { valor: 15, fala: '15 é a soma das medidas. A mediana é uma delas: a do centro.' },
              { valor: 2, fala: '2 é a menor, a 1ª da fila. A mediana fica no centro.' },
              { valor: 9, fala: '9 é a maior, a última da fila. A mediana fica no centro.' },
            ],
            outro: CENTRO_08,
          },
        ],
      },
      PASSO_08[0],
    ),
    momento(
      8,
      {
        prompt: 'Agora sem rótulos. Toque nas barras da mais baixa para a mais alta.',
        hint: 'Ponha em ordem, da barra mais baixa para a mais alta. A mediana fica no centro.',
        rever: 'No vídeo: leia categorias, unidade e escala antes de comparar números.',
        festa: FIM_08,
      },
      {
        mechanic: 'aula_rea_mediana',
        momento: 2,
        medidas: [6, 11, 4],
        plano: ['Pôr em ordem', 'Achar o centro'],
      },
      {
        mechanic: 'aula_rea_mediana',
        mediana: 6,
        registro: [
          {
            certo: 6,
            erros: [
              { valor: 7, fala: '7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.' },
              { valor: 21, fala: '21 é a soma das medidas. A mediana é uma delas: a do centro.' },
              { valor: 4, fala: '4 é a menor, a 1ª da fila. A mediana fica no centro.' },
              { valor: 11, fala: '11 é a maior, a última da fila. A mediana fica no centro.' },
              { valor: 3, fala: '3 é contar linhas. Cada linha vale 2: leia o número da escala.' },
            ],
            outro: CENTRO_08,
          },
        ],
      },
      PASSO_08[1],
    ),
  ],
  // R09 · A balança (nova; balança de pratos com caixas iguais e pesos de 1 kg)
  9: [
    momento(
      9,
      {
        prompt:
          'Duas caixas iguais e 2 kg equilibram 12 kg. Siga o plano: tire o mesmo dos dois lados.',
        hint: 'Tire um peso de um lado e um do outro, até sobrar só as caixas.',
        rever: 'No vídeo: retire 2: sobram 10; divida por duas peças: 5.',
        festa: OK_09,
      },
      {
        mechanic: 'aula_rea_balanca',
        momento: 1,
        caixas: 2,
        junto: 2,
        direita: 12,
        plano: ['Tirar dos dois lados', 'Repartir', 'Conferir'],
      },
      {
        mechanic: 'aula_rea_balanca',
        valor: 5,
        registro: [
          {
            certo: 10,
            erros: [{ valor: 14, fala: 'Tiramos 2 kg: o total diminui, não aumenta.' }],
            outro: 'Conte os pesos que ficaram no prato da direita.',
          },
          {
            certo: 5,
            erros: [{ valor: 10, fala: '10 kg é o peso das duas caixas juntas.' }],
            outro: 'Reparta os 10 kg em 2 montes iguais.',
          },
        ],
      },
      PASSO_09[0],
    ),
    momento(
      9,
      {
        prompt:
          'Agora 2 caixas e 4 kg contra 12 kg. Tire dos dois lados e digite quanto pesa cada caixa.',
        hint: 'Tire os 4 pesos dos dois lados. Depois reparta o que ficou em 2.',
        rever: 'No vídeo: mostre o que os dois lados representam e preserve a igualdade.',
        festa: FIM_09,
      },
      {
        mechanic: 'aula_rea_balanca',
        momento: 2,
        caixas: 2,
        junto: 4,
        direita: 12,
        plano: ['Tirar dos dois lados', 'Repartir', 'Conferir'],
      },
      {
        mechanic: 'aula_rea_balanca',
        valor: 4,
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 kg é o peso das duas caixas juntas.' },
              {
                valor: 6,
                fala: '6 só tira 2 kg da conta. São 4 kg junto às caixas: tire os 4 dos dois lados.',
              },
            ],
            outro: 'Confira: tire o mesmo dos dois lados e reparta.',
          },
        ],
      },
      PASSO_09[1],
    ),
  ],
  // R16 · A roda que gira (nova; roda de quarto em quarto de volta + voltas inteiras e resto)
  16: [
    momento(
      16,
      {
        prompt: 'A roda gira um quarto de volta a cada passo. Dê 12 passos com o botão +1 quarto.',
        hint: 'Gire de quarto em quarto. A cada 4 passos, a seta volta para cima.',
        rever:
          'No vídeo: a cada passo, a roda avança um quarto de volta. Depois de 12 passos, tire as voltas de 4.',
        festa: OK_16,
      },
      {
        mechanic: 'aula_rea_giros',
        momento: 1,
        passos: 12,
        plano: ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
      },
      {
        mechanic: 'aula_rea_giros',
        resto: 0,
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 12, fala: '12 são os passos. Cada 4 passos fazem uma volta.' },
              { valor: 4, fala: '4 são os quartos de uma volta. Conte as voltas.' },
            ],
            outro: 'Conte os grupos de 4 passos: cada grupo é uma volta.',
          },
          {
            certo: 0,
            erros: [
              { valor: 12, fala: VOLTA_16 },
              { valor: 4, fala: '4 quartos fecham mais uma volta. Sobra algum passo?' },
            ],
            outro: 'Olhe os grupos: depois de 3 voltas, sobra algum passo?',
          },
        ],
      },
      PASSO_16[0],
    ),
    momento(
      16,
      {
        prompt: 'Agora são 14 passos. Gire a roda; o +1 volta já está liberado.',
        hint: 'Tire as voltas de 4. Quantos passos ficam fora delas?',
        rever: 'No vídeo: quatro quartos de volta completam uma volta.',
        festa: FIM_16,
      },
      {
        mechanic: 'aula_rea_giros',
        momento: 2,
        passos: 14,
        plano: ['Uma volta tem 4', 'Tirar voltas', 'O que sobra'],
      },
      {
        mechanic: 'aula_rea_giros',
        resto: 2,
        registro: [
          {
            certo: 2,
            erros: [
              { valor: 14, fala: VOLTA_16 },
              { valor: 3, fala: '3 são as voltas inteiras. A pergunta é o que sobra.' },
              { valor: 4, fala: '4 quartos já fecham uma volta. Conte o que sobra.' },
            ],
            outro: 'Tire as voltas de 4. Conte os passos que ficam fora delas.',
          },
        ],
      },
      PASSO_16[1],
    ),
  ],
}
