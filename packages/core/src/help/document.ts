import type { CreativeToolId } from '../journey'
import type { HelpCollectionTone } from './collection'

/**
 * O tutorial do "Como fazer": UMA tarefa concreta ("Como ver meu jogo na Pré-visualização"),
 * em passos curtos. Não é aula: não tem progresso, conclusão, XP nem quiz, e o conteúdo é
 * neutro (mostra o que a plataforma faz, nunca pede para comprar ou desbloquear).
 *
 * O documento inteiro é um JSON: o admin edita o `draft`, e "Publicar" tira uma cópia para
 * `published`. A criança lê SÓ o publicado.
 */

export const HELP_TOOL_REFS = ['pinta', 'estudio-completo', 'pensa', 'molda'] as const
export type HelpToolRef = (typeof HELP_TOOL_REFS)[number] & CreativeToolId

export const HELP_VIDEO_PROVIDERS = ['vimeo', 'youtube'] as const
export type HelpVideoProvider = (typeof HELP_VIDEO_PROVIDERS)[number]

/**
 * Tipo do tutorial (Mesa da família, lote 6, 16/12/2026): o passo a passo de sempre ou uma
 * pergunta com a resposta curta. A busca da Ajuda adulta mostra "Passo a passo · coleção" ou
 * "Pergunta · coleção". Ausente no documento = `passo_a_passo` (os tutoriais de antes).
 */
export const HELP_TUTORIAL_KINDS = ['passo_a_passo', 'pergunta'] as const
export type HelpTutorialKind = (typeof HELP_TUTORIAL_KINDS)[number]
export const HELP_TUTORIAL_KIND_DEFAULT: HelpTutorialKind = 'passo_a_passo'
export const HELP_TUTORIAL_KIND_LABEL: Record<HelpTutorialKind, string> = {
  passo_a_passo: 'Passo a passo',
  pergunta: 'Pergunta',
}

export interface HelpTutorialVideo {
  provider: HelpVideoProvider
  /** URL do vídeo (Vimeo com hash de privacidade, se houver; YouTube). Nunca um id solto. */
  src: string
  posterUrl?: string
}

export interface HelpTutorialStep {
  /** Estável dentro do tutorial (o editor reordena por ele). */
  id: string
  title: string
  /** Markdown do renderizador controlado do member-shell (`renderMarkdown`). */
  body: string
  imageUrl?: string
  /** Obrigatório quando há imagem: o leitor de tela é o único olho de algumas crianças. */
  imageAlt?: string
}

export interface HelpTutorialDocument {
  title: string
  /** Uma ou duas frases: o que a criança consegue fazer depois de ler. */
  summary: string
  /** Palavras que a CRIANÇA usaria ("prévia", "ver o jogo", "olhinho"), sem acento ou com. */
  keywords: string[]
  /**
   * A ferramenta de que o tutorial fala. A página avisa, de forma factual, quando ela não
   * está liberada para o perfil, e oferece o atalho quando está. Ausente = plataforma.
   */
  toolRef?: HelpToolRef
  video?: HelpTutorialVideo
  steps: HelpTutorialStep[]
  /** Slugs de outros tutoriais ("Veja também"). */
  related?: string[]
  /** Passo a passo ou pergunta (lote 6). Ausente = `passo_a_passo`. */
  kind?: HelpTutorialKind
}

export const HELP_TUTORIAL_STATUSES = ['draft', 'published', 'archived'] as const
export type HelpTutorialStatus = (typeof HELP_TUTORIAL_STATUSES)[number]

/** Uma linha da lista PUBLICADA que o kids recebe (busca no cliente). */
export interface HelpTutorialEntry {
  id: string
  slug: string
  collectionId: string
  collectionSlug: string
  title: string
  summary: string
  keywords: string[]
  toolRef: HelpToolRef | null
  /**
   * Passo a passo ou pergunta (lote 6). O members sempre manda (o padrão quando o documento não
   * tem); opcional porque um members anterior não manda: leia com `helpTutorialKindOf`.
   */
  kind?: HelpTutorialKind
  /** Texto achatado (título + resumo + keywords + passos), já normalizado, para a busca. */
  searchText: string
  position: number
  updatedAt: string
}

/** O tutorial PUBLICADO como a criança o lê. */
export interface HelpTutorialView extends HelpTutorialDocument {
  id: string
  slug: string
  collectionId: string
  collectionSlug: string
  collectionTitle: string
  collectionTone: HelpCollectionTone
  updatedAt: string
  publishedAt: string
}

export function isHelpToolRef(value: unknown): value is HelpToolRef {
  return typeof value === 'string' && (HELP_TOOL_REFS as readonly string[]).includes(value)
}

export function isHelpTutorialKind(value: unknown): value is HelpTutorialKind {
  return typeof value === 'string' && (HELP_TUTORIAL_KINDS as readonly string[]).includes(value)
}

/** O tipo do tutorial, com o padrão `passo_a_passo` quando o documento ou a entrada não tem. */
export function helpTutorialKindOf(value: { kind?: HelpTutorialKind | null }): HelpTutorialKind {
  return isHelpTutorialKind(value.kind) ? value.kind : HELP_TUTORIAL_KIND_DEFAULT
}

export function isHelpVideoProvider(value: unknown): value is HelpVideoProvider {
  return typeof value === 'string' && (HELP_VIDEO_PROVIDERS as readonly string[]).includes(value)
}

/** Um documento vazio para o admin começar (um passo em branco, para o editor ter onde escrever). */
export function emptyHelpTutorialDocument(title = ''): HelpTutorialDocument {
  return {
    title,
    summary: '',
    keywords: [],
    steps: [{ id: 'passo-1', title: '', body: '' }],
  }
}
