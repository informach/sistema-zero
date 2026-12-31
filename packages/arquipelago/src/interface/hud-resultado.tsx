import { useEffect, useRef } from 'react'
import { useEstado, useJogo } from '../estado/contexto'
import { useFarol } from '../estado/farol'
import { coletaveisPegas, formatarTempo, PERCURSOS_DO_JOGO } from '../sistemas/percurso'
import { EnvioDoFantasma } from './fantasmas'
import { RecordesDaFamilia } from './visitas'
/**
 * A barra da corrida, só durante ela: o nome, o tempo (que anda fora do React), um ponto por coisa
 * para pegar e o Parar.
 */
export function Cronometro() {
  const { movimento } = useJogo()
  const corrida = useEstado((s) => s.corrida)
  const texto = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!corrida) return
    let quadro = 0
    const mostrar = () => {
      const c = movimento.corrida
      if (c && texto.current) {
        texto.current.textContent = formatarTempo(c.tempoMs)
      }
      quadro = requestAnimationFrame(mostrar)
    }
    mostrar()
    return () => cancelAnimationFrame(quadro)
  }, [corrida, movimento])
  if (!corrida) return null
  const config = PERCURSOS_DO_JOGO[corrida.percurso]
  return (
    <div className="arq-cronometro arq-vidro" role="timer" aria-label={config.nome}>
      <span className="arq-cronometro-tempo">
        <small>{config.nome}</small>
        <span ref={texto}>0:00,0</span>
      </span>
      <span className="arq-cronometro-pegas" title={coletaveisPegas(config)}>
        <span className="arq-cronometro-pontos" aria-hidden="true">
          {Array.from({ length: corrida.totalDeVagalumes }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: um ponto por coisa, em ordem.
            <i key={i} className={i < corrida.vagalumes ? 'pego' : undefined} />
          ))}
        </span>
        <small>{`${config.coletavel.Varios} ${corrida.vagalumes} de ${corrida.totalDeVagalumes}`}</small>
      </span>
      <button
        type="button"
        className="arq-botao leve"
        onClick={() => {
          movimento.pedidoDoPercurso = { acao: 'parar', percurso: corrida.percurso }
        }}
      >
        Parar
      </button>
    </div>
  )
}

/** A tela curta do fim do percurso: estrelas, tempo, melhor tempo e correr de novo. */
export function Resultado() {
  const { loja, movimento, plataforma } = useJogo()
  const r = useEstado((s) => s.resultado)
  // Antes do `return` sem resultado: os hooks rodam sempre na mesma ordem.
  const entrarNaSala = useFarol(loja, (f) => f.entrar)
  const continuar = useRef<HTMLButtonElement>(null)
  const entrar = useRef<HTMLButtonElement>(null)
  // No alto da subida por fora, o passo seguinte é a sala do alto: o foco vai para ele (N4).
  useEffect(() => {
    if (r) (entrar.current ?? continuar.current)?.focus()
  }, [r])
  if (!r) return null
  const config = PERCURSOS_DO_JOGO[r.percurso]
  const salaAFrente = r.percurso === 'farol-subida' && r.estrelas.chegada && entrarNaSala
  const estrelas = [
    { ganhou: r.estrelas.chegada, texto: 'Chegou ao fim' },
    {
      ganhou: r.estrelas.tempo,
      texto: `Em até ${Math.round(config.tempoAlvoMs / 1000)} segundos`,
    },
    {
      ganhou: r.estrelas.vagalumes,
      texto: `Achou ${config.escondido}`,
    },
  ]
  const fechar = () => loja.getState().mostrarResultado(null)
  return (
    <div className="arq-sobre">
      <div
        className="arq-resultado arq-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="arq-resultado-titulo"
        onKeyDown={(e) => {
          // Fechar o resultado não abre o menu (o Esc do menu escuta a janela).
          if (e.key === 'Escape') {
            e.stopPropagation()
            fechar()
          }
        }}
      >
        <h2 id="arq-resultado-titulo">{config.nome}</h2>
        <ul className="arq-estrelas">
          {estrelas.map((e, i) => (
            <li
              key={e.texto}
              className={e.ganhou ? 'ganhou' : ''}
              style={{ animationDelay: `${i * 0.18}s` }}
            >
              <span aria-hidden="true">{e.ganhou ? '★' : '☆'}</span>
              <small>{e.texto}</small>
              <span className="arq-sr">{e.ganhou ? 'estrela ganha' : 'estrela que falta'}</span>
            </li>
          ))}
        </ul>
        <dl className="arq-tempos">
          <div>
            <dt>Tempo</dt>
            <dd>{formatarTempo(r.tempoMs)}</dd>
          </div>
          <div>
            <dt>Melhor tempo</dt>
            <dd>
              {formatarTempo(r.melhor.melhorTempoMs)}
              {r.recorde ? <b className="arq-recorde">Recorde novo</b> : null}
            </dd>
          </div>
          <div>
            <dt>{config.coletavel.Varios}</dt>
            <dd>
              {r.vagalumes} de {r.totalDeVagalumes}
            </dd>
          </div>
        </dl>
        {/* Família e irmãos são do Kids: a comunidade adulta não lê `/irmaos`. */}
        {plataforma.publico === 'kids' ? <RecordesDaFamilia percurso={r.percurso} /> : null}
        <EnvioDoFantasma />
        <div className="arq-menu-acoes">
          {/* No alto da subida por fora, o caminho segue para a sala do Farol (N4). */}
          {salaAFrente ? (
            <button
              ref={entrar}
              type="button"
              className="arq-botao"
              onClick={() => {
                fechar()
                entrarNaSala()
              }}
            >
              Entrar na sala do alto
            </button>
          ) : null}
          <button
            type="button"
            className={salaAFrente ? 'arq-botao leve' : 'arq-botao'}
            onClick={() => {
              movimento.pedidoDoPercurso = { acao: 'recomecar', percurso: r.percurso }
            }}
          >
            Correr de novo
          </button>
          <button ref={continuar} type="button" className="arq-botao leve" onClick={fechar}>
            Continuar
          </button>
        </div>
      </div>
    </div>
  )
}
