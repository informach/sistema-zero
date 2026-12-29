import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { type PassoRea, reaConfig, reaSolucao, temaRealizador } from './rr-comum'

/**
 * Os dois momentos das aulas do Realizador com as mecânicas novas do grupo y1, com as falas, os
 * números, as previsões e as situações novas dos protótipos do canvas de 19/12/2026
 * (`gen-aulas-rea/r03.py` … `r05.py`). Arquivo do agente deste grupo.
 *
 * - R03 (nova, sem base: `aula_rea_vistas`): as vistas das colunas.
 * - R04 (nova, sem base: `aula_rea_barras`): o desenho da relação.
 * - R05 (nova, sem base: `aula_rea_fios`): os dois fios.
 *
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

// ── R03 · As vistas das colunas ───────────────────────────────────────────────────────────────
const OK_03 = 'Isso! 2 + 3 + 4 = 9 cubinhos: cada coluna conta com a sua altura.'
const FIM_03 = '4 + 5 + 6 = 15 cubinhos, contando os que a vista esconde.'
const R03_M1: PassoRea = {
  prever: { perg: 'Olhando de cima, quantos quadrados você vai ver?', ops: ['3', '9'], certo: 0 },
  situacao: {
    contexto:
      'No depósito há 3 pilhas de caixas iguais, com 5, 7 e 6 caixas. Vistas de cima, aparecem só 3 tampas. Quantas caixas há?',
    metodoCerto: 1,
    metodos: [
      {
        t: 'Contar as tampas que aparecem: 3',
        fala: '3 são só os topos. Embaixo de cada tampa há uma pilha inteira.',
      },
      {
        t: 'Somar a altura de cada pilha',
        fala: 'É a mesma matemática da aula: 5 + 7 + 6 = 18 caixas, cada pilha com sua altura.',
      },
      {
        t: 'Estimar pelo tamanho do depósito',
        fala: 'Faz sentido na vida, mas não responde: a pergunta pede o número exato de caixas.',
      },
    ],
    perg: 'Por que esse caminho serve?',
    certa: 2,
    razoes: [
      {
        t: 'Porque de cima dá para ver tudo.',
        porque: 'De cima só aparecem 3 tampas: as caixas de baixo ficam escondidas.',
      },
      {
        t: 'Porque as pilhas estão em ordem de altura.',
        porque: 'A ordem não muda nada: em qualquer ordem, 5 + 7 + 6 = 18.',
      },
      {
        t: 'Cada caixa está em uma pilha só: somar as pilhas conta todas, sem repetir.',
        porque: '',
      },
    ],
  },
}
const R03_M2: PassoRea = {
  prever: {
    perg: 'Cada coluna ganhou 2 cubinhos. O total aumenta quanto?',
    ops: ['2', '6', '9'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma estante tem 4 prateleiras. De frente, aparecem 6 livros em cada uma, mas atrás de cada livro há outro. Quantos livros há?',
    metodoCerto: 0,
    metodos: [
      {
        t: 'Contar a fileira da frente e somar a de trás',
        fala: 'É a mesma matemática da aula: 4 × 6 = 24 na frente, mais 24 atrás. São 48 livros.',
      },
      {
        t: 'Contar só o que aparece: 24',
        fala: '24 é só a fileira da frente. Atrás de cada livro há outro, escondido.',
      },
      {
        t: 'Tirar uma foto da estante e contar',
        fala: 'Faz sentido na vida, mas não responde: a foto de frente mostra só a primeira fileira.',
      },
    ],
    perg: 'O que garante os 48 livros?',
    certa: 1,
    razoes: [
      {
        t: 'Porque estante cheia tem uns 50 livros.',
        porque: 'Estimativa não prova: com 5 livros por prateleira, seriam 40.',
      },
      { t: 'Cada livro da frente tem um escondido atrás: são 2 fileiras de 24.', porque: '' },
      {
        t: 'Porque 24 é par, e dá para dobrar.',
        porque: 'Ser par não tem a ver: o que dobra a conta é a fileira escondida atrás.',
      },
    ],
  },
}

// ── R04 · O desenho da relação ────────────────────────────────────────────────────────────────
const OK_04 = 'Isso! Tirando 2 do total, sobram 10 para as 2 peças. 10 ÷ 2 = 5.'
const FIM_04 = 'Isso! Tirando 4 do total, sobram 8. Cada peça vale 4.'
const R04_M1: PassoRea = {
  prever: {
    perg: 'Duas peças iguais e mais 2 somam 12. Cada peça vale mais ou menos que 6?',
    ops: ['Mais que 6', 'Menos que 6', 'Exatamente 6'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Você pediu 2 marmitas iguais e pagou R$ 6 de entrega. O total deu R$ 46. Quanto custou cada marmita?',
    metodoCerto: 0,
    metodos: [
      {
        t: 'Tirar os R$ 6 e repartir 40 em 2',
        fala: 'É a mesma matemática da aula: 46 − 6 = 40, e 40 ÷ 2 = 20. Cada marmita custou R$ 20.',
      },
      {
        t: 'Dividir 46 por 2 e depois tirar 6',
        fala: '46 ÷ 2 − 6 = 17: desfez na mesma ordem. A entrega foi somada por último, sai primeiro.',
      },
      {
        t: 'Usar o preço que costuma pagar',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é o preço com estes números.',
      },
    ],
    perg: 'Por que esse caminho serve?',
    certa: 1,
    razoes: [
      {
        t: 'Porque é sempre melhor começar subtraindo.',
        porque: 'Não é regra: em 2 × (preço + 6) = 46, primeiro se divide por 2.',
      },
      {
        t: 'A entrega foi somada por último; desfazendo de trás para frente, sai primeiro.',
        porque: '',
      },
      {
        t: 'Porque 46 é par e dá para dividir.',
        porque: 'Ser par não basta: 46 ÷ 2 − 6 = 17, e 17 + 17 + 6 = 40, não 46.',
      },
    ],
  },
}
const R04_M2: PassoRea = {
  prever: {
    perg: 'Agora são 4 unidades a mais, e não 2. Cada peça vai valer:',
    ops: ['Mais que antes', 'Menos que antes', 'O mesmo'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Num trabalho de fim de semana, você ganhou R$ 150 a mais que um colega. Juntos, ganharam R$ 450. Quanto ganhou o colega?',
    metodoCerto: 2,
    metodos: [
      {
        t: 'Dividir meio a meio, para ser justo',
        fala: 'Faz sentido na vida, mas não responde: meio a meio ignora os R$ 150 a mais.',
      },
      {
        t: 'Tirar 150 de 450 e parar: R$ 300',
        fala: '300 é das duas barras iguais juntas. Falta repartir: 300 ÷ 2 = 150.',
      },
      {
        t: 'Barras: tirar os 150 a mais e repartir',
        fala: 'É a mesma matemática da aula: 450 − 150 = 300, e 300 ÷ 2 = 150. O colega ganhou R$ 150.',
      },
    ],
    perg: 'O que garante os R$ 150 do colega?',
    certa: 0,
    razoes: [
      { t: 'Conferindo: 150 + 300 = 450, e 300 é 150 a mais que 150.', porque: '' },
      {
        t: 'Porque 150 já aparece no enunciado.',
        porque: 'É coincidência: com R$ 100 a mais, o colega teria R$ 175, que não aparece.',
      },
      {
        t: 'Porque fim de semana paga mais.',
        porque: 'Isso fala da vida, não da conta: o que garante é conferir 150 + 300 = 450.',
      },
    ],
  },
}

// ── R05 · Os dois fios ────────────────────────────────────────────────────────────────────────
const OK_05 = 'Isso! 2 m são 200 cm. De 200 até 235 sobram 35 cm.'
const FIM_05 = 'Isso! 4 m são 400 cm. De 400 até 435 sobram 35 cm.'
const R05_M1: PassoRea = {
  prever: {
    perg: 'Um fio tem 2 m e outro tem 235 cm. Qual é o mais comprido?',
    ops: ['O de 2 m', 'O de 235 cm'],
    certo: 1,
  },
  situacao: {
    contexto:
      'A vaga do fogão na cozinha tem 1 m de largura. O fogão novo mede 76 cm. Quantos centímetros de folga sobram?',
    metodoCerto: 1,
    metodos: [
      {
        t: 'Fazer 76 − 1 = 75',
        fala: '76 está em cm e 1 em metro: misturou unidades. 1 m = 100 cm, então 100 − 76 = 24.',
      },
      {
        t: 'Passar 1 m para 100 cm e tirar 76',
        fala: 'É a mesma matemática da aula: 100 − 76 = 24. Sobram 24 cm de folga.',
      },
      {
        t: 'Levar o fogão e testar se entra',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantos cm de folga sobram.',
      },
    ],
    perg: 'Por que dá para confiar nos 24 cm?',
    certa: 2,
    razoes: [
      {
        t: 'Porque o número maior é sempre a medida maior.',
        porque: 'Não: 1 m é maior que 76 cm, mesmo com o número 1 menor que 76.',
      },
      {
        t: 'Porque a folga é sempre pequena.',
        porque: 'Folga pode ser grande: numa vaga de 2 m, sobrariam 124 cm.',
      },
      { t: 'As duas medidas estão em cm antes da conta: 100 − 76 = 24.', porque: '' },
    ],
  },
}
const R05_M2: PassoRea = {
  prever: {
    perg: 'Agora são 4 m e 435 cm. A diferença muda em relação aos 35 cm?',
    ops: ['Aumenta', 'Fica igual', 'Diminui'],
    certo: 1,
  },
  situacao: {
    contexto:
      'Uma fileira de piso tem 3 m de comprimento e vai levar réguas de 50 cm, sem cortar. Quantas réguas cabem na fileira?',
    metodoCerto: 2,
    metodos: [
      {
        t: 'Comprar réguas a mais e ir colocando',
        fala: 'Faz sentido na vida, mas não responde: a pergunta é quantas réguas cabem.',
      },
      {
        t: 'Comparar 3 com 50: não cabe nenhuma',
        fala: '3 é menor que 50, mas são 3 metros: 300 cm. As unidades não batem.',
      },
      {
        t: 'Passar 3 m para 300 cm e dividir por 50',
        fala: 'É a mesma matemática da aula: 300 ÷ 50 = 6. Cabem 6 réguas.',
      },
    ],
    perg: 'O que garante as 6 réguas?',
    certa: 0,
    razoes: [
      { t: 'Na mesma unidade, 300 cm = 6 × 50 cm.', porque: '' },
      {
        t: 'Porque piso sempre vem em caixas de 6.',
        porque: 'Caixa é jeito de vender, não medida: com réguas de 60 cm, caberiam 5.',
      },
      {
        t: 'Porque 3 m é uma medida pequena.',
        porque: '3 parece pequeno, mas 3 m são 300 cm: o número depende da unidade.',
      },
    ],
  },
}

export const Y1_AULAS: AulasFaiscaDoGrupo = {
  // R03 · As vistas das colunas (nova, sem base; ideia do E03): colunas 2, 3 e 4 de frente, o
  // registro “? + ? + ? =” se preenche ao contar e o total é 9; depois 4, 5 e 6, só o total: 15.
  3: [
    momento(
      3,
      {
        prompt:
          'Três colunas de cubinhos, apoiadas na mesa. Quantos cubinhos há? Escolha uma vista.',
        hint: 'Toque em "de frente" e depois em cada coluna para contar.',
        rever: 'No vídeo: três colunas de 2, 3 e 4, apoiadas na mesa. Somando as alturas: 9.',
        festa: OK_03,
      },
      {
        mechanic: 'aula_rea_vistas',
        momento: 1,
        alturas: [2, 3, 4],
        parcelas: true,
        plano: ['Ver de frente', 'Contar as colunas', 'Somar'],
      },
      {
        mechanic: 'aula_rea_vistas',
        registro: [
          {
            certo: 9,
            erros: [
              {
                valor: 3,
                fala: '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
              },
              { valor: 4, fala: '4 é só a coluna mais alta. As outras também têm cubinhos.' },
              {
                valor: 12,
                fala: 'Nem toda coluna tem 4: os tracejados não existem. Conte cada coluna como ela é.',
              },
              {
                valor: 24,
                fala: 'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
              },
            ],
            outro: 'Confira o registro: a soma das três alturas.',
          },
        ],
        // O que o protótipo acende: 3, a vista de cima pisca; 4, a coluna mais alta fica
        // vermelha; 12, os cubinhos tracejados que não existem. Os outros mostram a vista de frente.
        realce: [
          { valor: 3, marca: 'cima' },
          { valor: 4, marca: 'alta' },
          { valor: 12, marca: 'cheias' },
        ],
      },
      R03_M1,
    ),
    momento(
      3,
      {
        prompt:
          'Agora colunas de 4, 5 e 6. Quantos cubinhos há ao todo? Use as vistas e o teclado.',
        hint: 'Uma vista sozinha pode esconder cubinhos. Qual vista mostra as alturas?',
        rever: 'No vídeo: diferencie cubos, faces e vistas; confira o que pode ficar escondido.',
        festa: FIM_03,
      },
      {
        mechanic: 'aula_rea_vistas',
        momento: 2,
        alturas: [4, 5, 6],
        parcelas: false,
        plano: ['Ver de frente', 'Somar as colunas'],
      },
      {
        mechanic: 'aula_rea_vistas',
        registro: [
          {
            certo: 15,
            erros: [
              {
                valor: 3,
                fala: '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
              },
              { valor: 6, fala: '6 é só a coluna mais alta. As outras também têm cubinhos.' },
              {
                valor: 18,
                fala: 'Nem toda coluna tem 6: os tracejados não existem. Conte cada coluna como ela é.',
              },
            ],
            outro: 'Olhe de frente e some a altura de cada coluna.',
          },
        ],
        realce: [
          { valor: 3, marca: 'cima' },
          { valor: 6, marca: 'alta' },
          { valor: 18, marca: 'cheias' },
        ],
      },
      R03_M2,
    ),
  ],
  // R04 · O desenho da relação (nova, sem base; ideia das barras do E04 e da balança do C05):
  // 2 peças + 2 = 12, tira as 2 (12 − 2 = 10) e reparte (10 ÷ 2 = 5); depois 2 peças + 4 = 12,
  // só “cada peça = 4”.
  4: [
    momento(
      4,
      {
        prompt:
          'Monte o desenho de "2 peças iguais e mais 2 somam 12": leve os blocos para baixo do total.',
        hint: 'Monte o desenho com 2 peças e o bloco de 2. Depois tire primeiro o que foi somado por último.',
        rever:
          'No vídeo: duas peças iguais e mais 2 somam 12. Retire 2: sobram 10; divida por duas peças: 5.',
        festa: OK_04,
      },
      {
        mechanic: 'aula_rea_barras',
        momento: 1,
        total: 12,
        unidades: 2,
        blocos: [2, 4],
        registro: 'partes',
        plano: ['Montar o desenho', 'Tirar as unidades', 'Repartir em 2'],
      },
      {
        mechanic: 'aula_rea_barras',
        registro: [
          {
            certo: 10,
            erros: [{ valor: 14, fala: 'Tiramos 2: o total diminui, não aumenta.' }],
            outro: 'Conte os quadradinhos do total que ficaram sem risco.',
          },
          {
            certo: 5,
            erros: [{ valor: 8, fala: 'Repartir em 2 não é tirar 2: são 2 partes iguais.' }],
            outro: 'Reparta 10 em 2 partes iguais: uma para cada peça.',
          },
        ],
        // Qualquer erro em “12 − 2” faz o total piscar; em “10 ÷ 2”, nada pisca.
        realce: [
          { lacuna: 0, valor: 14, marca: 'total' },
          { lacuna: 0, marca: 'total' },
        ],
      },
      R04_M1,
    ),
    momento(
      4,
      {
        prompt:
          'Agora 2 peças iguais e mais 4 somam 12. Monte o desenho, tire as unidades e diga quanto vale cada peça.',
        hint: 'O desenho precisa dos números da pergunta: 2 peças e 4 unidades.',
        rever: 'No vídeo: mostre o que os dois lados representam e preserve a equivalência.',
        festa: FIM_04,
      },
      {
        mechanic: 'aula_rea_barras',
        momento: 2,
        total: 12,
        unidades: 4,
        blocos: [2, 4],
        registro: 'direto',
        plano: ['Montar o desenho', 'Tirar as unidades', 'Repartir em 2'],
      },
      {
        mechanic: 'aula_rea_barras',
        registro: [
          {
            certo: 4,
            erros: [
              { valor: 8, fala: '8 é das 2 peças juntas. Reparta em 2.' },
              {
                valor: 6,
                fala: '12 ÷ 2 reparte as unidades junto. Elas já saíram: reparta só o que sobrou.',
              },
              {
                valor: 16,
                fala: 'De trás para frente, as 4 unidades saem do total: 12 − 4, não 12 + 4.',
              },
            ],
            outro: 'Tire as 4 do total e reparta o resto em 2.',
          },
        ],
        // Qualquer erro faz o total piscar.
        realce: [
          { lacuna: 0, valor: 8, marca: 'total' },
          { lacuna: 0, valor: 6, marca: 'total' },
          { lacuna: 0, valor: 16, marca: 'total' },
          { lacuna: 0, marca: 'total' },
        ],
      },
      R04_M2,
    ),
  ],
  // R05 · Os dois fios (nova, sem base; ideia das fitas do E05 e do C02): 2 m e 235 cm, os metros
  // viram 100 cm (2 m = 200 cm), alinha os começos e a sobra é 235 − 200 = 35; depois 4 m e
  // 435 cm, só a diferença: 35.
  5: [
    momento(
      5,
      {
        prompt:
          'Fio A: 2 m. Fio B: 235 cm. Qual é a diferença, em cm? Siga o plano: comece trocando os metros.',
        hint: 'Primeiro tudo em cm: toque em cada bloco de 1 m. Depois alinhe os começos.',
        rever:
          'No vídeo: uma fita mede 2 m e outra 235 cm. 2 m é igual a 200 cm; a diferença é 35 cm.',
        festa: OK_05,
      },
      {
        mechanic: 'aula_rea_fios',
        momento: 1,
        metros: 2,
        centimetros: 235,
        troca: true,
        plano: ['Tudo em cm', 'Alinhar os começos', 'Ver a diferença'],
      },
      {
        mechanic: 'aula_rea_fios',
        registro: [
          {
            certo: 200,
            erros: [
              { valor: 20, fala: '1 m tem 100 cm, não 10. Some os dois blocos.' },
              { valor: 2, fala: '2 é a medida em metros. Em cm, cada metro vira 100.' },
            ],
            outro: 'Some os blocos: 100 cm cada.',
          },
          {
            certo: 35,
            erros: [
              {
                valor: 233,
                fala: '235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.',
              },
              {
                valor: 435,
                fala: 'Isso soma os dois fios. A diferença é só a sobra além do fio A.',
              },
              {
                valor: 235,
                fala: '235 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
              {
                valor: 200,
                fala: '200 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
            ],
            outro: 'Conte a sobra: de 200 cm até 235 cm.',
          },
        ],
      },
      R05_M1,
    ),
    momento(
      5,
      {
        prompt: 'Agora 4 m e 435 cm. Troque os metros, alinhe os começos e diga a diferença em cm.',
        hint: 'Troque os metros por cm, alinhe os começos e leia a sobra.',
        rever: 'No vídeo: use a mesma unidade e observe a diferença entre início e fim.',
        festa: FIM_05,
      },
      {
        mechanic: 'aula_rea_fios',
        momento: 2,
        metros: 4,
        centimetros: 435,
        troca: false,
        plano: ['Tudo em cm', 'Alinhar os começos', 'Ver a diferença'],
      },
      {
        mechanic: 'aula_rea_fios',
        registro: [
          {
            certo: 35,
            erros: [
              {
                valor: 431,
                fala: '435 está em cm e 4 em metros: misturou unidades. 4 m = 400 cm.',
              },
              {
                valor: 835,
                fala: 'Isso soma os dois fios. A diferença é só a sobra além do fio A.',
              },
              {
                valor: 435,
                fala: '435 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
              {
                valor: 400,
                fala: '400 é a medida de um fio. A pergunta é a diferença entre eles.',
              },
            ],
            outro: 'Passe 4 m para cm e veja quanto o fio B passa do fio A.',
          },
        ],
      },
      R05_M2,
    ),
  ],
}
