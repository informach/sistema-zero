import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 30 a 35 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * As aulas 30, 31, 32 e 35 repetiam o Construtor 16 e 18, o Arquiteto 28 (protótipo) e o Inventor
 * 28 com os mesmos números (e o Realizador 53, 63, 61 e 49 com os do protótipo); as aulas 33 e 34
 * usam mecânicas só do Visionário, mas o Realizador 67 e 68 parte delas com os mesmos números. As
 * doze trocam de caso; as respostas foram recalculadas pela mecânica e conferidas em
 * `packages/core/tests/aulas-visionario-casos-7.test.ts`. Dicas, retornos e previsões apontam o que
 * conferir, sem dizer o número de uma lacuna vazia; a 34 liga o `semAntecipar` de
 * `aula_vis_entre_quadrados` (a fala que pedia o intervalo dizia as duas contas) e a 35 o de
 * `aula_con_guardar`.
 */
export const CASOS_WV7: CasosDoVisionario = {
  // 30 · Conjuntos que se sobrepõem (`aula_con_aros`). Antes: 13, 11 e 3 (Construtor 16): só A 10,
  // só B 8, pelo menos um 21; 15, 12 e 5: 22. Agora: 47, 39 e 14: só A 33, só B 25, pelo menos um
  // 47 + 39 − 14 = 72 (a fronteira: nenhum = turma − 72, não turma − 47 − 39); 85, 72 e 38 (o
  // meio grande, total de três algarismos): 47 + 38 + 34 = 119 (a fronteira: meio maior com A e B
  // fixos dá total menor).
  30: [
    {
      prompt: '47 usam A, 39 usam B e 14 usam os dois. Onde ficam os 14? Toque na região.',
      hints: ['Quem usa os dois é de A e também de B. Que região é das duas ao mesmo tempo?'],
      config: { a: 47, b: 39, ab: 14, lacunas: [2, 2, 2] },
      solution: {
        registro: [
          {
            certo: 33,
            erros: [{ valor: 47, fala: '47 conta também os 14 do meio. Só A é sem eles.' }],
            outro: 'Confira: dos que usam A, tire os que estão no meio.',
          },
          {
            certo: 25,
            erros: [{ valor: 39, fala: '39 conta também os 14 do meio. Só B é sem eles.' }],
            outro: 'Confira: dos que usam B, tire os que estão no meio.',
          },
          {
            certo: 72,
            erros: [
              { valor: 86, fala: 'Os 14 do meio foram contados duas vezes.' },
              { valor: 58, fala: 'Faltou o meio: os 14 que usam os dois.' },
              { valor: 44, fala: 'Tirou o meio duas vezes: o meio conta uma vez.' },
            ],
            outro: 'Some as três regiões, cada uma uma vez.',
          },
        ],
        explanation:
          'Isso! 33 + 14 + 25 = 72 usam pelo menos um. Com gente nos dois, nenhum = turma − 72: turma − A − B só vale com o meio vazio.',
      },
      prever: {
        pergunta:
          'Dos inscritos, 47 usam A, 39 usam B e 14 usam ambos. Quem usa pelo menos um totaliza 47 + 39?',
        opcoes: ['É 47 + 39', 'É menos'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Quem não usa nenhum é sempre a turma menos os de A menos os de B.',
        casos: [
          {
            t: 'Turma 90; A 47, B 39, os dois 14',
            fala: '90 − 47 − 39 = 4, mas pelo menos um são 72: nenhum são 90 − 72 = 18. A afirmação cai!',
          },
          {
            t: 'Turma 90; A 47, B 39, os dois 0',
            fala: 'Sem ninguém nos dois, pelo menos um são 86, e 90 − 86 = 4: a conta acerta. Só confirma.',
          },
          {
            t: 'A 47, B 39, os dois 14; turma ?',
            fala: 'Sem o tamanho da turma não há conta para fazer: nem testa a afirmação.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando turma − A − B dá quem não usa nenhum?',
        condicoes: [
          {
            t: 'Quando a turma tem mais de 86.',
            porque: 'A turma de 90 passa de 86, e a conta deu 4 em vez de 18.',
          },
          { t: 'Quando ninguém usa os dois: A ∩ B vazio.', porque: '' },
          {
            t: 'Quando A tem mais gente que B.',
            porque: 'A tem 47 e B, 39, e mesmo assim a conta deu 4 em vez de 18.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora: 85 usam A, 72 usam B e 38 usam os dois. Quantos usam pelo menos um?',
      hints: ['Comece pela região de quem usa os dois. Depois pense em só A e só B.'],
      config: { a: 85, b: 72, ab: 38, lacunas: [3] },
      solution: {
        registro: [
          {
            certo: 119,
            erros: [
              { valor: 157, fala: 'Os 38 do meio foram contados duas vezes.' },
              {
                valor: 81,
                fala: 'O meio saiu duas vezes, ou ficou de fora: os 38 contam uma vez.',
              },
              {
                valor: 195,
                fala: 'Somar o meio de novo piora: os 38 já estão no 85 e no 72.',
              },
            ],
            outro: 'Conte cada região uma vez: só A, o meio e só B.',
          },
        ],
        explanation:
          'Isso! 47 + 38 + 34 = 119: o meio conta uma vez. Pelo menos um = A + B − meio, então só cresce quando A e B, juntos, crescem mais que o meio.',
      },
      prever: {
        pergunta: 'Agora 85, 72 e 38 nos dois. O total passa de 120?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Quando o meio aumenta, o total de quem usa pelo menos um aumenta.',
        casos: [
          {
            t: 'A 85 e B 72; o meio vai de 38 a 41',
            fala: '85 + 72 − 38 = 119 e 85 + 72 − 41 = 116: o meio cresceu e o total caiu. A afirmação cai!',
          },
          {
            t: 'A vai a 95, B 72; o meio vai de 38 a 41',
            fala: '95 + 72 − 41 = 126, mais que 119: aqui o total cresceu. Só confirma.',
          },
          {
            t: 'A 85 e B 72; o meio fica em 38',
            fala: 'O meio não mudou: nem testa a afirmação.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando um meio maior vem com um total maior?',
        condicoes: [
          {
            t: 'Quando o meio passa de 40.',
            porque: 'O meio foi a 41, e o total caiu de 119 para 116.',
          },
          {
            t: 'Quando A é maior que B.',
            porque: 'A tem 85 e B, 72, e o total caiu quando o meio subiu.',
          },
          { t: 'Quando A e B, juntos, crescem mais que o meio.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 31 · Duas condições precisam valer ao mesmo tempo (`aula_arq_sistema`). Antes: 28 e 17 (inteiro
  // 11, reduzido 6) e 34 e 21 (13 e 8), os números do Arquiteto 28 e do Realizador 63. Agora: 63 e
  // 39 (inteiro 24, reduzido 15: 63 ÷ 3 = 21 é inteiro e tenta a regra ingênua dos preços iguais);
  // 73 e 46 (27 e 19). As fronteiras: o par de uma relação nem sempre serve na outra (o ponto comum
  // das duas retas) e duas relações paralelas não têm par nenhum.
  31: [
    {
      prompt:
        '2 inteiros e 1 reduzido custam 63; 1 inteiro e 1 reduzido, 39. Leve a 2ª barra até a 1ª.',
      hints: ['Compare as duas barras: o que a 1ª tem a mais que a 2ª?'],
      config: { inteiro: 24, reduzido: 15 },
      solution: {
        registro: [
          {
            certo: 24,
            erros: [
              {
                valor: 21,
                fala: 'Dividir 63 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
              },
              { valor: 39, fala: '39 é a 2ª barra toda: inteiro mais reduzido.' },
              { valor: 63, fala: '63 é a 1ª barra toda. Tire dela a 2ª.' },
            ],
            outro: 'Olhe o que sobrou na 1ª barra: 63 menos 39.',
          },
          {
            certo: 15,
            erros: [
              { valor: 39, fala: '39 é o inteiro mais o reduzido juntos. Tire o inteiro.' },
              { valor: 24, fala: '24 é o inteiro. O reduzido é o resto da 2ª barra.' },
              { valor: 63, fala: 'Tire, não some: 39 − 24.' },
              {
                valor: 21,
                fala: '21 seria o preço se os três fossem iguais. Confira na 2ª barra: inteiro + reduzido = 39.',
              },
            ],
            outro: 'Na 2ª barra: inteiro + reduzido = 39. Tire o inteiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 21, marca: 'b1' },
          { lacuna: 0, valor: 39, marca: 'b2' },
          { lacuna: 0, valor: 63, marca: 'b1' },
          { lacuna: 0, marca: 'sobra' },
          { lacuna: 1, valor: 39, marca: 'b2' },
          { lacuna: 1, valor: 24, marca: 'b2' },
          { lacuna: 1, valor: 63, marca: 'b2' },
          { lacuna: 1, valor: 21, marca: 'b2' },
          { lacuna: 1, marca: 'b2' },
        ],
        explanation:
          'Isso! Inteiro 24, reduzido 15: 2 × 24 + 15 = 63 e 24 + 15 = 39. Só esse par está nas duas retas ao mesmo tempo.',
      },
      prever: {
        pergunta:
          'Dois inteiros e um reduzido custam 63. Um inteiro e um reduzido custam 39. O inteiro custa mais que 21?',
        opcoes: ['Mais que 21', '21 ou menos'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Se um par de preços serve na 1ª relação, ele também serve na 2ª.',
        pedido: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
        casos: [
          {
            t: 'x = 24 e y = 15',
            fala: '48 + 15 = 63 e 24 + 15 = 39: serve nas duas. Este caso só confirma.',
          },
          {
            t: 'x = 22 e y = 19',
            fala: '2 × 22 + 19 = 63 serve na 1ª, mas 22 + 19 = 41, não 39. A afirmação cai!',
          },
          {
            t: 'x = 30 e y = 9',
            fala: '2 × 30 + 9 = 69, não 63: nem serve na 1ª. Nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando um par da 1ª relação serve também na 2ª?',
        condicoes: [
          {
            t: 'Quando os dois preços são números inteiros.',
            porque: '22 e 19 são inteiros, e 22 + 19 = 41, não 39.',
          },
          { t: 'Quando o par é o ponto em que as duas retas se cruzam.', porque: '' },
          {
            t: 'Quando o inteiro custa mais que o reduzido.',
            porque: '22 é mais que 19, e mesmo assim 22 + 19 = 41.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 73 e 46. Tire a 2ª da 1ª e ache os dois preços.',
      hints: ['O que sobra quando a 2ª barra sai da 1ª? Depois teste o par nas duas.'],
      config: { inteiro: 27, reduzido: 19 },
      solution: {
        registro: [
          {
            certo: 27,
            erros: [
              { valor: 46, fala: '46 é a 2ª barra toda: inteiro mais reduzido.' },
              { valor: 73, fala: '73 é a 1ª barra toda. Tire dela a 2ª.' },
            ],
            outro: 'Olhe o que sobrou na 1ª barra: 73 menos 46.',
          },
          {
            certo: 19,
            erros: [
              { valor: 46, fala: '46 é o inteiro mais o reduzido juntos. Tire o inteiro.' },
              { valor: 27, fala: '27 é o inteiro. O reduzido é o resto da 2ª barra.' },
              { valor: 73, fala: 'Tire, não some: 46 − 27.' },
            ],
            outro: 'Na 2ª barra: inteiro + reduzido = 46. Tire o inteiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 46, marca: 'b2' },
          { lacuna: 0, valor: 73, marca: 'b1' },
          { lacuna: 0, marca: 'sobra' },
          { lacuna: 1, valor: 46, marca: 'b2' },
          { lacuna: 1, valor: 27, marca: 'b2' },
          { lacuna: 1, valor: 73, marca: 'b2' },
          { lacuna: 1, marca: 'b2' },
        ],
        explanation:
          'Isso! Inteiro 27, reduzido 19: 2 × 27 + 19 = 73 e 27 + 19 = 46. As duas retas não são paralelas e se cruzam num ponto só.',
      },
      prever: {
        pergunta:
          'Dois inteiros e um reduzido custam 73. Um inteiro e um reduzido custam 46. O reduzido custa menos que 23?',
        opcoes: ['Menos que 23', '23 ou mais'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Duas relações diferentes sempre têm um par que serve nas duas.',
        pedido: 'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
        casos: [
          {
            t: '2x + y = 73 e x + y = 46',
            fala: 'Tirando, sobra x = 27, e y = 19 serve nas duas. Este caso só confirma.',
          },
          {
            t: 'x + y = 46 e 2x + 2y = 73',
            fala: 'Dobrando a 1ª, 2x + 2y = 92, e a 2ª pede 73: nenhum par serve nas duas. A afirmação cai!',
          },
          {
            t: 'x + y = 46 escrita duas vezes',
            fala: 'É a mesma relação repetida, não duas diferentes: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando duas relações têm um par que serve nas duas?',
        condicoes: [
          {
            t: 'Quando os totais são números inteiros.',
            porque: '46 e 73 são inteiros, e mesmo assim nenhum par serve nas duas.',
          },
          { t: 'Quando as duas retas não são paralelas.', porque: '' },
          {
            t: 'Quando cada relação tem x e y.',
            porque: 'x + y = 46 e 2x + 2y = 73 têm x e y, e nenhum par serve nas duas.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 32 · Seguir, desfazer e explicar um procedimento (`aula_inv_maquina`). Antes: × 2 e + 5, saiu
  // 17 (Inventor 28): 12, 6 e 17; + 3 e × 3, saiu 33: 8. Agora: ÷ 3 e + 14, saiu 39 (desfazer uma
  // divisão é multiplicar): 25, 75 e 39; − 6 e × 4, saiu 92 (92 ÷ 4 + 6): 29. As fronteiras: a
  // ordem dos passos só não importa quando os dois são do mesmo tipo; só a saída múltipla de 4
  // volta a uma entrada inteira.
  32: [
    {
      prompt: 'Saiu 39. Qual era a entrada? Desfaça um passo da máquina.',
      hints: ['Leia a máquina na ordem em que ela rodou. Qual operação desfaz cada passo?'],
      config: {
        passos: [
          { op: 'dividido', n: 3 },
          { op: 'mais', n: 14 },
        ],
        saida: 39,
        lacunas: [2, 2, 2],
      },
      solution: {
        registro: [
          {
            certo: 25,
            erros: [
              { valor: 53, fala: 'Desfazer o + 14 é tirar 14, não somar.' },
              {
                valor: 13,
                fala: 'O ÷ 3 foi o 1º passo. Do fim para o começo, o + 14 vem antes.',
              },
            ],
            outro: 'Confira: que conta desfaz o + 14?',
          },
          {
            certo: 75,
            erros: [
              { valor: 22, fala: 'Desfazer o ÷ 3 é multiplicar por 3, não tirar 3.' },
              { valor: 28, fala: 'Desfazer o ÷ 3 é multiplicar por 3, não somar 3.' },
            ],
            outro: 'Pense: que número dividido por 3 dá 25?',
          },
          {
            certo: 39,
            erros: [
              { valor: 25, fala: 'Falta o + 14: 75 ÷ 3 dá 25, e depois soma 14.' },
              { valor: 11, fala: 'A máquina soma 14 no fim, não tira.' },
            ],
            outro: 'Rode na ordem da máquina: primeiro ÷ 3, depois + 14.',
          },
        ],
        explanation:
          'Isso! (39 − 14) × 3 = 75, e 75 ÷ 3 + 14 = 39. Como ÷ e + não trocam de lugar, desfazer começa pelo último passo.',
      },
      prever: {
        pergunta:
          'A máquina divide por 3 e depois soma 14. A entrada é maior ou menor que a saída 39?',
        opcoes: ['Maior', 'Menor'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Trocar a ordem dos dois passos da máquina não muda a saída.',
        casos: [
          {
            t: '÷ 3 e + 14, ou + 14 e ÷ 3; entrada 75',
            fala: '75 ÷ 3 + 14 = 39, mas (75 + 14) ÷ 3 = 89 ÷ 3, que nem é inteiro. A afirmação cai!',
          },
          {
            t: '+ 5 e + 14, ou + 14 e + 5; entrada 75',
            fala: '75 + 5 + 14 = 94 nas duas ordens: somas trocam de lugar. Só confirma.',
          },
          {
            t: 'Só ÷ 3; entrada 75',
            fala: 'Com um passo só não há ordem para trocar: nem testa a afirmação.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando a ordem dos dois passos não muda a saída?',
        condicoes: [
          {
            t: 'Quando a entrada é múltiplo de 3.',
            porque: '75 é múltiplo de 3, e as duas ordens deram 39 e 89 ÷ 3.',
          },
          {
            t: 'Quando a saída é um número ímpar.',
            porque: 'A saída 39 é ímpar, e trocar a ordem mudou o resultado.',
          },
          { t: 'Quando os passos são do mesmo tipo: + e −, ou × e ÷.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Nova máquina: − 6 e depois × 4. Saiu 92: desfaça os passos.',
      hints: ['Desfaça do fim para o começo e confira rodando a máquina para a frente.'],
      config: {
        passos: [
          { op: 'menos', n: 6 },
          { op: 'vezes', n: 4 },
        ],
        saida: 92,
      },
      solution: {
        registro: [
          {
            certo: 29,
            erros: [
              { valor: 23, fala: '23 é o meio do caminho: falta desfazer o − 6.' },
              { valor: 17, fala: 'Desfazer o − 6 é somar 6, não tirar.' },
              { valor: 98, fala: '92 + 6 desfaz o − 6 primeiro. O último passo foi × 4.' },
              { valor: 86, fala: '92 − 6 desfaz na ordem da máquina. O último passo foi × 4.' },
            ],
            outro: 'Desfaça os dois passos, do fim para o começo, e confira.',
          },
        ],
        explanation:
          'Isso! 92 ÷ 4 = 23 e 23 + 6 = 29. A entrada era 29: 92 é múltiplo de 4, e por isso a volta dá um inteiro.',
      },
      prever: {
        pergunta: 'Nova máquina: − 6 e depois × 4. Saiu 92. A entrada passa de 25?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Toda saída inteira da máquina − 6, × 4 vem de uma entrada inteira.',
        casos: [
          {
            t: 'Saída 92',
            fala: '92 ÷ 4 = 23 e 23 + 6 = 29: entrada inteira. Este caso só confirma.',
          },
          {
            t: 'Saída 90',
            fala: '90 ÷ 4 = 22,5, e 22,5 + 6 = 28,5: nenhuma entrada inteira dá 90. A afirmação cai!',
          },
          {
            t: 'Saída 7,5',
            fala: '7,5 nem é inteira: a afirmação não fala dela. Nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Para qual saída inteira existe uma entrada inteira?',
        condicoes: [
          {
            t: 'Quando a saída é par.',
            porque: '90 é par, e 90 ÷ 4 = 22,5: a entrada seria 28,5.',
          },
          { t: 'Quando a saída é múltiplo de 4.', porque: '' },
          {
            t: 'Quando a saída passa de 24.',
            porque: '90 passa de 24, e mesmo assim a entrada seria 28,5.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 33 · Quando objetos iguais mudam a contagem (`aula_vis_separadores`). Antes: 6 peças, 8
  // posições, 28 filas; 5 peças, 7 posições, 21 (o Realizador 67 repete os dois). A mecânica aceita
  // até 6 peças, e 6 e 5 já são do protótipo: agora 4 peças, 6 posições, C(6, 2) = 15 (a lista
  // pede 3 filas); 3 peças, 5 posições, C(5, 2) = 10. O degrau do Ensino Médio fica nos erros (3⁴ =
  // 81 e 3³ = 27, as peças diferentes) e nas fronteiras: a fila só conta assim com peças iguais (no
  // máximo 1 peça ou 1 caixa dá o mesmo) e com caixa vazia valendo (sem vazia, C(2, 2) = 1).
  33: [
    {
      prompt:
        '4 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
      config: { pecas: 4, listar: 3 },
      solution: {
        filas: 15,
        registro: [
          {
            certo: 15,
            erros: [
              {
                valor: 30,
                fala: '6 × 5 = 30 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
              },
              {
                valor: 3,
                fala: '3 seria sem caixa vazia. Aqui vale: a fila 4, 0, 0 também conta.',
              },
              { valor: 36, fala: '6 × 6 deixa os 2 separadores na mesma posição. Não pode.' },
              {
                valor: 81,
                fala: '81 = 3 × 3 × 3 × 3 seria com peças diferentes, cada uma escolhendo a caixa. Aqui as peças são iguais.',
              },
              {
                valor: 6,
                fala: '6 = 4 × 3 ÷ 2 escolhe entre 4 posições. Os separadores também ocupam lugar: a fila tem 6 posições.',
              },
            ],
            outro: 'Cada fila é uma escolha de 2 posições entre 6. Confira a conta da tela.',
          },
        ],
        realce: [{ lacuna: 0, valor: 3, marca: 'vazia' }],
        explanation:
          'Isso! 2 separadores em 6 posições: 6 × 5 ÷ 2 = 15. Com peças diferentes seriam 3⁴ = 81: a fila só conta assim porque as peças são iguais.',
      },
      prever: {
        pergunta: '4 peças iguais em 3 caixas, vazia vale. Comparado a 3⁴ = 81, dá...',
        opcoes: ['Menos de 81', 'Exatamente 81', 'Mais de 81'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Trocar peças iguais por peças diferentes não muda a contagem.',
        casos: [
          {
            t: '1 peça, 3 caixas',
            fala: 'Iguais ou diferentes, 1 peça tem 3 lugares: 3 jeitos dos dois modos. Só confirma.',
          },
          {
            t: '4 peças, 3 caixas',
            fala: 'Iguais: C(6, 2) = 15. Diferentes: cada peça escolhe a caixa, 3⁴ = 81. A afirmação cai!',
          },
          {
            t: '0 peças, 3 caixas',
            fala: 'Sem peças não há o que trocar: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando iguais ou diferentes dá a mesma contagem?',
        condicoes: [
          {
            t: 'Quando caixa vazia vale.',
            porque: 'Com caixa vazia valendo, 4 peças dão 15 iguais e 81 diferentes.',
          },
          { t: 'Quando há no máximo 1 peça, ou 1 caixa só.', porque: '' },
          { t: 'Quando são 3 caixas.', porque: 'São 3 caixas, e mesmo assim 15 não é 81.' },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 3 peças e 5 posições. Monte uma fila com os 2 separadores.',
      hints: ['Cada fila é uma escolha de 2 posições em 5 para os separadores.'],
      config: { pecas: 3 },
      solution: {
        filas: 10,
        registro: [
          {
            certo: 10,
            erros: [
              {
                valor: 20,
                fala: '5 × 4 = 20 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
              },
              {
                valor: 1,
                fala: 'Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.',
              },
              {
                valor: 27,
                fala: '27 = 3 × 3 × 3 seria com peças diferentes. Aqui as peças são iguais.',
              },
              { valor: 25, fala: '5 × 5 deixa os 2 separadores na mesma posição. Não pode.' },
              { valor: 15, fala: '15 era com 4 peças, em 6 posições. Agora são 5 posições.' },
              {
                valor: 3,
                fala: '3 = 3 × 2 ÷ 2 escolhe entre as 3 peças. Os separadores também ocupam lugar: são 5 posições.',
              },
            ],
            outro:
              'São 5 posições. Escolha 2 para os separadores e não conte a mesma fila duas vezes.',
          },
        ],
        realce: [{ lacuna: 0, valor: 1, marca: 'vazia' }],
        explanation:
          'Isso! 2 separadores em 5 posições: 5 × 4 ÷ 2 = 10. A fila aceita separadores lado a lado, por isso só conta assim quando caixa vazia vale.',
      },
      prever: {
        pergunta: 'De 4 para 3 peças. As distribuições...',
        opcoes: ['Caem 1', 'Caem 5', 'Não mudam'],
        certo: 1,
      },
      fronteira: {
        afirmacao:
          'A fila de 3 peças e 2 separadores conta 3 peças em 3 caixas, com ou sem caixa vazia.',
        casos: [
          {
            t: '3 peças, vazia vale',
            fala: 'Cada fila é uma distribuição: 10 filas, 10 jeitos. Este caso só confirma.',
          },
          {
            t: '3 peças, nenhuma caixa vazia',
            fala: 'Ponha 1 peça em cada caixa: não sobra nada, e é 1 jeito só, C(2, 2) = 1, não 10. A afirmação cai!',
          },
          {
            t: '3 peças, 2 caixas',
            fala: 'A afirmação fala de 3 caixas: nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'O que a fila de separadores precisa que o problema permita?',
        condicoes: [
          { t: 'Que dois separadores possam ficar lado a lado.', porque: '' },
          {
            t: 'Que as peças sejam todas iguais.',
            porque: 'As peças eram iguais, e sem caixa vazia é 1 jeito, não 10.',
          },
          {
            t: 'Que haja pelo menos 3 peças.',
            porque: 'Eram 3 peças, e sem caixa vazia a fila conta 10 e só há 1 jeito.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 34 · Raízes, estimativas e operações que preservam o valor (`aula_vis_entre_quadrados`). Antes:
  // √37 (36 < 37 < 49, o menor 6) e √90 (9), os números do Realizador 68. Agora: √120 (100 < 120 <
  // 121, o menor 10, com 120 colado em 121: arredondar dá 11 e erra); √200 (196 < 200 < 225, o menor
  // 14; o erro 20 é dobrar a raiz de 100). `semAntecipar`: a fala que pede o intervalo não diz
  // “10 × 10 = 100 cabe e 11 × 11 = 121 passa”; as falas dos cartões abaixo e acima perguntam o que
  // conferir; e as faixas de erro do momento 2 não dizem mais o quadrado do menor inteiro.
  34: [
    {
      prompt: 'Cresça o quadrado até passar de 120: toque em + borda ou arraste o canto.',
      hints: ['Depois de passar, olhe o maior quadrado que ainda cabia em 120.'],
      config: {
        numero: 120,
        plano: ['Passar de 120', 'O que cabe', 'Os vizinhos'],
        semAntecipar: true,
        pedidoCurto: true,
      },
      solution: {
        menor: 10,
        registro: [
          {
            certo: 10,
            erros: [
              {
                valor: 11,
                fala: '11 × 11 = 121 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
              },
              { valor: 50, fala: '100 ÷ 2 = 50 é a metade, não a raiz. 50 × 50 = 2.500.' },
              { valor: 60, fala: '60 é a metade de 120, não a raiz. 60 × 60 = 3.600.' },
            ],
            outro: 'A raiz de 100 é o lado do quadrado que cabe. Conte a fila de cima.',
          },
        ],
        faixas: [
          {
            de: 1,
            ate: 15,
            fala: 'Com lado {n} seriam {n} × {n} = {q}, não 100. Conte a fila de cima.',
            marca: 'fila',
          },
        ],
        abaixo:
          'Confira: o quadrado que cabe ainda é menor que 120. A raiz pode ficar abaixo do lado dele?',
        acima: 'Confira: o quadrado amarelo já passa de 120. A raiz pode passar do lado dele?',
        realce: [
          { lacuna: 0, valor: 11, marca: 'fila' },
          { lacuna: 0, marca: 'fila' },
        ],
        explanation:
          'Isso! 100 < 120 < 121: √120 fica entre 10 e 11. O menor é 10, e não o arredondado: arredondar só acerta quando o número fica mais perto do quadrado de baixo.',
      },
      prever: {
        pergunta: 'Antes de crescer: √120 passa de 11?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Para achar o menor dos dois inteiros vizinhos de √n, basta arredondar √n.',
        casos: [
          {
            t: '√103',
            fala: '√103 ≈ 10,1 arredonda para 10, e 100 < 103 < 121: o menor é 10. Só confirma.',
          },
          {
            t: '√120',
            fala: '√120 ≈ 10,95 arredonda para 11, mas 11 × 11 = 121 passa de 120: o menor é 10. A afirmação cai!',
          },
          {
            t: '√121',
            fala: '√121 = 11 é exata: não fica entre dois inteiros. Nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando arredondar √n dá o menor dos dois vizinhos?',
        condicoes: [
          {
            t: 'Quando n não é um quadrado perfeito.',
            porque: '120 não é quadrado perfeito, e arredondar deu 11 em vez de 10.',
          },
          { t: 'Quando n passa de 100.', porque: '120 passa de 100, e arredondar deu 11.' },
          { t: 'Quando n fica mais perto do quadrado de baixo.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora 200 quadradinhos. Cresça até passar e ache o menor inteiro.',
      hints: ['Cresça até passar de 200. Compare com os quadrados vizinhos.'],
      config: { numero: 200, plano: ['Passar de 200', 'O menor inteiro'] },
      solution: {
        menor: 14,
        registro: [
          {
            certo: 14,
            erros: [
              {
                valor: 15,
                fala: '15 × 15 = 225 já passa de 200: a raiz fica antes de 15. Esse é o maior.',
              },
              {
                valor: 20,
                fala: '20 × 20 = 400, o dobro de 200. A raiz de 200 não é o dobro da raiz de 100.',
              },
            ],
            outro: 'Sem a borda amarela o quadrado cabe em 200. Conte o lado dele.',
          },
        ],
        faixas: [
          {
            de: 1,
            ate: 13,
            fala: '{n} × {n} = {q} cabe em 200, mas um quadrado maior ainda cabe. Há um inteiro maior.',
            marca: 'fila',
          },
          {
            de: 16,
            ate: 99,
            fala: '{n} × {n} = {q} passa bem de 200. Olhe o quadrado que passou primeiro.',
          },
        ],
        realce: [
          { lacuna: 0, valor: 15, marca: 'fila' },
          { lacuna: 0, marca: 'fila' },
        ],
        explanation:
          'Isso! 196 < 200 < 225: √200 fica entre 14 e 15. O menor é 14. E √196 = 14, a raiz positiva: √(x²) = x só quando x não é negativo.',
      },
      prever: {
        pergunta: '200 é o dobro de 100. √200 é o dobro de √100?',
        opcoes: ['É o dobro', 'Não é'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Para todo número x, √(x²) = x.',
        casos: [
          { t: 'x = 14', fala: '√(14²) = √196 = 14: este caso só confirma.' },
          {
            t: 'x = −14',
            fala: '(−14)² = 196, e √196 = 14, não −14: a raiz nunca é negativa. A afirmação cai!',
          },
          {
            t: 'x² = −4',
            fala: 'Nenhum número real ao quadrado dá −4: não há x para testar. Nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Para √(x²) = x valer, como precisa ser o x?',
        condicoes: [
          { t: 'Ser um número inteiro.', porque: '−14 é inteiro, e √((−14)²) = 14.' },
          {
            t: 'Ter x² maior que 100.',
            porque: '(−14)² = 196 passa de 100, e a raiz deu 14, não −14.',
          },
          { t: 'Não ser negativo.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 35 · Escolher e conferir as quatro operações (`aula_con_guardar`). Antes: 31 em caixas de 5
  // (Construtor 18): sobra 1, 7 caixas; 47 em caixas de 6: 8. Agora: 50 em caixas de 6 (50 = 6 × 8
  // + 2; 50 ÷ 6 ≈ 8,3 arredonda para 8 e erra): sobra 2, 9 caixas; 29 em caixas de 4 (29 = 4 × 7 +
  // 1; 7,25 arredonda para 7 e erra): 8 caixas. `semAntecipar` (`k4.ts`): a fala que pede a sobra
  // não diz 8 × 6 = 48, e a caixa a mais do momento 2 não diz quantas peças sobraram. As
  // fronteiras: quociente 8 só pede 9 caixas com resto; 29 = 4q + r só dá as caixas com r < 4.
  35: [
    {
      prompt: 'Guarde as 50 peças. Cabem 6 em cada caixa. Toque numa caixa para encher.',
      hints: ['Toque numa caixa vazia: ela enche com 6. Depois olhe o montinho.'],
      config: { pecas: 50, cabe: 6, caixas: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 2,
            erros: [
              { valor: 0, fala: 'Olhe o montinho: ainda tem peça fora das caixas.' },
              { valor: 48, fala: '48 já estão nas caixas. Quantas ficaram fora?' },
              { valor: 8, fala: '8 são as caixas cheias. Quantas peças ficaram fora?' },
              { valor: 6, fala: '6 cabem numa caixa. Quantas ficaram fora?' },
            ],
            outro: 'Conte as peças que ficaram no montinho.',
          },
          {
            certo: 9,
            erros: [
              { valor: 8, fala: 'As 2 peças que sobraram também precisam de caixa.' },
              { valor: 50, fala: '50 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas que têm peças.',
          },
        ],
        explanation:
          'Isso! 50 = 6 × 8 + 2: 8 caixas guardam 48, e as 2 que sobram pedem a caixa 9. Quociente mais 1 só quando a divisão deixa resto.',
      },
      prever: {
        pergunta: '50 ÷ 6 ≈ 8,3, que arredonda para 8. Bastam 8 caixas?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Quociente 8 na divisão das peças quer dizer sempre 9 caixas.',
        casos: [
          {
            t: '50 peças, caixas de 6',
            fala: '50 = 6 × 8 + 2: as 2 de fora pedem a caixa 9. Este caso só confirma.',
          },
          {
            t: '48 peças, caixas de 6',
            fala: '48 = 6 × 8 + 0: as 8 caixas cheias guardam tudo, e a 9ª fica vazia. A afirmação cai!',
          },
          {
            t: '50 peças, caixas de 5',
            fala: '50 ÷ 5 tem quociente 10, não 8: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando quociente 8 pede 9 caixas?',
        condicoes: [
          {
            t: 'Quando a caixa leva 6.',
            porque: 'Com caixas de 6, as 48 peças cabem em 8 caixas.',
          },
          { t: 'Quando há mais de 40 peças.', porque: '48 passa de 40, e bastam 8 caixas.' },
          { t: 'Quando a divisão deixa resto maior que 0.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora são 29 peças e cabem 4 em cada caixa. Guarde todas.',
      config: { pecas: 29, cabe: 4, caixas: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 8,
            erros: [
              { valor: 7, fala: 'Sobrou peça fora. Ela também precisa de caixa.' },
              { valor: 1, fala: '1 é a peça que sobra, não as caixas.' },
              { valor: 9, fala: 'A 9ª ficaria vazia.' },
              { valor: 29, fala: '29 são as peças, não as caixas.' },
            ],
            outro: 'Conte as caixas cheias. E a peça que sobra?',
          },
        ],
        explanation:
          'Isso! 29 = 4 × 7 + 1, com o resto 1 menor que 4: 7 caixas cheias, e a 1 que sobra pede a caixa 8.',
      },
      prever: {
        pergunta: 'Agora 29 peças em caixas de 4. Das 9 caixas, alguma fica vazia?',
        opcoes: ['Fica', 'Não fica'],
        certo: 0,
      },
      fronteira: {
        afirmacao:
          'Toda escrita 29 = 4 × q + r, com q e r naturais, dá q caixas cheias e r peças fora.',
        casos: [
          {
            t: '29 = 4 × 7 + 1',
            fala: '7 caixas cheias e 1 peça fora: é o que a mesa mostra. Este caso só confirma.',
          },
          {
            t: '29 = 4 × 6 + 5',
            fala: 'A conta está certa, mas com 5 fora ainda dá para encher mais uma caixa. A afirmação cai!',
          },
          {
            t: '29 = 4 × 7,25',
            fala: '7,25 não é natural: a afirmação não fala dessa escrita. Nem testa.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando 29 = 4 × q + r dá as caixas cheias e a sobra?',
        condicoes: [
          { t: 'Quando o resto r é menor que 4, o que cabe numa caixa.', porque: '' },
          {
            t: 'Quando r é ímpar.',
            porque: '5 é ímpar, e com 5 fora ainda cabe mais uma caixa cheia.',
          },
          {
            t: 'Quando q é par.',
            porque: '6 é par, e 4 × 6 + 5 deixa 5 fora: cabe mais uma caixa cheia.',
          },
        ],
        certa: 0,
      },
    },
  ],
}
