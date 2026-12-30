/**
 * O contexto do app: o adapter do host, o store da galeria e a persistência.
 * Um por `<MoldaApp>` (nada global: dois apps na mesma página não se veem).
 */
import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { ReservaDeNome } from '@sistemazero/ui/kids/galeria/caixa'
import { createContext, type ReactNode, useContext } from 'react'
import { useStore } from 'zustand'
import type { MoldaStarterBox } from '../core/model'
import type { MoldaToolAccess } from '../core/toolFamilies'
import type { MoldaExportedAsset, MoldaStudioResyncResult } from '../export/studioLibrary'
import type { GallerySceneSource } from '../state/gallerySceneSource'
import type { GalleryActions, GalleryState, GalleryStore } from '../state/galleryStore'
import type { MoldaPersistence } from '../state/persistence'

/** Biblioteca de paletas do perfil fornecida pelo host (a mesma usada pelo Pinta). */
export interface MoldaPaletteLibraryPort {
  getState(): {
    loaded: boolean
    palettes: readonly { id: string; name: string; colors: readonly string[] }[]
    load(): Promise<void>
    savePalette(input: {
      name: string
      colors: readonly string[]
    }): Promise<{ id: string; name: string; colors: readonly string[] } | null>
    renamePalette(id: string, name: string): Promise<boolean>
    removePalette(id: string): Promise<boolean>
  }
  subscribe(listener: () => void): () => void
}

/**
 * As criações que o RESPONSÁVEL mandou para a criança (16/12/2026, a aba "Criações" do Família).
 * A galeria lê os pendentes ao abrir, importa cada arquivo pelo MESMO caminho do "Importar
 * projeto" (a criança grava como dona) e confirma com `ack`; o que falha não é confirmado e volta
 * na próxima abertura.
 */
export interface MoldaGuardianInbox {
  list: () => Promise<Array<{ id: string; name: string; file: Blob }>>
  ack: (id: string) => Promise<void>
}

/**
 * As marcas dos modelos guardadas pelo host (`MoldaHostAdapter.modelMarks`, galeria "Meus modelos"
 * da Faísca, 19/12/2026), o mesmo contrato das marcas do Pinta e do Estúdio.
 */
export interface MoldaModelMarks extends ReservaDeNome {
  list(): Promise<{
    /** Instante da consulta no servidor. Sem ele só escondemos (nunca o relógio do aparelho). */
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
    renames: readonly { id: string; itemId: string; name: string }[]
  }>
  /** Guarda a marca do modelo tirado. Lança quando não gravou (o modelo volta à galeria). */
  remove(itemId: string, name: string): Promise<void>
  /** O aparelho apagou de vez (`deleted`) ou aplicou o nome novo (`applied`). */
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

/** O "Ouvir" da plataforma (a voz do Zappy no Kids); o mesmo formato do Pensa. */
export type MoldaPlatformListen = (props: {
  textos: readonly string[]
  rotulo?: string
}) => ReactNode

/**
 * O "Falar" do Registro do Inventor (17/12/2026): o host desenha o botão de falar do Kids (o
 * `VoiceInputButton`) e devolve o texto ouvido em `onTexto`. O texto é da criança: fica no campo
 * para ela conferir e nunca vai para a voz da plataforma.
 */
export type MoldaVoiceInput = (props: {
  rotulo: string
  onTexto: (texto: string) => void
}) => ReactNode

/**
 * Os desenhos do Pinta da criança para o "Esboço" do Molda do Inventor (17/12/2026): a lista e o
 * PNG (data URL) de um deles, que fica atrás da vista de frente só como referência (nunca entra no
 * arquivo, na foto nem no .glb). `png` devolve `null` quando não dá para abrir.
 */
export interface MoldaPintaSketches {
  list(): Promise<Array<{ id: string; name: string }>>
  png(id: string): Promise<string | null>
}

export interface MoldaHostAdapter {
  /**
   * O "Ouvir" da Faísca (16/12/2026): as frases fixas do Zappy saem na voz da plataforma. Só
   * texto escrito pelo Molda (conjunto fechado), nunca o da criança. Ausente: o Molda mostra um
   * "Ouvir" com a voz do aparelho.
   */
  renderPlatformListen?: MoldaPlatformListen
  /**
   * O Plano do Construtor (17/12/2026): as partes que a missão do Pensa pediu ao Molda (Fazer,
   * Fazendo e Feito, guardados no aparelho por criação). Ausente = a criança escreve a lista.
   */
  planParts?: readonly { id: string; name: string }[]
  /** Criações enviadas pelo responsável; ausente = nada a receber. */
  guardianInbox?: MoldaGuardianInbox
  /**
   * As marcas dos modelos (19/12/2026). Com elas, o "Tirar daqui" ESCONDE a criação por 30 dias (o
   * responsável pode trazer de volta no Família) e só depois este aparelho a apaga de vez; o nome
   * novo do responsável vale na próxima vez que a galeria abre. Ausente = o "Tirar daqui" apaga.
   */
  modelMarks?: MoldaModelMarks
  /** O "Falar" do Registro do Inventor (só no Kids); ausente = sem o botão de falar. */
  renderVoiceInput?: MoldaVoiceInput
  /** O apelido público da criança: a autoria na ficha do Arquivo do Inventor. */
  authorNickname?: string | null
  /** Os desenhos do Pinta para o "Esboço" do Inventor; ausente = sem o botão Esboço. */
  pintaSketches?: MoldaPintaSketches
  presentation?: CreatorPedagogicalPresentation
  presentationControls?: import('@sistemazero/ui/creator-presentation').CreatorPresentationController
  /** "Minhas paletas" compartilhada com o Pinta pelo mesmo perfil. */
  paletteLibrary?: MoldaPaletteLibraryPort
  /** Tema do host; o root ganha `data-molda-theme`. Default `light`. */
  theme?: 'light' | 'dark'
  /** O perfil tem o Estúdio: a galeria mostra o atalho e a dica do "Trazer do Molda". */
  studioOwned?: boolean
  onOpenStudio?: () => void
  /** A oficina de cenários (Molda › Cenários) está aberta para esta pessoa: a galeria mostra o
   * atalho. Ausente = sem atalho (quem ainda não tem a ferramenta nem fica sabendo dela). */
  onOpenCenarios?: () => void
  /** Abre esta criação assim que a galeria carregar (deep link `?criacao=`). */
  initialAssetId?: string
  /**
   * Molde pedido pelo host (28/10/2026, o Arquipélago): abre o modelo com este nome ou, se ainda
   * não existe, cria um com a caixa do molde como peça de começo. 1x, depois que a galeria carrega.
   */
  initialModel?: MoldaInitialModel
  /**
   * A VOLTA da ponte "Trazer do Molda": depois de SALVAR, o editor reenvia a criação já
   * no formato do Estúdio (`.glb`/`.hdr`/`.png`) e o host atualiza a biblioteca pessoal
   * de lá, de onde ela entra sozinha nos jogos. `updated: false` quando a criação nunca
   * foi levada ao Estúdio (o host decide pela guarda dele). Nunca chamado ao abrir.
   */
  resyncToStudio?: (asset: MoldaExportedAsset) => Promise<MoldaStudioResyncResult>
  /** Check the existing link before encoding or asking to review a Studio copy. */
  canResyncToStudio?: (creationId: string) => Promise<boolean>
  /** A lista de criações mudou (criar, renomear, apagar, salvar, releitura). */
  onChange?: () => void
  /**
   * As famílias de ferramentas que a criança pode USAR: o portão por nível de jornada, que o
   * host calcula (o Molda não conhece jornada). Ausente = tudo liberado. Trancar tira a
   * autoria, nunca a leitura: ver `core/toolFamilies.ts`.
   */
  toolAccess?: MoldaToolAccess
}

/** O modelo com molde: o nome (kebab-case) e a caixa em unidades da grade. */
export interface MoldaInitialModel {
  name: string
  box: MoldaStarterBox
  /** O teto de triângulos do molde ("Leve para a ilha"); ausente = o do Molda. */
  maxTriangles?: number
}

export interface MoldaAppContextValue {
  adapter: MoldaHostAdapter
  gallery: GalleryStore
  persistence: MoldaPersistence
  /** A geração seguinte, para o que a galeria precisa dela além da lista. */
  scene: GallerySceneSource
  /** O endereço pedia uma criação que não está mais aqui (a galeria conta). */
  missingModel?: boolean
  forgetMissingModel?(): void
}

const MoldaAppContext = createContext<MoldaAppContextValue | null>(null)

export const MoldaAppProvider = MoldaAppContext.Provider

export function useMoldaApp(): MoldaAppContextValue {
  const value = useContext(MoldaAppContext)
  if (!value) throw new Error('useMoldaApp deve ser usado dentro de <MoldaApp>')
  return value
}

/** O mesmo, ou `null` fora do app: a oficina montada sozinha (playground e testes) não tem galeria. */
export function useOptionalMoldaApp(): MoldaAppContextValue | null {
  return useContext(MoldaAppContext)
}

export function useGallery<T>(selector: (state: GalleryState & GalleryActions) => T): T {
  const { gallery } = useMoldaApp()
  return useStore(gallery, selector)
}
