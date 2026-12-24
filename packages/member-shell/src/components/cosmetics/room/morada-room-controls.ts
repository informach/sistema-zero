import type { MoradaPiece, MoradaRoom } from '@sistemazero/core/morada'
import type { ReactNode } from 'react'
import type { MoradaShopFilter } from './morada-editor-model'

/** Uma peça da loja, já com a situação dela para a criança. */
export interface PecaDaLoja {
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

/**
 * Os gestos do quarto para uma tela que desenha tudo (o Explorador, 24/12/2026). As telas antigas
 * recebem pedaços prontos (`tray`, `build`, `actions`); esta recebe os dados e as funções, e as
 * regras da casa continuam só no `MoradaRoomBuilder`.
 */
export interface MoradaRoomControls {
  carga: 'loading' | 'ready' | 'error'
  abrirDeNovo(): void
  /** Há mudança na tela que ainda não foi gravada. */
  porGravar: boolean
  /** O recado do editor (o motivo de um gesto recusado, a compra que falhou). */
  recado: string
  limparRecado(): void
  /** O motivo do arraste que não deu; some sozinho. */
  naoCoube: string | null
  versoes: { nova: ReactNode; daqui: ReactNode; escolher(manterDaqui: boolean): void } | null
  /** A peça na mão, antes de pousar. */
  naMao: { nome: string; onde: MoradaPiece['mount']; problema: string | null } | null
  largar(): void
  /** `null`: nada a desfazer. */
  desfazer: (() => void) | null
  peca: {
    id: string
    nome: string
    figura: string
    /** A cor principal agora; `null` quando a peça não troca de cor. */
    cor: string | null
    trocaCor: boolean
    copia: boolean
    altura: boolean
    emCima: boolean
  } | null
  escolher(id: string): void
  soltar(): void
  mover(direcao: 'esquerda' | 'direita' | 'tras' | 'frente'): void
  virar(): void
  maisUma(): void
  guardar(): void
  subir(): void
  descer(): void
  paraOChao(): void
  /** `null` volta à cor original. */
  pintar(cor: string | null): void
  loja: {
    pecas: PecaDaLoja[]
    temFiltro: boolean
    filtro: MoradaShopFilter
    filtrar(filtro: MoradaShopFilter): void
    busca: string
    buscar(texto: string): void
    pegar(id: string): void
    semBichinho: (() => void) | null
  }
  clima: NonNullable<MoradaRoom['lighting']>
  mudarClima(id: NonNullable<MoradaRoom['lighting']>): void
  mudarTema(id: string): void
  revestir(onde: 'piso' | 'parede', valor: { texture?: string; color?: string }): void
  /** O que está em cada parede e no chão agora, para marcar a escolhida. */
  revestido: Record<'piso' | 'parede', { texture?: string; color?: string } | null>
  pegarConstrucao(id: string): void
  noQuarto: { id: string; nome: string; figura: string }[]
  guardarTudo(): void
  compra: { nome: string; figura: string; preco: number; ocupado: boolean } | null
  desistir(): void
  comprar(): void
  guia: boolean
  fecharGuia(): void
  girarVista(): void
  /** A imagem do quarto como está na tela. */
  tirarFoto(): Promise<Blob | null>
}
