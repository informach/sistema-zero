import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { N1_AULAS } from './n1-aulas'
import { N2_AULAS } from './n2-aulas'
import { N3_AULAS } from './n3-aulas'
import { NR1_AULAS } from './nr1-aulas'
import { NR2_AULAS } from './nr2-aulas'
import { comReverAntesDoInventor } from './rever-antes-do-inventor'

/**
 * Os dois momentos das aulas do Arquiteto que reaproveitam um brinquedo do Inventor, com o passo
 * do Arquiteto (previsão e revisão da solução de um colega): A14←I10, A17←I11, A18←I13, A20←I16,
 * A21←I17, A22←I18, A24←I19, A25←I20, A26←I21 e A27←I22.
 *
 * Os protótipos (`A14-Malha` … `A27-Aros`, `gen-aulas-arq/aNN.py`, canvas de 18/12/2026) são os do
 * Inventor com o mesmo brinquedo, os mesmos números, falas, dicas, "No vídeo:", previsões e plano;
 * mudam o tema (o do módulo do Arquiteto) e o passo final: no lugar do "Por quê?" (`RAZOES`), a
 * revisão (`REVISAR`). Por isso cada momento parte do momento do Inventor correspondente, tira o
 * `porque` (config e solução), troca o tema e põe a revisão. A fala da correção certa é a da festa
 * (`explanation`). Só a A21 muda mais: o 3º passo do plano do momento 2 passa de "Por quê?" a
 * "Revisar".
 *
 * Arquivo do agente deste grupo: só ele mexe aqui.
 */

/** O tema de cada módulo de 4 aulas do Arquiteto. */
const TEMA_D = '#b5470a' // aulas 13–16
const TEMA_E = '#a51957' // aulas 17–20
const TEMA_F = '#0b6e8a' // aulas 21–24
const TEMA_G = '#8a5a00' // aulas 25–28

/**
 * `REVISAR[r]` do protótipo: o título, as linhas da solução do colega, a fala de cada linha (a da
 * errada vazia), a linha errada, a pergunta da correção, a correção certa e os três cartões
 * (texto e porquê; o porquê do certo fica vazio: a fala dele é a da festa).
 */
type Revisar = Readonly<{
  titulo: string
  linhas: readonly string[]
  falasLinhas: readonly string[]
  errada: number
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

/** O momento do Inventor sem o porquê, com o tema do Arquiteto, a revisão e o que mais mudou. */
function arquiteto(
  base: AulaFaiscaMomento,
  tema: string,
  revisar: Revisar,
  muda: Readonly<Record<string, unknown>> = {},
): AulaFaiscaMomento {
  const { porque: _porque, ...config } = base.config as FaiscaGameConfig & { porque?: unknown }
  const { porque: _razao, ...solucao } = base.solution as FaiscaGameSolution & {
    porque?: unknown
    explanation: string
  }
  return {
    ...base,
    config: {
      ...config,
      ...muda,
      tema,
      revisao: {
        titulo: revisar.titulo,
        linhas: revisar.linhas,
        pergunta: revisar.pergunta,
        itens: revisar.cartoes.map(([texto]) => texto),
      },
    } as FaiscaGameConfig,
    solution: {
      ...solucao,
      revisao: {
        errada: revisar.errada,
        falasLinhas: revisar.falasLinhas,
        certo: revisar.certo,
        falas: revisar.cartoes.map(([, porque], i) =>
          i === revisar.certo ? solucao.explanation : porque,
        ),
      },
    } as FaiscaGameSolution,
  }
}

const par = (
  grupo: AulasFaiscaDoGrupo,
  aula: number,
  tema: string,
  m1: Revisar,
  m2: Revisar,
  mudaM2?: Readonly<Record<string, unknown>>,
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  arquiteto(doInventor(grupo, aula, 1), tema, m1),
  arquiteto(doInventor(grupo, aula, 2), tema, m2, mudaM2),
]

// ── As revisões dos protótipos (`REVISAR`), momento a momento ─────────────────────────────────
const A14_M1: Revisar = {
  titulo: 'A solução de um colega para B = (12, 16)',
  linhas: [
    'A = (0, 0) e B = (12, 16).',
    'Os lados do triângulo medem 12 e 16.',
    'AB é o caminho pela malha: 12 + 16 = 28.',
    'Resposta: AB = 28.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    'Esta está certa: 12 para a direita e 16 para cima.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 1,
  cartoes: [
    [
      'AB é o que se vê no desenho: medir com a régua.',
      'Medir no desenho engana. A conta 144 + 256 = 400 garante.',
    ],
    ['AB é a reta: 12 × 12 + 16 × 16 = 400 = 20 × 20.', ''],
    [
      'AB é a metade do caminho: 28 ÷ 2 = 14.',
      'Metade de 28 não vem de regra nenhuma: 14 × 14 = 196, e não 400.',
    ],
  ],
}
const A14_M2: Revisar = {
  titulo: 'Outra solução, para B = (24, 32)',
  linhas: [
    'B = (24, 32): os lados medem 24 e 32.',
    'Lados 2 vezes maiores: AB fica 4 vezes maior.',
    'No vídeo AB era 20; agora 4 × 20.',
    'Resposta: AB = 80.',
  ],
  falasLinhas: [
    'Esta está certa: 24 para a direita e 32 para cima.',
    '',
    'Esta só repete o erro de antes. Procure onde ele começou.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 0,
  cartoes: [
    ['Só os quadrados ficam 4 vezes maiores. AB dobra: 2 × 20 = 40.', ''],
    [
      'AB fica igual: o triângulo tem a mesma forma.',
      'A forma é a mesma, mas os lados cresceram. 20 × 20 = 400 não dá 1600.',
    ],
    ['AB soma os lados novos: 24 + 32 = 56.', 'Pela malha são 56. AB é a reta, mais curta.'],
  ],
}
const A17_M1: Revisar = {
  titulo: 'A solução de um colega para o pentágono',
  linhas: [
    'O polígono tem 5 lados e 5 cantos.',
    'Cada lado dá um triângulo: são 5 triângulos.',
    'Cada triângulo soma 180°: 5 × 180.',
    'Resposta: 900°.',
  ],
  falasLinhas: [
    'Esta está certa: é o pentágono do problema.',
    '',
    'Cada triângulo soma 180°, sim. O erro é quantos são: procure antes.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'Como fica a linha 2 certa?',
  certo: 2,
  cartoes: [
    [
      'Cada canto dá um triângulo: também são 5.',
      'Cantos e lados são 5. De um canto, as 2 diagonais cortam só 3 triângulos.',
    ],
    [
      'Medir os 5 ângulos no desenho e somar.',
      'Medir parece, mas não prova. Os triângulos provam.',
    ],
    ['De um canto saem 2 diagonais: são 3 triângulos.', ''],
  ],
}
const A17_M2: Revisar = {
  titulo: 'Outra solução, para o hexágono',
  linhas: [
    'O hexágono tem 6 lados.',
    'Ligando o centro aos 6 cantos, saem 6 triângulos.',
    'A soma é 6 × 180 = 1080°.',
    'Resposta: 1080°.',
  ],
  falasLinhas: [
    'Esta está certa: é o hexágono do problema.',
    'Esta está certa: cada lado e o centro formam um triângulo.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'O que está errado na linha 3?',
  certo: 0,
  cartoes: [
    ['Os ângulos em volta do centro não são do hexágono: 1080 − 360 = 720.', ''],
    [
      'Do centro não vale: só se pode partir de um canto.',
      'Partir do centro vale, sim. Só falta tirar a volta inteira em torno dele.',
    ],
    [
      'Está certo: cada lado a mais soma 180°.',
      'Um lado a mais soma 180°: 540 + 180 = 720, e não 1080.',
    ],
  ],
}
const A18_M1: Revisar = {
  titulo: 'Um colega resolveu: base 30 e altura 2',
  linhas: [
    'A base tem área 30 e a altura é 2.',
    'A pirâmide é metade do prisma, como o triângulo.',
    'O prisma tem 30 × 2 = 60; a metade é 60 ÷ 2.',
    'Resposta: 30.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    '',
    'O prisma de 60 está certo. O ÷ 2 vem do erro de antes: procure onde começou.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'Como fica a linha 2 certa?',
  certo: 0,
  cartoes: [
    ['Três pirâmides iguais enchem o prisma: a pirâmide é um terço.', ''],
    [
      'A pirâmide é a metade: ela parece meio bloco.',
      'Parecer não prova. No brinquedo, foram 3 pirâmides para encher o prisma.',
    ],
    [
      'A pirâmide é o prisma menos 3: 60 − 3.',
      '60 − 3 tira só 3. Foram 3 pirâmides iguais para encher o prisma.',
    ],
  ],
}
const A18_M2: Revisar = {
  titulo: 'Outra solução, para base 48 e altura 2',
  linhas: [
    'A base tem área 48 e a altura é 2.',
    'A pirâmide é um terço do prisma de mesma base e altura.',
    'Um terço da base: 48 ÷ 3 = 16.',
    'Resposta: 16.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    'Esta está certa: 3 pirâmides enchem o prisma.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 2,
  cartoes: [
    [
      'Um terço da base, e depois mais 2: 16 + 2 = 18.',
      'Somar 2 não é usar a altura. O prisma tem 2 camadas de 48: 48 × 2.',
    ],
    [
      'A metade do prisma: 96 ÷ 2 = 48.',
      'Metade não: foram 3 pirâmides para encher o prisma, e não 2.',
    ],
    ['Um terço do prisma: 48 × 2 = 96, e 96 ÷ 3 = 32.', ''],
  ],
}
const A20_M1: Revisar = {
  titulo: 'A solução de um colega para 2 A e 5 B',
  linhas: [
    'A urna tem 2 A e 5 B: 7 peças.',
    '1ª ser A: 2 em 7, ou 2/7.',
    'A urna continua igual: 2ª ser A, também 2/7.',
    'As duas: 2/7 × 2/7 = 4/49.',
  ],
  falasLinhas: [
    'Esta está certa: 2 A mais 5 B dão 7 peças.',
    'Esta está certa: são 2 A entre 7 peças.',
    '',
    'Multiplicar está certo. O 2/7 de novo vem do erro de antes: procure.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 1,
  cartoes: [
    [
      'São 2 tipos, A e B: 2ª ser A, 1/2.',
      'São 2 tipos, mas não com a mesma chance: na urna há mais B que A.',
    ],
    ['A 1ª A saiu e não voltou: sobra 1 A em 6. 2ª ser A: 1/6.', ''],
    [
      'Sobram 6 peças, e ainda 2 A: 2ª ser A, 2/6.',
      'A 1ª peça que saiu foi uma A. Conte de novo as A que sobraram.',
    ],
  ],
}
const A20_M2: Revisar = {
  titulo: 'Outra solução, para 4 A e 4 B',
  linhas: [
    'A urna tem 4 A e 4 B: 8 peças.',
    'Metade de cada, então cada retirada é 1/2.',
    '1ª ser A: 1/2. 2ª ser A: 1/2.',
    'As duas: 1/2 × 1/2 = 1/4.',
  ],
  falasLinhas: [
    'Esta está certa: 4 A mais 4 B dão 8 peças.',
    '',
    'A 1ª, 4/8 = 1/2, está certa. A 2ª vem do erro de antes: procure.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 0,
  cartoes: [
    ['Só a 1ª é 1/2. Depois de tirar uma A, sobram 3 A em 7: 3/7.', ''],
    [
      'Nada: com metade de cada, tanto faz a retirada.',
      'Não tanto faz: depois da 1ª A, a urna tem 3 A e 4 B.',
    ],
    [
      'Testei 10 vezes e deu perto de 1/4: está certo.',
      'Poucos testes variam. Conte a urna depois da 1ª A.',
    ],
  ],
}
const A21_M1: Revisar = {
  titulo: 'A solução de um colega: o cartão virado',
  linhas: [
    'Regra: todos os triangulares são listrados.',
    'O cartão virado é triangular.',
    'Mas a regra pode valer só para a maioria.',
    'Resposta: não dá para saber se é listrado.',
  ],
  falasLinhas: [
    'Esta está certa: é a regra, como está escrita.',
    'Esta está certa: o contorno é de triângulo.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 1,
  cartoes: [
    [
      'A regra só vale para os cartões que dá para ver.',
      'A regra vale para todo triângulo, virado ou não.',
    ],
    ['A regra vale para todo triângulo: este também é listrado.', ''],
    ['Só vendo as listras dá para ter certeza.', 'O cartão estava virado: quem garante é a regra.'],
  ],
}
const A21_M2: Revisar = {
  titulo: 'Outra solução, para o cartão listrado',
  linhas: [
    'Regra: todos os triangulares são listrados.',
    'Então todos os listrados são triangulares.',
    'O cartão é listrado, logo é triangular.',
    'Resposta: precisa ser triangular.',
  ],
  falasLinhas: [
    'Esta está certa: é a regra, como está escrita.',
    '',
    'Esta só repete o erro de antes. Procure onde ele começou.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 2,
  cartoes: [
    [
      'Nada: testei 3 cartões listrados e todos eram triângulos.',
      'Testes não bastam. Um contraexemplo basta: veja a sua tabela.',
    ],
    [
      'Deveria ser: nenhum listrado é triangular.',
      'Também não: os triângulos são listrados. Isso troca um erro por outro.',
    ],
    ['A regra não vira ao contrário: um quadrado listrado a respeita.', ''],
  ],
}
const A22_M1: Revisar = {
  titulo: 'A solução de um colega: 5 peças e o 12',
  linhas: [
    'Começa com 5; cada jogada põe ou tira 2.',
    'De 5 até 12 faltam 7 peças.',
    '3 jogadas de +2 dão 6; no fim, põe mais 1.',
    'Resposta: dá para chegar a 12.',
  ],
  falasLinhas: [
    'Esta está certa: é a regra do jogo.',
    'Esta está certa: 12 − 5 = 7.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'O que está errado na linha 3?',
  certo: 0,
  cartoes: [
    ['Pôr 1 não vale. Com +2 e −2, a sobra 1 do 5 nunca some; 12 não tem sobra.', ''],
    [
      'No fim deveria tirar 2, em vez de pôr 1.',
      'Tirar 2 também não fecha: 5 + 6 − 2 = 9, ímpar de novo.',
    ],
    [
      'Deveria fazer 4 jogadas de +2: dá 13, quase 12.',
      'Quase não serve. Com +2, depois do 11 vem o 13: o 12 fica de fora.',
    ],
  ],
}
const A22_M2: Revisar = {
  titulo: 'Outra solução, de (3, 9) até (5, 8)',
  linhas: [
    'Começa em (3, 9); cada jogada faz a + 1 e b − 1.',
    'a e b andam separados: um de cada vez.',
    'a sobe 2 (vira 5) e b desce 1 (vira 8).',
    'Resposta: dá, com 3 jogadas.',
  ],
  falasLinhas: [
    'Esta está certa: é a regra da jogada.',
    '',
    'Esta só repete o erro de antes. Procure onde ele começou.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 1,
  cartoes: [
    [
      'Nada: a pode subir sozinho, se b ficar parado.',
      'Não pode: cada jogada faz a + 1 e b − 1 ao mesmo tempo.',
    ],
    ['a e b mudam juntos: a soma fica sempre 12, e 5 + 8 = 13.', ''],
    [
      'Andam juntos, e testei 5 jogadas sem chegar: não dá.',
      'A conclusão até bate, mas tentar não prova. A soma que nunca muda prova.',
    ],
  ],
}
const A24_M1: Revisar = {
  titulo: 'A solução de um colega para 2 peças e 6',
  linhas: [
    'Duas peças iguais e mais 6 unidades somam 16.',
    'Reparto 16 entre as duas peças: 16 ÷ 2 = 8.',
    'Confiro: 8 + 8 = 16.',
    'Resposta: cada peça vale 8.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    '',
    'Esta conferência esqueceu as 6 unidades. O erro começou antes: procure.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'Como fica a linha 2 certa?',
  certo: 2,
  cartoes: [
    [
      'Tiro o 6: sobram 10, e cada peça vale 10.',
      '10 são as duas peças juntas. Falta repartir em 2.',
    ],
    [
      'Reparto 16 em 3 partes: as 2 peças e o 6.',
      'O 6 não é uma peça igual às outras: são 6 unidades soltas.',
    ],
    ['Tiro 6 dos dois lados: sobram 10 para 2 peças, 10 ÷ 2 = 5.', ''],
  ],
}
const A24_M2: Revisar = {
  titulo: 'Outra solução, para a estrela e a lua',
  linhas: [
    'Pista 1: estrela + estrela = 16.',
    'Pista 2: estrela + lua = 13.',
    'Testei estrela 7 e lua 6: 7 + 6 = 13. Serve!',
    'Pista 3: 6 + 6 + 7 = 19.',
  ],
  falasLinhas: [
    'Esta está certa: é a pista 1.',
    'Esta está certa: é a pista 2.',
    '',
    'A conta está certa, mas usa os valores errados. Procure antes.',
  ],
  errada: 2,
  pergunta: 'O que está errado na linha 3?',
  certo: 1,
  cartoes: [
    [
      'Nada: 7 + 6 = 13 confere a pista 2.',
      'Confere uma pista só. Na pista 1, 7 + 7 = 14, e não 16.',
    ],
    ['Os valores servem em todas as pistas: a pista 1 dá estrela 8, e a lua 5.', ''],
    [
      'Deveria testar estrela 6 e lua 7.',
      'Também não: 6 + 6 = 12 na pista 1. Comece pela pista que só tem estrelas.',
    ],
  ],
}
const A25_M1: Revisar = {
  titulo: 'A solução de um colega para 6, 8 e 13',
  linhas: [
    'As medidas são 6, 8 e 13.',
    'Somo tudo: 6 + 8 + 13 = 27.',
    'A mediana é 27 ÷ 3 = 9.',
    'Resposta: a mediana é 9.',
  ],
  falasLinhas: [
    'Esta está certa: são as medidas do problema.',
    'Esta está certa: 6 + 8 + 13 = 27. Mas ela serve para a média.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 0,
  cartoes: [
    ['A mediana é a do meio, em ordem: 6, 8, 13. É o 8.', ''],
    [
      'A mediana é 27 ÷ 2, porque o meio é a metade.',
      'Metade da soma não é o meio da fila. Ponha as medidas em ordem.',
    ],
    [
      'A mediana é a do meio da lista escrita: 13, 6, 8 dá 6.',
      'Na lista embaralhada, o do meio não diz nada. Primeiro ponha em ordem.',
    ],
  ],
}
const A25_M2: Revisar = {
  titulo: 'Outra solução, quando o 13 vira 31',
  linhas: [
    'Antes: 6, 8, 13. Agora o 13 virou 31.',
    'Mudou uma medida, então todas as medidas mudam.',
    'A média foi de 9 para 15; a mediana também sobe.',
    'Resposta: a nova mediana é 15.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados, antes e depois.',
    '',
    'A média de 15 está certa. A mediana subir vem do erro de antes: procure.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 2,
  cartoes: [
    [
      'Nada: 31 é maior que 13, então tudo cresce.',
      'A ponta cresceu, mas o meio continua o 8: em ordem, 6, 8, 31.',
    ],
    [
      'Só a mediana muda; a média fica 9.',
      'Ao contrário: a soma virou 45, e a média, 15. O meio ficou 8.',
    ],
    ['Nem toda medida muda: a ponta cresceu, mas o meio ainda é o 8.', ''],
  ],
}
const A26_M1: Revisar = {
  titulo: 'Um colega resolveu: soma 11, diferença 1',
  linhas: [
    'Dois números somam 11; a diferença é 1.',
    'Tiro a diferença: 11 − 1 = 10.',
    'Reparto 10 em 2: o maior é 5.',
    'Resposta: o maior é 5.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    'Esta está certa: sem o pedaço, sobram duas barras iguais.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'Como fica a linha 3 certa?',
  certo: 1,
  cartoes: [
    [
      'Reparto 11 em 2: 5,5, e arredondo para 6.',
      'Arredondar não vale: o pedaço da diferença tem que voltar ao maior.',
    ],
    ['Reparto 10 em 2: 5 é o menor; o maior é 5 + 1 = 6.', ''],
    [
      'Reparto 10 em 2 e junto a soma: 5 + 11 = 16.',
      '16 passa da soma. Ao maior volta só o pedaço 1.',
    ],
  ],
}
const A26_M2: Revisar = {
  titulo: 'Outra solução, para soma 14 e diferença 4',
  linhas: [
    'Dois números somam 14; a diferença é 4.',
    'Metade de 14 é 7: testei 7 + 7 = 14. Serve!',
    'Confiro a soma: 7 + 7 = 14.',
    'Resposta: o maior é 7.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    '',
    'A soma confere, mas e a diferença? O erro começou antes: procure.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'O que está errado na linha 2?',
  certo: 2,
  cartoes: [
    [
      'Nada: 7 + 7 = 14 confere a soma.',
      'Confere só a soma. 7 − 7 = 0, e a diferença tem que ser 4.',
    ],
    [
      'Faltou somar a diferença: 7 + 4 = 11.',
      'Com 11 e 7 a soma dá 18. Tire o pedaço 4 antes de repartir.',
    ],
    ['Tem que servir nas duas condições: 14 − 4 = 10, 5 e 5; o maior é 9.', ''],
  ],
}
const A27_M1: Revisar = {
  titulo: 'A solução de um colega para 13, 11 e 3',
  linhas: [
    '13 usam A, 11 usam B e 3 usam os dois.',
    'Pelo menos um: 13 + 11 = 24.',
    'Confiro: 24 é mais que 13 e mais que 11.',
    'Resposta: 24 usam pelo menos um.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    '',
    'Comparar não confere a conta. O 24 vem do erro de antes: procure.',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 1,
  pergunta: 'Como fica a linha 2 certa?',
  certo: 2,
  cartoes: [
    [
      'Pelo menos um: 13 + 11 + 3 = 27.',
      'Somar o meio de novo piora: os 3 já estão dentro do 13 e do 11.',
    ],
    ['Pelo menos um: 13 − 3 = 10.', '10 é só A. Faltam o meio e só B.'],
    ['Os 3 do meio estão no 13 e no 11: 13 + 11 − 3 = 21.', ''],
  ],
}
const A27_M2: Revisar = {
  titulo: 'Outra solução, para 15, 12 e 5',
  linhas: [
    '15 usam A, 12 usam B e 5 usam os dois.',
    'Só A: 15 − 5 = 10. Só B: 12 − 5 = 7.',
    'A regra é sempre tirar o meio: 10 + 7 − 5 = 12.',
    'Resposta: 12 usam pelo menos um.',
  ],
  falasLinhas: [
    'Esta está certa: são os dados do problema.',
    'Esta está certa: só A e só B já estão sem os 5 do meio.',
    '',
    'A resposta vem do erro de antes. Procure onde ele começou.',
  ],
  errada: 2,
  pergunta: 'O que está errado na linha 3?',
  certo: 0,
  cartoes: [
    ['Só A e só B já não têm o meio: some o meio uma vez, 10 + 5 + 7 = 22.', ''],
    [
      'Tirar o meio mais uma vez: 10 + 7 − 5 − 5 = 7.',
      'Tirar de novo piora. Só A e só B já estão sem o meio.',
    ],
    ['Faltou só somar 15 + 12 = 27.', 'Em 27, os 5 do meio contam duas vezes.'],
  ],
}

export const QR2_AULAS: AulasFaiscaDoGrupo = {
  // A14 · A malha e a distância (base I10): B = (12, 16) → 20; verificação (24, 32) → 40.
  14: par(N2_AULAS, 10, TEMA_D, A14_M1, A14_M2),
  // A17 · Os ângulos do polígono (base I11): pentágono 540°; hexágono 720°.
  17: par(NR1_AULAS, 11, TEMA_E, A17_M1, A17_M2),
  // A18 · A pirâmide no prisma (base I13): base 30, altura 2 → 20; base 48 → 32.
  18: par(N2_AULAS, 13, TEMA_E, A18_M1, A18_M2),
  // A20 · A urna (base I16): 2 A e 5 B → 2/42; 4 A e 4 B → 12/56.
  20: par(N2_AULAS, 16, TEMA_E, A20_M1, A20_M2),
  // A21 · Pistas e contraexemplo (base I17): o contraexemplo abre a revisão; plano "Revisar".
  21: par(NR1_AULAS, 17, TEMA_F, A21_M1, A21_M2, {
    plano: ['Montar cartões', 'Conferir a regra', 'Revisar'],
  }),
  // A22 · O que não muda (base I18): 5 peças e o 12; de (3, 9) até (5, 8).
  22: par(N3_AULAS, 18, TEMA_F, A22_M1, A22_M2),
  // A24 · O código dos símbolos (base I19): 2 peças e 6 → 16; estrela 8 e lua 5.
  24: par(NR2_AULAS, 19, TEMA_F, A24_M1, A24_M2),
  // A25 · A medida do meio (base I20): 6, 8 e 13 → mediana 8; o 13 vira 31.
  25: par(NR1_AULAS, 20, TEMA_G, A25_M1, A25_M2),
  // A26 · Soma e diferença (base I21): soma 11, diferença 1 → 6; soma 14, diferença 4 → 9.
  26: par(N1_AULAS, 21, TEMA_G, A26_M1, A26_M2),
  // A27 · Os dois aros (base I22): 13, 11 e 3 → 21; 15, 12 e 5 → 22.
  27: par(NR2_AULAS, 22, TEMA_G, A27_M1, A27_M2),
}
