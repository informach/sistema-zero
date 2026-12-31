import {
  cestaPedida,
  compraPedida,
  emPalavras,
  frutas,
  moedas,
  quantasFrutas,
  totalCesta,
} from '@sistemazero/core/activity-games/oficina'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Desenho } from '../../icone'
import { Feira, FRUTA_NO_BALCAO, Fruta, Moeda, VISTA } from './arte'
import { Carta, Coluna, Combinado, Mesa, type PropsDoQuadro } from './pecas'
import { Produto } from './produtos-da-feira'

const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const conta = (n: number) => `${n} ${n === 1 ? 'moeda' : 'moedas'}`

/** A cesta de vime, com as frutas por cima e um lugar tracejado para cada uma que falta. */
export function Cesta({ cesta, cabem }: { cesta: readonly string[]; cabem: number }) {
  const n = Math.max(cesta.length, cabem, 1)
  const passo = n > 2 ? 74 : 96
  const x0 = 150 - ((n - 1) * passo) / 2
  return (
    <svg viewBox="0 0 300 230" className="kz-ofi-cesta" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <path d="M40 130C40 10 260 10 260 130" stroke="#a5652f" strokeWidth="14" />
        <path d="M40 130C40 10 260 10 260 130" stroke="#c98a4b" strokeWidth="6" />
      </g>
      {seq(n).map((i) => {
        const x = x0 + i * passo
        const t = cesta[i]
        return t ? (
          <g key={i} transform={`translate(${x - 46} 46)`}>
            <g className="kz-ofi-cai">
              <svg width="92" height="92" viewBox="0 0 52 52">
                <Produto nome={t} />
              </svg>
            </g>
          </g>
        ) : (
          <circle
            key={i}
            cx={x}
            cy="98"
            r="34"
            fill="#ffffffcc"
            stroke="#7d8cab"
            strokeWidth="4"
            strokeDasharray="9 8"
          />
        )
      })}
      <path d="M20 126h260l-24 86a14 14 0 0 1-14 10H58a14 14 0 0 1-14-10z" fill="#d99757" />
      <g fill="none" strokeWidth="6" strokeLinecap="round">
        {seq(3).map((i) => (
          <path key={i} d={`M${30 + i * 7} ${146 + i * 22}h${240 - i * 14}`} stroke="#b9773c" />
        ))}
        {seq(5).map((i) => {
          const x = 70 + i * 40
          return <path key={i} d={`M${x} 134l${(140 - x) * 0.12} 80`} stroke="#c98a4b" />
        })}
      </g>
      <rect x="12" y="116" width="276" height="22" rx="11" fill="#b9773c" />
    </svg>
  )
}

/** A feirinha da Faísca e a quitanda do Explorador: a criança toca nas frutas da própria barraca. */
export function Quitanda({
  faixa,
  dia,
  cesta,
  luz,
  rever,
  imagem,
  resultado,
  combinado,
  parada,
  onEscolher,
}: PropsDoQuadro & {
  faixa: 'faisca' | 'explorador'
  cesta: readonly string[]
  /** A fruta que a Dica acende. */
  luz: string | null
  /** O lugar da fruta a trocar. */
  rever: number | null
  imagem: string
}) {
  const explorador = faixa === 'explorador'
  const cabem = quantasFrutas(faixa, dia)
  const pedido = explorador ? [] : cestaPedida(dia)
  const limite = explorador ? compraPedida(dia).limite : 0
  const gasto = totalCesta([...cesta])
  // Com a cesta cheia, tocar numa fruta mostra por onde tirar outra.
  const [lembrete, lembrar] = useState(0)
  const por = (t: string) =>
    cesta.length < cabem ? onEscolher([...cesta, t].join(',')) : lembrar((n) => n + 1)
  return (
    <Mesa quadro="feira">
      <Coluna>
        <div className="kz-carta kz-carta--branca kz-ofi-cena">
          <Feira faisca imagem={imagem} order={pedido} limite={explorador ? limite : undefined} />
          {frutas.map((t) => (
            <button
              key={t}
              type="button"
              className="kz-ofi-fruta"
              aria-label={`Pôr ${t} na cesta${explorador ? `, ${conta(moedas(t))}` : ''}`}
              data-luz={luz === t || undefined}
              data-preco={explorador || undefined}
              disabled={parada}
              style={{
                left: `${(((FRUTA_NO_BALCAO[t] ?? 0) - 45 - VISTA.x) / VISTA.w) * 100}%`,
                width: `${(90 / VISTA.w) * 100}%`,
              }}
              onClick={() => por(t)}
            >
              {explorador ? (
                <span>
                  {seq(moedas(t)).map((i) => (
                    <Moeda key={i} />
                  ))}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </Coluna>
      <Coluna>
        {explorador ? (
          <Combinado titulo="O pedido" linhas={combinado} resultado={resultado} />
        ) : (
          <Carta titulo="O pedido" className="kz-ofi-pedido">
            <div role="img" aria-label={emPalavras(pedido)}>
              {pedido.map((t, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: o pedido repete frutas e não muda de ordem
                <Fruta key={i} tipo={t} />
              ))}
            </div>
          </Carta>
        )}
        <Carta className="kz-ofi-na-cesta">
          <Cesta cesta={cesta} cabem={cabem} />
          {explorador ? (
            <p className="kz-ofi-moedas">
              <b>
                {gasto > limite
                  ? `${conta(gasto)}, ${gasto - limite} a mais`
                  : `${gasto} de ${conta(limite)}`}
              </b>
              <span aria-hidden="true">
                {seq(Math.max(limite, gasto)).map((i) =>
                  i < gasto ? (
                    <i key={i} data-a-mais={i >= limite || undefined}>
                      <Moeda />
                    </i>
                  ) : (
                    <i key={i} data-vaga />
                  ),
                )}
              </span>
            </p>
          ) : null}
          {cesta.length ? (
            <ul key={lembrete} data-lembrar={lembrete > 0 || undefined} aria-label="Na cesta">
              {cesta.map((t, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a mesma fruta pode estar duas vezes na cesta
                <li key={`${t}-${i}`}>
                  <button
                    type="button"
                    aria-label={`Tirar ${t}`}
                    data-rever={(resultado === 'quase' && rever === i) || undefined}
                    disabled={parada}
                    onClick={() => onEscolher(cesta.filter((_, j) => j !== i).join(','))}
                  >
                    <Fruta tipo={t} />
                    {parada ? null : (
                      <span>
                        <Desenho icone={X} traco={4} />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </Carta>
      </Coluna>
    </Mesa>
  )
}
