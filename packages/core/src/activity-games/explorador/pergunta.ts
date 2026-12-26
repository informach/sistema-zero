import { z } from 'zod'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

/**
 * Faísca · a pergunta com três cartas (`pergunta`): o desenho grande em cima e, embaixo, cartas
 * desenhadas que o Zappy lê. Serve ao desafio final das três matérias e às rodadas de assuntos do
 * 1º ano que não têm brinquedo próprio (relógio, calendário, barra de dez, gráfico, real). A criança
 * ainda não lê: tudo o que a pergunta diz está no desenho e na fala. Tocar numa carta já responde.
 */

const mechanic = z.literal('pergunta')
/** Os desenhos que a tela conhece. O conteúdo só escolhe o nome. */
export const FIGURAS_DA_PERGUNTA = [
  'semente',
  'broto',
  'flor',
  'buraco',
  'terra',
  'palma',
  'pe',
  'girar',
  'robo-aceso',
  'robo-apagado',
  'robo-sem-botao',
  'carrinho',
  'dedo-no-botao',
  'sino-na-tela',
  'dedo',
  'dedo-nao',
  'tecla-estrela',
  'mesa',
  'esperar',
  'foto',
  'album',
  'mural',
  'mostrar',
  'olhos-cansados',
  'janela',
  'perto-da-tela',
  'luz-da-tela',
  'desconhecido',
  'cores',
  'casa',
  'senha',
  'estrela',
  'lua',
  'sol',
  'coracao',
  'bola',
  'maca',
  'banana',
  'gato',
  'cachorro',
  'coelho',
  'debinha',
  'dede',
  'nota-de-dois',
  'moeda-de-um',
  'jarra',
  'balde',
  'copo',
  'lata',
  'chapeu-de-festa',
] as const
export type FiguraDaPergunta = (typeof FIGURAS_DA_PERGUNTA)[number]

const desenho = z.discriminatedUnion('tipo', [
  /** Figuras lado a lado (`quantas` repete a figura), soltas ou dentro do saquinho. */
  z
    .strictObject({
      tipo: z.literal('figuras'),
      itens: z
        .array(
          z
            .strictObject({ figura: z.enum(FIGURAS_DA_PERGUNTA), quantas: xint(1, 10).optional() })
            .readonly(),
        )
        .min(1)
        .max(4)
        .readonly(),
      saquinho: z.literal(true).optional(),
      /** O sinal no canto: “talvez” é um “?”; “nunca” é um X. Lembra o que a pergunta disse. */
      selo: z.enum(['talvez', 'nunca']).optional(),
    })
    .readonly(),
  /**
   * Um algarismo grande com a quantidade embaixo: bolinhas ou, depois do dez, barras de dez.
   * `so`: só o algarismo, quando a quantidade já está na cena (senão a carta entrega a resposta).
   */
  z
    .strictObject({
      tipo: z.literal('numero'),
      valor: xint(0, 99),
      so: z.literal(true).optional(),
    })
    .readonly(),
  /** Medir: a vasilha e quantos copos ela enche. Os copos têm sempre o mesmo tamanho. */
  z
    .strictObject({
      tipo: z.literal('medida'),
      vasilha: z.enum(FIGURAS_DA_PERGUNTA),
      copos: xint(1, 9),
    })
    .readonly(),
  /** O gráfico da pesquisa: uma coluna por figura, uma carinha por voto. */
  z
    .strictObject({
      tipo: z.literal('grafico'),
      colunas: z
        .array(
          z.strictObject({ figura: z.enum(FIGURAS_DA_PERGUNTA), quantas: xint(1, 6) }).readonly(),
        )
        .min(2)
        .max(4)
        .readonly(),
    })
    .readonly(),
  /** Cubinhos: barras de dez e os soltos. */
  z.strictObject({ tipo: z.literal('dezena'), barras: xint(0, 3), soltos: xint(0, 9) }).readonly(),
  /** A folha do mês: `comeca` é o dia da semana do dia 1 (0 = domingo). */
  z
    .strictObject({
      tipo: z.literal('calendario'),
      dias: xint(28, 31),
      comeca: xint(0, 6),
      hoje: xint(1, 31),
    })
    .readonly(),
  /** O relógio de ponteiros. */
  z.strictObject({ tipo: z.literal('relogio'), hora: xint(1, 12), minuto: xint(0, 59) }).readonly(),
  /** A folhinha de um mês (o número dele no ano). */
  z.strictObject({ tipo: z.literal('mes'), numero: xint(1, 12) }).readonly(),
  /** O ônibus: o número pintado na frente e quem está dentro. */
  z.strictObject({ tipo: z.literal('onibus'), numero: xint(1, 9), pessoas: xint(0, 6) }).readonly(),
])
export type DesenhoDaPergunta = z.infer<typeof desenho>

const config = z
  .strictObject({
    mechanic,
    /** O desenho da pergunta. `setas` liga um quadro ao outro; `falta` põe um quadro com “?”. */
    cena: z
      .strictObject({
        quadros: z.array(desenho).min(1).max(5).readonly(),
        setas: z.literal(true).optional(),
        falta: z.literal(true).optional(),
      })
      .readonly(),
    /** As cartas: o desenho e o que o Zappy diz dela. */
    cartas: z
      .array(z.strictObject({ fala: xshortText, desenho }).readonly())
      .length(3)
      .refine((cartas) => xunique(cartas.map((carta) => carta.fala)))
      .readonly(),
    card: z.never().optional(),
  })
  .readonly()
const play = z.strictObject({ mechanic, carta: xint(0, 2).nullable() }).readonly()
const solution = z
  .strictObject({
    mechanic,
    certa: xint(0, 2),
    /** O que o Zappy diz de cada carta errada (vazio na certa). */
    porques: z.array(z.string().trim().max(300)).length(3).readonly(),
    explanation: xexplanation,
    card: z.never().optional(),
  })
  .readonly()

/** O que se lê em voz alta depois da pergunta: “Colocar a semente. Cobrir com terra. …” */
export const leituraDasCartas = (c: z.infer<typeof config>) =>
  c.cartas.map(({ fala }) => (/[.!?]$/.test(fala) ? fala : `${fala}.`)).join(' ')

const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Faísca · Pergunta com três cartas',
    guide: {
      skill: 'Ouvir a pergunta, olhar o desenho e escolher',
      home: 'Peça para a criança contar o que vê no desenho antes de tocar numa carta.',
    },
    configIssue(c) {
      if (c.cena.setas && c.cena.quadros.length + (c.cena.falta ? 1 : 0) < 2)
        return [['cena', 'setas'], 'A seta precisa de dois quadros.']
      for (const q of c.cena.quadros)
        if (q.tipo === 'calendario' && q.hoje > q.dias)
          return [['cena', 'quadros'], 'Hoje precisa estar na folha do mês.']
      return null
    },
    solutionIssue: (_c, s) =>
      s.porques.some((porque, i) => (i === s.certa) === Boolean(porque))
        ? 'Cada carta errada tem o seu porquê, e só ela.'
        : null,
    initialPlay: () => ({ mechanic: 'pergunta', carta: null }),
    answered: (_c, p) => p.carta !== null,
    hasCheckButton: () => false,
    decides: (_c, antes, depois) => depois.carta !== null && depois.carta !== antes.carta,
    evaluate(c, s, p) {
      if (p.carta === null) return xnotYet('Toque numa carta.', 'Falta escolher.')
      const fala = c.cartas[p.carta]?.fala ?? ''
      return p.carta === s.certa
        ? xok(s.explanation, `Escolheu “${fala}”.`)
        : xnotYet(s.porques[p.carta] ?? '', `Escolheu “${fala}”.`, [`carta-${p.carta}`])
    },
  },
)

export {
  config as perguntaConfig,
  logica as perguntaLogica,
  play as perguntaPlay,
  solution as perguntaSolution,
}
