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
import { PainelOficina } from './oficina-painel'
import {
  emFila,
  nomeBloco,
  type Plano,
  type PropsOficina,
  partida,
  quadrosDoExemplo,
  simularOficina,
} from './oficina-simulador'

const conclusoes: Record<string, string> = {
  arquivo: 'O PDF mantém o conteúdo que foi baixado. Para atualizar, é preciso obter outra cópia.',
  saldo: 'Depois de cancelar uma reserva, ficam três em quatro lugares. Sobra um lugar.',
  custo: 'De 4 × 4 para 8 × 8, o total sobe de 16 para 64. O custo quadruplica.',
  ocupacao: 'Sete pessoas para seis lugares deixam uma em espera.',
  gerar: 'Foram emitidas as senhas 41, 42 e 43. A próxima é 44.',
  acordo:
    'Com quatro lugares de manhã, uma das cinco pessoas fica em espera, mesmo com um lugar livre à tarde.',
}
export function AulaRlComputacao({
  config: c,
  play,
  onPlay,
  onDecide,
  marks,
  disabled,
}: PropsOficina) {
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
  // antes do teste: ele mostra o gesto sem dizer qual escolha passa (oficina-simulador.ts).
  const exemplo = demo && c.exemplo ? c.exemplo : p
  const visual = demo ? exemplo.map((v, i) => (i < passo ? v : -1)) : p
  const quadros = demo ? quadrosDoExemplo(c) : simularOficina(c, exemplo)
  const montagem = demo ? quadros.length : 0
  const total = quadros.length
  const n = ocupado ? passo : fim || erro >= 0 ? total : 0
  const atual = n > 0 ? quadros[n - 1]! : partida(c, visual)
  const antes = [ultima, anterior].find((item) => item && item.join() !== p.join())
  const finalAnterior = antes ? simularOficina(c, antes).at(-1) : null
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
      passo === total ? (demo ? 2600 : 880) : demo ? 1650 : 1050,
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
  useEffect(() => {
    if (ocupado || (erro < 0 && !fim)) return
    const el = ref.current
    const alvo =
      erro >= 0
        ? el?.querySelector<HTMLElement>(
            '[data-erro=true] button:enabled,button[data-erro=true]:enabled',
          )
        : el?.querySelector<HTMLElement>('.ea-leitura, .of-agenda input, .of-fila input')
    alvo?.focus({ preventScroll: true })
  }, [ocupado, erro, fim])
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
  // Com a primeira escolha aceita, o erro adiante é avanço: as escolhas antes dele estão certas
  // (o core confere na ordem e para na primeira recusada), e a tela mostra isso.
  const certa = (i: number) => !ocupado && erro > 0 && i < erro
  const status =
    erro > 0
      ? `O começo está certo. Revise • ${c.grupos[erro]!.nome}.`
      : erro === 0
        ? `Revise • ${c.grupos[0]!.nome}. Você pode ajustar só essa escolha.`
        : completo
          ? 'Pronto para testar'
          : fila
            ? 'Toque em uma peça para preencher a próxima vaga.'
            : 'Escolha uma opção por linha.'
  return (
    <div className="ea ofc" ref={ref} data-cena={c.cena}>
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
      {/* Mesa: com largura (tablet deitado, computador), o quadro e o painel ficam à esquerda e a
          montagem à direita, para a pergunta, o jogo e os botões caberem juntos sem rolar
          (faisca-aula-rl-computacao.css). Estreito, tudo segue numa coluna, como antes. */}
      <div className="ofc-mesa" data-projeto={fim && !ocupado && c.cena === 'agenda'}>
        <div className="ofc-palco">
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
          <PainelOficina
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
        <div className="ofc-comandos">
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
                        data-certo={certa(i)}
                        data-atual={ocupado && (passo <= montagem ? passo - 1 : atual.foco) === i}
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
                <div className="ea-blocos">
                  {c.grupos.map((g, i) => (
                    <div
                      key={g.nome}
                      role="group"
                      aria-label={g.nome}
                      data-erro={!ocupado && erro === i}
                      data-certo={certa(i)}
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
                      {c.cena === 'agenda' ? 'Montar agenda' : 'Testar'}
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
              {!ocupado && c.cena !== 'agenda' && (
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
