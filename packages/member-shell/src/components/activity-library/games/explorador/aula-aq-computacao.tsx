'use client'
import {
  ArrowRight,
  Check,
  CircleHelp,
  Lightbulb,
  Pause,
  Play,
  StepForward,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PainelEstacao } from './estacao-painel'
import {
  emFila,
  nomeBloco,
  type Plano,
  type PropsEstacao,
  partida,
  quadrosDoExemplo,
  simularEstacao,
} from './estacao-simulador'

const conclusoes: Record<string, string> = {
  estoque: 'Entraram B e D. C tem três e ficou fora.',
  editar: 'B passou de 1 para 3.',
  busca: 'A regra consultou 18, 6 e 12 nessa ordem.',
  ramos: 'Os três níveis produziram 1 + 2 + 4 segmentos.',
  soma: 'A volta soma 1, 2, 3 e 4, chegando a 10.',
  grafo: 'Tanto Jardim quanto Praça levam ao Palco.',
  porta: 'Só a primeira pessoa passa.',
  evento: 'Antes da correção, outra pessoa podia passar depois do prazo.',
  paralelo: 'Os dois subtotais juntos chegam a 12 kits.',
  concorrencia: 'O saldo correto é 5 − 2 − 1, ou seja, 2 kits.',
  canal: 'Sim. O serviço autorizado lê o relatório após o transporte.',
  amostra: 'O registro descreve os dez participantes do clube.',
  bairro: 'O Centro tem o maior número absoluto, 20. A proporção é maior no Vale.',
  impacto: '100 W durante 8 horas equivalem a 800 Wh, ou 0,8 kWh.',
  resgate: 'O trajeto direto usa as 5 unidades disponíveis.',
}

export function AulaAqComputacao({
  config: c,
  play,
  onPlay,
  onDecide,
  marks,
  disabled,
}: PropsEstacao) {
  const p = play.passos
  const erro = Number([...marks].find((x) => x.startsWith('passo-'))?.slice(6) ?? -1)
  const fim = marks.has('concluida')
  const [ajuda, abrir] = useState(false)
  const [modo, iniciar] = useState<'exemplo' | 'teste' | 'rever' | null>(null)
  const [pausa, pausar] = useState(false)
  const [passo, avancar] = useState(0)
  const [ultima, guardar] = useState<Plano | null>(null)
  const [anterior, comparar] = useState<Plano | null>(null)
  const [historico, salvar] = useState<Plano[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const completo = !p.includes(-1)
  const fila = emFila(c)
  const demo = modo === 'exemplo'
  const ocupado = modo !== null
  const bloqueado = ocupado || disabled || fim
  // O exemplo é o plano da cena (config.exemplo), nunca derivado do que o estudante montou, e para
  // antes do teste: ele mostra o gesto sem dizer qual escolha passa (estacao-simulador.ts).
  const exemplo = demo && c.exemplo ? c.exemplo : p
  const visual = demo ? exemplo.map((v, i) => (i < passo ? v : -1)) : p
  const quadros = demo ? quadrosDoExemplo(c) : simularEstacao(c, exemplo)
  const montagem = demo ? quadros.length : 0
  const total = quadros.length
  const n = ocupado ? passo : fim || erro >= 0 ? total : 0
  const atual = n > 0 ? quadros[n - 1]! : partida(c, visual)
  const antes = [ultima, anterior].find((item) => item && item.join() !== p.join())
  const finalAnterior = antes ? simularEstacao(c, antes).at(-1) : null
  const foco = useRef(false)
  useEffect(() => {
    if (!ocupado && foco.current) {
      foco.current = false
      ref.current
        ?.querySelector<HTMLButtonElement>(
          '.ea-ajuda button:enabled,.ea-testar:enabled,.ea-concluido button:enabled',
        )
        ?.focus({ preventScroll: true })
    }
  }, [ocupado])
  const controle = useRef(() => {})
  controle.current = () => {
    if (!modo) return
    if (passo < total) {
      avancar(passo + 1)
      return
    }
    foco.current = modo !== 'teste'
    iniciar(null)
    pausar(false)
    avancar(0)
    if (modo === 'teste') {
      if (ultima && ultima.join() !== p.join()) comparar(ultima)
      guardar(p)
      ;(onDecide ?? onPlay)(play)
    }
  }
  useEffect(() => {
    if (!modo || pausa) return
    const t = setTimeout(
      () => controle.current(),
      passo === total ? (demo ? 2400 : 800) : demo ? 1250 : 820,
    )
    return () => clearTimeout(t)
  }, [modo, pausa, passo, total, demo])
  useEffect(() => {
    if (ocupado) ref.current?.querySelector('.ea-painel')?.scrollIntoView?.({ block: 'nearest' })
    else if (fim || erro >= 0)
      ref.current
        ?.closest('.fg-stage')
        ?.querySelector('.fg-balloon')
        ?.scrollIntoView?.({ block: 'nearest' })
  }, [ocupado, fim, erro])
  function mudar(i: number, v: number) {
    if (bloqueado || i < 0 || p[i] === v) return
    const passos = [...p]
    passos[i] = v
    salvar((h) => [...h.slice(-19), p])
    onPlay({ ...play, passos })
  }
  function rodar(tipo: typeof modo) {
    pausar(false)
    foco.current = tipo === null
    avancar(tipo ? 1 : 0)
    iniciar(tipo)
    if (tipo !== 'exemplo') abrir(false)
  }
  // Grupos de duas opções curtas ("1º movimento" • Norte, Leste) cabem numa linha na coluna dos
  // comandos; os outros ("Medição independente em turnos equivalentes") ficam com o nome em cima.
  const curtas = c.grupos.every(
    (g) =>
      g.nome.length <= 18 &&
      g.opcoes.length === 2 &&
      g.opcoes.reduce((t, o) => t + o.length, 0) <= 22,
  )
  const status =
    erro >= 0
      ? `Revise • ${c.grupos[erro]!.nome}`
      : completo
        ? 'Pronto para testar'
        : fila
          ? 'Toque em uma peça para preencher a próxima vaga.'
          : 'Escolha uma opção por linha.'
  return (
    <div className="ea" ref={ref} data-cena={c.cena}>
      <header className="ea-cab">
        <strong>{c.titulo}</strong>
        {!fim && (
          <button
            type="button"
            disabled={ocupado || disabled}
            aria-expanded={ajuda}
            onClick={() => abrir(!ajuda)}
          >
            <CircleHelp />
            {ajuda ? 'Fechar ajuda' : 'Como fazer'}
          </button>
        )}
      </header>
      {ajuda && (
        <div className="ea-ajuda">
          <p>
            {fila
              ? 'Selecione as peças na ordem desejada. Toque em uma posição ocupada para liberar a vaga.'
              : 'Combine opções. Troque uma escolha por vez e observe o efeito no painel.'}{' '}
            O exemplo mostra como escolher, sem dizer se a escolha está certa: o resultado só
            aparece no teste do seu plano. Ao final, sua montagem volta.
          </p>
          {c.exemplo && (
            <button type="button" disabled={ocupado || disabled} onClick={() => rodar('exemplo')}>
              <Play />
              Ver exemplo
            </button>
          )}
        </div>
      )}
      {/* Com largura (tablet deitado, computador), a mesa (quadro, previsão e painel) fica de um lado e
          os comandos (escolhas, Testar) do outro: pergunta, jogo e controles cabem sem rolar. Estreito,
          as duas caixas somem do layout e a ordem é a de antes. */}
      <div className="ea-corpo">
        <div className="ea-mesa">
          <p className="ea-contexto">{c.quadro}</p>
          {c.previsao && (!fim || play.palpite >= 0) && (
            <details className="ea-previsao" key={fim ? 'fim' : 'inicio'} open={fim || undefined}>
              <summary>
                <Lightbulb />
                {play.palpite < 0
                  ? 'Fazer uma previsão • opcional'
                  : `Minha previsão • ${c.previsao.opcoes[play.palpite]}`}
              </summary>
              <p>{c.previsao.nome}</p>
              {fim ? (
                <p>{conclusoes[c.cena]} A previsão não vale nota.</p>
              ) : (
                <div>
                  <button
                    type="button"
                    aria-pressed={play.palpite < 0}
                    disabled={bloqueado || erro >= 0}
                    onClick={() => onPlay({ ...play, palpite: -1 })}
                  >
                    Ainda vou descobrir
                  </button>
                  {c.previsao.opcoes.map((v, i) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={play.palpite === i}
                      disabled={bloqueado || erro >= 0}
                      onClick={() => onPlay({ ...play, palpite: play.palpite === i ? -1 : i })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </details>
          )}
          <PainelEstacao
            c={c}
            p={visual}
            q={atual}
            passo={Math.max(0, n - montagem)}
            contador={n}
            total={total}
            demo={demo}
            fim={fim && !ocupado}
            erro={!ocupado && erro >= 0}
          />
          {ocupado && (
            <div className="ea-play">
              <button type="button" onClick={() => pausar(!pausa)}>
                {pausa ? <Play /> : <Pause />}
                {pausa ? 'Continuar' : 'Pausar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  pausar(true)
                  controle.current()
                }}
              >
                <StepForward />
                {passo === total ? 'Finalizar' : 'Avançar passo'}
              </button>
              <button type="button" onClick={() => rodar(null)}>
                <X />
                {demo ? 'Parar exemplo' : 'Parar'}
              </button>
            </div>
          )}
        </div>
        <div className="ea-comandos">
          {!fim ? (
            <>
              {fila ? (
                <div className="ea-fila">
                  <div>
                    {visual.map((v, i) => (
                      <button
                        type="button"
                        key={c.grupos[i]!.nome}
                        data-slot={i}
                        disabled={bloqueado || v < 0}
                        aria-label={
                          c.grupos[i]!.nome +
                          (v < 0 ? ' vazia' : ` • remover ${nomeBloco(c, visual, i)}`)
                        }
                        data-erro={!ocupado && erro === i}
                        data-atual={
                          ocupado && (passo <= montagem ? passo : passo - montagem) === i + 1
                        }
                        onClick={() => mudar(i, -1)}
                      >
                        <small>{i + 1}º</small>
                        {nomeBloco(c, visual, i)}
                        {v >= 0 && <X />}
                      </button>
                    ))}
                  </div>
                  <div>
                    {c.grupos[0]!.opcoes.map((x, i) => (
                      <button
                        type="button"
                        data-peca={i}
                        key={x}
                        disabled={bloqueado || completo || visual.includes(i)}
                        onClick={() => mudar(p.indexOf(-1), i)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ea-blocos" data-curtas={curtas || undefined}>
                  {c.grupos.map((g, i) => (
                    <div
                      key={g.nome}
                      role="group"
                      aria-label={g.nome}
                      data-erro={!ocupado && erro === i}
                    >
                      <b>{g.nome}</b>
                      <div>
                        {g.opcoes.map((v, k) => (
                          <button
                            type="button"
                            key={v}
                            aria-pressed={visual[i] === k}
                            disabled={bloqueado}
                            data-grupo={i}
                            data-op={k}
                            onClick={() => mudar(i, k)}
                          >
                            {visual[i] === k && <Check />}
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {!ocupado && (
                <>
                  <p role="status" className="ea-status">
                    {status}
                  </p>
                  <div className="ea-acoes">
                    <button
                      type="button"
                      disabled={disabled || !historico.length}
                      onClick={() => {
                        const ant = historico.at(-1)
                        if (ant) {
                          salvar((h) => h.slice(0, -1))
                          onPlay({ ...play, passos: ant })
                        }
                      }}
                    >
                      <Undo2 />
                      Desfazer
                    </button>
                    <button
                      className="ea-testar"
                      type="button"
                      disabled={disabled || !completo}
                      onClick={() => rodar('teste')}
                    >
                      <Play />
                      {c.cena === 'projeto' ? 'Criar fase' : 'Testar'}
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="ea-concluido">
              {p.map((_, i) => (
                <span key={c.grupos[i]!.nome}>
                  <Check />
                  <span>
                    {c.grupos[i]!.nome} • {nomeBloco(c, p, i)}
                  </span>
                </span>
              ))}
              {!ocupado && c.cena !== 'projeto' && c.cena !== 'resgate' && (
                <button type="button" onClick={() => rodar('rever')}>
                  <Play />
                  Rever execução
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {antes && finalAnterior && !ocupado && (
        <details className="ea-comparar">
          <summary>Comparar com o teste anterior</summary>
          <p>
            {finalAnterior.texto} {finalAnterior.nota}
          </p>
          {p.map((v, i) =>
            antes[i] === v ? null : (
              <p key={c.grupos[i]!.nome}>
                <b>{c.grupos[i]!.nome}</b> {nomeBloco(c, antes, i)} <ArrowRight />{' '}
                <span>
                  {c.grupos[i]!.nome} • {nomeBloco(c, p, i)}
                </span>
              </p>
            ),
          )}
        </details>
      )}
    </div>
  )
}
