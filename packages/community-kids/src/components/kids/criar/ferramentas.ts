import { type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { CorDeFuncao, Icone } from '@sistemazero/ui/kids'
import { Blocks, Box, Lightbulb, Monitor, Music, Palette } from 'lucide-react'
import type { FerramentaComCriacoes, FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import type { HomeCreation } from '@/lib/home-model'
import type { KidsCreativeTool } from '@/server/creative-tools'

/**
 * As seis entradas de Criar: a cor, o desenho e as palavras de cada uma, por faixa. Os títulos da
 * Faísca são os do botão grande da galeria que cada escolha abre.
 */
type Entrada = {
  nome: string
  href: string
  icone: Icone
  cor: CorDeFuncao
  /** O que se faz nela: na Faísca e no Explorador ela aparece pelo verbo. */
  faisca: { titulo: string; frase: string }
  explorador: { titulo: string; frase: string; arte: string }
}
type Ferramenta = Entrada & {
  /** Até o Explorador, a plaquinha da criação diz o que ela é, e não o nome da ferramenta. */
  tipo: string
  /** O título do cartão dela em Minhas criações, por ferramenta. */
  criacoes: string
  galeria: string
  /** "Você mexeu nele", "nela". */
  mexeu: 'nele' | 'nela'
}

export const FERRAMENTA: Record<FerramentaComCriacoes, Ferramenta> &
  Record<'meu-computador', Entrada> = {
  'estudio-completo': {
    nome: 'Estúdio',
    href: '/estudio',
    icone: Blocks,
    cor: 'azul',
    faisca: { titulo: 'Criar um jogo', frase: 'no Estúdio' },
    explorador: { titulo: 'Criar um jogo', frase: 'No Estúdio, com blocos', arte: 'c-sapo2' },
    tipo: 'Jogo',
    criacoes: 'Jogos do Estúdio',
    galeria: 'Abrir galeria',
    mexeu: 'nele',
  },
  pinta: {
    nome: 'Pinta',
    href: '/pinta',
    icone: Palette,
    cor: 'roxo',
    faisca: { titulo: 'Desenhar', frase: 'no Pinta' },
    explorador: { titulo: 'Desenhar', frase: 'No Pinta', arte: 'd-gatoheroi' },
    tipo: 'Desenho',
    criacoes: 'Desenhos do Pinta',
    galeria: 'Abrir galeria',
    mexeu: 'nele',
  },
  molda: {
    nome: 'Molda',
    href: '/molda',
    icone: Box,
    cor: 'teal',
    faisca: { titulo: 'Montar', frase: 'no Molda' },
    explorador: { titulo: 'Montar em 3D', frase: 'No Molda, com peças', arte: 'm-castelo' },
    tipo: 'Modelo',
    criacoes: 'Criações do Molda',
    galeria: 'Abrir galeria',
    mexeu: 'nele',
  },
  pensa: {
    nome: 'Pensa',
    href: '/pensa',
    icone: Lightbulb,
    cor: 'laranja',
    faisca: { titulo: 'Nova ideia', frase: 'no Pensa' },
    explorador: { titulo: 'Planejar uma ideia', frase: 'No Pensa, com figuras', arte: 'p-sapo' },
    tipo: 'Ideia',
    criacoes: 'Ideias do Pensa',
    galeria: 'Abrir minhas ideias',
    mexeu: 'nela',
  },
  sonora: {
    nome: 'Sonora',
    href: '/sonora',
    icone: Music,
    cor: 'rosa',
    faisca: { titulo: 'Fazer música', frase: 'no Sonora' },
    explorador: { titulo: 'Fazer uma música', frase: 'No Sonora, com cores', arte: 's-xilofone' },
    tipo: 'Música',
    criacoes: 'Músicas do Sonora',
    galeria: 'Abrir galeria',
    mexeu: 'nela',
  },
  'meu-computador': {
    nome: 'Meu Computador',
    href: '/meu-computador',
    icone: Monitor,
    cor: 'verde',
    faisca: { titulo: 'Computador', frase: 'Meu Computador' },
    explorador: {
      titulo: 'Usar o computador',
      frase: 'No Meu Computador',
      arte: 't-computador',
    },
  },
}

/** A ordem do Explorador em diante. A Faísca começa pelo desenho. */
export const ORDEM: readonly FerramentaDoCriar[] = [
  'estudio-completo',
  'pinta',
  'molda',
  'pensa',
  'sonora',
  'meu-computador',
]
const ORDEM_DA_FAISCA: readonly FerramentaDoCriar[] = [
  'pinta',
  'molda',
  'estudio-completo',
  'pensa',
  'sonora',
  'meu-computador',
]
/** As que têm criações na conta, na ordem do filtro. */
export const COM_CRIACOES: readonly FerramentaComCriacoes[] = [
  'estudio-completo',
  'pinta',
  'molda',
  'pensa',
  'sonora',
]

/**
 * `abre`: leva à ferramenta. `cursos`: o Estúdio ainda sem blocos. `acesso`: fora do acesso da
 * conta. `faixa`: chega em outra faixa. `falhou`: não deu para conferir agora.
 */
export type EstadoDaEscolha = 'abre' | 'cursos' | 'acesso' | 'faixa' | 'falhou'
export type Escolha = {
  id: FerramentaDoCriar
  estado: EstadoDaEscolha
  /** Só em `faixa`: o nome da faixa em que ela chega. */
  chega?: string
}

function estado(tool: KidsCreativeTool): EstadoDaEscolha {
  if (tool.state === 'band-locked') return 'faixa'
  if (tool.state === 'not-included') return 'acesso'
  if (tool.state !== 'available') return 'falhou'
  if (!tool.studioCurriculum || tool.studioCurriculum === 'ready') return 'abre'
  return tool.studioCurriculum === 'empty' ? 'cursos' : 'falhou'
}

/**
 * As escolhas da página, na ordem da faixa. A de outra faixa só aparece do Arquiteto em diante, e a
 * que a conta não tem não aparece no Construtor nem no Inventor. O Sonora e o Meu Computador abrem
 * para todo perfil com faixa.
 */
export function escolhasDoCriar(
  tools: readonly KidsCreativeTool[],
  faixa: AgeBand | null,
  nomeDaFaixa: (faixa: AgeBand) => string,
): Escolha[] {
  const lugar = faixa ? ageBandIndex(faixa) : 0
  const aparece = (qual: EstadoDaEscolha) =>
    qual === 'faixa'
      ? lugar >= ageBandIndex('arquiteto')
      : qual !== 'acesso' || (faixa !== 'construtor' && faixa !== 'inventor')
  return (faixa === 'faisca' ? ORDEM_DA_FAISCA : ORDEM).flatMap((id): Escolha[] => {
    if (id === 'sonora' || id === 'meu-computador') return faixa ? [{ id, estado: 'abre' }] : []
    const tool = tools.find((item) => item.id === id)
    if (!tool) return []
    const qual = estado(tool)
    if (!aparece(qual)) return []
    return [
      {
        id,
        estado: qual,
        ...(tool.opensAt && qual === 'faixa' && { chega: nomeDaFaixa(tool.opensAt) }),
      },
    ]
  })
}

/** Por que ela não abre, nas palavras da faixa. */
export function motivo({ id, estado, chega }: Escolha, faixa: AgeBand | null): string {
  const { nome } = FERRAMENTA[id]
  if (faixa === 'faisca') return estado === 'acesso' ? 'Peça para um adulto.' : 'Agora não abre.'
  if (estado === 'faixa') return chega ? `Chega na faixa ${chega}.` : 'Ainda não é da sua faixa.'
  if (faixa === 'explorador')
    return estado === 'acesso'
      ? `O ${nome} não faz parte do seu acesso.`
      : estado === 'cursos'
        ? 'Os blocos chegam nos cursos.'
        : `O ${nome} não abriu agora.`
  return estado === 'acesso'
    ? 'Não incluído nos acessos desta conta.'
    : estado === 'cursos'
      ? 'Os blocos para criar vêm das trilhas.'
      : 'Não foi possível consultar agora.'
}

const NO_CORE = {
  'estudio-completo': 'studio',
  pinta: 'pinta',
  molda: 'molda',
  pensa: 'pensa',
} as const

const DO_CONSTRUTOR: Record<FerramentaDoCriar, string> = {
  'estudio-completo': 'Monte jogos com blocos: regras, valores e fases.',
  pinta: 'Desenhe com camadas, quadros e mapas.',
  molda: 'Modele em 3D com vistas e materiais.',
  pensa: 'Planeje com o quadro.',
  sonora: 'Monte músicas e sons para os seus jogos.',
  'meu-computador': 'Treine arquivos, digitação e programas.',
}
const DO_INVENTOR = {
  sonora: 'Combine melodia, ritmo e efeitos em duas partes.',
  'meu-computador': 'Organize arquivos, escreva textos e treine a digitação.',
} as const
const DO_ARQUITETO: Record<FerramentaDoCriar, { frase: string; etiquetas: readonly string[] }> = {
  'estudio-completo': {
    frase: 'Jogos com blocos, Ponte e código no Estúdio Pro.',
    etiquetas: ['Blocos', 'Ponte', 'Pro'],
  },
  pinta: {
    frase: 'Personagens, cenários e animações quadro a quadro.',
    etiquetas: ['Camadas', 'Quadros'],
  },
  molda: { frase: 'Peças e cenários 3D com medidas exatas.', etiquetas: ['Vistas', 'Precisão'] },
  pensa: {
    frase: 'Planos, critérios, fontes e decisões do projeto.',
    etiquetas: ['Decisões', 'Versões'],
  },
  sonora: { frase: 'Melodia, ritmo e baixo em três partes.', etiquetas: ['Partes', 'Baixo'] },
  'meu-computador': {
    frase: 'Pastas, textos, mensagens e digitação para treinar.',
    etiquetas: ['Arquivos', 'Digitação'],
  },
}
const DAS_MAIORES: Record<FerramentaDoCriar, string> = {
  'estudio-completo': 'Monte jogos com blocos.',
  pinta: 'Desenhe personagens e cenários.',
  molda: 'Monte peças em 3D.',
  pensa: 'Registre e organize suas ideias.',
  sonora: 'Crie músicas e efeitos.',
  'meu-computador': 'Treine programas e digitação.',
}

/** O que a ferramenta faz e o nível dela, do Construtor em diante. */
export function sobreAFerramenta(
  id: FerramentaDoCriar,
  faixa: AgeBand | null,
  comZappy: boolean,
): { frase: string; etiquetas: readonly string[] } {
  if (faixa === 'construtor' || faixa === 'inventor') {
    const nivel: Record<FerramentaDoCriar, string | null> = {
      'estudio-completo': faixa === 'inventor' ? 'Jogo 2D e 3D' : 'Jogo 2D',
      pinta: 'Completo',
      molda: 'Intermediário',
      pensa: comZappy ? 'Com o Zappy' : null,
      sonora: faixa === 'inventor' ? 'Duas partes' : 'Melodia e ritmo',
      'meu-computador': 'Treino',
    }
    const frase =
      faixa === 'inventor'
        ? id === 'sonora' || id === 'meu-computador'
          ? DO_INVENTOR[id]
          : creatorPedagogicalPresentation(NO_CORE[id], 'inventor').help
        : id === 'pensa' && comZappy
          ? 'Planeje com o quadro e o Zappy.'
          : DO_CONSTRUTOR[id]
    return { frase, etiquetas: nivel[id] ? [nivel[id]] : [] }
  }
  return faixa === 'arquiteto' ? DO_ARQUITETO[id] : { frase: DAS_MAIORES[id], etiquetas: [] }
}

/** A criação abre mesmo a ferramenta dela (a de uma ferramenta fechada só aparece na lista). */
export const abreAqui = ({ href }: Pick<HomeCreation, 'href'>) => !href.startsWith('/criar')
