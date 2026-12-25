import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '#ui'
import { speechAvailable } from '../../core/deviceSpeech'
import { FiguraDaGaveta } from './FiguraDaGaveta'
import { nomeFalado } from './useArrumacao'
import { type CenaTrazerProps, sayFixa, useTrazer } from './useTrazer'

/**
 * A gaveta "Trazer do Pinta / do Molda" da Cena Viva na Faísca (canvas "Trazer do Pinta e do Molda:
 * janelas por faixa", 16/12/2026). Sobe de baixo do palco, por cima dele, sem a janela dos materiais
 * atrás: escura, a pergunta falada, os desenhos grandes e sem texto; um toque traz, põe em cena (ou
 * vira o cenário do começo) e a gaveta desce. A do Explorador é `TrazerExplorador.tsx`.
 *
 * Segurar um desenho diz o nome dele na voz do aparelho (foi a criança que escreveu) e não traz
 * nada. Quem põe em cena é o painel de arrumação, pelas filas de sempre (`onPlace`, `onScene`).
 */
export function CenaTrazer(props: CenaTrazerProps): JSX.Element | null {
  const g = useTrazer(props)
  const { host, onClose } = props
  const novo = (grande = false) =>
    g.abrirEditor ? (
      <button
        type="button"
        className={cn('sz-cena-gaveta__novo', grande && 'sz-cena-gaveta__novo--grande')}
        aria-label={g.novoNome}
        onClick={g.abrirEditor}
      >
        <PlusIcon />
      </button>
    ) : null
  const gaveta = (
    <div
      className={cn('sz-cena-gaveta', g.mesa && 'sz-cena-gaveta--molda')}
      data-sz-cena-gaveta={g.mesa ? 'molda' : g.filtro}
    >
      <button
        type="button"
        className="sz-cena-gaveta__fundo"
        aria-label="Fechar"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={g.painel}
        role="dialog"
        aria-label={g.titulo}
        tabIndex={-1}
        className="sz-cena-gaveta__painel"
      >
        <span aria-hidden="true" className="sz-cena-gaveta__alca" />
        <div className="sz-cena-gaveta__topo">
          {speechAvailable() ? (
            <button
              type="button"
              className="sz-cena-gaveta__ouvir"
              aria-label="Ouvir a pergunta"
              onClick={() => sayFixa(g.titulo)}
            >
              <SpeakerIcon />
            </button>
          ) : null}
          <h3 className="sz-cena-gaveta__titulo">{g.titulo}</h3>
          <button
            type="button"
            className="sz-cena-gaveta__fechar"
            aria-label="Fechar"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        {g.erro ? (
          <p role="alert" className="sz-cena-gaveta__erro">
            {g.erro}
          </p>
        ) : null}
        <div className="sz-cena-gaveta__corpo">
          {g.lista.fase === 'carregando' ? (
            <p className="sz-cena-gaveta__aviso" role="status">
              …
            </p>
          ) : g.lista.fase === 'erro' ? (
            <div className="sz-cena-gaveta__aviso">
              <p role="alert">{g.fraseDoErro}</p>
              {g.lista.modulo ? (
                g.precisaGuardar ? (
                  <p>Guarde o jogo antes de atualizar a página.</p>
                ) : (
                  <button
                    type="button"
                    className="sz-cena-gaveta__tentar"
                    onClick={() => window.location.reload()}
                  >
                    Atualizar a página
                  </button>
                )
              ) : null}
              <button type="button" className="sz-cena-gaveta__tentar" onClick={g.recarregar}>
                Tentar de novo
              </button>
            </div>
          ) : g.vazio ? (
            <div className="sz-cena-gaveta__vazio">
              {novo(true)}
              <p>{g.convite}</p>
            </div>
          ) : (
            <ul className="sz-cena-gaveta__grade">
              {g.itens.map((item) => {
                const noJogo = g.estado(item) === 'no-jogo'
                const ocupado = g.trazendo === item.id
                return (
                  <li key={item.id} className="sz-cena-gaveta__item">
                    <button
                      type="button"
                      className={cn(
                        'sz-cena-gaveta__cartao',
                        noJogo && 'is-no-jogo',
                        ocupado && 'is-trazendo',
                      )}
                      aria-label={nomeFalado(item.nome)}
                      aria-busy={ocupado || undefined}
                      disabled={g.trazendo !== null && !ocupado}
                      data-sz-cena-gaveta-item={item.id}
                      onClick={() => void g.trazer(item)}
                      {...g.segurar(item)}
                    >
                      <span className="sz-cena-gaveta__figura">
                        <FiguraDaGaveta item={item} />
                        {noJogo ? (
                          <span className="sz-cena-gaveta__selo" aria-hidden="true">
                            <CheckIcon />
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              })}
              {g.abrirEditor ? <li className="sz-cena-gaveta__item">{novo()}</li> : null}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
  return host ? createPortal(gaveta, host) : gaveta
}

function PlusIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CloseIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CheckIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SpeakerIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path
        d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}
