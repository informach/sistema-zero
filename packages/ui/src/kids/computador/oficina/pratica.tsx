'use client'

import {
  lerPosicoes,
  posicoesIniciais,
  type Tarefa,
} from '@sistemazero/core/activity-games/oficina'
import { ArrowDown, Check, Minus, Plus, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { BotaoDeDesenho } from '../../quadrado'
import { Produto } from './produtos-da-feira'

function Linha({ texto }: { texto: string }) {
  return (
    <span className="kz-ofi-linha">
      {texto.split('|').map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: o mesmo produto pode aparecer duas vezes no pedido.
        <Produto key={i} nome={item} />
      ))}
    </span>
  )
}
const nome = (s: string) => s.replaceAll('|', ', ')

/** A seleção só existe durante o gesto. Cada alteração do pedido é uma jogada reversível. */
export function Pratica({
  t,
  valor,
  parada,
  ajuda,
  resultado,
  onEscolher,
  pequeno,
}: {
  t: Tarefa
  valor: string
  parada: boolean
  ajuda: boolean
  resultado?: 'certa' | 'quase'
  pequeno: boolean
  onEscolher: (valor: string) => void
}) {
  const [pegou, pegar] = useState<{ indice: number; em: string } | null>(null)
  const escolha = pegou?.em === valor ? pegou.indice : null
  const atual = lerPosicoes(t, valor) ?? posicoesIniciais(t)
  const entrega = t.tipo === 'entregar' || t.tipo === 'trocar'
  const mudar = (nova: number[]) => {
    pegar(null)
    if (!parada && nova.join() !== valor) onEscolher(nova.join())
  }
  const por = (lugar: number, peca: number) => mudar(atual.map((v, i) => (i === lugar ? peca : v)))
  const livre = atual.indexOf(-1)
  const acao = (i: number) => {
    if (entrega) return pegar(escolha === i ? null : { indice: i, em: valor })
    if (t.tipo === 'escolher') return por(0, i)
    if (livre !== -1) por(livre, i)
  }
  const total = atual[0] ?? 0
  const unidade = t.pecas[0]!
  // Na montagem livre, um pedido completo vale em qualquer ordem.
  const faltam = t.meta.slice()
  const excesso = atual.findIndex((v) => {
    if (v < 0) return false
    const pos = faltam.indexOf(v)
    if (pos < 0) return true
    faltam.splice(pos, 1)
    return false
  })
  const indice =
    t.tipo === 'juntar'
      ? excesso >= 0
        ? excesso
        : livre
      : atual.findIndex((v, i) => v !== t.meta[i])
  const proxima = t.tipo === 'juntar' ? faltam[0] : t.meta[indice]

  const pista = ajuda && pequeno && indice >= 0
  const medida = t.tipo === 'medir'
  const unica = t.tipo === 'escolher'
  return (
    <div
      className="kz-ofi-pratica"
      data-tarefa={t.tipo}
      data-figuras={pequeno || undefined}
      data-resultado={resultado}
    >
      {t.cena ? (
        <div
          className="kz-carta kz-carta--branca kz-ofi-caso"
          role="img"
          aria-label={pequeno ? 'Pedido: ' + nome(t.cena) : nome(t.cena)}
        >
          <Linha texto={t.cena} />
        </div>
      ) : null}
      {medida ? (
        <div className="kz-ofi-medida">
          <BotaoDeDesenho
            icone={Minus}
            rotulo="Diminuir"
            disabled={parada || total === 0}
            onClick={() => mudar([total - 1])}
          />
          <output aria-live="polite" aria-label={total + ' ' + unidade}>
            {pequeno || unidade === 'moedas' ? (
              <Linha texto={total ? Array(total).fill(unidade).join('|') : '0'} />
            ) : null}
            {!pequeno ? (
              <strong>
                {total} {unidade}
              </strong>
            ) : null}
          </output>
          <BotaoDeDesenho
            icone={Plus}
            rotulo="Aumentar"
            disabled={parada || total === t.quantidade}
            onClick={() => mudar([total + 1])}
          />
        </div>
      ) : (
        <>
          <div className="kz-ofi-opcoes">
            {t.pecas.map((p, i) => {
              const selecionada = unica ? total === i : escolha === i
              const usada = t.tipo === 'ordenar' && atual.includes(i)
              return (
                <button
                  key={p}
                  type="button"
                  className="kz-carta kz-escolha"
                  aria-pressed={unica || entrega ? selecionada : undefined}
                  data-pista={
                    (pista &&
                      escolha === null &&
                      i === proxima &&
                      (t.tipo !== 'juntar' || excesso < 0)) ||
                    undefined
                  }
                  aria-label={nome(p)}
                  disabled={parada || usada || (!unica && !entrega && livre < 0)}
                  onClick={() => acao(i)}
                >
                  <Linha texto={p} />
                  {selecionada ? <Check className="kz-ofi-marca" aria-hidden /> : null}
                </button>
              )
            })}
          </div>
          {unica ? null : (
            <div className="kz-ofi-destinos">
              {t.lugares.map((lugar, i) => {
                const item = atual[i] ?? -1
                const vazio = item === -1
                const mexer = entrega ? escolha !== null : !vazio
                const rotulo = entrega ? nome(lugar) : 'Lugar ' + (i + 1)
                const conteudo = vazio ? 'vazio' : nome(t.pecas[item]!)
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: o endereço do lugar é fixo.
                    key={i}
                    type="button"
                    className="kz-carta kz-carta--branca"
                    disabled={parada || !mexer}
                    aria-label={
                      entrega
                        ? escolha === null
                          ? rotulo + ', ' + conteudo
                          : 'Pôr ' + nome(t.pecas[escolha]!) + ' em ' + rotulo
                        : vazio
                          ? rotulo
                          : 'Tirar ' + conteudo + ' do lugar ' + (i + 1)
                    }
                    data-pista={
                      (pista &&
                        ((entrega && escolha === proxima && indice === i) ||
                          (t.tipo === 'juntar' && excesso === i))) ||
                      undefined
                    }
                    data-rever={(resultado === 'quase' && indice === i) || undefined}
                    onClick={() => {
                      if (entrega) {
                        if (escolha !== null) por(i, escolha)
                      } else mudar([...atual.slice(0, i), ...atual.slice(i + 1), -1])
                    }}
                  >
                    {entrega ? (
                      <Linha texto={lugar} />
                    ) : t.tipo === 'ordenar' ? (
                      <b>{i + 1}</b>
                    ) : null}
                    <span className="kz-ofi-espaco" data-livre={vazio || undefined}>
                      {vazio ? <ArrowDown aria-hidden /> : <Linha texto={t.pecas[item]!} />}
                      {!entrega && !vazio ? <Undo2 aria-hidden className="kz-ofi-marca" /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
