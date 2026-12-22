import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { N3_AULAS } from './n3-aulas'
import { NR2_AULAS } from './nr2-aulas'
import { comReverAntesDoInventor } from './rever-antes-do-inventor'

/**
 * Os dois momentos das aulas do Arquiteto que reaproveitam um brinquedo do Inventor, com o passo
 * do Arquiteto (previsão e revisão da solução de um colega): A29–A38. Arquivo do agente deste
 * grupo: só ele mexe aqui.
 *
 * Os protótipos destas aulas (`A29-Maquina` … `A38-Divisao`, canvas de 18/12/2026) são os do
 * Inventor com o mesmo brinquedo, os mesmos números, falas, dicas, "No vídeo:" e o mesmo plano;
 * mudam o tema (o do módulo do Arquiteto), o “Por quê?” vira a revisão (`REVISAR`) e, em A29 M2 e
 * A33 M2, a previsão (`PREVER`). Por isso cada momento parte do momento do Inventor
 * correspondente, tira o porquê e acrescenta o tema, a revisão e, onde mudou, a previsão. A fala
 * da correção certa é a da festa (`explanation`). Todas são aulas de 2 vídeos: o momento 1 é a
 * própria verificação do vídeo 2.
 */

/** O tema de cada módulo de 4 aulas do Arquiteto. */
const TEMA_H = '#3f3fb5' // aulas 29–32
const TEMA_I = '#6b4fa0' // aulas 33–36
const TEMA_J = '#b3261e' // aulas 37–38

/** `PREVER[r]` do protótipo: a pergunta, os botões e qual deles acontece de fato. */
type Prever = Readonly<{ pergunta: string; opcoes: readonly string[]; certo: number }>
/**
 * `REVISAR[r]` do protótipo: o título, a linha errada, as linhas da solução do colega com a fala de
 * cada uma (a da errada fica vazia), a pergunta da correção, o cartão certo e os três cartões
 * (texto e porquê; o porquê do certo fica vazio: a fala dele é a festa). `prever` só quando a
 * previsão mudou em relação à do Inventor.
 */
type Revisar = Readonly<{
  prever?: Prever
  titulo: string
  errada: number
  linhas: readonly (readonly [texto: string, fala: string])[]
  pergunta: string
  certo: number
  cartoes: readonly (readonly [texto: string, porque: string])[]
}>

/** O momento do Inventor com o "No vídeo:" de antes da revisão flat 2D do Inventor (`rever-antes-do-inventor.ts`). */
function doInventor(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  if (!momento) throw new Error(`Momento do Inventor ausente: aula ${aula}, momento ${m}.`)
  return comReverAntesDoInventor(momento, aula, m)
}

/** O momento do Inventor sem o porquê, com o tema do Arquiteto, a revisão e a previsão nova. */
function arquiteto(base: AulaFaiscaMomento, tema: string, rev: Revisar): AulaFaiscaMomento {
  const { porque: _porque, ...config } = base.config as Readonly<Record<string, unknown>>
  const { porque: _porqueSol, ...solucao } = base.solution as Readonly<Record<string, unknown>>
  const explanation = (base.solution as Readonly<{ explanation: string }>).explanation
  return {
    ...base,
    config: {
      ...config,
      tema,
      ...(rev.prever
        ? { previsao: { pergunta: rev.prever.pergunta, opcoes: rev.prever.opcoes } }
        : {}),
      revisao: {
        titulo: rev.titulo,
        linhas: rev.linhas.map(([texto]) => texto),
        pergunta: rev.pergunta,
        itens: rev.cartoes.map(([texto]) => texto),
      },
    } as unknown as FaiscaGameConfig,
    solution: {
      ...solucao,
      ...(rev.prever ? { previsao: rev.prever.certo } : {}),
      revisao: {
        errada: rev.errada,
        falasLinhas: rev.linhas.map(([, fala]) => fala),
        certo: rev.certo,
        falas: rev.cartoes.map(([, porque], i) => (i === rev.certo ? explanation : porque)),
      },
    } as unknown as FaiscaGameSolution,
  }
}

const par = (
  grupo: AulasFaiscaDoGrupo,
  aula: number,
  tema: string,
  [m1, m2]: readonly [Revisar, Revisar],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  arquiteto(doInventor(grupo, aula, 1), tema, m1),
  arquiteto(doInventor(grupo, aula, 2), tema, m2),
]

export const QR3_AULAS: AulasFaiscaDoGrupo = {
  // A29 · A máquina (base I28): × 2 e + 5, saída 17 → 6; + 3 e × 3, saída 33 → 8.
  29: par(N3_AULAS, 28, TEMA_H, [
    {
      titulo: 'A solução de um colega para a saída 17',
      errada: 1,
      linhas: [
        [
          'A máquina fez × 2 e depois + 5. Saiu 17.',
          'Esta está certa: são os passos e a saída da máquina.',
        ],
        ['Desfaço o + 5 somando mais 5: 17 + 5 = 22.', ''],
        [
          'Desfaço o × 2: 22 ÷ 2 = 11.',
          'A conta 22 ÷ 2 está certa, mas o 22 veio do erro de antes.',
        ],
        [
          'Resposta: a entrada era 11.',
          'A resposta vem do erro de antes. Confira: 11 × 2 + 5 = 27, não 17.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 0,
      cartoes: [
        ['Desfazer o + 5 é tirar 5: 17 − 5 = 12.', ''],
        [
          'Desfazer o × 2 antes: 17 ÷ 2.',
          'O × 2 foi o 1º passo. Do fim para o começo, o + 5 vem antes.',
        ],
        [
          'Desfazer o + 5 é dividir por 5: 17 ÷ 5.',
          'Dividir desfaz uma multiplicação. A máquina somou 5: o contrário é tirar 5.',
        ],
      ],
    },
    {
      prever: {
        pergunta: 'Nova máquina: + 3 e depois × 3. Saiu 33. O primeiro a desfazer muda?',
        opcoes: ['Muda: agora é o × 3', 'Não: ainda é a soma'],
        certo: 0,
      },
      titulo: 'Outra solução, para a saída 33',
      errada: 3,
      linhas: [
        [
          'A máquina fez + 3 e depois × 3. Saiu 33.',
          'Esta está certa: são os passos e a saída da máquina.',
        ],
        [
          'Começo pelo último passo: 33 ÷ 3 = 11.',
          'Esta está certa: o × 3 foi o último, e ÷ 3 desfaz o × 3.',
        ],
        ['Depois desfaço o + 3: 11 − 3 = 8.', 'Esta está certa: tirar 3 desfaz o + 3.'],
        ['Conferi: 8 × 3 + 3 = 27, não 33. Então não é 8.', ''],
      ],
      pergunta: 'O que está errado na linha 4?',
      certo: 1,
      cartoes: [
        [
          'A conta: 8 × 3 + 3 dá 30, não 27.',
          '8 × 3 + 3 dá 27 mesmo. O problema é a ordem dos passos.',
        ],
        ['Rodou fora de ordem: a máquina soma 3 antes. (8 + 3) × 3 = 33.', ''],
        [
          'Conferir não precisa: desfazer já basta.',
          'Conferir é bom. Só precisa rodar na ordem da máquina: + 3, depois × 3.',
        ],
      ],
    },
  ]),
  // A30 · O quadrado mágico (base I27): 1 a 9 → cada linha 15; 2 a 10 → 18.
  30: par(N3_AULAS, 27, TEMA_H, [
    {
      titulo: 'A solução de um colega para 1 a 9',
      errada: 2,
      linhas: [
        ['De 1 a 9, a soma de todos é 45.', 'Esta está certa: 1 + 2 + … + 9 = 45.'],
        [
          'As 3 linhas juntas usam cada número uma vez.',
          'Esta está certa: as 3 linhas cobrem os 9 números, sem repetir.',
        ],
        ['Então cada linha soma 45 ÷ 9 = 5.', ''],
        [
          'Resposta: cada linha soma 5.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 2,
      cartoes: [
        [
          'Cada linha soma 45, o total.',
          '45 é a soma das 3 linhas juntas. Cada linha leva uma parte.',
        ],
        ['Cada linha soma 9, o maior número.', '9 é o maior número, não a soma da linha.'],
        ['São 3 linhas iguais, não 9: 45 ÷ 3 = 15.', ''],
      ],
    },
    {
      titulo: 'Outra solução, para 2 a 10',
      errada: 1,
      linhas: [
        [
          'Agora vai de 2 a 10: cada número cresceu 1.',
          'Esta está certa: 2 a 10 é 1 a 9 com 1 a mais em cada.',
        ],
        ['Se cada número cresceu 1, cada linha cresce 1.', ''],
        [
          'Antes cada linha somava 15. Agora, 15 + 1 = 16.',
          'O 15 está certo, mas o + 1 veio do erro de antes.',
        ],
        [
          'Resposta: cada linha soma 16.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 0,
      cartoes: [
        ['Cada linha tem 3 números, e cada um cresceu 1: a linha cresce 3.', ''],
        [
          'Cada linha cresce 9, porque são 9 números.',
          'Uma linha tem só 3 dos 9 números. Só esses 3 cresceram nela.',
        ],
        [
          'A linha não cresce: ainda soma 15.',
          'Os números ficaram maiores, então a soma cresce. Some todos: 54.',
        ],
      ],
    },
  ]),
  // A31 · Triângulos no polígono (base I26): 9 lados → 7 triângulos, 1260°; 7 lados → 900°.
  31: par(NR2_AULAS, 26, TEMA_H, [
    {
      titulo: 'A solução de um colega para 9 lados',
      errada: 1,
      linhas: [
        ['O polígono tem 9 lados e 9 cantos.', 'Esta está certa: são os dados do polígono.'],
        ['Cada lado forma um triângulo: são 9 triângulos.', ''],
        [
          'Cada triângulo tem 180°: 9 × 180 = 1620.',
          'Cada triângulo tem 180° mesmo, mas o 9 veio do erro de antes.',
        ],
        [
          'Resposta: os ângulos somam 1620°.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 1,
      cartoes: [
        [
          'São 6 triângulos, um para cada diagonal.',
          '6 são as diagonais. Elas cortam o polígono em mais partes: conte.',
        ],
        ['De um canto saem 6 diagonais, que formam 9 − 2 = 7 triângulos.', ''],
        [
          'São 9 triângulos, mas cada um tem 140°.',
          'Todo triângulo tem 180°. O que muda é quantos triângulos cabem.',
        ],
      ],
    },
    {
      titulo: 'Outra solução, para 7 lados',
      errada: 2,
      linhas: [
        ['Com 9 lados, a soma deu 1260°.', 'Esta está certa: 7 triângulos de 180° dão 1260°.'],
        ['Agora são 7 lados: 2 lados a menos.', 'Esta está certa: 9 − 2 = 7.'],
        ['Cada lado a menos tira 1°: 1260 − 2 = 1258.', ''],
        [
          'Resposta: os ângulos somam 1258°.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'O que está errado na linha 3?',
      certo: 0,
      cartoes: [
        ['Cada lado a menos tira um triângulo, 180°: 1260 − 360 = 900.', ''],
        [
          'Cada lado a menos tira 90°: 1260 − 180 = 1080.',
          'Cada lado a menos tira um triângulo inteiro, e um triângulo tem 180°.',
        ],
        [
          'Com menos lados a soma não muda: 1260°.',
          'Muda: com 7 lados cabem menos triângulos que com 9.',
        ],
      ],
    },
  ]),
  // A32 · Guardar em caixas (base I29): 31 em caixas de 5 → 7; 47 em caixas de 6 → 8.
  32: par(NR2_AULAS, 29, TEMA_H, [
    {
      titulo: 'A solução de um colega para 31 peças',
      errada: 2,
      linhas: [
        ['São 31 peças, e cada caixa leva até 5.', 'Esta está certa: são os dados do problema.'],
        ['6 caixas cheias guardam 6 × 5 = 30.', 'Esta está certa: 6 × 5 = 30.'],
        ['Sobra 1 peça, mas 1 é pouco: não conta.', ''],
        [
          'Resposta: bastam 6 caixas.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 2,
      cartoes: [
        [
          'Sobra 1 peça: ela vai numa caixa cheia.',
          'Uma caixa cheia já tem 5: não cabe mais nada.',
        ],
        ['Não sobra nada: 31 ÷ 5 dá 6.', '6 × 5 = 30. A conta deixa 1 peça de fora.'],
        ['Sobra 1 peça, e ela também precisa de caixa: mais uma.', ''],
      ],
    },
    {
      titulo: 'Outra solução, para 47 peças',
      errada: 1,
      linhas: [
        ['São 47 peças, e cada caixa leva até 6.', 'Esta está certa: são os dados do problema.'],
        ['47 ÷ 6 dá 7 e sobra; arredondo para baixo: 7.', ''],
        [
          '7 caixas guardam 7 × 6 = 42.',
          'A conta está certa, e ela mostra o problema: 42 é menos que 47.',
        ],
        ['Resposta: 7 caixas.', 'A resposta vem do erro de antes. Procure onde ele começou.'],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 1,
      cartoes: [
        [
          'Arredondo para cima porque a sobra é grande, 5.',
          'Grande ou pequena não importa: até 1 peça de fora já pede outra caixa.',
        ],
        ['7 caixas cheias deixam 5 peças de fora: elas pedem a 8ª caixa.', ''],
        [
          'Sobram 5 peças: são mais 5 caixas.',
          '5 são as peças que sobram. Numa caixa cabem 6, então basta uma.',
        ],
      ],
    },
  ]),
  // A33 · A unidade importa (base I30): 6 kg, 5650 g → 350 g; 3 kg, 2475 g → 525 g.
  33: par(NR2_AULAS, 30, TEMA_I, [
    {
      titulo: 'A solução de um colega para a caixa de 6 kg',
      errada: 1,
      linhas: [
        ['A caixa aguenta 6 kg e já tem 5650 g.', 'Esta está certa: são os dados da caixa.'],
        ['Tudo em gramas: 6 kg são 600 g.', ''],
        [
          '600 é menos que 5650: já passou do limite.',
          '600 é menos que 5650, sim, mas o 600 veio do erro de antes.',
        ],
        [
          'Resposta: não cabe mais nada.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 0,
      cartoes: [
        ['Tudo em gramas: 1 kg são 1000 g, então 6 kg são 6000 g.', ''],
        [
          'Não precisa passar para gramas: 5650 − 6 = 5644.',
          'O 6 está em quilos e o 5650 em gramas: essa conta mistura unidades.',
        ],
        ['Tudo em quilos: 5650 g são 56 kg.', '1 kg são 1000 g: 5650 g é pouco mais de 5 kg.'],
      ],
    },
    {
      prever: {
        pergunta: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais ou menos que antes (350 g)?',
        opcoes: ['Mais que antes', 'Menos que antes'],
        certo: 0,
      },
      titulo: 'Outra solução, para a caixa de 3 kg',
      errada: 3,
      linhas: [
        ['A caixa aguenta 3 kg e já tem 2475 g.', 'Esta está certa: são os dados da caixa.'],
        ['Tudo em gramas: 3 kg são 3000 g.', 'Esta está certa: 1 kg são 1000 g.'],
        ['Falta 3000 − 2475 = 525.', 'Esta está certa: 2475 + 525 = 3000.'],
        ['Resposta: ainda cabem 525 kg.', ''],
      ],
      pergunta: 'O que está errado na linha 4?',
      certo: 2,
      cartoes: [
        [
          'A conta: deveria ser 3000 + 2475.',
          'Somar passaria do limite. Quanto falta é uma subtração.',
        ],
        [
          'Nada: o número 525 está certo, a unidade tanto faz.',
          'A caixa aguenta só 3 kg. 525 kg seria muito mais que isso.',
        ],
        ['A unidade: a conta foi em gramas, então cabem mais 525 g.', ''],
      ],
    },
  ]),
  // A34 · A linha do tempo (base I31): 9h45 + 90 min → 75 depois das 10h; 14h50 + 100 → 90.
  34: par(NR2_AULAS, 31, TEMA_I, [
    {
      titulo: 'A solução de um colega para 9h45 e 90 min',
      errada: 1,
      linhas: [
        ['O evento começa às 9h45 e dura 90 minutos.', 'Esta está certa: são os dados do evento.'],
        ['Até as 10h faltam 45 minutos.', ''],
        [
          'Depois das 10h ficam 90 − 45 = 45 minutos.',
          'A conta 90 − 45 está certa, mas o 45 veio do erro de antes.',
        ],
        [
          'Resposta: passa das 10h por 45 minutos.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 1,
      cartoes: [
        [
          'Até as 10h falta 1 hora inteira.',
          'De 9h45 até 10h não chega a 1 hora: o relógio já marca 45.',
        ],
        ['Das 9h45 às 10h são 15 minutos: 60 − 45 = 15.', ''],
        ['Não precisa: 9h45 + 90 = 10h75.', 'Uma hora tem 60 minutos: não existe 10h75.'],
      ],
    },
    {
      titulo: 'Outra solução, para 14h50 e 100 min',
      errada: 2,
      linhas: [
        ['O filme começa às 14h50 e dura 100 minutos.', 'Esta está certa: são os dados do filme.'],
        ['Das 14h50 às 15h são 10 minutos.', 'Esta está certa: 60 − 50 = 10.'],
        ['100 minutos são 1 hora, então acaba às 15h50.', ''],
        [
          'Das 15h às 15h50: passa das 15h por 50 minutos.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 2,
      cartoes: [
        ['100 minutos são 1 hora e 10 minutos: acaba às 16h.', 'Confira: 60 + 10 = 70, não 100.'],
        [
          'Está certa: 100 minutos são 1 hora, como 100 centavos são 1 real.',
          'No relógio a troca é de 60, não de 100: 1 hora tem 60 minutos.',
        ],
        ['100 minutos são 1 hora e 40 minutos: acaba às 16h30.', ''],
      ],
    },
  ]),
  // A35 · O menor contorno (base I32): 12 quadradinhos → 14; 24 → 20.
  35: par(NR2_AULAS, 32, TEMA_I, [
    {
      titulo: 'A solução de um colega para 12 quadradinhos',
      errada: 2,
      linhas: [
        [
          '1 × 12 tem contorno 1 + 12 + 1 + 12 = 26.',
          'Esta está certa: o contorno soma os 4 lados.',
        ],
        ['2 × 6 tem contorno 2 + 6 + 2 + 6 = 16.', 'Esta está certa: 2 + 6 + 2 + 6 = 16.'],
        ['Com 12 não tem outro retângulo.', ''],
        [
          'Resposta: o menor contorno é 16.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 0,
      cartoes: [
        ['Ainda tem 3 × 4, com contorno 3 + 4 + 3 + 4 = 14.', ''],
        ['Ainda tem 6 × 2, com contorno 16.', '6 × 2 é o 2 × 6 girado: é o mesmo retângulo.'],
        ['Ainda tem 4 × 4, mais parecido com um quadrado.', '4 × 4 usa 16 quadradinhos, não 12.'],
      ],
    },
    {
      titulo: 'Outra solução, para 24 quadradinhos',
      errada: 3,
      linhas: [
        ['1 × 24 tem contorno 50.', 'Esta está certa: 1 + 24 + 1 + 24 = 50.'],
        ['2 × 12 tem contorno 28.', 'Esta está certa: 2 + 12 + 2 + 12 = 28.'],
        ['3 × 8 tem contorno 22.', 'Esta está certa: 3 + 8 + 3 + 8 = 22.'],
        ['Testei três, e o 22 ganhou: o menor é 22.', ''],
      ],
      pergunta: 'O que está errado na linha 4?',
      certo: 1,
      cartoes: [
        [
          'Nada: 3 × 8 é o mais parecido com um quadrado.',
          'Há um ainda mais parecido. A lista de 24 está completa?',
        ],
        ['Três testes não bastam: falta 4 × 6, com contorno 20.', ''],
        ['Faltou o 24 × 1, que é o 1 × 24 girado.', 'Girar não muda o retângulo nem o contorno.'],
      ],
    },
  ]),
  // A36 · O quadro das trocas (base I23): 4006 − 1756 = 2250; 3005 − 1248 = 1757.
  36: par(NR2_AULAS, 23, TEMA_I, [
    {
      titulo: 'A solução de um colega para 4006 − 1756',
      errada: 1,
      linhas: [
        ['Unidades: 6 − 6 = 0.', 'Esta está certa: 6 − 6 = 0, sem troca.'],
        ['Dezenas: 0 − 5 não dá, então faço 5 − 0 = 5.', ''],
        [
          'Centenas: do mesmo jeito, 7 − 0 = 7.',
          'Esta repete o erro de antes. Procure onde ele começou.',
        ],
        [
          'Milhares: 4 − 1 = 3. Resposta: 3750.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 2,
      cartoes: [
        [
          'Dezenas: 0 − 5 = 0, porque não tem nada.',
          'De 0 não se tiram 5: falta. A troca traz 10 da ordem de cima.',
        ],
        [
          'Dezenas: troco 1 milhar direto por 10 dezenas.',
          'A troca é com a ordem vizinha: 1 milhar vira 10 centenas.',
        ],
        ['Falta: troco 1 milhar em 10 centenas e 1 centena em 10 dezenas.', ''],
      ],
    },
    {
      titulo: 'Outra solução, para 3005 − 1248',
      errada: 2,
      linhas: [
        [
          '5 − 8 falta, e não há centenas nem dezenas.',
          'Esta está certa: 3005 tem 0 centenas e 0 dezenas.',
        ],
        [
          'Troco 1 milhar: 9 centenas, 9 dezenas, 15 unidades.',
          'Esta está certa: o milhar desce em trocas até as unidades.',
        ],
        ['Tiro: 15 − 8 = 7, 9 − 4 = 5, 9 − 2 = 7, 3 − 1 = 2.', ''],
        ['Resposta: 2757.', 'A resposta vem do erro de antes. Procure onde ele começou.'],
      ],
      pergunta: 'O que está errado na linha 3?',
      certo: 0,
      cartoes: [
        ['Nos milhares: depois da troca ficaram 2, e 2 − 1 = 1.', ''],
        ['Nas unidades: 15 − 8 dá 8.', '15 − 8 = 7 mesmo. Confira: 7 + 8 = 15.'],
        [
          'Nada: 2757 parece certo, é perto de 3000.',
          'Parecer não confere. Some de volta: 2757 + 1248 = 4005, não 3005.',
        ],
      ],
    },
  ]),
  // A37 · O retângulo dos produtos (base I24): 26 × 15 = 390; 34 × 12 = 408.
  37: par(NR2_AULAS, 24, TEMA_J, [
    {
      titulo: 'A solução de um colega para 26 × 15',
      errada: 1,
      linhas: [
        [
          'Corto 26 em 20 + 6 e 15 em 10 + 5.',
          'Esta está certa: são as dezenas e as unidades de cada lado.',
        ],
        ['Faço 20 × 10 = 200 e 6 × 5 = 30.', ''],
        [
          'Somo as partes: 200 + 30 = 230.',
          'A soma está certa, mas faltam partes desde a linha de antes.',
        ],
        ['Resposta: 26 × 15 = 230.', 'A resposta vem do erro de antes. Procure onde ele começou.'],
      ],
      pergunta: 'Como fica a linha 2 certa?',
      certo: 0,
      cartoes: [
        ['Faço as 4 partes: 20 × 10, 20 × 5, 6 × 10 e 6 × 5.', ''],
        [
          'Faço 26 + 15 = 41 e ponho um 0: 410.',
          'Somar os lados não dá a área. A área junta as partes do retângulo.',
        ],
        ['Faço 20 × 10, 6 × 5 e também 6 × 10.', 'O corte faz 4 partes. Ainda falta o 20 × 5.'],
      ],
    },
    {
      titulo: 'Outra solução, para 34 × 12',
      errada: 2,
      linhas: [
        ['34 × 12: o 12 é 1 dezena e 2 unidades.', 'Esta está certa: 12 = 10 + 2.'],
        ['Pelas unidades: 34 × 2 = 68.', 'Esta está certa: 34 × 2 = 68.'],
        ['Pela dezena do 12, que vale 1: 34 × 1 = 34.', ''],
        ['Resposta: 68 + 34 = 102.', 'A resposta vem do erro de antes. Procure onde ele começou.'],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 2,
      cartoes: [
        [
          'A dezena do 12 vale 2: 34 × 2 = 68.',
          'O 2 é das unidades. A dezena do 12 é o 1, que vale 10.',
        ],
        [
          'A dezena vale 10, então 34 + 10 = 44.',
          'Vale 10 vezes o 34, não 10 a mais: é uma multiplicação.',
        ],
        ['A dezena do 12 vale 10: 34 × 10 = 340. Então 340 + 68 = 408.', ''],
      ],
    },
  ]),
  // A38 · Dividir em etapas (base I25): 1125 ÷ 7 → resto 5; 950 ÷ 6 → resto 2.
  38: par(NR2_AULAS, 25, TEMA_J, [
    {
      titulo: 'A solução de um colega para 1125 ÷ 7',
      errada: 2,
      linhas: [
        ['100 grupos de 7 usam 700. Restam 425.', 'Esta está certa: 1125 − 700 = 425.'],
        ['50 grupos de 7 usam 350. Restam 75.', 'Esta está certa: 425 − 350 = 75.'],
        ['Restam 75: já é pouco, então paro aqui.', ''],
        ['Resposta: o resto é 75.', 'A resposta vem do erro de antes. Procure onde ele começou.'],
      ],
      pergunta: 'Como fica a linha 3 certa?',
      certo: 1,
      cartoes: [
        [
          'Paro aqui, porque 75 é menos que 100.',
          'O resto tem de ser menor que 7, não que 100. Em 75 ainda cabem grupos.',
        ],
        ['Em 75 ainda cabem grupos de 7: sigo até sobrar menos que 7.', ''],
        [
          'Tiro mais 1 grupo de 7: restam 68, o resto.',
          'Em 68 ainda cabem grupos de 7. O resto tem de ser menor que 7.',
        ],
      ],
    },
    {
      titulo: 'Outra solução, para 950 ÷ 6',
      errada: 1,
      linhas: [
        ['950 ÷ 6: a pergunta é o resto.', 'Esta está certa: são os dados da divisão.'],
        ['O resto é o último algarismo, como em 1125 ÷ 7.', ''],
        [
          'O último algarismo de 950 é 0.',
          'É verdade, mas o último algarismo não dá o resto. O erro vem de antes.',
        ],
        [
          'Resposta: o resto é 0, a divisão é exata.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
      ],
      pergunta: 'O que está errado na linha 2?',
      certo: 2,
      cartoes: [
        [
          'Nada: o resto é sempre o último algarismo.',
          '1135 também termina em 5, e 1135 ÷ 7 deixa resto 1.',
        ],
        ['O resto é o primeiro algarismo, 9.', 'O resto da divisão por 6 tem de ser menor que 6.'],
        ['Um caso só não prova a regra. Os grupos dizem: 950 = 6 × 158 + 2.', ''],
      ],
    },
  ]),
}
