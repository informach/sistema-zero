import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import { comoAntesDoInventor } from './antes-do-inventor'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'
import { N1_AULAS } from './n1-aulas'
import { NR1_AULAS } from './nr1-aulas'
import { NR2_AULAS } from './nr2-aulas'

/**
 * Os dois momentos das aulas do Arquiteto que reaproveitam um brinquedo do Inventor, com o passo
 * do Arquiteto (previsão e revisão da solução de um colega): A01←I01, A02←I02, A03←I09, A04←I14,
 * A05←I15, A06←I07, A07←I05, A08←I06, A09←I08, A11←I03 e A12←I04.
 *
 * Os protótipos (`gen-aulas-arq/a01.py` … `a12.py`, canvas de 18/12/2026) são os do Inventor com o
 * mesmo brinquedo, os mesmos números, falas, dicas, "No vídeo:", plano e previsão; mudam o tema (o
 * do módulo do Arquiteto) e o passo final: no lugar do "Por quê?" (`RAZOES`), a revisão
 * (`REVISAR`). Por isso cada momento parte do momento do Inventor correspondente, tira o `porque`,
 * troca o tema e põe a previsão e a revisão do protótipo. A fala da correção certa é a da festa
 * (`explanation`).
 */

/** O tema de cada módulo de 4 aulas do Arquiteto. */
const TEMA_A = '#0b7a3e' // aulas 1–4
const TEMA_B = '#1b5cf3' // aulas 5–8
const TEMA_C = '#7036a7' // aulas 9–12

/** `PREVER[r]` do protótipo: a pergunta, os botões e qual deles acontece de fato. */
type Prever = Readonly<{ pergunta: string; opcoes: readonly string[]; certo: number }>
/**
 * `REVISAR[r]` do protótipo: o título, o pedido (`perg1`, se houver), as linhas, a errada, a fala
 * de cada linha (`porqueLinhas`), a pergunta da correção, o cartão certo e os três cartões (texto
 * e porquê; o do certo fica vazio: a fala dele é a festa).
 */
type Revisar = Readonly<{
  titulo: string
  pedido?: string
  linhas: readonly string[]
  errada: number
  falasLinhas: readonly string[]
  pergunta: string
  certo: number
  cartoes: readonly (readonly [texto: string, porque: string])[]
}>
type Passo = Readonly<{ prever: Prever; revisar: Revisar }>

/** O momento do Inventor como o Arquiteto o conhecia: o "No vídeo:" e o caso do momento 1 de antes (`antes-do-inventor.ts`). */
function doInventor(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  if (!momento) throw new Error(`Momento do Inventor ausente: aula ${aula}, momento ${m}.`)
  return comoAntesDoInventor(momento, aula, m)
}

/** O objeto sem o `porque` do Inventor. */
const semPorque = (obj: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(obj).filter(([chave]) => chave !== 'porque'))

/** O momento do Inventor sem o porquê, com o tema do Arquiteto, a previsão e a revisão. */
function arquiteto(base: AulaFaiscaMomento, tema: string, passo: Passo): AulaFaiscaMomento {
  const { prever, revisar } = passo
  const explanation = (base.solution as Readonly<{ explanation: string }>).explanation
  return {
    ...base,
    config: {
      ...semPorque(base.config),
      tema,
      previsao: { pergunta: prever.pergunta, opcoes: prever.opcoes },
      revisao: {
        titulo: revisar.titulo,
        ...(revisar.pedido ? { pedido: revisar.pedido } : {}),
        linhas: revisar.linhas,
        pergunta: revisar.pergunta,
        itens: revisar.cartoes.map(([texto]) => texto),
      },
    } as unknown as FaiscaGameConfig,
    solution: {
      ...semPorque(base.solution),
      previsao: prever.certo,
      revisao: {
        errada: revisar.errada,
        falasLinhas: revisar.falasLinhas,
        certo: revisar.certo,
        falas: revisar.cartoes.map(([, porque], i) => (i === revisar.certo ? explanation : porque)),
      },
    } as unknown as FaiscaGameSolution,
  }
}

const par = (
  grupo: AulasFaiscaDoGrupo,
  aulaInventor: number,
  tema: string,
  [m1, m2]: readonly [Passo, Passo],
): readonly [AulaFaiscaMomento, AulaFaiscaMomento] => [
  arquiteto(doInventor(grupo, aulaInventor, 1), tema, m1),
  arquiteto(doInventor(grupo, aulaInventor, 2), tema, m2),
]

export const QR1_AULAS: AulasFaiscaDoGrupo = {
  // A01 · As casas do número (base I01)
  1: par(NR1_AULAS, 1, TEMA_A, [
    {
      prever: {
        pergunta: 'Com 0, 3 e 4, o maior número vai passar de 400?',
        opcoes: ['Passa de 400', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'A solução de um colega para 0, 3 e 4',
        linhas: [
          'O maior cartão, 4, vai na centena.',
          'Depois o 0 na dezena, para o número ficar redondo.',
          'O 3 fica na unidade: 403.',
          'Resposta: 403.',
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
          ['Depois o 3 na dezena, porque a dezena vale mais que a unidade.', ''],
          [
            'Depois o 0 na dezena: o zero não muda nada.',
            'Muda: 403 é menor que 430. O zero na dezena desperdiça a casa.',
          ],
          [
            'Somar 4 + 3 + 0 para conferir o total.',
            'A soma é 7 em qualquer ordem: ela não diz qual é o maior número.',
          ],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Agora o 3 vira 5. O maior número muda?',
        opcoes: ['Fica maior', 'Fica igual', 'Fica menor'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 0, 4 e 5',
        linhas: [
          'O maior cartão, 5, vai na centena.',
          'Depois o 4 na dezena.',
          'O zero não vale nada, então tanto faz: 504 ou 540.',
          'Resposta: 504.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: o 5 rende mais na centena.',
          'Esta está certa: o 4 é o maior que sobrou.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          ['O 5 deveria ir na unidade.', 'Na unidade o 5 vale só 5. Na centena vale 500.'],
          ['Não tanto faz: com o 4 na dezena e o 0 na unidade, 540 é maior que 504.', ''],
          ['O zero deveria ir na centena.', 'Zero na centena não forma número de três algarismos.'],
        ],
      },
    },
  ]),
  // A02 · A barra que se reparte (base I02)
  2: par(NR1_AULAS, 2, TEMA_A, [
    {
      prever: {
        pergunta: 'Vão sobrar mais ou menos que 6 peças?',
        opcoes: ['Mais que 6', 'Menos que 6'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para 12 peças',
        linhas: [
          'Usa a metade: 12 ÷ 2 = 6. Restam 6.',
          'Um terço das 12 peças: 12 ÷ 3 = 4.',
          'Sobram 6 − 4 = 2.',
          'Resposta: sobram 2 peças.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: metade de 12 é 6, e as outras 6 ficam.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Um terço de 12 é 4 mesmo: a linha está certa.',
            'A conta está certa, mas o terço é do que restou: 6, e não 12.',
          ],
          [
            'Somar 1/2 + 1/3 = 2/5 e tirar 2/5 das 12.',
            'Não se somam denominadores. Cada fração tem o seu inteiro.',
          ],
          ['Um terço do que restou: 6 ÷ 3 = 2. Depois sobram 4.', ''],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Agora são 24 peças, o dobro. Sobra o dobro de antes?',
        opcoes: ['Sim, o dobro', 'Não'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 24 peças',
        linhas: [
          'Metade de 24 é 12. Restam 12.',
          'Um terço do resto: 12 ÷ 3 = 4.',
          'Sobram 24 − 4 = 20.',
          'Resposta: sobram 20 peças.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: usou 12 e ficaram 12.',
          'Esta está certa: o terço é do que restou, 12.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Tirou o 4 das 24. Deve tirar do que restou: 12 − 4 = 8.', ''],
          [
            'Um terço de 24 é 8: sobram 24 − 8 = 16.',
            'O terço é do resto, 12, e não das 24. E a metade usada também sai.',
          ],
          [
            'Nada: 20 + 4 = 24, a conta fecha.',
            'Falta a metade usada: 12 + 4 + 20 = 36, mais que 24.',
          ],
        ],
      },
    },
  ]),
  // A03 · A posição no ciclo (base I09)
  3: par(NR1_AULAS, 9, TEMA_A, [
    {
      prever: {
        pergunta: 'A posição 23 cai no começo, no meio ou no fim de um bloco?',
        opcoes: ['Começo', 'Meio', 'Fim'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega para a posição 23',
        linhas: [
          'O bloco é estrela, círculo, quadrado: 3 símbolos.',
          '7 blocos de 3 chegam ao 21. De 21 a 23 sobram 2.',
          'Conto o 21 como estrela, então o 23 é quadrado.',
          'Resposta: quadrado.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: o bloco que se repete tem 3 símbolos.',
          'Esta está certa: 7 × 3 = 21, e de 21 até 23 faltam 2.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Devia contar 2 depois do 23: 24 e 25.',
            'A pergunta é a posição 23. Passar dela muda a pergunta.',
          ],
          ['O 21 fecha o 7º bloco: é quadrado. O 22 é estrela e o 23, círculo.', ''],
          [
            'Desenhar até o 9 e ver o símbolo que mais aparece.',
            'Contar o que mais aparece não diz quem está no 23. O resto por 3 diz.',
          ],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Na posição 30, o resto por 3 vai ser zero?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para a posição 30',
        linhas: [
          '30 ÷ 3 = 10 blocos, e não sobra nada.',
          'Sem sobra, o 30 abre um bloco novo: estrela.',
          'Resposta: estrela.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: 10 blocos de 3 chegam ao 30, sem sobra.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          [
            'Sem sobra, o 30 fica no meio: círculo.',
            'Meio é sobra 2, como no 23. Sobra zero não é o meio.',
          ],
          [
            'A posição 10 é estrela, então a 30 também é.',
            'Um caso não prova. E o 10 deixa sobra 1; o 30, sobra 0.',
          ],
          ['Sem sobra, o 30 fecha o 10º bloco: é o último, o quadrado.', ''],
        ],
      },
    },
  ]),
  // A04 · A tabela dos pares (base I14)
  4: par(NR2_AULAS, 14, TEMA_A, [
    {
      prever: {
        pergunta: '2 símbolos e 5 molduras: há mais de 7 pares?',
        opcoes: ['Mais de 7', 'Até 7'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para 2 símbolos e 5 molduras',
        linhas: [
          'Cada símbolo pode ir com 5 molduras.',
          'São 2 símbolos: 2 × 5 = 10 pares.',
          'Um par é proibido.',
          'Tiro 1 de cada símbolo: 10 − 2 = 8.',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: cada linha da tabela tem 5 casas.',
          'Esta está certa: 2 linhas de 5 casas dão 10 pares.',
          'Esta está certa: só a casa do cadeado é proibida.',
          '',
        ],
        pergunta: 'Como fica a linha 4 certa?',
        certo: 1,
        cartoes: [
          ['2 + 5 = 7 pares.', 'Somar conta as peças. Os pares são símbolo com moldura: 2 × 5.'],
          ['Só um par é proibido: 10 − 1 = 9.', ''],
          [
            'Fica 10: o proibido também é um par.',
            'O proibido não pode ser feito. Ele sai da conta.',
          ],
        ],
      },
    },
    {
      prever: {
        pergunta: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 4 símbolos e 4 molduras',
        linhas: [
          '4 símbolos com 4 molduras: 4 × 4 = 16 pares.',
          'O par proibido é o coração no quadrado.',
          'Tiro os pares com coração e com quadrado: 16 − 7.',
          'Resposta: 9 pares.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: a tabela 4 por 4 tem 16 casas.',
          'Esta está certa: é a casa do cadeado.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 0,
        cartoes: [
          ['Só sai o par coração no quadrado: 16 − 1 = 15.', ''],
          [
            'Devia tirar só os 4 com coração: 16 − 4 = 12.',
            'O coração em outra moldura é permitido. Só um par é proibido.',
          ],
          [
            'Devia somar as peças: 4 + 4 = 8 pares.',
            'Somar conta as peças. Os pares são as 16 casas da tabela.',
          ],
        ],
      },
    },
  ]),
  // A05 · O pior caso (base I15)
  5: par(NR2_AULAS, 15, TEMA_B, [
    {
      prever: {
        pergunta: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
        opcoes: ['Bastam', 'Precisa mais'],
        certo: 1,
      },
      revisar: {
        titulo: 'Uma solução para 4 numa caixa, com 2 caixas',
        linhas: [
          'Quero garantir 4 peças numa mesma caixa.',
          'Ponho as 4 peças na caixa 1. Pronto: tem 4.',
          'Então 4 peças bastam.',
          'Resposta: 4.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: é isso que a pergunta pede.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Faltou a caixa 2: 4 + 4 = 8 peças.',
            '8 dá 4 em cada uma. Basta uma caixa com 4: antes disso já garante.',
          ],
          [
            'Melhor dividir por igual: 4 ÷ 2 = 2 por caixa.',
            'A média não garante nada. Garantir é pensar no pior caso.',
          ],
          ['Quem garante não escolhe: no pior caso ficam 3 e 3, e só a 7ª faz 4.', ''],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Com 4 caixas, precisa de 14 peças ou mais?',
        opcoes: ['Menos de 14', '14 ou mais'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, com 4 caixas',
        linhas: [
          'Sem 4 numa caixa, cada uma tem no máximo 3.',
          '4 caixas com 3: são 12 peças sem ter 4.',
          'Testei com 12 e sempre saiu uma caixa com 4.',
          'Resposta: 12 peças garantem.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: com 3 em cada, ainda não há 4 juntas.',
          'Esta está certa: esse é o pior caso, 12 peças espalhadas.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'Precisava testar mais vezes com 12.',
            'Testar mais não basta: 3, 3, 3 e 3 já mostra que 12 não garante.',
          ],
          ['Os testes não garantem: 3 em cada caixa usa 12 sem ter 4. Só 13 garante.', ''],
          [
            'Com 12 a média é 3, então falta 1 em cada: 16.',
            'Basta uma caixa com 4, não todas. 16 é mais do que precisa.',
          ],
        ],
      },
    },
  ]),
  // A06 · Os sinais que coincidem (base I07)
  6: par(N1_AULAS, 7, TEMA_B, [
    {
      prever: {
        pergunta:
          'Um sinal toca a cada 12 s e o outro a cada 18 s. Coincidem de novo antes de 1 minuto?',
        opcoes: ['Antes', 'Depois'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para sinais de 12 e 18 s',
        linhas: [
          'A toca aos 12, 24, 36, 48 segundos…',
          'B toca aos 18, 36, 54 segundos…',
          'Tocam juntos em 12 × 18 = 216 segundos.',
          'Resposta: 216 s.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são os múltiplos de 12.',
          'Esta está certa: são os múltiplos de 18.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 0,
        cartoes: [
          ['O primeiro número nas duas listas é 36: tocam juntos aos 36 s.', ''],
          [
            '6 divide 12 e 18: tocam juntos aos 6 s.',
            'Aos 6 s nenhum sinal toca. 6 divide os dois; o encontro é múltiplo.',
          ],
          ['Somar: 12 + 18 = 30 s.', '30 não está na lista de A: 12, 24, 36.'],
        ],
      },
    },
    {
      prever: {
        pergunta: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
        opcoes: ['Antes', 'Só em 16 × 24'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 16 e 24 s',
        linhas: [
          'A toca de 16 em 16 s; B, de 24 em 24 s.',
          '24 é múltiplo de 16, então aos 24 s tocam juntos.',
          'Confere: B toca aos 24 s.',
          'Resposta: 24 s.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados do problema.',
          '',
          'Esta confere só o B. O erro começou antes: procure.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'Nada: 24 é o maior dos dois, então é o encontro.',
            'Ser o maior não basta: A toca aos 16, 32, 48. Não toca aos 24.',
          ],
          ['Devia ser 16 × 24 = 384 s.', 'Aos 384 também tocam juntos, mas antes já coincidiram.'],
          ['24 não é múltiplo de 16: A toca aos 16, 32, 48. O 1º encontro é 48.', ''],
        ],
      },
    },
  ]),
  // A07 · O que sobra (base I05)
  7: par(N1_AULAS, 5, TEMA_B, [
    {
      prever: {
        pergunta: '16 em grupos de 3: vai sobrar alguma peça?',
        opcoes: ['Sobra', 'Não sobra'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para 16 dividido por 3',
        linhas: [
          'Faço grupos de 3 com as 16 peças.',
          'Fecho 4 grupos: 4 × 3 = 12, e sobram 4.',
          'Então 16 = 3 × 4 + 4.',
          'Resposta: resto 4.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: dividir por 3 é fazer grupos de 3.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 1,
        cartoes: [
          [
            '4 grupos e sobram 4: o resto pode ser 4.',
            'Com 4 sobrando ainda cabe um grupo de 3. O resto é menor que 3.',
          ],
          ['Com 4 sobrando cabe mais um grupo: 5 grupos, e sobra 1.', ''],
          ['Fecho 6 grupos: 6 × 3 = 18.', '18 passa de 16: não há peças para o 6º grupo.'],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
        opcoes: ['Sempre o mesmo', 'Depende do número'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução: resto 2 por 5',
        linhas: [
          'O número deixa resto 2 por 5.',
          'Só o resto importa: 3 × 2 + 1 = 7.',
          'Então o triplo mais 1 deixa resto 7.',
          'Resposta: resto 7.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é o dado do problema.',
          'Esta está certa: o triplo mais 1 do resto dá 7.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 2,
        cartoes: [
          [
            'Testei 7 e 12, e deu 2 nos dois: isso basta.',
            'Dois testes não provam para todos. A conta com o resto prova.',
          ],
          ['O resto é 7 − 2 = 5.', 'O resto por 5 vai de 0 a 4. 5 é uma volta inteira.'],
          ['Resto por 5 vai de 0 a 4: 7 = 5 + 2, então o resto é 2.', ''],
        ],
      },
    },
  ]),
  // A08 · Pares e o que sobra (base I06)
  8: par(N1_AULAS, 6, TEMA_B, [
    {
      prever: {
        pergunta: 'Três ímpares podem somar um número par?',
        opcoes: ['Pode', 'Não pode'],
        certo: 1,
      },
      revisar: {
        titulo: 'A solução de um colega: três ímpares',
        linhas: [
          'Todo ímpar é pares de bolinhas e 1 sozinha.',
          'Dois ímpares: as 2 sozinhas formam um par.',
          'O terceiro ímpar junta a sua sozinha a outra: par.',
          'Resposta: três ímpares podem somar par.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é isso que faz o número ser ímpar.',
          'Esta está certa: 3 + 5 = 8, par.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 2,
        cartoes: [
          [
            'Testei 3 + 5 + 7 = 15: deu ímpar, então nunca dá par.',
            'Um teste não prova para todos. A bolinha sozinha explica.',
          ],
          ['O terceiro é par, então a soma fica par.', 'Os três são ímpares. Nenhum deles é par.'],
          ['A sozinha do terceiro não tem com quem formar par: a soma é ímpar.', ''],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Dá para cobrir o tabuleiro 5×5 com dominós?',
        opcoes: ['Dá', 'Não dá'],
        certo: 1,
      },
      revisar: {
        titulo: 'Outra solução: o tabuleiro 5×5',
        linhas: [
          'O tabuleiro 5×5 tem 25 casas.',
          'Cada dominó cobre 2 casas.',
          '12 dominós cobrem 24 casas, e sobra 1.',
          'Essa casa eu cubro com mais um dominó: dá!',
        ],
        errada: 3,
        falasLinhas: [
          'Esta está certa: 5 × 5 = 25.',
          'Esta está certa: o dominó é 1×2.',
          'Esta está certa: 12 × 2 = 24, e 25 − 24 = 1.',
          '',
        ],
        pergunta: 'O que está errado na linha 4?',
        certo: 0,
        cartoes: [
          ['Um dominó cobre 2 casas, e só sobra 1. 25 é ímpar: nunca dá.', ''],
          [
            'Tentei e não consegui, então não dá.',
            'Não conseguir não prova. A conta das casas prova.',
          ],
          [
            'Dá, se o dominó ficar meio para fora.',
            'Sem sair do tabuleiro: cada dominó cobre 2 casas dentro dele.',
          ],
        ],
      },
    },
  ]),
  // A09 · Duas barras (base I08)
  9: par(N1_AULAS, 8, TEMA_C, [
    {
      prever: {
        pergunta: 'Soma 7, diferença 3. O maior passa da metade de 7?',
        opcoes: ['Passa', 'Não passa'],
        certo: 0,
      },
      revisar: {
        titulo: 'Uma solução para soma 7 e diferença 3',
        linhas: [
          'O maior é o menor mais o pedaço 3.',
          'Tiro o pedaço: 7 − 3 = 4. O maior é 4.',
          'O menor é 4 − 3 = 1.',
          'Resposta: o maior é 4.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: a diferença 3 é o pedaço a mais do maior.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 2,
        cartoes: [
          ['Tiro o pedaço: 7 + 3 = 10.', 'Tirar o pedaço é menos, não mais: 7 − 3.'],
          ['O maior é 7, que é o total.', '7 é a soma dos dois juntos, não um número só.'],
          ['7 − 3 = 4 são as duas barras iguais: o menor é 4 ÷ 2 = 2.', ''],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Diferença 0: os dois números são iguais?',
        opcoes: ['Iguais', 'Diferentes'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para soma 8 e diferença 0',
        linhas: [
          'Os dois somam 8 e a diferença é 0.',
          'Testo 8 e 0: 8 + 0 = 8.',
          'A soma confere, então o maior é 8.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: são as duas condições.',
          'Esta está certa: 8 + 0 dá 8 mesmo. Confira a próxima.',
          '',
        ],
        pergunta: 'O que está errado na linha 3?',
        certo: 1,
        cartoes: [
          [
            'O maior é sempre a metade da soma: 4.',
            'Só com diferença 0. Com soma 7 e diferença 3, deu 5.',
          ],
          ['Falta a diferença: 8 − 0 = 8, e não 0. Com diferença 0 são iguais: 4 e 4.', ''],
          ['Devia testar 7 e 1: 7 + 1 = 8.', '7 − 1 = 6, não 0. Teste as duas condições.'],
        ],
      },
    },
  ]),
  // A11 · Por cento de quê? (base I03)
  11: par(NR1_AULAS, 3, TEMA_C, [
    {
      prever: {
        pergunta: 'Aumenta 20% e depois diminui 25%. Volta a 200?',
        opcoes: ['Volta a 200', 'Fica acima', 'Fica abaixo'],
        certo: 2,
      },
      revisar: {
        titulo: 'Uma solução para 200, +20% e −25%',
        linhas: [
          '20% de 200 é 40: 200 + 40 = 240.',
          'Tira 25% de 200: 25% de 200 é 50.',
          '240 − 50 = 190.',
          'Resposta: 190.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: 20% são 2 colunas de 20.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 2 certa?',
        certo: 0,
        cartoes: [
          ['Os 25% são do novo valor: 25% de 240 é 60.', ''],
          [
            'Juntar as taxas: 20% − 25% = −5% de 200.',
            'Não se juntam taxas: cada uma tem a sua base, 200 e depois 240.',
          ],
          ['25% de 240 é 24.', '24 é 10% de 240. 25% é um quarto: 240 ÷ 4.'],
        ],
      },
    },
    {
      prever: {
        pergunta: 'Com 400, o dobro de 200, o resultado é o dobro de 180?',
        opcoes: ['Sim', 'Não'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 400',
        linhas: [
          'Começa com 400; sobe 20% e depois desce 25%.',
          'As taxas se juntam: +20% − 25% = −5%.',
          '5% de 400 é 20: 400 − 20 = 380.',
          'Resposta: 380.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: são os dados, nessa ordem.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 2,
        cartoes: [
          [
            'A conta certa é +20% + 25% = 45%.',
            'Somar taxas não serve: a 2ª taxa é de outra base.',
          ],
          [
            'Juntar está certo, mas 5% de 400 é 40.',
            '5% de 400 é 20 mesmo. O erro é juntar taxas de bases diferentes.',
          ],
          ['Não se juntam: os 25% são de 480, o valor depois do aumento.', ''],
        ],
      },
    },
  ]),
  // A12 · A escala do mapa (base I04)
  12: par(NR1_AULAS, 4, TEMA_C, [
    {
      prever: {
        pergunta: '3 cm no mapa: na rua dá mais ou menos que 100 m?',
        opcoes: ['Mais de 100 m', 'Menos de 100 m'],
        certo: 1,
      },
      revisar: {
        titulo: 'Uma solução para 3 cm em 1 : 2000',
        linhas: [
          'Na escala 1 : 2000, 1 cm vale 2000 cm.',
          '3 cm valem 3 × 2000 = 6000 cm.',
          '1 m tem 1000 cm: 6000 ÷ 1000 = 6 m.',
          'Resposta: 6 m.',
        ],
        errada: 2,
        falasLinhas: [
          'Esta está certa: é o que a escala diz.',
          'Esta está certa: cada um dos 3 cm vale 2000 cm.',
          '',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'Como fica a linha 3 certa?',
        certo: 1,
        cartoes: [
          [
            'Tirar um zero: 6000 cm = 600 m.',
            'Tirar um zero divide por 10. Para metros, divida por 100.',
          ],
          ['1 m tem 100 cm: 6000 ÷ 100 = 60 m.', ''],
          ['Deixar em cm: a resposta é 6000.', '6000 está em centímetros. A pergunta pede metros.'],
        ],
      },
    },
    {
      prever: {
        pergunta: 'A escala passou para 1 : 4000. E a distância de verdade?',
        opcoes: ['Dobra', 'Fica igual', 'Cai pela metade'],
        certo: 0,
      },
      revisar: {
        titulo: 'Outra solução, para 1 : 4000',
        linhas: [
          'Com 1 : 2000, os 3 cm deram 60 m.',
          'A escala dobrou, então a distância cai pela metade.',
          '60 ÷ 2 = 30 m.',
          'Resposta: 30 m.',
        ],
        errada: 1,
        falasLinhas: [
          'Esta está certa: foi o caso de antes.',
          '',
          'Esta só repete o erro de antes. Procure onde ele começou.',
          'A resposta vem do erro de antes. Procure onde ele começou.',
        ],
        pergunta: 'O que está errado na linha 2?',
        certo: 0,
        cartoes: [
          ['Cada cm passou a valer 4000 cm, o dobro: a distância dobra, 120 m.', ''],
          [
            'A distância fica igual: o segmento ainda tem 3 cm.',
            'O segmento é o mesmo, mas cada cm agora vale mais.',
          ],
          [
            'Somar as escalas: 2000 + 4000 = 6000 cm, 60 m.',
            'Não se somam escalas: são 3 cm de 4000 cm cada.',
          ],
        ],
      },
    },
  ]),
}
