import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 6 a 10 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os números saem da mecânica (`q1.ts` para as aulas 6 e 7; `w1.ts` para as aulas 8, 9 e 10) e são
 * conferidos em `tests/aulas-visionario-casos-2.test.ts` (core) e no DOM do member-shell. Os
 * protótipos destas aulas repetiam os números do Realizador (que parte deles), e as aulas 6 e 7
 * também os do protótipo do Arquiteto. As dicas, os retornos de resposta errada e as previsões
 * apontam o que conferir, sem dizer a resposta de uma lacuna ainda vazia nem o resultado; a festa
 * (`explanation`) e as falas da fronteira (depois do acerto) podem.
 */

// Aula 6 · Equações, restrições e soluções que precisam voltar ao início (`aula_arq_candidatos`).
// Antes: soma 7 e diferença 3 (maior 5) e soma 8 e diferença 0 (maior 4), os do Realizador 33 e do
// protótipo do Arquiteto; a fronteira do momento 2 era x² = 16, solta do brinquedo.
// Agora: soma 7 e diferença 5 → par 6 e 1; registro 7, 5 e maior + maior = 12; o maior é 6. A
// fronteira: soma e diferença inteiras não bastam (soma 10 e diferença 3 dá 6,5); a condição é a
// mesma paridade. Momento 2: soma 5 e diferença 3 → par 4 e 1; o maior é 4; a previsão aplica a
// paridade, e a fronteira volta ao enunciado (soma 5 e diferença 7 dá 6 e −1: não existe −1 pessoa).
// `semAntecipar` (`q1.ts`): a fala do par certo não diz a diferença nem o par que responde.
const V6_M1 = {
  prompt: 'Estes pares somam 7. Toque num par para testar a diferença.',
  hints: ['Toque nos pares da tabela e compare a diferença de cada um com 5.'],
  config: { soma: 7, diferenca: 5, semAntecipar: true },
  solution: {
    maior: 6,
    registro: [
      {
        certo: 7,
        erros: [{ valor: 5, fala: '5 é a diferença. Aqui é a soma: o maior mais o menor.' }],
        outro: 'Some os dois números da linha marcada.',
      },
      {
        certo: 5,
        erros: [{ valor: 7, fala: '7 é a soma. A diferença é o maior menos o menor.' }],
        outro: 'Tire o menor do maior, na linha marcada.',
      },
      {
        certo: 12,
        erros: [
          { valor: 2, fala: '7 − 5 tira a diferença: dá menor + menor. Aqui é maior + maior.' },
          { valor: 6, fala: 'Esse é um maior só. Aqui são dois: maior + maior.' },
          { valor: 7, fala: '7 é só a soma. Junte também a outra condição, a diferença.' },
          { valor: 35, fala: 'Junte as condições somando, não multiplicando.' },
        ],
        outro: 'Some as duas condições: a soma e a diferença.',
      },
    ],
    explanation: 'Isso! Maior + maior = 12, então o maior é 6. Só o par 6 e 1 serve.',
  },
  prever: {
    pergunta:
      'Quantos pares de inteiros positivos têm soma 7 e diferença 5? Conte cada par uma vez, com o maior primeiro.',
    opcoes: ['Nenhum', 'Um só', 'Vários'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Se a soma e a diferença são inteiras, os dois números são inteiros.',
    casos: [
      {
        t: 'Soma 11, diferença 5',
        fala: 'Maior 8 e menor 3: 8 + 3 = 11 e 8 − 3 = 5. Este caso só confirma.',
      },
      {
        t: 'Soma 10, diferença 3',
        fala: 'Maior + maior = 13, e o maior seria 13 ÷ 2 = 6,5: não é inteiro. A afirmação cai!',
      },
      {
        t: 'Soma 7,5, diferença 2,5',
        fala: 'Soma e diferença não são inteiras: fora da hipótese. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para os dois números serem inteiros, o que soma e diferença precisam ter?',
    condicoes: [
      { t: 'A mesma paridade: as duas pares ou as duas ímpares.', porque: '' },
      { t: 'A soma ímpar.', porque: 'A soma 7 é ímpar, e com diferença 2 o maior daria 4,5.' },
      { t: 'A diferença menor que a soma.', porque: '3 é menor que 10, e o maior daria 6,5.' },
    ],
    certa: 0,
  },
} as const
const V6_M2 = {
  prompt: 'Agora os pares somam 5 e a diferença é 3. Teste os pares.',
  hints: ['Procure o par com diferença 3: o ponto cai na linha tracejada.'],
  config: { soma: 5, diferenca: 3, semAntecipar: true },
  solution: {
    maior: 4,
    registro: [
      {
        certo: 4,
        erros: [
          { valor: 5, fala: '5 é a soma dos dois. O maior é um número só.' },
          { valor: 3, fala: '3 é a diferença. O maior é um dos números do par.' },
          { valor: 1, fala: 'Esse é o menor do par. A pergunta pede o maior.' },
        ],
        outro: 'Leia o maior na linha em que as duas condições batem.',
      },
    ],
    explanation: 'O maior é 4: só 4 e 1 somam 5 com diferença 3.',
  },
  prever: {
    pergunta: 'Soma 5 e diferença 3. Os dois números vão ser inteiros?',
    opcoes: ['Os dois inteiros', 'Nenhum inteiro'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Num problema de pessoas, o par que resolve as duas equações sempre serve.',
    casos: [
      {
        t: 'Soma 5 e diferença 3',
        fala: '4 e 1 pessoas: resolve as equações e o problema. Este caso só confirma.',
      },
      {
        t: 'Soma 5 e diferença 7',
        fala: 'As equações dão 6 e −1, e não existe −1 pessoa. A afirmação cai!',
      },
      {
        t: 'Soma 5 e produto 4',
        fala: 'Produto não é diferença: é outro sistema. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando o par das equações responde o problema de pessoas?',
    condicoes: [
      { t: 'Quando também cumpre o enunciado: inteiros e não negativos.', porque: '' },
      {
        t: 'Quando os dois números são inteiros.',
        porque: '6 e −1 são inteiros, e não existe −1 pessoa.',
      },
      { t: 'Quando a diferença é ímpar.', porque: '7 é ímpar, e o par 6 e −1 não serve.' },
    ],
    certa: 0,
  },
} as const

// Aula 7 · Ligar tabelas, expressões e gráficos (`aula_arq_regras`).
// Antes: 2x + 2 e x + 7 (x = 5, saída 12) e 2x + 4 e x + 8 (x = 4, saída 12), os do Realizador 35 e
// do protótipo do Arquiteto; a fronteira do momento 1 era a das retas paralelas.
// Agora: 2x + 1 e x + 7 → x + 1 = 7, x = 6, as duas dão 13. A fronteira: taxas diferentes não
// garantem empate num x inteiro (3x + 1 e x + 6 empatam em 2,5). Momento 2: 2x + 4 e x + 9 → x = 5,
// as duas dão 14 (antes do x = 6 de antes: a distância começa em 5); a fronteira: a tabela de 0 a 7
// só mostra o empate que cai nela (2x + 1 e x + 12 empatam em x = 11).
// `semAntecipar` (`q1.ts`): a coluna do empate não é anunciada e o toque nela não diz o x nem a saída.
const V7_M1 = {
  prompt: 'Em x = 0, f dá 1 e g dá 7. Avance x, um passo por vez.',
  hints: ['Avance x e acompanhe a distância entre as duas saídas.'],
  config: { fMais: 1, gMais: 7, semAntecipar: true },
  solution: {
    entrada: 6,
    saida: 13,
    registro: [
      {
        certo: 7,
        erros: [
          { valor: 13, fala: '13 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.' },
          { valor: 14, fala: 'Tire x dos dois lados, não some.' },
        ],
        outro: 'Do lado direito, x + 7 menos x: o que sobra?',
      },
      {
        certo: 6,
        erros: [
          { valor: 13, fala: '13 é a saída. A pergunta pede a entrada x.' },
          { valor: 8, fala: 'Tire 1 dos dois lados; não some.' },
          { valor: 7, fala: '7 é o lado direito. Agora tire 1 dos dois lados.' },
        ],
        outro: 'Tire 1 dos dois lados da igualdade e leia o x.',
      },
    ],
    explanation: 'Isso! x = 6: as duas regras dão 13. A resposta é a entrada.',
  },
  prever: {
    pergunta:
      'Com f(x) = 2x + 1 e g(x) = x + 7, o valor comum das duas funções no ponto de encontro passa de 10?',
    opcoes: ['Passam de 10', 'Não passam'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se as taxas de f e g são diferentes, o empate cai num x inteiro.',
    casos: [
      { t: '2x + 1 e x + 7', fala: 'Em x = 6, as duas dão 13. Este caso só confirma.' },
      {
        t: '3x + 1 e x + 6',
        fala: '3x + 1 = x + 6 dá 2x = 5, x = 2,5: não é inteiro. A afirmação cai!',
      },
      {
        t: '2x + 1 e 2x + 7',
        fala: 'Taxas iguais: retas paralelas, fora da hipótese. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para o empate cair num x inteiro, o que precisa valer?',
    condicoes: [
      { t: 'A diferença dos números somados é múltiplo da diferença das taxas.', porque: '' },
      {
        t: 'Os números somados são inteiros.',
        porque: '1 e 6 são inteiros, e 3x + 1 = x + 6 dá x = 2,5.',
      },
      {
        t: 'A taxa de f é maior que a de g.',
        porque: '3 é maior que 1, e o empate de 3x + 1 e x + 6 é x = 2,5.',
      },
    ],
    certa: 0,
  },
} as const
const V7_M2 = {
  prompt: 'Agora f(x) = 2x + 4 e g(x) = x + 9. Avance x e ache o empate.',
  hints: ['Compare quanto f e g sobem a cada passo: o que acontece com a distância entre elas?'],
  config: { fMais: 4, gMais: 9, semAntecipar: true },
  solution: {
    entrada: 5,
    saida: 14,
    registro: [
      {
        certo: 5,
        erros: [
          { valor: 14, fala: '14 é a saída das duas regras. A pergunta pede a entrada x.' },
          { valor: 9, fala: '9 é a saída de g em x = 0. Leia o x da coluna do empate.' },
          { valor: 4, fala: '4 é a saída de f em x = 0. Leia o x da coluna do empate.' },
        ],
        outro: 'Leia o x da coluna onde f e g dão o mesmo.',
      },
    ],
    explanation: 'x = 5: as duas regras dão 14. O 14 é a saída; a resposta é a entrada.',
  },
  prever: {
    pergunta: 'Agora 2x + 4 e x + 9. O empate vem antes ou depois do x de antes?',
    opcoes: ['Antes', 'No mesmo x', 'Depois'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se duas regras afins empatam, a tabela de x = 0 a 7 mostra o empate.',
    casos: [
      { t: '2x + 4 e x + 9', fala: 'Empate em x = 5, dentro da tabela. Este caso só confirma.' },
      {
        t: '2x + 1 e x + 12',
        fala: '2x + 1 = x + 12 dá x = 11: o empate existe e fica fora da tabela. A afirmação cai!',
      },
      {
        t: '2x + 4 e 2x + 9',
        fala: '2x + 4 e 2x + 9 nunca empatam: fora da hipótese. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando a tabela de 0 a 7 basta para ver o empate?',
    condicoes: [
      { t: 'Quando a solução da equação fica entre 0 e 7.', porque: '' },
      {
        t: 'Quando os números somados são menores que 10.',
        porque: '2x e x + 9 têm números somados menores que 10, e empatam em x = 9.',
      },
      {
        t: 'Quando f começa abaixo de g.',
        porque: '2x + 1 começa abaixo de x + 12, e o empate em x = 11 fica fora da tabela.',
      },
    ],
    certa: 0,
  },
} as const

// Aula 8 · Estrutura algébrica para economizar contas (`aula_vis_polinomio`, divisor x − 2).
// Antes: x³ + 2x + 5 (resto 17) e x³ + 4x + 4 (resto 20), os do Realizador 40; o "outro" das
// parcelas dizia a conta pronta ("2x com x = 2 é 2 vezes 2", "2³ é 2 · 2 · 2").
// Agora: x³ + 3x + 9 → 8, 6 e 23. A fronteira: trocar x pela raiz só dá o resto com divisor de
// grau 1 (por x² − 4 o resto é 7x + 9). Momento 2: x³ + 7x + 2 → 24 (sobe 1: +8 do 7x, −7 do fim);
// a fronteira: valores iguais em x = 2 e x = 3 só garantem o mesmo polinômio em grau até 1
// (x³ + 7x + 2 e x³ + x² + 2x + 8 dão 24 e 50 nos dois pontos).
// A parcela do momento 1 fica com um algarismo (3 · 2), como a caixa única da tela.
const V8_M1 = {
  prompt: 'Qual é o resto de x³ + 3x + 9 por x − 2? Toque no x que zera o divisor.',
  hints: ['Procure na tabela o x em que x − 2 vale zero.'],
  config: { linear: 3, constante: 9 },
  solution: {
    resto: 23,
    registro: [
      {
        certo: 8,
        erros: [
          { valor: 6, fala: '2³ não é 3 · 2: são três fatores 2 multiplicados.' },
          { valor: 5, fala: '2³ não é 2 + 3: são três fatores 2 multiplicados.' },
        ],
        outro: '2³ são três fatores iguais a 2, multiplicados.',
      },
      {
        certo: 6,
        erros: [
          { valor: 32, fala: '3x é 3 vezes x, não o número 32.' },
          { valor: 5, fala: '3x é uma multiplicação: 3 vezes x, não 3 mais x.' },
          { valor: 9, fala: '3x não é 3 elevado a x: é 3 vezes x.' },
        ],
        outro: 'Na parcela 3x, multiplique o coeficiente pelo valor de x.',
      },
      {
        certo: 23,
        erros: [
          { valor: 17, fala: 'Faltou a parcela 3 · 2: são três parcelas.' },
          { valor: 14, fala: 'Faltou o 9: o termo constante também entra.' },
          { valor: 15, fala: 'Faltou a parcela 2³: são três parcelas.' },
        ],
        outro: 'Some as três parcelas do registro, com o 9 do fim.',
      },
    ],
    explanation: 'Isso! O resto é P(2) = 8 + 6 + 9 = 23.',
  },
  prever: {
    pergunta: 'O resto de x³ + 3x + 9 por x − 2 vai passar de 20?',
    opcoes: ['Passa de 20', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Para achar o resto por qualquer divisor, troque x pela raiz do divisor.',
    casos: [
      {
        t: 'Por x − 1',
        fala: 'Por x − 1, o resto é P(1) = 1 + 3 + 9 = 13. Este caso só confirma.',
      },
      {
        t: 'Por x² − 4',
        fala: 'Por x² − 4, o resto é 7x + 9: tem x, não é P(2) = 23. A afirmação cai!',
      },
      {
        t: 'Por x² + 1',
        fala: 'x² + 1 não tem raiz real: não há o que trocar. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando trocar x pela raiz do divisor dá o resto?',
    condicoes: [
      { t: 'Quando o divisor tem grau 1, como x − a.', porque: '' },
      {
        t: 'Quando a raiz do divisor é positiva.',
        porque: 'Em x² − 4 a raiz 2 é positiva, e o resto é 7x + 9.',
      },
      {
        t: 'Quando P tem grau 3.',
        porque: 'x³ + 3x + 9 tem grau 3 e, por x² − 4, o resto é 7x + 9.',
      },
    ],
    certa: 0,
  },
} as const
const V8_M2 = {
  prompt: 'Agora x³ + 7x + 2 por x − 2, sem as parcelas. Ache o x e o resto.',
  hints: ['O resto por x − 2 é o valor de P onde x − 2 zera.'],
  config: { linear: 7, constante: 2 },
  solution: {
    resto: 24,
    registro: [
      {
        certo: 24,
        erros: [
          { valor: 10, fala: '10 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.' },
          { valor: 23, fala: '23 era o resto de x³ + 3x + 9. Aqui as parcelas mudaram.' },
          { valor: 22, fala: '2³ não é 3 · 2: são três fatores 2 multiplicados.' },
          { valor: 16, fala: 'Confira as três parcelas em x = 2: x³, 7x e o 2 do fim.' },
          { valor: 82, fala: '7x é 7 vezes x, não o número 72.' },
        ],
        outro: 'Troque x por 2 em cada parcela de x³ + 7x + 2 e some.',
      },
    ],
    explanation: 'O resto é P(2) = 8 + 14 + 2 = 24, sem fazer a divisão.',
  },
  prever: {
    pergunta: 'Agora 3x vira 7x e o 9 vira 2. O resto aumenta ou diminui?',
    opcoes: ['Aumenta', 'Diminui', 'Fica igual'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se P e Q valem o mesmo em x = 2 e em x = 3, então P = Q.',
    casos: [
      {
        t: '2x + 1 e 1 + 2x',
        fala: '2x + 1 e 1 + 2x são o mesmo polinômio em outra ordem. Este caso só confirma.',
      },
      {
        t: 'x³ + 7x + 2 e x³ + x² + 2x + 8',
        fala: 'Os dois dão 24 em x = 2 e 50 em x = 3, mas em x = 0 dão 2 e 8. A afirmação cai!',
      },
      { t: 'x² e 4', fala: 'Em x = 3 dão 9 e 4: os valores já diferem. Nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Quando valores iguais em x = 2 e x = 3 garantem o mesmo polinômio?',
    condicoes: [
      { t: 'Quando os dois têm grau no máximo 1.', porque: '' },
      {
        t: 'Quando os dois têm grau 3.',
        porque: 'Os dois têm grau 3, valem o mesmo em 2 e em 3, e são diferentes.',
      },
      {
        t: 'Quando os valores comuns são positivos.',
        porque: '24 e 50 são positivos, e os dois polinômios são diferentes.',
      },
    ],
    certa: 0,
  },
} as const

// Aula 9 · Sequências definidas pelo próximo passo (`aula_vis_recorrencia`, a soma dos dois anteriores).
// Antes: a₁ = 1, a₂ = 3 (1, 3, 4, 7, 11) e a₁ = 1, a₂ = 4 (1, 4, 5, 9, 14), os do Realizador 41;
// o "outro" do momento 1 dizia a conta da máquina ("1 + 3").
// Agora: a₁ = 2, a₂ = 5 → 7, 12, 19 (a previsão "passa de 20?" não passa). A fronteira: do a₃ em
// diante só cresce quando a₁ e a₂ são positivos (4, −1, 3, 2, 5). Momento 2: a₁ = 3, a₂ = 5 →
// 8, 13, 21: o a₁ subiu 1 e o a₅ subiu 2 (a₅ = 2a₁ + 3a₂); a fronteira: o a₅ sozinho não decide o
// começo (6, 3, 9, 12, 21 e 9, 1, 10, 11, 21), dois termos seguidos decidem.
const MAQUINA = 'Confira a conta da máquina: ela soma as duas entradas.'
const V9_M1 = {
  prompt: 'a₁ = 2 e a₂ = 5. Leve à máquina os dois termos que geram o próximo.',
  hints: ['Leve à máquina os dois termos logo antes do próximo.'],
  config: { a1: 2, a2: 5 },
  solution: {
    termos: [2, 5, 7, 12, 19],
    registro: [
      {
        certo: 7,
        erros: [
          { valor: 3, fala: 'A máquina soma, não subtrai.' },
          { valor: 25, fala: '25 junta os algarismos. A máquina soma os dois.' },
          { valor: 52, fala: '52 junta os algarismos. A máquina soma os dois.' },
          { valor: 10, fala: '10 = 5 + 5: somou o a₂ com ele mesmo. São dois termos.' },
        ],
        outro: MAQUINA,
      },
      {
        certo: 12,
        erros: [
          { valor: 2, fala: 'A máquina soma, não subtrai.' },
          { valor: 57, fala: '57 junta os algarismos. A máquina soma os dois.' },
          { valor: 75, fala: '75 junta os algarismos. A máquina soma os dois.' },
          { valor: 14, fala: '14 = 7 + 7: somou o a₃ com ele mesmo. São dois termos.' },
          { valor: 9, fala: '9 = 7 + 2: pulou o a₂. A regra usa os dois vizinhos de trás.' },
        ],
        outro: MAQUINA,
      },
      {
        certo: 19,
        erros: [
          { valor: 5, fala: 'A máquina soma, não subtrai.' },
          { valor: 24, fala: '24 = 12 + 12: somou o a₄ com ele mesmo. São dois termos.' },
          { valor: 17, fala: '17 = 12 + 5: pulou o a₃. A regra usa os dois vizinhos de trás.' },
        ],
        outro: MAQUINA,
      },
    ],
    explanation: 'Isso! a₃ = 7, a₄ = 12 e a₅ = 19.',
  },
  prever: {
    pergunta:
      'Cada termo é a soma dos dois anteriores. Começando com 2 e 5, o quinto termo passa de 20?',
    opcoes: ['Passa de 20', 'Não passa'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Na regra dos dois anteriores, do a₃ em diante cada termo é maior que o anterior.',
    casos: [
      {
        t: 'a₁ = 2, a₂ = 5',
        fala: '7, 12, 19: cada um maior que o anterior. Este caso só confirma.',
      },
      {
        t: 'a₁ = 4, a₂ = −1',
        fala: '4, −1, 3, 2, 5: o a₄ = 2 fica abaixo do a₃ = 3. A afirmação cai!',
      },
      {
        t: '1, 2, 4, 8, 16',
        fala: '1, 2, 4, 8, 16 dobra o termo anterior: outra regra. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para crescer do a₃ em diante, o que precisa valer?',
    condicoes: [
      { t: 'Que a₁ e a₂ sejam positivos.', porque: '' },
      {
        t: 'Que a₂ seja maior que a₁.',
        porque: 'Com a₁ = −3 e a₂ = 1, o a₃ é −2, menor que o a₂.',
      },
      {
        t: 'Que a₁ seja positivo.',
        porque: 'a₁ = 4 é positivo, e o a₄ = 2 fica abaixo do a₃ = 3.',
      },
    ],
    certa: 0,
  },
} as const
const V9_M2 = {
  prompt: 'Agora a₁ = 3 e a₂ = 5, sem as entradas da máquina. Digite a₃, a₄ e a₅.',
  hints: ['Cada termo novo soma os dois termos logo antes dele.'],
  config: { a1: 3, a2: 5 },
  solution: {
    termos: [3, 5, 8, 13, 21],
    registro: [
      {
        certo: 8,
        erros: [
          {
            valor: 10,
            fala: '10 = 5 + 5: somou o último com ele mesmo. A regra soma os dois anteriores.',
          },
          { valor: 2, fala: '2 = 5 − 3: a regra soma, não subtrai.' },
        ],
        outro: 'Some os dois termos logo antes do a₃.',
      },
      {
        certo: 13,
        erros: [
          {
            valor: 16,
            fala: '16 = 8 + 8: somou o último com ele mesmo. A regra soma os dois anteriores.',
          },
          { valor: 11, fala: '11 = 8 + 3: pulou o a₂. Use os dois termos logo antes do a₄.' },
          { valor: 3, fala: '3 = 8 − 5: a regra soma, não subtrai.' },
        ],
        outro: 'Some os dois termos logo antes do a₄.',
      },
      {
        certo: 21,
        erros: [
          {
            valor: 26,
            fala: '26 = 13 + 13: somou o último com ele mesmo. A regra soma os dois anteriores.',
          },
          { valor: 18, fala: '18 = 13 + 5: pulou o a₃. Use os dois termos logo antes do a₅.' },
          { valor: 5, fala: '5 = 13 − 8: a regra soma, não subtrai.' },
        ],
        outro: 'Some os dois termos logo antes do a₅.',
      },
    ],
    explanation: 'a₅ = 21: a sequência é 3, 5, 8, 13, 21.',
  },
  prever: {
    pergunta:
      'Some sempre os dois termos anteriores. Se o início muda de 2 e 5 para 3 e 5, quanto muda o quinto termo?',
    opcoes: ['Sobe 1', 'Sobe 2', 'Sobe 3'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Sabendo só o a₅ e a regra, dá para voltar ao a₁ e ao a₂.',
    casos: [
      { t: 'a₁ = 3, a₂ = 5', fala: '3, 5, 8, 13, 21: chega ao a₅ = 21. Este caso só confirma.' },
      { t: 'a₁ = 6, a₂ = 3', fala: '6, 3, 9, 12, 21: outro começo, o mesmo a₅. A afirmação cai!' },
      { t: 'a₄ = 13 e a₅ = 21', fala: 'Aqui são dois termos, não só o a₅: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Para voltar ao começo pela regra, o que é preciso conhecer?',
    condicoes: [
      { t: 'Dois termos seguidos, como o a₄ e o a₅.', porque: '' },
      {
        t: 'O a₅ e que a₁ e a₂ são positivos.',
        porque: 'a₁ = 6 e a₂ = 3 são positivos e também dão a₅ = 21.',
      },
      {
        t: 'O a₅ e que o a₁ é ímpar.',
        porque: 'a₁ = 9 e a₂ = 1 também têm a₁ ímpar e dão a₅ = 21.',
      },
    ],
    certa: 0,
  },
} as const

// Aula 10 · Passar de exemplos para uma prova (`aula_vis_inducao`).
// Antes: os 7 primeiros ímpares (49) e o passo com k = 4 (16 + 9 = 25), os do Realizador 42; o
// retorno do 14 dizia "O quadrado tem 7 linhas de 7" (a conta pronta).
// Agora: os 6 primeiros ímpares, embaralhados (9, 3, 11, 1, 7, 5) → 36 = 6². A fronteira: acertar
// muitos casos não prova (n² + n + 41 é primo de n = 0 a 39 e dá 41 × 41 em n = 40). Momento 2: o
// passo com k = 6, do quadrado do momento 1 ao 7 × 7: 36 + 13 = 49; a previsão compara a camada nova
// com 2 × 6 (o canto); a fronteira: o passo precisa valer para todo k desde a base (2ⁿ > n² vale em
// n = 1 e tem o passo só para k ≥ 3: falha em n = 2).
const V10_M1 = {
  prompt: 'Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado.',
  hints: ['A camada nova abraça o quadrado: um braço de cada lado e o canto.'],
  config: {
    cartoes: [9, 3, 11, 1, 7, 5],
    plano: ['Camada nova em L', 'Até o lado 6', 'Somar tudo'],
  },
  solution: {
    total: 36,
    registro: [
      {
        certo: 36,
        erros: [
          { valor: 12, fala: '12 = 6 + 6 só conta dois lados. Conte todos os quadradinhos.' },
          { valor: 11, fala: '11 é só a última camada. Some todas, ou conte o quadrado.' },
          { valor: 25, fala: '25 é o quadrado 5 × 5: falta a camada 11.' },
          { valor: 42, fala: '42 = 6 × 7: confira quantas colunas o quadrado tem.' },
        ],
        outro: 'Conte os quadradinhos do quadrado pronto, linha por linha.',
      },
    ],
    explanation: 'Isso! 1 + 3 + 5 + 7 + 9 + 11 = 36 = 6².',
  },
  prever: {
    pergunta: 'Somando os 6 primeiros ímpares, o total passa de 40?',
    opcoes: ['Passa de 40', 'Não passa'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Se uma fórmula acerta muitos casos seguidos, ela vale para todo n.',
    casos: [
      {
        t: 'Ímpares até n = 8: 64 = 8²',
        fala: '1 + 3 + … + 15 = 64 = 8²: o padrão segue. Este caso só confirma.',
      },
      {
        t: 'n² + n + 41 primo, em n = 40',
        fala: 'Primo de n = 0 a 39; em n = 40 dá 1681 = 41 × 41. A afirmação cai!',
      },
      {
        t: '3n + 1 par, em n = 2',
        fala: 'Em n = 2, 3 · 2 + 1 = 7 é ímpar: falha logo no começo. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'O que faz "acerta muitos casos" virar "vale para todo n"?',
    condicoes: [
      { t: 'Uma prova: a base e o passo de k para k + 1.', porque: '' },
      {
        t: 'Conferir mais casos, até n = 39.',
        porque: 'n² + n + 41 acerta de n = 0 a 39 e falha em n = 40.',
      },
      { t: 'A fórmula ser de grau 2.', porque: 'n² + n + 41 tem grau 2 e falha em n = 40.' },
    ],
    certa: 0,
  },
} as const
const V10_M2 = {
  prompt: 'O quadrado antigo tem lado k = 6. Qual camada leva ao lado k + 1?',
  hints: ['Conte a camada nova: dois braços de k e o canto.'],
  config: { k: 6, plano: ['Camada nova', 'Fechar o quadrado', 'Conferir com k = 6'] },
  solution: {
    total: 49,
    registro: [
      {
        certo: 49,
        erros: [
          { valor: 48, fala: '36 + 12 esquece o canto: a camada tem 13.' },
          { valor: 37, fala: '37 = 36 + 1: a camada nova tem 13 quadradinhos, não 1.' },
          { valor: 42, fala: '42 = 36 + 6 cobre um braço só: a camada tem dois braços e o canto.' },
          { valor: 13, fala: '13 é só a camada nova. Some a parte antiga também.' },
        ],
        outro: 'Some a parte antiga com a camada nova.',
      },
    ],
    explanation: 'k² + 2k + 1 = (k + 1)². Com k = 6: 36 + 13 = 49 = 7².',
  },
  prever: {
    pergunta: 'Do 6 × 6 para o 7 × 7, a camada nova tem mais ou menos que 2 × 6 quadradinhos?',
    opcoes: ['Mais', 'Exatamente 2 × 6', 'Menos'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Se vale em n = 1 e o passo funciona para k ≥ 3, vale para todo n.',
    casos: [
      {
        t: 'Ímpares: passo para todo k ≥ 1',
        fala: 'Base e passo para todo k ≥ 1: a corrente não quebra. Este caso só confirma.',
      },
      {
        t: '2ⁿ > n²: vale em n = 1, passo k ≥ 3',
        fala: 'Vale em n = 1, mas em n = 2, 4 > 4 é falso: o passo de 1 para 2 falha. A afirmação cai!',
      },
      { t: '2ⁿ > n², só em n = 5', fala: 'Um caso só, sem base nem passo: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'O que a indução precisa, além da base?',
    condicoes: [
      { t: 'O passo valer para todo k a partir da base.', porque: '' },
      {
        t: 'O passo valer para algum k, como k = 6.',
        porque: '2ⁿ > n² tem o passo para k = 6 e falha em n = 3.',
      },
      {
        t: 'A base valer em mais de um n.',
        porque: '2ⁿ > n² vale em n = 1 e em n = 5, e falha em n = 3.',
      },
    ],
    certa: 0,
  },
} as const

export const CASOS_WV2: CasosDoVisionario = {
  6: [V6_M1, V6_M2],
  7: [V7_M1, V7_M2],
  8: [V8_M1, V8_M2],
  9: [V9_M1, V9_M2],
  10: [V10_M1, V10_M2],
}
