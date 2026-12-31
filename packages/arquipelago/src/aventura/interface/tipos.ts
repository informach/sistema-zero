import type { Botao, Estado, Faixa } from '../contratos'
import type { Livro } from '../jornada'
import type { Sinais } from '../sinais'
export type Linha = (
  id: string,
  titulo: string,
  descricao: string,
  icone: string,
  ativo?: boolean,
) => string
export type Menu = [titulo: string, html: string]
export type Painel = [titulo: string, descricao: string, acoes: string]
export type Modal = (id: string, foco?: string | null, indice?: number) => void
export type Avancar = (id: string, titulo: string, icone?: string) => string
export type Icone = (id: string) => string
export interface Tela extends Diario {
  island: () => number
  atSite: string
  ico: Icone
  proposta: typeof import('../faixas').propostas[Faixa]
  mission: boolean
  cuidados: import('../../sistemas/necessidades').Necessidades
  opts: { fast: boolean; reduce: boolean }
  ride: import('../contratos').Viagem | null
  lembrancaPerto: number
  localSinal: number
  roteiro: { painel(i: number): Painel; menu(id: string, i: number, row: Linha): Menu | undefined }
}
export interface Diario {
  g: Estado
  livro: Livro
  sinais: Sinais
  faixa: Faixa
  b: Botao
  go: Avancar
}
