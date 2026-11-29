import type { SceneReading } from '../readout'
import type { SceneState } from '../state'
import type { JeitoCena, JeitoObserva } from './tipos'

/**
 * ⭐ A grade de pixels da nave (`jeito-pixel-grade`, Aula 2 de O Jogo do Meu Jeito, "A sua nave em
 * pixel art", 29/11/2026).
 *
 * Na aula, a criança desenha no Pinta a nave de 32 × 32 quadradinhos com o Espelho lado a lado, pinta
 * o corpo com o Balde de tinta e envia o desenho, que no jogo aparece em 56 × 64 (o tamanho da nave
 * do jogo base). A cena mostra os três fatos da aula, cada um num quadro do palco:
 * - o ESPELHO LADO A LADO repete do outro lado do meio o traço que a criança pinta (na grade de
 *   16 × 16, o traço da asa esquerda aparece também na direita);
 * - o BALDE DE TINTA pinta de uma vez os quadradinhos vazios que se encostam: numa forma de borda
 *   fechada, só o lado de dentro; com um buraco na borda, a tinta escapa e pinta o lado de fora;
 * - a nave de 32 × 32 AMPLIADA para o tamanho do jogo fica maior, com cada quadradinho virando um
 *   bloquinho maior, e não mais lisa (o desenho não ganha detalhes novos).
 *
 * ⚠️ O balde aqui é o do Pinta: vizinhos de lado (quatro direções), a partir de um quadradinho de
 * dentro da forma. Mudar a borda (abrir ou fechar o buraco) tira a tinta da forma, para o próximo
 * teste começar limpo: é o "Desfazer" que a aula manda usar quando a tinta escapa.
 */

/** As medidas da aula. O palco, a faixa e o motor leem daqui. */
export const JEITO_PIXEL = {
  /** A grade do espelho: 16 × 16, com o meio entre as colunas 7 e 8. */
  papel: 16,
  /** O traço "Pintar a asa": três quadradinhos na asa esquerda, longe do meio. */
  asa: [
    [2, 9],
    [3, 9],
    [4, 9],
  ],
  /** A grade do balde: 10 × 10, com a forma de borda quadrada de 1 a 8. */
  balde: 10,
  forma: { de: 1, ate: 8 },
  /** O buraco que "Abrir um buraco na borda" faz: um quadradinho no meio do lado direito. */
  buraco: [8, 4],
  /** Onde o balde é usado: um quadradinho de dentro da forma. */
  clique: [4, 4],
  /** A nave desenhada no Pinta e a nave no jogo (o tamanho do jogo base). */
  desenho: { largura: 32, altura: 32 },
  jogo: { largura: 56, altura: 64 },
} as const

export type JeitoPixelCasa = readonly [number, number]
/** O tamanho em que a nave aparece: o do desenho no Pinta ou o do jogo. */
export type JeitoPixelTamanho = 'desenho' | 'jogo'
export const JEITO_PIXEL_TAMANHOS = ['desenho', 'jogo'] as const satisfies JeitoPixelTamanho[]
/** A tinta da forma: nenhuma, só dentro ou escapada para o lado de fora. */
export type JeitoPixelTinta = 'nenhuma' | 'dentro' | 'vazou'

export interface SceneJeitoPixelGrade {
  /** O Espelho lado a lado ligado. */
  espelho: boolean
  /** O traço da asa já pintado em cada lado da grade (a direita só se pinta pelo espelho). */
  asa: { esquerda: boolean; direita: boolean }
  /** A borda da forma com o buraco aberto. */
  buraco: boolean
  tinta: JeitoPixelTinta
  tamanho: JeitoPixelTamanho
  /** O último gesto, para a tela e o Zappy (`null` na cena que abriu). */
  last: 'espelho' | 'pintar' | 'limpar' | 'borda' | 'balde' | 'tamanho' | null
}

export type JeitoPixelGradeAction =
  /** "Espelho lado a lado": liga e desliga. */
  | { type: 'jeito-pixel-espelho'; on: boolean }
  /** "Pintar a asa": o traço de três quadradinhos na asa esquerda (e a cópia, com o espelho). */
  | { type: 'jeito-pixel-pintar' }
  /** "Limpar a grade": apaga os traços da grade do espelho. */
  | { type: 'jeito-pixel-limpar' }
  /** "Abrir um buraco na borda" e "Fechar o buraco". */
  | { type: 'jeito-pixel-borda'; buraco: boolean }
  /** "Balde de tinta": usado dentro da forma. */
  | { type: 'jeito-pixel-balde' }
  /** "Tamanho do desenho" e "Tamanho do jogo". */
  | { type: 'jeito-pixel-tamanho'; tamanho: JeitoPixelTamanho }

/** A coluna espelhada pelo meio da grade do espelho. */
export function jeitoPixelEspelhada(x: number): number {
  return JEITO_PIXEL.papel - 1 - x
}

/** Os quadradinhos pintados na grade do espelho, da esquerda e da direita. */
export function jeitoPixelPintadas(
  asa: SceneJeitoPixelGrade['asa'],
): { casa: JeitoPixelCasa; lado: 'esquerda' | 'direita' }[] {
  return [
    ...(asa.esquerda ? JEITO_PIXEL.asa.map((casa) => ({ casa, lado: 'esquerda' as const })) : []),
    ...(asa.direita
      ? JEITO_PIXEL.asa.map(([x, y]) => ({
          casa: [jeitoPixelEspelhada(x), y] as const,
          lado: 'direita' as const,
        }))
      : []),
  ]
}

/** A borda da forma na grade do balde, com ou sem o buraco. */
export function jeitoPixelBorda(buraco: boolean): JeitoPixelCasa[] {
  const de: number = JEITO_PIXEL.forma.de
  const ate: number = JEITO_PIXEL.forma.ate
  const [bx, by]: readonly number[] = JEITO_PIXEL.buraco
  const casas: JeitoPixelCasa[] = []
  for (let y = de; y <= ate; y++)
    for (let x = de; x <= ate; x++) {
      const naBorda = x === de || x === ate || y === de || y === ate
      const furo = buraco && x === bx && y === by
      if (naBorda && !furo) casas.push([x, y])
    }
  return casas
}

/**
 * Os quadradinhos que o Balde de tinta pinta a partir do clique de dentro da forma: os vazios que se
 * encostam pelos lados (a régua do Pinta). Com a borda fechada, o lado de dentro; com o buraco, a
 * tinta passa por ele e pinta também o lado de fora.
 */
export function jeitoPixelTinta(buraco: boolean): JeitoPixelCasa[] {
  const lado = JEITO_PIXEL.balde
  const parede = new Set(jeitoPixelBorda(buraco).map(([x, y]) => y * lado + x))
  const visto = new Set<number>()
  const fila: JeitoPixelCasa[] = [JEITO_PIXEL.clique]
  const pintadas: JeitoPixelCasa[] = []
  while (fila.length > 0) {
    const [x, y] = fila.shift() as JeitoPixelCasa
    const i = y * lado + x
    if (x < 0 || y < 0 || x >= lado || y >= lado || parede.has(i) || visto.has(i)) continue
    visto.add(i)
    pintadas.push([x, y])
    fila.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  return pintadas
}

/** A medida da nave no tamanho escolhido. */
export function jeitoPixelMedida(tamanho: JeitoPixelTamanho): { largura: number; altura: number } {
  return JEITO_PIXEL[tamanho]
}

const PADRAO: SceneJeitoPixelGrade = {
  espelho: false,
  asa: { esquerda: false, direita: false },
  buraco: false,
  tinta: 'nenhuma',
  tamanho: 'desenho',
  last: null,
}

const registro = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const um = <T>(lista: readonly T[], v: unknown): v is T => lista.some((x) => x === v)

function valida(valor: unknown): valor is SceneJeitoPixelGrade {
  if (!registro(valor)) return false
  const { espelho, asa, buraco, tinta, tamanho, last } = valor
  if (typeof espelho !== 'boolean' || typeof buraco !== 'boolean') return false
  if (!registro(asa) || Object.keys(asa).length !== 2) return false
  if (typeof asa.esquerda !== 'boolean' || typeof asa.direita !== 'boolean') return false
  if (!um(['nenhuma', 'dentro', 'vazou'] as const, tinta)) return false
  if (!um(JEITO_PIXEL_TAMANHOS, tamanho)) return false
  // A direita só se pinta pelo espelho, junto com a esquerda ou depois dela.
  if (asa.direita && !asa.esquerda) return false
  // A tinta que existe é a do balde com a borda de agora (mudar a borda tira a tinta).
  if (tinta === 'vazou' && !buraco) return false
  if (tinta === 'dentro' && buraco) return false
  switch (last) {
    case null:
      return !espelho && !asa.esquerda && !buraco && tinta === 'nenhuma' && tamanho === 'desenho'
    case 'espelho':
    case 'tamanho':
      return true
    case 'pintar':
      return asa.esquerda
    case 'limpar':
      return !asa.esquerda
    case 'borda':
      return tinta === 'nenhuma'
    case 'balde':
      return tinta !== 'nenhuma'
    default:
      return false
  }
}

function acao(valor: Record<string, unknown>): boolean {
  switch (valor.type) {
    case 'jeito-pixel-pintar':
    case 'jeito-pixel-limpar':
    case 'jeito-pixel-balde':
      return true
    case 'jeito-pixel-espelho':
      return typeof valor.on === 'boolean'
    case 'jeito-pixel-borda':
      return typeof valor.buraco === 'boolean'
    case 'jeito-pixel-tamanho':
      return um(JEITO_PIXEL_TAMANHOS, valor.tamanho)
    default:
      return false
  }
}

/**
 * ⭐ O motor. Cada meta cai no gesto que a mostra (a régua "a meta só cai quando a criança VIU"):
 * - `mirror-repeats`: "Pintar a asa" com o espelho ligado, e a cópia APARECENDO do outro lado (o
 *   traço sem o espelho só pinta a esquerda; com os dois lados já pintados, o gesto não muda nada);
 * - `fill-closed`: "Balde de tinta" com a borda fechada (a tinta fica só dentro);
 * - `fill-leaks`: "Balde de tinta" com o buraco aberto (a tinta escapa para o lado de fora);
 * - `bigger-not-sharper`: "Tamanho do jogo" (a nave maior, com os bloquinhos maiores). A abertura
 *   está no tamanho do desenho, e voltar a ele não conta.
 */
function passo(s: SceneState, action: { type: string }, observe: JeitoObserva): boolean {
  const p = s.jeitoPixelGrade
  const a = action as JeitoPixelGradeAction
  switch (a.type) {
    case 'jeito-pixel-espelho': {
      if (p.espelho === a.on) return false
      p.espelho = a.on
      p.last = 'espelho'
      s.caption = a.on
        ? 'O Espelho lado a lado ligou: a linha do meio apareceu na grade.'
        : 'O Espelho lado a lado desligou.'
      return true
    }
    case 'jeito-pixel-pintar': {
      const copia = p.espelho && !p.asa.direita
      if (p.asa.esquerda && !copia) return false
      p.asa.esquerda = true
      if (copia) p.asa.direita = true
      p.last = 'pintar'
      s.caption = p.espelho
        ? 'O Lápis pintou três quadradinhos na asa esquerda, com o Espelho lado a lado ligado.'
        : 'O Lápis pintou três quadradinhos na asa esquerda, com o Espelho lado a lado desligado.'
      if (copia) observe(s, 'mirror-repeats', 'O espelho repete o traço do outro lado')
      return true
    }
    case 'jeito-pixel-limpar': {
      if (!p.asa.esquerda) return false
      p.asa = { esquerda: false, direita: false }
      p.last = 'limpar'
      s.caption = 'A grade do espelho ficou vazia de novo.'
      return true
    }
    case 'jeito-pixel-borda': {
      if (p.buraco === a.buraco) return false
      p.buraco = a.buraco
      const tinha = p.tinta !== 'nenhuma'
      p.tinta = 'nenhuma'
      p.last = 'borda'
      const limpa = tinha ? ' A tinta saiu, para o próximo teste.' : ''
      s.caption = a.buraco
        ? `A borda da forma ganhou um buraco de um quadradinho.${limpa}`
        : `O buraco da borda foi fechado com o Lápis.${limpa}`
      return true
    }
    case 'jeito-pixel-balde': {
      if (p.tinta !== 'nenhuma') return false
      p.tinta = p.buraco ? 'vazou' : 'dentro'
      p.last = 'balde'
      const n = jeitoPixelTinta(p.buraco).length
      s.caption = `O Balde de tinta foi usado dentro da forma: ${n} quadradinhos ficaram pintados.`
      if (p.buraco) observe(s, 'fill-leaks', 'Com um buraco na borda, a tinta escapa')
      else observe(s, 'fill-closed', 'O balde pinta só dentro da forma fechada')
      return true
    }
    case 'jeito-pixel-tamanho': {
      if (p.tamanho === a.tamanho) return false
      p.tamanho = a.tamanho
      p.last = 'tamanho'
      const { largura, altura } = jeitoPixelMedida(a.tamanho)
      s.caption =
        a.tamanho === 'jogo'
          ? `A nave apareceu no tamanho do jogo: ${largura} por ${altura}.`
          : `A nave voltou ao tamanho do desenho: ${largura} por ${altura}.`
      if (a.tamanho === 'jogo')
        observe(s, 'bigger-not-sharper', 'Ampliada, a nave fica maior, não mais lisa')
      return true
    }
    default:
      return false
  }
}

/** ⚠️ Só as escolhas e os números: o que o espelho, o balde e a nave ampliada fazem é a descoberta. */
function leituras(state: SceneState): SceneReading[] {
  const p = state.jeitoPixelGrade
  const { largura, altura } = jeitoPixelMedida(p.tamanho)
  return [
    { label: 'espelho', value: p.espelho ? 'ligado' : 'desligado', tone: 'a' },
    { label: 'borda', value: p.buraco ? 'com buraco' : 'fechada', tone: 'b' },
    { label: 'nave', value: `${largura} por ${altura}`, tone: 'plain' },
  ]
}

function situacao(state: SceneState): string {
  const p = state.jeitoPixelGrade
  const espelho = p.espelho
    ? 'O Espelho lado a lado está ligado.'
    : 'O Espelho lado a lado está desligado.'
  const asa = !p.asa.esquerda
    ? ' A grade do espelho está vazia.'
    : p.asa.direita
      ? ' As duas asas têm o traço.'
      : ' Só a asa esquerda tem o traço.'
  const borda = p.buraco ? ' A borda da forma tem um buraco.' : ' A borda da forma está fechada.'
  const tinta =
    p.tinta === 'nenhuma'
      ? ' A forma está sem tinta.'
      : ` ${jeitoPixelTinta(p.buraco).length} quadradinhos estão com tinta.`
  const { largura, altura } = jeitoPixelMedida(p.tamanho)
  return `${espelho}${asa}${borda}${tinta} A nave aparece em ${largura} por ${altura}.`
}

/** Tudo da cena menos as falas do Zappy (`pixel-grade-guia.ts`), que o registro junta. */
export const CENA_JEITO_PIXEL_GRADE = {
  id: 'jeito-pixel-grade',
  grupo: 'jeitoPixelGrade',
  padrao: PADRAO,
  valida,
  clona: (p: SceneJeitoPixelGrade) => ({ ...p, asa: { ...p.asa } }),
  acao,
  passo,
  modelo: {
    id: 'jeito-pixel-grade',
    group: 'art',
    title: 'A grade de pixels',
    instruction:
      'Pinte a asa com o Espelho lado a lado ligado e desligado, use o Balde de tinta na forma com a borda fechada e com um buraco, e troque o tamanho da nave.',
    manipulates:
      'O Espelho lado a lado, o traço da asa, o buraco na borda da forma, o Balde de tinta e o tamanho da nave',
    success:
      'Com o Espelho lado a lado ligado, o traço pintado de um lado do meio aparece também do outro. O Balde de tinta pinta de uma vez os quadradinhos que se encostam: com a borda fechada, só o lado de dentro; com um buraco na borda, a tinta escapa e pinta o lado de fora. E a nave de 32 por 32 ampliada para o tamanho do jogo fica maior, com cada quadradinho virando um bloquinho maior, sem ficar mais lisa.',
    extra:
      'E se a nave fosse desenhada já no tamanho do jogo, com 56 por 64 quadradinhos? Ela teria mais detalhes?',
    goals: [
      {
        id: 'mirror-repeats',
        label: 'O espelho repete o traço do outro lado',
        pedido: 'Ligue o Espelho lado a lado e clique em Pintar a asa. Olhe o outro lado da grade.',
      },
      {
        id: 'fill-closed',
        label: 'O balde pinta só dentro da forma fechada',
        pedido: 'Com a borda fechada, clique em Balde de tinta e olhe a forma.',
      },
      {
        id: 'fill-leaks',
        label: 'Com um buraco na borda, a tinta escapa',
        pedido: 'Clique em Abrir um buraco na borda e em Balde de tinta. Olhe a forma.',
      },
      {
        id: 'bigger-not-sharper',
        label: 'Ampliada, a nave fica maior, não mais lisa',
        pedido: 'Clique em Tamanho do jogo e olhe a borda da nave.',
      },
    ],
    hints: [
      'Com o espelho ligado, pinte só de um lado e olhe o outro lado da grade.',
      'Antes de usar o balde, confira se a borda da forma está toda fechada. Depois abra um buraco e use o balde de novo.',
      'Clique em Tamanho do jogo e olhe a borda da nave: os quadradinhos sumiram ou ficaram maiores?',
    ],
  },
  // O erro típico é achar que o balde pinta só a forma, com buraco ou sem (e, na pergunta final,
  // que a nave ampliada fica mais lisa, ou que o jogo a desenhou errado).
  perguntas: {
    prediction: {
      prompt:
        'A borda da forma tem um buraco de um quadradinho. Usando o Balde de tinta dentro da forma, o que acontece?',
      choices: [
        {
          id: 'dentro',
          label: 'Só o lado de dentro da forma fica pintado',
          shows: 'A tinta escapou pelo buraco e pintou também o lado de fora da forma.',
        },
        { id: 'escapa', label: 'A tinta escapa pelo buraco e pinta também o lado de fora' },
      ],
      correctChoiceId: 'escapa',
      revealOn: 'fill-leaks',
    },
    explain: {
      prompt: 'Por que a nave no tamanho do jogo não ficou mais lisa?',
      choices: [
        {
          id: 'blocos',
          label:
            'Cada quadradinho virou um bloquinho maior, e o desenho não ganhou detalhes novos.',
        },
        { id: 'erro', label: 'O jogo desenhou a nave errada, sem os detalhes.' },
      ],
      correctChoiceId: 'blocos',
      explanation:
        'Na pixel art, o desenho é feito de quadradinhos. Ampliar a nave de 32 por 32 para 56 por 64 faz cada quadradinho virar um bloquinho maior: a borda continua em degraus, só que degraus maiores. O espelho e o balde também trabalham com os quadradinhos: o espelho repete do outro lado do meio o que você pinta, e o balde pinta de uma vez os quadradinhos que se encostam, por isso escapa por qualquer buraco da borda.',
    },
  },
  contexto: {
    label: 'A nave feita de quadradinhos',
    explanation:
      'Nesta experiência, você pinta numa grade de quadradinhos. Você liga o Espelho lado a lado, usa o Balde de tinta numa forma e troca o tamanho da nave.',
  },
  pistas: [['mirror-repeats'], ['fill-closed', 'fill-leaks'], ['bigger-not-sharper']],
  // O palco desenha só o que a criança pinta e a nave de exemplo do Pinta: nenhuma figura do elenco.
  papeis: [],
  leituras,
  situacao,
  botoes: [
    { label: 'Ligar o Espelho lado a lado', value: { type: 'jeito-pixel-espelho', on: true } },
    { label: 'Desligar o Espelho lado a lado', value: { type: 'jeito-pixel-espelho', on: false } },
    { label: 'Pintar a asa', value: { type: 'jeito-pixel-pintar' } },
    { label: 'Limpar a grade', value: { type: 'jeito-pixel-limpar' } },
    { label: 'Abrir um buraco na borda', value: { type: 'jeito-pixel-borda', buraco: true } },
    { label: 'Fechar o buraco', value: { type: 'jeito-pixel-borda', buraco: false } },
    { label: 'Balde de tinta', value: { type: 'jeito-pixel-balde' } },
    { label: 'Tamanho do desenho', value: { type: 'jeito-pixel-tamanho', tamanho: 'desenho' } },
    { label: 'Tamanho do jogo', value: { type: 'jeito-pixel-tamanho', tamanho: 'jogo' } },
  ],
  distingue: {
    'jeito-pixel-espelho': ['on'],
    'jeito-pixel-borda': ['buraco'],
    'jeito-pixel-tamanho': ['tamanho'],
  },
} satisfies Omit<JeitoCena<'jeitoPixelGrade'>, 'guia'>
