import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import { Botao, Campo, Linha, Lista, Procurar, usePecasDoKids } from '@sistemazero/ui/kids'
import { LayoutGrid } from 'lucide-react'
import { filtrarRegistros } from './BoardCanvas'
import { freeBoardArt } from './faisca/model'
import {
  aparenciaDoRegistro,
  nomeDoRegistro,
  TIPOS,
  tipoNoQuadro,
  tituloECorpo,
} from './tipos-de-registro'

/** O campo de "Encontrar", na lista e no painel. */
export function CampoDeEncontrar({
  procurado,
  onProcurar,
}: {
  procurado: string
  onProcurar: (texto: string) => void
}) {
  return (
    <Campo
      rotulo="Encontrar"
      type="search"
      placeholder="Ideia ou etiqueta"
      value={procurado}
      onChange={(e) => onProcurar(e.target.value)}
    />
  )
}

/** As ideias uma embaixo da outra, cada uma com o desenho e a cor do tipo dela. */
export function IdeiasEmLista({
  document: doc,
  faixa,
  selection,
  filter,
  vazio,
  onSelect,
}: {
  document: PensaBoardDocument
  faixa: AgeBand
  selection: string | null
  filter: string
  vazio: string
  onSelect(id: string): void
}) {
  const kids = usePecasDoKids()
  const art = freeBoardArt(doc)
  const nodes = filtrarRegistros(doc, filter, art)
  if (!nodes.length)
    return <p className="kz-apoio">{doc.nodes.length ? 'Nada com esse nome por aqui.' : vazio}</p>
  return (
    <Lista className="pz-lista" emPar={kids}>
      {nodes.map((node) => (
        <UmaIdeia
          key={node.id}
          node={node}
          faixa={faixa}
          figura={art.get(node.id)}
          escolhida={selection === node.id}
          onSelect={onSelect}
        />
      ))}
    </Lista>
  )
}

function UmaIdeia({
  node,
  faixa,
  figura,
  escolhida,
  onSelect,
}: {
  node: PensaBoardNode
  faixa: AgeBand
  figura?: { name: string; url: string }
  escolhida: boolean
  onSelect(id: string): void
}) {
  const tipo = tipoNoQuadro(faixa, node)
  const { icone, cor } = aparenciaDoRegistro(node)
  const imagem = node.image ?? figura?.url
  const nome = nomeDoRegistro(node, figura?.name)
  const { titulo, corpo } = tituloECorpo(nome)
  // A etiqueta do tipo toma o lugar do título, como no cartão do quadro.
  const comTipo = tipo && tipo !== 'idea' ? TIPOS[tipo].nome : null
  return (
    <Linha
      como="button"
      type="button"
      data-tipo={tipo ?? undefined}
      aria-pressed={escolhida}
      {...(imagem
        ? { figura: <img className="kz-item__peca" src={imagem} alt="" /> }
        : { icone, cor })}
      nome={comTipo ?? (titulo || corpo)}
      frase={comTipo ? nome : titulo ? corpo : undefined}
      onClick={() => onSelect(node.id)}
    />
  )
}

/** "Ver lista", no lugar do quadro. No celular ela é a primeira vista. */
export function QuadroEmLista({
  onProcurar,
  onVerQuadro,
  ...lista
}: Parameters<typeof IdeiasEmLista>[0] & {
  onProcurar: (texto: string) => void
  onVerQuadro: () => void
}) {
  const kids = usePecasDoKids()
  return (
    <section className="pz-em-lista" data-kids={kids || undefined} aria-label="Ideias em lista">
      <header>
        {kids ? (
          <>
            <h2 className="kz-secao">Ver lista</h2>
            <Procurar rotulo="Encontrar" valor={lista.filter} onMudar={onProcurar} />
          </>
        ) : (
          <CampoDeEncontrar procurado={lista.filter} onProcurar={onProcurar} />
        )}
        <Botao papel="outro" icone={LayoutGrid} onClick={onVerQuadro}>
          Ver quadro
        </Botao>
      </header>
      <IdeiasEmLista {...lista} />
    </section>
  )
}
