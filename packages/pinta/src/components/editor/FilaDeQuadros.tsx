import { Ajuste, Botao } from '@sistemazero/ui/kids'
import { Layers, Pause, Play, Plus } from 'lucide-react'
import type { JSX, ReactNode } from 'react'

/**
 * Os quadros de um personagem, na ordem: no pé da ferramenta, ou em pé ao lado da folha (as Poses da
 * Faísca). Os quadros não têm id: a posição é a identidade deles.
 */
export function FilaDeQuadros({
  nome,
  emPe = false,
  antes,
  quadros,
  atual,
  onQuadro,
  novo,
  contagem,
  seda,
  depois,
  mexer,
}: {
  nome: string
  emPe?: boolean
  /** A animação de agora, antes dos quadros. */
  antes?: ReactNode
  quadros: readonly { nome: string; miniatura: ReactNode }[]
  atual: number
  onQuadro: (posicao: number) => void
  /** Some quando chega ao limite. Sem `palavra`, fica só o desenho. */
  novo: { nome: string; palavra?: boolean; onClick: () => void } | null
  contagem?: string
  seda?: { nome: string; ligada: boolean; onClick: () => void } | null
  depois?: ReactNode
  mexer?: { nome: string; tocando: boolean; onClick: () => void }
}): JSX.Element {
  return (
    <section
      className={`pin-faisca-quadros${emPe ? ' pin-faisca-quadros--em-pe' : ''}`}
      aria-label={nome}
    >
      {emPe ? <p className="pin-faisca-quadros__titulo">{nome}</p> : null}
      {antes}
      <div className="pin-faisca-quadros__lista">
        {quadros.map((quadro, posicao) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: o quadro é a posição dele
            key={posicao}
            type="button"
            className="pin-faisca-quadro"
            aria-label={quadro.nome}
            aria-pressed={posicao === atual}
            onClick={() => onQuadro(posicao)}
          >
            {quadro.miniatura}
            <span className="pin-faisca-quadro__numero" aria-hidden="true">
              {posicao + 1}
            </span>
          </button>
        ))}
        {novo ? (
          <Ajuste
            nome={novo.nome}
            jeito={novo.palavra ? 'ao-lado' : 'so-desenho'}
            desenho={<Plus />}
            onClick={novo.onClick}
          />
        ) : null}
      </div>
      {contagem ? <span className="pin-pixel-contagem">{contagem}</span> : null}
      {seda || depois || mexer ? (
        <div className="pin-faisca-quadros__fim">
          {seda ? (
            <Ajuste
              nome={seda.nome}
              desenho={<Layers />}
              escolhido={seda.ligada}
              onClick={seda.onClick}
            />
          ) : null}
          {depois}
          {mexer ? (
            <Botao papel="projeto" icone={mexer.tocando ? Pause : Play} onClick={mexer.onClick}>
              {mexer.nome}
            </Botao>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
