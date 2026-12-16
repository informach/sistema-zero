import {
  FAISCA_CARD_LETTERS,
  FAISCA_WEEK_DAYS,
  type FaiscaCard,
  type FaiscaCardOption,
} from './schemas'

/**
 * O que o Zappy fala em cada alternativa do cartão de desafio. Público: a tela lê as alternativas
 * em voz alta e o gerador de docs lista as mesmas falas para gravar.
 */
const NUMBERS = [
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
const PIECE_COLORS: Record<string, string> = {
  amarelo: 'amarela',
  azul: 'azul',
  verde: 'verde',
  rosa: 'rosa',
  roxo: 'roxa',
  vermelho: 'vermelha',
  laranja: 'laranja',
}
const PEOPLE: Record<string, string> = {
  ana: 'Ana',
  bia: 'Bia',
  caio: 'Caio',
  lia: 'Lia',
  teo: 'Téo',
  gato: 'o gato',
  cachorro: 'o cachorro',
  coelho: 'o coelho',
}

/**
 * `pessoas` com duas pessoas: nas filas das alturas, “são iguais”; nas cadeiras, “ou”
 * (`twoAsEither`). Sem ninguém: “não dá para saber”.
 */
export function faiscaCardOptionLabel(
  option: FaiscaCardOption,
  index: number,
  twoAsEither = false,
): string {
  const letter = FAISCA_CARD_LETTERS[index] ?? ''
  switch (option.kind) {
    case 'compra':
      return option.label
    case 'numero':
      return NUMBERS[option.value] ?? String(option.value)
    case 'casa':
      return `casa ${letter}`
    case 'folha':
      return `papel ${letter}`
    case 'peca':
      return `peça ${PIECE_COLORS[option.color] ?? option.color}`
    case 'dia':
      return FAISCA_WEEK_DAYS[option.day] ?? ''
    case 'pessoas': {
      const [a, b] = option.ids.map((item) => PEOPLE[item] ?? item)
      if (!a) return 'não dá para saber'
      if (b && twoAsEither) return `${a} ou ${b}`
      return b ? `${a} e ${b} são iguais` : a
    }
    case 'trilha':
      return `caminho ${letter}`
    case 'figura':
      return option.label
    case 'vista': {
      const count = option.cells.length
      return `${count === 1 ? 'uma casa' : `${NUMBERS[count] ?? count} casas`}`
    }
  }
}

/** “A, cinco. B, sete. …”: a leitura das cinco alternativas, depois da pergunta. */
export function faiscaCardReading(card: FaiscaCard, twoAsEither = false): string {
  return card.options
    .map(
      (option, index) =>
        `${FAISCA_CARD_LETTERS[index]}, ${faiscaCardOptionLabel(option, index, twoAsEither)}.`,
    )
    .join(' ')
}
