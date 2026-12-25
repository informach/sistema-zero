import type { MoradaPiece, MoradaRoom } from '@sistemazero/core/morada'
import type { ReactNode } from 'react'
import type { MoradaShopFilter, RoomGuideStep } from './morada-editor-model'
import type { RoomWallsMode } from './morada-room-scene'
import type { RoomBuilderTab } from './room-builder-model'

type Luz = NonNullable<MoradaRoom['lighting']>
type Material = { texture?: string; color?: string }
/** Uma ação que pode não valer agora: `null` apaga o botão. */
type Acao = (() => void) | null

/** Uma peça da loja, já com a situação dela para a pessoa. */
export interface PecaDoQuarto {
  id: string
  nome: string
  figura: string
  /**
   * `minha`: pode pôr. `preco`: troca por moedas. `presa`: troféu por conquistar (`dica` diz como).
   * `outro`: o troféu está em outro cômodo da casa.
   */
  situacao: 'minha' | 'preco' | 'presa' | 'outro'
  preco: number
  dica: string
  /** Já está neste quarto (ou é o bichinho escolhido). */
  usando: boolean
}

/** Uma parte da peça que muda de cor ou de textura: "O estofado", "Os pés". */
export interface ParteDaPeca {
  id: string
  nome: string
  cor: string | null
  /** A textura de agora. `undefined`: esta parte só muda de cor. */
  textura?: string | null
}

/** A peça escolhida no quarto. */
export interface PecaEscolhida {
  id: string
  nome: string
  figura: string
  /** Na parede, no chão, no teto ou em cima de um móvel. */
  onde: MoradaPiece['mount']
  /** O nome do móvel de baixo, quando ela está em cima de um. */
  emCimaDe: string | null
  /** A cor principal agora; `null` quando a peça não troca de cor. */
  cor: string | null
  trocaCor: boolean
  copia: boolean
  altura: boolean
  /** As partes, uma a uma (do Construtor em diante). */
  partes: ParteDaPeca[]
  /** Os móveis que aceitam a peça em cima, com o de agora primeiro. */
  apoios: { id: string; nome: string; figura: string; aqui: boolean }[]
}

/**
 * O quarto para a tela do Kids: os dados e os gestos, sem o formato da casa. As regras continuam no
 * `use-morada-room`; quem monta isto é o `controles-do-quarto`.
 */
export interface MoradaRoomControls {
  carga: 'loading' | 'ready' | 'error'
  abrirDeNovo(): void
  saldo: { moedas: number; semLimite: boolean } | null
  guardar: 'idle' | 'saving' | 'saved' | 'error'
  /** Guarda agora, sem esperar. */
  guardarAgora(): void
  /** Há mudança na tela que ainda não foi gravada. */
  porGravar: boolean
  /** O recado do editor (o motivo de um gesto recusado, a compra que falhou). */
  recado: string
  limparRecado(): void
  /** O motivo do arraste que não deu; some sozinho. */
  naoCoube: string | null
  versoes: { nova: ReactNode; daqui: ReactNode; escolher(manterDaqui: boolean): void } | null
  desfazer: Acao
  refazer: Acao
  /** A peça na mão, antes de pousar. */
  naMao: { id: string; nome: string; onde: MoradaPiece['mount']; problema: string | null } | null
  largar(): void
  peca: PecaEscolhida | null
  escolher(id: string): void
  soltar(): void
  /** A peça vem na mão e pousa no próximo toque. */
  pegarNaMao(): void
  mover(direcao: 'esquerda' | 'direita' | 'tras' | 'frente'): void
  subir(): void
  descer(): void
  virar(): void
  maisUma(): void
  tirar(): void
  paraOChao(): void
  porEmCimaDe(id: string): void
  /** A cor principal da peça; `null` volta à de antes. */
  pintar(cor: string | null): void
  /** Uma parte só, com cor ou com textura. */
  vestir(parte: string, valor: Material): void
  /** As cores e as texturas que a peça tinha na loja. */
  comoVeio(): void
  copiarCores(): void
  /** Só quando a cópia veio de outra peça. */
  colarCores: Acao
  loja: {
    aba: RoomBuilderTab
    abrir(aba: RoomBuilderTab): void
    pecas: PecaDoQuarto[]
    temFiltro: boolean
    filtro: MoradaShopFilter
    filtrar(filtro: MoradaShopFilter): void
    busca: string
    buscar(texto: string): void
    pegar(id: string): void
    semBichinho: Acao
  }
  compra: { nome: string; figura: string; preco: number; ocupado: boolean } | null
  desistir(): void
  comprar(): void
  clima: Luz
  mudarClima(id: Luz): void
  mudarTema(id: string): void
  revestir(onde: 'piso' | 'parede', valor: Material): void
  /** O que está nas paredes e no chão agora, para marcar a escolhida. */
  revestido: Record<'piso' | 'parede', Material | null>
  pegarConstrucao(id: string): void
  noQuarto: { id: string; nome: string; figura: string }[]
  guardarTudo(): void
  /** O passo da primeira vez; `null` quando já passou. */
  passo: RoomGuideStep | null
  fecharGuia(): void
  paredes: { agora: RoomWallsMode; mudar(modo: RoomWallsMode): void }
  grade: { aVista: boolean; mudar(): void }
  girarVista(): void
  aproximar: Acao
  afastar: Acao
  verTudo(): void
  /** A imagem do quarto como está na tela. */
  tirarFoto(): Promise<Blob | null>
}
