import zappyNoQuarto from '../assets/abertura/zappy.webp'
import type { EstadoDosPassos } from '../estado/primeiros-passos'
import { carimbosDoFim, type Entrada, type Passo } from '../sistemas/primeiros-passos'

/** O rosto do Zappy no cartão: o recorte do próprio modelo, da última cena da abertura. */
export const ROSTO_DO_ZAPPY = new URL(zappyNoQuarto, import.meta.url).href
/** Tira o foco do botão clicado: com ele focado, o teclado não anda (`controles/controle.ts`). */
export const soltarFoco = (e: { currentTarget: HTMLElement }) => e.currentTarget.blur()

function LinhaDaTarefa({
  tarefa,
  entrada,
}: {
  tarefa: NonNullable<Passo['tarefa']>
  entrada: Entrada
}) {
  const teclas = tarefa.teclas?.[entrada] ?? []
  const extra = tarefa.extra?.[entrada]
  return (
    <div className="arq-guia-tarefa">
      {teclas.map((t) => (
        <kbd key={t}>{t}</kbd>
      ))}
      {extra ? <span className="arq-guia-extra">{extra}</span> : null}
      <b>{tarefa.rotulo}</b>
    </div>
  )
}

/**
 * O cartão do Zappy dos primeiros passos e das dicas: o rosto, quem fala, os capítulos (ou a
 * etiqueta "Primeira vez"), a fala, a tarefa e o X. Não toma o foco: com o foco num botão, o
 * Espaço apertaria o botão e o teclado não andaria.
 */
export function CartaoDoZappy({
  tipo,
  capitulo,
  texto,
  recado,
  fase,
  tarefa,
  entrada,
  escolha,
  aoFechar,
  rodape,
  noMenu,
}: {
  tipo: 'passos' | 'dica'
  capitulo?: number
  texto: string
  recado: string | null
  fase: EstadoDosPassos['fase']
  tarefa?: Passo['tarefa']
  entrada: Entrada
  escolha?: (obra: 'agora' | 'depois') => void
  aoFechar: () => void
  rodape: React.ReactNode
  noMenu?: boolean
}) {
  return (
    <section
      className={`arq-guia ${tipo}${noMenu ? ' no-menu' : ''}`}
      aria-label={tipo === 'passos' ? 'Primeiros passos com o Zappy' : 'Dica do Zappy'}
    >
      {recado ? (
        <p className="arq-guia-recado" role="status">
          {recado}
        </p>
      ) : null}
      <div className="arq-guia-topo">
        <span className="arq-guia-rosto" aria-hidden="true">
          <img src={ROSTO_DO_ZAPPY} alt="" draggable={false} />
        </span>
        <div className="arq-guia-meio">
          <div className="arq-guia-quem">
            <b>Zappy</b>
            {tipo === 'passos' && capitulo ? (
              <span
                className="arq-guia-capitulos"
                role="img"
                aria-label={`Capítulo ${capitulo} de 6`}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <i
                    key={n}
                    className={n < capitulo ? 'feito' : n === capitulo ? 'agora' : undefined}
                  />
                ))}
              </span>
            ) : tipo === 'dica' ? (
              <span className="arq-guia-selo">Primeira vez</span>
            ) : null}
          </div>
          <p className="arq-guia-fala" aria-live="polite">
            {texto}
          </p>
        </div>
        <button
          type="button"
          className="arq-guia-x"
          aria-label="Fechar a fala do Zappy"
          onClick={(e) => {
            soltarFoco(e)
            aoFechar()
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M2 2l10 10M12 2L2 12"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      {fase === 'isso' ? (
        <p className="arq-guia-isso">Isso. Feito.</p>
      ) : fase === 'lembrete' ? (
        <p className="arq-guia-isso lembrete">Você já fez isso.</p>
      ) : escolha ? (
        <div className="arq-guia-botoes">
          <button
            type="button"
            className="arq-botao"
            onClick={(e) => {
              soltarFoco(e)
              escolha('agora')
            }}
          >
            Fazer agora
          </button>
          <button
            type="button"
            className="arq-botao leve"
            onClick={(e) => {
              soltarFoco(e)
              escolha('depois')
            }}
          >
            Depois
          </button>
        </div>
      ) : tarefa ? (
        <LinhaDaTarefa tarefa={tarefa} entrada={entrada} />
      ) : null}
      {rodape}
    </section>
  )
}

/** O cartão do fim, por cima do jogo parado: o que a criança já sabe. Fecha com o X da fala. */
export function ResumoDosPassos({ geladeiraPosta }: { geladeiraPosta: boolean }) {
  return (
    <div
      className="arq-passos-fim"
      role="dialog"
      aria-modal="false"
      aria-labelledby="arq-passos-fim"
    >
      <div className="arq-passos-fim-cartao">
        <span className="arq-guia-rosto grande" aria-hidden="true">
          <img src={ROSTO_DO_ZAPPY} alt="" draggable={false} />
        </span>
        <small>Primeiros passos</small>
        <h2 id="arq-passos-fim">O que você já sabe</h2>
        <ul>
          {carimbosDoFim(geladeiraPosta).map((c) => (
            <li key={c}>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M4 10.5l4 4 8-9"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {c}
            </li>
          ))}
        </ul>
        <p>
          Daqui para frente, o Agora mostra o que dá para fazer: a fome, a horta, o desafio de hoje.
        </p>
      </div>
    </div>
  )
}

/** Rostinho do Zappy em linha (o mesmo recorte do cartão). */
export function RostoDoZappy() {
  return (
    <span className="arq-guia-rosto mini" aria-hidden="true">
      <img src={ROSTO_DO_ZAPPY} alt="" draggable={false} />
    </span>
  )
}
