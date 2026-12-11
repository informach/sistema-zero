import { z } from 'zod'
import { type AgeBand, AgeBandSchema } from '../age-bands'
import type { CreatorPresentationSupports } from './presentation'

export const PEDAGOGICAL_CREATOR_TOOLS = ['pensa', 'molda', 'studio', 'pinta'] as const
export type PedagogicalCreatorTool = (typeof PEDAGOGICAL_CREATOR_TOOLS)[number]

/** Presentation describes operations, never grants, document formats or visual tokens. */
export const CreatorPedagogicalPresentationSchema = z.strictObject({
  version: z.literal(1),
  tool: z.enum(PEDAGOGICAL_CREATOR_TOOLS),
  band: AgeBandSchema.nullable(),
  detail: z.enum(['initial', 'expanded']),
  primaryActions: z.array(z.string().min(1)).readonly(),
  contextualActions: z.array(z.string().min(1)).readonly(),
  additionalActions: z.array(z.string().min(1)).readonly(),
  help: z.string().min(1),
  supports: z.strictObject({
    words: z.boolean(),
    largeControls: z.boolean(),
    reducedMotion: z.boolean(),
    narration: z.boolean(),
  }),
})
export type CreatorPedagogicalPresentation = Readonly<
  z.infer<typeof CreatorPedagogicalPresentationSchema>
>

interface ToolActions {
  initial: readonly string[]
  later: readonly string[]
  context: readonly string[]
  more: readonly string[]
}

const ACTIONS: Record<PedagogicalCreatorTool, ToolActions> = {
  pensa: {
    initial: ['add', 'draw', 'select', 'move', 'undo', 'redo', 'fit'],
    later: ['add', 'select', 'connect', 'group', 'find', 'undo', 'redo', 'fit'],
    context: ['edit', 'move', 'duplicate', 'remove', 'connect', 'group'],
    more: ['connect', 'group', 'find', 'labels', 'references', 'decisions', 'versions'],
  },
  pinta: {
    initial: ['pencil', 'eraser', 'fill', 'rect', 'ellipse'],
    later: ['pencil', 'eraser', 'fill', 'select', 'rect', 'ellipse', 'picker'],
    context: ['move', 'duplicate', 'resize', 'rotate', 'order', 'group'],
    more: ['select', 'line', 'picker', 'recolor', 'layers', 'frames', 'maps', 'export'],
  },
  molda: {
    initial: ['add', 'select', 'move', 'size', 'color', 'fit'],
    later: ['add', 'select', 'move', 'rotate', 'size', 'material', 'duplicate', 'fit'],
    context: ['move', 'rotate', 'size', 'duplicate', 'group', 'remove'],
    more: ['parts', 'views', 'align', 'mirror', 'precision', 'mesh', 'paint', 'animation'],
  },
  studio: {
    initial: ['events', 'movement', 'appearance', 'run', 'stop', 'undo', 'redo'],
    later: ['events', 'movement', 'appearance', 'control', 'run', 'stop', 'undo', 'redo'],
    context: ['parameters', 'duplicate', 'move', 'remove', 'help'],
    more: ['sound', 'control', 'values', 'functions', 'search', 'inspect'],
  },
}

const HELP: Record<PedagogicalCreatorTool, Record<AgeBand, string>> = {
  pensa: {
    faisca: 'Você pode desenhar uma ideia. Escolha uma parte para mudar.',
    explorador: 'Você pode juntar imagens e palavras e ligar suas ideias.',
    construtor: 'Organize as partes da sua ideia. Você pode guardar uma referência.',
    inventor: 'Relacione as partes, registre dúvidas e compare possibilidades.',
    arquiteto: 'Registre critérios e fontes para poder rever suas decisões.',
    visionario: 'Organize referências, alternativas e decisões no ritmo do seu projeto.',
    realizador: 'Comece com uma ideia. Organize e retome quando precisar.',
  },
  pinta: {
    faisca: 'Escolha como desenhar. Você pode desfazer e tentar de outro jeito.',
    explorador: 'Escolha a parte que quer mudar. Fazer uma cópia mantém a primeira.',
    construtor: 'As camadas ajudam a mudar uma parte sem alterar as outras.',
    inventor: 'Organize as partes e confira o efeito das mudanças na composição.',
    arquiteto: 'Revise contraste, posição e legibilidade conforme sua intenção.',
    visionario: 'Organize os elementos para localizar, reutilizar e revisar sua produção.',
    realizador: 'Desenhe ou combine formas. Consulte as ferramentas conforme precisar.',
  },
  molda: {
    faisca: 'Mudar a vista não muda a peça. Você pode olhar de outro lado.',
    explorador: 'Mover, girar e mudar o tamanho fazem coisas diferentes.',
    construtor: 'Use outra vista para conferir a posição e o tamanho das peças.',
    inventor: 'Compare proporções e use referências para conferir as relações.',
    arquiteto: 'Confira a seleção e o referencial antes de transformar o conjunto.',
    visionario: 'Organize as partes e examine o modelo por diferentes vistas.',
    realizador: 'Comece pelas formas e vistas. Consulte medidas quando precisar.',
  },
  studio: {
    faisca: 'Escolha uma ação, rode e veja o que aconteceu. Você pode parar.',
    explorador: 'Veja o que inicia a sequência e o que muda quando ela roda.',
    construtor: 'Compare o valor inicial com o que muda durante a execução.',
    inventor: 'Teste uma hipótese e confira como uma parte afeta a outra.',
    arquiteto: 'Teste situações diferentes e use o resultado para revisar as regras.',
    visionario: 'Organize as partes e investigue uma mudança de cada vez.',
    realizador: 'Comece por uma regra e observe seu efeito. A ajuda continua disponível.',
  },
}

/**
 * O jeito de tela das ferramentas para as faixas que têm apresentação visual própria (propostas
 * visuais de 11/12/2026: Faísca e Explorador). As demais faixas, e a falta de faixa, usam a tela
 * comum (`null`). Mora aqui, ao lado da projeção, para Pinta, Molda, Pensa e Estúdio perguntarem a
 * mesma coisa em vez de cada um comparar a faixa por conta própria.
 */
export type CreatorBandLayout = 'faisca' | 'explorador'
export function creatorBandLayout(band: AgeBand | null | undefined): CreatorBandLayout | null {
  return band === 'faisca' || band === 'explorador' ? band : null
}

/**
 * O Construtor (9–10 anos) tem ajustes próprios nas ferramentas (proposta visual de 11/12/2026:
 * valores do jogo, Começo, versões, o Zappy que confere, o "onde está" do Molda), mas NÃO o jeito da
 * Faísca/Explorador: por isso não entra em `creatorBandLayout`, que muda o trilho e as barras.
 */
export function creatorBandIsConstrutor(band: AgeBand | null | undefined): boolean {
  return band === 'construtor'
}

/**
 * O Inventor (11–12 anos, proposta visual de 11/12/2026, pranchas F1 a F9): as partes do projeto,
 * as fichas, a Ponte explicada, o Zappy que pede casos e as vistas do Molda. Como o Construtor, não
 * entra em `creatorBandLayout`.
 */
export function creatorBandIsInventor(band: AgeBand | null | undefined): boolean {
  return band === 'inventor'
}

/**
 * As faixas de projeto, Construtor e Inventor: o Inventor recebe tudo o que as ferramentas mostram
 * ao Construtor (valores do jogo, lista de conferência, versões, o Zappy que confere, as casas do
 * mapa e da mesa) e acrescenta o que é dele. Quem pergunta "é o jeito do Construtor?" usa esta.
 */
export function creatorBandDeProjeto(band: AgeBand | null | undefined): boolean {
  return band === 'construtor' || band === 'inventor'
}

/**
 * A apresentação de faixa da TELA INICIAL das ferramentas (a galeria/lista de criações antes do
 * editor): a Faísca (5–6) em blocos grandes, o Explorador (7–8) em cartões e o Construtor (9–10) numa
 * tabela de projetos. As demais faixas, e a falta de faixa, ficam com a galeria comum (`null`).
 * ⚠️ Não confundir com `creatorBandLayout`, que troca o trilho e as barras do Pinta/Molda e continua
 * só Faísca e Explorador. Esta muda só a apresentação: abrir, renomear, apagar, duplicar e importar
 * seguem iguais em todas as faixas.
 */
export type CreatorBandVisual = 'faisca' | 'explorador' | 'construtor'
export function creatorBandVisual(band: AgeBand | null | undefined): CreatorBandVisual | null {
  // O Inventor (11–12) usa a galeria do Construtor: a tabela de projetos e o nível na faixa.
  if (band === 'inventor') return 'construtor'
  return band === 'faisca' || band === 'explorador' || band === 'construtor' ? band : null
}

/** Pure projection. The host supplies the effective band and confirmed access preferences. */
export function creatorPedagogicalPresentation(
  tool: PedagogicalCreatorTool,
  band: AgeBand | null,
  supports: CreatorPresentationSupports = {},
  detail: 'initial' | 'expanded' = 'initial',
): CreatorPedagogicalPresentation {
  const early = band === null || band === 'faisca' || band === 'explorador'
  const actions = ACTIONS[tool]
  const primary = [...(early ? actions.initial : actions.later)]
  if (band === 'explorador' && tool === 'pinta') primary.push('select')
  if (band === 'explorador' && tool === 'molda') primary.push('rotate')
  if (band === 'explorador' && tool === 'pensa') primary.push('connect', 'group')
  const result = {
    version: 1 as const,
    tool,
    band,
    detail,
    primaryActions: Object.freeze(primary),
    contextualActions: Object.freeze([...actions.context]),
    additionalActions: Object.freeze(actions.more.filter((id) => !primary.includes(id))),
    help: HELP[tool][band ?? 'faisca'],
    supports: Object.freeze({
      words: supports.words ?? true,
      largeControls: supports.largeControls ?? early,
      reducedMotion: supports.reducedMotion ?? false,
      // A preference only exposes a listening action; it never starts sound or authorizes it.
      narration: supports.narration ?? false,
    }),
  }
  return Object.freeze(result)
}

/** Reveal only available operations. Always retain the selected instrument in the first view. */
export function partitionCreatorActions(
  presentation: CreatorPedagogicalPresentation,
  available: readonly string[],
  selected?: string,
): { primary: string[]; additional: string[] } {
  const primaryIds = new Set(presentation.primaryActions)
  const unique = [...new Set(available)]
  return {
    primary: unique.filter((id) => primaryIds.has(id) || id === selected),
    additional: unique.filter((id) => !primaryIds.has(id) && id !== selected),
  }
}
