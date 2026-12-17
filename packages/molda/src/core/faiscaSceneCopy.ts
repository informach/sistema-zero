/**
 * As palavras do Molda da Faísca (16/12/2026, prancha 3 do canvas). Um arquivo próprio: o
 * `copy.ts` é editado por mais de uma frente. As frases do Zappy são um conjunto FECHADO (o host
 * guarda a voz de cada uma em cache, `aulas/voz/<hash>.mp3`): nada aqui leva texto da criança.
 * pt-BR, sem travessão.
 */

/**
 * As peças do trilho, com o artigo certo para as frases ("A bola", "O bloco"). A Faísca tem as
 * cinco primeiras; o Explorador (17/12/2026) também a rampa e o anel.
 */
export type FaiscaPieceId = 'bloco' | 'bola' | 'tubo' | 'cone' | 'telhado' | 'rampa' | 'anel'

export const FAISCA_PIECE_NAMES: Record<
  FaiscaPieceId,
  { name: string; plural: string; article: 'o' | 'a' }
> = {
  bloco: { name: 'bloco', plural: 'blocos', article: 'o' },
  bola: { name: 'bola', plural: 'bolas', article: 'a' },
  tubo: { name: 'tubo', plural: 'tubos', article: 'o' },
  cone: { name: 'cone', plural: 'cones', article: 'o' },
  telhado: { name: 'telhado', plural: 'telhados', article: 'o' },
  rampa: { name: 'rampa', plural: 'rampas', article: 'a' },
  anel: { name: 'anel', plural: 'anéis', article: 'o' },
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A peça de outro jeito (importada; na Faísca também a rampa e o anel): "a peça". */
function named(piece: FaiscaPieceId | null) {
  return piece
    ? FAISCA_PIECE_NAMES[piece]
    : { name: 'peça', plural: 'peças', article: 'a' as const }
}

export const FAISCA_SCENE_COPY = {
  /** O nome da peça no alto da coluna da direita ("Bola"). */
  pieceTitle: (piece: FaiscaPieceId | null) => capital(named(piece).name),
  noPiece: 'Nenhuma peça',
  say: {
    hint: 'Toque numa peça para mudar.',
    turned: 'É o mesmo modelo, de outro lado!',
    bigger: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `${capital(article)} ${name} ficou maior!`
    },
    smaller: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `${capital(article)} ${name} ficou menor!`
    },
    side: 'Foi para o lado!',
    back: 'Foi para trás!',
    front: 'Veio para a frente!',
    painted: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `Pintou ${article} ${name}!`
    },
    undone: 'Voltou como era.',
    party: 'Que bonito! Conte para alguém o que você fez.',
  },
  listen: 'Ouvir',
  zappy: 'Zappy',
  bar: {
    back: 'Voltar para Minhas criações',
    undo: 'Desfazer',
    done: 'Pronto!',
    saved: 'Guardado',
    saving: 'Guardando',
    dirty: 'Guardando',
    failed: 'Não guardou',
  },
  rail: 'Peças para pôr na mesa',
  turn: {
    left: 'Girar a mesa para um lado',
    right: 'Girar a mesa para o outro lado',
    stops: ['De frente', 'De um lado', 'De trás', 'Do outro lado'] as const,
  },
  move: {
    group: 'Levar a peça',
    left: 'Levar para a esquerda',
    back: 'Levar para trás',
    front: 'Levar para a frente',
    right: 'Levar para a direita',
  },
  piece: {
    region: 'A peça escolhida',
    bigger: 'Maior',
    smaller: 'Menor',
    rotate: 'Girar',
    copy: 'Copiar',
    remove: 'Tirar',
  },
  colors: 'Cores',
  stage: 'A mesa com a sua criação',
  party: {
    title: 'Pronto!',
    picture: 'A sua criação',
    keep: 'Continuar',
    gallery: 'Minhas criações',
  },
  inbox: 'Chegou uma criação do seu responsável.',
} as const

/**
 * Onde a peça está pousada, para as frases do Explorador: no chão, em cima de outras peças (as
 * que estão logo embaixo, pela forma; `null` = forma de outro jeito) ou no ar (sem apoio nenhum,
 * o que o Explorador não deixa acontecer, mas um modelo antigo pode ter).
 */
export type ExploradorApoio =
  | { kind: 'chao' }
  | { kind: 'em-cima'; of: ReadonlyArray<FaiscaPieceId | null> }
  | { kind: 'ar' }

/** "do bloco", "dos blocos", "da bola", "de outras peças". */
function deQuem(of: ReadonlyArray<FaiscaPieceId | null>): string {
  const first = of[0]
  if (new Set(of).size !== 1 || first === null || first === undefined)
    return of.length > 1 ? 'de outras peças' : 'de outra peça'
  const { name, plural, article } = named(first)
  return of.length > 1 ? `d${article}s ${plural}` : `d${article} ${name}`
}

/** ", no chão", ", em cima do bloco" ou nada. */
function ondePousa(apoio: ExploradorApoio): string {
  if (apoio.kind === 'chao') return ', no chão'
  if (apoio.kind === 'em-cima') return `, em cima ${deQuem(apoio.of)}`
  return ''
}

/** O adjetivo com o gênero da peça ("comprido" para o bloco, "comprida" para a bola). */
function genero(piece: FaiscaPieceId | null, masculino: string, feminino: string) {
  return named(piece).article === 'o' ? masculino : feminino
}

/**
 * As palavras do Molda do Explorador (17/12/2026, prancha 3 do canvas do Explorador). Mesmas
 * regras da Faísca: conjunto fechado (a casa e o apoio vêm de listas fechadas, nunca do texto da
 * criança), pt-BR, sem travessão. O que é igual à Faísca (barra, festa, Ouvir) vem de
 * `FAISCA_SCENE_COPY`.
 */
export const EXPLORADOR_SCENE_COPY = {
  say: {
    hint: 'Escolha um jeito de mexer: mover, tamanho ou girar.',
    toMove: 'A vista parou. Agora dá para mexer na peça.',
    toLook: 'Agora as peças ficam paradas. Mude de onde você olha.',
    view: 'Mudou só de onde você olha. O modelo é o mesmo.',
    turned: 'A mesa girou. O modelo é o mesmo, de outro lado.',
    move: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `As setas levam ${article} ${name} casa por casa.`
    },
    size: 'Mude o tamanho. O lugar fica o mesmo.',
    turn: 'Girar muda para onde a peça aponta. O lugar fica o mesmo.',
    /** A seta: "Foi para a casa B3, em cima do bloco." ou "... e desceu até o chão." */
    moved: (casa: string, apoio: ExploradorApoio, desceu: boolean) =>
      apoio.kind === 'em-cima'
        ? `Foi para a casa ${casa}${ondePousa(apoio)}.`
        : apoio.kind === 'chao' && desceu
          ? `Foi para a casa ${casa} e desceu até o chão.`
          : `Foi para a casa ${casa}.`,
    bigger: 'Ficou maior. O lugar é o mesmo.',
    smaller: 'Ficou menor. O lugar é o mesmo.',
    longer: (piece: FaiscaPieceId | null) => `Ficou mais ${genero(piece, 'comprido', 'comprida')}.`,
    shorter: (piece: FaiscaPieceId | null) => `Ficou mais ${genero(piece, 'curto', 'curta')}.`,
    thicker: (piece: FaiscaPieceId | null) => `Ficou mais ${genero(piece, 'grosso', 'grossa')}.`,
    thinner: (piece: FaiscaPieceId | null) => `Ficou mais ${genero(piece, 'fino', 'fina')}.`,
    quarter: 'Girou um quarto de volta. Agora aponta para o outro lado.',
    laid: 'Deitou. O lugar é o mesmo.',
    stood: 'Levantou. O lugar é o mesmo.',
    copied: (casa: string, apoio: ExploradorApoio) =>
      `A cópia foi para a casa ${casa}${ondePousa(apoio)}.`,
    removed: 'Tirou a peça. Toque em outra para mexer.',
    painted: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `Pintou ${article} ${name}.`
    },
    /** Tocar numa peça: "O bloco está na casa C3, no chão." */
    where: (
      piece: FaiscaPieceId | null,
      casas: { de: string; ate: string },
      apoio: ExploradorApoio,
    ) => {
      const { name, article } = named(piece)
      const lugar =
        casas.de === casas.ate ? `na casa ${casas.de}` : `nas casas ${casas.de} a ${casas.ate}`
      return `${capital(article)} ${name} está ${lugar}${ondePousa(apoio)}.`
    },
    undone: 'Voltou como era.',
    redone: 'Fez de novo.',
  },
  /** O "Onde está" do cabeçalho da coluna: "Na casa B3, no chão" ou "Nas casas A3 a C3, ...". */
  onde: (casas: { de: string; ate: string }, apoio: ExploradorApoio) =>
    `${casas.de === casas.ate ? `Na casa ${casas.de}` : `Nas casas ${casas.de} a ${casas.ate}`}${ondePousa(apoio)}`,
  redo: 'Refazer',
  look: {
    group: 'Mexer ou olhar',
    move: 'Mexer',
    look: 'Olhar',
    views: 'De onde olhar',
    view: { mesa: 'Mesa', front: 'Frente', right: 'Lado', top: 'Cima' },
    turn: 'Girar a mesa',
  },
  three: {
    button: 'Ver de 3 jeitos',
    region: 'O modelo de 3 jeitos',
    names: { front: 'Frente', right: 'Lado', top: 'Cima' },
  },
  stage: {
    mesa: 'A mesa com a sua criação, vista de cima, de lado',
    front: 'A sua criação vista de frente',
    right: 'A sua criação vista de lado',
    top: 'A sua criação vista de cima',
  },
  ways: {
    group: 'Jeito de mexer',
    move: 'Mover',
    size: 'Tamanho',
    turn: 'Girar',
  },
  move: {
    group: 'Levar para outra casa',
    back: 'Para trás',
    left: 'Para a esquerda',
    right: 'Para a direita',
    front: 'Para a frente',
  },
  size: {
    bigger: 'Maior',
    smaller: 'Menor',
    longer: 'Mais comprida',
    shorter: 'Mais curta',
    thicker: 'Mais grossa',
    thinner: 'Mais fina',
  },
  turn: {
    here: '¼ para cá',
    there: '¼ para lá',
    lay: 'Deitar',
    stand: 'Levantar',
  },
} as const
