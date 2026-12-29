import type { MontagemDoArquipelago, Plataforma } from './plataforma'

/** Entrada visual do jogo; os contratos de serviço não dependem do DOM. */
export type MontarArquipelago = (
  elemento: HTMLElement,
  plataforma: Plataforma,
) => MontagemDoArquipelago

export interface ModuloDoArquipelago {
  versaoContrato: number
  montarArquipelago: MontarArquipelago
}
