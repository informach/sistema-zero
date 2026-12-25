import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import { EXPLORADOR_AVANCADO_STOPS } from './explorador-avancado'
import type { FaiscaCardOption, FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Catálogo editorial do Explorador · Avançado, acampamento 1 (com as soluções). Uso exclusivo do
 * gerador de manifesto, dos testes e da prévia local: nunca importe em código do navegador.
 *
 * Os números, as falas, as dicas, os porquês e os cartões de razão vêm dos protótipos do canvas
 * (`V01`…`V04`): o `prompt` é a fala do Zappy na rodada, a dica é a do protótipo e, no cartão, a
 * pergunta, o convite do brinquedo e os porquês de cada alternativa. A posição do porquê certo
 * é a do protótipo (ela varia de propósito).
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

const numbers = (...values: number[]): FaiscaCardOption[] =>
  values.map((value) => ({ kind: 'numero', value }))

/** Uma caixa de cubinhos do cartão: largura × fundo × camadas. */
const caixa = (w: number, d: number, h: number): FaiscaCardOption => ({ kind: 'caixa', w, d, h })

/** Porquês das alternativas erradas, na ordem A–E; a certa fica vazia. */
const reasons = (...items: string[]) => items

const stop = (number: number) => {
  const item = EXPLORADOR_AVANCADO_STOPS.find((entry) => entry.number === number)
  if (!item?.skill || !item.home) throw new Error(`Parada ausente: ${number}`)
  return { number, title: item.title, skill: item.skill, island: item.island, home: item.home }
}

export const EXPLORADOR_V1_ACTIVITIES: readonly FaiscaCatalogActivity[] = [
  {
    ...stop(1),
    slug: 'nenhum-numero-fica-de-fora',
    rounds: [
      round(
        'Forme todos os números de três algarismos, sem repetir carta. Guarde cada um no álbum.',
        [
          'Ponha o 5 na frente e ache os dois números. Depois o 6.',
          'O zero pode ir na frente? Conte os jeitos para cada carta da frente.',
        ],
        {
          mechanic: 'naofalta',
          stage: 'objeto',
          digits: [0, 5, 6],
          porque: {
            pergunta: 'Por que não falta nenhum?',
            itens: [
              'Porque eu tentei muitas vezes',
              'Na frente só 5 ou 6; depois, dois jeitos cada',
              'Porque são três cartas',
            ],
          },
        },
        {
          mechanic: 'naofalta',
          explanation: 'Dois galhos, dois números em cada: 4. Não falta nenhum!',
          porque: {
            certo: 1,
            falas: [
              'Tentar muito não garante. A árvore garante: cada galho está cheio.',
              'Dois galhos, dois números em cada: 4. Não falta nenhum!',
              'Com 1, 5 e 6 seriam 6 números. Com o zero, ele não vai na frente.',
            ],
          },
        },
      ),
      round(
        'O 1 099 ganha mais 1. O Dedé diz: somar 1 sempre muda só o algarismo das unidades. Vale sempre?',
        [
          'Dez pontos não cabem nas unidades. E dez barras?',
          'Olhe as casas que estavam com 9 antes de somar 1.',
        ],
        {
          mechanic: 'naofalta',
          stage: 'desenho',
          numero: 1099,
          placa: {
            quem: 'dede',
            texto: 'somar 1 sempre muda só o algarismo das unidades.',
            sim: 'Vale sempre',
            nao: 'Não vale',
          },
          options: [1090, 1100, 1000, 10910],
          porque: {
            pergunta: 'Quando muda mais de um algarismo?',
            itens: [
              'Sempre que soma 1',
              'Quando o número é grande',
              'Quando a casa chega a 10 e troca',
            ],
          },
        },
        {
          mechanic: 'naofalta',
          answer: 1100,
          whys: [
            { value: 1090, text: 'Faltou trocar as dez barras por um quadrado.' },
            { value: 10910, text: 'Dez pontos viram uma barra, não um algarismo a mais.' },
            { value: 1000, text: 'O cubo de mil continua; os quadrados ficaram 1.' },
          ],
          agree: 'Será? Ponha o ponto e faça as trocas.',
          explanation:
            'Dez pontos viraram uma barra, dez barras um quadrado: 1 100. Mudaram três algarismos!',
          porque: {
            certo: 2,
            falas: [
              'De 1 100 para 1 101 só muda a unidade.',
              'De 1 090 para 1 091 só muda a unidade, e é grande.',
              'Dez pontos viraram uma barra, dez barras um quadrado: 1 100. Mudaram três algarismos!',
            ],
          },
        },
      ),
      round(
        'Com as cartas 0, 3 e 4, quantos números de três algarismos, sem repetir carta, dá para formar?',
        'O zero não vai na frente. Quantos começam com 3? E com 4?',
        {
          mechanic: 'naofalta',
          stage: 'brinquedo',
          digits: [0, 3, 4],
          card: {
            options: numbers(6, 4, 3, 2, 9),
            toyPrompt: 'Toque na carta que vai na frente. Os galhos mostram os números.',
          },
        },
        {
          mechanic: 'naofalta',
          explanation: 'Isso! Dois com 3 na frente e dois com 4: são 4.',
          card: {
            answer: 1,
            reasons: reasons(
              'Seis seria sem o zero. O zero não pode ir na frente.',
              '',
              'Faltou um. Conte os que começam com 3 e os que começam com 4.',
              'Esses são só os que começam com 3.',
              'Assim repetiria carta. Cada carta vai uma vez.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(2),
    slug: 'o-colar-que-eu-invento',
    rounds: [
      round(
        'Invente o seu colar: escolha um bloco de 3 contas. Toque nas contas embaixo.',
        [
          'Toque em três contas. Use pelo menos duas cores.',
          'Até onde chegam os blocos inteiros antes do 20?',
          'Conte de 3 em 3 sem passar do 20. Quantas contas sobram?',
        ],
        {
          mechanic: 'meucolar',
          stage: 'objeto',
          paleta: ['vermelha', 'azul', 'amarela', 'verde'],
          bloco: 3,
          alvo: 20,
          porque: {
            pergunta: 'Como saber sem montar até 20?',
            itens: [
              'A 20ª é sempre a primeira',
              'Blocos de 3 até 18; sobram 2',
              'Precisa montar tudo',
            ],
          },
        },
        {
          mechanic: 'meucolar',
          explanation:
            'Seis blocos dão 18. A 20ª é a segunda do bloco. Vale para qualquer colar de 3!',
          porque: {
            certo: 1,
            falas: [
              'Com bloco de 4 ela seria a última. Depende do bloco.',
              'Seis blocos dão 18. A 20ª é a segunda do bloco. Vale para qualquer colar de 3!',
              'Não precisa: os blocos inteiros contam por você.',
            ],
          },
        },
      ),
      round(
        'A casa 21 é um quadrado. Quais outras também são? Toque nelas, até a 26. Depois, em Pronto.',
        'Do quadrado até o próximo quadrado são 3 passos.',
        {
          mechanic: 'meucolar',
          stage: 'desenho',
          padrao: ['estrela', 'bola', 'quadrado'],
          janela: [21, 26],
          mostra: 21,
          longe: 60,
          figuras: ['estrela', 'bola', 'quadrado'],
        },
        {
          mechanic: 'meucolar',
          figura: 'quadrado',
          whys: [
            { figura: 'estrela', text: '60 é 20 blocos inteiros: termina no último do bloco.' },
            { figura: 'bola', text: '60 é 20 blocos inteiros: termina no último do bloco.' },
          ],
          explanation: 'De 3 em 3 o bloco volta ao mesmo lugar: 21, 24, 27… 60 também!',
        },
      ),
      round(
        'Estrela, círculo, quadrado se repetem. A 22 é estrela. Qual destas posições também é estrela?',
        'O bloco tem 3. Da estrela do 22, conte 3 passos.',
        {
          mechanic: 'meucolar',
          stage: 'brinquedo',
          padrao: ['estrela', 'bola', 'quadrado'],
          janela: [22, 27],
          mostra: 22,
          card: {
            options: numbers(23, 24, 25, 26, 27),
            toyPrompt: 'Toque numa casa para ver a figura. Ache a estrela.',
          },
        },
        {
          mechanic: 'meucolar',
          explanation: 'Isso! Do 22 ao 25 são 3 passos: o bloco recomeça na estrela.',
          card: {
            answer: 2,
            reasons: reasons(
              'O 23 vem logo depois: é círculo.',
              'O 24 é quadrado: fecha o bloco.',
              '',
              'Do 22 ao 26 são 4 passos. O bloco tem 3.',
              'O 27 é quadrado: 24 mais 3.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(3),
    slug: 'menos-cubos-mesma-vista',
    rounds: [
      round(
        'De frente, 2 e 2. De lado, 2 e 2. O Dedé diz: com essas vistas, precisa de 8 cubos. Está certo?',
        [
          'Uma torre de 2 na frente pode esconder a casa de trás.',
          'Olhe as casas vazias da planta. Por que elas não aparecem de frente nem de lado?',
        ],
        {
          mechanic: 'menoscubos',
          stage: 'objeto',
          colunas: 2,
          max: 2,
          frente: [2, 2],
          lado: [2, 2],
          placa: {
            quem: 'dede',
            texto: 'com essas vistas, precisa de 8 cubos.',
          },
          porque: {
            pergunta: 'Por que 4 cubos bastam?',
            itens: [
              'Porque 8 dividido por 2 é 4',
              'Porque a base tem 4 casas',
              'De frente e de lado, cada torre esconde a vazia',
            ],
          },
        },
        {
          mechanic: 'menoscubos',
          minimo: 4,
          agree: 'Será? Tente montar com menos de 8.',
          explanation:
            'Duas torres em cantos opostos: de frente e de lado parecem 2 e 2. Bastam 4!',
          porque: {
            certo: 2,
            falas: [
              'Não é conta: é o que a vista esconde.',
              'Com 4 casas cheias de 2 seriam 8. A vista esconde as vazias.',
              'Duas torres em cantos opostos: de frente e de lado parecem 2 e 2. Bastam 4!',
            ],
          },
        },
      ),
      round(
        'Monte essa vista de frente com o menor número de cubos. O tracejado é o que tem que aparecer.',
        [
          'De frente, só a torre mais alta de cada coluna aparece.',
          'Olhe de frente: que torre cada coluna precisa mostrar?',
        ],
        {
          mechanic: 'menoscubos',
          stage: 'desenho',
          colunas: 3,
          max: 3,
          frente: [1, 3, 2],
          porque: {
            pergunta: 'Por que não dá com menos de 6?',
            itens: [
              'Porque a planta tem 6 casas',
              'Cada coluna precisa da torre que aparece: 1, 3 e 2',
              'Porque 6 é par',
            ],
          },
        },
        {
          mechanic: 'menoscubos',
          minimo: 6,
          explanation: '1 + 3 + 2 = 6. Qualquer construção com essa vista tem pelo menos 6!',
          porque: {
            certo: 1,
            falas: [
              'Dá para deixar casas vazias. São as torres que contam.',
              '1 + 3 + 2 = 6. Qualquer construção com essa vista tem pelo menos 6!',
              'Não tem a ver com par. Conte as torres que aparecem.',
            ],
          },
        },
      ),
      round(
        'As peças têm 3, 2, 2 e 1 cubinhos. Qual caixa elas enchem, sem sobrar nem faltar espaço?',
        'Some os cubinhos das peças. Que caixa tem esse número de lugares?',
        {
          mechanic: 'menoscubos',
          stage: 'brinquedo',
          pecas: [3, 2, 2, 1],
          caixa: { w: 2, d: 2, h: 2 },
          card: {
            options: [
              caixa(2, 2, 1),
              caixa(3, 2, 1),
              caixa(2, 2, 2),
              caixa(3, 3, 1),
              caixa(3, 2, 2),
            ],
            toyPrompt:
              'Esta é a caixa de 2 por 2, com duas camadas. Toque numa peça e depois numa camada.',
          },
        },
        {
          mechanic: 'menoscubos',
          explanation: 'Isso! 3 + 2 + 2 + 1 = 8, e a caixa de 2 por 2 por 2 tem 8 lugares.',
          card: {
            answer: 2,
            reasons: reasons(
              'Cabem 4: as peças têm 8 cubinhos.',
              'Cabem 6: sobrariam 2 cubinhos.',
              '',
              'Cabem 9: faltaria 1 cubinho.',
              'Cabem 12: sobraria espaço.',
            ),
          },
        },
      ),
    ],
  },
  {
    ...stop(4),
    slug: 'contado-duas-vezes',
    rounds: [
      round(
        'A Debinha é a 5ª da esquerda e a 7ª da direita. O Dedé diz: é só somar e tirar 1. Está certo?',
        [
          'Conte da direita até a Debinha. Ela conta nas duas pontas.',
          'Quem entrou na contagem da esquerda e na da direita?',
        ],
        {
          mechanic: 'duasvezes',
          stage: 'objeto',
          quem: 'debinha',
          fila: 9,
          lugar: 5,
          direita: 7,
          placa: {
            quem: 'dede',
            texto: 'é só somar 5 e 7 e tirar 1.',
          },
          options: [10, 11, 12, 13],
          porque: {
            pergunta: 'Por que não é 5 + 7?',
            itens: [
              'Porque a fila é comprida',
              'Porque esquerda e direita são diferentes',
              'A Debinha foi contada duas vezes',
            ],
          },
        },
        {
          mechanic: 'duasvezes',
          answer: 11,
          whys: [
            { value: 12, text: 'Somou 5 e 7 e contou a Debinha duas vezes.' },
            { value: 13, text: 'Contou uma criança a mais.' },
            { value: 10, text: 'Tirou a Debinha: ela está na fila.' },
          ],
          agree: 'Isso! Agora mostre: monte a fila e conte.',
          falaCerta: true,
          explanation: 'Ela está nas duas contagens: 5 + 7 − 1 = 11.',
          porque: {
            certo: 2,
            falas: [
              'Numa fila curta também acontece: conte a Debinha.',
              'As duas contagens valem. Mas a Debinha entrou nas duas.',
              'Ela está nas duas contagens: 5 + 7 − 1 = 11.',
            ],
          },
        },
      ),
      round(
        'Invente um problema em que a resposta seja 8. Monte a história e toque em Pronto.',
        'Comece com 10 e faça sair 2. Ou comece com 5 e faça chegar 3.',
        { mechanic: 'duasvezes', stage: 'desenho', alvo: 8 },
        { mechanic: 'duasvezes', explanation: 'Dois problemas, a mesma resposta: 8.' },
      ),
      round(
        'Numa fila, o Dedé é o 6º da esquerda e o 4º da direita. Quantas crianças há na fila?',
        'Conte da direita até o Dedé. Ele conta nas duas pontas.',
        {
          mechanic: 'duasvezes',
          stage: 'brinquedo',
          quem: 'teo',
          fila: 7,
          lugar: 6,
          direita: 4,
          card: {
            options: numbers(10, 9, 11, 8, 2),
            toyPrompt: 'O Dedé é o 6º da esquerda. Use mais e menos até ele ficar 4º da direita.',
          },
        },
        {
          mechanic: 'duasvezes',
          explanation: 'Isso! O Dedé está nas duas contagens: 6 + 4 − 1 = 9.',
          card: {
            answer: 1,
            reasons: reasons(
              'Somou 6 + 4: o Dedé entrou duas vezes.',
              '',
              'O Dedé entra uma vez, não duas a mais.',
              'Tirou o Dedé duas vezes: ele está na fila.',
              'Dois é a diferença entre 6 e 4.',
            ),
          },
        },
      ),
    ],
  },
]
