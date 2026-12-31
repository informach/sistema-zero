import type { Oficina, Projeto } from '../autoria'
import type { Pagina } from '../expedicoes'
import type { Livro } from '../jornada'
import type { Controles, Opcao } from './controles'
export interface Contexto {
  livro: Livro
  paginas: Pagina[]
  rioGuardado?: { curva?: number }
  correr(modo: string): void
  projeto(id: number): void
  expor(id: number): void
  cultivar(operacoes: [number, string][]): string
  caminhar?: () => void
  externo?: (linha: Controles['linha'], botao: Controles['botao']) => void
}
export type Painel<I extends number> = Contexto &
  Controles &
  Projeto<I> & {
    e: Oficina
    n: number
    mudar: (chave: string, valor: number) => void
    testar: (nome: string, acao: () => void, icone?: string) => Opcao
    escolher: (chave: string, nomes: string[], funcao?: (i: number) => void) => Opcao[]
    bits: (chave: string, nomes: string[]) => Opcao[]
  }
