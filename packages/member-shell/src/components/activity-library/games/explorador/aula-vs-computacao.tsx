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
import { PainelPulso } from './pulso-painel'
import {
  emFila,
  nomeBloco,
  type Plano,
  type PropsPulso,
  partida,
  quadrosDoExemplo,
  simularPulso,
} from './pulso-simulador'

const conclusoes: Record<string, string> = {
  limiar: 'Só A está abaixo de 30%. B é igual ao limite.',
  custos: 'Com 32 itens em ordem, a última posição exige 6 consultas binárias.',
  gerador: 'Três pares de comandos geram 6 instruções.',
  tanque: 'Sem uma das reposições, sobram 5 L.',
  carga: 'O pico de 8 MB supera a capacidade original em 2 MB.',
  consulta:
    'Com um zero no lugar do vazio, a soma de 60 seria dividida por três. A média cairia para 20%.',
  balanco: 'Com B em 30%, só A recebe água e sobram 6 L.',
}

export function AulaVsComputacao({
  config: c,
  play,
  onPlay,
  onDecide,
  marks,
  disabled,
}: PropsPulso) {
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
  // antes do teste: ele mostra o gesto sem dizer qual escolha passa (pulso-simulador.ts).
  const exemplo = demo && c.exemplo ? c.exemplo : p
  const visual = demo ? exemplo.map((v, i) => (i < passo ? v : -1)) : p
  const quadros = demo ? quadrosDoExemplo(c) : simularPulso(c, exemplo)
  const montagem = demo ? quadros.length : 0
  const total = quadros.length
  const n = ocupado ? passo : fim || erro >= 0 ? total : 0
  const atual = n > 0 ? quadros[n - 1]! : partida(c, visual)
  const antes = [ultima, anterior].find((item) => item && item.join() !== p.join())
  const finalAnterior = antes ? simularPulso(c, antes).at(-1) : null
  const foco = useRef(false)
  const emExecucao = useRef(false)
  useEffect(() => {
    if (ocupado && !emExecucao.current)
      ref.current
        ?.querySelector<HTMLButtonElement>('.ea-play button')
        ?.focus({ preventScroll: true })
    emExecucao.current = ocupado
  }, [ocupado])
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
      passo === total ? (demo ? 2600 : 880) : demo ? 1150 : total > 10 ? 380 : 790,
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
      ? 'Revise • ' + c.grupos[erro]!.nome
      : completo
        ? 'Pronto para testar'
        : fila
          ? 'Toque em uma peça para preencher a próxima vaga.'
          : 'Escolha uma opção por linha.'
  return (
    <div className="ea pv" ref={ref} data-cena={c.cena}>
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
                  : 'Minha previsão • ' + c.previsao.opcoes[play.palpite]}
              </summary>
              <p>{c.previsao.nome}</p>
              {fim ? (
                <p>{conclusoes[c.cena]} A previsão não vale nota.</p>
              ) : (
                <div>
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
          <PainelPulso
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
              <button
                type="button"
                disabled={passo <= 1}
                onClick={() => {
                  pausar(true)
                  avancar(passo - 1)
                }}
              >
                <Undo2 />
                Voltar passo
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
                          (v < 0 ? ' vazia' : ' • remover ' + nomeBloco(c, visual, i))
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
                      {c.cena === 'painel' ? 'Criar painel' : 'Testar'}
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
              {!ocupado && c.cena !== 'painel' && (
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
            <b>Antes • </b>
            {finalAnterior.texto} {finalAnterior.nota}
          </p>
          {(fim || erro >= 0) && (
            <p>
              <b>Agora • </b>
              {atual.texto} {atual.nota}
            </p>
          )}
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
