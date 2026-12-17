import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Avançado, acampamento 5 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * V17 e V18 seguem os protótipos do canvas (`V17-DiasDatas`, `V18-Contorno`): as falas, as dicas,
 * os porquês e os números são os deles.
 */
const round = (
  prompt: string,
  hint: string,
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({ prompt, hints: [hint], config, solution })

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number) => {
  const item = EXPLORADOR_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_V5_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(17),
    slug: 'dias-e-datas',
    rounds: [
      round(
        'O Dedé diz: de 28 de abril a 3 de maio são 6 dias, porque são 6 datas. Vale sempre?',
        'Conte os pulos, não os quadradinhos.',
        {
          mechanic: 'diasdatas',
          stage: 'objeto',
          // Abril tem 30 dias e o dia 1 é quarta.
          partida: { month: 4, day: 28 },
          chegada: { month: 5, day: 3 },
          firstWeekday: 3,
          placa: {
            quem: 'dede',
            texto: 'de 28 de abril a 3 de maio são 6 dias, porque são 6 datas.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
          options: [5, 6, 7, 4],
          porque: {
            pergunta: 'Por que 6 datas e só 5 dias?',
            itens: [
              'Porque abril tem 31 dias',
              'O 28 é a partida: ainda não passou dia',
              'Porque maio começa no 1',
            ],
          },
        },
        {
          mechanic: 'diasdatas',
          answer: 5,
          whys: [
            { value: 6, text: 'Esse é o do Dedé: ele contou as datas.' },
            { value: 7, text: 'Passou da chegada: pare no 3.' },
            { value: 4, text: 'Faltou um pulo: do 2 para o 3.' },
          ],
          agree: 'Será? Pule de dia em dia, da partida até a chegada.',
          porque: {
            certo: 1,
            falas: [
              'Abril tem 30. Olhe o calendário.',
              'Seis datas, cinco pulos. Os dias que passam são os pulos!',
              'Todo mês começa no 1. O que conta são os pulos.',
            ],
          },
          explanation: 'Seis datas, cinco pulos: passaram 5 dias.',
        },
      ),
      round(
        'Da partida, 27 de maio, até a chegada, 4 de junho: quantos dias? Primeiro pule até o fim do mês.',
        'Primeiro até o fim de maio. Depois o resto.',
        {
          mechanic: 'diasdatas',
          stage: 'desenho',
          partida: { month: 5, day: 27 },
          chegada: { month: 6, day: 4 },
          options: [8, 9, 7, 23],
        },
        {
          mechanic: 'diasdatas',
          answer: 8,
          whys: [
            { value: 9, text: 'Contou as datas: são 9 datas e 8 pulos.' },
            { value: 7, text: 'Faltou um pulo: maio tem 31.' },
            { value: 23, text: 'Fez 27 − 4: o mês virou.' },
          ],
          explanation: '4 até o fim de maio, mais 4: 8 dias. Vale para qualquer virada de mês!',
        },
      ),
      round(
        'A festa começou dia 29 de abril e acabou dia 2 de maio. Quantos dias se passaram do começo ao fim?',
        'Pule do 29 de abril até o 2 de maio e conte os pulos.',
        {
          mechanic: 'diasdatas',
          stage: 'brinquedo',
          partida: { month: 4, day: 29 },
          chegada: { month: 5, day: 2 },
          firstWeekday: 3,
          evento: 'A festa',
          card: {
            options: numbers(4, 3, 27, 5, 31),
            toyPrompt: 'Faça o sapinho pular do 29 de abril até o 2 de maio. Conte os pulos.',
          },
        },
        {
          mechanic: 'diasdatas',
          explanation: 'Isso! Três pulos: 30, 1 e 2. Passaram 3 dias.',
          card: {
            answer: 1,
            reasons: reasons(
              '4 são as datas: 29, 30, 1 e 2. Os dias são os pulos.',
              '',
              'Fez 29 − 2: o mês virou.',
              'São só 3 pulos: 30, 1 e 2.',
              '31 é quanto tem um mês grande.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(18),
    slug: 'ninguem-tem-contorno-menor',
    rounds: [
      round(
        'A Debinha achou o 3 por 6, de contorno 18, e diz que é o menor. Prove: ache todos os retângulos com 18 quadradinhos.',
        'Comece com largura 1.',
        {
          mechanic: 'perimetro',
          stage: 'objeto',
          area: 18,
          aviso: {
            quem: 'debinha',
            texto:
              'A Debinha achou o 3 por 6, de contorno 18, e diz que é o menor. Prove: ache todos.',
          },
          porque: {
            pergunta: 'Como saber que 18 é o menor?',
            itens: [
              'Achar um com 18 já prova',
              'Porque 18 é par',
              'Testei todas as larguras até 3',
            ],
          },
        },
        {
          mechanic: 'perimetro',
          answer: 18,
          porque: {
            certo: 2,
            falas: [
              'Achar um não prova. Precisa ver todos.',
              'Ser par não prova. A lista completa prova.',
              'Contornos 38, 22 e 18. Testou todos: o 3 por 6 é o menor!',
            ],
          },
          explanation: '1 por 18, 2 por 9 e 3 por 6: o menor contorno é 18.',
        },
      ),
      round(
        'O retângulo 3 por 4 tem contorno 14. O Dedé diz: tirar um quadradinho sempre diminui o contorno. Vale sempre?',
        'Experimente tirar o quadradinho de um canto.',
        {
          mechanic: 'perimetro',
          stage: 'desenho',
          grade: { w: 3, h: 4 },
          placa: {
            quem: 'dede',
            texto: 'tirar um quadradinho sempre diminui o contorno.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
          porque: {
            pergunta: 'Por que o contorno não mudou?',
            itens: [
              'Porque o quadradinho era pequeno',
              'Saíram 2 palitos e entraram 2',
              'Porque eu tirei errado',
            ],
          },
        },
        {
          mechanic: 'perimetro',
          agree: 'Será? Tire um quadradinho do canto.',
          porque: {
            certo: 1,
            falas: [
              'Todos são do mesmo tamanho. Conte os palitos.',
              "No canto saem dois palitos e entram dois. Um caso derruba o 'sempre'!",
              'Tirou certo: é assim que o canto funciona.',
            ],
          },
          explanation: 'No canto saem dois palitos e entram dois: o contorno fica 14.',
        },
      ),
      round(
        'Com 12 quadradinhos, quantos retângulos diferentes dá para montar? O deitado e o em pé contam como um.',
        'Tente larguras 1, 2, 3… O deitado conta como o em pé.',
        {
          mechanic: 'perimetro',
          stage: 'brinquedo',
          area: 12,
          card: {
            options: numbers(6, 12, 3, 2, 4),
            toyPrompt: 'Mude a largura e guarde no álbum cada retângulo de 12 quadradinhos.',
          },
        },
        {
          mechanic: 'perimetro',
          explanation: 'Isso! 1 por 12, 2 por 6 e 3 por 4: são 3.',
          card: {
            answer: 2,
            reasons: reasons(
              'Contou deitado e em pé como diferentes.',
              '12 são os quadradinhos.',
              '',
              'Faltou um: 1 por 12, 2 por 6 e 3 por 4.',
              'Com largura 5 sobra quadradinho: não fecha.',
            ),
          },
        },
      ),
    ],
  },
]
