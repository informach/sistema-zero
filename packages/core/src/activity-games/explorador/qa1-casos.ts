import type { CasosDoArquiteto } from './arquiteto-casos'

/**
 * O caso próprio do Arquiteto nas aulas 1 a 4 (revisão de 22/12/2026; ver `arquiteto-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os quatro protótipos (`qr1-aulas.ts`) repetiam os números do Construtor (aulas 1, 3, 4 e 9). Aqui
 * cada momento ganha um caso que nenhuma outra faixa usa, com tudo o que depende dos números
 * recalculado pela mecânica (`k1.ts` e `k2.ts`): a fala do começo, as dicas, a config, a solução, a
 * previsão e a revisão da solução do colega (o erro no mesmo passo conceitual do protótipo). As
 * dicas e os retornos de resposta errada apontam o que conferir, sem dizer a resposta.
 */
export const CASOS_QA1: CasosDoArquiteto = {
  // ── Aula 1 · Contar, comparar e transformar quantidades (`aula_con_casas`)
  // Antes: 0, 3 e 4 (430) e 0, 4 e 5 (540), os do Construtor 1.
  // Agora: momento 1 com 0, 5 e 9 → 950 (registro 9 × 100 + 5 × 10 + 0); momento 2 com 0, 7 e 7 → 770
  // (o mesmo algarismo vale 700 na centena e 70 na dezena, a notação 100a + 10b + c do vídeo).
  1: [
    {
      prompt: 'Forme o maior número com 0, 5 e 9. Siga o plano: comece pela centena.',
      hints: [
        'Cada casa vale dez vezes a da direita: comece pela centena, com o maior cartão.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [5, 0, 9] },
      solution: {
        numero: 950,
        registro: [
          {
            certo: 950,
            erros: [
              {
                valor: 14,
                fala: 'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
              },
              { valor: 905, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 590, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 509, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 95, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
              { valor: 59, fala: 'Leia na ordem das casas: centena, dezena, unidade.' },
            ],
            outro: 'Leia o número que você montou, casa por casa, da esquerda para a direita.',
          },
        ],
        explanation: 'Isso! 9 × 100 + 5 × 10 + 0 = 950, o maior número com 0, 5 e 9.',
      },
      prever: {
        pergunta: 'Com 0, 5 e 9, em que casa o zero vai ficar no maior número?',
        opcoes: ['Na dezena', 'Na unidade'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 0, 5 e 9',
        linhas: [
          'O maior cartão, 9, vai na centena.',
          'Depois o 0 na dezena, para o número ficar redondo.',
          'O 5 fica na unidade: 905.',
          'Resposta: 905.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: a centena é a casa que vale mais.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Depois o 5 na dezena, porque a dezena vale mais que a unidade.', ''],
          [
            'Depois o 0 na dezena: o zero não muda nada.',
            'Muda, sim: na dezena o 0 vale 0 × 10, e o 5 valeria 5 × 10. O zero desperdiça a casa.',
          ],
          [
            'Somar 9 + 5 + 0 para conferir o total.',
            'A soma é 14 em qualquer ordem: ela não diz qual número é o maior.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora sem registro: forme o maior número com 0, 7 e 7.',
      hints: [
        'Os dois setes não valem o mesmo: o valor depende da casa em que cada um fica.',
        'Toque num cartão e depois na casa.',
      ],
      config: { cartas: [7, 0, 7] },
      solution: {
        numero: 770,
        explanation: '770 é o maior: o mesmo 7 vale 700 na centena e 70 na dezena.',
      },
      prever: {
        pergunta: 'Agora há dois setes. No maior número, os dois setes vão valer o mesmo?',
        opcoes: ['Valem o mesmo', 'Valem diferente'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 0, 7 e 7',
        linhas: [
          'Um 7 vai na centena: é a casa que vale mais.',
          'Sobram o outro 7 e o 0.',
          'Os dois setes são iguais, então tanto faz: 707 ou 770.',
          'Resposta: 707.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: a centena leva um 7.',
          'Esta está certa: é o que sobra para a dezena e a unidade.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          ['O outro 7 deveria ir na unidade.', 'Na unidade o 7 vale só 7. Na dezena vale 70.'],
          ['Não tanto faz: o 7 na dezena vale 70, e na unidade, só 7. 770 é maior que 707.', ''],
          ['O zero deveria ir na centena.', 'Zero na centena não forma número de três algarismos.'],
        ],
      },
    },
  ],

  // ── Aula 2 · Frações com um inteiro de referência (`aula_con_fracoes`)
  // Antes: barras de 12 (sobram 4) e de 24 (sobram 8), as do Construtor 4.
  // Agora: momento 1 com 30 peças, sem as tesouras e com o registro inteiro (metade 15, um terço do
  // resto 5, sobram 10: um terço da barra); momento 2 com 36 peças e só o "sobram" (12, de novo um
  // terço da barra: a fração da fração não depende do tamanho do começo). As barras de 30 e 36
  // entraram na mecânica nesta revisão (`CON_FRACOES_MAX_PECAS`, `k1.ts`); nenhuma outra faixa as usa.
  // As lacunas do momento 1 têm 2 algarismos cada, para caber o erro típico do terço (10, o terço
  // da barra toda).
  2: [
    {
      prompt: 'A barra tem 30 peças. Use a metade: corte a barra em 2 partes iguais.',
      hints: [
        'Corte a barra no meio e use uma metade. Depois, o que restou vira o novo inteiro.',
        'O terço do segundo passo é do que restou, não da barra toda.',
      ],
      config: { pecas: 30, tesouras: false, lacunas: [2, 2, 2] },
      solution: {
        sobram: 10,
        registro: [
          { certo: 15, outro: 'Conte as peças de uma metade.' },
          {
            certo: 5,
            erros: [
              {
                valor: 10,
                fala: 'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
              },
            ],
            outro: 'Conte as peças da parte que você usou agora.',
          },
          {
            certo: 10,
            erros: [
              { valor: 5, fala: 'Esse é o terço que você usou. Conte as peças que ficaram.' },
              { valor: 15, fala: 'Falta tirar o terço que você usou.' },
              {
                valor: 25,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
              {
                valor: 20,
                fala: 'O terço é do que restou da metade, e a metade usada também saiu da barra.',
              },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, marca: 'usada' },
          { lacuna: 1, valor: 10, marca: 'resto' },
          { lacuna: 1, marca: 'terco' },
          { lacuna: 2, valor: 5, marca: 'terco' },
          { lacuna: 2, valor: 15, marca: 'terco' },
          { lacuna: 2, valor: 25, marca: 'usada' },
          { lacuna: 2, valor: 20, marca: 'resto' },
          { lacuna: 2, marca: 'sobra' },
        ],
        explanation:
          'Isso! Metade de 30 é 15. Um terço de 15 é 5. Sobram 10: um terço da barra toda.',
      },
      prever: {
        pergunta: 'Vão sobrar mais ou menos que um quarto da barra?',
        opcoes: ['Mais que um quarto', 'Menos que um quarto'],
        certo: 0,
      },
      revisar: {
        titulo: 'A solução de um colega para 30 peças',
        linhas: [
          'Usa a metade: 30 ÷ 2 = 15. Restam 15.',
          'Um terço das 30 peças: 30 ÷ 3 = 10.',
          'Sobram 15 − 10 = 5.',
          'Resposta: sobram 5 peças.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: metade de 30 é 15, e as outras 15 ficam.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Um terço de 30 é 10 mesmo: a linha está certa.',
            'A conta está certa, mas o terço é do que restou, e não das 30.',
          ],
          [
            'Somar 1/2 + 1/3 e tirar essa fração das 30.',
            'Não se somam frações de inteiros diferentes. Cada fração tem o seu inteiro.',
          ],
          ['Um terço do que restou: 15 ÷ 3 = 5. Depois sobram 10.', ''],
        ],
      },
    },
    {
      prompt: 'Agora são 36 peças. Use a metade, depois um terço do que restou.',
      hints: ['Primeiro a metade. Depois um terço do que restou, não das 36.'],
      config: { pecas: 36, tesouras: false, lacunas: [2] },
      solution: {
        sobram: 12,
        registro: [
          {
            certo: 12,
            erros: [
              { valor: 6, fala: 'Esse é o terço que você usou. Conte as peças que ficaram.' },
              { valor: 18, fala: 'Essa é a metade. Falta usar um terço do resto.' },
              {
                valor: 24,
                fala: 'O terço é do resto, as peças que sobraram da metade, e não das 36.',
              },
              {
                valor: 30,
                fala: 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
              },
            ],
            outro: 'Conte as peças que não estão cinza.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 6, marca: 'terco' },
          { lacuna: 0, valor: 18, marca: 'terco' },
          { lacuna: 0, valor: 24, marca: 'resto' },
          { lacuna: 0, valor: 30, marca: 'usada' },
          { lacuna: 0, marca: 'sobra' },
        ],
        explanation:
          'Sobram 12, um terço das 36! Metade de 36 é 18, um terço de 18 é 6, e 18 − 6 = 12.',
      },
      prever: {
        pergunta: 'Com 36 peças, o que sobra é que fração da barra toda?',
        opcoes: ['Um terço', 'Um sexto', 'Metade'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 36 peças',
        linhas: [
          'Metade de 36 é 18. Restam 18.',
          'Um terço do resto: 18 ÷ 3 = 6.',
          'Sobram 36 − 6 = 30.',
          'Resposta: sobram 30 peças.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: usou 18 e ficaram 18.',
          'Esta está certa: o terço é do que restou, 18.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Tirou o 6 das 36. Deve tirar do que restou: 18 − 6 = 12.', ''],
          [
            'Um terço de 36 é 12: sobram 36 − 12 = 24.',
            'O terço é do resto, 18, e não das 36. E a metade usada também sai.',
          ],
          [
            'Nada: 30 + 6 = 36, a conta fecha.',
            'Falta a metade usada: 18 + 6 + 30 = 54, mais que 36.',
          ],
        ],
      },
    },
  ],

  // ── Aula 3 · Do desenho à generalização (`aula_con_ciclo`)
  // Antes: posições 23 (círculo) e 30 (quadrado), as do Construtor 3.
  // Agora: momento 1 com a posição 38 = 3 × 12 + 2 (sobra 2, o círculo); momento 2 com o bloco
  // começando no círculo (círculo, quadrado, estrela) e a posição 42 = 3 × 14 + 0 (sobra zero: o
  // último do bloco, que agora é a estrela, e não o quadrado de todas as outras faixas).
  3: [
    {
      prompt:
        'Estrela, círculo, quadrado... Qual fica na posição 38? Primeiro toque no bloco que se repete.',
      hints: ['Pule de bloco em bloco sem passar do 38. Depois veja quantas posições sobram.'],
      config: { posicao: 38 },
      solution: {
        figura: 'circulo',
        registro: [
          {
            certo: 2,
            erros: [{ valor: 3, fala: 'Com 3 fecha outro bloco: chegaria ao 39, depois do 38.' }],
            outro: 'Do fim do último bloco inteiro até o 38, quantas posições sobram?',
          },
        ],
        realce: [
          { lacuna: 0, valor: 3, marca: 'outro' },
          { lacuna: 0, marca: 'sobra' },
        ],
        porques: [
          {
            figura: 'estrela',
            text: 'A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.',
            marca: 'sobra',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
            marca: 'sobra',
          },
        ],
        explanation: 'Isso! 38 = 3 × 12 + 2. Sobra 2: o 2º do bloco é o círculo.',
      },
      prever: {
        pergunta: 'A posição 38 cai no começo, no meio ou no fim de um bloco?',
        opcoes: ['Começo', 'Meio', 'Fim'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para a posição 38',
        linhas: [
          'O bloco é estrela, círculo, quadrado: 3 símbolos.',
          '12 blocos de 3 chegam ao 36. De 36 a 38 sobram 2.',
          'Conto o 36 como estrela, então o 38 é quadrado.',
          'Resposta: quadrado.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: o bloco que se repete tem 3 símbolos.',
          'Esta está certa: 12 × 3 = 36, e de 36 até 38 faltam 2.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Devia contar 2 depois do 38: 39 e 40.',
            'A pergunta é a posição 38. Passar dela muda a pergunta.',
          ],
          ['O 36 fecha o 12º bloco: é quadrado. O 37 é estrela e o 38, círculo.', ''],
          [
            'Desenhar até o 9 e ver o símbolo que mais aparece.',
            'Contar o que mais aparece não diz quem está no 38. O resto por 3 diz.',
          ],
        ],
      },
    },
    {
      prompt:
        'Agora o bloco começa no círculo. Qual fica na posição 42? Pule blocos e escolha o símbolo.',
      hints: [
        'Pule blocos sem passar do 42 e veja o que sobra. Sobra zero quer dizer que a posição fecha um bloco.',
      ],
      config: { bloco: ['circulo', 'quadrado', 'estrela'], posicao: 42 },
      solution: {
        figura: 'estrela',
        porques: [
          {
            figura: 'circulo',
            text: 'O círculo abre o bloco. Veja se sobra alguma posição depois dos blocos inteiros.',
            marca: 'ultimo',
          },
          {
            figura: 'quadrado',
            text: 'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
            marca: 'meio',
          },
        ],
        explanation:
          'Estrela! 42 = 3 × 14 + 0: o 42 fecha o 14º bloco, e este bloco termina na estrela.',
      },
      prever: {
        pergunta: 'O bloco agora começa no círculo. Na posição 42, o resto por 3 vai ser zero?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para a posição 42',
        linhas: [
          '42 ÷ 3 = 14 blocos, e não sobra nada.',
          'Sem sobra, o 42 abre um bloco novo: círculo.',
          'Resposta: círculo.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: 14 blocos de 3 chegam ao 42, sem sobra.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          ['Sem sobra, o 42 fica no meio: quadrado.', 'Meio é sobra 2. Sobra zero não é o meio.'],
          ['Sem sobra, o 42 fecha o 14º bloco: é o último, a estrela.', ''],
          [
            'A posição 14 tem o quadrado, então a 42 também tem.',
            'O 14 conta os blocos, não é uma posição do caso. E o 14 deixa sobra 2; o 42, sobra 0.',
          ],
        ],
      },
    },
  ],

  // ── Aula 4 · Contagem em etapas e por casos (`aula_con_tabela`)
  // Antes: 2 símbolos × 5 molduras (10 e 9) e 4 × 4 (15), os do Construtor 9.
  // Agora: momento 1 com 3 símbolos × 4 molduras, o coração no losango proibido (12 ao todo, 11
  // podem); momento 2 com 4 símbolos × 5 molduras, a lua no hexágono proibida (19 podem).
  4: [
    {
      prompt:
        '3 símbolos e 4 molduras. Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
      hints: [
        'Toque num símbolo: ele testa cada moldura. Depois troque o símbolo.',
        'Primeiro conte a tabela toda, até a casa do cadeado. Depois tire só ela.',
      ],
      config: {
        simbolos: ['estrela', 'lua', 'coracao'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango'],
        proibido: [2, 3],
      },
      solution: {
        lacunas: [
          {
            certo: 12,
            erros: [
              {
                valor: 7,
                fala: '3 mais 4 conta as peças, não os pares. Cada linha da tabela tem uma casa por moldura.',
              },
              {
                valor: 11,
                fala: 'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
              },
            ],
            outro: 'Conte as casas: uma linha por símbolo, uma casa por moldura.',
          },
          {
            certo: 11,
            erros: [
              { valor: 12, fala: 'Essa conta ainda tem o par proibido. Tire só ele.' },
              { valor: 10, fala: 'Só um par é proibido. Tire só ele.' },
              { valor: 8, fala: 'Só sai a casa do cadeado, não a linha inteira do coração.' },
              { valor: 9, fala: 'Só sai a casa do cadeado, não a coluna inteira do losango.' },
              { valor: 6, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
            ],
            outro: 'Confira: todos os pares menos o do cadeado.',
          },
        ],
        proximos: ['Isso: esses são todos os pares. Agora tire só o do cadeado.'],
        explanation: 'Isso! 3 × 4 = 12 pares ao todo, menos 1 proibido: 11.',
      },
      prever: {
        pergunta: '3 símbolos, 4 molduras e um par proibido. Há mais de 10 pares permitidos?',
        opcoes: ['Mais de 10', 'Até 10'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para 3 símbolos e 4 molduras',
        linhas: [
          'Cada símbolo pode ir com 4 molduras.',
          'São 3 símbolos: 3 × 4 = 12 pares.',
          'Um par é proibido.',
          'Tiro 1 de cada símbolo: 12 − 3 = 9.',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: cada linha da tabela tem 4 casas.',
          'Esta está certa: 3 linhas de 4 casas dão 12 pares.',
          'Esta está certa: só a casa do cadeado é proibida.',
          '',
        ],
        pergunta: 'Como fica a linha 4 certa?',
        certo: 1,
        cartoes: [
          ['3 + 4 = 7 pares.', 'Somar conta as peças. Os pares são símbolo com moldura: 3 × 4.'],
          ['Só um par é proibido: 12 − 1 = 11.', ''],
          [
            'Fica 12: o proibido também é um par.',
            'O proibido não pode ser feito. Ele sai da conta.',
          ],
        ],
      },
    },
    {
      prompt: 'Agora 4 símbolos e 5 molduras. Um par é proibido. Faça a tabela.',
      hints: ['Conte a tabela toda e tire só o par do cadeado.'],
      config: {
        simbolos: ['estrela', 'lua', 'coracao', 'gota'],
        molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'hexagono'],
        proibido: [1, 4],
      },
      solution: {
        lacunas: [
          {
            certo: 19,
            erros: [
              { valor: 20, fala: 'Essa é a tabela toda. Um par é proibido.' },
              { valor: 9, fala: '4 mais 5 conta as peças, não os pares.' },
              {
                valor: 8,
                fala: 'Somar as peças e tirar o proibido ainda conta peças. Os pares são as casas da tabela.',
              },
              { valor: 15, fala: 'Só sai a casa do cadeado, não a linha inteira da lua.' },
              { valor: 16, fala: 'Só sai a casa do cadeado, não a coluna inteira do hexágono.' },
              { valor: 12, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
            ],
            outro: 'Conte os pares de cada linha e some.',
          },
        ],
        explanation: 'Isso! 4 × 5 = 20 pares na tabela, menos o proibido: 19.',
      },
      prever: {
        pergunta: '4 símbolos, 5 molduras e um par proibido. Os permitidos chegam a 20?',
        opcoes: ['Chegam', 'Não chegam'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução, para 4 símbolos e 5 molduras',
        linhas: [
          '4 símbolos com 5 molduras: 4 × 5 = 20 pares.',
          'O par proibido é a lua no hexágono.',
          'Tiro os pares com lua e com hexágono: 20 − 8.',
          'Resposta: 12 pares.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: a tabela 4 por 5 tem 20 casas.',
          'Esta está certa: é a casa do cadeado.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Só sai o par lua no hexágono: 20 − 1 = 19.', ''],
          [
            'Devia tirar só os 5 com lua: 20 − 5 = 15.',
            'A lua em outra moldura é permitida. Só um par é proibido.',
          ],
          [
            'Devia somar as peças: 4 + 5 = 9 pares.',
            'Somar conta as peças. Os pares são as 20 casas da tabela.',
          ],
        ],
      },
    },
  ],
}
