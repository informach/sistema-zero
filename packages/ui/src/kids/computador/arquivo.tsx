import { clsx } from 'clsx'
import { Check, Cloud } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from '../icone'

export type TipoDeArquivo =
  | 'pasta'
  | 'texto'
  | 'imagem'
  | 'projeto'
  | 'slides'
  | 'tabela'
  | 'som'
  | 'link'

/** O tipo dito em palavra, do Arquiteto em diante e nos detalhes. */
export const NOME_DO_TIPO: Record<TipoDeArquivo, string> = {
  pasta: 'Pasta',
  texto: 'Texto',
  imagem: 'Imagem',
  projeto: 'Projeto',
  slides: 'Slides',
  tabela: 'Tabela',
  som: 'Som',
  link: 'Link',
}

const R = (x: number, y: number, w: number, h: number, r: number, c: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const L = (d: string, c: string, w = 5) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const C = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const folha = (cor: string, dentro: string) =>
  `<path d="M14 6h48l20 20v62a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z" fill="#fff" stroke="#b4c1d6" stroke-width="3"/><path d="M62 6l20 20H68a6 6 0 0 1-6-6z" fill="#dbe3f0"/>${R(18, 74, 54, 12, 4, cor)}${dentro}`

/** Cada tipo tem a cor do programa que o abre. */
const FIGURAS: Record<Exclude<TipoDeArquivo, 'imagem'>, string> = {
  pasta:
    '<path d="M6 24a8 8 0 0 1 8-8h22l9 10h33a8 8 0 0 1 8 8v44H6z" fill="#2f6fe0"/>' +
    R(6, 36, 80, 50, 9, '#5b9bff') +
    R(6, 36, 80, 8, 4, '#86b6ff'),
  texto: folha('#6d3bf5', L('M20 34h40M20 46h48M20 58h34', '#9fb0cc')),
  projeto: folha(
    '#d1246f',
    ['#ff7eb0', '#ffc9de', '#ff7eb0', '#ffc9de', '#ff7eb0', '#ffc9de']
      .map((c, i) => R(20 + (i % 3) * 16, 32 + Math.floor(i / 3) * 16, 14, 14, 3, c))
      .join(''),
  ),
  slides: folha(
    '#c2560a',
    R(18, 32, 54, 34, 5, '#ffe2cc') + L('M26 58l10-12 10 8 16-16', '#e8772e'),
  ),
  tabela: folha(
    '#0b7a54',
    R(18, 32, 54, 34, 4, '#d9f3e4') + L('M18 44h54M18 55h54M36 32v34', '#38a877', 3),
  ),
  som: folha(
    '#6d3bf5',
    C(34, 58, 9, '#8c63ff') + L('M43 58V34l18-5v22', '#8c63ff') + C(53, 52, 8, '#8c63ff'),
  ),
  link: folha(
    '#0e7c86',
    '<circle cx="45" cy="49" r="17" fill="none" stroke="#2aa3ae" stroke-width="4"/>' +
      L('M28 49h34M45 32c-12 10-12 24 0 34M45 32c12 10 12 24 0 34', '#2aa3ae', 3),
  ),
}

/** O desenho de um arquivo. A imagem mostra a própria figura. */
export function FiguraDeArquivo({
  tipo,
  imagem,
  className,
}: {
  tipo: TipoDeArquivo
  imagem?: ReactNode
  className?: string
}) {
  return tipo === 'imagem' ? (
    <span className={clsx('kz-arquivo__imagem', className)} aria-hidden>
      {imagem}
    </span>
  ) : (
    <svg
      aria-hidden="true"
      viewBox="0 0 92 98"
      className={clsx('kz-arquivo__figura', className)}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho fixo deste arquivo.
      dangerouslySetInnerHTML={{ __html: FIGURAS[tipo] }}
    />
  )
}

export interface ArquivoNaTela {
  id: string
  nome: string
  tipo: TipoDeArquivo
  imagem?: ReactNode
  /** Embaixo do nome: "6 fotos", "Estava em Fotos". */
  nota?: string
  /** O que cada coluna da lista mostra, sem o nome. */
  colunas?: readonly string[]
  escolhido?: boolean
  /** Acabou de chegar: fundo e certo verdes. */
  novo?: boolean
  naNuvem?: boolean
  /** Não era este: fundo amarelo, depois de Conferir. */
  revisar?: boolean
}
interface Lista {
  /** O nome do lugar: "Arquivos em Este PC". */
  rotulo: string
  arquivos: readonly ArquivoNaTela[]
  onEscolher: (id: string) => void
  onAbrir?: (id: string) => void
  /** Depois do último: o lugar em que a cópia vai aparecer. */
  children?: ReactNode
}
const marcas = ({ escolhido, novo, revisar }: ArquivoNaTela) => ({
  'data-escolhido': escolhido || undefined,
  'data-novo-arquivo': novo || undefined,
  'data-revisar': revisar || undefined,
})
const dito = ({ novo, naNuvem }: ArquivoNaTela) =>
  novo || naNuvem ? (
    <span className="kz-so-leitor">
      {naNuvem ? ', na Nuvem' : ''}
      {novo ? ', acabou de chegar' : ''}
    </span>
  ) : null

/** Os arquivos de um lugar em figuras, até o Inventor. Tocar escolhe; dois toques abrem. */
export function ArquivosEmFiguras({ rotulo, arquivos, onEscolher, onAbrir, children }: Lista) {
  return (
    <ul className="kz-arquivos" aria-label={rotulo}>
      {arquivos.map((a) => (
        <li key={a.id}>
          <button
            type="button"
            className="kz-arquivo"
            aria-pressed={!!a.escolhido}
            {...marcas(a)}
            data-arquivo={a.id}
            onClick={() => onEscolher(a.id)}
            onDoubleClick={onAbrir && (() => onAbrir(a.id))}
          >
            <span className="kz-arquivo__lugar">
              <FiguraDeArquivo tipo={a.tipo} imagem={a.imagem} />
              {a.novo ? (
                <span className="kz-arquivo__marca" data-marca="novo" aria-hidden>
                  <Desenho icone={Check} traco={3.6} />
                </span>
              ) : a.naNuvem ? (
                <span className="kz-arquivo__marca" aria-hidden>
                  <Desenho icone={Cloud} />
                </span>
              ) : null}
            </span>
            <b>{a.nome}</b>
            {a.nota ? <span className="kz-arquivo__nota">{a.nota}</span> : null}
            {dito(a)}
          </button>
        </li>
      ))}
      {children ? <li>{children}</li> : null}
    </ul>
  )
}

/** Os arquivos em lista, com colunas, do Arquiteto em diante. */
export function ListaDeArquivos({
  rotulo,
  arquivos,
  colunas,
  onEscolher,
  onAbrir,
  children,
}: Lista & {
  /** O nome de cada coluna, com "Nome" na frente. */
  colunas: readonly string[]
}) {
  return (
    <div className="kz-lista-de-arquivos">
      <table aria-label={rotulo}>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {arquivos.map((a) => (
            <tr key={a.id} {...marcas(a)} onDoubleClick={onAbrir && (() => onAbrir(a.id))}>
              <th scope="row">
                <button
                  type="button"
                  aria-pressed={!!a.escolhido}
                  data-arquivo={a.id}
                  onClick={() => onEscolher(a.id)}
                >
                  <FiguraDeArquivo tipo={a.tipo} imagem={a.imagem} />
                  <b>{a.nome}</b>
                  {a.novo ? <Desenho icone={Check} traco={3.6} /> : null}
                  {dito(a)}
                </button>
              </th>
              {colunas.slice(1).map((c, i) => (
                <td key={c}>{a.colunas?.[i] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {children}
    </div>
  )
}

/** Os detalhes do arquivo escolhido, na coluna do lado, a partir do Inventor. */
export function DetalhesDoArquivo({
  arquivo,
  detalhes,
  children,
}: {
  arquivo: Pick<ArquivoNaTela, 'nome' | 'tipo' | 'imagem'>
  /** `destaque`: o dado que decide a missão. */
  detalhes: readonly { nome: string; valor: string; destaque?: boolean }[]
  children?: ReactNode
}) {
  return (
    <aside className="kz-detalhes-do-arquivo" aria-label={`Detalhes de ${arquivo.nome}`}>
      <span className="kz-linha">
        <FiguraDeArquivo tipo={arquivo.tipo} imagem={arquivo.imagem} />
        <b className="kz-nome">{arquivo.nome}</b>
      </span>
      <dl>
        {detalhes.map((d) => (
          <div key={d.nome}>
            <dt>{d.nome}</dt>
            <dd data-destaque={d.destaque || undefined}>{d.valor}</dd>
          </div>
        ))}
      </dl>
      {children}
    </aside>
  )
}

/** O que foi copiado ou recortado e ainda não chegou a lugar nenhum. */
export function NaMao({
  tipo,
  imagem,
  children,
}: {
  tipo: TipoDeArquivo
  imagem?: ReactNode
  children: ReactNode
}) {
  return (
    <span role="status" className="kz-na-mao">
      <span aria-hidden>
        <FiguraDeArquivo tipo={tipo} imagem={imagem} />
      </span>
      {children}
    </span>
  )
}
