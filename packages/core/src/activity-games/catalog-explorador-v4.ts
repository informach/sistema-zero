import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { rodadaDoAno, textos } from './explorador/ano-rodadas'
import { EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Avançado, acampamento 4 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Jogos V13–V16 (“Garantir e operar”), como nos protótipos do canvas: R1 o objeto, R2 o desenho,
 * R3 o cartão A–E com o brinquedo para testar. As falas, as dicas, os porquês e a posição do
 * porquê certo são os dos protótipos revisados; onde o protótipo e a spec divergem, vale o
 * protótipo.
 */
const round = (
  prompt: string,
  /** A dica; com mais de uma parte na rodada, uma lista: a da primeira, a da segunda… */
  hint: string | readonly string[],
  config: FaiscaGameConfig,
  solution: FaiscaGameSolution,
): FaiscaCatalogRound => ({
  prompt,
  hints: typeof hint === 'string' ? [hint] : hint,
  config,
  solution,
})

/** Uma rodada com o quadro do conteúdo do ano, dentro de um jogo de 1 a 18. */
const doAno = (
  prompt: string,
  hint: string | readonly string[],
  { config, solution }: ReturnType<typeof rodadaDoAno>,
) => round(prompt, hint, config, solution)

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** O que vem da trilha pública: título, habilidade, acampamento e o texto para a família. */
const stop = (number: number, slug: string) => {
  const item = EXPLORADOR_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return {
    number,
    slug,
    title: item.title,
    skill: item.skill,
    island: item.island as 4,
    home: item.home,
  }
}

export const EXPLORADOR_V4_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  // ── V13 O pior caso das caixas ──
  {
    ...stop(13, 'o-pior-caso-das-caixas'),
    rounds: [
      round(
        'A Debinha quer 3 numa caixa. O Dedé diz: com 10 bolinhas, sempre uma caixa fica com 3. Vale sempre?',
        ['Ponha 2 em cada caixa.', 'Com 2 em cada caixa, quantas bolinhas cabem? E a próxima?'],
        {
          mechanic: 'piorcaso',
          stage: 'objeto',
          caixas: 5,
          quer: 3,
          placa: {
            quem: 'dede',
            texto: 'com 10 bolinhas, sempre fica uma caixa com 3.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
          porque: {
            pergunta: 'Por que 11 garante?',
            itens: [
              'Porque 11 é ímpar',
              'Com 2 em cada cabem só 10',
              'Porque eu pus mal a bolinha',
            ],
          },
        },
        {
          mechanic: 'piorcaso',
          agree: 'Será? Espalhe 10 sem deixar 3 numa caixa.',
          porque: {
            certo: 1,
            falas: [
              'Com 13 caixas, 11 não garantiria. Conte o pior caso.',
              'Cinco caixas com 2 são 10. A 11ª faz 3 em alguma!',
              'Ponha onde quiser: qualquer caixa fica com 3.',
            ],
          },
          explanation: 'Cinco caixas com 2 são 10. A 11ª faz 3 em alguma!',
        },
      ),
      round(
        'Seis caixas. Para garantir 4 numa mesma caixa, quantas bolinhas? Toque em Encher o pior caso.',
        'Encha cada caixa com uma a menos do que você quer.',
        {
          mechanic: 'piorcaso',
          stage: 'desenho',
          caixas: 3,
          quer: 6,
          primeira: {
            caixas: 6,
            quer: 4,
            options: [19, 18, 24, 10],
            erros: [
              {
                value: 18,
                text: 'Com 18 ainda dá para ter 3 em cada. Falta uma.',
                marca: 'pisca',
              },
              {
                value: 24,
                text: '24 seria 4 em cada caixa. Para garantir basta uma caixa.',
                marca: 'fantasma',
              },
              { value: 10, text: 'Somou 6 e 4.' },
            ],
          },
          options: [16, 15, 18, 9],
        },
        {
          mechanic: 'piorcaso',
          resposta: 16,
          whys: [
            { value: 15, text: 'Com 15 ainda dá 5 em cada.', marca: 'pisca' },
            { value: 18, text: '18 seria 6 em cada.', marca: 'fantasma' },
            { value: 9, text: 'Somou 3 e 6.' },
          ],
          explanation: 'Três caixas com 5 são 15. Mais uma: 16. É sempre o pior caso mais um!',
        },
      ),
      round(
        'Em 2 caixas, quantas bolinhas, no mínimo, garantem 5 numa mesma caixa?',
        'Espalhe 4 em cada caixa. Depois, mais uma.',
        {
          mechanic: 'piorcaso',
          stage: 'brinquedo',
          caixas: 2,
          quer: 5,
          card: {
            options: numbers(10, 9, 8, 5, 7),
            toyPrompt:
              'Faça o Azar: toque nas caixas e espalhe as bolinhas. Quando uma caixa fica com 5?',
          },
        },
        {
          mechanic: 'piorcaso',
          explanation: 'Isso! 4 e 4 é o pior caso. A 9ª faz 5.',
          card: {
            answer: 1,
            reasons: [
              'Dez garante, mas dá com menos. A pergunta é o mínimo.',
              '',
              'Com 8 dá 4 e 4: nenhuma tem 5.',
              'Com 5 dá 3 e 2.',
              'Com 7 dá 4 e 3.',
            ],
          },
        },
      ),
    ],
  },
  // ── V14 Pistas que se provam ──
  {
    ...stop(14, 'pistas-que-se-provam'),
    rounds: [
      round(
        'No quintal há 5 animais e 14 patas. Toque para trocar galinha e cachorro. Quantos cachorros?',
        [
          'Comece com todas galinhas: 10 patas.',
          'Troque uma galinha por um cachorro. O que muda nas patas?',
        ],
        {
          mechanic: 'provar',
          stage: 'objeto',
          animais: 5,
          patas: 14,
          porque: {
            pergunta: 'Por que só 2 cachorros dá 14?',
            itens: ['Porque achei primeiro', 'Porque 14 é par', 'Cada cachorro a mais põe 2 patas'],
          },
        },
        {
          mechanic: 'provar',
          porque: {
            certo: 2,
            falas: [
              'Achar primeiro não prova. A tabela prova.',
              'Todas as linhas dão número par. Só uma dá 14.',
              '10, 12, 14, 16…: de 2 em 2. Só 2 cachorros dá 14.',
            ],
          },
          explanation: '10, 12, 14, 16…: de 2 em 2. Só 2 cachorros dá 14.',
        },
      ),
      round(
        'A Debinha diz: todo cartão triangular é listrado. Vale sempre?',
        [
          'Só os triângulos podem derrubar a frase.',
          'Quantos cartões bastam para a frase deixar de valer?',
        ],
        {
          mechanic: 'provar',
          stage: 'desenho',
          placa: {
            quem: 'debinha',
            texto: 'todo cartão triangular é listrado.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
          regra: { forma: 'triangulo', listrado: true },
          cartoes: [
            { forma: 'circulo', listrado: true },
            { forma: 'triangulo', listrado: true },
            { forma: 'circulo', listrado: false },
            { forma: 'triangulo', listrado: true },
            { forma: 'circulo', listrado: true },
            { forma: 'triangulo', listrado: true },
            { forma: 'triangulo', listrado: false },
            { forma: 'circulo', listrado: false },
          ],
          porque: {
            pergunta: 'O que mostra que a Debinha errou?',
            itens: [
              'Precisa que nenhum triângulo seja listrado',
              'Um triângulo liso já basta',
              'Um círculo listrado',
            ],
          },
        },
        {
          mechanic: 'provar',
          agree: 'Será? Vire os cartões e procure.',
          porque: {
            certo: 1,
            falas: [
              'Não precisa: um só já derruba o “todo”.',
              'Um caso derruba o “todo”. Não precisa que todos sejam lisos!',
              'A frase fala de triângulos. Círculo não importa.',
            ],
          },
          explanation: 'Um caso derruba o “todo”. Não precisa que todos sejam lisos!',
        },
      ),
      doAno(
        'O Dedé somou dois números ímpares. Como é o resultado?',
        'Teste com números pequenos: 1 mais 1, 3 mais 1, 3 mais 5.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('3 + 5', '7 + 1', '9 + 3', '1 + 1'),
            destinos: textos('par', 'ímpar'),
          },
          'Isso! Cada ímpar tem um que sobra dos pares. Juntando os dois que sobram, forma mais um par.',
          {
            certo: [0, 0, 0, 0],
            porItem: [
              '3 mais 5 são 8. Dá para formar pares sem sobrar?',
              '7 mais 1 são 8. Dá para formar pares sem sobrar?',
              '9 mais 3 são 12. Dá para formar pares sem sobrar?',
              '1 mais 1 são 2. É um par.',
            ],
            cartao: {
              brinquedo: 'Faça cada conta e leve para par ou para ímpar.',
              opcoes: [
                ['sempre ímpar', '3 mais 5 são 8. O 8 é par.'],
                [
                  'às vezes par, às vezes ímpar',
                  'Procure uma soma de dois ímpares que dê ímpar. Achou?',
                ],
                ['sempre maior que 10', '1 mais 1 são 2.'],
                ['sempre par', ''],
                ['sempre 8', '9 mais 3 são 12.'],
              ],
            },
          },
        ),
      ),
    ],
  },
  // ── V15 O resto que não pode ──
  {
    ...stop(15, 'o-resto-que-nao-pode'),
    rounds: [
      round(
        'São 15 balas em pratinhos de 3. O Dedé diz: 4 pratos de 3 e sobram 3. Pronto, terminei. Está certo?',
        [
          'As balas soltas dão para mais um prato?',
          'Cada prato leva 3. O que dá para fazer com 3 soltas?',
        ],
        {
          mechanic: 'resto',
          stage: 'objeto',
          grupo: 3,
          total: 15,
          placa: {
            quem: 'dede',
            texto: '4 pratos de 3 e sobram 3. Pronto, terminei.',
          },
          opcoes: [
            { pratos: 5, sobram: 0 },
            { pratos: 4, sobram: 3 },
            { pratos: 5, sobram: 3 },
            { pratos: 3, sobram: 6 },
          ],
          porque: {
            pergunta: 'Por que não podiam sobrar 3?',
            itens: [
              'Com 3 soltas dá mais um prato',
              'Porque 3 é pouco',
              'Porque o Dedé contou errado',
            ],
          },
        },
        {
          mechanic: 'resto',
          agree: 'Será? Olhe as 3 que sobraram.',
          resposta: 0,
          whys: [
            {
              value: 1,
              text: 'Essa é a conta do Dedé. As 3 soltas já viraram um prato.',
              marca: 'prato',
            },
            {
              value: 2,
              text: 'Olhe: depois do 5º prato, não sobrou nenhuma bala.',
              marca: 'prato',
            },
            { value: 3, text: '6 soltas fazem mais 2 pratos.', marca: 'prato' },
          ],
          porque: {
            certo: 0,
            falas: [
              'Sobrou um prato inteiro! 5 pratos e nada sobra.',
              'Com grupos de 10, sobrar 3 pode.',
              'Ele contou certo. Faltou fazer mais um prato.',
            ],
          },
          explanation: 'Sobrou um prato inteiro! 5 pratos e nada sobra.',
        },
      ),
      round(
        'Grupos de 5. Mude o total de balas e guarde o resto. Quais restos podem sobrar?',
        ['Mude o total de um em um e veja as soltas.', 'Junte 5 balas soltas. O que elas formam?'],
        {
          mechanic: 'resto',
          stage: 'desenho',
          grupo: 5,
          min: 10,
          max: 24,
          inicio: 12,
          porque: {
            pergunta: 'Por que nunca sobra 5?',
            itens: [
              'Porque 5 é ímpar',
              'Porque não testei bastante',
              'Com 5 soltas dá mais um grupo',
            ],
          },
        },
        {
          mechanic: 'resto',
          porque: {
            certo: 2,
            falas: [
              'Com grupos de 4 também nunca sobra 4, e 4 é par.',
              'Teste o quanto quiser: com 5 soltas sempre sai mais um grupo.',
              'Restos 0, 1, 2, 3 e 4. O 5 vira grupo: nunca sobra!',
            ],
          },
          explanation: 'Restos 0, 1, 2, 3 e 4. O 5 vira grupo: nunca sobra!',
        },
      ),
      round(
        'Repartindo balas em grupos de 6, qual destes restos pode sobrar?',
        'Toque em cada resto e veja se faz um grupo de 6.',
        {
          mechanic: 'resto',
          stage: 'brinquedo',
          grupo: 6,
          card: {
            options: numbers(6, 7, 5, 8, 12),
            toyPrompt: 'Toque num resto. As soltas vão tentar fazer um grupo de 6.',
          },
        },
        {
          mechanic: 'resto',
          explanation: 'Isso! 5 é menor que 6: esse resto pode sobrar.',
          card: {
            answer: 2,
            reasons: [
              'Com 6 soltas dá mais um grupo.',
              '7 soltas dão mais um grupo e sobra 1.',
              '',
              '8 soltas dão mais um grupo e sobram 2.',
              '12 são dois grupos inteiros.',
            ],
          },
        },
      ),
    ],
  },
  // ── V16 Unidade grande, número pequeno ──
  {
    ...stop(16, 'unidade-grande-numero-pequeno'),
    rounds: [
      round(
        'Meça a fita: toque em Medir com pequenos e em Medir com grandes.',
        [
          'Ponha um bloco grande sobre os pequenos.',
          'Veja quantos pequenos cabem em um grande. Depois conte para todos os grandes.',
        ],
        {
          mechanic: 'unidade',
          stage: 'objeto',
          pequenos: 12,
          razao: 2,
          primeira: {
            options: [2, 6, 12, 18],
            erros: [
              { value: 6, text: '6 são os grandes da fita.', marca: 'grandes' },
              { value: 12, text: '12 são os pequenos da fita.', marca: 'pequenos' },
              { value: 18, text: 'Somou 12 e 6.', marca: 'ambos' },
            ],
          },
          longe: 10,
          options: [20, 10, 5, 12],
        },
        {
          mechanic: 'unidade',
          resposta: 20,
          whys: [
            { value: 10, text: 'Com bloco pequeno o número fica maior.' },
            { value: 5, text: '5 seria com um bloco maior ainda.' },
            { value: 12, text: 'Essa é a outra fita.' },
          ],
          explanation: '1 grande = 2 pequenos. 10 grandes = 20 pequenos, para qualquer fita!',
        },
      ),
      round(
        'A jarra A leva 8 copinhos. A jarra B leva 5 canecas de 3 copinhos. A Debinha diz: a B é maior. Está certo?',
        [
          'Para comparar, meça as duas com o mesmo copinho.',
          'O que leva mais: a caneca ou o copinho?',
        ],
        {
          mechanic: 'unidade',
          stage: 'desenho',
          copinhos: 8,
          canecas: 5,
          porCaneca: 3,
          placa: {
            quem: 'debinha',
            texto: 'cada caneca vale 3 copinhos, então a jarra B é a maior.',
          },
          porque: {
            pergunta: 'Por que a B é maior, se levou menos medidas?',
            itens: [
              'Porque 5 é menor que 8',
              'A caneca é maior que o copinho',
              'Porque a B é mais alta',
            ],
          },
        },
        {
          mechanic: 'unidade',
          agree: 'Isso! Agora mostre: despeje as canecas em copinhos.',
          falaCerta: true,
          porque: {
            certo: 1,
            falas: [
              'É menor, mas as canecas são maiores.',
              '8 copinhos contra 15: a B é maior. Medida grande, número pequeno!',
              'Altura não basta: compare com o mesmo copinho.',
            ],
          },
          explanation: '8 copinhos contra 15: a B é maior. Medida grande, número pequeno!',
        },
      ),
      round(
        'Um pacote equilibra 6 pesos de 100 gramas. Com pesos de 200 gramas, quantos equilibram o pacote?',
        'Cada peso de 200 g vale dois de 100 g.',
        {
          mechanic: 'unidade',
          stage: 'brinquedo',
          quantos: 6,
          pesoAntes: 100,
          peso: 200,
          card: {
            options: numbers(12, 6, 3, 2, 4),
            toyPrompt: 'Ponha pesos de 200 gramas no prato até a balança ficar reta.',
          },
        },
        {
          mechanic: 'unidade',
          explanation: 'Isso! 3 pesos de 200 gramas: peso maior, número menor.',
          card: {
            answer: 2,
            reasons: [
              'Peso maior, número menor: são menos pesos.',
              'Com pesos maiores não são os mesmos 6.',
              '',
              '2 de 200 g são 400 g: faltam 200.',
              '4 de 200 g são 800 g: passou.',
            ],
          },
        },
      ),
    ],
  },
]
