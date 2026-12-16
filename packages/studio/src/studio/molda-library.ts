import type { PacoteCompilado } from '@sistemazero/molda-cenarios-core/compilar'
import type { CenaDisponivelParaStudio } from '@sistemazero/molda-cenarios-core/studio'
import type { ProgressoDaCompilacao } from '@sistemazero/molda-cenarios-motor/compilar'
import { createContext, useContext } from 'react'
import { projectUsesRaylib3D } from '../core/raylibMediaPaths'
import { useProjectStore } from '../state/projectStore'

/**
 * TRAZER DO MOLDA — capacidade OPCIONAL do host (community-kids) para o Estúdio
 * Completo: listar TODAS as criações da galeria do Molda (modelos `.glb`, texturas
 * `.png` e céus `.hdr`) e importar uma por id, direto da aba "Modelos 3D". É o
 * mesmo fluxo PULL do "Trazer do Pinta": a criança não precisa lembrar o que já
 * "enviou" — ela abre a galeria de lá daqui.
 *
 * O Studio só desenha a modal (busca + grade + selo "no projeto") e chama o
 * adapter; quem fala com o Molda é o host, via o subpath
 * `@sistemazero/molda/studio-library` (zero import molda↔studio — os tipos abaixo
 * são ESPELHOS declarados, mesma regra do `PersonalAsset`). Default `null` → sem
 * botão, que é o certo no embed do admin e no bloco de aula.
 *
 * O import do host DEVE também gravar a criação em
 * `@sistemazero/studio/personal-assets` (com o `kind`, o `originalFileName` e
 * `origin: 'molda'`): é o elo `libId personal:<id>` que dá o selo "✓ no projeto", e
 * a origem é o que impede a textura de aparecer como "desenho para editar no Pinta".
 */

/** O tipo da criação na galeria do Molda (espelho do `MoldaAssetKind`). */
export type StudioMoldaCreationKind = 'model' | 'texture' | 'sky'

/** Resumo de uma criação da galeria do Molda (espelho do `MoldaLibraryItem`). */
export interface StudioMoldaCreationSummary {
  id: string
  /** Nome kebab-case (o mesmo que vira nome do asset no projeto). */
  name: string
  kind: StudioMoldaCreationKind
  updatedAt: number
  /** JPEG/PNG data URL pequeno; null → a UI mostra o emoji do tipo. */
  thumbDataUrl: string | null
  /** Tamanho guardado no Molda, quando o host traz (16/12/2026, janelas por faixa). */
  bytes?: number
}

export type StudioMoldaImportResult =
  | {
      ok: true
      /**
       * A criação exportada, JÁ gravada na biblioteca pessoal pelo host (o nome
       * pode ganhar sufixo no upsert — use ESTE nome).
       */
      asset: {
        id: string
        name: string
        /** O `ProjectAsset.kind` que a criação vira (modelo, textura, céu). */
        kind: 'model3d' | 'image' | 'environment3d'
        dataUrl: string
        /**
         * `<nome>.glb` | `.png` | `.hdr` — o `addAsset` cruza extensão × MIME ×
         * assinatura binária (um `.glb` com bytes de HDR é recusado na porta).
         */
        originalFileName: string
        /** Só a textura (imagem). */
        width?: number
        height?: number
        /** Revisão persistida na biblioteca pessoal pelo host. */
        libRevision?: number
      }
    }
  | {
      /** Mensagem amigável pronta para exibir na modal. */
      ok: false
      error: string
      /** Razão tipada opcional — `not-found` faz a modal remover o card. */
      code?: 'not-found' | 'too-big' | 'encode-failed' | 'needs-review'
      review?: { token: string; losses: string[] }
    }

export interface StudioMoldaLibraryAdapter {
  /** Todas as criações do perfil, mais recente primeiro. Rejeição → erro na modal. */
  list(options?: { signal?: AbortSignal }): Promise<StudioMoldaCreationSummary[]>
  /** Exporta + grava na biblioteca pessoal; o Studio faz o `addAsset` com o retorno. */
  import(
    creationId: string,
    options?: { acceptedReview?: string; signal?: AbortSignal },
  ): Promise<StudioMoldaImportResult>
  /**
   * Abre o Molda para a criança modelar um novo (16/12/2026, a gaveta da mesa 3D da Cena Viva).
   * Opcional, como o do Pinta.
   */
  openEditor?(): void
  /** Saved world scenes use the same project assets/store, never personal-assets copies. */
  cenarios?: {
    disponivel(options: { signal: AbortSignal }): Promise<boolean>
    listar(options: { signal: AbortSignal }): Promise<CenaDisponivelParaStudio[]>
    preparar(
      id: string,
      revisao: number,
      options: {
        signal: AbortSignal
        juntar: boolean
        progresso?: (p: ProgressoDaCompilacao) => void
        /** O relevo em campo (plano "Mundos de 2 km"): o host repassa ao compilador. */
        relevo?: 'campo'
      },
    ): Promise<{ pacote: PacoteCompilado; avisos: string[] }>
  }
}

const StudioMoldaLibraryContext = createContext<StudioMoldaLibraryAdapter | null>(null)

export const StudioMoldaLibraryProvider = StudioMoldaLibraryContext.Provider

/** Python uses the existing Raylib 3D media path; scene features are checked against its release. */
export function useStudioMoldaLibrary(): StudioMoldaLibraryAdapter | null {
  const adapter = useContext(StudioMoldaLibraryContext)
  const disponivel = useProjectStore(
    (state) =>
      state.project?.programmingLanguage !== 'python' || projectUsesRaylib3D(state.project),
  )
  return disponivel ? adapter : null
}
