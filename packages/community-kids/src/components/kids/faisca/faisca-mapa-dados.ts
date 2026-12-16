import type { FaiscaTrail } from '@sistemazero/core/activity-games'

/**
 * O desenho do mapa das bibliotecas da Faísca (canvas "Biblioteca", Básico e Intermediário, de
 * 15/12/2026): onde fica cada parada, as ilhas atrás delas e o ícone de cada jogo. Dois desenhos:
 * o largo (computador e tablet deitado, as três ilhas lado a lado, como no canvas) e o alto
 * (celular, as ilhas uma embaixo da outra, com a mesma trilha em zigue-zague). Medidas em unidades
 * do desenho; a tela ajusta tudo à largura que tiver.
 */
export type Ponto = Readonly<{ x: number; y: number }>
export type Ilha = Readonly<{ x: number; y: number; rx: number; ry: number; numero: 1 | 2 | 3 | 4 }>
export type DesenhoDoMapa = Readonly<{
  largura: number
  altura: number
  /** O centro das 13 paradas, na ordem da trilha. */
  paradas: readonly (Ponto & { zappy: Ponto })[]
  /** As ilhas: elipses no largo, cartões arredondados no alto (rx e ry são as metades). */
  ilhas: readonly Ilha[]
  forma: 'elipse' | 'cartao'
  parada: number
  paradaAtual: number
  icone: number
  tamanhoZappy: number
  /** No alto, o nome de cada ilha fica no alto do cartão dela. */
  rotulos: readonly (Ponto & { numero: 1 | 2 | 3 | 4 })[]
  enfeites: boolean
}>

/** O largo: o canvas (1200 × 800) sem a barra de cima, com as ilhas e as paradas nos mesmos lugares. */
const LARGO: DesenhoDoMapa = {
  largura: 1200,
  altura: 660,
  // Centros fixos no desenho, reservando também o salto do Zappy acima da figura.
  paradas: [
    { x: 110, y: 540, zappy: { x: 220, y: 594 } },
    { x: 230, y: 440, zappy: { x: 344, y: 440 } },
    { x: 130, y: 330, zappy: { x: 108, y: 217 } },
    { x: 270, y: 240, zappy: { x: 156, y: 226 } },
    { x: 440, y: 220, zappy: { x: 560, y: 216 } },
    { x: 560, y: 320, zappy: { x: 680, y: 320 } },
    { x: 520, y: 480, zappy: { x: 404, y: 480 } },
    { x: 680, y: 560, zappy: { x: 660, y: 444 } },
    { x: 840, y: 480, zappy: { x: 728, y: 454 } },
    { x: 960, y: 380, zappy: { x: 1080, y: 380 } },
    { x: 860, y: 260, zappy: { x: 744, y: 260 } },
    { x: 1000, y: 160, zappy: { x: 884, y: 160 } },
    { x: 1110, y: 540, zappy: { x: 990, y: 540 } },
  ],
  ilhas: [
    { x: 200, y: 380, rx: 190, ry: 250, numero: 1 },
    { x: 570, y: 390, rx: 210, ry: 250, numero: 2 },
    { x: 930, y: 320, rx: 170, ry: 250, numero: 3 },
    { x: 1110, y: 550, rx: 78, ry: 70, numero: 4 },
  ],
  forma: 'elipse',
  parada: 88,
  paradaAtual: 112,
  icone: 42,
  tamanhoZappy: 92,
  rotulos: [],
  enfeites: true,
}

/** O alto: cada ilha num cartão, quatro paradas em zigue-zague; o Desafio 3D no fim. */
function alto(): DesenhoDoMapa {
  const largura = 360
  const xs = [96, 258, 110, 262]
  const passo = 100
  const ilhaAltura = 480
  const vao = 28
  const paradas: (Ponto & { zappy: Ponto })[] = []
  const ilhas: Ilha[] = []
  const rotulos: (Ponto & { numero: 1 | 2 | 3 | 4 })[] = []
  let topo = 8
  for (const numero of [1, 2, 3] as const) {
    ilhas.push({ x: largura / 2, y: topo + ilhaAltura / 2, rx: 168, ry: ilhaAltura / 2, numero })
    rotulos.push({ x: 24, y: topo + 22, numero })
    for (const [k, x] of xs.entries()) {
      const y = topo + 96 + k * passo
      // Na terceira parada, um pouco abaixo para não cobrir as estrelas da segunda.
      const zappy = { x: x < largura / 2 ? x + 90 : x - 84, y: y + (k === 2 ? 30 : 8) }
      paradas.push({ x, y, zappy })
    }
    topo += ilhaAltura + vao
  }
  const desafio = 176
  ilhas.push({ x: largura / 2, y: topo + desafio / 2, rx: 168, ry: desafio / 2, numero: 4 })
  rotulos.push({ x: 24, y: topo + 22, numero: 4 })
  paradas.push({ x: 180, y: topo + 96, zappy: { x: 90, y: topo + 100 } })
  return {
    largura,
    altura: topo + desafio + 8,
    paradas,
    ilhas,
    forma: 'cartao',
    parada: 76,
    paradaAtual: 92,
    icone: 36,
    tamanhoZappy: 64,
    rotulos,
    enfeites: false,
  }
}
const ALTO = alto()

/** A partir de que largura o mapa usa o desenho largo (as três ilhas lado a lado). */
export const LARGURA_DO_MAPA_LARGO = 720

export function desenhoDoMapa(largura: number): DesenhoDoMapa {
  return largura >= LARGURA_DO_MAPA_LARGO ? LARGO : ALTO
}

/** Qual mapa: o perfil (Faísca ou Explorador) e o nível. Há um Básico de cada perfil. */
export type QualMapa = Readonly<{ perfil: FaiscaTrail['perfil']; level: FaiscaTrail['level'] }>

/**
 * O fundo do mapa: na Faísca, o céu no Básico, o verde-claro no Intermediário e o lilás no
 * Avançado; no Explorador, o verde da expedição (os canvas).
 */
const FUNDO_DA_FAISCA: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: '#bfe3f7',
  intermediario: '#cdeedb',
  avancado: '#e3dcfa',
}
export function fundoDoMapa({ perfil, level }: QualMapa): string {
  return perfil === 'explorador' ? '#eef4ea' : FUNDO_DA_FAISCA[level]
}

/** O nome de cada nível, para quem lê a tela. */
export const NOME_DO_NIVEL: Readonly<Record<FaiscaTrail['level'], string>> = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

/** O nome do mapa, para quem lê a tela: o da biblioteca (Faísca) ou o da expedição (Explorador). */
export function nomeDoMapa({ perfil, level }: QualMapa): string {
  return perfil === 'explorador'
    ? `Mapa da expedição · ${NOME_DO_NIVEL[level]}`
    : `Mapa da biblioteca · ${NOME_DO_NIVEL[level]}`
}

/** O nome que o perfil tem no título das bibliotecas (“Matemática · Explorador · Básico”). */
export const NOME_DO_PERFIL: Readonly<Record<FaiscaTrail['perfil'], string>> = {
  faisca: 'Faísca',
  explorador: 'Explorador',
}

/** O título publicado da biblioteca de um perfil e nível. */
export function tituloDaBiblioteca({ perfil, level }: QualMapa): string {
  return `Matemática · ${NOME_DO_PERFIL[perfil]} · ${NOME_DO_NIVEL[level]}`
}

/** O nome do curso do Explorador, no alto do mapa (canvas “Biblioteca” do Explorador). */
export const CURSO_DO_EXPLORADOR: Readonly<Partial<Record<FaiscaTrail['level'], string>>> = {
  basico: 'Detetives dos números e das formas',
  intermediario: 'Detetives dos números e das formas',
}

/** O rótulo em cima do nome do curso, no mapa do Explorador (o Intermediário é a segunda expedição). */
export function rotuloDaExpedicao(level: FaiscaTrail['level']): string {
  return level === 'intermediario'
    ? 'Matemática · Intermediário · a segunda expedição'
    : `Matemática · ${NOME_DO_NIVEL[level]}`
}

/** O nome curto de cada acampamento do Explorador, nos rótulos do mapa (canvas). */
export const ACAMPAMENTO_CURTO: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  1: 'Acampamento 1 · Contar e comparar',
  2: 'Acampamento 2 · Medir e organizar',
  3: 'Acampamento 3 · Igualdades e caminhos',
  4: 'Acampamento 4 · Garantir e operar',
  5: 'Acampamento 5 · Tempo e extremos',
}

/** O nome curto de cada ilha, da legenda dos canvas. */
export const ILHA_CURTA: Readonly<Record<1 | 2 | 3 | 4, string>> = {
  1: 'Ilha 1 · Contar',
  2: 'Ilha 2 · Formas',
  3: 'Ilha 3 · Pistas',
  4: 'Desafio 3D',
}

/**
 * O ícone de cada parada, o traço dos canvas (viewBox 24, traço branco), pela ordem da trilha.
 * Cada nível tem desenhos próprios onde o jogo muda (o ônibus, o trem, o espelho, o elevador…).
 */
const ICONE_DA_FAISCA: Readonly<Record<FaiscaTrail['level'], readonly string[]>> = {
  basico: [
    'M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18',
    'M3 14h18l-3 5H6zM12 4v10M12 5l6 6h-6',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M3 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M16 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M20 12a8 8 0 1 1-3-6M20 4v5h-5',
    'M4 18h6v-6h6V6M13 9l3-3 3 3',
    'M4 4h16v16H4zM12 4v16',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M12 20v-8M12 12c0-4-4-6-7-6 0 4 3 6 7 6zM12 14c0-3 3-5 6-5 0 3-3 5-6 5',
    'M10 10m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5',
    'M7 8h10l2 12H5zM9 8c0-3 6-3 6 0',
    'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
  intermediario: [
    'M4 14c0 4 4 6 8 6s8-2 8-6M8 10a4 4 0 1 1 8 0M3 14h18',
    'M4 6h16v10H4zM4 11h16M7 19a1.5 1.5 0 1 0 0-.1M17 19a1.5 1.5 0 1 0 0-.1',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M4 7h7v8H4zM13 7h7v8h-7zM4 18h16M6 18v1M18 18v1',
    'M12 3v18M10 6L4 9v6l6 3M14 6l6 3v6l-6 3',
    'M4 18h6v-6h6V6M13 9l3-3 3 3',
    'M4 4h10v6h6v10H4zM14 4h6v6',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M12 3a9 9 0 1 0 .1 0M12 7v5l3 2',
    'M3 11l5-5 5 5v8H3zM13 11l4-4 4 4v8h-8',
    'M3 9h7l1 10H2zM5 9c0-3 3-3 3 0M14 9h7l1 10h-9zM16 9c0-3 3-3 3 0',
    'M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
  avancado: [
    'M3 15h18M5 15l2-6h10l2 6M7 18a1.5 1.5 0 1 0 0-.1M17 18a1.5 1.5 0 1 0 0-.1',
    'M6 3h12v18H6zM12 3v18M9 8l1.5-2 1.5 2M12 16l1.5 2 1.5-2',
    'M12 4v16M5 8h14M5 8l-3 6h6zM19 8l-3 6h6zM8 20h8',
    'M4 20h4v-4H4zM4 16h4v-4H4zM8 20h4v-4H8zM4 12h4V8H4zM12 20h4v-4h-4z',
    'M4 4h16v16H4zM12 4v16M4 12h16',
    'M4 18h6v-6h6V6M13 9l3-3 3 3M6 6l4 4M10 6l-4 4',
    'M4 6h8v12H4zM12 6h8v12h-8zM8 9v0M16 15v0',
    'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3',
    'M15 4a8 8 0 1 0 5 13 7 7 0 0 1-5-13z',
    'M11 4a7 7 0 1 0 .1 0M16 16l5 5M11 8v4M11 15v.1',
    'M8 3h6v9l4 4a3 3 0 0 1-4 4l-6-6z',
    'M5 21V4M5 4h13v5H5M5 9h13v5H5',
    'M12 3l8 4v10l-8 4-8-4V7zM12 11l8-4M12 11v10M12 11L4 7',
  ],
}

/** O ícone de uma parada da Faísca; o Explorador mostra o número (`null`). */
export function iconeDaParada({ perfil, level }: QualMapa, numero: number): string | null {
  return perfil === 'explorador' ? null : (ICONE_DA_FAISCA[level][numero - 1] ?? null)
}

// ── O mapa da expedição (Explorador) ─────────────────────────────────────────────────────────

/**
 * O desenho do mapa do Explorador (canvas “Biblioteca” do Explorador Básico, 16/12/2026): uma
 * trilha em serpentina (a estrada de terra com o tracejado branco), as paradas numeradas com o nome
 * embaixo, o fundo colorido de cada acampamento atrás das suas paradas, o rótulo do acampamento na
 * primeira parada dele, o Dedé ao lado da parada de agora e, no largo, o Zappy com o balão embaixo.
 *
 * Três desenhos, todos da mesma regra (`serpentina`): o largo é o canvas (6 paradas por fileira),
 * o médio (tablet em pé) tem uma fileira por acampamento (4 paradas) e o alto (celular), 2 paradas
 * por fileira. As posições saem da trilha (o acampamento de cada parada), não de números fixos.
 */
export type Acampamento = 1 | 2 | 3 | 4 | 5
export type ZonaDoAcampamento = Readonly<{
  x: number
  y: number
  largura: number
  altura: number
  acampamento: Acampamento
}>
export type DesenhoDaExpedicao = Readonly<{
  largura: number
  altura: number
  /** O centro de cada parada (na ordem da trilha) e onde o Dedé fica quando ela é a de agora. */
  paradas: readonly (Ponto & { dede: Ponto })[]
  /** A estrada: um caminho SVG que passa por todas as paradas. */
  caminho: string
  zonas: readonly ZonaDoAcampamento[]
  /** O canto de cima à esquerda do rótulo de cada acampamento (na primeira parada dele). */
  rotulos: readonly (Ponto & { acampamento: Acampamento; largura: number })[]
  /** O diâmetro da parada, a largura e a letra do nome embaixo e a altura do Dedé. */
  parada: number
  nome: number
  letra: number
  rotulo: number
  dede: number
  /** O Zappy e o balão dentro do mapa (só no largo, como no canvas). */
  zappy: Readonly<{
    x: number
    y: number
    tamanho: number
    balao: Ponto & { largura: number }
  }> | null
}>

type Regra = Readonly<{
  largura: number
  xs: readonly number[]
  topo: number
  passo: number
  /** Espaço a mais antes de uma fileira que começa um acampamento (para o rótulo). */
  salto: number
  parada: number
  nome: number
  letra: number
  rotulo: number
  dede: number
  /** Quanto o fundo do acampamento passa da parada: dos lados, em cima e embaixo. */
  zona: Readonly<{ lado: number; cima: number; baixo: number }>
  /** Onda da estrada entre duas paradas da mesma fileira e a curva na virada de fileira. */
  onda: number
  volta: number
  /** O que vem embaixo da última fileira (o nome, e no largo o Zappy). */
  rodape: number
  zappy: boolean
}>

/** A largura estimada do rótulo (letra 900, pílula com o triângulo): para não sair do mapa. */
function larguraDoRotulo(texto: string, letra: number) {
  return Math.round(texto.length * letra * 0.56 + letra * 2.6)
}

function serpentina(acampamentos: readonly Acampamento[], regra: Regra): DesenhoDaExpedicao {
  const colunas = regra.xs.length
  const ys: number[] = []
  const pontos = acampamentos.map((acampamento, index) => {
    const fileira = Math.floor(index / colunas)
    const k = index % colunas
    if (ys[fileira] === undefined) {
      const comeca = index > 0 && acampamento !== acampamentos[index - 1]
      const anterior = ys[fileira - 1]
      ys[fileira] =
        anterior === undefined ? regra.topo : anterior + regra.passo + (comeca ? regra.salto : 0)
    }
    const x = regra.xs[fileira % 2 === 1 ? colunas - 1 - k : k] ?? 0
    return { x, y: ys[fileira] ?? 0 }
  })
  let caminho = pontos[0] ? `M${pontos[0].x} ${pontos[0].y}` : ''
  for (const [index, { x, y }] of pontos.entries()) {
    const antes = pontos[index - 1]
    if (!antes) continue
    if (antes.y === y) {
      const meio = antes.x + (x - antes.x) / 2
      caminho += ` C ${meio} ${antes.y - regra.onda}, ${meio} ${y + regra.onda}, ${x} ${y}`
    } else {
      const lado = antes.x > regra.largura / 2 ? 1 : -1
      caminho += ` C ${antes.x + lado * regra.volta} ${antes.y}, ${x + lado * regra.volta} ${y}, ${x} ${y}`
    }
  }
  const zonas: ZonaDoAcampamento[] = []
  const rotulos: (Ponto & { acampamento: Acampamento; largura: number })[] = []
  for (const [index, { x, y }] of pontos.entries()) {
    const acampamento = acampamentos[index] ?? 1
    const zona = zonas.find(
      (each) => each.acampamento === acampamento && each.y === y - regra.zona.cima,
    )
    if (zona) {
      const esquerda = Math.min(zona.x, x - regra.zona.lado)
      const direita = Math.max(zona.x + zona.largura, x + regra.zona.lado)
      zonas[zonas.indexOf(zona)] = { ...zona, x: esquerda, largura: direita - esquerda }
    } else
      zonas.push({
        x: x - regra.zona.lado,
        y: y - regra.zona.cima,
        largura: regra.zona.lado * 2,
        altura: regra.zona.cima + regra.zona.baixo,
        acampamento,
      })
    if (index === 0 || acampamentos[index - 1] !== acampamento) {
      const largura = larguraDoRotulo(ACAMPAMENTO_CURTO[acampamento], regra.rotulo)
      const esquerda = Math.min(Math.max(8, x - regra.zona.lado + 4), regra.largura - largura - 8)
      rotulos.push({ x: esquerda, y: y - regra.zona.cima + 6, acampamento, largura })
    }
  }
  // Um acampamento em fileiras com as mesmas colunas (o médio e o alto) vira um bloco só.
  const blocos = ([1, 2, 3, 4, 5] as const).flatMap((acampamento) => {
    const dele = zonas.filter((zona) => zona.acampamento === acampamento)
    const primeira = dele[0]
    if (!primeira) return []
    const iguais = dele.every((zona) => zona.x === primeira.x && zona.largura === primeira.largura)
    if (!iguais) return dele
    const fim = Math.max(...dele.map((zona) => zona.y + zona.altura))
    return [{ ...primeira, altura: fim - primeira.y }]
  })
  const paradas = pontos.map(({ x, y }) => {
    const lado = x <= regra.largura / 2 ? -1 : 1
    return {
      x,
      y,
      dede: { x: x + lado * (regra.parada / 2 + regra.dede * 0.42), y: y - regra.dede * 0.3 },
    }
  })
  const ultima = ys[ys.length - 1] ?? regra.topo
  const zappy = regra.zappy
    ? {
        x: 20 + 48,
        y: ultima + regra.rodape - 48 - 10,
        tamanho: 96,
        balao: { x: 134, y: ultima + regra.rodape - 48 - 10, largura: 610 },
      }
    : null
  return {
    largura: regra.largura,
    altura: ultima + regra.rodape,
    paradas,
    caminho,
    zonas: blocos,
    rotulos,
    parada: regra.parada,
    nome: regra.nome,
    letra: regra.letra,
    rotulo: regra.rotulo,
    dede: regra.dede,
    zappy,
  }
}

/** O largo é o canvas (1200 × 800) sem a barra de cima: 6 paradas por fileira. */
const LARGO_DA_EXPEDICAO: Regra = {
  largura: 1200,
  xs: [130, 318, 506, 694, 882, 1070],
  topo: 118,
  passo: 193,
  salto: 0,
  parada: 72,
  nome: 160,
  letra: 14,
  rotulo: 14,
  dede: 96,
  zona: { lado: 78, cima: 112, baixo: 60 },
  onda: 26,
  volta: 130,
  rodape: 196,
  zappy: true,
}
/** O médio (tablet em pé): uma fileira por acampamento, 4 paradas. */
const MEDIO_DA_EXPEDICAO: Regra = {
  largura: 800,
  xs: [118, 306, 494, 682],
  topo: 112,
  passo: 196,
  salto: 0,
  parada: 72,
  nome: 160,
  letra: 14,
  rotulo: 14,
  dede: 92,
  zona: { lado: 82, cima: 112, baixo: 66 },
  onda: 26,
  volta: 112,
  rodape: 84,
  zappy: false,
}
/** O alto (celular): 2 paradas por fileira, cada acampamento com o seu rótulo em cima. */
const ALTO_DA_EXPEDICAO: Regra = {
  largura: 360,
  xs: [96, 264],
  topo: 104,
  passo: 136,
  salto: 70,
  parada: 64,
  nome: 150,
  letra: 14,
  rotulo: 13,
  dede: 72,
  zona: { lado: 84, cima: 98, baixo: 82 },
  onda: 20,
  volta: 74,
  rodape: 90,
  zappy: false,
}

/**
 * O alto do Intermediário (celular), como no canvas do Explorador Intermediário: uma fileira por
 * acampamento (4 paradas de 56 px), a mesma leitura do mapa médio no tamanho do celular.
 */
const ALTO_EM_FILEIRAS_DA_EXPEDICAO: Regra = {
  largura: 360,
  xs: [50, 137, 223, 310],
  topo: 100,
  passo: 132,
  salto: 0,
  parada: 56,
  nome: 86,
  letra: 12,
  rotulo: 12,
  dede: 60,
  zona: { lado: 44, cima: 70, baixo: 56 },
  onda: 16,
  volta: 56,
  rodape: 70,
  zappy: false,
}

/** A partir de que largura o mapa do Explorador usa o médio e o largo. */
export const LARGURA_DA_EXPEDICAO_MEDIA = 560
export const LARGURA_DA_EXPEDICAO_LARGA = 900

/** O desenho do mapa do Explorador para a largura de agora, pelo acampamento de cada parada. */
export function desenhoDaExpedicao(
  largura: number,
  acampamentos: readonly Acampamento[],
  level: FaiscaTrail['level'] = 'basico',
): DesenhoDaExpedicao {
  const regra =
    largura >= LARGURA_DA_EXPEDICAO_LARGA
      ? LARGO_DA_EXPEDICAO
      : largura >= LARGURA_DA_EXPEDICAO_MEDIA
        ? MEDIO_DA_EXPEDICAO
        : level === 'intermediario'
          ? ALTO_EM_FILEIRAS_DA_EXPEDICAO
          : ALTO_DA_EXPEDICAO
  return serpentina(acampamentos, regra)
}
