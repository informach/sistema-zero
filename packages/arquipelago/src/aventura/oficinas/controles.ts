export interface Opcao {
  chave: string
  nome: string
  selecionado: boolean
  icone: string
  principal: boolean
}
export interface Controles {
  botao(
    chave: string,
    nome: string,
    acao: () => void,
    selecionado?: boolean,
    icone?: string,
    principal?: boolean,
  ): Opcao
  linha(...itens: (Opcao | Opcao[] | false | undefined | null | 0 | '')[]): void
}
