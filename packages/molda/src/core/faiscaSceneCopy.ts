/**
 * As palavras do Molda da Faísca (16/12/2026, prancha 3 do canvas). Um arquivo próprio: o
 * `copy.ts` é editado por mais de uma frente. As frases do Zappy são um conjunto FECHADO (o host
 * guarda a voz de cada uma em cache, `aulas/voz/<hash>.mp3`): nada aqui leva texto da criança.
 * pt-BR, sem travessão.
 */
import { MOLDA_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'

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
    up: 'Subiu!',
    down: 'Desceu!',
    resting: 'Já está apoiada!',
    retry: 'Guardei no Molda. Para tentar mandar ao Estúdio de novo, toque em Pronto!',
    spun: 'A peça girou!',
    ball: 'A bola girou! Ela é redonda de todos os lados.',
    tipped: 'A peça virou de lado!',
    empty:
      'A mesa está vazia. Ponha uma peça para mudar o jogo. O Estúdio guardou o modelo de antes.',
    back: 'Foi para trás!',
    front: 'Veio para a frente!',
    painted: (piece: FaiscaPieceId | null) => {
      const { name, article } = named(piece)
      return `Pintou ${article} ${name}!`
    },
    undone: 'Voltou como era.',
    submitted: 'Enviado! A equipe vai ver a sua criação.',
    party: 'Que bonito! Conte para alguém o que você fez.',
  },
  listen: 'Ouvir',
  zappy: 'Zappy',
  bar: {
    back: 'Voltar para Minhas criações',
    /** Na Faísca a galeria se chama "Meus modelos" (19/12/2026). */
    backFaisca: 'Voltar para Meus modelos',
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
    up: 'Subir',
    down: 'Descer',
    tip: 'Virar',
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
    /** Na Faísca a galeria se chama "Meus modelos" (19/12/2026). */
    galleryFaisca: 'Meus modelos',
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

/*
 * ⭐ O Molda do Construtor (17/12/2026, prancha 3 do canvas aprovado do Construtor, 9 e 10 anos).
 * Diferente da Faísca e do Explorador, as frases dizem o NOME que a criança deu a cada peça ("A
 * tábua está escolhida."): o artigo sai do nome (`artigoDoNome`). Frase com texto da criança
 * nunca vai para a voz da plataforma (`renderPlatformListen`); quem decide é a oficina.
 */

/** Palavras masculinas que acabam como femininas (e as femininas que acabam como masculinas). */
const MASCULINOS = new Set([
  'pilar',
  'bloco',
  'tubo',
  'cone',
  'telhado',
  'anel',
  'boneco',
  'grupo',
  'dia',
  'mapa',
  'planeta',
  'cometa',
  'sofá',
  'sistema',
  'problema',
  'tema',
  'clima',
  'poema',
  'pijama',
  'guarda',
  'mascote',
])
const FEMININOS = new Set([
  'ponte',
  'torre',
  'parede',
  'base',
  'chave',
  'nave',
  'árvore',
  'arvore',
  'mão',
  'mao',
  'cidade',
  'ponta',
  'lente',
  'pele',
  'rede',
  'sede',
  'fonte',
  'neve',
  'nuvem',
  'tarde',
  'noite',
  'parte',
  'peça',
  'onda',
  'flor',
  'cor',
  'luz',
  'cruz',
  'voz',
  'raiz',
  'colher',
  'mulher',
])

/**
 * O artigo do nome que a criança deu ("o pilar", "a tábua", "a ponte", "o degrau"): primeiro as
 * listas acima, depois o fim da primeira palavra (-a, -ade, -ção, -são, -gem, -ie: feminino).
 */
export function artigoDoNome(nome: string): 'o' | 'a' {
  const palavra = (nome.trim().split(/\s+/)[0] ?? '').toLowerCase()
  if (MASCULINOS.has(palavra)) return 'o'
  if (FEMININOS.has(palavra)) return 'a'
  return /(a|ã|ade|ção|são|gem|ie)$/.test(palavra) ? 'a' : 'o'
}

/** O nome dentro da frase: só a primeira letra vira minúscula ("Pilar 1" → "pilar 1"). */
function noMeio(nome: string): string {
  const segunda = nome.charAt(1)
  return segunda && segunda === segunda.toUpperCase() && /\p{L}/u.test(segunda)
    ? nome
    : nome.charAt(0).toLowerCase() + nome.slice(1)
}

/** "a tábua", "o pilar 1". */
export const oNome = (nome: string) => `${artigoDoNome(nome)} ${noMeio(nome)}`
/** "A tábua", "O pilar 1". */
export const ONome = (nome: string) => capital(oNome(nome))
/** "da tábua", "do pilar 1". */
export const deNome = (nome: string) => `d${oNome(nome)}`
/** O fim do adjetivo pelo nome: "escolhid" + "a". */
const fim = (nome: string) => artigoDoNome(nome)

/** "½", "1", "1½", "2": medidas em blocos e casas, de meio em meio. */
export function meioEmMeio(value: number): string {
  const metades = Math.round(value * 2)
  const inteiro = Math.floor(metades / 2)
  if (metades % 2 === 0) return String(inteiro)
  return inteiro ? `${inteiro}½` : '½'
}
/** "meia casa", "1 casa", "1½ casas". */
export function casasPalavra(casas: number): string {
  const metades = Math.round(casas * 2)
  return metades === 1 ? 'meia casa' : metades === 2 ? '1 casa' : `${meioEmMeio(casas)} casas`
}
/** "meio bloco", "1 bloco", "2 blocos". */
export function blocosPalavra(blocos: number): string {
  const metades = Math.round(blocos * 2)
  return metades === 1 ? 'meio bloco' : metades === 2 ? '1 bloco' : `${meioEmMeio(blocos)} blocos`
}

/** Onde a peça ficou pousada nas frases do Construtor (nomes que a criança deu). */
export type ConstrutorApoio = { kind: 'chao' } | { kind: 'em-cima'; of: readonly string[] }

/** " Ficou no chão." ou " Ficou em cima do pilar 1." / "... de 2 peças." */
function ficou(apoio: ConstrutorApoio): string {
  if (apoio.kind === 'chao') return ' Ficou no chão.'
  return apoio.of.length === 1
    ? ` Ficou em cima ${deNome(apoio.of[0]!)}.`
    : ` Ficou em cima de ${apoio.of.length} peças.`
}

/** As medidas do Tamanho do Construtor e os adjetivos de cada uma ("mais alta", "mais curto"). */
export type ConstrutorMedidaId = 'comprimento' | 'largura' | 'altura' | 'tamanho' | 'grossura'
const MEDIDA_ADJ: Record<ConstrutorMedidaId, readonly [string, string]> = {
  comprimento: ['comprid', 'curt'],
  largura: ['larg', 'estreit'],
  altura: ['alt', 'baix'],
  tamanho: ['grand', 'pequen'],
  grossura: ['gross', 'fin'],
}

export const CONSTRUTOR_SCENE_COPY = {
  say: {
    hint: 'Toque numa peça na mesa para escolher, ou ponha uma peça nova.',
    chosen: (nome: string) => `${ONome(nome)} está escolhid${fim(nome)}.`,
    toMove: 'A mesa parou de girar. Escolha uma vista e mexa na peça.',
    toLook: 'Agora as peças ficam paradas. Gire a mesa e procure o que não aparece de frente.',
    lookTap: 'No Olhar as peças ficam paradas. Volte para Mexer para escolher.',
    lookRail: 'No Olhar as peças ficam paradas. Volte para Mexer para pôr uma peça.',
    view: {
      mesa: 'A mesa de novo, com as casas.',
      front: 'De frente dá para ver a altura. As peças se encostam?',
      right: 'De lado, o que fica escondido de frente?',
      top: 'De cima aparecem as casas. Em quais casas está cada peça?',
    },
    turned: 'A mesa girou ¼. As peças não mudaram de casa: confira nas letras.',
    two: 'Duas vistas juntas: mexa na mesa e confira de cima ao mesmo tempo.',
    boneco:
      'O boneco tem 2 blocos de altura e ocupa 1 casa. Use o mapa para levar o boneco aonde quer comparar.',
    bonecoOnly: 'O boneco é só para comparar: ele não entra no modelo.',
    bonecoMoved: (casas: string) => `O boneco foi para ${casas}.`,
    bonecoUp: (casas: string) =>
      `O boneco foi para ${casas} e subiu numa peça: ali não passa por baixo.`,
    bonecoUnder: (nome: string, altura: number, raspando: boolean) =>
      `O boneco está embaixo ${deNome(nome)}. ${capital(artigoDoNome(nome) === 'o' ? 'ele' : 'ela')} está a ${blocosPalavra(altura)} e o boneco tem 2: ${raspando ? 'passa raspando!' : 'passa com folga.'}`,
    measure: (nome: string) =>
      `Medir: toque em outra peça para contar as casas entre ${oNome(nome)} e ela.`,
    measureFirst: 'Medir: escolha uma peça e depois toque em outra.',
    measured: (a: string, b: string, dx: number, dz: number, boneco: boolean) => {
      const entre = `Entre ${oNome(a)} e ${oNome(b)}`
      const texto =
        dx < 0.01 && dz < 0.01
          ? 'Estão encostadas, sem casa entre elas.'
          : dz < 0.01
            ? `${entre} cabe${dx > 1.01 ? 'm' : ''} ${casasPalavra(dx)}, de lado.`
            : dx < 0.01
              ? `${entre} cabe${dz > 1.01 ? 'm' : ''} ${casasPalavra(dz)}, para a frente.`
              : `São ${casasPalavra(dx)} de lado e ${casasPalavra(dz)} para a frente.`
      return `${texto}${boneco ? ' O boneco ocupa 1 casa: passa entre elas?' : ' Ligue o Boneco para comparar.'}`
    },
    predictAsk: 'Antes de mudar: o que você espera?',
    predictRight: (explica: string) => `Você previu certo! ${explica}`,
    predictWrong: (resposta: string, explica: string) =>
      `Você disse "${resposta}". ${explica} Olhe de Cima para conferir.`,
    predictSkip: (explica: string) => `${explica} Da próxima vez, tente prever.`,
    way: {
      mover: 'Mover muda a casa. O tamanho e o giro ficam iguais.',
      tamanho: 'Tamanho muda as medidas. A casa fica a mesma.',
      girar: 'Girar muda para onde a peça aponta. A casa e o tamanho quase não mudam.',
      cor: (nome: string) => `Escolha a cor ${deNome(nome)}.`,
    },
    targetGroup: (grupo: string) => `Agora ${oNome(grupo)} mexe junto, com todas as peças.`,
    targetPiece: (nome: string) => `Agora só ${oNome(nome)} muda. O resto do grupo fica parado.`,
    moved: (quem: string, casas: string, apoio: ConstrutorApoio | null) =>
      `${ONome(quem)} foi para ${casas}.${apoio ? ficou(apoio) : ''}`,
    locked: (nome: string) =>
      `${ONome(nome)} está travad${fim(nome)}. Destrave em Partes para mudar.`,
    sized: (nome: string, medida: ConstrutorMedidaId, maior: boolean, blocos: number) =>
      `Ficou mais ${MEDIDA_ADJ[medida][maior ? 0 : 1]}${medida === 'tamanho' ? 'e' : fim(nome)}: ${blocosPalavra(blocos)}. A casa é a mesma?`,
    sizeMax: (casas: number) => `Não cresce mais: a mesa tem ${casas} casas.`,
    sizeMin: 'Meio bloco é o menor tamanho.',
    sizeTurned: 'A peça está virada ⅛. Gire de volta para mudar um lado, ou use Tudo ×2 e ÷2.',
    doubled: 'Tudo dobrou: a forma é a mesma, só maior. Compare com o boneco.',
    halved: 'Tudo ficou pela metade: a forma é a mesma, só menor.',
    tooSmall: 'Pela metade ficaria menor que meio bloco. Mude um lado de cada vez.',
    noRoom: 'Não cabe na mesa: ficaria grande demais.',
    turned1: (fracao: string, casas: string) => `Girou ${fracao} de volta. Agora ocupa ${casas}.`,
    laid: 'Deitou: a altura virou comprimento. Confira de Frente.',
    stood: 'Levantou: o comprimento virou altura. Agora ocupa menos casas.',
    alreadyLaid: (nome: string) => `Já está deitad${fim(nome)}.`,
    alreadyStood: 'Já está em pé.',
    copied: (casas: string) =>
      `A cópia foi para ${casas}. É igual: tamanho, cor e giro. Mude o nome dela.`,
    grouped: (nome: string, grupo: string) => `${ONome(nome)} entrou n${oNome(grupo)}.`,
    ungrouped: (nome: string) => `${ONome(nome)} saiu do grupo. Agora mexe sozinh${fim(nome)}.`,
    removed: (nome: string) =>
      `Tirei ${oNome(nome)}. O que estava em cima desceu? O Desfazer traz de volta.`,
    painted: (cor: string) => `Pintou de ${cor.toLowerCase()}.`,
    hidden: (nome: string) => `${ONome(nome)} sumiu da vista. Continua no modelo.`,
    shown: (nome: string) => `${ONome(nome)} voltou.`,
    lockedNow: (nome: string) => `${ONome(nome)} ficou travad${fim(nome)}: nada muda sem querer.`,
    unlocked: (nome: string) => `${ONome(nome)} foi destravad${fim(nome)}.`,
    added: (tipo: string, casas: string) =>
      `${ONome(tipo)} nov${fim(tipo)} está n${casas}. Escreva um nome que diga o que ${artigoDoNome(tipo) === 'o' ? 'ele' : 'ela'} é no modelo.`,
    factoryName: (nome: string) =>
      `Ainda está "${nome}". Escreva o que ${artigoDoNome(nome) === 'o' ? 'ele' : 'ela'} é no modelo, como "Degrau".`,
    renamed: (nome: string) => `Agora se chama ${nome}. O nome diz o que é no modelo?`,
    plan: {
      doing: (parte: string) => `Fazendo agora: ${noMeio(parte)}. Uma parte de cada vez.`,
      done: (parte: string) => `Feito: ${noMeio(parte)}. Qual é a próxima parte?`,
      again: (parte: string) => `${parte} voltou para fazer. O que mudou no plano?`,
      added: (parte: string) => `${parte} entrou no plano.`,
    },
    version: {
      noName: 'Escreva um nome que diga o que mudou, como "ponte mais alta".',
      saved: (nome: string) => `Guardei "${nome}". Dá para voltar a ela depois.`,
      savedDropped: (nome: string) => `Guardei "${nome}". A versão mais antiga saiu para caber.`,
      tooBig: 'Essa versão ficou grande demais para guardar dentro do projeto.',
      back: (nome: string) =>
        `Voltei a "${nome}". O que estava na mesa ficou guardado como "Antes de voltar a ${nome}".`,
      failed: 'Não deu para voltar a essa versão.',
    },
    image: {
      ready: 'A imagem foi baixada. Mostre para alguém!',
      failed: 'Não deu para fazer a imagem agora. Tente de novo.',
    },
    file: {
      ready: 'O arquivo do modelo foi baixado.',
    },
    check: 'A ferramenta confere o que dá para medir. O resto é com você.',
    undone: 'Voltou como era.',
    redone: 'Fez de novo.',
  },
  bar: {
    plan: 'Plano',
    versions: 'Versões',
    supports: 'Apoios',
    check: 'Conferir',
  },
  look: {
    group: 'Mexer ou olhar',
    move: 'Mexer',
    look: 'Olhar',
    views: 'De onde ver',
    view: { mesa: 'Mesa', front: 'Frente', right: 'Lado', top: 'Cima' },
    turn: 'Girar a mesa',
    looking: 'Olhando: as peças não mexem. Gire a mesa para ver de outro lado.',
  },
  stage: {
    mesa: 'A mesa vista de cima, de lado',
    front: 'A mesa vista de frente',
    right: 'A mesa vista de lado',
    top: 'A mesa vista de cima',
    map: { top: 'A mesa vista de cima, com as casas', front: 'A mesa vista de frente' },
    supports: 'Apoios do palco',
    two: '2 vistas',
    boneco: 'Boneco',
    measure: 'Medir',
    bonecoNote: 'Boneco · 2 blocos',
    heights: 'blocos',
  },
  predict: {
    region: 'Prever antes de mudar',
    tag: 'Prever',
    skip: 'Não sei, mostra',
    same: 'As mesmas de agora',
    other: 'Outras casas',
    fits: 'Cabe',
    noFit: 'Não cabe',
    turnSame: (quem: string, fracao: string) =>
      `Girando ${fracao}, ${quem} vai ocupar quais casas?`,
    turnNow: (quem: string, casas: string, fracao: string) =>
      `Hoje ${quem} está n${casas}. Girando ${fracao}, vai ocupar quais casas?`,
    sameExplain: (casas: string) => `Ficou nas mesmas casas: ${casas}. Mudou só para onde aponta.`,
    otherExplain: (casas: string) => `Agora ocupa ${casas}.`,
    double: (quem: string, casas: number) =>
      `Dobrando tudo, ${quem} ainda cabe na mesa de ${casas} casas?`,
    doubleFits: 'Coube: as medidas dobraram e a forma ficou igual.',
    doubleNoFit: (comprimento: number) =>
      `Não coube: ficaria com ${casasPalavra(comprimento)} de comprimento.`,
  },
  side: {
    tabs: 'O que mostrar',
    piece: 'Peça escolhida',
    parts: (n: number) => `Partes · ${n}`,
    none: 'Nenhuma peça escolhida',
    nameLabel: 'Nome da peça',
    rename: 'Mudar o nome da peça',
    ok: 'OK',
    target: 'Mexer em',
    only: (nome: string) => `Só ${oNome(nome)}`,
    group: (grupo: string) => `${ONome(grupo)}`,
    ways: 'Jeito de mexer',
    way: { mover: 'Mover', tamanho: 'Tamanho', girar: 'Girar', cor: 'Cor' },
    mapLabel: 'Mapa das casas da mesa',
    mapHint: (quem: string) => `Toque na casa onde ${quem} vai começar:`,
    casa: (nome: string, dentro: boolean) => `Casa ${nome}${dentro ? ', ocupada agora' : ''}`,
    measure: {
      comprimento: 'Comprimento',
      largura: 'Largura',
      altura: 'Altura',
      tamanho: 'Tamanho',
      grossura: 'Grossura',
    } satisfies Record<ConstrutorMedidaId, string>,
    less: (medida: string) => `Menos ${medida.toLowerCase()}`,
    more: (medida: string) => `Mais ${medida.toLowerCase()}`,
    sizeNote: 'Em blocos e meios blocos. A peça continua na mesma casa.',
    halve: 'Tudo menor ÷2',
    double: 'Tudo maior ×2',
    allNote: '"Tudo" muda as medidas juntas: a forma não estica.',
    spinNote: 'Em pé, virando para o lado:',
    spins: {
      quarterLeft: 'Girar ¼ de volta para a esquerda',
      quarterRight: 'Girar ¼ de volta para a direita',
      eighthLeft: 'Girar ⅛ de volta para a esquerda',
      eighthRight: 'Girar ⅛ de volta para a direita',
    },
    tip: 'Tombar:',
    lay: 'Deitar',
    stand: 'Levantar',
    front: 'A setinha amarela mostra a frente da peça.',
    colors: 'Cores',
    copy: 'Copiar',
    remove: 'Tirar',
    groupIn: (grupo: string) => `Pôr n${oNome(grupo)}`,
    groupNew: 'Começar um grupo',
    groupOut: 'Tirar do grupo',
    partsNote: 'Cada peça com o nome do que ela é. Um grupo mexe junto.',
    groupRow: (grupo: string) => `${grupo} (grupo)`,
    bonecoRow: 'Boneco (só para ver)',
    hide: (nome: string) => `Esconder ${nome}`,
    show: (nome: string) => `Mostrar ${nome}`,
    lock: (nome: string) => `Travar ${nome}`,
    unlock: (nome: string) => `Destravar ${nome}`,
    where: (casas: string, altura: number, apoio: string | null) =>
      `${capital(casas)} · ${altura > 0.01 ? `altura ${blocosPalavra(altura)}${apoio ? `, em cima ${apoio}` : ''}` : 'no chão'}`,
  },
  supports: {
    title: 'Apoios',
    close: 'Fechar',
    predict: 'Prever antes de mudar',
    predictText: 'Antes de girar ou dobrar, o Zappy pergunta o que vai acontecer.',
    two: '2 vistas',
    twoText: 'A mesa e o alto lado a lado.',
    platform: 'Apoios de uso',
  },
  plan: {
    title: (nome: string) => `Plano de ${nome}`,
    region: 'Plano do modelo',
    fromPensa: 'Veio do plano do jogo, no Pensa',
    columns: ['Fazer', 'Fazendo', 'Feito'] as const,
    item: (nome: string, coluna: string, proxima: string) =>
      `${nome}: ${coluna}. Passar para ${proxima}`,
    next: (proxima: string) => `Toque para passar para ${proxima}`,
    newLabel: 'Nova parte do plano',
    add: 'Pôr no plano',
    empty: 'Escreva as partes do modelo, uma de cada vez.',
  },
  versions: {
    title: 'Versões',
    count: (n: number, max: number) => `${n} de ${max}`,
    back: 'Voltar a esta',
    backLabel: (nome: string) => `Voltar à versão ${nome}`,
    nameLabel: 'Nome da versão',
    save: 'Guardar versão',
    note: 'Voltar a uma versão guarda antes o que está na mesa, para nada se perder. As versões ficam dentro do projeto.',
    image: 'Fazer imagem para mostrar',
    file: 'Baixar arquivo',
    today: (hora: string) => `hoje, ${hora}`,
  },
  check: {
    title: (nome: string) => `Conferir ${nome}`,
    done: 'feito',
    missing: 'falta',
    floating: 'Nada está flutuando no ar',
    floatingOk: 'Conferido: tudo encosta no chão ou numa peça',
    floatingNo: (nome: string) => `${ONome(nome)} está no ar. Leve para o chão ou para uma peça.`,
    floatingEmpty: 'Ponha uma peça na mesa',
    views: 'Olhei de Frente, de Lado e de Cima',
    viewsMissing: (faltam: string) => `Falta: ${faltam}`,
    names: 'Cada peça tem um nome que diz o que ela é',
    namesNo: (nome: string) => `Tem peça com nome de fábrica, como "${nome}"`,
    boneco: 'Comparei o tamanho com o boneco',
    bonecoNo: 'Ligue o Boneco e leve para perto do modelo',
    version: 'Guardei uma versão hoje',
    versionNo: 'Abra Versões e guarde uma',
    ok: 'Conferido',
    all: 'Tudo conferido. O modelo pode ir para o jogo!',
    left: (faltam: number, total: number) =>
      `Faltam ${faltam} de ${total}. Qual você resolve agora?`,
  },
} as const

/*
 * ⭐ O Molda do Inventor (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Inventor", 11 e 12
 * anos). As frases do protótipo aprovado, com os nomes que a criança deu às peças (artigo pelo
 * nome, `artigoDoNome`). Frase com texto da criança nunca vai para a voz da plataforma: quem
 * decide é a oficina (`phrase.own`). Medidas em blocos (1 bloco = 1 casa = 2 unidades da grade),
 * de meio em meio.
 */

export type InventorTarefaId = 'montar' | 'pintar' | 'animar' | 'conferir'
export type InventorVistaId = 'perspectiva' | 'frente' | 'lado' | 'cima' | 'quatro'
export type InventorCameraId = 'lado' | 'cima' | 'perspectiva'
export type InventorJeitoId = 'mover' | 'girar' | 'tamanho' | 'espelho'
export type InventorMovimentoId = 'nenhum' | 'girar' | 'balancar' | 'pular'
export type InventorApoioId = 'eixos' | 'graus' | 'casas' | 'sombra' | 'atalhos' | 'menosMov'
export type InventorPainelId = 'plano' | 'versoes' | 'registro' | 'arquivo' | 'apoios'
export type InventorCheckCopyId = 'tamanho' | 'visivel' | 'contato'

/** "1 bloco", "1½ blocos": o tamanho com a palavra. */
const blocos = (n: number) => blocosPalavra(n)
/** "a, b e c". */
export function listaComE(itens: readonly string[]): string {
  if (itens.length < 2) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
}

export const INVENTOR_SCENE_COPY = {
  say: {
    hint: 'Escolha uma peça e mude uma coisa por vez. Compare com o robô ao lado.',
    tarefa: {
      montar: 'Montar: escolha uma peça e mude uma coisa por vez.',
      pintar: 'Pintar: uma cor por peça, ou só no topo.',
      animar: 'Animar: um movimento simples por peça, que se repete.',
      conferir: 'Conferir no jogo: o tamanho, o que a câmera mostra e onde o jogo encosta.',
    },
    vista: {
      perspectiva: 'Perspectiva. Mudar a vista não mexe em nenhuma peça.',
      frente: 'Vista de frente. Mudar a vista não mexe em nenhuma peça.',
      lado: 'Vista de lado. Mudar a vista não mexe em nenhuma peça.',
      cima: 'Vista de cima. Mudar a vista não mexe em nenhuma peça.',
      quatro: 'As quatro vistas juntas: escolha uma peça e veja onde ela está em cada uma.',
    },
    camera: (nome: string) =>
      `Câmera do jogo: ${nome.toLowerCase()}. A caixa de contato não muda com a câmera.`,
    roboOn: 'O robô do jogo fica ao lado, como régua: 1 casa de largura e 2 blocos de altura.',
    roboOff: 'O robô saiu da mesa.',
    esbocoOn: 'O esboço do Pinta fica atrás da vista de frente. Compare as medidas com ele.',
    esbocoOutra: 'O esboço aparece na vista de Frente. Troque a vista embaixo do palco.',
    esbocoOff: 'O esboço saiu.',
    esbocoEscolha: 'Escolha um desenho do Pinta para pôr atrás da vista de frente.',
    esbocoFalhou: 'Não deu para abrir esse desenho do Pinta.',
    chosen: (nome: string) => `Escolhida: ${nome}. Mude uma coisa por vez.`,
    chosenGroup: (grupo: string, nomes: readonly string[]) =>
      `Grupo ${grupo}: ${listaComE(nomes)}.`,
    noPiece: 'Escolha uma peça primeiro: toque nela na mesa ou em Partes.',
    added: (nome: string, casas: string) =>
      `${nome} entrou ${casas}. Dê um nome que diga a função dela.`,
    locked: (nome: string) => `A peça ${nome} está travada. Destrave em Partes para mudar.`,
    lockedGroup: (nome: string) => `O grupo ${nome} está travado. Destrave em Partes para mudar.`,
    jeito: {
      mover: 'Cada toque anda meio bloco. A vista não muda: só a peça sai do lugar.',
      girar:
        'Girar muda a peça. Para olhar de outro lado sem mexer em nada, troque a vista embaixo do palco.',
      tamanho: 'Cada medida muda sozinha, de meio em meio bloco. Compare com o robô para conferir.',
      tamanhoProporcao: 'Com a proporção mantida, as três medidas mudam juntas, na mesma conta.',
      espelho:
        'Com o espelho de montagem, o que você faz num braço ou numa hélice aparece igual do outro lado.',
    },
    moved: (nome: string, como: string) => `${ONome(nome)} ${como}.`,
    mirrored: ' O espelho fez o mesmo do outro lado.',
    floor: 'Já está no chão: não dá para descer mais.',
    edge: 'Ali já é a borda da mesa.',
    sized: (adj: string) => `A peça ficou ${adj}.`,
    proportion: 'As três medidas mudaram juntas: a proporção ficou igual.',
    sizeMin: 'Meio bloco é o menor tamanho.',
    sizeMax: 'Não cresce mais: passaria da mesa.',
    sizeTurned:
      'A peça está girada ⅛. Gire de volta para mudar uma medida só, ou mantenha a proporção.',
    proportionOn: 'Agora as três medidas mudam juntas.',
    proportionOff: 'Agora cada medida muda sozinha.',
    mirrorOn: 'Espelho de montagem ligado: braços e hélices mudam juntos, um de cada lado.',
    mirrorOff: 'O espelho de montagem desligou: cada lado muda sozinho.',
    hidden: (nome: string) => `A peça ${nome} sumiu da mesa. Ela continua no modelo.`,
    shown: (nome: string) => `A peça ${nome} voltou.`,
    lockedNow: (nome: string) => `A peça ${nome} ficou travada.`,
    unlocked: (nome: string) => `A peça ${nome} pode mudar de novo.`,
    groupLockedNow: (nome: string) => `O grupo ${nome} ficou travado.`,
    groupUnlocked: (nome: string) => `O grupo ${nome} pode mudar de novo.`,
    grouped: (nome: string, grupo: string) => `A peça ${nome} entrou no grupo ${grupo}.`,
    ungrouped: (nome: string) => `A peça ${nome} saiu do grupo.`,
    renamed: (nome: string) => `Agora se chama ${nome}. O nome diz a função da peça?`,
    removed: (nome: string) => `Tirei ${oNome(nome)}. O Desfazer traz de volta.`,
    painted: (alvo: string, cor: string) => `Pintou ${alvo} de ${cor}.`,
    noTop: 'Essa forma não tem um topo separado: pintei a peça inteira.',
    finish: (nome: string, acabamento: string) => `${nome}: ${acabamento.toLowerCase()}.`,
    motion: (nome: string, movimento: string) =>
      `${nome}: ${movimento.toLowerCase()}. Toque em Ver mexer.`,
    motionNone: (nome: string) => `${nome}: parada.`,
    motionLocked: 'Essa peça está travada: destrave para dar um movimento.',
    noMotion: 'Escolha uma peça com movimento para ver mexer.',
    checked: (titulo: string) => `${titulo}: conferido. Agora é algo que você viu.`,
    unchecked: 'Desmarcado.',
    checkWait: 'Espere um instante: estou medindo o modelo de agora.',
    contactOff: (nome: string) =>
      `${nome} ficou fora do contato. No jogo, só o resto do modelo encosta.`,
    contactOn: (nome: string) => `${nome} voltou para o contato.`,
    usarBloqueado: (faltam: readonly string[]) => `Falta conferir: ${listaComE(faltam)}.`,
    usarFeito: (camera: string) => `O modelo foi para o jogo, com a câmera ${camera}.`,
    usarGuardado: 'Guardado. No Estúdio, traga o modelo pelo "Trazer do Molda".',
    usarFalhou: 'Não deu para guardar agora. Tente de novo.',
    undone: 'Voltou como era.',
    redone: 'Fez de novo.',
    plan: {
      state: (parte: string, estado: string) => `${parte}: ${estado.toLowerCase()}.`,
      waits: (dependencia: string) =>
        `Esta parte espera ${dependencia}. Dá para começar, mas confira essa parte antes de terminar.`,
      empty: 'Escreva a parte e como você vai saber que ficou pronta.',
      added: 'Parte nova. Ela depende da última; troque se não for assim.',
    },
    version: {
      noName: 'Dê um nome que diga o que esta versão tem de diferente.',
      saved: (nome: string) => `Versão "${nome}" guardada.`,
      tooBig: 'Essa versão ficou grande demais para guardar dentro do projeto.',
      back: (nome: string) =>
        `Voltou a ${nome}. O que estava antes ficou guardado como "Antes de voltar a ${nome}".`,
      failed: 'Não deu para voltar a essa versão.',
      compare: (nome: string, vista: string) =>
        `Comparando ${nome}, ${vista}. Marque os critérios nas duas.`,
    },
    test: {
      empty: 'Escreva o que você acha que vai acontecer. Pode começar com "Acho que".',
      saved: 'Hipótese guardada. Teste e volte para marcar o que viu.',
      starter: 'Pode mudar as palavras antes de guardar.',
      heard: 'Ouvi assim. Confira o texto antes de guardar: ele fica do jeito que você falou.',
      closed: 'Registrado. O que você viu fica junto da hipótese.',
    },
    credit: {
      empty: (dica: string) => `Escreva ${dica.toLowerCase()}.`,
      saved: 'Crédito guardado. Fica no arquivo e vai com o modelo para o Estúdio.',
    },
    file: {
      json: 'O arquivo editável foi para Downloads. Você pode abrir de novo aqui.',
      glb: 'O modelo para o jogo foi para Downloads.',
      glbFailed: 'Não deu para fazer o modelo para o jogo agora.',
      restored: (nome: string) => `"${nome}" voltou como uma criação nova em Minhas criações.`,
      restoreFailed: 'Esse arquivo não abriu. Confira se é um .molda.json.',
    },
  },
  rail: 'Peças para pôr na mesa',
  railTitle: 'Peças',
  railAdd: (nome: string) => `Pôr ${nome.toLowerCase()} na mesa`,
  bar: {
    plan: 'Plano',
    versions: 'Versões',
    log: 'Registro',
    file: 'Arquivo',
    supports: 'Apoios',
  },
  tarefas: {
    group: 'Tarefa',
    montar: 'Montar',
    pintar: 'Pintar',
    animar: 'Animar',
    conferir: 'Conferir no jogo',
  },
  stage: {
    esboco: 'Esboço',
    esbocoTitle: 'Esboço do Pinta atrás da vista de frente',
    esbocoLista: 'Desenhos do Pinta',
    esbocoVazio: 'Ainda não há desenhos no Pinta.',
    robo: 'Robô ao lado',
    roboTitle: 'O robô do jogo como régua de tamanho',
    label: (vista: string, nome: string) => `Vista ${vista.toLowerCase()} de ${nome}`,
    comEsboco: ' · com o esboço do Pinta',
    quadro: { perspectiva: 'Perspectiva', frente: 'Frente', lado: 'Lado', cima: 'Cima' },
  },
  vistas: {
    rotulo: 'Vista',
    nota: 'Mudar a vista não muda a peça.',
    perspectiva: 'Perspectiva',
    frente: 'Frente',
    lado: 'Lado',
    cima: 'Cima',
    quatro: '4 vistas',
  },
  cameras: {
    rotulo: 'Câmera do jogo',
    nota: 'A câmera não muda o contato.',
    lado: 'De lado',
    cima: 'De cima',
    perspectiva: 'Perspectiva',
    palco: { lado: 'de lado', cima: 'de cima', perspectiva: 'em perspectiva' },
  },
  side: {
    painel: {
      montar: 'Painel de montar',
      pintar: 'Painel de pintar',
      animar: 'Painel de animar',
      conferir: 'Painel de conferir no jogo',
    },
    escolhida: 'Escolhida',
    nenhuma: 'Nenhuma peça escolhida',
    grupo: (nome: string) => `grupo ${nome}`,
    rename: 'Mudar o nome da peça',
    renameLabel: 'Nome da peça',
    renameOk: 'Pronto',
    onde: (casas: string, altura: number) =>
      `${casas}, ${altura < 0.01 ? 'no chão' : `a ${blocos(altura)} do chão`}`,
    eixos: (x: string, y: string, z: string) => ` · x ${x} y ${y} z ${z}`,
    relacao: (outra: string, partes: readonly string[]) =>
      `Em relação ${artigoDoNome(outra) === 'a' ? 'à' : 'ao'} ${noMeio(outra)}: ${partes.join(', ')}.`,
    jeitos: 'Mexer na peça',
    jeito: { mover: 'Mover', girar: 'Girar', tamanho: 'Tamanho', espelho: 'Espelho' },
    mover: {
      esquerda: '← Esquerda',
      direita: 'Direita →',
      tras: '↑ Para trás',
      frente: '↓ Para a frente',
      subir: 'Subir',
      descer: 'Descer',
    },
    girar: {
      menos: (fracao: string) => `↺ ${fracao}`,
      mais: (fracao: string) => `↻ ${fracao}`,
      rotulo: (sentido: 'menos' | 'mais', fracao: string) =>
        `Girar ${fracao} para a ${sentido === 'menos' ? 'esquerda' : 'direita'}`,
    },
    medidas: { largura: 'Largura', altura: 'Altura', fundo: 'Fundo' },
    menor: (medida: string) => `${medida} menor`,
    maior: (medida: string) => `${medida} maior`,
    proporcao: 'Manter a proporção',
    espelho: 'Espelho de montagem',
    par: (nome: string) => `Par: ${nome}.`,
    semPar: 'Esta peça não tem par do outro lado.',
    comparar: 'Comparar a mudança',
    agora: (medidas: string, casas: string, giro: string) =>
      `Agora: ${medidas}, ${casas}, ${giro}. Mude algo e compare aqui.`,
    roboMede: ' O robô tem 1 × 2 × 1.',
    antesAgora: (
      antes: string,
      casasAntes: string,
      agora: string,
      casasAgora: string,
      mudou: readonly string[],
      igual: readonly string[],
    ) =>
      `Antes: ${antes}, ${casasAntes}. Agora: ${agora}, ${casasAgora}. ${
        mudou.length
          ? `Mudou: ${listaComE(mudou)}. Ficou igual: ${listaComE(igual)}.`
          : 'Voltou a ficar como era.'
      }`,
    aspectos: {
      lugar: 'o lugar',
      tamanho: 'o tamanho',
      proporcao: 'a proporção',
      direcao: 'a direção',
    },
    afeta: (velhas: number) =>
      `Isso também muda: o tamanho e o contato no jogo.${
        velhas
          ? ` ${velhas} ${velhas === 1 ? 'conferência ficou' : 'conferências ficaram'} para conferir de novo.`
          : ''
      }`,
    irConferir: 'Conferir no jogo',
    partes: 'Partes',
    grupoLinha: (nome: string, n: number) => `${nome} (${n})`,
    olho: (escondida: boolean, nome: string) => `${escondida ? 'Mostrar' : 'Esconder'} ${nome}`,
    olhoGrupo: (escondido: boolean, nome: string) =>
      `${escondido ? 'Mostrar' : 'Esconder'} o grupo ${nome}`,
    cadeado: (travada: boolean, nome: string) => `${travada ? 'Destravar' : 'Travar'} ${nome}`,
    cadeadoGrupo: (travado: boolean, nome: string) =>
      `${travado ? 'Destravar' : 'Travar'} o grupo ${nome}`,
    novoGrupo: 'Novo grupo com esta peça',
    porNoGrupo: (grupo: string) => `Pôr no grupo ${grupo}`,
    tirarDoGrupo: 'Tirar do grupo',
    tirar: 'Tirar a peça',
    pintarAlvo: 'Onde pintar',
    pintarPeca: 'A peça inteira',
    pintarTopo: 'Só o topo',
    cores: 'Cores',
    coresProjeto: 'Cores do projeto',
    coresProjetoNota: '· as mesmas do Pinta',
    acabamento: 'Acabamento',
    fosco: 'Fosco',
    brilho: 'Com brilho',
    pintarNota:
      'Uma cor por peça ou só no topo. Texturas e pintura pixel a pixel ficam para depois.',
    movimentoPara: (nome: string) => `Um movimento para ${nome}`,
    movimentos: { nenhum: 'Parada', girar: 'Girar', balancar: 'Balançar', pular: 'Pular' },
    velocidade: 'Velocidade',
    devagar: 'Mais devagar',
    rapido: 'Mais rápido',
    voltas: (n: string, um: boolean) => `${n} ${um ? 'volta' : 'voltas'} por segundo`,
    vezes: (n: string, um: boolean) => `${n} ${um ? 'vez' : 'vezes'} por segundo`,
    verMexer: 'Ver mexer',
    parar: 'Parar',
    umPasso: 'Um passo',
    oQueMexe: 'O que mexe neste modelo',
    mexeLinha: (nome: string, movimento: string, vel: string) =>
      `${nome}: ${movimento.toLowerCase()}, ${vel} por segundo`,
    nadaMexe: 'Nada mexe ainda.',
    animarNota:
      'Cada peça tem um movimento simples, que se repete. Ossos e passos de personagem ficam para depois.',
  },
  conferir: {
    titulo: 'Conferir no jogo',
    nota: 'A câmera do jogo e a caixa de contato são coisas separadas. Confira uma de cada vez.',
    titulos: { tamanho: 'Tamanho', visivel: 'O que a câmera mostra', contato: 'Contato' },
    estados: { hipotese: 'Hipótese', conferido: 'Conferido', mudou: 'Mudou depois' },
    botao: { hipotese: 'Conferi', conferido: 'Conferido ✓', mudou: 'Conferir de novo' },
    hipotese: (texto: string) => `Sua hipótese: ${texto}`,
    tamanho: (l: string, a: string, f: string, vezes: string) =>
      `De ponta a ponta, o modelo tem ${l} de largura, ${a} de altura e ${f} de fundo. O robô tem 1 × 2 × 1: o modelo fica ${vezes} vezes mais largo que ele.`,
    tamanhoVazio: 'Ponha uma peça na mesa para medir.',
    mostra: (camera: string, vistas: number, total: number, escondidas: readonly string[]) =>
      `${capital(camera)}, aparecem ${vistas} de ${total} ${total === 1 ? 'peça' : 'peças'}.${
        escondidas.length
          ? ` Fica escondida: ${listaComE(escondidas)}.`
          : ' Nenhuma fica escondida.'
      }`,
    contatoInteiro: (largura: string) =>
      `A caixa de contato vai de ponta a ponta: ${largura} de largura. O modelo encosta por qualquer peça.`,
    contatoCorpo: (largura: string, fora: readonly string[]) =>
      `Contato só no corpo: sem ${listaComE(fora)}, a caixa tem ${largura} de largura.`,
    contatoAcao: (nome: string) => `${nome} fora do contato`,
    contatoEscolha: 'Escolha uma peça para tirar do contato',
    contatoTitulo: 'Contato só no corpo',
    peso: (kb: number, cabe: boolean) =>
      `O modelo para o jogo tem cerca de ${kb} KB: ${cabe ? 'cabe no jogo.' : 'grande demais para o jogo.'}`,
    pesoMedindo: 'Medindo o peso do modelo para o jogo…',
    pesoFalhou: 'Não deu para medir o peso agora.',
    usar: 'Usar no jogo',
    faltam: { tamanho: 'o tamanho', visivel: 'o que a câmera mostra', contato: 'o contato' },
  },
  panels: {
    close: 'Fechar',
    plano: {
      titulo: 'Plano',
      resumo: (feitas: number, total: number) => `${feitas} de ${total} partes feitas`,
      nota: 'As partes vieram da missão do Pensa. Cada uma diz do que depende e como você confere que ficou pronta.',
      notaPropria:
        'Escreva as partes do modelo. Cada uma diz do que depende e como você confere que ficou pronta.',
      estados: { fazer: 'Fazer', fazendo: 'Fazendo', feito: 'Feito' },
      avancar: (nome: string, estado: string) => `${nome}: ${estado}. Avançar`,
      espera: (nome: string) => `Espera: ${nome}`,
      depende: (nome: string) => `Depende de: ${nome} ✓`,
      comoConfiro: (texto: string) => `Como confiro: ${texto || 'escreva como vai conferir'}`,
      estimei: (n: number) => `Estimei ${n} ${n === 1 ? 'aula' : 'aulas'}`,
      levou: (n: number, m: number) =>
        `Estimei ${n} ${n === 1 ? 'aula' : 'aulas'}, levou ${m} ${m === 1 ? 'aula' : 'aulas'}.`,
      menos: 'Estimar menos aulas',
      mais: 'Estimar mais aulas',
      nova: 'Nova parte',
      como: 'Como confiro',
      dependeDe: 'Depende de',
      nenhuma: 'Nenhuma',
      por: 'Pôr no plano',
    },
    versoes: {
      titulo: 'Versões',
      conta: (n: number, max: number) => `${n} de ${max}`,
      agora: 'Agora',
      semGuardar: 'sem guardar',
      comparar: 'Comparar',
      compararLabel: (nome: string) => `Comparar ${nome}`,
      voltar: 'Voltar a esta',
      voltarLabel: (nome: string) => `Voltar à versão ${nome}`,
      deQualLado: 'Comparar de qual lado',
      lados: { frente: 'De frente', cima: 'De cima' },
      ladoFrase: { frente: 'de frente', cima: 'de cima' },
      criterios: { jogo: 'Cabe no jogo', ideia: 'Parece com a ideia' },
      criteriosNota: 'Marque os critérios nas duas: assim a escolha fica explicada.',
      nome: 'Nome da versão',
      porque: 'O que mudou e por quê (se quiser)',
      guardar: 'Guardar versão',
      hoje: (hora: string) => `hoje, ${hora}`,
      desenho: (nome: string, lado: string) => `${nome}, ${lado}`,
    },
    registro: {
      titulo: 'Registro de testes',
      nota: 'Hipótese é o que você acha que vai acontecer. Conferido é o que você testou e viu.',
      estados: {
        aberta: 'Hipótese',
        confirmou: 'Conferido: confirmou',
        naoConfirmou: 'Conferido: não confirmou',
      },
      ligada: (conferencia: string) => `Ligada a: ${conferencia}, em Conferir no jogo`,
      viu: (texto: string) => `O que vi: ${texto}`,
      confirmou: 'Testei: confirmou',
      naoConfirmou: 'Testei: não confirmou',
      viuConfirmou: 'Testei e aconteceu o que eu achava.',
      viuNao: 'Testei e não foi assim. Vale outra hipótese.',
      comecos: 'Começar de uma ideia',
      nova: 'Nova hipótese',
      placeholder: 'Acho que…',
      falar: 'Falar a hipótese',
      guardar: 'Guardar',
      hoje: 'hoje',
      ontem: 'ontem',
      inicios: {
        montar: [
          ['Acho que, de cima, uma peça esconde outra.', 'visivel'],
          ['Acho que o modelo passa da mesa.', null],
        ],
        pintar: [
          ['Acho que o topo claro aparece melhor de cima.', 'visivel'],
          ['Acho que as cores combinam com o desenho do Pinta.', null],
        ],
        animar: [
          ['Acho que 2 voltas por segundo parece rápido demais.', null],
          ['Acho que, mexendo, uma peça encosta na outra.', null],
        ],
        conferir: [
          ['Acho que o modelo fica grande demais perto do robô.', 'tamanho'],
          ['Acho que o jogo encosta nas pontas do modelo.', 'contato'],
        ],
      } as Record<InventorTarefaId, ReadonlyArray<readonly [string, InventorCheckCopyId | null]>>,
    },
    arquivo: {
      titulo: 'Arquivo e créditos',
      ficha: {
        arquivo: 'Arquivo',
        formato: 'Formato',
        tamanho: 'Tamanho',
        mudou: 'Mudou',
        autoria: 'Autoria',
      },
      formato: 'Molda editável: peças, grupos e versões',
      autoria: (apelido: string) => `${apelido} (o seu apelido)`,
      autoriaSem: 'Você',
      baixar: 'Baixar o editável',
      glb: 'Modelo para o jogo',
      glbNota:
        'O .glb é o que o jogo usa. A versão editável continua aqui, com peças, grupos e versões.',
      trazer: 'Trazer de volta um arquivo seu',
      trazerNota: 'Um .molda.json que você baixou antes volta como uma criação nova.',
      creditos: 'Créditos e referências',
      tipoGrupo: 'Tipo do crédito',
      tipos: { mim: 'Feito por mim', reuso: 'Reutilizado', ajuda: 'Ajuda recebida' },
      dicas: { mim: 'O que você fez', reuso: 'De onde veio', ajuda: 'Quem ajudou e como' },
      creditoLabel: 'De onde veio ou quem ajudou',
      guardar: 'Guardar',
      semCreditos: 'Ainda não há créditos.',
    },
    apoios: {
      titulo: 'Apoios',
      itens: {
        eixos: [
          'Eixos e números',
          'x, y e z contados a partir do canto da casa A1. Nunca dá número negativo.',
        ],
        graus: ['Giros em graus', '90° e 45° no lugar de ¼ e ⅛.'],
        casas: ['Casas na mesa', 'Letras e números nas bordas da mesa.'],
        sombra: ['Sombra no chão', 'Mostra onde fica a peça que está no alto.'],
        atalhos: ['Atalhos na tela', 'As letras no rodapé.'],
        menosMov: ['Menos movimento', 'Ver mexer anda um passo por toque.'],
      } as Record<InventorApoioId, readonly [string, string]>,
      plataforma: 'Apoios de uso',
    },
  },
  footer: {
    zappy: 'Zappy',
    ouvir: 'Ouvir a dica',
    atalhos: { mover: 'mover', girar: 'girar', tamanho: 'tamanho', vistas: 'vistas' },
  },
  giro: {
    sem: 'sem giro',
    graus: (g: number) => `girada ${g}°`,
    fracao: {
      45: 'girada ⅛',
      90: 'girada ¼',
      135: 'girada ⅜',
      180: 'girada meia volta',
      225: 'girada ⅝',
      270: 'girada ¾',
      315: 'girada ⅞',
    } as Record<number, string>,
  },
  mover: {
    esquerda: 'foi para a esquerda',
    direita: 'foi para a direita',
    tras: 'foi para trás',
    frente: 'veio para a frente',
    subir: 'subiu meio bloco',
    descer: 'desceu meio bloco',
  },
  girou: (fracao: string, sentido: 'menos' | 'mais') =>
    `girou ${fracao} para a ${sentido === 'menos' ? 'esquerda' : 'direita'}`,
  medidaAdj: {
    largura: ['mais larga', 'mais estreita'],
    altura: ['mais alta', 'mais baixa'],
    fundo: ['mais funda', 'mais rasa'],
  } as const,
  relacao: {
    mesmaAltura: 'na mesma altura',
    emCima: 'em cima',
    embaixo: 'embaixo',
    maisAlta: 'mais alta',
    maisBaixa: 'mais baixa',
    centrada: 'centrada',
    lado: (esquerda: boolean, casas: string) =>
      `${esquerda ? 'à esquerda' : 'à direita'}, a ${casas} de distância`,
    mesmoFundo: 'no mesmo fundo',
    tras: 'mais para trás',
    frente: 'mais para a frente',
  },
} as const

// ---------------------------------------------------------------------------------------------
// ⭐ O Molda do Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda para o Arquiteto")
// A MESMA oficina (`FaiscaSceneWorkshop band="arquiteto"`) com as partes do Inventor e as do
// Arquiteto. Frases do protótipo; sem travessão. Texto da criança (nomes de peças, decisões)
// NUNCA vai para a voz da plataforma: as frases que o levam saem com `own`.
// ---------------------------------------------------------------------------------------------

export type ArquitetoTarefaId = 'montar' | 'prever' | 'relacoes' | 'pintar' | 'animar' | 'conferir'
export type ArquitetoReferencialId = 'mundo' | 'peca' | 'vista'

export const ARQUITETO_SCENE_COPY = {
  stageLabel: (vista: string, name: string) => `${name}, vista ${vista}`,
  tarefas: {
    group: 'Tarefa',
    montar: 'Montar',
    prever: 'Prever',
    relacoes: 'Relações',
    pintar: 'Pintar',
    animar: 'Animar',
    conferir: 'Conferir',
  },
  coluna: {
    montar: 'Peça e referencial',
    prever: 'Prever uma sequência',
    relacoes: 'Relações entre as peças',
    pintar: 'Pintar',
    animar: 'Animar',
    conferir: 'Conferir no jogo',
  },
  dica: {
    montar: 'Escolha uma peça e o referencial. Os eixos aparecem no palco.',
    prever:
      'Monte a sequência, marque a previsão e só então aplique. Errar a previsão também ensina.',
    relacoes: 'As relações são conferidas a cada mudança. A quebrada sobe para o topo.',
    pintar: 'Peça inteira ou só o topo, com as cores do projeto.',
    animar: 'Escolha o ponto de giro antes das poses.',
    conferir: 'Cada critério diz em qual vista ele aparece.',
  },
  referencial: {
    rotulo: 'Referencial',
    chip: {
      mundo: 'Referencial: mundo',
      peca: 'Referencial: da peça',
      vista: 'Referencial: da vista',
    },
    nome: { mundo: 'Mundo', peca: 'Da peça', vista: 'Da vista' },
    explica: {
      mundo: 'X, Y e Z da mesa: o zero é o centro da mesa. Não mudam quando a peça gira.',
      peca: 'Os eixos andam com a peça. Depois de girar ¼ de volta, o X dela aponta para outro lado.',
      vista: 'Direita e cima da tela, e Z vindo para você. Mudam quando você troca de vista.',
    },
    dica: {
      mundo: 'Eixos do mundo desenhados no palco.',
      peca: 'Eixos da peça desenhados no palco.',
      vista: 'Eixos da vista desenhados no palco.',
    },
  },
  escolhida: 'Escolhida',
  escolherOutra: 'Toque numa peça no palco para escolher outra.',
  semPeca: 'Escolha uma peça no palco.',
  /** No lugar do nome de uma peça que já saiu do modelo (relação velha). */
  pecaSumiu: 'peça que saiu',
  numeros: {
    rotulo: 'Posição e giro, em blocos',
    giro: 'Giro Y',
    vista: ['Direita', 'Cima', 'Para você', 'Giro'] as const,
    notaMundo:
      'Com o zero no centro da mesa, o lado esquerdo tem X negativo e o de trás, Z negativo.',
    notaPeca:
      'No referencial da peça ela é sempre a origem dela mesma: o que muda é para onde os eixos apontam.',
    notaVista: 'A vista não tem números fixos: só direções na tela.',
  },
  mover: {
    rotulo: (ref: string) => `Mover meio bloco em ${ref}`,
    eixo: (eixo: 'X' | 'Z', ref: 'mundo' | 'peca', sinal: 1 | -1) =>
      `${sinal > 0 ? '+' : '−'}${eixo} ${ref === 'peca' ? 'da peça' : 'do mundo'}`,
    feito: (nome: string, eixo: string) => `${nome} andou meio bloco em ${eixo}.`,
  },
  vistas: {
    rotulo: 'O que esta vista não mostra',
    perspectiva: ['O lado de trás: as costas das peças e o que fica atrás delas.'],
    frente: ['A profundidade: peças em fundos diferentes parecem coladas.'],
    lado: ['A largura: peças lado a lado parecem uma só.'],
    cima: ['As alturas: tudo vira chão.'],
    quatro: ['Cada vista pequena esconde uma coisa: compare as quatro.'],
    escondida: (nome: string) => `${nome} fica escondida atrás de outra peça.`,
    alturas: (a: string, b: string) =>
      `${a} e ${b} estão em alturas diferentes, e daqui parecem iguais.`,
    nota: 'Cada vista mostra uma coisa e esconde outra. Confira uma relação na vista que a mostra.',
  },
  guardia: {
    botao: 'Guardiã ao lado',
    titulo: 'Escolha a personagem do Pinta',
    on: 'A Guardiã do Pinta ao lado, com 2 blocos: a referência de tamanho do jogo.',
    off: 'Guardiã escondida. Ela não entra no modelo nem no .glb.',
    falhou: 'Não deu para abrir esse desenho. Escolha outro.',
    alt: 'A personagem do Pinta ao lado do modelo, com 2 blocos de altura',
    semDesenho: 'Sem desenho do Pinta: a régua de 2 blocos fica ao lado.',
  },
  prever: {
    rotulo: (nome: string) => `Sequência de transformações: ${nome}`,
    explica: 'Monte a sequência, marque onde acha que a peça vai parar e só então aplique.',
    girar: 'Girar ¼ de volta em Y',
    moverEm: (ref: 'mundo' | 'peca') =>
      `Mover 2 blocos em X ${ref === 'peca' ? 'da peça' : 'do mundo'}`,
    refBotao: { mundo: 'Mundo', peca: 'Da peça' },
    trocarOrdem: 'Trocar a ordem dos passos',
    previsao: 'Minha previsão',
    opcoesRotulo: 'Onde a peça vai parar',
    opcoesNota: 'Vistos de cima: o ponto é onde a peça está agora, o retângulo é onde ela para.',
    opcao: (letra: string) => `Previsão ${letra}`,
    aplicar: 'Aplicar a sequência',
    marqueAntes: 'Marque uma previsão antes',
    desfazer: 'Desfazer para prever de novo',
    registro: 'Registro das previsões',
    semRegistro: 'Nenhuma previsão ainda.',
    bateu: (p: string, r: string) => `Você previu ${p} e deu ${r}.`,
    outra: (p: string, r: string) => `Você previu ${p}, deu ${r}.`,
    /** O resultado fora das três opções (mover primeiro no X de uma peça já girada). */
    nenhuma: 'outro lugar',
    porque: {
      peca: 'Depois de girar, o X da peça aponta para outro lado. Mover em X da peça leva a peça para lá. Experimente mover em X do mundo ou trocar a ordem.',
      moverPrimeiro:
        'Movendo primeiro, o X da peça ainda é o de antes do giro: a peça anda e só depois gira.',
      mundo: 'Em X do mundo, a peça anda para a direita da mesa, não importa para onde aponta.',
    },
    registroTexto: (p: string, r: string, ordem: 'girar' | 'mover', ref: 'mundo' | 'peca') =>
      `Previ ${p}, deu ${r}. ${ordem === 'girar' ? 'Girar, depois mover' : 'Mover, depois girar'} em X ${ref === 'peca' ? 'da peça' : 'do mundo'}.`,
    say: {
      ordem: 'Ordem trocada. Será que o resultado muda?',
      ref: (ref: 'mundo' | 'peca') =>
        `O passo de mover agora usa o X ${ref === 'peca' ? 'da peça' : 'do mundo'}. Refaça a previsão.`,
      marcada: (letra: string) => `Previsão ${letra} marcada em roxo no palco. Agora aplique.`,
      primeiro: 'Primeiro a previsão: onde a peça vai parar?',
      bateu: 'A previsão bateu com o resultado.',
      outra: 'O resultado foi outro. Compare a peça com o contorno roxo.',
      desfeito: 'Desfeito. A peça voltou; a previsão continua marcada.',
      fantasma: 'Isto é a sua previsão, não a peça.',
      recusa: 'Assim a peça sairia da mesa. Escolha outra peça ou mude a sequência.',
    },
  },
  relacoes: {
    rotulo: 'Relações que o modelo precisa manter',
    explica: 'Conferidas a cada mudança. Quando uma quebra, ela sobe para o topo.',
    nova: 'Nova relação',
    novaRotulo: 'Nova relação entre duas peças',
    primeira: 'Primeira peça',
    segunda: 'Segunda peça',
    tipo: 'Tipo',
    guardar: 'Guardar a relação',
    cancelar: 'Cancelar',
    tirar: (nome: string) => `Tirar a relação ${nome}`,
    vazio: 'Nenhuma relação ainda. Escolha duas peças e o tipo.',
    tipos: {
      encostadas: 'encostadas',
      alinhadas: 'alinhadas',
      mesmaAltura: 'mesma altura',
      espelhadas: 'espelhadas',
      apoiada: 'apoiada',
    },
    nome: {
      encostadas: (a: string, b: string) => `${a} encostada em ${b}`,
      alinhadas: (a: string, b: string) => `${a} alinhada com ${b}`,
      mesmaAltura: (a: string, b: string) => `${a} na mesma altura de ${b}`,
      espelhadas: (a: string, b: string) => `${b} espelha ${a}`,
      apoiada: (a: string, b: string) => `${a} em cima de ${b}`,
    },
    ok: 'Vale',
    quebrada: 'Quebrou',
    nota: {
      sumiu: 'Uma das peças não está mais no modelo.',
      encostadas: (ok: boolean, vao: string) =>
        ok ? 'As duas se tocam numa face.' : `Há ${vao} de vão entre as duas.`,
      alinhadas: (ok: boolean, eixo: string, dif: string) =>
        ok ? `Os meios batem em ${eixo}.` : `Os meios estão a ${dif} um do outro.`,
      mesmaAltura: (ok: boolean, a: string, b: string) =>
        ok ? `As duas começam em Y = ${a}.` : `Uma começa em Y = ${a}, a outra em Y = ${b}.`,
      espelhadas: (ok: boolean) =>
        ok ? 'Uma é o reflexo da outra no X = 0.' : 'Uma não é o reflexo da outra no X = 0.',
      apoiada: (ok: boolean) =>
        ok ? 'A de cima está sobre a de baixo.' : 'A de cima saiu do apoio e está flutuando.',
    },
    conserto: {
      encostadas: (b: string) => `Encostar ${b}`,
      alinhadas: (b: string) => `Alinhar ${b}`,
      mesmaAltura: (b: string) => `Pôr ${b} na mesma altura`,
      espelhadas: (b: string) => `Espelhar ${b}`,
      apoiada: (a: string) => `Pôr ${a} em cima`,
    },
    say: {
      guardada: 'Relação guardada. Ela é conferida a cada mudança.',
      tirada: 'Relação tirada.',
      consertada: 'A relação voltou a valer.',
      duas: 'Escolha duas peças diferentes.',
      quebrou: (nome: string) => `A relação "${nome}" quebrou. Ela subiu para o topo.`,
    },
  },
  pintar: {
    cores: 'Cores do projeto, com nome',
    nota: 'Trocar a cor de um nome muda todas as peças que usam essa cor.',
    novaNome: 'Nome da cor',
    nova: 'Guardar a cor da peça com um nome',
    trocar: (nome: string) => `Trocar a cor ${nome}`,
    semCores: 'Nenhuma cor com nome ainda. Pinte uma peça e guarde a cor com um nome.',
    say: {
      pintou: (cor: string) => `${cor}: a cor com esse nome na peça.`,
      guardou: (cor: string) => `A cor ${cor} entrou nas cores do projeto.`,
      trocou: (cor: string, n: number) => `${cor} mudou em ${n === 1 ? '1 peça' : `${n} peças`}.`,
      semNome: 'Dê um nome para a cor.',
    },
  },
  animar: {
    pivo: 'Ponto de giro',
    pivos: { meio: 'No meio', canto: 'Na dobradiça' },
    pivoNota: {
      meio: 'Girando pelo meio, a peça gira em volta do centro dela.',
      canto: 'Pela dobradiça (o canto da esquerda), a peça abre como uma porta.',
    },
    say: {
      meio: 'O ponto de giro foi para o meio da peça.',
      canto: 'O ponto de giro foi para a dobradiça, no canto da esquerda.',
    },
  },
  // ----- Rodada 2 (18/12/2026): poses, ferramentas novas, escala, critérios e painéis -----
  poses: {
    rotulo: 'Poses (2 a 4)',
    nota: 'Entre uma pose e outra o Molda faz o meio. Velocidade em segundos por volta, como no Inventor.',
    semPeca: 'Escolha uma peça para dar poses a ela.',
    padrao: (n: number) => `Pose ${n}`,
    criar: 'Começar as poses',
    mais: '+ pose',
    tirarTodas: 'Tirar as poses',
    mostrar: (n: number) => `Mostrar a pose ${n}`,
    tirar: (n: number) => `Tirar a pose ${n}`,
    nome: (n: number) => `Nome da pose ${n}`,
    giro: (graus: number) => `${graus === 0 ? '0' : graus > 0 ? `${graus}` : `−${-graus}`}°`,
    altura: (blocos: string) => (blocos === '0' ? 'no chão' : `${blocos} acima`),
    girarMenos: 'Girar −⅛',
    girarMais: 'Girar +⅛',
    subir: 'Subir meio bloco',
    descer: 'Descer meio bloco',
    segundos: 'Segundos por volta',
    seg: (n: number) => (n === 1 ? '1 segundo' : `${n} segundos`),
    tocar: 'Ver as poses',
    parar: 'Parar',
    umPasso: 'Próxima pose',
    say: {
      criadas: 'Duas poses: a peça parada e girada ¼. Mude a pose escolhida.',
      mudou: 'A pose mudou. Toque em Ver as poses.',
      mais: 'Uma pose nova no fim.',
      tirada: 'Pose tirada.',
      tiradas: 'As poses saíram da peça.',
      quantas: 'São de 2 a 4 poses.',
      semPoses: 'Comece as poses primeiro.',
      tocando: 'As poses estão tocando, uma depois da outra.',
      passo: (n: number) => `Pose ${n}.`,
      nome: 'O nome da pose mudou.',
    },
  },
  ferramentas: {
    rotulo: 'Ferramentas novas',
    nova: 'nova nesta faixa',
    nomes: { pivo: 'Pivô', puxar: 'Puxar', malha: 'Malha', unir: 'Unir' },
    teclas: { pivo: 'P', puxar: 'X', malha: 'E', unir: 'J' },
    info: {
      pivo: {
        titulo: 'Pivô',
        faz: 'Muda o ponto em volta do qual a peça gira.',
        quando: 'Uma porta gira pela dobradiça, não pelo meio. Mude o pivô antes de animar.',
      },
      puxar: {
        titulo: 'Puxar',
        faz: 'Puxa uma face para fora e cria volume novo.',
        quando: 'Para um parapeito na viga sem empilhar peças.',
      },
      malha: {
        titulo: 'Malha: pontos, linhas e faces',
        faz: 'Mexe na forma da peça por dentro: aqui, uma face de cada vez.',
        quando: 'Quando nenhuma forma pronta dá, como um telhado torto de propósito.',
      },
      unir: {
        titulo: 'Unir peças',
        faz: 'Junta peças numa só, sem mudar a forma de nenhuma.',
        quando: 'Quando o conjunto já está pronto e você quer mexer nele de uma vez.',
      },
    },
    oQueFaz: 'O que faz',
    quandoUsar: 'Quando usar',
    usar: 'Usar no modelo',
    fechar: 'Fechar',
    lado: 'Lado da peça',
    lados: {
      cima: 'Cima',
      frente: 'Frente',
      tras: 'Trás',
      esquerda: 'Esquerda',
      direita: 'Direita',
      baixo: 'Baixo',
    },
    ladoFrase: {
      cima: 'cima',
      frente: 'frente',
      tras: 'trás',
      esquerda: 'esquerda',
      direita: 'direita',
      baixo: 'baixo',
    },
    pivoNumeros: 'Pivô a partir do meio da peça, em blocos',
    pivoMover: 'Mover o pivô meio bloco',
    pivoNoMeio: 'Pivô no meio',
    pivoEixo: (eixo: 'X' | 'Y' | 'Z', sinal: 1 | -1) => `${sinal > 0 ? '+' : '−'}${eixo} da peça`,
    puxar: 'Puxar meio bloco',
    malhaMover: 'Mexer a face meio bloco',
    malhaEixo: (eixo: 'X' | 'Y' | 'Z', sinal: 1 | -1) => `${sinal > 0 ? '+' : '−'}${eixo} do mundo`,
    unir: 'Unir as peças escolhidas',
    unirNota: 'Escolha duas peças ou mais no palco com Shift + toque. A primeira fica com o nome.',
    say: {
      pivo: 'O ponto de giro andou meio bloco.',
      pivoBorda: 'O pivô não sai mais de meio bloco para fora da peça.',
      pivoMeio: 'O ponto de giro voltou para o meio da peça.',
      puxou: (lado: string) => `A face de ${lado} saiu meio bloco.`,
      mexeu: 'A face andou meio bloco.',
      semFace: 'Essa peça não tem uma face reta desse lado.',
      torta: 'Assim a peça ficaria torta demais. Tente outro lado ou o outro sentido.',
      unidas: (n: number) => `${n} peças viraram uma só.`,
      unirDuas: 'Escolha duas peças ou mais para unir (Shift + toque).',
    },
  },
  escala: {
    rotulo: 'Escala pela finalidade',
    finalidade: 'Para que serve',
    nomes: { porta: 'Porta', mesa: 'Mesa', banco: 'Banco', personagem: 'Personagem' },
    medida: {
      porta: (a: string, l: string, p: string) =>
        `A porta tem ${a} de altura por ${l} de largura: proporção ${p}.`,
      mesa: (a: string, l: string, p: string) =>
        `A mesa tem ${a} de altura por ${l} de largura: proporção ${p}.`,
      banco: (a: string, l: string, p: string) =>
        `O banco tem ${a} de altura por ${l} de largura: proporção ${p}.`,
      personagem: (a: string, l: string, p: string) =>
        `O personagem tem ${a} de altura por ${l} de largura: proporção ${p}.`,
    },
    blocos: (n: string) => (n === '1' ? '1 bloco' : `${n} blocos`),
    porta: {
      folga: (n: string) =>
        `A Guardiã (2 blocos) passa pela porta com folga de ${n === '1' ? '1 bloco' : `${n} blocos`}.`,
      raspando: 'A Guardiã (2 blocos) passa raspando: a cabeça encosta em cima.',
      naoPassa: (n: string) =>
        `A Guardiã (2 blocos) não passa: falta ${n === '1' ? '1 bloco' : `${n} blocos`} de altura.`,
      estreita: 'A porta é mais estreita que a Guardiã, que tem 1 bloco de largura.',
    },
    mesa: {
      boa: 'A mesa fica na altura da cintura da Guardiã.',
      baixa: 'A mesa fica abaixo do joelho da Guardiã.',
      alta: 'A mesa passa do ombro da Guardiã.',
    },
    banco: {
      bom: 'A Guardiã consegue sentar no banco.',
      baixo: 'O banco é baixo demais para a Guardiã sentar.',
      alto: 'O banco é alto demais: a Guardiã não alcança.',
    },
    personagem: {
      igual: 'Do tamanho da Guardiã.',
      maior: (n: string) => `${n} vezes a altura da Guardiã.`,
      menor: (n: string) => `${n} da altura da Guardiã.`,
    },
    oModelo: 'Sem peça escolhida: a medida é do modelo inteiro.',
    vazio: 'Ponha uma peça no modelo para comparar com a Guardiã.',
    nota: 'Só para comparar: a finalidade não entra no modelo.',
  },
  criterios: {
    rotulo: 'Critérios com evidência',
    nota: 'Troque a vista embaixo do palco: cada critério diz em qual vista ele aparece.',
    vazio:
      'Nenhum critério ainda. Escreva o que o modelo precisa cumprir e em qual vista se confere.',
    novo: 'Novo critério',
    nome: 'O critério',
    nomeDica: 'Ex.: a Guardiã passa pela porta',
    vista: 'Vista em que se confere',
    guardar: 'Guardar o critério',
    vistas: {
      frente: 'Vista de frente',
      lado: 'Vista de lado',
      cima: 'Vista de cima',
      perspectiva: 'Perspectiva',
    },
    semVista: 'Qualquer vista',
    aparece: (vista: string) => `Aparece em: ${vista}.`,
    estados: {
      hipotese: 'Hipótese',
      conferido: 'Conferido',
      mudou: 'Mudou depois',
      naoPassou: 'Não passou',
    },
    vi: 'O que vi',
    viDica: 'Ex.: com a Guardiã ao lado, folga de 1 bloco',
    evidencia: (texto: string) => `O que vi: ${texto}`,
    passou: 'Conferido',
    naoPassou: 'Não passou',
    abrir: {
      frente: 'Abrir a vista de frente',
      lado: 'Abrir a vista de lado',
      cima: 'Abrir a vista de cima',
      perspectiva: 'Abrir a perspectiva',
    },
    tirar: (nome: string) => `Tirar o critério ${nome}`,
    mudaram: (n: number) =>
      n === 1
        ? '1 critério mudou depois: confira de novo.'
        : `${n} critérios mudaram depois: confira de novo.`,
    say: {
      guardado: 'Critério guardado como hipótese.',
      semNome: 'Escreva o critério.',
      cheio: 'Chegou ao máximo de 12 critérios.',
      conferido: 'Critério conferido nesta vista.',
      naoPassou: 'Critério marcado: não passou.',
      abraVista: 'Abra a vista do critério para marcar.',
      vistaAberta: 'Vista aberta. Olhe o modelo e marque o critério.',
      espera: 'Espere um instante e marque de novo.',
      tirado: 'Critério tirado.',
    },
  },
  barra: { decisoes: 'Decisões' },
  decisoes: {
    titulo: 'Decisões e pendências',
    diario: 'Decisões',
    nova: 'Nova decisão',
    decidi: 'Decidi',
    decidiDica: 'Ex.: porta com 3 blocos de altura',
    criterio: 'Por qual critério',
    semCriterio: 'Sem critério',
    outro: 'Outro critério',
    outroDica: 'O critério novo',
    vi: 'O que vi',
    viDica: 'Ex.: com a Guardiã ao lado, folga de 1 bloco',
    aberto: 'Ainda não sei',
    abertoDica: 'Ex.: se a câmera do jogo mostra a porta recuada',
    guardar: 'Guardar a decisão',
    vazio: 'Nenhuma decisão ainda.',
    criterioRotulo: 'Critério:',
    viRotulo: 'O que vi:',
    abertoRotulo: 'Ainda não sei:',
    aindaNaoConferi: 'ainda não conferi',
    nadaPorEnquanto: 'nada por enquanto',
    say: {
      guardada: 'Decisão guardada no diário.',
      incompleta: 'Escreva o que você decidiu.',
      cheias: 'O diário chegou ao máximo de 60 decisões.',
      criteriosCheios: 'Chegou ao máximo de 12 critérios.',
    },
  },
  pendencias: {
    rotulo: 'Pendências',
    minima: 'Entrega mínima',
    depois: 'Depois',
    nota: 'Toque numa pendência para trocar de lado.',
    nova: 'Nova pendência',
    guardar: 'Pôr na entrega mínima',
    mandarDepois: (t: string) => `Mandar para depois: ${t}`,
    trazer: (t: string) => `Trazer para a entrega mínima: ${t}`,
    tirar: (t: string) => `Tirar a pendência ${t}`,
    vazio: 'Nada aqui.',
    doPlano: 'Trazer as partes do plano',
    say: {
      foi: (texto: string, lado: 'minima' | 'depois') =>
        `${texto} foi para ${lado === 'minima' ? 'a entrega mínima' : 'depois'}.`,
      cheias: 'Chegou ao máximo de 30 pendências.',
      plano: 'As partes do plano entraram na entrega mínima.',
      vazia: 'Escreva a pendência.',
      tirada: 'Pendência tirada.',
    },
  },
  alternativas: {
    rotulo: 'Alternativas',
    nota: 'Guarde o modelo de agora como a versão A e mude à vontade: a B é o modelo de agora. Compare com os mesmos critérios do Pinta: A, B ou empate, com o porquê.',
    guardarA: 'Guardar esta como A',
    nomeA: 'Alternativa A',
    ladoA: 'A, guardada',
    ladoB: 'B, o modelo de agora',
    desenho: (letra: string) => `Alternativa ${letra}, de frente`,
    notas: { A: 'A', E: 'Empate', B: 'B' },
    voto: (criterio: string) => `Voto em ${criterio}`,
    placar: (a: number, b: number, e: number) => `A ${a} · B ${b} · Empate ${e}`,
    semCriterios: 'Crie critérios no Conferir para votar em cada um.',
    ficarCom: { A: 'Ficar com a A', B: 'Ficar com a B' },
    sumiu: 'A versão A saiu das versões. Guarde outra para comparar.',
    escolhida: (letra: string) => `Você ficou com a ${letra}.`,
    outra: 'Comparar outra vez',
    decidiFicar: (letra: string) => `Fiquei com a alternativa ${letra}`,
    viComparacao: 'Comparei A e B, critério por critério.',
    abertoComparacao: 'Se a outra alternativa serve para outra parte do modelo.',
    say: {
      guardada: 'Versão A guardada. Agora mude o modelo: ele é a B.',
      votou: 'Voto guardado.',
      ficou: (letra: string) => `Você ficou com a ${letra}. A decisão foi para o diário.`,
      cheia: 'Não deu para guardar a versão A: o modelo está grande demais para as versões.',
      falhou: 'Não deu para voltar à versão A.',
      outra: 'Pronto para comparar de novo.',
    },
  },
  relacoesShift: {
    nota: 'Escolha duas peças no palco (Shift + toque) e o tipo: encostadas, alinhadas, mesma altura, espelhadas ou apoiada.',
    segunda: 'Com o formulário aberto, tocar em outra peça a põe como a segunda.',
    say: {
      duas: 'Duas peças escolhidas. Agora o tipo da relação.',
      segunda: 'A segunda peça mudou.',
    },
  },
} as const

// ================================================================================================
// ⭐ O Molda do Visionário (18/12/2026, canvas "Pinta e Molda para o Visionário"): o Arquiteto com
// as partes dele por cima. Frases fixas da plataforma; o texto da pessoa (nomes, testes, créditos)
// só aparece na tela e nunca vai à voz.
// ================================================================================================

export type VisionarioTarefaId = 'montar' | 'escala' | 'vistas' | 'pintar' | 'animar' | 'testar'
export type VisionarioTestarId = 'pessoas' | 'custo' | 'coerencia'
export type VisionarioPainelId = 'proposta' | 'entrega' | 'apoios'
export type VisionarioProjecaoId = 'iso' | 'conica'
export type VisionarioEstudoId = 'mover' | 'vistas' | 'escala' | 'pivo' | 'cotas'
export type VisionarioVistaCartaoId = 'iso' | 'conica' | 'frente' | 'lado' | 'cima'

const eixoNome = { x: 'largura', y: 'altura', z: 'fundo' } as const
const encontros = (n: number) => (n === 1 ? '1 encontro' : `${n} encontros`)
type MarcoEstado = 'afazer' | 'fazendo' | 'feito'
const marcoEstado = { afazer: 'a fazer', fazendo: 'fazendo', feito: 'feito' } as const

export const VISIONARIO_SCENE_COPY = {
  tarefas: {
    group: 'Tarefa',
    montar: 'Montar',
    escala: 'Escala',
    vistas: 'Vistas',
    pintar: 'Pintar',
    animar: 'Animar',
    testar: 'Testar',
  },
  coluna: {
    montar: 'Peça, referencial e pivô',
    escala: 'Escala pela finalidade',
    vistas: 'Vistas e projeções',
    pintar: 'Pintar',
    animar: 'Animar',
    testar: 'Testar',
  },
  frase: {
    montar: 'Peça, referencial e pivô, com medidas em metros.',
    escala: 'Escolha quanto vale um bloco. As medidas e a Guardiã mudam juntas.',
    vistas: 'Cada vista mostra uma coisa e distorce outra.',
    pintar: 'As cores do projeto, com nome.',
    animar: 'A peça gira em volta do pivô.',
    testar: 'Pessoas, custo e coerência.',
  },
  dica: {
    montar: 'Antes de girar uma peça, olhe o ponto vermelho: é em volta dele que ela gira.',
    escala: 'Decida a escala pela pessoa que vai usar o lugar, não pelo tamanho que fica bonito.',
    vistas: 'Uma medida tirada na perspectiva engana. Confira de frente, de lado ou de cima.',
    pintar: 'Cor com nome muda todas as peças de uma vez.',
    animar: 'Uma porta de verdade gira pela dobradiça.',
    testar: 'Dê uma tarefa e observe. Explicar antes estraga o teste.',
  },
  semPeca: 'Escolha uma peça no palco.',
  metros: {
    rotulo: 'Posição, em metros',
    nota: 'Os blocos viram metros pela escala do projeto. O modelo não muda; muda a leitura.',
    bloco: (m: string) => `1 bloco = ${m}`,
  },
  pivo: {
    rotulo: 'Pivô à vista',
    texto: (x: string, y: string, z: string) =>
      `Pivô da escolhida: X ${x}, Y ${y}, Z ${z}. É o ponto vermelho no palco.`,
    sem: 'Escolha uma peça para ver o pivô dela no palco.',
  },
  isolar: {
    ver: 'Ver só a peça escolhida',
    todas: 'Ver o modelo inteiro',
    nota: 'Para examinar um modelo grande por partes: as outras peças somem até você voltar ao modelo inteiro.',
    say: {
      on: 'Só a peça escolhida na tela. Para escolher outra, volte ao modelo inteiro.',
      off: 'O modelo inteiro de novo.',
    },
  },
  prever: {
    nome: 'Prever antes de aplicar',
    texto: 'O Prever do Arquiteto mora aqui: marque onde a peça vai parar antes de girar ou mover.',
    say: {
      on: 'Prever ligado: antes de girar ou mover, marque onde a peça vai parar.',
      off: 'Prever desligado.',
    },
  },
  ferramentas: 'Ferramentas',
  cotas: {
    nome: 'Cotas',
    tecla: 'K',
    nova: 'nova nesta faixa',
    faz: 'Deixa medidas desenhadas no modelo, em metros, que acompanham as mudanças.',
    quando: 'Para conferir uma porta contra a altura da Guardiã sem medir de novo a cada ajuste.',
    oQueFaz: 'O que faz',
    quandoUsar: 'Quando usar',
    usar: 'Usar no modelo',
    experimentar: 'Experimentar num estudo',
    rotulo: 'Cotas no modelo',
    cotar: { x: 'Cotar a largura', y: 'Cotar a altura', z: 'Cotar o fundo' },
    item: (peca: string, eixo: 'x' | 'y' | 'z', m: string) => `${peca}, ${eixoNome[eixo]}: ${m}`,
    tirar: (peca: string, eixo: 'x' | 'y' | 'z') => `Tirar a cota de ${eixoNome[eixo]} de ${peca}`,
    vazio: 'Nenhuma cota ainda. Escolha uma peça e o que medir.',
    nota: 'Cotas, a Guardiã e o pivô são só da tela: não vão para o .glb e custam zero no jogo.',
    say: {
      nova: 'Cotas: nova nesta faixa.',
      guardada: 'A cota entrou no modelo. Ela acompanha as mudanças da peça.',
      repetida: 'Essa medida já tem uma cota.',
      tirada: 'Cota tirada.',
      cheia: 'Chegou ao máximo de 16 cotas.',
    },
  },
  /** O Corte (C, `MOLDA_TOOL_NAMES.section`): só na tela, nas Vistas. */
  corte: {
    nome: MOLDA_TOOL_NAMES.section.nome,
    tecla: MOLDA_TOOL_NAMES.section.tecla,
    nova: 'nova nesta faixa',
    oQueFaz: 'O que faz',
    quandoUsar: 'Quando usar',
    faz: 'Corta o modelo só na tela para você ver o que tem dentro. O modelo não muda.',
    quando:
      'Para conferir paredes, vãos e peças escondidas, como a escada atrás da porta da torre.',
    usar: 'Usar no modelo',
    rotulo: 'Corte para ver dentro',
    eixos: { group: 'Cortar olhando de', z: 'Frente', x: 'Lado', y: 'Cima' },
    onde: 'Onde o corte passa',
    valor: (n: number) => `${n}%`,
    inverter: 'Inverter o lado',
    tirar: 'Tirar o corte',
    nota: 'O corte é só da tela: fica fora da foto, do arquivo e do .glb. O lado de dentro das peças aparece mais escuro.',
    say: {
      nova: 'Corte: nova nesta faixa.',
      on: 'Corte ligado. Mexa na régua para ver dentro do modelo.',
      eixo: { z: 'Corte de frente.', x: 'Corte de lado.', y: 'Corte de cima.' },
      invertido: 'Agora aparece o outro lado do corte.',
      tirado: 'Corte tirado. O modelo inteiro de novo.',
    },
  },
  escala: {
    rotulo: 'Escala do projeto',
    metrosPorBloco: 'Metros por bloco',
    nome: (m: string) => m,
    nota: {
      '0.5':
        'Com 0,50 m por bloco a Guardiã de 2 blocos tem 1,00 m: o tamanho de uma criança de 4 anos.',
      '0.8': 'Com 0,80 m por bloco a Guardiã de 2 blocos tem 1,60 m, a altura de uma adolescente.',
      '1': 'Com 1,00 m por bloco a Guardiã de 2 blocos tem 2,00 m, mais alta que quase todo adulto.',
    },
    medidas: 'Medidas pelo uso',
    guardia: 'Guardiã (referência)',
    escolhida: 'Escolhida, altura × largura',
    modelo: 'Modelo inteiro, altura × largura',
    fundo: (m: string) => `fundo ${m}`,
    folga: (m: string) => `A Guardiã passa pela escolhida com folga de ${m}.`,
    raspando: 'A Guardiã passa raspando pela escolhida: a cabeça encosta em cima.',
    naoPassa: (m: string) => `A Guardiã não passa pela escolhida: faltam ${m} de altura.`,
    escalar: 'Escalar o modelo',
    fatores: { '1': '×1', '1.5': '×1,5', '2': '×2' },
    crescer: {
      comprimento: 'Comprimentos (largura)',
      area: 'Área da frente',
      volume: 'Volume das peças',
    },
    vezes: (n: string) => `×${n}`,
    notaUm:
      'Dobre o modelo e veja: o comprimento dobra, a área fica 4 vezes maior e o volume, 8 vezes.',
    notaFator: 'Os triângulos não mudam: escalar não custa nada no jogo. O que muda é o uso.',
    aplicar: (fator: string) => `Aplicar ${fator} no modelo`,
    say: {
      escala: (m: string) => `Um bloco vale ${m}. O modelo não mudou; mudou a leitura.`,
      fator: (fator: string) =>
        `Modelo em ${fator}, só na conta. A Guardiã não muda: ela é a referência.`,
      aplicado: (fator: string) =>
        `O modelo inteiro ficou ${fator} maior. Os triângulos continuam os mesmos.`,
      semFator: 'Escolha ×1,5 ou ×2 antes de aplicar.',
      vazio: 'Ponha uma peça no modelo antes de escalar.',
    },
  },
  vistas: {
    rotulo: 'Cada vista mostra uma coisa e distorce outra',
    projecao: 'Projeção da perspectiva',
    projecoes: { iso: 'Isométrica', conica: 'Cônica' },
    mostra: 'Mostra:',
    esconde: 'Distorce ou esconde:',
    cartao: {
      iso: {
        nome: 'Isométrica',
        mostra: 'as três dimensões juntas, com a mesma medida em cada eixo',
        esconde: 'os ângulos: um canto reto parece de 120°',
      },
      conica: {
        nome: 'Cônica',
        mostra: 'o modelo como a câmera do jogo vê',
        esconde: 'as medidas: o que está longe encolhe',
      },
      frente: {
        nome: 'Frente',
        mostra: 'larguras e alturas de verdade',
        esconde: 'a profundidade',
      },
      lado: {
        nome: 'Lado',
        mostra: 'alturas e profundidades de verdade',
        esconde: 'o que está atrás de outra peça',
      },
      cima: { nome: 'Cima', mostra: 'a planta: larguras e profundidades', esconde: 'as alturas' },
    },
    medir: 'Meça em frente, lado ou cima: são as vistas que não distorcem medidas.',
    distorce: 'O que esta projeção distorce',
    naoMostra: 'O que esta vista não mostra',
    conica: 'Cônica: o que está atrás parece menor. Não meça aqui: use frente, lado ou cima.',
    iso: 'Isométrica: a mesma medida vale nos três eixos, mas os cantos retos parecem de 120°.',
    say: {
      iso: 'Isométrica: as medidas iguais nos três eixos.',
      conica: 'Cônica: como o olho e a câmera do jogo veem. O que está longe parece menor.',
    },
  },
  testar: {
    group: 'O que testar',
    abas: { pessoas: 'Pessoas', custo: 'Custo', coerencia: 'Coerência' },
    pessoas: {
      tarefa: 'Tarefa para a pessoa',
      tarefaDica: 'Ex.: leve a Guardiã para dentro da torre',
      tarefaNota: 'Diga o que fazer, não onde fica. Observe por onde a pessoa tenta.',
      induz: (palavras: string) =>
        `A tarefa repete ${palavras}: ela já dá a resposta. Esse teste fica fora da conta.`,
      topou: 'A pessoa topou ajudar',
      podeParar: 'A pessoa sabe que pode parar quando quiser',
      consentimento: 'Confirme as duas antes de registrar. Isso não fica guardado.',
      quem: 'Quem testou',
      quemDica: 'Ex.: colega da turma, alguém de casa',
      quemNota: 'Só um rótulo, nunca o nome de alguém.',
      fez: 'O que a pessoa fez',
      fezDica: 'Ex.: foi direto para a porta',
      bate: 'Fez o que a tarefa pedia?',
      bates: { sim: 'Achou', parcial: 'Em parte', nao: 'Outra coisa' },
      barreira: 'Barreira que apareceu',
      barreiraDica: 'Ex.: a janela chama mais atenção que a porta',
      criterio: 'Critério da Proposta',
      semCriterio: 'Nenhum',
      registrar: 'Registrar o teste',
      registros: 'Registros',
      vazio: 'Nenhum teste ainda.',
      barreiraRotulo: 'Barreira:',
      resumo: (sim: number, validos: number) =>
        validos === 0
          ? 'Nenhum teste conta ainda.'
          : `${sim} de ${validos} fez o que a tarefa pedia.`,
      emParte: (n: number) => (n === 1 ? '1 fez em parte.' : `${n} fizeram em parte.`),
      induzidos: (n: number) =>
        n === 1
          ? '1 teste com tarefa que dava a resposta ficou fora.'
          : `${n} testes com tarefa que dava a resposta ficaram fora.`,
      barreiras: (lista: string) => `Barreiras: ${lista}`,
      nota: 'Sem nome, foto ou voz de ninguém. Poucos testes mostram uma barreira; não provam o que todo mundo faria.',
      virar: 'Virar decisão',
      tirar: (quem: string) => `Tirar o teste de ${quem}`,
      say: {
        consentimento: 'Antes de registrar, confirme que a pessoa topou e sabe que pode parar.',
        incompleto: 'Escreva quem testou (um rótulo) e o que a pessoa fez.',
        registrado: 'Teste registrado. A pessoa seguinte confirma de novo.',
        virou: 'A barreira foi para o diário de decisões. Escreva o que você decidiu.',
        cheio: 'Chegou ao máximo de 40 testes.',
        tirado: 'Teste tirado.',
      },
    },
    custo: {
      rotulo: 'Custo no jogo',
      triangulos: 'Triângulos',
      peso: 'Peso do .glb',
      pecas: 'Peças',
      escala: 'Escala',
      meta: (n: string) => `meta: até ${n}`,
      semMeta: 'sem meta na Proposta',
      naMeta: 'dentro da meta',
      passou: 'passou da meta',
      medindo: 'medindo…',
      falhou: 'não deu para medir',
      grande: 'grande demais para o jogo',
      escalaNota: 'não muda o custo',
      nota: 'Medir antes de otimizar: um modelo dentro da meta não precisa ficar mais simples. Escreva a meta na Proposta (ex.: até 600 triângulos).',
      noJogo: 'No jogo',
    },
    coerencia: {
      nota: 'As Relações do Arquiteto moram aqui, conferidas a cada mudança.',
    },
  },
  barra: { proposta: 'Proposta', versoes: 'Versões', entrega: 'Entrega', apoios: 'Apoios' },
  paineis: { fechar: 'Fechar' },
  proposta: {
    titulo: 'Proposta do projeto',
    nota: 'A Proposta é do projeto: a mesma no Pinta e no Molda. O que muda são os critérios de cada peça.',
    daParte: 'A Proposta veio da parte da aula: você acrescenta os seus critérios.',
    objetivo: 'Objetivo',
    objetivoDica: 'Ex.: o portão da torre do jogo do intervalo',
    publico: 'Para quem',
    publicoDica: 'Ex.: a turma do 7º ano, no celular',
    criterios: 'Critérios do modelo',
    semCriterios: 'Nenhum critério ainda.',
    origem: { parte: 'da aula', meu: 'meu' },
    testes: (n: number) => (n === 1 ? '1 teste' : `${n} testes`),
    novoCriterio: 'Novo critério',
    novoDica: 'Ex.: quem joga acha a entrada em 5 segundos',
    guardarCriterio: 'Pôr o critério',
    tirar: (nome: string) => `Tirar ${nome}`,
    primeira: 'Primeira versão',
    fora: 'Fora desta versão',
    novoItem: 'Novo item',
    porNaPrimeira: 'Pôr na primeira versão',
    porFora: 'Deixar fora desta versão',
    trocar: (t: string) => `Trocar de lado: ${t}`,
    vazioLista: 'Nada aqui.',
    say: {
      guardada: 'A Proposta mudou.',
      semTexto: 'Escreva antes de guardar.',
      cheia: 'Chegou ao máximo da Proposta.',
    },
  },
  marcos: {
    titulo: 'Marcos',
    vazio: 'Nenhum marco ainda. Um marco é um ponto do caminho, estimado em encontros.',
    estado: marcoEstado,
    conta: (estimativa: number, real: number | null, estado: MarcoEstado) =>
      estado === 'feito' && real !== null
        ? `estimei ${encontros(estimativa)}, levou ${real}`
        : `estimei ${encontros(estimativa)}`,
    avancar: (estado: MarcoEstado) =>
      estado === 'afazer' ? 'Começar' : estado === 'fazendo' ? 'Terminar' : 'Reabrir',
    de: (acao: string, nome: string) => `${acao}: ${nome}`,
    levouMais: 'Levou mais um encontro',
    levouMenos: 'Levou menos um encontro',
    novo: 'Novo marco',
    nome: 'Nome do marco',
    nomeDica: 'Ex.: portão testado com a Guardiã',
    estimativa: 'Encontros estimados',
    guardar: 'Pôr o marco',
    recadoRotulo: 'Recado:',
    renegociar: 'Renegociar',
    renegociarNota:
      'Renegociar não é falhar: a tela mostra o que muda e pede um recado curto para quem depende da entrega.',
    novaEstimativa: 'Nova estimativa',
    recado: 'Recado para quem depende da entrega',
    recadoDica: 'Ex.: chega no dia 22, com a porta mais larga',
    guardarRenegociacao: 'Guardar a renegociação',
    estimativas: (folga: number | null) =>
      folga === null
        ? 'Quando um marco terminar, a tela compara o que você estimou com o que levou.'
        : folga > 0
          ? `Suas estimativas: os marcos levaram em média ${String(folga).replace('.', ',')} encontro(s) a mais que o previsto. Na próxima parte parecida, vale estimar um pouco a mais do que parece.`
          : folga < 0
            ? `Suas estimativas: os marcos levaram em média ${String(-folga).replace('.', ',')} encontro(s) a menos que o previsto.`
            : 'Suas estimativas bateram com o que os marcos levaram.',
    say: {
      semNome: 'Um marco precisa de nome.',
      cheios: 'Chegou ao máximo de 12 marcos.',
      guardado: 'Marco guardado na Proposta.',
      avancou: (nome: string, estado: MarcoEstado) => `${nome}: ${marcoEstado[estado]}.`,
      real: 'Anotado quanto o marco levou.',
      semRecado: 'A renegociação precisa de um recado curto.',
      renegociado: 'Renegociado. O recado ficou no marco.',
    },
  },
  entrega: {
    titulo: 'Entrega',
    ficha: 'Ficha',
    nome: 'Modelo',
    paraQuem: 'Para quem',
    semPublico: 'escreva na Proposta',
    comoUsar: 'Como usar',
    uso: (bloco: string, tri: number) =>
      `1 bloco = ${bloco}; origem no centro da base; ${tri} triângulos.`,
    creditos: 'Créditos',
    semCreditos:
      'Nenhum crédito ainda. Ponha as referências, as contribuições e as sugestões que usou.',
    tipos: {
      mim: 'Feito por mim',
      reuso: 'Referência',
      ajuda: 'Contribuição',
      zappy: 'Sugestão de IA',
    },
    licenca: 'Licença',
    licencaDe: (nome: string) => `Licença de ${nome}`,
    mudei: 'Como entrou e o que mudei',
    mudeiDe: (nome: string) => `Como ${nome} entrou e o que mudei`,
    mudeiDica: 'Ex.: a proporção das torres, 1 para 2',
    novo: 'Novo crédito',
    novoNome: 'O que foi usado',
    novoNomeDica: 'Ex.: foto de um castelo',
    novoTipo: 'Tipo',
    guardarCredito: 'Guardar o crédito',
    tirarCredito: (nome: string) => `Tirar o crédito ${nome}`,
    limites: 'Limites conhecidos',
    limitesVazio: 'Nenhum limite anotado.',
    novoLimite: 'Novo limite',
    novoLimiteDica: 'Ex.: a janela da direita está meio bloco acima',
    guardarLimite: 'Anotar o limite',
    tirarLimite: (t: string) => `Tirar o limite ${t}`,
    baixar: 'Baixar o .molda.json',
    glb: 'Baixar o .glb',
    usar: 'Usar no jogo',
    mural: 'Mostrar no Mural é uma escolha sua, depois da entrega.',
    say: {
      credito: 'Crédito guardado na entrega.',
      licenca: 'A licença mudou.',
      mudei: 'Anotado o que você mudou.',
      limite: 'Limite anotado na entrega.',
      tirado: 'Tirado da entrega.',
      semNome: 'Escreva o que foi usado.',
      cheio: 'Chegou ao máximo da lista.',
    },
  },
  apoios: {
    titulo: 'Apoios',
    comecar: 'Começar por aqui',
    comecarNota: 'Cada estudo abre numa cópia do modelo: o que você fizer nele não muda o projeto.',
    estudos: {
      mover: { nome: 'Mover e girar', faz: 'uma transformação por vez, olhando o resultado' },
      vistas: { nome: 'Vistas', faz: 'frente, lado e cima, e o que cada uma esconde' },
      escala: { nome: 'Medidas e escala', faz: 'quanto vale um bloco no seu projeto' },
      pivo: { nome: 'Pivô', faz: 'em volta de que ponto a peça gira' },
      // Só pelo cartão da novidade das Cotas (fora da lista do "Começar por aqui").
      cotas: { nome: 'Cotas', faz: 'medidas desenhadas no modelo, numa cópia' },
    },
    aprofundar: 'Aprofundar',
    aprofundarNota: 'Cada um entra como critério novo na Proposta.',
    desafios: [
      'Uma restrição real: até 300 triângulos',
      'Outro público: quem joga no tablet',
      'Outro critério: dá para ler de longe',
    ],
    aprender: 'O que eu quero aprender',
    aprenderVazio: 'Nada anotado ainda.',
    aprenderDica: 'Ex.: girar uma porta pela dobradiça',
    anotar: 'Anotar',
    tirarAprender: (t: string) => `Tirar ${t}`,
    chaves: 'As chaves',
    chavesNota:
      'O Zappy só quando você pedir, ouvir, menos movimento e atalhos valem nas duas ferramentas.',
    plataforma: 'Da plataforma',
    say: {
      desafio: 'Entrou como critério novo na Proposta.',
      anotado: 'Anotado no que você quer aprender.',
      jaAnotado: 'Isso já está anotado.',
      aprenderCheio: 'Já são 12 coisas para aprender.',
      aprenderTirado: 'Tirado do que você quer aprender.',
    },
  },
  estudo: {
    faixa: (nome: string) => `Estudo: ${nome}. Uma cópia: nada aqui muda o projeto.`,
    voltar: 'Voltar ao modelo',
    nomeVersao: (nome: string) => `Antes do estudo ${nome}`,
    say: {
      aberto: (nome: string) => `Estudo "${nome}" aberto numa cópia.`,
      voltou: 'De volta ao modelo, como estava antes do estudo.',
      falhou: 'Não deu para abrir o estudo: o modelo está grande demais para as versões.',
      sumiu: 'A versão de antes do estudo saiu das versões. O modelo ficou como está.',
    },
  },
  rodape: {
    pedir: 'Pedir uma dica',
    fechar: 'Fechar a dica',
    atalhos: {
      mover: 'mover',
      girar: 'girar',
      tamanho: 'tamanho',
      vistas: 'vistas',
      cotas: 'cotas',
      corte: 'corte',
    },
  },
  palco: (vista: string, name: string) => `${name}, vista ${vista}`,
} as const
