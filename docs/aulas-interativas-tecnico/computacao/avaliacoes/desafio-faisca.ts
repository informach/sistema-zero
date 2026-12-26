import type {
  DesenhoDaPergunta,
  FiguraDaPergunta,
} from '../../../../packages/core/src/activity-games'
import { questoes } from './questoes'

/**
 * O desafio final da Faísca abre na tela dos jogos: uma pergunta por vez, o desenho grande e três
 * cartas que o Zappy lê. As perguntas, as certas e os porquês estão em `questoes.ts`; aqui moram os
 * desenhos e a dica de cada uma. As cartas usam o mesmo texto das alternativas.
 */
type Cena = Readonly<{
  quadros: readonly DesenhoDaPergunta[]
  setas?: true
  falta?: true
}>
const figuras = (...nomes: FiguraDaPergunta[]): DesenhoDaPergunta => ({
  tipo: 'figuras',
  itens: nomes.map((figura) => ({ figura })),
})
const DESENHOS: readonly Readonly<{
  cena: Cena
  /** A certa primeiro, depois as erradas, na ordem de `questoes.ts`. */
  cartas: readonly [DesenhoDaPergunta, DesenhoDaPergunta, DesenhoDaPergunta]
  dica: string
}>[] = [
  {
    cena: { quadros: [figuras('terra'), figuras('semente'), figuras('buraco')] },
    cartas: [
      figuras('buraco', 'semente', 'terra'),
      figuras('semente', 'terra', 'buraco'),
      figuras('terra', 'buraco', 'semente'),
    ],
    dica: 'A semente fica embaixo da terra. O que precisa estar pronto antes?',
  },
  {
    cena: { quadros: [figuras('desconhecido')] },
    cartas: [figuras('cores'), figuras('casa'), figuras('senha')],
    dica: 'Pense: com essa resposta, a pessoa acha você ou abre as suas coisas?',
  },
  {
    cena: {
      quadros: [figuras('robo-aceso'), figuras('dedo-no-botao'), figuras('robo-apagado')],
      setas: true,
    },
    cartas: [figuras('robo-apagado'), figuras('carrinho'), figuras('robo-sem-botao')],
    dica: 'Olhe o brinquedo antes e depois. O que mudou nele?',
  },
  {
    cena: { quadros: [figuras('sino-na-tela'), figuras('dedo-nao'), figuras('tecla-estrela')] },
    cartas: [figuras('tecla-estrela'), figuras('mesa'), figuras('esperar')],
    dica: 'O sino tem dois jeitos. O dedo não funciona. Qual é o outro?',
  },
  {
    cena: { quadros: [figuras('foto')] },
    cartas: [figuras('album'), figuras('mural'), figuras('mostrar')],
    dica: 'O colega também está na foto. O que ele pediu?',
  },
  {
    cena: { quadros: [figuras('olhos-cansados')] },
    cartas: [figuras('janela'), figuras('perto-da-tela'), figuras('luz-da-tela')],
    dica: 'Os olhos querem descansar da tela. Qual carta deixa a tela de lado?',
  },
]

/** A rodada `i` do desafio, com a carta certa no lugar `posicao`. */
export function rodadaDoDesafio(i: number, posicao: number) {
  const questao = questoes.faisca[i]
  const desenhos = DESENHOS[i]
  if (!questao || !desenhos) throw Error('Desafio da Faísca sem desenho: ' + (i + 1))
  const cartas = [
    { fala: questao.certa, porque: '', desenho: desenhos.cartas[0] },
    ...questao.erradas.map(([fala, porque], k) => ({
      fala,
      porque,
      desenho: desenhos.cartas[k + 1] as DesenhoDaPergunta,
    })),
  ]
  cartas.splice(posicao, 0, ...cartas.splice(0, 1))
  return {
    version: 1,
    kind: 'faisca_game',
    prompt: questao.enunciado,
    hints: [desenhos.dica],
    config: {
      mechanic: 'pergunta',
      cena: desenhos.cena,
      cartas: cartas.map(({ fala, desenho }) => ({ fala, desenho })),
    },
    solution: {
      mechanic: 'pergunta',
      certa: posicao,
      porques: cartas.map(({ porque }) => porque),
      explanation: questao.comoPensar,
    },
  }
}
