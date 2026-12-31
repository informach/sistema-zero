import type { modosGeo, NoFluxo, Ponto } from '@sistemazero/core/activity-games/simulador'
import type { Folha, Pasta, Quadro } from '../realizador/modelo'
import type { Editor } from './catalogo'

export type Pagina = {
  titulo: string
  texto: string
  notas: string
  imagem?: string
  grafico?: string
}
export type Marca = {
  tipo: string
  cor: string
  pontos: number[]
  espessura: number
  camada: number
  texto?: string
  angulo?: number
  fonte?: string
  preencher?: boolean
}
export type Dados = {
  html?: string
  folhas?: Folha[]
  quadros?: Quadro[]
  titulo?: string
  texto?: string
  negrito?: boolean
  estilo?: string
  imagem?: string
  legenda?: string
  fonte?: string
  comentario?: string
  cabecalho?: string
  tabela?: string
  paginas?: Pagina[]
  tema?: number
  acento?: string
  grade?: string[][]
  cenario?: string[][]
  coluna?: number
  marcas?: Marca[]
  largura?: number
  altura?: number
  transparente?: boolean
  rede?: NoFluxo[]
  entrada?: number
  lista?: string
  casos?: { entrada: number; lista: string; esperado: string }[]
  geo?: [Ponto[], number, (typeof modosGeo)[number]]
  base?: Ponto[]
  escala?: number
  unidade?: string
  medidas?: string
}
export type Versao = { data: number; dados: Dados }
export type Arquivo = Versao & {
  id: string
  tipo: Editor
  nome: string
  pasta: string
  favorito?: boolean
  lixo?: boolean
  versoes: Versao[]
}
export type Disco = { diretorios?: Pasta[]; arquivos: Arquivo[]; pastas: string[] }
export const pagina = (): Pagina => ({ titulo: '', texto: '', notas: '' })
export function criar(
  tipo: Editor,
  arquivos: Arquivo[],
  dados: Dados = {},
  sugestao?: string,
): Arquivo {
  let i = 1
  const raiz = sugestao || tipo
  let nome = sugestao || `${raiz} 1`
  while (arquivos.some((f) => f.nome === nome)) nome = `${raiz} ${++i}`
  return { id: crypto.randomUUID(), tipo, nome, pasta: '', dados, data: Date.now(), versoes: [] }
}
export const rotulo = (f: Arquivo) => f.nome.trim() || f.tipo
export function dependentes(f: Arquivo, arquivos: Arquivo[]) {
  return arquivos.filter(
    (a) =>
      !a.lixo &&
      (a.dados.imagem === f.id ||
        a.dados.paginas?.some((p) => p.imagem === f.id || p.grafico === f.id)),
  )
}
export function copia(f: Arquivo, arquivos: Arquivo[], dados = f.dados) {
  return { ...criar(f.tipo, arquivos, dados, `${rotulo(f)} • cópia`), pasta: f.pasta }
}
export type Ferramenta = {
  n: number
  arquivo: Arquivo
  arquivos: Arquivo[]
  mudar: (dados: Dados) => void
  avisar: (texto: string) => void
  abrir: (f: Arquivo) => void
}
