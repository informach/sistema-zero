import type { AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * Os dois momentos de cada aula do grupo 5 do curso do Construtor (aulas 21–25), dos protótipos
 * `C21-Divisao` … `C25-Diagonais` (canvas de 18/12/2026). Nas aulas 16–25 o momento 1 é o caso em
 * que o vídeo 2 para, sem resolvê-lo (revisão de 22/12/2026), e o momento 2, o mesmo problema com
 * dados trocados e uma etapa de apoio a menos. `prompt` é a primeira fala do Zappy; `hints`, as dicas; `rever`, a
 * frase do vídeo; o `plano` e o `tema` vão na config; a fala da festa, em `explanation`.
 */
const TEMA = '#a51957'

const someLados = (r: number, c: number) => `Some os 4 lados: ${r} + ${c} + ${r} + ${c}.`
/** O contorno de um retângulo com os porquês da área e da metade (C24). */
const contorno = (r: number, c: number) => ({
  certo: 2 * (r + c),
  erros: [
    { valor: r * c, fala: `${r * c} são os quadradinhos de dentro. ${someLados(r, c)}` },
    { valor: r + c, fala: `Isso é só a metade. ${someLados(r, c)}` },
  ],
  outro: someLados(r, c),
})
const quilos = (kg: number) => ({
  certo: kg * 1000,
  erros: [
    { valor: kg * 10, fala: `1 kg são 1000 g. ${kg * 10} g não chega nem a 1 kg.` },
    { valor: kg * 100, fala: `1 kg são 1000 g. ${kg * 100} g não chega nem a 1 kg.` },
    { valor: kg, fala: `${kg} é em quilos. Aqui vai em gramas: 1 kg são 1000 g.` },
  ],
  outro: 'Lembre: 1 kg são 1000 g.',
})

export const K5_AULAS: AulasFaiscaDoGrupo = {
  // C21 · Dividir em etapas
  21: [
    {
      prompt: 'Qual é o resto de 1125 dividido por 7? Tire grupos de 7 do estoque.',
      hints: ['Comece pelos grupos grandes.', 'Quando não couber, passe para os menores.'],
      rever: 'No vídeo: primeiro, os grupos grandes; quando não couber mais, os grupos menores.',
      config: {
        mechanic: 'aula_con_divisao',
        momento: 1,
        dividendo: 1125,
        divisor: 7,
        lacunas: [
          { caixas: 3, max: 3 },
          { caixas: 1, max: 2 },
        ],
        plano: ['Grupos grandes', 'Grupos menores', 'O que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_divisao',
        registro: [
          {
            certo: 160,
            erros: [
              { valor: 1120, fala: '1120 é o que os grupos usaram. Aqui vai quantos grupos.' },
              { valor: 106, fala: 'Cada toque do meio são 10 grupos. Veja o contador de grupos.' },
              { valor: 7, fala: 'Cada toque do meio são 10 grupos. Veja o contador de grupos.' },
              { valor: 16, fala: 'Cada toque do meio são 10 grupos. Veja o contador de grupos.' },
              { valor: 5, fala: '5 é o que sobrou. Aqui vai quantos grupos.' },
            ],
            outro: 'Confira: some os grupos de cada etapa.',
          },
          { certo: 5, outro: 'Confira: o resto é o que fica no estoque no fim.' },
        ],
        explanation: 'Isso! 1125 = 7 × 160 + 5. Sobram 5: o resto é 5.',
      },
    },
    {
      prompt: 'Agora 950 dividido por 6. Tire os grupos e digite só o resto.',
      hints: ['Tire 100 grupos de 6, depois grupos de 10, depois de 1. O que sobra?'],
      rever: 'No vídeo: o resto é sempre menor que o grupo, senão caberia mais um.',
      config: {
        mechanic: 'aula_con_divisao',
        momento: 2,
        dividendo: 950,
        divisor: 6,
        lacunas: [{ caixas: 1, max: 3 }],
        plano: ['Grupos grandes', 'Grupos menores', 'O que sobra'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_divisao',
        registro: [
          {
            certo: 2,
            erros: [{ valor: 158, fala: '158 são os grupos. A pergunta é o resto.' }],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 950 = 6 × 158 + 2. O resto é 2.',
      },
    },
  ],
  // C22 · A unidade importa
  22: [
    {
      prompt:
        'A caixa aguenta 6 kg e já tem 5650 g. Primeiro, tudo em gramas: 6 kg são quantos gramas?',
      hints: ['1 kg são 1000 g.', 'Ponha pesos até o ponteiro chegar na linha vermelha.'],
      rever: 'No vídeo: antes de comparar, ponha tudo na mesma unidade: um quilo são mil gramas.',
      config: {
        mechanic: 'aula_con_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 5000,
        pesos: [100, 50],
        conta: true,
        lacunas: [
          { caixas: 4, max: 4 },
          { caixas: 3, max: 4 },
        ],
        plano: ['Tudo em gramas', 'Completar até o limite', 'Quanto falta'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_unidade',
        registro: [
          quilos(6),
          {
            certo: 350,
            erros: [
              { valor: 5994, fala: '6 está em quilos e 5650 em gramas.' },
              { valor: 5644, fala: '6 está em quilos e 5650 em gramas.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 6000 − 5650 = 350. A caixa ainda recebe 350 g.',
      },
    },
    {
      prompt: 'Agora aguenta 3 kg e já tem 2475 g. Quantos gramas ainda cabem?',
      hints: ['Primeiro passe os quilos para gramas.', 'Depois complete até a linha.'],
      rever: 'No vídeo: completar até o limite dá o mesmo que tirar.',
      config: {
        mechanic: 'aula_con_unidade',
        momento: 2,
        kg: 3,
        ja: 2475,
        escala: 2000,
        pesos: [100, 25],
        conta: false,
        lacunas: [
          { caixas: 4, max: 4 },
          { caixas: 3, max: 4 },
        ],
        plano: ['Tudo em gramas', 'Completar até o limite', 'Quanto falta'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_unidade',
        registro: [
          quilos(3),
          {
            certo: 525,
            erros: [
              { valor: 2997, fala: '3 está em quilos e 2475 em gramas.' },
              { valor: 2472, fala: '3 está em quilos e 2475 em gramas.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 3 kg são 3000 g. Cabem mais 525 g.',
      },
    },
  ],
  // C23 · A linha do tempo
  23: [
    {
      prompt:
        'O evento começa às 9h45 e dura 90 minutos. Em quantos minutos passa das 10h? Ande até as 10h.',
      hints: ['Ande até a linha das 10h.', 'Quanto andou até ela?'],
      rever: 'No vídeo: primeiro ande até o marco, depois veja o que passa dele.',
      config: {
        mechanic: 'aula_con_tempo',
        momento: 1,
        inicio: 585,
        passo: 15,
        blocos: 6,
        marco: 600,
        nome: 'evento',
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 2, max: 2 },
        ],
        plano: ['Até as 10h', 'O que passa das 10h'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_tempo',
        registro: [
          {
            certo: 15,
            erros: [{ valor: 45, fala: '45 é o minuto do começo. Conte de 9h45 até 10h.' }],
            outro: 'Conte os minutos do pedaço amarelo, até a linha das 10h.',
          },
          {
            certo: 75,
            erros: [
              { valor: 90, fala: '90 é o evento todo.' },
              { valor: 15, fala: '15 é antes das 10h.' },
            ],
            outro: 'Conte só os pedaços depois da linha das 10h.',
          },
        ],
        explanation: 'Isso! 15 minutos até as 10h. Depois das 10h: 90 − 15 = 75 minutos.',
      },
    },
    {
      prompt: 'O filme começa às 14h50 e dura 100 minutos. Em quantos minutos passa das 15h?',
      hints: ['Primeiro até as 15h.', 'Depois conte o que passa das 15h.'],
      rever: 'No vídeo: o que passa do marco é o total menos o pedaço até o marco.',
      config: {
        mechanic: 'aula_con_tempo',
        momento: 2,
        inicio: 890,
        passo: 10,
        blocos: 10,
        marco: 900,
        nome: 'filme',
        lacunas: [{ caixas: 2, max: 3 }],
        plano: ['Até as 15h', 'O que passa das 15h'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_tempo',
        registro: [
          {
            certo: 90,
            erros: [
              { valor: 100, fala: '100 é o filme todo.' },
              { valor: 10, fala: '10 é antes das 15h.' },
            ],
            outro: 'Conte só os pedaços depois da linha das 15h.',
          },
        ],
        explanation: 'Isso! 10 minutos até as 15h. Depois: 100 − 10 = 90 minutos.',
      },
    },
  ],
  // C24 · O menor contorno
  24: [
    {
      prompt:
        'Com 12 quadradinhos, que retângulos dá para fazer? 1 × 12 já está na lista. Mude as linhas e guarde.',
      hints: ['Mude as linhas uma de cada vez.', 'Guarde cada retângulo novo.'],
      rever: 'No vídeo: só dá para dizer que é o menor depois de olhar todas as escolhas.',
      config: {
        mechanic: 'aula_con_retangulos',
        momento: 1,
        quadradinhos: 12,
        linhasMax: 6,
        prontos: [[1, 12]],
        plano: ['Listar todos', 'Medir o contorno', 'Escolher o menor'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_retangulos',
        registro: [contorno(2, 6), contorno(3, 4)],
        explanation: 'Isso! 3 × 4 tem o menor contorno: 14. Conferimos todas as escolhas.',
      },
    },
    {
      prompt:
        'Agora são 24 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
      hints: ['Teste todas as linhas.', 'Só guarde os que fecham retângulo.'],
      rever:
        'No vídeo: quando as fileiras passam do tamanho de cada fileira, os retângulos começam a se repetir virados.',
      config: {
        mechanic: 'aula_con_retangulos',
        momento: 2,
        quadradinhos: 24,
        linhasMax: 8,
        prontos: [],
        plano: ['Listar todos', 'Medir o contorno', 'Escolher o menor'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_retangulos',
        registro: [contorno(1, 24), contorno(2, 12), contorno(3, 8), contorno(4, 6)],
        explanation: 'Isso! 4 × 6 tem o menor contorno: 20. Nenhum é melhor.',
      },
    },
  ],
  // C25 · Triângulos dentro do polígono
  25: [
    {
      prompt:
        'Qual é a soma dos ângulos de um polígono de 9 lados? Do canto amarelo, trace as diagonais.',
      hints: ['Do canto amarelo, toque nos cantos que não são vizinhos.'],
      rever:
        'No vídeo: de um canto só, as diagonais dividem o polígono em triângulos, e cada triângulo vale meia volta.',
      config: {
        mechanic: 'aula_con_diagonais',
        momento: 1,
        lados: 9,
        lacunas: [
          { caixas: 1, max: 2 },
          { caixas: 4, max: 4 },
        ],
        plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_diagonais',
        registro: [
          {
            certo: 7,
            erros: [{ valor: 6, fala: '6 são as diagonais. Conte os triângulos pintados.' }],
            outro: 'Conte os triângulos pintados.',
          },
          {
            certo: 1260,
            erros: [{ valor: 1620, fala: '1620 usa os 9 lados. Use os 7 triângulos: 7 × 180.' }],
            outro: 'Confira a conta: 7 × 100 + 7 × 80.',
          },
        ],
        explanation: 'Isso! 7 triângulos de 180°: 7 × 180 = 1260°.',
      },
    },
    {
      prompt:
        'Agora um polígono de 7 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
      hints: ['Trace todas as diagonais do canto amarelo.', 'Cada triângulo tem 180°.'],
      rever:
        'No vídeo: os três cantos de um triângulo juntos fazem meia volta, cento e oitenta graus.',
      config: {
        mechanic: 'aula_con_diagonais',
        momento: 2,
        lados: 7,
        lacunas: [{ caixas: 4, max: 4 }],
        plano: ['Diagonais de um canto', 'Contar triângulos', '180 cada'],
        tema: TEMA,
      },
      solution: {
        mechanic: 'aula_con_diagonais',
        registro: [
          {
            certo: 900,
            erros: [
              { valor: 1260, fala: '1260 é para 9 lados.' },
              { valor: 1080, fala: 'Conte de novo os triângulos.' },
              { valor: 720, fala: '4 são as diagonais. Conte os triângulos pintados.' },
            ],
            outro: 'Conte os triângulos pintados. Cada um tem 180°.',
          },
        ],
        explanation: 'Isso! 5 triângulos de 180°: 900°.',
      },
    },
  ],
}
