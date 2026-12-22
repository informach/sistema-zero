import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 36 a 42 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os 14 momentos do protótipo repetiam o caso do Construtor (aulas 22, 23, 24, 19, 20 e 21) ou do
 * Inventor (aula 27) com os mesmos números. Os brinquedos são dos anos iniciais e finais do
 * Fundamental (revisão de base); o degrau do Ensino Médio está na fronteira (potência de dez,
 * aritmética modular, a + b ≥ 2√(ab), escrita posicional, (a + b)², divisão euclidiana e
 * congruência, o centro do quadrado mágico) e nos vídeos (`visionario_video/m8.py`).
 * `semAntecipar` ligado nas três mecânicas que o têm (trocas, produtos e divisão).
 */
export const CASOS_WV8: CasosDoVisionario = {
  // 36 · A unidade importa (`aula_con_unidade`). Antes: 6 kg com 5650 g → 6000 e 350; 3 kg com
  // 2475 g → 3000 e 525 (Construtor 22). Agora: 4 kg com 3235 g → 4000 e 765 (pesos de 250 e de 5);
  // 2 kg com 1160 g → 2000 e 840 (pesos de 200 e de 40). Fronteiras: comparar números de unidades
  // diferentes; o maior expoente da notação científica só decide na mesma unidade.
  36: [
    {
      prompt:
        'A caixa aguenta 4 kg e já tem 3235 g. Primeiro, tudo em gramas: 4 kg são quantos gramas?',
      config: { kg: 4, ja: 3235, escala: 3000, pesos: [250, 5] },
      solution: {
        registro: [
          {
            certo: 4000,
            erros: [
              { valor: 40, fala: '1 kg são 1000 g. 40 g não chega nem a 1 kg.' },
              { valor: 400, fala: '1 kg são 1000 g. 400 g não chega nem a 1 kg.' },
              { valor: 4, fala: '4 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 765,
            erros: [
              { valor: 3231, fala: '4 está em quilos e 3235 em gramas.' },
              { valor: 735, fala: 'Confira somando: 3235 + 735 não chega a 4000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation:
          'Isso! 4 kg = 4 × 10³ g = 4000 g, e 4000 − 3235 = 765. Cabem mais 765 g, pouco mais de três quartos de quilo.',
      },
      prever: {
        pergunta: 'A caixa aguenta 4 kg e já tem 3235 g. Ainda cabe mais de três quartos de quilo?',
        opcoes: ['Mais de 3/4 de quilo', 'Menos de 3/4 de quilo'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Para comparar duas massas, basta comparar os números escritos.',
        casos: [
          {
            t: '3235 g e 3500 g',
            fala: 'As duas em gramas: 3235 < 3500, e a massa também é menor. Este caso só confirma.',
          },
          {
            t: '4 kg e 3235 g',
            fala: '4 < 3235, mas 4 kg são 4000 g, mais que 3235 g. A afirmação cai!',
          },
          { t: '4 kg e 2 L', fala: '2 L é capacidade, não massa: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Para a afirmação valer, o que as duas medidas precisam ter?',
        condicoes: [
          {
            t: 'Números inteiros.',
            porque: '4 e 3235 são inteiros, e 4 kg pesa mais que 3235 g.',
          },
          { t: 'A mesma unidade.', porque: '' },
          {
            t: 'As duas serem de massa.',
            porque: '4 kg e 3235 g são massas, e mesmo assim 4 < 3235 engana.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora aguenta 2 kg e já tem 1160 g. Quantos gramas ainda cabem?',
      config: { kg: 2, ja: 1160, escala: 1000, pesos: [200, 40] },
      solution: {
        registro: [
          {
            certo: 2000,
            erros: [
              { valor: 20, fala: '1 kg são 1000 g. 20 g não chega nem a 1 kg.' },
              { valor: 200, fala: '1 kg são 1000 g. 200 g não chega nem a 1 kg.' },
              { valor: 2, fala: '2 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.' },
            ],
            outro: 'Lembre: 1 kg são 1000 g.',
          },
          {
            certo: 840,
            erros: [
              { valor: 1158, fala: '2 está em quilos e 1160 em gramas.' },
              { valor: 940, fala: 'Confira somando: 1160 + 940 passa de 2000.' },
            ],
            outro: 'Some os pesos que você pôs na caixa.',
          },
        ],
        explanation: 'Isso! 2 kg são 2000 g, e 1160 + 840 = 2000. Cabem mais 840 g.',
      },
      prever: {
        pergunta: 'Agora aguenta 2 kg e já tem 1160 g. Cabe mais ou menos que antes (765 g)?',
        opcoes: ['Mais que antes', 'Menos que antes'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Em notação científica, a massa com o maior expoente é sempre a maior.',
        casos: [
          {
            t: '8,4 × 10² g e 2 × 10⁰ kg',
            fala: '8,4 × 10² g = 840 g e 2 × 10⁰ kg = 2 kg = 2000 g. O expoente maior perdeu. A afirmação cai!',
          },
          {
            t: '8,4 × 10² g e 9 × 10² g',
            fala: 'Os dois têm expoente 2: não há expoente maior. Nem testa a afirmação.',
          },
          {
            t: '8,4 × 10² g e 2 × 10³ g',
            fala: '2 × 10³ g = 2000 g, mais que 840 g: o de expoente maior é o maior. Só confirma.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando o maior expoente garante a maior massa?',
        condicoes: [
          {
            t: 'Quando os expoentes não são negativos.',
            porque: '2 e 0 não são negativos, e 840 g ainda é menos que 2 kg.',
          },
          {
            t: 'Quando os números da frente são diferentes.',
            porque: '8,4 e 2 são diferentes, e o expoente maior perdeu mesmo assim.',
          },
          { t: 'Na mesma unidade, com o número da frente de 1 até menos de 10.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 37 · Intervalos de tempo (`aula_con_tempo`). Antes: 9h45 + 90 min (pedaços de 15) → 15 e 75;
  // 14h50 + 100 min → 90 (Construtor 23). Agora: 20h48 + 144 min (12 pedaços de 12) → 12 até as 21h
  // e 132 depois; 17h42 + 198 min (11 pedaços de 18) → 180 depois das 18h. O plano cita a hora nova.
  // Fronteiras: passar da meia-noite (minutos do dia até 24 × 60); a troca de 60 na hora do fim.
  37: [
    {
      prompt:
        'O campeonato começa às 20h48 e dura 144 minutos. Em quantos minutos passa das 21h? Ande até as 21h.',
      hints: ['Ande até a linha das 21h.', 'Quanto andou até ela?'],
      config: {
        inicio: 20 * 60 + 48,
        passo: 12,
        blocos: 12,
        marco: 21 * 60,
        nome: 'campeonato',
        lacunas: [
          { caixas: 2, max: 2 },
          { caixas: 3, max: 3 },
        ],
        plano: ['Até as 21h', 'O que passa das 21h'],
      },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              { valor: 48, fala: '48 é o minuto do começo. Conte de 20h48 até 21h.' },
              { valor: 60, fala: '60 é uma hora inteira. Conte de 20h48 até 21h.' },
            ],
            outro: 'Conte os minutos do pedaço amarelo, até a linha das 21h.',
          },
          {
            certo: 132,
            erros: [
              { valor: 144, fala: '144 é o campeonato todo.' },
              { valor: 12, fala: '12 é antes das 21h.' },
              {
                valor: 96,
                fala: 'Esse tirou 48, o minuto do relógio. Tire só o pedaço antes das 21h.',
              },
            ],
            outro: 'Conte só os pedaços depois da linha das 21h.',
          },
        ],
        explanation:
          'Isso! 12 minutos até as 21h. Depois das 21h: 144 − 12 = 132 minutos, até as 23h12.',
      },
      prever: {
        pergunta: 'O campeonato passa das 21h por mais de 2 horas?',
        opcoes: ['Mais de 2 horas', 'Menos de 2 horas'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Início mais duração sempre dá um horário do mesmo dia.',
        casos: [
          {
            t: '20h48 + 144 min',
            fala: '20h48 + 2h24 = 23h12, no mesmo dia. Este caso só confirma.',
          },
          {
            t: '144 min, sem a hora de início',
            fala: 'Sem a hora de início não há soma para fazer: nem testa a afirmação.',
          },
          {
            t: '23h12 + 144 min',
            fala: '23h12 + 2h24 passa da meia-noite: acaba à 1h36 do dia seguinte. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Para o fim cair no mesmo dia, o que precisa valer?',
        condicoes: [
          {
            t: 'A duração ter menos de 3 horas.',
            porque: '144 min são menos de 3 horas, e de 23h12 o fim passa da meia-noite.',
          },
          {
            t: 'O início ser depois do meio-dia.',
            porque: '23h12 é depois do meio-dia, e o fim cai no dia seguinte.',
          },
          {
            t: 'Início mais duração, em minutos do dia, não passar de 24 × 60 = 1440.',
            porque: '',
          },
        ],
        certa: 2,
      },
    },
    {
      prompt:
        'O trajeto de ônibus começa às 17h42 e dura 198 minutos. Em quantos minutos passa das 18h?',
      hints: ['Primeiro até as 18h.', 'Depois conte o que passa das 18h.'],
      config: {
        inicio: 17 * 60 + 42,
        passo: 18,
        blocos: 11,
        marco: 18 * 60,
        nome: 'trajeto',
        lacunas: [{ caixas: 3, max: 3 }],
        plano: ['Até as 18h', 'O que passa das 18h'],
      },
      solution: {
        registro: [
          {
            certo: 180,
            erros: [
              { valor: 198, fala: '198 é o trajeto todo.' },
              { valor: 18, fala: 'Esses 18 minutos ficam antes das 18h.' },
              {
                valor: 156,
                fala: 'Esse tirou 42, o minuto do relógio. Tire só o pedaço antes das 18h.',
              },
            ],
            outro: 'Conte só os pedaços depois da linha das 18h.',
          },
        ],
        explanation: 'Isso! 18 minutos até as 18h. Depois: 198 − 18 = 180 minutos, até as 21h.',
      },
      prever: {
        pergunta: 'O trajeto passa das 18h por mais, por menos ou por exatamente 3 horas?',
        opcoes: ['Mais de 3 horas', 'Menos de 3 horas', 'Exatamente 3 horas'],
        certo: 2,
      },
      fronteira: {
        afirmacao: 'A hora do fim é a hora do início mais as horas inteiras da duração.',
        casos: [
          {
            t: '17h10 + 198 min',
            fala: '198 min = 3h18: 17 + 3 = 20, e o fim é 20h28. Este caso só confirma.',
          },
          {
            t: '17h42 + 198 min',
            fala: '198 min = 3h18, mas 42 + 18 = 60 minutos viram mais 1 hora: o fim é 21h, não 20h. A afirmação cai!',
          },
          {
            t: '17h42 − 198 min',
            fala: 'Isso volta no tempo, não soma a duração: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando somar só as horas inteiras dá a hora certa do fim?',
        condicoes: [
          {
            t: 'Quando a duração passa de 1 hora.',
            porque: '198 min passam de 1 hora, e o fim foi 21h, não 20h.',
          },
          {
            t: 'Quando os minutos do início mais os que sobram da duração não chegam a 60.',
            porque: '',
          },
          {
            t: 'Quando a duração tem menos de 4 horas.',
            porque: '198 min são menos de 4 horas, e mesmo assim a troca de 60 deu mais 1 hora.',
          },
        ],
        certa: 1,
      },
    },
  ],

  // 38 · Como saber que não existe uma escolha melhor (`aula_con_retangulos`). Antes: 12 (1 × 12
  // pronto) → 16 e 14; 24, lista vazia → 50, 28, 22 e 20 (Construtor 24). Agora: 9 (1 × 9 pronto)
  // → 3 × 3 = 12, o quadrado, com contorno 4 × √9; 22, lista vazia → 1 × 22 = 46 e 2 × 11 = 26 (as
  // linhas 3, 4 e 5 não fecham). Fronteiras: o menor contorno só é 4√n com n quadrado perfeito; o
  // de 1 linha só é o menor quando n é primo.
  38: [
    {
      prompt:
        'Com 9 quadradinhos, que retângulos dá para fazer? 1 × 9 já está na lista. Mude as linhas e guarde.',
      config: { quadradinhos: 9, linhasMax: 4, prontos: [[1, 9]] },
      solution: {
        registro: [
          {
            certo: 12,
            erros: [
              {
                valor: 9,
                fala: '9 são os quadradinhos de dentro. Some os 4 lados: 3 + 3 + 3 + 3.',
              },
              { valor: 6, fala: 'Isso é só a metade. Some os 4 lados: 3 + 3 + 3 + 3.' },
              { valor: 3, fala: '3 é só um lado. Some os 4 lados: 3 + 3 + 3 + 3.' },
            ],
            outro: 'Some os 4 lados: 3 + 3 + 3 + 3.',
          },
        ],
        explanation:
          'Isso! O quadrado 3 × 3 tem o menor contorno: 12 = 4 × √9. Conferimos todas as escolhas.',
      },
      prever: {
        pergunta: 'O 3 × 3 é um retângulo que entra na lista?',
        opcoes: ['Entra', 'Não entra'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Com n quadradinhos, o menor contorno é sempre 4 × √n.',
        casos: [
          {
            t: '9 quadradinhos',
            fala: 'O 3 × 3 tem contorno 12 = 4 × 3 = 4 × √9. Este caso só confirma.',
          },
          {
            t: '14 quadradinhos',
            fala: '4 × √14 ≈ 15, mas com lados inteiros só há 1 × 14 e 2 × 7: o menor é 18. A afirmação cai!',
          },
          {
            t: 'Um círculo de área 9',
            fala: 'Um círculo não é um retângulo de quadradinhos: nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Para o menor contorno ser 4 × √n, como precisa ser o n?',
        condicoes: [
          { t: 'Um número par.', porque: '14 é par, e o menor contorno é 18, não 4 × √14.' },
          {
            t: 'Um número de dois algarismos.',
            porque: '14 tem dois algarismos, e o menor contorno é 18.',
          },
          { t: 'Um quadrado perfeito, como 9 = 3 × 3.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt:
        'Agora são 22 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.',
      hints: ['Teste as linhas uma a uma, de 1 até 5.', 'Só guarde os que fecham retângulo.'],
      config: { quadradinhos: 22, linhasMax: 5, prontos: [] },
      solution: {
        registro: [
          {
            certo: 46,
            erros: [
              {
                valor: 22,
                fala: '22 são os quadradinhos de dentro. Some os 4 lados: 1 + 22 + 1 + 22.',
              },
              { valor: 23, fala: 'Isso é só a metade. Some os 4 lados: 1 + 22 + 1 + 22.' },
            ],
            outro: 'Some os 4 lados: 1 + 22 + 1 + 22.',
          },
          {
            certo: 26,
            erros: [
              {
                valor: 22,
                fala: '22 são os quadradinhos de dentro. Some os 4 lados: 2 + 11 + 2 + 11.',
              },
              { valor: 13, fala: 'Isso é só a metade. Some os 4 lados: 2 + 11 + 2 + 11.' },
            ],
            outro: 'Some os 4 lados: 2 + 11 + 2 + 11.',
          },
        ],
        explanation:
          'Isso! Com 22 só há 1 × 22 e 2 × 11: o menor contorno é 26. A lista completa prova.',
      },
      prever: {
        pergunta: 'Com 22 quadradinhos, existe retângulo de 3, 4 ou 5 linhas?',
        opcoes: ['Existe', 'Não existe'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'O retângulo de menor contorno nunca é o de 1 linha só.',
        casos: [
          {
            t: '22 quadradinhos',
            fala: 'O menor é o 2 × 11, com 26, e não o 1 × 22. Este caso só confirma.',
          },
          {
            t: 'Uma figura em L com 22',
            fala: 'Uma figura em L não é um retângulo: nem testa a afirmação.',
          },
          {
            t: '17 quadradinhos',
            fala: '17 só forma 1 × 17: o de 1 linha é o único, e é o menor. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Para a afirmação valer, como precisa ser o número de quadradinhos?',
        condicoes: [
          { t: 'Não ser primo, e passar de 1.', porque: '' },
          { t: 'Ser ímpar.', porque: '17 é ímpar, e o único retângulo é o de 1 linha.' },
          { t: 'Passar de 10.', porque: '17 passa de 10, e só forma 1 × 17.' },
        ],
        certa: 0,
      },
    },
  ],

  // 39 · As trocas da subtração (`aula_con_trocas`). Antes: 4006 − 1756 = 2250; 3005 − 1248 = 1757
  // (Construtor 19). Agora: 7050 − 2386 = 4664 (o 0 das centenas faz a troca das dezenas descer do
  // milhar); 5103 − 2648 = 2455 (as dezenas vazias: a troca começa nas centenas). `semAntecipar`.
  // Fronteiras: a − b só tem 4 algarismos se b ≤ a − 1000; a troca de 10 é a da base dez (a hora
  // troca por 60).
  39: [
    {
      prompt: 'Calcule 7050 − 2386 no quadro, das unidades para a esquerda. Quando faltar, troque.',
      hints: [
        'Nas unidades, 0 − 6 não dá: troque uma dezena. Quando a ordem de cima está vazia, a troca vem de mais acima.',
      ],
      config: { a: 7050, b: 2386, semAntecipar: true },
      solution: {
        registro: [
          { certo: 4 },
          { certo: 6 },
          { certo: 6 },
          { certo: 4 },
          {
            certo: 7050,
            erros: [{ valor: 2278, fala: 'Para conferir, some: 4664 mais 2386.' }],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 7050 − 2386 = 4664, e 4664 + 2386 volta a 7050.',
      },
      prever: {
        pergunta: 'Em 7050 − 2386, quantas trocas o quadro vai precisar?',
        opcoes: ['1', '2', '3'],
        certo: 2,
      },
      fronteira: {
        afirmacao: 'a − b tem sempre tantos algarismos quanto a, o número de cima.',
        casos: [
          { t: '7050 − 6386', fala: '7050 − 6386 = 664: só 3 algarismos. A afirmação cai!' },
          {
            t: '7050 − 2386',
            fala: '7050 − 2386 = 4664: 4 algarismos, como 7050. Este caso só confirma.',
          },
          {
            t: '2386 − 7050',
            fala: 'Aqui o de cima é o menor: o quadro nem tira. Nem testa a afirmação.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Para o resultado ter os 4 algarismos, o que precisa valer?',
        condicoes: [
          { t: 'b ≤ a − 1000: o resultado é pelo menos 10³.', porque: '' },
          {
            t: 'a é maior que b.',
            porque: '7050 é maior que 6386, e o resultado tem 3 algarismos.',
          },
          { t: 'b tem 4 algarismos.', porque: '6386 tem 4 algarismos, e 664 tem só 3.' },
        ],
        certa: 0,
      },
    },
    {
      prompt: 'Agora 5103 − 2648, sem ajuda por coluna. Troque no quadro e escreva o resultado.',
      hints: [
        'Nas unidades, 3 − 8 não dá, e as dezenas estão vazias: a troca começa nas centenas.',
      ],
      config: { a: 5103, b: 2648, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 2455,
            erros: [
              {
                valor: 3545,
                fala: 'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
              },
              { valor: 2465, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 2555, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
              { valor: 3455, fala: 'Depois de trocar, a ordem de cima fica com uma a menos.' },
            ],
            outro: 'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
          },
          {
            certo: 5103,
            erros: [
              {
                valor: 4093,
                fala: 'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
              },
            ],
            outro:
              'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
          },
        ],
        explanation: 'Isso! 5103 − 2648 = 2455, e 2455 + 2648 volta a 5103.',
      },
      prever: {
        pergunta: '5103 − 2648 dá mais ou menos que 2500?',
        opcoes: ['Mais que 2500', 'Menos que 2500'],
        certo: 1,
      },
      fronteira: {
        afirmacao:
          'Numa troca entre ordens vizinhas, 1 da ordem de cima vale sempre 10 da de baixo.',
        casos: [
          {
            t: '1 milhar em centenas',
            fala: '1 milhar = 10 centenas: na base dez a troca é de 10. Este caso só confirma.',
          },
          {
            t: '3 + 4, sem nenhuma troca',
            fala: '3 + 4 = 7 não tem troca nenhuma: nem testa a afirmação.',
          },
          {
            t: '1 hora em minutos',
            fala: '1 hora = 60 minutos: hora e minuto são vizinhos no relógio, e a troca é de 60. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando a troca é mesmo de 10?',
        condicoes: [
          {
            t: 'Quando as ordens são vizinhas.',
            porque: 'Hora e minuto são vizinhos, e 1 hora vale 60 minutos.',
          },
          {
            t: 'Quando se troca só 1 da ordem de cima.',
            porque: 'Trocar 1 hora só ainda dá 60 minutos, não 10.',
          },
          { t: 'Quando a escrita é posicional na base dez.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 40 · A multiplicação em quatro áreas (`aula_con_produtos`). Antes: 26 × 15 = 390; 34 × 12 = 408
  // (Construtor 20). Agora: 47 × 23 = (40 + 7)(20 + 3) = 800 + 140 + 120 + 21 = 1081 (800 e 21
  // prontas); 39 × 28 = 600 + 180 + 240 + 72 = 1092. A soma ganha 4 algarismos. `semAntecipar`.
  // Fronteiras: (a + b)² = a² + b² só com a ou b zero; (a − 1)b = ab − 1 só com b = 1.
  40: [
    {
      prompt: 'O retângulo mede 47 por 23. Corte cada lado em dezenas e unidades.',
      config: {
        largura: 47,
        altura: 23,
        semAntecipar: true,
        cortesLargura: [
          [40, 7],
          [23, 24],
          [37, 10],
        ],
        cortesAltura: [
          [13, 10],
          [11, 12],
          [20, 3],
        ],
        lacunas: [3, 3, 3, 3, 4],
      },
      solution: {
        registro: [
          { certo: 800 },
          { certo: 140 },
          { certo: 120 },
          { certo: 21 },
          {
            certo: 1081,
            erros: [
              { valor: 821, fala: 'Faltaram dois retângulos.' },
              { valor: 281, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 941, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 961, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 1060, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 800 + 140 + 120 + 21 = 1081. Então 47 × 23 = (40 + 7)(20 + 3) = 1081.',
      },
      prever: {
        pergunta: '47 × 23 passa de 1000?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: '(a + b)² = a² + b², para quaisquer números a e b.',
        casos: [
          { t: '(40 + 0)²', fala: '(40 + 0)² = 1600 e 40² + 0² = 1600. Este caso só confirma.' },
          {
            t: '(40 + 7)²',
            fala: '47² = 2209, mas 40² + 7² = 1649: faltam as duas áreas do meio, 2 × 40 × 7 = 560. A afirmação cai!',
          },
          {
            t: '(40 + 7)(20 + 3)',
            fala: 'Os dois fatores são diferentes: não é um quadrado. Nem testa a afirmação.',
          },
        ],
        casoCerto: 1,
        pergunta: 'Quando (a + b)² = a² + b² vale de verdade?',
        condicoes: [
          {
            t: 'Quando a e b são positivos.',
            porque: '40 e 7 são positivos, e faltaram 560.',
          },
          { t: 'Quando a ou b é zero: as áreas do meio, 2ab, somem.', porque: '' },
          {
            t: 'Quando a é múltiplo de 10.',
            porque: '40 é múltiplo de 10, e 47² não é 40² + 7².',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 39 por 28, sem nenhuma área pronta. Corte os lados.',
      config: {
        largura: 39,
        altura: 28,
        semAntecipar: true,
        cortesLargura: [
          [19, 20],
          [29, 10],
          [30, 9],
        ],
        cortesAltura: [
          [20, 8],
          [14, 14],
          [18, 10],
        ],
        lacunas: [3, 3, 3, 3, 4],
      },
      solution: {
        registro: [
          { certo: 600 },
          { certo: 180 },
          { certo: 240 },
          { certo: 72 },
          {
            certo: 1092,
            erros: [
              { valor: 672, fala: 'Faltaram dois retângulos: 9 × 20 e 30 × 8.' },
              { valor: 492, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 912, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 852, fala: 'Faltou um retângulo. Some as quatro áreas.' },
              { valor: 1020, fala: 'Faltou um retângulo. Some as quatro áreas.' },
            ],
            outro: 'Some as quatro áreas, uma por uma.',
          },
        ],
        explanation: 'Isso! 600 + 180 + 240 + 72 = 1092. Então 39 × 28 = 1092.',
      },
      prever: {
        pergunta: '39 × 28 passa de 1200?',
        opcoes: ['Passa', 'Não passa'],
        certo: 1,
      },
      fronteira: {
        afirmacao: '(a − 1) × b = a × b − 1: tirar 1 de um fator tira 1 do produto.',
        casos: [
          {
            t: '39 × 1, como 40 × 1 − 1',
            fala: '40 × 1 − 1 = 39 = 39 × 1. Este caso só confirma.',
          },
          { t: '40 × 28', fala: 'Aqui nenhum fator perdeu 1: nem testa a afirmação.' },
          {
            t: '39 × 28, como 40 × 28 − 1',
            fala: '40 × 28 − 1 = 1119, mas 39 × 28 = 1092: tirar 1 do 40 tira 28 do produto, não 1. A afirmação cai!',
          },
        ],
        casoCerto: 2,
        pergunta: 'Quando tirar 1 de um fator tira só 1 do produto?',
        condicoes: [
          { t: 'Quando o outro fator é 1.', porque: '' },
          {
            t: 'Quando o fator que perde 1 termina em 9.',
            porque: '39 termina em 9, e o produto perdeu 28, não 1.',
          },
          {
            t: 'Quando o outro fator tem 2 algarismos.',
            porque: '28 tem 2 algarismos, e o produto perdeu 28.',
          },
        ],
        certa: 0,
      },
    },
  ],

  // 41 · Dividir em etapas e interpretar o resto (`aula_con_divisao`). Antes: 1125 ÷ 7 = 160, resto
  // 5; 950 ÷ 6, resto 2 (Construtor 21). Agora: 6053 ÷ 9 = 672, resto 5 (6 + 7 + 2 tiradas);
  // 2026 ÷ 7, resto 3 (7 × 289 = 2023). `semAntecipar`. Fronteiras: a soma dos algarismos só é o
  // resto por 9 quando é menor que 9; o resto da soma é a soma dos restos só abaixo do divisor.
  41: [
    {
      prompt: 'Qual é o resto de 6053 dividido por 9? Tire grupos de 9 do estoque.',
      config: { dividendo: 6053, divisor: 9, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 672,
            erros: [
              { valor: 6048, fala: '6048 é o que os grupos usaram. Aqui vai quantos grupos.' },
              {
                valor: 15,
                fala: 'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
              },
              { valor: 9, fala: '9 é o tamanho do grupo. Aqui vai quantos grupos.' },
            ],
            outro: 'Confira: some os grupos de cada etapa.',
          },
          {
            certo: 5,
            erros: [
              {
                valor: 14,
                fala: '14 é a soma dos algarismos de 6053. O resto tem de ser menor que 9.',
              },
            ],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 6053 = 9 × 672 + 5. Sobram 5: o resto é 5, menor que 9.',
      },
      prever: {
        pergunta: '6053 ÷ 9: o número de grupos passa de 600?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'O resto da divisão por 9 é a soma dos algarismos do número.',
        casos: [
          {
            t: '6053 ÷ 9',
            fala: '6 + 0 + 5 + 3 = 14, mas o resto é 5: em 14 ainda cabe um grupo de 9. A afirmação cai!',
          },
          {
            t: '1203 ÷ 9',
            fala: '1 + 2 + 0 + 3 = 6, e 1203 = 9 × 133 + 6. Este caso só confirma.',
          },
          {
            t: '6053 ÷ 7',
            fala: 'A afirmação fala da divisão por 9, não por 7: nem testa.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Quando a soma dos algarismos é mesmo o resto por 9?',
        condicoes: [
          {
            t: 'Quando o número tem 4 algarismos.',
            porque: '6053 tem 4 algarismos, e a soma 14 não é o resto.',
          },
          { t: 'Quando a soma dos algarismos é menor que 9.', porque: '' },
          {
            t: 'Quando o número é ímpar.',
            porque: '6053 é ímpar, e a soma 14 passa do resto, 5.',
          },
        ],
        certa: 1,
      },
    },
    {
      prompt: 'Agora 2026 dividido por 7. Tire os grupos e digite só o resto.',
      hints: ['Tire 100 grupos de 7, depois grupos de 10, depois de 1. O que sobra?'],
      config: { dividendo: 2026, divisor: 7, semAntecipar: true },
      solution: {
        registro: [
          {
            certo: 3,
            erros: [
              { valor: 289, fala: '289 são os grupos. A pergunta é o resto.' },
              {
                valor: 6,
                fala: '6 é o último algarismo de 2026, não o que sobra. Tire os grupos.',
              },
              {
                valor: 10,
                fala: '10 é a soma dos algarismos: essa conta serve para o 9, não para o 7.',
              },
            ],
            outro: 'Confira: o resto é o que fica no estoque no fim.',
          },
        ],
        explanation: 'Isso! 2026 = 7 × 289 + 3. O resto é 3, menor que 7.',
      },
      prever: {
        pergunta: '2026 ÷ 7: o resto pode passar de 6?',
        opcoes: ['Pode', 'Não pode'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'O resto de uma soma por 7 é a soma dos restos das parcelas.',
        casos: [
          {
            t: '2026 + 2026',
            fala: 'Restos 3 e 3 somam 6, e 4052 = 7 × 578 + 6. Este caso só confirma.',
          },
          {
            t: '2026 + 2029',
            fala: 'Restos 3 e 6 somam 9, mas 4055 = 7 × 579 + 2: em 9 ainda cabe um grupo de 7. A afirmação cai!',
          },
          { t: '2026 ÷ 2', fala: 'Isso é uma divisão, não uma soma: nem testa a afirmação.' },
        ],
        casoCerto: 1,
        pergunta: 'Quando o resto da soma é a soma dos restos?',
        condicoes: [
          {
            t: 'Quando os dois números têm 4 algarismos.',
            porque: '2026 e 2029 têm 4 algarismos, e 3 + 6 = 9 não é um resto por 7.',
          },
          {
            t: 'Quando os dois números passam de 7.',
            porque: '2026 e 2029 passam de 7, e o resto da soma é 2, não 9.',
          },
          { t: 'Quando a soma dos restos é menor que 7.', porque: '' },
        ],
        certa: 2,
      },
    },
  ],

  // 42 · O quadrado mágico (`aula_inv_magico`). Antes: de 1 a 9 → 45 e 15; de 2 a 10 → 18 (Inventor
  // 27). Agora: de 11 a 19 (8 1 6 / 3 5 7 / 4 9 2 com 10 a mais; dados um canto, o centro e duas
  // bordas, 5 peças) → 135 e 45; de 26 a 34 (2 9 4 / 7 5 3 / 6 1 8 com 25 a mais) → 90.
  // Fronteiras: linhas iguais não bastam (colunas e diagonais também); o centro só é a média no
  // quadrado mágico.
  42: [
    {
      prompt: 'Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 11 a 19.',
      config: {
        primeiro: 11,
        grade: [18, null, null, null, 15, 17, null, 19, null],
        pecas: [11, 12, 13, 14, 16],
        lacunas: [3, 2],
      },
      solution: {
        grade: [18, 11, 16, 13, 15, 17, 14, 19, 12],
        registro: [
          {
            certo: 135,
            erros: [
              { valor: 116, fala: 'Faltou o 19.' },
              { valor: 19, fala: '19 é o último número. Some todos, de 11 a 19.' },
            ],
            outro: 'Some de novo: 11 + 19, 12 + 18… dá para juntar de 30 em 30.',
          },
          {
            certo: 45,
            erros: [
              { valor: 19, fala: '19 é o maior número, não a soma da linha.' },
              { valor: 135, fala: '135 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 15, fala: '15 é o número do centro. A linha soma três números.' },
              { valor: 42, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
              { valor: 48, fala: 'Repartir em 3 é dividir em 3 partes iguais.' },
            ],
            outro: 'Reparta 135 em 3 partes iguais.',
          },
        ],
        explanation:
          'Isso! De 11 a 19 a soma é 135, e cada linha, coluna e diagonal soma 135 ÷ 3 = 45, três vezes o centro.',
      },
      prever: {
        pergunta: 'Os números vão de 11 a 19. A soma de cada linha passa de 40?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      fronteira: {
        afirmacao: 'Se as 3 linhas têm a mesma soma, o quadrado é mágico.',
        casos: [
          {
            t: 'Linhas com somas 12, 15 e 18',
            fala: 'As linhas não têm a mesma soma: nem testa a afirmação.',
          },
          {
            t: '2, 6, 7 / 1, 5, 9 / 3, 4, 8',
            fala: 'As 3 linhas somam 15, mas as colunas somam 6, 15 e 24: não é mágico. A afirmação cai!',
          },
          {
            t: 'O quadrado do jogo, de 11 a 19',
            fala: 'As linhas, as colunas e as diagonais somam 45. Este caso só confirma.',
          },
        ],
        casoCerto: 1,
        pergunta: 'O que mais precisa valer para o quadrado ser mágico?',
        condicoes: [
          {
            t: 'Usar os números de 1 a 9, uma vez cada.',
            porque: 'O caso usa 1 a 9, uma vez cada, e as colunas somam 6, 15 e 24.',
          },
          {
            t: 'O centro ser o número do meio da lista.',
            porque: 'O 5 está no centro, e mesmo assim as colunas não somam igual.',
          },
          { t: 'As colunas e as duas diagonais também somarem igual.', porque: '' },
        ],
        certa: 2,
      },
    },
    {
      prompt: 'Agora os números vão de 26 a 34. Quanto soma cada linha? Use o teclado.',
      hints: [
        'Some de 26 até 34 e reparta em 3. Depois comece por uma linha com uma casa só vazia.',
      ],
      config: {
        primeiro: 26,
        grade: [null, 34, null, null, 30, 28, 31, null, null],
        pecas: [26, 27, 29, 32, 33],
      },
      solution: {
        grade: [27, 34, 29, 32, 30, 28, 31, 26, 33],
        registro: [
          {
            certo: 90,
            erros: [
              {
                valor: 45,
                fala: '45 era a soma com 11 a 19. Agora os números vão de 26 a 34: some todos de novo.',
              },
              { valor: 60, fala: 'Cada linha tem 3 números, e cada um deles cresceu 15.' },
              { valor: 270, fala: '270 é a soma de todos. Reparta em 3 linhas.' },
              { valor: 34, fala: '34 é o maior número, não a soma da linha.' },
              { valor: 30, fala: '30 é o número do centro. A linha soma três números.' },
            ],
            outro: 'Some de 26 até 34 e reparta em 3 partes iguais.',
          },
        ],
        explanation:
          'Isso! Com 26 a 34, cada linha, coluna e diagonal soma 90: três vezes o centro, 30.',
      },
      prever: {
        pergunta:
          'De 11 a 19 para 26 a 34, cada número cresceu 15. A soma de cada linha cresce quanto?',
        opcoes: ['15', '45', '135'],
        certo: 1,
      },
      fronteira: {
        afirmacao: 'Em qualquer grade 3 × 3, o número do centro é a média dos nove.',
        casos: [
          {
            t: '1, 2, 3 / 4, 9, 6 / 7, 8, 5',
            fala: 'A média é 45 ÷ 9 = 5, mas o centro é 9. A afirmação cai!',
          },
          {
            t: 'Uma grade 3 × 3 ainda vazia',
            fala: 'Sem números, não há média nem centro para comparar: nem testa a afirmação.',
          },
          {
            t: 'O quadrado do jogo, de 26 a 34',
            fala: '270 ÷ 9 = 30, e o centro é 30. Este caso só confirma.',
          },
        ],
        casoCerto: 0,
        pergunta: 'Para o centro ser a média, como precisa ser a grade?',
        condicoes: [
          {
            t: 'Os nove números são seguidos.',
            porque: '1 a 9 são seguidos, e o centro 9 não é a média 5.',
          },
          { t: 'A grade é um quadrado mágico.', porque: '' },
          {
            t: 'Os nove números são diferentes.',
            porque: 'Os nove são diferentes, e o centro 9 não é a média 5.',
          },
        ],
        certa: 1,
      },
    },
  ],
}
