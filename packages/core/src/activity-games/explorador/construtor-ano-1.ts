import { type AulasExploradorDoGrupo, CRIE_O_SEU, DESAFIO } from './aulas-tipos'
import { momentoDeAntes, momentoNovo, TEMA_DO_MODULO } from './construtor-ano-comum'

/**
 * O "Faça você" dos módulos 1 a 3 do curso de matemática do Construtor (as 45 aulas de 27/12/2026,
 * `PLANO-DE-AULAS-2026-12-27.md`): números e as primeiras contas; multiplicar e dividir; padrões e
 * números escondidos.
 */
const [T1, T2, T3] = TEMA_DO_MODULO
const novo1 = momentoNovo(T1)
const antes1 = momentoDeAntes(T1)
const novo2 = momentoNovo(T2)
const antes2 = momentoDeAntes(T2)
const novo3 = momentoNovo(T3)
const antes3 = momentoDeAntes(T3)

const TECLAS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

export const CONSTRUTOR_ANO_1: AulasExploradorDoGrupo = {
  // ── Módulo 1 · Números e as primeiras contas ──
  1: [
    antes1(1, 1, {
      rever:
        'No vídeo: o maior cartão vai para a casa que vale mais, e o zero guarda o lugar de uma casa vazia.',
    }),
    novo1({
      prompt: 'Agora são quatro cartões. Monte o maior número com 0, 2, 5 e 8.',
      hints: [
        'A casa do milhar vale mais que todas as outras juntas. Comece por ela.',
        'Toque num cartão e depois na casa.',
      ],
      rever: 'No vídeo: comece sempre pela casa que vale mais.',
      config: {
        quadro: { tipo: 'casas', maior: 3, menor: 0, algarismos: [2, 0, 8, 5], pede: 'maior' },
        painel: { titulo: 'O maior número', linhas: ['Com 0, 2, 5 e 8:', '[]'] },
        lacunas: [{ max: 4 }],
        pede: 'Leia as casas da esquerda para a direita. Que número é esse?',
        plano: ['Maior na casa do milhar', 'Ler o número'],
      },
      solution: {
        acerto: 'Cada cartão foi para a casa certa.',
        registro: [
          {
            certo: 8520,
            erros: [
              {
                valor: 15,
                fala: 'Somar os algarismos dá 15. Aqui cada um vale pela casa em que está.',
              },
              { valor: 852, fala: 'Faltou a casa da unidade: o zero guarda o lugar dela.' },
              { valor: 2058, fala: 'Esse é o menor. Leia as casas da esquerda para a direita.' },
            ],
            outro: 'Leia na ordem das casas: milhar, centena, dezena e unidade.',
          },
        ],
        explanation:
          'É 8.520! O 8 na casa do milhar vale 8.000, mais do que tudo o que vem depois.',
      },
    }),
  ],
  2: [
    novo1({
      prompt: 'Monte nas casas o número duzentos e cinco mil e quarenta.',
      hints: [
        'Primeiro os milhares: duzentos e cinco mil. Depois o resto: quarenta.',
        'Casa sem nada leva zero.',
      ],
      rever: 'No vídeo: separe os milhares do resto e leia primeiro os milhares.',
      config: {
        quadro: {
          tipo: 'casas',
          maior: 5,
          menor: 0,
          algarismos: TECLAS,
          repete: true,
          pede: 'numero',
          numero: 205_040,
        },
        painel: {
          titulo: 'O número',
          linhas: ['duzentos e cinco mil e quarenta', 'São [] milhares e mais [].'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'O ponto separa os milhares do resto. Quantos milhares são?',
        plano: ['Pôr nas casas', 'Separar os milhares'],
      },
      solution: {
        acerto: 'As seis casas estão certas.',
        registro: [
          {
            certo: 205,
            erros: [
              {
                valor: 25,
                fala: 'Faltou o zero da dezena de milhar. Leia o que está antes do ponto.',
              },
              { valor: 5, fala: 'O 5 é só a casa do milhar. Leia as três casas antes do ponto.' },
              { valor: 200, fala: 'Falta o 5 da casa do milhar.' },
            ],
            outro: 'Leia as três casas que estão antes do ponto.',
          },
          {
            certo: 40,
            erros: [
              { valor: 4, fala: 'O 4 está na casa da dezena: ele vale 40.' },
              { valor: 400, fala: 'A casa da centena está com zero. O 4 está na da dezena.' },
            ],
            outro: 'Leia as três casas que estão depois do ponto.',
          },
        ],
        explanation: 'Isso! 205.040 são 205 milhares e mais 40. Cada zero guardou um lugar.',
      },
    }),
    novo1({
      prompt: 'Toque nas cidades em ordem, da que tem menos gente à que tem mais.',
      hints: [
        'Conte as casas de cada número antes de olhar os algarismos.',
        'Com o mesmo tanto de casas, compare a primeira da esquerda.',
      ],
      rever: 'No vídeo: antes de comparar os algarismos, veja qual número tem mais casas.',
      config: {
        quadro: {
          tipo: 'fila',
          sentido: 'crescente',
          itens: [
            { rotulo: '48.305', nome: 'Serra Alta', valor: 48_305 },
            { rotulo: '9.870', nome: 'Vila Nova', valor: 9870 },
            { rotulo: '102.400', nome: 'Porto Azul', valor: 102_400 },
            { rotulo: '46.990', nome: 'Rio Claro', valor: 46_990 },
          ],
        },
        painel: {
          titulo: 'Habitantes',
          linhas: ['Da cidade com menos gente', 'à cidade com mais gente.'],
        },
        depois: {
          pergunta: 'Por que 102.400 é maior que 48.305, se começa com 1?',
          cartas: ['Porque tem uma casa a mais', 'Porque termina com dois zeros', 'Porque tem o 4'],
        },
        plano: ['Pôr em ordem', 'Dizer por quê'],
      },
      solution: {
        acerto: 'A fila está em ordem.',
        depois: {
          certa: 0,
          porques: [
            '',
            'Os zeros do fim só guardam lugar. Conte quantas casas cada número tem.',
            'O 48.305 também tem 4. Conte quantas casas cada número tem.',
          ],
        },
        explanation:
          'Boa! O 1 de 102.400 está na centena de milhar, uma casa que o 48.305 nem tem.',
      },
    }),
    novo1({
      nome: DESAFIO,
      prompt: 'Monte o número que tem 6 dezenas de milhar, 3 milhares, 2 centenas e 7 unidades.',
      hints: ['Ponha cada quantidade na casa dela. Que casa ninguém citou?'],
      rever: 'No vídeo: desmontar o número é dizer quanto vale cada algarismo.',
      config: {
        quadro: {
          tipo: 'casas',
          maior: 4,
          menor: 0,
          algarismos: TECLAS,
          repete: true,
          pede: 'numero',
          numero: 63_207,
        },
        painel: {
          titulo: 'Desmontar o número',
          linhas: ['6 × 10.000', '3 × []', '2 × []', '7 × 1'],
        },
        lacunas: [{ max: 5 }, { max: 5 }],
        pede: 'Agora desmonte. Quanto vale a casa do 3?',
        plano: ['Montar o número', 'Dizer quanto vale'],
      },
      solution: {
        acerto: 'É o 63.207.',
        registro: [
          {
            certo: 1000,
            erros: [
              { valor: 3000, fala: '3.000 já é 3 vezes a casa. A casa sozinha vale quanto?' },
              { valor: 100, fala: 'Essa é a casa do 2. O 3 está uma casa mais à esquerda.' },
            ],
            outro: 'Olhe o nome da casa em que o 3 está.',
          },
          {
            certo: 100,
            erros: [
              { valor: 200, fala: '200 já é 2 vezes a casa. A casa sozinha vale quanto?' },
              { valor: 10, fala: 'A casa da dezena está com zero. O 2 está na da centena.' },
            ],
            outro: 'Olhe o nome da casa em que o 2 está.',
          },
        ],
        explanation: 'Certinho! 6 × 10.000 + 3 × 1.000 + 2 × 100 + 7 = 63.207.',
      },
    }),
  ],
  3: [
    novo1({
      prompt: 'Junte as fichas. Onde houver dez ou mais, troque dez por uma da esquerda.',
      hints: [
        'Comece pelas unidades e vá para a esquerda.',
        'Toque na casa cheia para trocar dez fichas por uma.',
      ],
      rever: 'No vídeo: dez fichas de uma casa viram uma ficha da casa da esquerda.',
      config: {
        quadro: { tipo: 'fichas', maior: 3, menor: 0, a: 1980, b: 3450 },
        painel: { titulo: 'A conta', linhas: ['1.980 + 3.450', '= []'] },
        antes: {
          pergunta: 'Pense antes: 1.980 + 3.450 dá perto de quanto?',
          cartas: ['4.500', '5.500', '6.500'],
        },
        lacunas: [{ max: 6 }],
        pede: 'Agora escreva a soma.',
        plano: ['Pensar antes', 'Trocar dez por uma', 'Escrever a soma'],
      },
      solution: {
        antes: {
          certa: 1,
          porques: [
            '1.980 é quase 2.000. Some 2.000 com 3.500.',
            'Boa! 2.000 mais 3.500 são 5.500. Agora junte as fichas e veja a soma certa.',
            '1.980 é quase 2.000. Some 2.000 com 3.500.',
          ],
        },
        acerto: 'Nenhuma casa ficou com dez fichas.',
        registro: [
          {
            certo: 5430,
            erros: [
              {
                valor: 413_130,
                fala: 'Numa casa só cabe um algarismo. Leia as fichas depois das trocas.',
              },
              { valor: 4330, fala: 'Faltou contar as fichas que vieram das trocas.' },
              { valor: 5500, fala: 'Esse foi o que você pensou antes. Agora leia a soma certa.' },
            ],
            outro: 'Leia quantas fichas ficaram em cada casa, da esquerda para a direita.',
          },
        ],
        explanation: '5.430! Bem perto dos 5.500 que você pensou antes. A conta faz sentido.',
      },
    }),
    novo1({
      prompt: 'Debinha fez 2.790 pontos e depois mais 1.460. Junte as fichas e troque.',
      hints: ['Troque dez dezenas por uma centena. Depois olhe a casa das centenas.'],
      rever: 'No vídeo: pensar antes ajuda a perceber quando a conta deu errado.',
      config: {
        quadro: { tipo: 'fichas', maior: 3, menor: 0, a: 2790, b: 1460 },
        painel: { titulo: 'Os pontos', linhas: ['2.790 + 1.460', '= []'] },
        antes: {
          pergunta: 'Pense antes: 2.790 + 1.460 dá perto de quanto?',
          cartas: ['3.300', '4.300', '5.300'],
        },
        lacunas: [{ max: 6 }],
        pede: 'Quantos pontos ela fez ao todo?',
        plano: ['Pensar antes', 'Trocar dez por uma', 'Escrever a soma'],
      },
      solution: {
        antes: {
          certa: 1,
          porques: [
            '2.790 é quase 2.800, e 1.460 é quase 1.500. Some esses dois.',
            'Isso! 2.800 mais 1.500 são 4.300. Agora faça a conta certa.',
            '2.790 é quase 2.800, e 1.460 é quase 1.500. Some esses dois.',
          ],
        },
        acerto: 'As trocas estão prontas.',
        registro: [
          {
            certo: 4250,
            erros: [
              {
                valor: 311_150,
                fala: 'Numa casa só cabe um algarismo. Leia as fichas depois das trocas.',
              },
              { valor: 3150, fala: 'Faltou contar as fichas que vieram das trocas.' },
              { valor: 4300, fala: 'Esse foi o que você pensou antes. Agora leia a soma certa.' },
            ],
            outro: 'Leia quantas fichas ficaram em cada casa, da esquerda para a direita.',
          },
        ],
        explanation: '4.250 pontos! Pertinho dos 4.300 que você pensou.',
      },
    }),
  ],
  4: [
    antes1(19, 1, {
      rever:
        'No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.',
    }),
    antes1(19, 2, {
      rever: 'No vídeo: some o que sobrou com o que saiu. Se voltar ao começo, a conta está certa.',
    }),
    novo1({
      nome: CRIE_O_SEU,
      prompt: 'Invente uma história de perder pontos. Toque em cada espaço para escolher.',
      hints: ['Quem perde não pode perder mais do que tinha.', 'Depois faça a conta de menos.'],
      rever: 'No vídeo: numa história de perder, o que sobra é o que tinha menos o que saiu.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { texto: 'No jogo,' },
            { opcoes: ['Dedé', 'Debinha', 'Zappy'] },
            { texto: 'tinha' },
            { numero: { min: 1000, max: 6000, passo: 500 } },
            { texto: 'pontos.' },
            { opcoes: ['Caiu na lama', 'Bateu no muro', 'Perdeu a chave'] },
            { texto: 'e perdeu' },
            { numero: { min: 250, max: 3000, passo: 250 } },
            { texto: 'pontos.' },
          ],
          conta: { op: '-', a: 0, b: 1 },
        },
        painel: { titulo: 'A resposta', linhas: ['Com quantos pontos ficou?', '[]'] },
        lacunas: [{ max: 4, daConta: true }],
        pede: 'Agora resolva a sua história.',
        plano: ['Inventar a história', 'Resolver'],
      },
      solution: {
        acerto: 'A história está pronta.',
        registro: [{ outro: 'Tire os pontos perdidos dos que havia. Confira somando de volta.' }],
        explanation: 'Você inventou e resolveu! Somando de volta, chega aos pontos do começo.',
      },
    }),
  ],
  5: [
    antes1(9, 1, { rever: 'No vídeo: cada linha da tabela encontra cada coluna uma vez.' }),
    antes1(9, 2, {
      rever: 'No vídeo: é mais fácil contar todos os pares e tirar só o proibido.',
    }),
    novo1({
      nome: CRIE_O_SEU,
      prompt: 'Invente o cardápio da cantina. Toque em cada espaço para escolher.',
      hints: [
        'Cada comida pode ir com cada bebida.',
        'Pense na tabela: linhas de comida e colunas de bebida.',
      ],
      rever: 'No vídeo: cada linha da tabela encontra cada coluna uma vez.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { texto: 'A cantina tem' },
            { numero: { min: 2, max: 8, passo: 1 } },
            { texto: 'tipos de' },
            { opcoes: ['sanduíche', 'tapioca', 'pastel', 'bolo'] },
            { texto: 'e' },
            { numero: { min: 2, max: 6, passo: 1 } },
            { texto: 'tipos de' },
            { opcoes: ['suco', 'vitamina', 'água de fruta'] },
            { texto: '. Cada lanche leva um de cada.' },
          ],
          conta: { op: '×', a: 0, b: 1 },
        },
        painel: { titulo: 'O cardápio', linhas: ['Lanches diferentes:', '[]'] },
        lacunas: [{ max: 3, daConta: true }],
        pede: 'Quantos lanches diferentes dá para montar?',
        plano: ['Inventar o cardápio', 'Contar os lanches'],
      },
      solution: {
        acerto: 'O cardápio está pronto.',
        registro: [
          {
            outro: 'Cada comida encontra cada bebida. Não some os itens: conte os pares da tabela.',
          },
        ],
        explanation: 'Isso! Cada comida encontrou todas as bebidas, sem esquecer nenhum lanche.',
      },
    }),
  ],
  // ── Módulo 2 · Multiplicar e dividir ──
  6: [
    antes2(20, 1, {
      rever: 'No vídeo: corte cada lado em dezenas e unidades e some os quatro pedaços.',
    }),
    antes2(20, 2, {
      rever: 'No vídeo: são sempre quatro pedaços. Se faltar um, o resultado fica menor.',
    }),
  ],
  7: [
    antes2(21, 1, {
      rever: 'No vídeo: primeiro os grupos grandes. Quando não couber mais, os grupos menores.',
    }),
    antes2(18, 1, { rever: 'No vídeo: é a pergunta que decide o que fazer com a sobra.' }),
  ],
  8: [
    antes2(21, 1, {
      prompt: '480 figurinhas em pacotes de 15. Quantos pacotes? Comece pelos grupos de 10.',
      hints: [
        '10 pacotes de 15 usam 150 figurinhas. Quantas vezes cabe?',
        'Quando 150 não couber mais, tire de 15 em 15.',
      ],
      rever: 'No vídeo: pense quantos grupos de dez cabem e só depois tire de um em um.',
      config: {
        dividendo: 480,
        divisor: 15,
        lacunas: [
          { caixas: 2, max: 3 },
          { caixas: 1, max: 2 },
        ],
        plano: ['Grupos de dez', 'Grupos de um', 'O que sobra'],
      },
      solution: {
        registro: [
          {
            certo: 32,
            erros: [
              { valor: 5, fala: 'Foram 5 toques, mas cada toque do meio são 10 grupos.' },
              { valor: 320, fala: '320 pacotes de 15 passam muito de 480. Confira os zeros.' },
              { valor: 450, fala: '450 são as figurinhas que os grupos de dez usaram.' },
            ],
            outro: 'Some os grupos de cada etapa.',
          },
          { certo: 0, outro: 'Olhe o estoque: ficou alguma figurinha fora?' },
        ],
        explanation: 'Isso! 480 = 15 × 32, e não sobra nenhuma. São 32 pacotes.',
      },
    }),
    antes2(21, 1, {
      prompt: '1.000 lápis em caixas de 24. Tire os grupos e descubra quantos sobram.',
      hints: [
        '10 caixas de 24 usam 240 lápis. Tire de 240 em 240 enquanto der.',
        'O que sobra é sempre menor que 24.',
      ],
      rever: 'No vídeo: o que sobra é sempre menor que o grupo.',
      config: {
        dividendo: 1000,
        divisor: 24,
        lacunas: [
          { caixas: 2, max: 3 },
          { caixas: 2, max: 3 },
        ],
        plano: ['Grupos de dez', 'Grupos de um', 'O que sobra'],
      },
      solution: {
        registro: [
          {
            certo: 41,
            erros: [
              { valor: 5, fala: 'Foram 5 toques, mas cada toque do meio são 10 grupos.' },
              { valor: 410, fala: '410 caixas de 24 passam muito de 1.000. Confira os zeros.' },
              { valor: 960, fala: '960 são os lápis que os grupos de dez usaram.' },
            ],
            outro: 'Some os grupos de cada etapa.',
          },
          {
            certo: 16,
            erros: [{ valor: 40, fala: 'Com 40 ainda cabe mais uma caixa de 24.' }],
            outro: 'O que sobra é o que ficou no estoque no fim.',
          },
        ],
        explanation: '1.000 = 24 × 41 + 16. São 41 caixas cheias, e sobram 16 lápis.',
      },
    }),
  ],
  9: [
    novo2({
      prompt: 'Ligue cada história à conta que resolve.',
      hints: [
        'Pense na cena: junta, tira, forma grupos ou reparte?',
        'Leia quem tem mais antes de escolher.',
      ],
      rever: 'No vídeo: desenhe a história antes de escolher a conta.',
      config: {
        quadro: {
          tipo: 'ligar',
          esquerda: [
            'Debinha tem 30 figurinhas, 12 a mais que Dedé. Quantas Dedé tem?',
            'Júlio tinha 30 selos e ganhou 12. Quantos ele tem agora?',
            'São 5 caixas com 12 lápis em cada uma. Quantos lápis?',
            'As 30 fotos vão para 5 páginas iguais. Quantas em cada uma?',
          ],
          direita: ['30 + 12', '30 − 12', '5 × 12', '30 ÷ 5'],
          unico: true,
        },
        painel: { titulo: 'Agora calcule', linhas: ['Dedé tem [] figurinhas.'] },
        lacunas: [{ max: 3 }],
        pede: 'Volte à primeira história. Quantas figurinhas Dedé tem?',
        plano: ['Ligar à conta', 'Calcular'],
      },
      solution: {
        certo: [1, 0, 2, 3],
        porItem: [
          'Debinha é quem tem mais. Dedé tem 12 a menos que ela.',
          'Ele ganhou: os selos dele aumentaram.',
          'São grupos iguais: 12, 5 vezes.',
          'As fotos se repartem em 5 partes iguais.',
        ],
        acerto: 'Cada história achou a sua conta.',
        registro: [
          {
            certo: 18,
            erros: [
              { valor: 42, fala: 'Com 42 Dedé teria mais que Debinha. É ela quem tem 12 a mais.' },
            ],
            outro: 'Tire 12 de 30.',
          },
        ],
        explanation: 'Isso! 30 − 12 = 18. A palavra mais estava lá, mas a conta era de menos.',
      },
    }),
    novo2({
      prompt: 'Faça 25 × 7 × 4 do jeito fácil: toque nos dois números para juntar primeiro.',
      hints: ['Procure dois números que juntos dão 100.'],
      rever: 'No vídeo: trocar a ordem dos números não muda o resultado da multiplicação.',
      config: {
        quadro: { tipo: 'juntar', op: '×', numeros: [25, 7, 4], par: [0, 2] },
        painel: { titulo: 'A conta', linhas: ['25 × 7 × 4', '= []'] },
        lacunas: [{ max: 4 }],
        pede: 'Agora multiplique pelo número que ficou.',
        plano: ['Juntar os fáceis', 'Terminar a conta'],
      },
      solution: {
        acerto: '25 × 4 = 100. Bem mais fácil!',
        registro: [
          {
            certo: 700,
            erros: [
              { valor: 100, fala: '100 é só 25 × 4. Falta multiplicar por 7.' },
              { valor: 107, fala: 'É vezes 7, e não mais 7.' },
              { valor: 175, fala: '175 é 25 × 7. Falta multiplicar por 4.' },
            ],
            outro: 'Faça 100 × 7.',
          },
        ],
        explanation: '700! Juntando 25 e 4 primeiro, dá para fazer de cabeça.',
      },
    }),
    novo2({
      nome: CRIE_O_SEU,
      prompt: 'Invente uma história que combine com 6 × 8. Toque em cada espaço.',
      hints: ['Um número diz quantos grupos. O outro diz quantos há em cada grupo.'],
      rever: 'No vídeo: na multiplicação, todos os grupos têm a mesma quantidade.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['Zappy', 'Dedé', 'Debinha'] },
            { texto: 'encheu' },
            { numero: { min: 2, max: 12, passo: 1 } },
            { opcoes: ['caixas', 'sacolas', 'prateleiras'] },
            { texto: 'com' },
            { numero: { min: 2, max: 12, passo: 1 } },
            { opcoes: ['livros', 'laranjas', 'bolinhas'] },
            { texto: 'em cada uma.' },
          ],
          conta: { op: '×', a: 0, b: 1, pede: [6, 8] },
        },
        painel: { titulo: 'A conta', linhas: ['6 × 8 = []'] },
        lacunas: [{ max: 3, daConta: true }],
        pede: 'Resolva a sua história. Quantos são ao todo?',
        plano: ['Inventar a história', 'Resolver'],
      },
      solution: {
        acerto: 'A história combina com 6 × 8.',
        registro: [{ outro: 'Some 6 grupos de 8, ou faça 5 × 8 e ponha mais 8.' }],
        explanation: '48! Você inventou uma história de grupos iguais.',
      },
    }),
  ],
  10: [
    antes2(15, 1, { rever: 'No vídeo: para garantir, monte o pior caso e ponha mais uma.' }),
    antes2(15, 2, {
      rever: 'No vídeo: o pior caso enche todas as caixas até o limite, sem passar.',
    }),
  ],
  // ── Módulo 3 · Padrões e números escondidos ──
  11: [
    antes3(3, 1, { rever: 'No vídeo: pule de bloco em bloco, sem desenhar todas as figuras.' }),
    novo3({
      prompt: 'As cores se repetem de 3 em 3. Marque todos os lugares da cor amarela.',
      hints: ['O amarelo aparece nos lugares 2 e 5. De quanto em quanto ele volta?'],
      rever: 'No vídeo: os lugares da mesma cor deixam a mesma sobra na divisão.',
      config: {
        quadro: {
          tipo: 'marcar',
          numeros: Array.from({ length: 24 }, (_, i) => i + 1),
          por: 3,
          resto: 2,
          cores: ['azul', 'amarelo', 'verde'],
        },
        painel: { titulo: 'O bloco', linhas: ['azul, amarelo, verde,', 'azul, amarelo, verde…'] },
        depois: {
          pergunta: 'O que todos os lugares amarelos têm em comum?',
          cartas: ['São todos pares', 'Sobra 2 na divisão por 3', 'Terminam em 2 ou em 5'],
        },
        plano: ['Marcar os lugares', 'Achar o segredo'],
      },
      solution: {
        acerto: 'Todos os amarelos estão marcados.',
        depois: {
          certa: 1,
          porques: [
            'O 5 e o 11 estão marcados, e não são pares.',
            '',
            'O 8 e o 14 estão marcados também. Divida por 3 e veja a sobra.',
          ],
        },
        explanation:
          'Isso! 2, 5, 8, 11… Todos passam de um bloco inteiro e param no segundo lugar.',
      },
    }),
    antes3(3, 2, {
      nome: DESAFIO,
      rever: 'No vídeo: quando não sobra nada, o lugar é o último do bloco.',
    }),
  ],
  12: [
    novo3({
      prompt: 'Marque os números que estão na fila do 6: 6, 12, 18, 24…',
      hints: ['Está na fila quem se reparte em grupos de 6 sem sobra.'],
      rever: 'No vídeo: um número está na fila do seis quando dá para dividir por seis sem sobra.',
      config: {
        quadro: {
          tipo: 'marcar',
          numeros: [30, 16, 36, 26, 42, 44, 54, 56, 60, 62, 66, 76],
          por: 6,
          resto: 0,
        },
        painel: { titulo: 'A fila do 6', linhas: ['6, 12, 18, 24…', 'Quem mais está nela?'] },
        depois: {
          pergunta: 'E o 96? Ele também está na fila do 6?',
          cartas: [
            'Está: 96 ÷ 6 = 16, sem sobra',
            'Não está: sobra 2',
            'Não está: a fila acaba no 60',
          ],
        },
        plano: ['Marcar a fila', 'Conferir o 96'],
      },
      solution: {
        acerto: 'A fila do 6 está marcada.',
        depois: {
          certa: 0,
          porques: [
            '',
            '10 grupos de 6 são 60. Faltam 36, e 36 está na fila.',
            'A fila não acaba: sempre dá para pôr mais 6.',
          ],
        },
        explanation: 'Certo! 60 mais 36 são 96. Esses números são os múltiplos de 6.',
      },
    }),
    novo3({
      prompt: 'Faça a fila de quadrados de palitos crescer até a figura 8.',
      hints: ['A primeira tem 4 palitos. Quantos palitos novos cada figura ganha?'],
      rever: 'No vídeo: da primeira à quarta figura são só três saltos.',
      config: {
        quadro: { tipo: 'palitos', forma: 'quadrados', ate: 8 },
        painel: {
          titulo: 'Os palitos',
          linhas: ['Figura 1: 4 palitos', 'Cada nova: mais [] palitos', 'Figura 8: [] palitos'],
        },
        lacunas: [{ max: 2 }, { max: 3 }],
        pede: 'Compare a figura 1 com a 2. Quantos palitos entraram?',
        plano: ['Fazer a fila crescer', 'Contar os palitos'],
      },
      solution: {
        acerto: 'A figura 8 está pronta.',
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 4, fala: 'O palito do meio já estava lá: os dois quadrados dividem ele.' },
            ],
            outro: 'Conte só os palitos novos.',
          },
          {
            certo: 25,
            erros: [
              { valor: 28, fala: 'Da figura 1 à 8 são sete saltos, e não oito.' },
              { valor: 32, fala: '8 × 4 conta duas vezes os palitos do meio.' },
              { valor: 24, fala: 'Faltou o palito que abre a fila.' },
            ],
            outro: 'Comece em 4 e ponha 3 a cada salto. São sete saltos.',
          },
        ],
        explanation: 'Isso! 4 + 7 × 3 = 25. Da figura 1 à 8 são sete saltos.',
      },
    }),
  ],
  13: [
    antes3(5, 1, { rever: 'No vídeo: tirar o mesmo dos dois lados mantém a balança reta.' }),
    novo3({
      prompt: '1 caixa vale 5 pesinhos. Chegue a 3 caixas e 2 pesinhos no prato da esquerda.',
      hints: [
        'Multiplique as caixas dos dois lados por 3.',
        'Depois ponha 2 pesinhos em cada lado.',
      ],
      rever: 'No vídeo: multiplicar os dois lados pelo mesmo número também deixa a balança reta.',
      config: {
        quadro: { tipo: 'pratos', caixa: 5, vezes: 3, mais: 2 },
        painel: {
          titulo: 'A balança reta',
          linhas: ['1 caixa = 5 pesinhos', '3 caixas = [] pesinhos', '3 caixas e 2 pesinhos = []'],
        },
        lacunas: [{ max: 3 }, { max: 3 }],
        pede: 'A balança ficou reta. Quanto valem 3 caixas?',
        plano: ['Mudar os dois lados', 'Contar os pesinhos'],
      },
      solution: {
        acerto: 'Os dois pratos pesam o mesmo.',
        registro: [
          {
            certo: 15,
            erros: [
              { valor: 8, fala: 'É 3 vezes 5, e não 3 mais 5.' },
              { valor: 17, fala: 'Aí já entraram os 2 pesinhos. Aqui são só as caixas.' },
            ],
            outro: 'Cada caixa vale 5. São 3 caixas.',
          },
          {
            certo: 17,
            erros: [{ valor: 15, fala: 'Falta contar os 2 pesinhos soltos.' }],
            outro: 'Ponha 2 no que valem as 3 caixas.',
          },
        ],
        explanation: 'Isso! 3 caixas valem 15, e com 2 pesinhos a mais ficam 17 de cada lado.',
      },
    }),
  ],
  14: [
    novo3({
      prompt: 'Debinha deu 28 figurinhas e ganhou 10. Ficou com 64. Desfaça a história.',
      hints: ['Volte do fim para o começo. Qual foi a última coisa que aconteceu?'],
      rever: 'No vídeo: para achar o número escondido, desfaça a conta, do fim para o começo.',
      config: {
        quadro: {
          tipo: 'maquina',
          passos: [
            { op: '-', n: 28 },
            { op: '+', n: 10 },
          ],
          saida: 64,
        },
        painel: {
          titulo: 'O número escondido',
          linhas: ['□ − 28 + 10 = 64', '□ = []'],
        },
        lacunas: [{ max: 3 }],
        pede: 'Faça as contas de volta. Com quantas ela começou?',
        plano: ['Desfazer os passos', 'Achar o número'],
      },
      solution: {
        acerto: 'O caminho de volta está certo.',
        registro: [
          {
            certo: 82,
            erros: [
              { valor: 46, fala: 'Aí você repetiu a história. Para voltar, faça o contrário.' },
              { valor: 54, fala: 'Falta desfazer as 28 que ela deu.' },
              { valor: 102, fala: 'As 10 que ela ganhou precisam sair na volta.' },
            ],
            outro: 'Tire 10 de 64. Depois ponha 28.',
          },
        ],
        explanation: 'Ela tinha 82! Confira indo para a frente: 82 − 28 = 54, e 54 + 10 = 64.',
      },
    }),
    antes3(17, 2, {
      rever: 'No vídeo: comece pela pista mais simples e confira os valores em todas.',
    }),
    novo3({
      nome: CRIE_O_SEU,
      prompt: 'Invente um número escondido para alguém descobrir.',
      hints: ['O resultado precisa ser maior que o número somado.'],
      rever: 'No vídeo: quem somou se desfaz tirando.',
      config: {
        quadro: {
          tipo: 'inventar',
          partes: [
            { opcoes: ['Zappy', 'Dedé', 'Debinha', 'Helena'] },
            { texto: 'pensou num número, somou' },
            { numero: { min: 5, max: 50, passo: 5 } },
            { texto: 'e chegou a' },
            { numero: { min: 60, max: 200, passo: 10 } },
            { texto: '. Em que número pensou?' },
          ],
          conta: { op: '-', a: 1, b: 0 },
        },
        painel: { titulo: 'O número escondido', linhas: ['□ = []'] },
        lacunas: [{ max: 3, daConta: true }],
        pede: 'Desfaça a sua conta. Qual é o número escondido?',
        plano: ['Esconder o número', 'Achar o número'],
      },
      solution: {
        acerto: 'O número está escondido.',
        registro: [{ outro: 'A história somou. Para voltar, tire o que ela somou.' }],
        explanation: 'Achou! Some de novo e veja: a história chega ao mesmo resultado.',
      },
    }),
  ],
  15: [
    antes3(16, 1, {
      rever: 'No vídeo: quem faz as duas coisas fica no meio, dentro dos dois aros.',
      config: {
        nomes: ['skate', 'patins'],
        plano: ['Os dois juntos', 'Só skate e só patins', 'Todos'],
      },
      solution: {
        registro: [
          {
            certo: 10,
            erros: [{ valor: 13, fala: '13 conta também os do meio. Só skate é sem eles.' }],
            outro: 'Confira: de quem usa skate, tire os que estão no meio.',
          },
          {
            certo: 8,
            erros: [{ valor: 11, fala: '11 conta também os do meio. Só patins é sem eles.' }],
            outro: 'Confira: de quem usa patins, tire os que estão no meio.',
          },
          {
            certo: 21,
            erros: [
              { valor: 24, fala: 'Os do meio foram contados duas vezes.' },
              { valor: 18, fala: 'Faltou o meio: os que usam os dois.' },
            ],
            outro: 'Some as três regiões: só skate, o meio e só patins.',
          },
        ],
      },
    }),
    novo3({
      prompt: 'Ponha cada criança no desenho dos aros. Olhe o que ela faz no cartão.',
      hints: [
        'Quem faz os dois fica no meio. Quem não faz nenhum fica fora dos aros.',
        'Toque no cartão e depois no lugar.',
      ],
      rever: 'No vídeo: quem não faz nenhum dos dois fica do lado de fora e também conta na turma.',
      config: {
        quadro: {
          tipo: 'aros',
          nomes: ['futebol', 'dança'],
          pessoas: [
            { nome: 'Lia', a: true, b: false },
            { nome: 'Caio', a: true, b: true },
            { nome: 'Nina', a: false, b: true },
            { nome: 'Rui', a: false, b: false },
            { nome: 'Bia', a: true, b: false },
            { nome: 'Davi', a: true, b: false },
            { nome: 'Iara', a: true, b: true },
            { nome: 'Téo', a: false, b: true },
            { nome: 'Ana', a: false, b: false },
            { nome: 'Ivo', a: true, b: false },
          ],
        },
        painel: {
          titulo: 'As 10 crianças',
          linhas: ['Fazem pelo menos um: []', 'Não fazem nenhum: []'],
        },
        lacunas: [{ max: 2 }, { max: 2 }],
        pede: 'Quantas fazem pelo menos um dos dois?',
        plano: ['Pôr nos aros', 'Contar os grupos'],
      },
      solution: {
        acerto: 'Os cartões estão certos.',
        registro: [
          {
            certo: 8,
            erros: [
              {
                valor: 10,
                fala: 'Quem está no meio foi contado duas vezes. Conte cada criança uma vez.',
              },
              { valor: 6, fala: 'Faltou o meio: quem faz os dois também faz pelo menos um.' },
              {
                valor: 2,
                fala: 'Esses são os que fazem os dois. Conte todos os que estão nos aros.',
              },
            ],
            outro: 'Conte todas as crianças que estão dentro de algum aro.',
          },
          {
            certo: 2,
            erros: [{ valor: 0, fala: 'Olhe fora dos aros: há crianças lá.' }],
            outro: 'Conte as crianças que ficaram fora dos aros.',
          },
        ],
        explanation: 'Isso! 8 fazem pelo menos um e 2 não fazem nenhum: juntas, as 10 crianças.',
      },
    }),
  ],
}
