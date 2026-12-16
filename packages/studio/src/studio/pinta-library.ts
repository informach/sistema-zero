import type {
  PintaImageDerivation,
  PintaImageRecipe,
  PintaImageSelectionKind,
  PintaImageSelectionSummary,
  PintaImageTargetLimits,
} from '@sistemazero/core/studio/pinta-image'
import { createContext, useContext } from 'react'

/**
 * TRAZER DO PINTA — capacidade OPCIONAL do host (community-kids) para o Estúdio
 * Completo: listar TODOS os desenhos da galeria do Pinta e importar um por id,
 * direto da aba "Imagens" (fluxo PULL — a criança não precisa mais lembrar
 * o que já "enviou").
 *
 * O Studio só desenha a modal (busca + grade + selo "no projeto") e chama o
 * adapter; quem fala com o Pinta é o host, via o subpath
 * `@sistemazero/pinta/studio-library` (zero import pinta↔studio — os tipos
 * abaixo são ESPELHOS declarados, mesma regra do `PersonalAsset`). Default
 * `null` → sem botão, que é o certo no embed do admin e no bloco de aula.
 *
 * O import do host DEVE também gravar o desenho em
 * `@sistemazero/studio/personal-assets`: é isso que liga o auto-update dos
 * jogos quando a criança edita no Pinta (ver `asset-library/personalSync.ts`).
 */

/** Resumo de um desenho da galeria do Pinta (espelho do `PintaGallerySummary`). */
export interface StudioPintaDrawingSummary {
  id: string
  /** Nome kebab-case (o mesmo que vira nome de imagem no projeto). */
  name: string
  role: 'sprite' | 'background' | 'tileset' | 'tilemap'
  /** Ausente/undefined = tilemap (papel dos dois estilos). */
  style?: 'pixel' | 'vector' | null
  updatedAt: number
  /** Nome do jogo do Pensa, quando o desenho pertence a um. */
  projectName?: string
  /** PNG ou SVG dataUrl pequeno; null → a UI mostra o emoji do tipo. */
  thumbDataUrl: string | null
  /** Native world requires the complete-scene importer, not a flat image selection. */
  regionalWorld?: true
  /** Optional, explicitly requested facts for selecting a portable Python image. */
  imageSelection?: PintaImageSelectionSummary
  /**
   * Os números do cartão (16/12/2026, janelas por faixa), quando o host os traz: quadros e
   * tamanho do quadro do personagem, tamanho do cenário, peças do conjunto, colunas × linhas do
   * mapa. Host antigo não manda: o cartão só não mostra.
   */
  frames?: number
  width?: number
  height?: number
  tiles?: number
  cols?: number
  rows?: number
}

export interface StudioPintaImagePreview {
  dataUrl: string
  derivation: PintaImageDerivation
}

export interface StudioPintaImportedAsset {
  regional?: import('@sistemazero/core/studio/pinta-regional-marker').PintaRegionalMarker
  id: string
  name: string
  dataUrl: string
  width?: number
  height?: number
  sprite?: unknown
  tileset?: unknown
  tilemap?: unknown
  tilemapFront?: unknown
  scene?: unknown
  libRevision?: number
  pintaImage?: PintaImageDerivation
  /** Destination maps, captured and imported together with the root. */
  maps?: Omit<StudioPintaImportedAsset, 'maps' | 'pintaImage'>[]
}

export type StudioPintaImportResult =
  | {
      ok: true
      /**
       * O desenho exportado, JÁ gravado na biblioteca pessoal pelo host (o nome
       * pode ganhar sufixo no upsert — use ESTE nome). Os metadados chegam
       * `unknown` e o `addAsset` re-sanitiza no `#core`, como no upload.
       */
      asset: StudioPintaImportedAsset
    }
  | {
      /** Mensagem amigável pronta para exibir na modal. */
      ok: false
      error: string
      /** Razão tipada opcional — `not-found` faz a modal remover o card. */
      code?: 'not-found' | 'too-big' | 'raster-failed'
    }

/** Um desenho copiado de fora (um jogo de exemplo) para a galeria do Pinta da criança. */
export interface StudioPintaImportedDrawing {
  regionalWorld?: true
  /** O id do documento no `.pinta.json` de origem. */
  sourceId: string
  /** O id do desenho na galeria do Pinta (vira o `libId personal:<id>`). */
  id: string
  name: string
  /** A cópia já estava na galeria (de outro mapa, ou de uma edição anterior) e foi reaproveitada. */
  reused?: boolean
  imageSelection: PintaImageSelectionSummary
}

export type StudioPintaDrawingsImportResult =
  | { ok: true; drawings: StudioPintaImportedDrawing[] }
  | { ok: false; error: string }

export interface StudioPintaLibraryAdapter {
  /**
   * Copia documentos de um `.pinta.json` (os desenhos de um jogo de exemplo) para a galeria
   * do Pinta: ids novos, nomes únicos, um mapa leva as peças dele. Com `origin` (ex.:
   * `example-pygame:<jogo>`), cada documento tem UMA cópia na galeria: a que já existe (de
   * outro mapa sobre as mesmas peças, ou de uma edição anterior) é reaproveitada. Opcional:
   * sem ela, os desenhos dos exemplos ficam sem "Editar" (como antes).
   */
  importDrawings?(
    input: { json: string; ids: string[]; origin?: string },
    options?: { signal?: AbortSignal },
  ): Promise<StudioPintaDrawingsImportResult>
  /** Todos os desenhos do perfil, mais recente primeiro. Rejeição → erro na modal. */
  list(options?: {
    signal?: AbortSignal
    includeImageSelection?: boolean
  }): Promise<StudioPintaDrawingSummary[]>
  /**
   * Reads the current native source/dependency fingerprints without exporting or saving.
   * `selection` is the kind being re-derived: a `map` depends on every tileset of the map, the
   * flat `tilemap` only on its default one (absent = the historical answer).
   */
  inspectImage?(
    drawingId: string,
    options?: { signal?: AbortSignal; selection?: PintaImageSelectionKind },
  ): Promise<PintaImageDerivation['provenance']>
  /** Read-only preview; never saves into the personal library or imports into a project. */
  previewImage?(
    recipe: PintaImageRecipe,
    limits: PintaImageTargetLimits,
    options?: {
      signal?: AbortSignal
      expectedProvenance?: PintaImageDerivation['provenance']
    },
  ): Promise<StudioPintaImagePreview>
  /** Exporta + grava na biblioteca pessoal; o Studio faz o `addAsset` com o retorno. */
  import(
    drawingId: string,
    options?: {
      signal?: AbortSignal
      /** Explicit representation requested by a Python project, never inferred from the drawing. */
      image?: { recipe: PintaImageRecipe; limits: PintaImageTargetLimits }
    },
  ): Promise<StudioPintaImportResult>
  /**
   * Abre o Pinta para a criança desenhar um novo (16/12/2026, a gaveta "Trazer do Pinta" da Cena
   * Viva). Opcional: sem ele, a gaveta não mostra o "Desenhar um novo". O host decide onde abre
   * (o Kids abre o `/pinta` numa aba nova); a gaveta relê a galeria quando a janela volta ao foco.
   */
  openEditor?(): void
}

const StudioPintaLibraryContext = createContext<StudioPintaLibraryAdapter | null>(null)

export const StudioPintaLibraryProvider = StudioPintaLibraryContext.Provider

/** Adapter do "Trazer do Pinta" (`null` quando o host não passou um). */
export function useStudioPintaLibrary(): StudioPintaLibraryAdapter | null {
  return useContext(StudioPintaLibraryContext)
}
