import { clsx } from 'clsx'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

export interface LinhaDaTabela {
  id: string
  /** Antes da figura: a caixinha de marcar, quando a pessoa está escolhendo várias. */
  antes?: ReactNode
  /** A `Foto` da criação. */
  figura?: ReactNode
  nome: ReactNode
  /** O que substitui as colunas quando a tela é estreita: "Pinta, hoje". */
  resumo?: ReactNode
  /** Uma por coluna depois de "Nome", na mesma ordem. */
  celulas: readonly ReactNode[]
  /** O link ou botão que abre, com a classe e o miolo da peça. */
  abrir?: (classe: string, dentro: ReactNode) => ReactNode
  /** Os outros botões da linha: "Mais opções", Nome, Cópia, Tirar. */
  acoes?: ReactNode
}

export interface GrupoDaTabela {
  id: string
  /** O assunto do grupo: "Do jogo O gato na praia", "Desenhos avulsos". */
  nome?: ReactNode
  icone?: Icone
  cor?: CorDeFuncao
  linhas: readonly LinhaDaTabela[]
}

/** Uma coluna depois de "Nome". `fica` continua à vista na tela estreita (os selos). */
export type ColunaDaTabela = string | { nome: string; fica: true }

/**
 * Muitas criações para comparar, do Construtor em diante: uma por linha, com a figura, o nome e o
 * que muda entre elas. No tablet e no celular cada linha vira um cartão, então nada rola de lado:
 * `estreita="linha"` leva a um lugar pela seta; `estreita="cartao"` mostra a figura grande e os
 * botões.
 */
export function Tabela({
  rotulo,
  primeira = 'Nome',
  colunas,
  grupos,
  linhas,
  palavraDeAbrir = 'Abrir',
  estreita = 'linha',
  className,
}: {
  /** O que a lista é, para o leitor de tela: "Minhas criações". */
  rotulo: string
  /** O nome da primeira coluna, quando não é "Nome": "O que testei". */
  primeira?: string
  colunas: readonly ColunaDaTabela[]
  palavraDeAbrir?: string
  estreita?: 'linha' | 'cartao'
  className?: string
} & (
  | { linhas: readonly LinhaDaTabela[]; grupos?: undefined }
  | { grupos: readonly GrupoDaTabela[]; linhas?: undefined }
)) {
  const partes = grupos ?? [{ id: 'todas', linhas: linhas ?? [] }]
  const comAcoes = partes.some((parte) => parte.linhas.some((l) => l.abrir || l.acoes))
  const nomes = colunas.map((coluna) => (typeof coluna === 'string' ? coluna : coluna.nome))
  const total = 1 + colunas.length + (comAcoes ? 1 : 0)
  return (
    <table
      aria-label={rotulo}
      data-estreita={estreita}
      className={clsx('kz-tabela kz-carta', className)}
    >
      <thead>
        <tr>
          <th scope="col">{primeira}</th>
          {nomes.map((nome) => (
            <th key={nome} scope="col">
              {nome}
            </th>
          ))}
          {comAcoes ? (
            <th scope="col">
              <span className="kz-so-leitor">O que fazer</span>
            </th>
          ) : null}
        </tr>
      </thead>
      {partes.map((parte) => (
        <tbody key={parte.id}>
          {parte.nome ? (
            <tr className="kz-tabela__grupo">
              <th scope="rowgroup" colSpan={total}>
                <span className="kz-linha">
                  {parte.icone ? <Ladrilho icone={parte.icone} cor={parte.cor} /> : null}
                  <span className="kz-nome">{parte.nome}</span>
                </span>
              </th>
            </tr>
          ) : null}
          {parte.linhas.map((linha) => (
            <tr key={linha.id} className="kz-tabela__linha">
              <th scope="row">
                <span className="kz-tabela__criacao">
                  {linha.antes}
                  {linha.figura ? <span className="kz-tabela__figura">{linha.figura}</span> : null}
                  <span className="kz-tabela__texto">
                    <span className="kz-nome">{linha.nome}</span>
                    {linha.resumo ? (
                      <span className="kz-apoio kz-tabela__resumo">{linha.resumo}</span>
                    ) : null}
                  </span>
                </span>
              </th>
              {linha.celulas.map((celula, i) => (
                <td
                  key={nomes[i]}
                  data-fica={(typeof colunas[i] === 'object' && celula != null) || undefined}
                >
                  {celula}
                </td>
              ))}
              {comAcoes ? (
                <td className="kz-tabela__acoes">
                  <span>
                    {linha.abrir?.(
                      'kz-botao kz-botao--branco kz-tabela__abrir',
                      <>
                        <span>{palavraDeAbrir}</span>
                        <Desenho icone={ChevronRight} traco={3} />
                      </>,
                    )}
                    {linha.acoes}
                  </span>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  )
}
