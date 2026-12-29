import {
  cestaPedida,
  compraPedida,
  conferirPedido,
  frutas,
  moedas,
  totalCesta,
} from '@sistemazero/core/activity-games/oficina'
import { HandHeart, Plus, ShoppingBasket, X } from 'lucide-react'
import { useState } from 'react'
import { Botao } from '../../botao'
import { Feira, Fruta } from './arte'
import { Avancar } from './pecas'
import type { Rodada } from './tipos'

export function lerPedido(pedido: string[]) {
  const tipos = [...new Set(pedido)]
  if (tipos.length === 3) return 'Quero uma fruta de cada tipo!'
  const partes = tipos.map((fruta) => {
    const n = pedido.filter((t) => t === fruta).length
    if (fruta === 'uva')
      return n === 1 ? 'um cacho de uvas' : n === 2 ? 'dois cachos de uvas' : 'três cachos de uvas'
    return n === 1 ? `uma ${fruta}` : `${n === 2 ? 'duas' : 'três'} ${fruta}s`
  })
  return `Quero ${partes.join(' e ')}!`
}

export function Quitanda({ dados, faixa, atualiza, bip, ouvir, imagens, proximo, tarefa }: Rodada) {
  const [arrastando, arrastar] = useState('')
  const [erro, avisar] = useState('')
  const { dia, cesta, etapa } = dados
  const acertou = etapa === 'resultado'
  const compra = faixa === 'explorador' ? compraPedida(dia) : undefined
  const pedido = cestaPedida(dia)
  const quantidade = compra?.quantidade ?? pedido.length
  const pedidoTexto = compra?.texto ?? lerPedido(pedido)
  const fala =
    erro ||
    (acertou
      ? 'Você escolheu as frutas certas!'
      : `${pedidoTexto} Toque nas frutas para montar a cesta.`)
  function fruta(t: string) {
    if (acertou || cesta.length >= quantidade) return
    bip(510 + frutas.indexOf(t) * 90)
    avisar('')
    atualiza({ cesta: [...cesta, t] })
  }
  function entregar() {
    const falta = conferirPedido(!!compra, dia, cesta)
    avisar(falta)
    if (falta) return bip(245)
    bip(660, true)
    atualiza({ etapa: 'resultado' })
  }
  return (
    <div className="jogo pequeno">
      <section className="caixa mundo">
        <div className="cenario">
          <Feira
            faisca
            adicionar={!acertou && cesta.length < quantidade ? fruta : undefined}
            order={compra ? [] : pedido}
            limite={compra?.limite}
            imagem={acertou ? imagens.celebrating : erro ? imagens.thinking : imagens.speaking}
          />
        </div>
        <div className="missao">
          {!compra && (
            <div className="pedido">
              {pedido.map((t, i) => (
                <Fruta key={['primeira', 'segunda', 'terceira'][i]} tipo={t} size={48} />
              ))}
            </div>
          )}
          <h2>{pedidoTexto}</h2>
          {ouvir(fala)}
        </div>
      </section>
      <section className="caixa painel frutas">
        <h2>
          <ShoppingBasket />
          {acertou ? 'Pedido entregue!' : 'Monte a cesta'}
        </h2>
        <div className="escolhas">
          {frutas.map((t) => (
            <button
              type="button"
              key={t}
              draggable={!acertou && cesta.length < quantidade}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', t)
                arrastar(t)
              }}
              onDragEnd={() => arrastar('')}
              aria-label={`Adicionar ${t}`}
              aria-disabled={acertou || cesta.length >= quantidade}
              onClick={() => fruta(t)}
            >
              <Fruta size={86} tipo={t} />
              {t[0]!.toUpperCase() + t.slice(1)}
              {compra && (
                <small>
                  {moedas(t)} {t === 'maçã' ? 'moeda' : 'moedas'}
                </small>
              )}
            </button>
          ))}
        </div>
        <div
          className={`cesta ${arrastando ? 'arraste' : ''}`}
          onDragOver={(e) => {
            if (arrastando) e.preventDefault()
          }}
          onDrop={(e) => {
            e.preventDefault()
            if (arrastando) fruta(arrastando)
            arrastar('')
          }}
          role="group"
          aria-label="Sua cesta"
        >
          {Array.from({ length: quantidade }, (_, i) => (
            <button
              type="button"
              key={['primeira', 'segunda', 'terceira'][i]}
              disabled={!cesta[i] || acertou}
              aria-label={cesta[i] ? `Retirar ${cesta[i]}` : 'Espaço vazio'}
              onClick={() => {
                bip(390)
                avisar('')
                atualiza({ cesta: cesta.filter((_, k) => k !== i) })
              }}
            >
              {cesta[i] ? (
                <>
                  <Fruta size={59} tipo={cesta[i]} />
                  {!acertou && <X />}
                </>
              ) : (
                <Plus />
              )}
            </button>
          ))}
        </div>
        {compra && (
          <strong className="total-cesta">
            Na cesta · {totalCesta(cesta)} de {compra.limite} moedas
          </strong>
        )}
        <p role="status" className={erro ? 'errado' : ''}>
          {acertou
            ? 'Você escolheu as frutas certas!'
            : erro ||
              (cesta.length === quantidade
                ? 'Tudo pronto? Confira o pedido.'
                : 'Toque nas frutas para escolher.')}
        </p>
        {acertou ? (
          <Avancar acao={proximo}>
            {tarefa
              ? tarefa.naAula
                ? 'Concluir rodada'
                : 'Voltar à atividade'
              : dia === 2
                ? 'Terminar'
                : 'Próximo pedido'}
          </Avancar>
        ) : (
          <Botao
            grande
            cheio
            papel="seguir"
            icone={HandHeart}
            disabled={cesta.length !== quantidade}
            onClick={entregar}
          >
            Entregar
          </Botao>
        )}
      </section>
    </div>
  )
}
