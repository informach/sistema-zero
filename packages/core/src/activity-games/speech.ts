import {
  type FAISCA_PICTURES,
  FAISCA_TRAIN_PICTURES,
  FAISCA_WEEK_DAYS,
  type FaiscaGameConfigOf,
  type FaiscaHouseClue,
  type FaiscaMonster,
  type FaiscaMonsterClue,
} from './schemas'

/**
 * Falas públicas dos jogos da Faísca, ditas no servidor (devolutiva) e na tela (o Zappy explica
 * um toque). Nada aqui conhece a solução.
 */
const NUMBER_WORDS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
] as const
const FEMININE: Partial<Record<number, string>> = { 1: 'uma', 2: 'duas' }

/** O número por extenso (até doze); `feminino` para “duas maçãs”. Depois de doze, o algarismo. */
export function faiscaNumberWord(value: number, feminino = false): string {
  return (feminino ? FEMININE[value] : undefined) ?? NUMBER_WORDS[value] ?? String(value)
}

export function faiscaCapitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const FAISCA_PICTURE_NAMES: Record<(typeof FAISCA_PICTURES)[number], string> = {
  semente: 'semente',
  broto: 'broto',
  planta: 'planta',
  flor: 'flor',
  manha: 'manhã',
  meiodia: 'meio-dia',
  tarde: 'tarde',
  noite: 'noite',
  ovos: 'ovinhos',
  ovinhos: 'ovinhos na folha',
  lagarta: 'lagarta',
  casulo: 'casulo',
  borboleta: 'borboleta',
  pintinho: 'pintinho',
  maca: 'maçã',
  estrela: 'estrela',
  gato: 'gatinho',
  peixe: 'peixinho',
}

/** Figuras femininas, para “essa”/“esse” e “uma”/“um”. */
const FEMININE_PICTURES = new Set([
  'semente',
  'planta',
  'flor',
  'manha',
  'tarde',
  'noite',
  'lagarta',
  'borboleta',
  'maca',
  'estrela',
])

export function faiscaPictureIsFeminine(picture: string): boolean {
  return FEMININE_PICTURES.has(picture)
}

/** O plural falado da figura: “estrelas”, “peixinhos”, “maçãs”. */
export function faiscaPicturePlural(picture: (typeof FAISCA_PICTURES)[number]): string {
  const name = FAISCA_PICTURE_NAMES[picture]
  if (name.endsWith('s')) return name
  if (name.endsWith('r')) return `${name}es`
  return `${name}s`
}

/** O nome da conta como figura do colar e do trem: sol, lua, estrela. */
export function faiscaBeadPicture(color: string): string | null {
  return FAISCA_TRAIN_PICTURES[color as keyof typeof FAISCA_TRAIN_PICTURES] ?? null
}

// ── Pistas dos monstrinhos ───────────────────────────────────────────────────────────────

/** O que a pista diz, como o Zappy fala: “Ele é verde.”, “Ele não tem chifres.” */
export function faiscaMonsterClueSpeech(clue: FaiscaMonsterClue): string {
  if (clue.about === 'boca') return clue.yes ? 'Ele tem boca.' : 'Ele não tem boca.'
  if (clue.about === 'chifres') return clue.yes ? 'Ele tem chifres.' : 'Ele não tem chifres.'
  if (clue.about === 'olhos') {
    const eyes = clue.eyes === 1 ? 'um olho só' : 'dois olhos'
    return clue.yes
      ? `Ele tem ${eyes}.`
      : `Ele não tem ${clue.eyes === 1 ? 'um olho' : 'dois olhos'}.`
  }
  return clue.yes ? `Ele é ${clue.color}.` : `Ele não é ${clue.color}.`
}

/** Por que esse monstrinho sai: o que ele tem e a pista não deixa (“Esse não é verde.”). */
export function faiscaMonsterOutReason(item: FaiscaMonster, clue: FaiscaMonsterClue): string {
  if (clue.about === 'cor') return clue.yes ? `Esse não é ${clue.color}.` : `Esse é ${item.color}.`
  if (clue.about === 'olhos')
    return item.eyes === 1 ? 'Esse tem um olho só.' : 'Esse tem dois olhos.'
  if (clue.about === 'chifres') return item.horns ? 'Esse tem chifres.' : 'Esse não tem chifres.'
  return clue.yes ? 'Esse não tem boca.' : 'Esse tem boca.'
}

// ── Casas e fila ─────────────────────────────────────────────────────────────────────────

const HOUSE_NAMES = ['azul', 'amarela', 'verde'] as const
const CHAIR_PLACES = ['perto da janela', 'no meio', 'longe da janela'] as const
const HOUSE_PEOPLE: Record<FaiscaHouseClue['item'], string> = {
  ana: 'Ana',
  bia: 'Bia',
  caio: 'Caio',
  lia: 'Lia',
  teo: 'Téo',
  debinha: 'Debinha',
  dede: 'Dedé',
  zappy: 'Zappy',
  gato: 'o gato',
  cachorro: 'o cachorro',
  coelho: 'o coelho',
}
const HOUSE_WOMEN: ReadonlySet<FaiscaHouseClue['item']> = new Set(['debinha', 'ana', 'bia', 'lia'])

/** A frase da pista das casas ou da fila: “O gato mora na casa amarela.” */
export function faiscaHouseClueSpeech(
  clue: FaiscaHouseClue,
  mode: 'casas' | 'fila' | 'cadeiras' = 'casas',
): string {
  const who = faiscaCapitalize(HOUSE_PEOPLE[clue.item])
  const house = HOUSE_NAMES[clue.slot ?? 0] ?? HOUSE_NAMES[0]
  if (mode === 'cadeiras' && (clue.rule === 'em' || clue.rule === 'nao_em')) {
    // As cadeiras: a janela fica à esquerda (lugar 0).
    const where = CHAIR_PLACES[clue.slot ?? 0] ?? CHAIR_PLACES[0]
    return `${who} ${clue.rule === 'em' ? 'está' : 'não está'} ${where}.`
  }
  switch (clue.rule) {
    case 'em':
      return `${who} mora na casa ${house}.`
    case 'nao_em':
      return `${who} não mora na casa ${house}.`
    case 'pontas':
      return `${who} mora numa ponta.`
    case 'nao_pontas':
      return `${who} não mora nas pontas.`
    case 'direita':
      return `${who} mora à direita ${clue.other ? `de ${HOUSE_PEOPLE[clue.other]}`.replace(/^de o /, 'do ') : ''}.`
    case 'antes':
      return `${who} é mais ${HOUSE_WOMEN.has(clue.item) ? 'alta' : 'alto'} que ${clue.other ? HOUSE_PEOPLE[clue.other] : ''}.`
  }
}

/** Onde alguém está agora: “o gato está na casa azul.”, “Lia está no meio.” */
export function faiscaHousePlaceSpeech(
  item: FaiscaHouseClue['item'],
  slot: number,
  mode: 'casas' | 'fila' | 'cadeiras' = 'casas',
): string {
  const who = HOUSE_PEOPLE[item]
  if (mode === 'cadeiras') return `${who} está ${CHAIR_PLACES[slot] ?? CHAIR_PLACES[0]}.`
  if (mode === 'fila') return `${who} está no lugar ${slot + 1} da fila.`
  return `${who} está na casa ${HOUSE_NAMES[slot] ?? HOUSE_NAMES[0]}.`
}

// ── Ônibus: a viagem contada parada por parada ─────────────────────────────────────────

/** “Começou com 3. Na parada 1, entraram 2. Na parada 2, saíram 1. Ficaram 4.” */
export function faiscaBusTripSpeech(config: FaiscaGameConfigOf<'barquinho'>): string {
  const parts = [`Começou com ${config.start}.`]
  let people = config.start
  const stops =
    config.stops ??
    (config.moves ?? []).map((move) =>
      move.dir === 'in' ? { in: move.count, out: 0 } : { in: 0, out: move.count },
    )
  stops.forEach((stop, index) => {
    const said = [
      ...(stop.in ? [`entraram ${stop.in}`] : []),
      ...(stop.out ? [`saíram ${stop.out}`] : []),
    ]
    if (said.length) parts.push(`Na parada ${index + 1}, ${said.join(' e ')}.`)
    people += stop.in - stop.out
  })
  parts.push(`Ficaram ${people}.`)
  return parts.join(' ')
}

// ── Roda dos dias ────────────────────────────────────────────────────────────────────────

export function faiscaWeekDayName(day: number): string {
  return FAISCA_WEEK_DAYS[((day % 7) + 7) % 7] ?? ''
}
