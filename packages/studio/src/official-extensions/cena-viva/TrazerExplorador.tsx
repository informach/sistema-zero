import {
  Abas,
  AvisoDeFalha,
  Botao,
  BotaoDeDesenho,
  Campo,
  Desenho,
  EsperaCurta,
  Ouvir,
} from '@sistemazero/ui/kids'
import { Check, Image, Plus, RefreshCw, User, X } from 'lucide-react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import { speechAvailable } from '../../core/deviceSpeech'
import { FiguraDaGaveta } from './FiguraDaGaveta'
import { nomeFalado } from './useArrumacao'
import { type CenaTrazerProps, type ItemDaGaveta, sayFixa, useTrazer } from './useTrazer'

const TIPOS = [
  { id: 'personagens', nome: 'Personagens', icone: User },
  { id: 'cenarios', nome: 'Cenários', icone: Image },
] as const

/**
 * A gaveta "Trazer do Pinta" (ou do Molda, na mesa 3D) do Explorador: sobe de baixo do lado do jogo,
 * clara, com o nome escrito do jeito da criança e o "Trazer". No palco 2D as abas separam
 * Personagens e Cenários; com mais de 12 desenhos aparece a busca. A gaveta fica aberta depois de
 * trazer, para trazer mais. As regras são as da Faísca (`useTrazer`).
 */
export function TrazerExplorador(props: CenaTrazerProps): JSX.Element | null {
  const g = useTrazer(props)
  const { host, onClose } = props
  const novo = g.abrirEditor ? (
    <button
      type="button"
      className="sz-trazer-jogo__novo"
      aria-label={g.novoNome}
      onClick={g.abrirEditor}
    >
      <Desenho icone={Plus} traco={3} />
      {g.novo}
    </button>
  ) : null
  const gaveta = (
    <div className="sz-trazer-jogo" data-sz-cena-gaveta={g.mesa ? 'molda' : g.filtro}>
      <button
        type="button"
        className="sz-trazer-jogo__veu"
        aria-label="Fechar"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={g.painel}
        role="dialog"
        aria-label={g.titulo}
        tabIndex={-1}
        className="sz-trazer-jogo__painel"
      >
        <div className="kz-linha">
          <h3 className="kz-secao">{g.titulo}</h3>
          {speechAvailable() ? <Ouvir redondo onClick={() => sayFixa(g.titulo)} /> : null}
          <BotaoDeDesenho menor rotulo="Fechar" icone={X} className="kz-solto" onClick={onClose} />
        </div>
        {g.mesa ? null : (
          <Abas rotulo="Que tipo de desenho" abas={TIPOS} aberta={g.filtro} onAbrir={g.trocar} />
        )}
        {g.comBusca ? (
          <Campo
            rotulo="Procurar pelo nome"
            type="search"
            value={g.busca}
            onChange={(evento) => g.setBusca(evento.currentTarget.value)}
          />
        ) : null}
        {g.erro ? <AvisoDeFalha>{g.erro}</AvisoDeFalha> : null}
        {g.lista.fase === 'carregando' ? (
          <EsperaCurta>Abrindo a galeria</EsperaCurta>
        ) : g.lista.fase === 'erro' ? (
          <>
            <AvisoDeFalha>
              {g.fraseDoErro}
              {g.lista.modulo && g.precisaGuardar
                ? ' Guarde o jogo antes de atualizar a página.'
                : null}
            </AvisoDeFalha>
            <div className="kz-acoes">
              <Botao papel="denovo" onClick={g.recarregar}>
                Tentar de novo
              </Botao>
              {g.lista.modulo && !g.precisaGuardar ? (
                <Botao papel="outro" icone={RefreshCw} onClick={() => window.location.reload()}>
                  Atualizar a página
                </Botao>
              ) : null}
            </div>
          </>
        ) : g.vazio ? (
          <div className="sz-trazer-jogo__vazio">
            {novo}
            <p className="kz-nome">{g.convite}</p>
          </div>
        ) : (
          <ul className="sz-trazer-jogo__grade">
            {g.itens.map((item) => (
              <li key={item.id}>
                <Cartao gaveta={g} item={item} />
              </li>
            ))}
            {novo ? <li>{novo}</li> : null}
          </ul>
        )}
        {g.status ? (
          <p role="status" className="sz-trazer-jogo__status">
            {g.status}
          </p>
        ) : null}
      </div>
    </div>
  )
  return host ? createPortal(gaveta, host) : gaveta
}

function Cartao({ gaveta: g, item }: { gaveta: ReturnType<typeof useTrazer>; item: ItemDaGaveta }) {
  const noJogo = g.estado(item) === 'no-jogo'
  const ocupado = g.trazendo === item.id
  const nome = nomeFalado(item.nome)
  const acao = noJogo ? 'No jogo' : g.filtro === 'cenarios' ? 'Usar como cenário' : 'Trazer'
  return (
    <button
      type="button"
      className="sz-trazer-jogo__cartao"
      aria-label={`${acao}: ${nome}`}
      aria-busy={ocupado || undefined}
      disabled={g.trazendo !== null && !ocupado}
      data-no-jogo={noJogo || undefined}
      data-sz-cena-gaveta-item={item.id}
      onClick={() => void g.trazer(item)}
      {...g.segurar(item)}
    >
      <span className="sz-trazer-jogo__figura" data-cheia={g.filtro === 'cenarios' || undefined}>
        <FiguraDaGaveta item={item} />
      </span>
      <span className="sz-trazer-jogo__nome">{nome}</span>
      <span className="sz-trazer-jogo__acao">
        {noJogo ? <Desenho icone={Check} traco={3.4} /> : null}
        {ocupado ? 'Trazendo' : acao}
      </span>
    </button>
  )
}
