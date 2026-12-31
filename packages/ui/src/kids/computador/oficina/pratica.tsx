'use client'

import {
  lerPosicoes,
  type PraticaGuiada,
  posicoesIniciais,
} from '@sistemazero/core/activity-games/oficina'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { ArrowDown, Check, Minus, Plus, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Cartao } from '../../cartao'
import { BotaoDeDesenho } from '../../quadrado'
import { Cesta } from './feira'
import { FiguraDoTeste } from './figura-do-teste'
import { BancaDaPratica, BarracaDaPratica, Ilustracao, quantidadeComUnidade } from './ilustracoes'
import { Carta } from './pecas'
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
  faixa,
  imagem,
}: {
  t: PraticaGuiada
  valor: string
  parada: boolean
  ajuda: boolean
  resultado?: 'certa' | 'quase'
  faixa: AgeBand
  imagem: string
  onEscolher: (valor: string) => void
}) {
  const pequeno = faixa === 'faisca'
  const feira = pequeno || faixa === 'explorador'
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
  const medidaAtual = quantidadeComUnidade(total, unidade)
  // Na montagem livre, um pedido completo vale em qualquer ordem.
  const faltam = t.meta.slice()
  const erros = atual.map((v, i) => {
    if (t.tipo !== 'juntar') return v !== t.meta[i]
    if (v < 0) return false
    const pos = faltam.indexOf(v)
    if (pos < 0) return true
    faltam.splice(pos, 1)
    return false
  })
  const excesso = erros.indexOf(true)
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
  const noBalcao =
    !medida &&
    (pequeno ||
      (faixa === 'explorador' && t.pecas.every((p) => /^[^ |]+(?:\|\d+ moedas?)?$/.test(p))))
  const opcoes = medida ? null : (
    <div className="kz-ofi-opcoes">
      {t.pecas.map((p, i) => {
        const selecionada = unica ? total === i : escolha === i
        const usada = t.tipo === 'ordenar' && atual.includes(i)
        return (
          <Cartao
            como="button"
            solto
            key={p}
            type="button"
            className="kz-escolha"
            aria-pressed={unica || entrega ? selecionada : undefined}
            data-pista={
              (pista &&
                escolha === null &&
                i === proxima &&
                (t.tipo !== 'juntar' || excesso < 0)) ||
              undefined
            }
            aria-label={nome(p)}
            data-rever={(unica && selecionada && resultado === 'quase') || undefined}
            disabled={parada || usada || (!unica && !entrega && livre < 0)}
            onClick={() => acao(i)}
          >
            {unica && faixa === 'inventor' ? <FiguraDoTeste nome={p} /> : null}
            <Linha texto={p} />
            {selecionada ? <Check className="kz-ofi-marca" aria-hidden /> : null}
          </Cartao>
        )
      })}
    </div>
  )
  const titulo = {
    faisca: 'O pedido',
    explorador: 'O pedido',
    construtor: 'Na barraca',
    inventor: 'O problema',
    arquiteto: 'A encomenda',
    visionario: 'Copo Circular',
    realizador: 'Proposta de serviço',
  }[faixa]
  const situacao = t.cena ? (
    <Carta titulo={titulo} className="kz-ofi-caso">
      <div role="img" aria-label={nome(t.cena)}>
        <Linha texto={t.cena} />
      </div>
    </Carta>
  ) : null
  return (
    <div
      className="kz-ofi-pratica"
      data-tarefa={t.tipo}
      data-figuras={pequeno || undefined}
      data-resultado={resultado}
    >
      <div className="kz-ofi-contexto">
        {feira ? (
          <BancaDaPratica t={t} imagem={imagem} atual={atual} opcoes={noBalcao ? opcoes : null} />
        ) : faixa === 'construtor' ? (
          <BarracaDaPratica imagem={imagem} t={t} total={total} />
        ) : (
          <Cartao solto className="kz-ofi-painel">
            <Ilustracao faixa={faixa} t={t} />
          </Cartao>
        )}
        {!feira && situacao}
      </div>
      <div className="kz-ofi-trabalho">
        {feira && situacao}
        {medida ? (
          <Carta titulo={pequeno ? undefined : 'Ajuste a quantidade'}>
            <div className="kz-ofi-medida" data-rever={resultado === 'quase' || undefined}>
              <BotaoDeDesenho
                icone={Minus}
                rotulo="Diminuir"
                disabled={parada || total === 0}
                onClick={() => mudar([total - 1])}
              />
              <output aria-live="polite" aria-label={medidaAtual}>
                {pequeno || (unidade === 'moedas' && total > 0) ? (
                  <Linha texto={total ? Array(total).fill(unidade).join('|') : '0'} />
                ) : null}
                {!pequeno ? <strong>{medidaAtual}</strong> : null}
              </output>
              <BotaoDeDesenho
                icone={Plus}
                rotulo="Aumentar"
                disabled={parada || total === t.quantidade}
                onClick={() => mudar([total + 1])}
              />
            </div>
          </Carta>
        ) : !noBalcao ? (
          <Carta titulo={unica ? 'Escolha uma opção' : 'Opções'}>{opcoes}</Carta>
        ) : null}
        {unica || medida ? null : (
          <div className="kz-ofi-destinos">
            {t.lugares.map((lugar, i) => {
              const item = atual[i] ?? -1
              const vazio = item === -1
              const mexer = entrega ? escolha !== null : !vazio
              const rotulo = entrega ? nome(lugar) : 'Lugar ' + (i + 1)
              const conteudo = vazio ? 'vazio' : nome(t.pecas[item]!)
              return (
                <Cartao
                  como="button"
                  solto
                  // biome-ignore lint/suspicious/noArrayIndexKey: o endereço do lugar é fixo.
                  key={i}
                  type="button"
                  className="kz-escolha"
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
                  data-rever={(resultado && erros[i]) || undefined}
                  data-certo={(resultado && !erros[i]) || undefined}
                  onClick={() => {
                    if (entrega) {
                      if (escolha !== null) por(i, escolha)
                    } else mudar([...atual.slice(0, i), ...atual.slice(i + 1), -1])
                  }}
                >
                  {entrega ? <Linha texto={lugar} /> : t.tipo === 'ordenar' ? <b>{i + 1}</b> : null}
                  <span className="kz-ofi-espaco" data-livre={vazio || undefined}>
                    {vazio ? <ArrowDown aria-hidden /> : <Linha texto={t.pecas[item]!} />}
                    {resultado ? (
                      <span className="kz-ofi-conferencia">
                        {erros[i] ? 'Reveja' : <Check aria-label="Certo" />}
                      </span>
                    ) : !entrega && !vazio ? (
                      <Undo2 aria-hidden className="kz-ofi-marca" />
                    ) : null}
                  </span>
                </Cartao>
              )
            })}
          </div>
        )}

        {noBalcao && unica && (
          <Cartao solto className="kz-ofi-sacola">
            <Cesta cabem={1} cesta={total < 0 ? [] : [t.pecas[total]!.split('|')[0]!]} />
          </Cartao>
        )}
      </div>
    </div>
  )
}
