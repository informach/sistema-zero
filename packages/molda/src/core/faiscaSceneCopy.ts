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
