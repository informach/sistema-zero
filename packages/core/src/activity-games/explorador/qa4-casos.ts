import type { CasosDoArquiteto } from './arquiteto-casos'

/**
 * O caso próprio do Arquiteto nas aulas 17 a 22 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * As aulas 17, 18, 20, 21 e 22 repetiam o Inventor (11, 13, 16, 17 e 18) com os mesmos números;
 * a 21 repetia também o Construtor 12 (no momento 2, a mesma regra “todo triângulo é listrado”).
 * A aula 19 é do Arquiteto (`aula_arq_separadores`): o Visionário 11 e o Realizador 38 partem dela,
 * então os números ficam; mudam só os retornos que entregavam a conta pronta. Em todos os
 * momentos, a dica, os retornos e a previsão apontam o que conferir, sem dizer a resposta de uma
 * lacuna ainda vazia nem o resultado; a festa (`explanation`) e o cartão certo da revisão dizem.
 */
export const CASOS_QA4: CasosDoArquiteto = {
  // ── Aula 17 · Relações geométricas que explicam a figura (aula_con_diagonais).
  // Antes: o pentágono (3 triângulos, 540°) e o hexágono (720°), os do Inventor 11.
  // Agora: o decágono, 10 lados (7 diagonais, 8 triângulos, 1440°) e o undecágono, 11 lados
  // (9 triângulos, 1620°): um lado a mais, 180° a mais. Os outros números de lados (5 a 9 e 12)
  // já são de outras faixas; o 10 e o 11 eram os únicos livres.
  17: [
    {
      prompt:
        'Quanto somam os ângulos internos do decágono, 10 lados? Do canto amarelo, trace as diagonais.',
      hints: [
        'Do canto amarelo, toque nos cantos que não são vizinhos.',
        'Conte os triângulos pintados antes de pensar na soma.',
      ],
      config: {
        lados: 10,
        lacunas: [
          { caixas: 1, max: 2 },
          { caixas: 4, max: 4 },
        ],
      },
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 7, fala: '7 são as diagonais. Conte os triângulos pintados.' },
              { valor: 10, fala: '10 são os lados. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 1440,
            erros: [
              {
                valor: 1800,
                fala: '10 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
              },
              { valor: 1620, fala: 'Isso dá 9 triângulos. Confira quantos você contou.' },
              {
                valor: 1260,
                fala: 'Isso dá 7 triângulos: 7 são as diagonais. Use os triângulos.',
              },
            ],
            outro:
              'Confira a conta: 180 é 100 + 80. Multiplique cada parte pelos triângulos e some.',
          },
        ],
        explanation: 'Isso! 8 triângulos de 180°: 8 × 180 = 1440°.',
      },
      prever: {
        pergunta: 'Quantos triângulos saem de um canto do decágono?',
        opcoes: ['10, um por lado', 'Menos de 10', 'Mais de 10'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para o decágono',
        linhas: [
          'O decágono tem 10 lados e 10 cantos.',
          'Cada lado dá um triângulo: são 10 triângulos.',
          'Cada triângulo soma 180°: 10 × 180.',
          'Resposta: 1800°.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: é o decágono do problema.',
          '',
          'Cada triângulo soma 180°, sim. O erro é quantos são: procure antes.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Cada canto dá um triângulo: também são 10.',
            'Cantos e lados são 10. De um canto, as 7 diagonais cortam só 8 triângulos.',
          ],
          [
            'Medir os 10 ângulos no desenho e somar.',
            'Medir parece, mas não prova. Os triângulos provam.',
          ],
          ['De um canto saem 10 − 3 = 7 diagonais: são 10 − 2 = 8 triângulos.', ''],
        ],
      },
    },
    {
      prompt: 'Agora o undecágono, 11 lados. Trace as diagonais do canto amarelo e ache a soma.',
      hints: ['Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.'],
      config: { lados: 11, lacunas: [{ caixas: 4, max: 4 }] },
      solution: {
        registro: [
          {
            certo: 1620,
            erros: [
              { valor: 1980, fala: '11 × 180 conta um por lado. Conte os triângulos pintados.' },
              {
                valor: 1440,
                fala: '1440 é a soma do decágono, ou 8 diagonais × 180. Conte os triângulos pintados.',
              },
              { valor: 1800, fala: 'Isso dá 10 triângulos. Conte de novo os pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 9 triângulos de 180°: 1620°. Um lado a mais, 180° a mais.',
      },
      prever: {
        pergunta: 'Um lado a mais (11 lados). A soma cresce quanto?',
        opcoes: ['Mais 180°', 'Mais 360°', 'Não muda'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para o undecágono',
        linhas: [
          'O undecágono tem 11 lados.',
          'Ligando o centro aos 11 cantos, saem 11 triângulos.',
          'A soma é 11 × 180 = 1980°.',
          'Resposta: 1980°.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é o polígono do problema.',
          'Esta está certa: cada lado e o centro formam um triângulo.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Os ângulos em volta do centro não são do polígono: 1980 − 360 = 1620.', ''],
          [
            'Do centro não vale: só se pode partir de um canto.',
            'Partir do centro vale, sim. Só falta tirar a volta inteira em torno dele.',
          ],
          [
            'Está certo: cada lado a mais soma 180°.',
            'Um lado a mais soma 180°: 1440 + 180 = 1620, e não 1980.',
          ],
        ],
      },
    },
  ],

  // ── Aula 18 · Construções, vistas, planificações e volume (aula_inv_piramide).
  // Antes: base 6 × 5 = 30 e altura 2 (prisma 60, pirâmide 20) e base 8 × 6 = 48 (32), os do
  // Inventor 13. Agora: base 7 × 6 = 42 e altura 2 (prisma 84, pirâmide 28) e base 9 × 9 = 81
  // e altura 2 (prisma 162, pirâmide 54). A base 54 (e a 36, a 72…) fica de fora: a apostila
  // do Arquiteto resolve “área da base 54 e altura 2”. A altura fica 2: com 3, a pirâmide daria o número da
  // base (quem digita a base acertaria sem entender); com 1, a fala da mecânica diz “Uma camadas”.
  18: [
    {
      prompt: 'Monte o prisma de base 42 e altura 2, uma camada por vez.',
      config: { largura: 7, profundidade: 6, altura: 2 },
      solution: {
        registro: [
          {
            certo: 84,
            erros: [
              {
                valor: 44,
                fala: '42 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 42.',
              },
              { valor: 42, fala: '42 é uma camada só. O prisma tem 2 camadas.' },
            ],
            outro: 'Conte as camadas e os cubinhos de cada uma.',
          },
          {
            certo: 28,
            erros: [
              {
                valor: 42,
                fala: '42 é a área da base, e também a metade do prisma. Quantas pirâmides encheram o prisma?',
              },
              { valor: 84, fala: '84 é o prisma todo. A pirâmide enche só uma parte dele.' },
              {
                valor: 81,
                fala: '84 − 3 tira 3 cubinhos. Foram 3 pirâmides iguais para encher o prisma.',
              },
              { valor: 14, fala: '14 é um terço da base: a altura ficou de fora.' },
            ],
            outro: 'Três pirâmides iguais encheram o prisma. Que parte do prisma é uma delas?',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'prisma' },
          { lacuna: 1, valor: 42, marca: 'base' },
          { lacuna: 1, valor: 14, marca: 'base' },
          { lacuna: 1, marca: 'prisma' },
        ],
        explanation: 'Isso! O prisma tem 84, e a pirâmide enche um terço: 28.',
      },
      revisar: {
        titulo: 'Um colega resolveu: base 42 e altura 2',
        linhas: [
          'A base tem área 42 e a altura é 2.',
          'A pirâmide é metade do prisma, como o triângulo.',
          'O prisma tem 42 × 2 = 84; a metade é 84 ÷ 2.',
          'Resposta: 42.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'O prisma de 84 está certo. O ÷ 2 vem do erro de antes: procure onde começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Três pirâmides iguais enchem o prisma: a pirâmide é um terço.', ''],
          [
            'A pirâmide é a metade: ela parece meio bloco.',
            'Parecer não prova. No brinquedo, foram 3 pirâmides para encher o prisma.',
          ],
          [
            'A pirâmide é o prisma menos 3: 84 − 3.',
            '84 − 3 tira só 3. Foram 3 pirâmides iguais para encher o prisma.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora a base é 9 × 9 = 81, e a altura é 2. Monte o prisma.',
      config: { largura: 9, profundidade: 9, altura: 2, lacunas: [{ caixas: 2, max: 3 }] },
      solution: {
        registro: [
          {
            certo: 54,
            erros: [
              {
                valor: 162,
                fala: '162 é o prisma inteiro. A pirâmide enche só uma parte dele.',
              },
              { valor: 81, fala: '81 é a área da base, e também a metade do prisma.' },
              { valor: 27, fala: '27 é um terço da base: a altura ficou de fora.' },
              {
                valor: 159,
                fala: '162 − 3 tira 3 cubinhos. Foram 3 pirâmides para encher o prisma.',
              },
            ],
            outro: 'O prisma tem 2 camadas de 81. A pirâmide enche que parte dele?',
          },
        ],
        realce: [
          { lacuna: 0, valor: 162, marca: 'prisma' },
          { lacuna: 0, valor: 81, marca: 'base' },
          { lacuna: 0, valor: 27, marca: 'base' },
          { lacuna: 0, marca: 'prisma' },
        ],
        explanation: 'A pirâmide tem 54: um terço do prisma de 162.',
      },
      prever: {
        pergunta:
          'A base ganhou 39 cubinhos por camada (de 42 para 81). O volume da pirâmide ganha 39 também?',
        opcoes: ['Ganha 39', 'Ganha menos de 39', 'Ganha mais de 39'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para base 81 e altura 2',
        linhas: [
          'A base tem área 81 e a altura é 2.',
          'A pirâmide é um terço do prisma de mesma base e altura.',
          'Um terço da base: 81 ÷ 3 = 27.',
          'Resposta: 27.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          'Esta está certa: 3 pirâmides enchem o prisma.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 2,
        cartoes: [
          [
            'Um terço da base, e depois mais 2: 27 + 2 = 29.',
            'Somar 2 não é usar a altura. O prisma tem 2 camadas de 81: 81 × 2.',
          ],
          [
            'A metade do prisma: 162 ÷ 2 = 81.',
            'Metade não: foram 3 pirâmides para encher o prisma, e não 2.',
          ],
          ['Um terço do prisma: 81 × 2 = 162, e 162 ÷ 3 = 54.', ''],
        ],
      },
    },
  ],

  // ── Aula 19 · Ordem, repetição e restrições (aula_arq_separadores, do próprio Arquiteto).
  // O caso fica: 2 objetos iguais em 3 caixas (6 filas) e 4 objetos (15). Mudam os retornos que
  // davam a conta pronta: “Divida por 2.” (depois do 12) e “Faça 4 × 3 e divida por 2.” no
  // momento 1; “6 × 5, e divida por 2.” no momento 2.
  19: [
    {
      solution: {
        registro: [
          {
            certo: 6,
            erros: [
              {
                valor: 12,
                fala: '12 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
              },
              {
                valor: 9,
                fala: '3 × 3 = 9 trata os 2 objetos como diferentes. Confira na sua lista.',
              },
            ],
            outro:
              'Cada fila da lista é uma escolha de 2 posições, entre as 4, para os separadores. Confira a conta com a lista.',
          },
        ],
      },
    },
    {
      solution: {
        registro: [
          {
            certo: 15,
            erros: [
              {
                valor: 30,
                fala: '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
              },
              {
                valor: 81,
                fala: '3 × 3 × 3 × 3 trata os objetos como diferentes. Aqui eles são iguais.',
              },
              {
                valor: 3,
                fala: 'Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.',
              },
              {
                valor: 6,
                fala: '6 era com 2 objetos, em 4 posições. Agora são 6 posições.',
              },
              {
                valor: 10,
                fala: '10 seria com 3 objetos, em 5 posições. Agora são 6 posições.',
              },
              {
                valor: 36,
                fala: '6 × 6 deixa os 2 separadores na mesma posição. Não pode.',
              },
            ],
            outro:
              'Cada fila é uma escolha de 2 posições, entre as 6, para os separadores. Trocar os dois não faz fila nova.',
          },
        ],
      },
    },
  ],

  // ── Aula 20 · Contar chances sem supor igualdade indevida (aula_inv_urna).
  // Antes: 2 A e 5 B (2/7, 1/6, 2/42) e 4 A e 4 B (4/8, 3/7, 12/56), os do Inventor 16.
  // Agora: 3 A e 4 B (3/7, 2/6, 6/42 = 1/7) e 5 A e 5 B (5/10, 4/9, 20/90 = 2/9). O 3 A e 6 B
  // fica de fora: a apostila do Arquiteto o resolve. A urna fica
  // em até 10 peças: o produto dos totais (10 × 9 = 90) ainda cabe nos dois algarismos da fração.
  20: [
    {
      config: { urna: 'BABBABA' },
      solution: {
        fracoes: [
          {
            certo: [3, 7],
            erros: [
              { fracao: [3, 4], fala: 'O total são todas as peças, A e B juntas.' },
              {
                fracao: [1, 2],
                igual: true,
                fala: 'A e B não têm a mesma chance: conte quantas há de cada.',
              },
              { fracao: [4, 7], fala: 'Essas são as B. Em cima vão as A.' },
            ],
            outro: 'Em cima, quantas A. Embaixo, quantas peças ao todo.',
          },
          {
            certo: [2, 6],
            erros: [
              {
                fracao: [3, 7],
                fala: 'A A que saiu não voltou: conte de novo as peças da urna.',
              },
              { fracao: [3, 6], fala: 'Uma A saiu: conte as A que sobraram.' },
              { fracao: [2, 7], fala: 'A peça saiu: agora há menos peças na urna.' },
            ],
            outro: 'Conte só o que ficou na urna: as A em cima, todas embaixo.',
          },
          {
            certo: [6, 42],
            erros: [
              {
                fracao: [9, 49],
                igual: true,
                fala: 'A 2ª chance não é a mesma da 1ª: a urna mudou.',
              },
            ],
          },
        ],
        explanation: 'Isso! 3/7 × 2/6 = 6/42, ou 1/7. Bem menos que tirar uma A só.',
      },
      prever: {
        pergunta:
          'Sem devolver a peça, duas A seguidas ficam mais ou menos prováveis do que com a peça devolvida?',
        opcoes: ['Mais prováveis', 'Igual', 'Menos prováveis'],
        certo: 2,
      },
      revisar: {
        titulo: 'A solução de um colega para 3 A e 4 B',
        linhas: [
          'A urna tem 3 A e 4 B: 7 peças.',
          '1ª ser A: 3 em 7, ou 3/7.',
          'A urna continua igual: 2ª ser A, também 3/7.',
          'As duas: 3/7 × 3/7 = 9/49.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: 3 A mais 4 B dão 7 peças.',
          'Esta está certa: são 3 A entre 7 peças.',
          '',
          'Multiplicar está certo. O 3/7 de novo vem do erro de antes: procure.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 1,
        cartoes: [
          [
            'São 2 tipos, A e B: 2ª ser A, 1/2.',
            'São 2 tipos, mas não com a mesma chance: na urna há mais B que A.',
          ],
          ['A 1ª A saiu e não voltou: sobram 2 A em 6. 2ª ser A: 2/6.', ''],
          [
            'Sobram 6 peças, e ainda 3 A: 2ª ser A, 3/6.',
            'A 1ª peça que saiu foi uma A. Conte de novo as A que sobraram.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora 5 A e 5 B. A 1ª ser A: 5/10. Tire uma A da urna.',
      config: { urna: 'ABBABAABBA' },
      solution: {
        fracoes: [
          { certo: [5, 10] },
          {
            certo: [4, 9],
            erros: [
              {
                fracao: [1, 2],
                igual: true,
                fala: 'A A que saiu não voltou: não é mais metade.',
              },
              { fracao: [5, 9], fala: 'Uma A saiu: conte as A que sobraram.' },
              { fracao: [4, 10], fala: 'A peça saiu: agora há menos peças na urna.' },
            ],
            outro: 'Conte só o que ficou na urna: as A em cima, todas embaixo.',
          },
          {
            certo: [20, 90],
            erros: [
              {
                fracao: [1, 4],
                igual: true,
                fala: 'Na 2ª retirada não é mais metade: a urna mudou.',
              },
            ],
          },
        ],
        explanation: '5/10 × 4/9 = 20/90, ou 2/9. Menos que 1/4!',
      },
      prever: {
        pergunta: '5 A e 5 B, metade de cada. A chance de duas A é 1/4?',
        opcoes: ['É 1/4', 'Menos que 1/4'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 5 A e 5 B',
        linhas: [
          'A urna tem 5 A e 5 B: 10 peças.',
          'Metade de cada, então cada retirada é 1/2.',
          '1ª ser A: 1/2. 2ª ser A: 1/2.',
          'As duas: 1/2 × 1/2 = 1/4.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: 5 A mais 5 B dão 10 peças.',
          '',
          'A 1ª, 5/10 = 1/2, está certa. A 2ª vem do erro de antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 0,
        cartoes: [
          ['Só a 1ª é 1/2. Depois de tirar uma A, sobram 4 A em 9: 4/9.', ''],
          [
            'Nada: com metade de cada, tanto faz a retirada.',
            'Não tanto faz: depois da 1ª A, a urna tem 4 A e 5 B.',
          ],
          [
            'Testei 10 vezes e deu perto de 1/4: está certo.',
            'Poucos testes variam. Conte a urna depois da 1ª A.',
          ],
        ],
      },
    },
  ],

  // ── Aula 21 · Dedução em cadeia e análise de procedimentos (aula_con_pistas).
  // Antes: “todo triângulo é listrado”, com o cartão triângulo (momento 1) e a volta “precisa ser
  // triângulo?” (momento 2), a ideia e a regra do Construtor 12 (o Inventor 17 já usa “todo
  // quadrado é liso” e “todo círculo é listrado”). Agora: “todo círculo é liso”, com o cartão
  // círculo (conclusão: liso), e “todo quadrado é listrado”, com a volta “precisa ser quadrado?”
  // (não precisa: um triângulo ou um círculo listrado respeita a regra).
  21: [
    {
      hints: [
        'Leia a regra: ela fala de todo círculo.',
        'O cartão é um círculo. O que a regra diz dele?',
      ],
      config: { regra: { forma: 'circulo', pintura: 'liso' }, cartao: 'circulo' },
      solution: {
        falas: [
          'Comece pelo plano: toque na placa e leia a regra.',
          'A regra: todo círculo é liso. Agora toque no cartão.',
          'O cartão é um círculo. Como ele é por dentro?',
          'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
        ],
        conclusao: {
          certa: 'liso',
          erros: [
            { valor: 'listrado', fala: 'Listrado não pode: a regra vale para todo círculo.' },
            {
              valor: 'nao',
              fala: 'Dá para saber, sim: a regra não deixa nenhum círculo de fora, nem o virado.',
            },
          ],
        },
        desenho: {
          certa: 'liso',
          erros: [
            {
              valor: 'listrado',
              fala: 'Listrado não pode: o cartão é círculo, e a regra vale para todo círculo.',
            },
          ],
        },
        explanation: 'Isso! A regra vale para todo círculo: esse cartão é liso.',
      },
      prever: {
        pergunta: 'A regra fala de todo círculo. Ela diz algo dos triângulos?',
        opcoes: ['Diz', 'Não diz'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega: o cartão virado',
        linhas: [
          'Regra: todos os círculos são lisos.',
          'O cartão virado é um círculo.',
          'Mas a regra pode valer só para a maioria.',
          'Resposta: não dá para saber se é liso.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é a regra, como está escrita.',
          'Esta está certa: o contorno é de círculo.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 1,
        cartoes: [
          [
            'A regra só vale para os cartões que dá para ver.',
            'A regra vale para todo círculo, virado ou não.',
          ],
          ['A regra vale para todo círculo: este também é liso.', ''],
          [
            'Só vendo o cartão por dentro dá para ter certeza.',
            'O cartão estava virado: quem garante é a regra.',
          ],
        ],
      },
    },
    {
      prompt: 'Um cartão é listrado. Precisa ser quadrado? Monte cartões e teste a regra.',
      hints: [
        'Monte cartões listrados de várias formas e veja a tabela.',
        'Leia o porquê de cada linha da tabela: o que a regra proíbe de verdade?',
      ],
      config: { regra: { forma: 'quadrado', pintura: 'listrado' } },
      solution: {
        falas: ['Um cartão é listrado. Precisa ser quadrado? Monte cartões e teste a regra.'],
        explanation: 'Não precisa! Um listrado pode ser de outra forma e respeitar a regra.',
      },
      prever: {
        pergunta: 'Um cartão listrado precisa ser quadrado?',
        opcoes: ['Precisa', 'Não precisa'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para o cartão listrado',
        linhas: [
          'Regra: todos os quadrados são listrados.',
          'Então todos os listrados são quadrados.',
          'O cartão é listrado, logo é quadrado.',
          'Resposta: precisa ser quadrado.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: é a regra, como está escrita.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Nada: testei 3 cartões listrados e todos eram quadrados.',
            'Testes não bastam. Um contraexemplo basta: veja a sua tabela.',
          ],
          [
            'Deveria ser: nenhum listrado é quadrado.',
            'Também não: os quadrados são listrados. Isso troca um erro por outro.',
          ],
          ['A regra não vira ao contrário: um triângulo listrado a respeita.', ''],
        ],
      },
    },
  ],

  // ── Aula 22 · O que uma transformação não consegue mudar (aula_inv_invariante).
  // Antes: começa com 5, alvo 12, e de (3, 9) para (5, 8), os do Inventor 18.
  // Agora: começa com 11, alvo 6 (todos ímpares; sobra 1 e 1), e de (4, 11) para (6, 10): a soma
  // fica 15 e o alvo soma 16. No histórico, o a passa por 6 quando o b está em 9.
  22: [
    {
      prompt: 'Comece com 11 peças. Cada jogada põe 2 ou tira 2. Jogue 4 vezes e tente chegar a 6.',
      config: { montes: [11], alvo: [6] },
      solution: {
        registro: [
          {
            certo: 1,
            erros: [
              { valor: 5, fala: '5 são os pares. A sobra é a peça sem par.' },
              { valor: 0, fala: 'Olhe o desenho: conte as peças que ficaram sem par.' },
              { valor: 2, fala: 'Se sobrassem 2, elas formariam mais um par.' },
            ],
            outro: 'A sobra é o que fica sem par quando você junta as peças de 2 em 2.',
          },
          {
            certo: 1,
            erros: [
              {
                valor: 0,
                fala: '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
              },
              { valor: 3, fala: 'Os 2 que entram formam um par novo: a sobra não muda.' },
            ],
            outro: 'A jogada mexe só em pares: a sobra continua a de antes.',
          },
        ],
        explanation: 'Isso! A sobra é sempre 1: todo número do jogo é ímpar. 6 é par: não dá.',
      },
      prever: {
        pergunta: 'Começando em 11, com +2 e −2, dá para chegar a 6?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega: 11 peças e o 6',
        linhas: [
          'Começa com 11; cada jogada põe ou tira 2.',
          'De 11 até 6 faltam tirar 5 peças.',
          '2 jogadas de −2 tiram 4; no fim, tira mais 1.',
          'Resposta: dá para chegar a 6.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é a regra do jogo.',
          'Esta está certa: 11 − 6 = 5.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Tirar 1 não vale. Com +2 e −2, a sobra 1 do 11 nunca some; 6 não tem sobra.', ''],
          [
            'No fim deveria pôr 2, em vez de tirar 1.',
            'Pôr 2 também não fecha: 11 − 4 + 2 = 9, ímpar de novo.',
          ],
          [
            'Deveria fazer 3 jogadas de −2: dá 5, quase 6.',
            'Quase não serve. Com −2, depois do 7 vem o 5: o 6 fica de fora.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora dois montes: a = 4 e b = 11. Passe 1 de b para a, 3 vezes. Alvo: (6, 10).',
      config: { montes: [4, 11], alvo: [6, 10] },
      solution: {
        registro: [
          {
            certo: 15,
            erros: [
              { valor: 44, fala: 'Aqui é somar, não multiplicar: 4 mais 11.' },
              { valor: 7, fala: 'Aqui é somar, não subtrair: 4 mais 11.' },
            ],
            outro: 'Some as duas quantidades da 1ª dupla: 4 e 11.',
          },
          {
            certo: 16,
            erros: [
              { valor: 15, fala: '15 é a soma do começo. Agora some o alvo: 6 mais 10.' },
              { valor: 60, fala: 'Aqui é somar, não multiplicar: 6 mais 10.' },
            ],
            outro: 'Confira: some 6 e 10.',
          },
        ],
        explanation: 'Isso! A soma fica sempre 15, e (6, 10) soma 16. Não dá para chegar.',
      },
      prever: {
        pergunta: 'De (4, 11), passando 1 de cada vez, dá para chegar a (6, 10)?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, de (4, 11) até (6, 10)',
        linhas: [
          'Começa em (4, 11); cada jogada faz a + 1 e b − 1.',
          'a e b andam separados: um de cada vez.',
          'a sobe 2 (vira 6) e b desce 1 (vira 10).',
          'Resposta: dá, com 3 jogadas.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: é a regra da jogada.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 1,
        cartoes: [
          [
            'Nada: a pode subir sozinho, se b ficar parado.',
            'Não pode: cada jogada faz a + 1 e b − 1 ao mesmo tempo.',
          ],
          ['a e b mudam juntos: a soma fica sempre 15, e 6 + 10 = 16.', ''],
          [
            'Andam juntos, e testei 5 jogadas sem chegar: não dá.',
            'A conclusão até bate, mas tentar não prova. A soma que nunca muda prova.',
          ],
        ],
      },
    },
  ],
}
