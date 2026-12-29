import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'

/**
 * A régua das sete faixas (design system "Sistema Zero Kids", aprovado em 24/12/2026).
 *
 * Fonte única das medidas e das cores com função: `bun run regua:gen` escreve o `regua.css`, e o
 * teste `tests/kids/regua.test.ts` reprova o arquivo desatualizado e qualquer diferença com o
 * design system. Nenhuma tela escreve medida de peça à mão: usa a variável `--fx-*` da faixa.
 *
 * A ordem dos sete valores é a das faixas: Faísca, Explorador, Construtor, Inventor, Arquiteto,
 * Visionário e Realizador. Os valores estão em px; o CSS sai em rem (menos linha e degrau), para
 * acompanhar o tamanho de letra do navegador.
 */
export const FAIXAS: readonly AgeBand[] = AGE_BANDS

type Sete = readonly [number, number, number, number, number, number, number]
interface Medida {
  variavel: `--fx-${string}`
  oQueE: string
  valores: Sete
  /** Sobe com "Botões maiores" (Apoios). */
  sobe?: true
  /** Fica em px: não acompanha o tamanho da letra. */
  px?: true
}

export const REGUA = {
  toque: {
    variavel: '--fx-toque',
    oQueE: 'Botão, Voltar, Fechar e linha do menu',
    valores: [68, 58, 52, 50, 44, 44, 44],
    sobe: true,
  },
  grande: {
    variavel: '--fx-toque-g',
    oQueE: 'Botão principal da tela',
    valores: [84, 70, 62, 58, 52, 52, 52],
    sobe: true,
  },
  ouvir: {
    variavel: '--fx-ouvir',
    oQueE: 'Ouvir e abas',
    valores: [56, 50, 46, 44, 44, 44, 44],
    sobe: true,
  },
  ladrilho: {
    variavel: '--fx-ladrilho',
    oQueE: 'Quadrado colorido com ícone',
    valores: [52, 44, 38, 36, 32, 32, 32],
    sobe: true,
  },
  icone: {
    variavel: '--fx-icone',
    oQueE: 'Ícone dentro do botão',
    valores: [28, 26, 24, 22, 20, 20, 20],
    sobe: true,
  },
  parada: {
    variavel: '--fx-parada',
    oQueE: 'Parada do mapa e convite "Continuar"',
    valores: [96, 84, 76, 72, 64, 62, 60],
  },
  selo: {
    variavel: '--fx-selo',
    oQueE: 'Selo da etapa e baú, na trilha',
    valores: [112, 96, 88, 84, 76, 74, 72],
  },
  seloAgora: {
    variavel: '--fx-selo-agora',
    oQueE: 'Selo da etapa de agora',
    valores: [144, 112, 104, 98, 90, 88, 86],
  },
  linhaTrilha: {
    variavel: '--fx-trilha',
    oQueE: 'Distância de uma etapa à outra no caminho',
    valores: [260, 228, 210, 198, 184, 180, 176],
  },
  zappy: {
    variavel: '--fx-zappy',
    oQueE: 'Zappy ao lado do balão',
    valores: [118, 100, 84, 72, 60, 56, 52],
  },
  espera: {
    variavel: '--fx-espera',
    oQueE: 'Altura da cena de espera',
    valores: [380, 340, 300, 270, 170, 170, 170],
  },
  raio: {
    variavel: '--fx-raio',
    oQueE: 'Canto do botão (o botão grande soma 3)',
    valores: [22, 18, 16, 15, 14, 14, 14],
  },
  raioCarta: {
    variavel: '--fx-raio-carta',
    oQueE: 'Canto do cartão',
    valores: [28, 26, 24, 22, 20, 20, 20],
  },
  raioJanela: {
    variavel: '--fx-raio-janela',
    oQueE: 'Canto da janela',
    valores: [36, 32, 28, 26, 22, 22, 22],
  },
  degrau: {
    variavel: '--fx-relevo',
    oQueE: 'Altura do degrau',
    valores: [5, 5, 4, 4, 4, 4, 4],
    px: true,
  },
  contorno: {
    variavel: '--fx-contorno',
    oQueE: 'Espessura da linha',
    valores: [2, 2, 2, 2, 1.5, 1.5, 1.5],
    px: true,
  },
  vao: {
    variavel: '--fx-vao',
    oQueE: 'Espaço entre blocos da página',
    valores: [30, 28, 26, 24, 22, 21, 20],
  },
  margem: {
    variavel: '--fx-margem',
    oQueE: 'Margem da página no computador',
    valores: [52, 48, 44, 40, 40, 38, 36],
  },
  menu: {
    variavel: '--fx-menu',
    oQueE: 'Largura do menu',
    valores: [276, 268, 260, 252, 240, 236, 232],
  },
  janela: {
    variavel: '--fx-janela',
    oQueE: 'Largura da janela',
    valores: [880, 736, 680, 640, 600, 600, 600],
  },
  janelaG: {
    variavel: '--fx-janela-g',
    oQueE: 'Janela larga: duas colunas, comparar ou escolher',
    valores: [1000, 960, 900, 860, 800, 800, 800],
  },
  janelaX: {
    variavel: '--fx-janela-x',
    oQueE: 'Janela inteira: materiais e galerias',
    valores: [1240, 1240, 1240, 1240, 1240, 1240, 1240],
  },
  titulo: {
    variavel: '--fx-titulo',
    oQueE: 'Título da página',
    valores: [56, 48, 44, 42, 38, 36, 34],
  },
  secao: {
    variavel: '--fx-secao',
    oQueE: 'Título de parte da página',
    valores: [36, 32, 28, 26, 24, 23, 22],
  },
  cartao: {
    variavel: '--fx-cartao',
    oQueE: 'Nome no cartão',
    valores: [24, 22, 21, 20, 19, 19, 18],
  },
  texto: { variavel: '--fx-texto', oQueE: 'Texto', valores: [20, 19, 18, 17, 16, 16, 16] },
  apoio: {
    variavel: '--fx-apoio',
    oQueE: 'Texto de apoio',
    valores: [18, 17, 16, 15, 15, 15, 15],
  },
  letra: {
    variavel: '--fx-letra',
    oQueE: 'Letra do botão',
    valores: [22, 20, 18, 17, 17, 17, 17],
    sobe: true,
  },
  letraG: {
    variavel: '--fx-letra-g',
    oQueE: 'Letra do botão principal',
    valores: [28, 24, 21, 19, 18, 18, 18],
    sobe: true,
  },
  /** O trilho do liga e desliga (`band-controls.tsx`), que já era igual nas sete faixas. */
  chaveLargura: {
    variavel: '--fx-int-w',
    oQueE: 'Largura do liga e desliga',
    valores: [96, 80, 64, 64, 52, 52, 52],
    sobe: true,
  },
  chaveAltura: {
    variavel: '--fx-int-h',
    oQueE: 'Altura do liga e desliga',
    valores: [56, 46, 36, 36, 30, 30, 30],
    sobe: true,
  },
  chaveFolga: {
    variavel: '--fx-int-p',
    oQueE: 'Folga dentro do liga e desliga',
    valores: [5, 5, 4, 4, 3, 3, 3],
    px: true,
  },
} as const satisfies Record<string, Medida>

export type NomeDaMedida = keyof typeof REGUA

/** "Botões maiores" na primeira faixa, que não tem faixa anterior de onde tirar a medida. */
export const FAISCA_MAIOR: Partial<Record<NomeDaMedida, number>> = {
  toque: 84,
  grande: 96,
  ouvir: 64,
  ladrilho: 60,
  icone: 32,
  letra: 24,
  letraG: 30,
}

/** No celular os títulos encolhem e a margem diminui; o alvo de toque continua o da faixa. */
export const NO_CELULAR: Partial<Record<NomeDaMedida, Sete>> = {
  titulo: [34, 32, 30, 30, 28, 28, 28],
  secao: [27, 26, 24, 23, 22, 22, 22],
  margem: [16, 16, 16, 16, 16, 16, 16],
  vao: [22, 20, 19, 18, 18, 17, 17],
  zappy: [84, 84, 84, 72, 60, 56, 52],
  espera: [230, 210, 190, 180, 170, 170, 170],
}
export const MARGEM_NO_TABLET = 28

/**
 * Com o celular deitado falta altura: o que se toca encolhe até os 44 px, e a barra e as abas deixam
 * a tela para o jogo e a mesa. A letra continua a da faixa, e "Botões maiores" continua valendo.
 */
export const NO_CELULAR_DEITADO: Partial<Record<NomeDaMedida, Sete>> = {
  toque: [52, 48, 46, 44, 44, 44, 44],
  grande: [60, 54, 52, 50, 48, 48, 48],
  ouvir: [46, 44, 44, 44, 44, 44, 44],
  ladrilho: [40, 36, 34, 32, 32, 32, 32],
  icone: [24, 22, 22, 20, 20, 20, 20],
  titulo: [30, 28, 28, 26, 26, 26, 26],
  secao: [24, 23, 22, 21, 20, 20, 20],
  vao: [14, 14, 13, 13, 12, 12, 12],
  margem: [16, 16, 16, 16, 16, 16, 16],
  zappy: [60, 60, 56, 56, 52, 52, 48],
  espera: [130, 120, 120, 110, 110, 110, 110],
}

/** Cores com função: base e degrau. A cor da ação (`--sz-action`) segue a cor que a pessoa escolheu. */
export const CORES = {
  amarelo: ['#ffc02e', '#b98100'],
  verde: ['#0b7a54', '#005639'],
  azul: ['#1b5cf3', '#1343b8'],
  noite: ['#0f1a33', '#000000'],
  vermelho: ['#cf3f36', '#8f2620'],
  roxo: ['#6d3bf5', '#4a1fc4'],
  laranja: ['#b55a00', '#7a3b00'],
  teal: ['#0e7c86', '#095a61'],
  rosa: ['#c8246f', '#8f1a50'],
  cinza: ['#5b6785', '#3d4763'],
} as const
export type CorDeFuncao = keyof typeof CORES

export const ESTADOS = {
  'certo-suave': '#d7ffb8',
  'certo-texto': '#2b7000',
  'quase-suave': '#fff3c4',
  'quase-texto': '#5c4400',
  'guardado-suave': '#dff3ea',
  'guardado-texto': '#005639',
  progresso: '#2fbf71',
  estrela: '#ffc02e',
  'estrela-vazia': '#74829b',
  'conquista-pendente': '#f3f6fb',
  'chave-desligada': '#8592ab',
  veu: '#5d6880',
  'acao-suave': '#eef3ff',
} as const

/** A medida de uma faixa, em px, para quem calcula fora do CSS (o caminho da trilha, o mapa). */
export function medidaDaFaixa(nome: NomeDaMedida, faixa: AgeBand): number {
  return REGUA[nome].valores[FAIXAS.indexOf(faixa)] ?? REGUA[nome].valores[0]
}

/** A faixa vai daqui em diante? `desde(faixa, 'construtor')`. */
export function desde(faixa: AgeBand, primeira: AgeBand): boolean {
  return FAIXAS.indexOf(faixa) >= FAIXAS.indexOf(primeira)
}

/** O degrau da escadinha: dá o valor da faixa mais próxima que ficou para trás. */
export function passo<T>(faixa: AgeBand, valores: Partial<Record<AgeBand, T>> & { faisca: T }): T
export function passo<T>(faixa: AgeBand, valores: Partial<Record<AgeBand, T>>): T | undefined
export function passo<T>(faixa: AgeBand, valores: Partial<Record<AgeBand, T>>): T | undefined {
  let valor: T | undefined
  for (const cada of FAIXAS) {
    if (cada in valores) valor = valores[cada]
    if (cada === faixa) break
  }
  return valor
}

/** Altura mínima (px) e pesos das colunas de texto e arte nos três destaques do computador. */
type Capa = readonly [altura: number, texto: number, arte: number]
type Capas = Record<'inicio' | 'aprender' | 'curso', Capa>

function capas(inicio: Capa, aprender: Capa, curso = aprender): Capas {
  return { inicio, aprender, curso }
}

export const DESTAQUES = {
  faisca: capas([400, 1, 1.15], [400, 1.25, 1], [400, 1, 1.15]),
  explorador: capas([330, 1.05, 1.1], [350, 1.15, 1]),
  construtor: capas([300, 1.05, 1.1], [316, 1.15, 1]),
  inventor: capas([280, 1.05, 1.1], [296, 1.15, 1]),
  arquiteto: capas([230, 1.05, 0.8], [246, 1.15, 0.8]),
  visionario: capas([230, 1.05, 0.8], [246, 1.15, 0.8]),
  realizador: capas([230, 1.05, 0.8], [246, 1.15, 0.8]),
} satisfies Record<AgeBand, Capas>

/** No celular a arte fica acima do texto, com a altura indicada nas pranchas de cada faixa. */
export const ALTURA_DA_ARTE = {
  faisca: { inicio: 190 },
  explorador: { inicio: 200, aprender: 170, curso: 170 },
  construtor: { inicio: 170, aprender: 170, curso: 170 },
  inventor: { inicio: 170, aprender: 170, curso: 170 },
  arquiteto: { inicio: 170, aprender: 170, curso: 170 },
  visionario: { inicio: 170, aprender: 170, curso: 170 },
  realizador: { inicio: 170, aprender: 170, curso: 170 },
} satisfies Record<AgeBand, Partial<Record<keyof Capas, number>>>

/** Em Criar, só estas três faixas têm a retomada colorida. As demais usam a linha compacta. */
export const CAPA_CRIAR: Partial<Record<AgeBand, readonly [altura: number, largura: number]>> = {
  explorador: [300, 400],
  construtor: [230, 312],
  inventor: [204, 280],
}

/** Acabamentos das propostas. O mesmo contraste vale no menu, na conta e nas janelas. */
export const ACABAMENTOS = {
  branco: '#fff',
  preto: '#000',
  'entrada-degrau': '#0a1020',
  'ajuda-degrau': '#d99a00',
  'menu-dias': '#ff9d5c',
  'menu-xp': '#8fb0ff',
  dias: '#a34700',
  moedas: '#8a6000',
  'noite-adulto': '#3b4a6d',
  'noite-painel': '#243152',
  'noite-contorno': '#33415f',
  'personagem-fundo': '#ffd9a6',
  'quarto-fundo': '#dbe6f7',
  'pensa-papel': '#fdf3e3',
  'medalha-contorno': '#b3c0d4',
  'por-ganhar': '#aebbd0',
  'certificado-fundo': '#fffdf5',
  'liga-bronze': '#9a5a26',
  'liga-ouro': '#8f5e00',
  'liga-platina': '#1f7482',
  'liga-diamante': '#4a63d6',
  'podio-bronze': '#e6a86c',
  'podio-prata': '#cbd5e6',
  'etapa-aro': '#d7dfeb',
  'etapa-feita': '#7a4a00',
  'trilha-traco': '#c9d5e6',
  'grade-blocos': '#c3cee1',
  'janela-veu': ESTADOS.veu,
  'painel-veu': 'rgb(15 26 51 / 0.62)',
  'janela-degrau': '#26324c',
  'vidro-fino': 'rgb(255 255 255 / 0.1)',
  vidro: 'rgb(255 255 255 / 0.2)',
  'vidro-forte': 'rgb(255 255 255 / 0.25)',
  'vidro-estrela': 'rgb(255 255 255 / 0.7)',
  'trilha-sombra': 'rgb(15 23 42 / 0.06)',
  'arquipelago-noite': '#0e1430',
  'arquipelago-ceu': '#16244f',
  'arquipelago-horizonte': '#24407a',
  'arquipelago-luz': '#ffd56b',
  'arquipelago-recado': '#dfe7fb',
  'arquipelago-barra': '#ffffff2e',
  'entrada-sombra': 'rgb(0 0 0 / 0.22)',
} as const
