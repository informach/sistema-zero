export type Controle = { nome: string; min: number; max: number; passo: number; opcoes?: string[] }
export const faixa = (nome: string, min: number, max: number, passo = 1): Controle => ({
  nome,
  min,
  max,
  passo,
})
export const lista = (nome: string, ...opcoes: string[]): Controle => ({
  ...faixa(nome, 0, opcoes.length - 1),
  opcoes,
})
export const sim = (nome: string) => lista(nome, 'Não', 'Sim')
export type Dados = [number, number, number]
export type Versao = { dados: Dados; texto: string }
export type Modelo = {
  controles: Controle[]
  inicio: Dados
  medir: (a: number, b: number, c: number) => string
  teste: (dados: Dados, base: Dados) => boolean
  escrita?: string
}
export const br = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const fixo = (i: 0 | 1 | 2) => (d: Dados, a: Dados) =>
  d[i] !== a[i] && d.every((n, k) => k === i || n === a[k])
export const modelo = (
  controles: Controle[],
  inicio: Dados,
  medir: Modelo['medir'],
  teste: Modelo['teste'],
  escrita?: string,
): Modelo => ({ controles, inicio, medir, teste, escrita })
