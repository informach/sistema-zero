/**
 * As palavras do Molda da Faísca (16/12/2026, prancha 3 do canvas). Um arquivo próprio: o
 * `copy.ts` é editado por mais de uma frente. As frases do Zappy são um conjunto FECHADO (o host
 * guarda a voz de cada uma em cache, `aulas/voz/<hash>.mp3`): nada aqui leva texto da criança.
 * pt-BR, sem travessão.
 */

/** As cinco peças do trilho, com o artigo certo para as frases ("A bola", "O bloco"). */
export type FaiscaPieceId = 'bloco' | 'bola' | 'tubo' | 'cone' | 'telhado'

export const FAISCA_PIECE_NAMES: Record<FaiscaPieceId, { name: string; article: 'o' | 'a' }> = {
  bloco: { name: 'bloco', article: 'o' },
  bola: { name: 'bola', article: 'a' },
  tubo: { name: 'tubo', article: 'o' },
  cone: { name: 'cone', article: 'o' },
  telhado: { name: 'telhado', article: 'o' },
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A peça de outro jeito (importada, rampa, argola): "a peça". */
function named(piece: FaiscaPieceId | null) {
  return piece ? FAISCA_PIECE_NAMES[piece] : { name: 'peça', article: 'a' as const }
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
