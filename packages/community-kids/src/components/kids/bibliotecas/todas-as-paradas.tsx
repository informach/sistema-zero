'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Botao,
  desde,
  Filtro,
  Procurar,
  Recado,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import { BarraDoJogo, TelaDasParadas } from '@sistemazero/ui/kids/jogo'
import { type Ligacao, ListaDoLugar } from '@sistemazero/ui/kids/mapa'
import { Check, Circle, CircleDot, List } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import {
  emAndamento,
  type Filtro as FiltroDasParadas,
  filtrarLugares,
  type LugarNoMapa,
  type ParadaNoMapa,
  terminada,
} from './dados'

const FILTROS = [
  { id: 'todas', nome: 'Todas', icone: List },
  { id: 'andamento', nome: 'Em andamento', icone: CircleDot },
  { id: 'fazer', nome: 'Por fazer', icone: Circle },
  { id: 'feitas', nome: 'Concluídas', icone: Check },
] as const

/** O que a caixa de busca convida a escrever: cada faixa procura por uma coisa. */
export const rotuloDaBusca = (faixa: AgeBand) =>
  faixa === 'realizador'
    ? 'Buscar assunto ou aplicação'
    : desde(faixa, 'arquiteto')
      ? 'Buscar tema ou número'
      : 'Buscar uma parada'

function Situacao({ parada }: { parada: ParadaNoMapa }) {
  const rodada = parada.rodada ?? (parada.estrelas ?? 0) + 1
  const agora = emAndamento(parada)
    ? parada.estrelas === 3
      ? parada.falta
      : `Em andamento, rodada ${rodada} de 3`
    : parada.falta
  return (
    <>
      {parada.serve ? <span className="kz-apoio">{parada.serve}</span> : null}
      {agora ? <span className="kz-lista-do-lugar__situacao">{agora}</span> : null}
    </>
  )
}

/** A lista inteira da biblioteca, por lugar, com a busca e o que já foi feito. */
export function TodasAsParadas({
  faixa,
  placa,
  conta,
  lugares,
  corDoLugar,
  agora,
  temas,
  buscaInicial = '',
  abrir,
  voltar,
}: {
  faixa: AgeBand
  placa: ReactNode
  conta: ReactNode
  lugares: readonly LugarNoMapa[]
  /** A cor da ilha de cada lugar: nas duas partes do mapa ela recomeça. */
  corDoLugar: (indice: number) => number
  agora: number | null
  /** Escolher um tema só (Educação financeira, do Visionário em diante). */
  temas: boolean
  buscaInicial?: string
  abrir: (parada: ParadaNoMapa) => Ligacao
  voltar: () => void
}) {
  const [busca, setBusca] = useState(buscaInicial)
  const [filtro, setFiltro] = useState<FiltroDasParadas>('todas')
  const [tema, setTema] = useState('')
  const comTema = lugares.map((l) => (tema && l.nome !== tema ? { ...l, paradas: [] } : l))
  const quantas = (id: FiltroDasParadas) =>
    filtrarLugares(comTema, { busca, filtro: id }).reduce((n, l) => n + l.paradas.length, 0)
  const achadas = filtrarLugares(comTema, { busca, filtro })
  const limpar = () => {
    setBusca('')
    setFiltro('todas')
    setTema('')
  }
  return (
    <TelaDasParadas
      aria-label="Todas as paradas"
      barra={
        <BarraDoJogo
          rotulo="Todas as paradas"
          voltar={<Voltar como="button" rotulo="Voltar ao mapa" onClick={voltar} />}
          placa={placa}
          rodadas={conta}
        />
      }
      filtros={
        <>
          <Procurar rotulo={rotuloDaBusca(faixa)} valor={busca} onMudar={setBusca} />
          {temas ? (
            <Filtro
              emLista
              rotulo="Tema"
              opcoes={[
                { id: '', nome: 'Todos os temas' },
                ...lugares.flatMap(({ nome }) => (nome ? [{ id: nome, nome }] : [])),
              ]}
              aberta={tema}
              onAbrir={setTema}
            />
          ) : null}
          <Filtro
            rotulo="Mostrar"
            opcoes={FILTROS.map(({ id, nome, icone }) => ({
              id,
              nome: `${nome} · ${quantas(id)}`,
              ...(desde(faixa, 'construtor') ? {} : { icone }),
            }))}
            aberta={filtro}
            onAbrir={setFiltro}
          />
        </>
      }
    >
      {achadas.length ? (
        <div className="kz-todas-as-paradas">
          {lugares.map((lugar, i) => {
            const nesta = achadas.find((l) => l.paradas[0] && lugar.paradas.includes(l.paradas[0]))
            return nesta ? (
              <ListaDoLugar
                key={lugar.nome ?? lugar.paradas[0]?.numero}
                lugar={nesta}
                indice={corDoLugar(i)}
                feitas={lugar.paradas.filter(terminada).length}
                total={lugar.paradas.length}
                agora={agora}
                abrir={abrir}
                frase={(parada) => <Situacao parada={parada} />}
              />
            ) : null
          })}
        </div>
      ) : (
        <Recado
          titulo={busca ? `Nenhuma parada com “${busca}”` : 'Nenhuma parada aqui agora'}
          ouvir={null}
          acoes={
            <Botao papel="outro" icone={List} onClick={limpar}>
              Ver todas
            </Botao>
          }
        >
          Tente outra palavra ou veja a lista inteira.
        </Recado>
      )}
    </TelaDasParadas>
  )
}
