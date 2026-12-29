'use client'

import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Play,
  Undo2,
  WandSparkles,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Painel } from './aurora-painel'
import { type Blocos, ciclos, type NaveProps, nome, simular } from './aurora-simulador'

const dicas: Record<string, string> = {
  trilha:
    'Use as setas para preencher o próximo espaço. Para substituir uma seta, escolha sua posição e depois a nova direção.',
  pacotes:
    'Toque nos pacotes na ordem de leitura. Toque em um pacote colocado para devolvê-lo e preencha a vaga com outro.',
  modulos: 'Monte a sequência com os três blocos. Para retirar um deles, toque nele na sequência.',
  depurar:
    'Primeiro execute sem editar. Compare o valor do meio com os vizinhos. Depois mude uma decisão e teste de novo.',
  ajustar:
    'Execute a fase que já está montada. Altere um bloco e compare o momento em que o jogo para.',
  pagina:
    'Escolha um item em cada linha. Depois de testar, jogue aqui ou baixe sua página. Nenhum dado é enviado à internet.',
  jogo: 'O teste joga pela pista de cima. Depois que as regras funcionarem, você poderá mudar de pista a cada jogada.',
}
/** Cenas em que o quadro é a mensagem recebida: ele aparece dentro do painel, não no alto. */
const EM_CONVERSA: ReadonlySet<string> = new Set(['forum', 'ajuda', 'sinal'])
const resultadoPrevisto: Record<string, string> = {
  contrato: 'Com carga 3, o veículo parte. O limite inclui 3.',
  ciclo: 'Duas casas tinham pedras e a garra coletou as duas.',
  contar: 'O contador terminou em 2. A leitura 4 também entrou.',
  depurar: 'O programa inicial ignorava o 4. Após a correção, ele conta 4 e 5.',
  dobro: 'Quatro painéis produziram 8 unidades.',
  custo: 'Após 3 trechos, sobraram 3 unidades.',
  vetor: 'Dois veículos receberam carga. Compare a primeira e a última ficha.',
  reuso: 'Foram 5 viagens, duas ao sul e três ao norte.',
  grau: 'D ainda recebe mensagens de A pelo caminho A → C → D.',
  protocolo: 'Chegaram 2 números diferentes. O 3 repetido só conta uma vez.',
  compactar: 'As três sequências restauraram 8 pixels.',
  medir: 'Os três períodos de luz renderam 6 unidades.',
  ajustar: 'A fase inicial parava em 2. Agora, tente pegar 3 estrelas.',
}
export function AulaIvComputacao({
  config: c,
  play,
  onPlay,
  onDecide,
  marks,
  disabled,
}: NaveProps) {
  const quadro = useRef<HTMLDivElement>(null)
  const p = play.passos
  const fim = marks.has('concluida')
  const erro = Number([...marks].find((x) => x.startsWith('passo-'))?.slice(6) ?? -1)
  const [n, marcar] = useState(0)
  const [fase, ensinar] = useState(0)
  const demo = fase > 0
  const [aberta, abrir] = useState(false)
  const [antes, lembrar] = useState<Blocos | null>(null)
  const [hist, historico] = useState<readonly Blocos[]>([])
  const [pos, apontar] = useState(-1)
  const seta = c.cena === 'trilha'
  const fila = seta || c.cena === 'pacotes' || c.cena === 'modulos'
  const ativo = pos !== -1 ? pos : p.indexOf(-1)
  const pronto = !p.includes(-1)
  const trava = !!n || disabled || fim || demo
  const total = ciclos(c, p)
  const conferido = erro !== -1 || fim || !!(disabled && pronto)
  function salvar(novo: Blocos) {
    if (trava || novo.join() === p.join()) return
    historico((h) => [...h.slice(-15), p])
    onPlay({ ...play, passos: novo })
  }
  function escolher(i: number, valor: number) {
    const novo = [...p]
    novo[i] = valor
    salvar(novo)
    apontar(-1)
  }
  const conferir = useRef(() => {})
  conferir.current = () => {
    lembrar(p)
    ;(onDecide ?? onPlay)(play)
  }
  useEffect(() => {
    if (!n) return
    const t = setTimeout(() => {
      if (n >= total) {
        marcar(0)
        conferir.current()
      } else marcar(n + 1)
    }, 420)
    return () => clearTimeout(t)
  }, [n, total])
  const visual = [...p]
  // O exemplo da cena (config.exemplo) mostra o gesto sem passar por uma escolha aceita: primeiro o
  // bloco do começo, depois o plano inteiro rodando. O manifesto antigo, sem ele, cai no exemplo
  // montado a partir do plano da criança.
  if (demo && c.exemplo) {
    for (const [i, v] of c.exemplo.entries()) if (fase >= 2 || i === 0) visual[i] = v
  } else if (demo) {
    const slot = fila ? Math.max(0, ativo) : 0
    if (fila && !seta) {
      const disponivel = c.grupos[0]!.opcoes.findIndex((_, i) => !p.includes(i))
      if (disponivel < 0) {
        const outro = (slot + 1) % p.length
        visual[slot] = p[outro]!
        visual[outro] = p[slot]!
      } else visual[slot] = disponivel
    } else visual[slot] = p[slot] === 0 ? 1 : 0
    if (fase >= 2) {
      for (const [i, v] of visual.entries())
        if (v === -1)
          visual[i] =
            fila && !seta ? c.grupos[i]!.opcoes.findIndex((_, k) => !visual.includes(k)) : 0
    }
  }
  const duracao = ciclos(c, visual)
  useEffect(() => {
    if (!fase) return
    const timer = setTimeout(
      () => ensinar(fase > duracao ? 0 : fase + 1),
      fase === 1 ? 850 : fase > duracao ? 1450 : 520,
    )
    return () => clearTimeout(timer)
  }, [fase, duracao])
  const executando = n > 0 || fase > 1
  useEffect(() => {
    const el = quadro.current
    if (!el) return
    if (executando || demo) {
      el.querySelector(executando ? '.au-visor' : '.au-montar, .au-blocos > div')?.scrollIntoView?.(
        { block: 'nearest' },
      )
    } else if (erro >= 0 || fim)
      el.closest('.fg-stage')?.querySelector('.fg-balloon')?.scrollIntoView?.({ block: 'nearest' })
  }, [executando, demo, erro, fim])
  const q = {
    config: c,
    p: visual,
    passo: demo ? fase - 1 : n || (conferido ? total : 0),
    fim,
    erro: n || demo ? -1 : erro,
  }
  const editando = antes && antes.join() !== p.join()
  const texto = demo
    ? 'Exemplo temporário. Sua montagem volta em instantes.'
    : n
      ? 'Executando • ' + n + ' de ' + total
      : erro !== -1
        ? 'Confira a parte marcada • ' + c.grupos[erro]?.nome
        : editando
          ? 'Você fez uma mudança. Execute outra vez.'
          : pronto
            ? 'Tudo pronto para o teste.'
            : fila
              ? 'Monte a sequência.'
              : 'Escolha um bloco em cada linha.'
  return (
    <div ref={quadro} className="au" data-cena={c.cena}>
      {/* O título é o do clipe do vídeo (a comparação que a Helena fez); na tela, o que conta é o
          quadro, que diz a situação do jogo. O título fica para o leitor de tela. Na conversa
          (fórum, ajuda, sinal) o quadro é a mensagem e fica no painel. */}
      <div className="au-topo">
        <strong className="au-titulo">{c.titulo}</strong>
        {!EM_CONVERSA.has(c.cena) && <p className="au-quadro">{c.quadro}</p>}
        {!fim && (
          <button
            type="button"
            disabled={trava}
            aria-expanded={aberta}
            onClick={() => abrir(!aberta)}
          >
            <CircleHelp />
            {aberta ? 'Fechar ajuda' : 'Como fazer'}
          </button>
        )}
      </div>
      {aberta && !fim && (
        <div className="au-ajuda">
          <span>
            {dicas[c.cena] ??
              'Escolha um bloco por linha. Troque uma escolha para testar outra ideia. Em seguida compare o resultado com o anterior.'}{' '}
            O exemplo mostra o gesto e o que acontece, sem dizer qual escolha está certa.
          </span>
          <button disabled={trava && !demo} type="button" onClick={() => ensinar(demo ? 0 : 1)}>
            <WandSparkles />
            {demo ? 'Parar exemplo' : 'Ver exemplo'}
          </button>
        </div>
      )}
      {/* Com largura (tablet deitado, computador), a previsão e o painel ficam de um lado e os
          blocos, o retorno e o Testar do outro: a pergunta, o jogo e os controles cabem sem rolar.
          Estreito, as caixas somem do layout e a ordem é a de antes. */}
      <div className="au-corpo">
        <div className="au-mesa">
          {c.previsao && (!fim || play.palpite >= 0) && (
            <details className="au-prever" key={fim ? 'fim' : 'antes'} open={fim || undefined}>
              <summary>
                <ChevronDown />
                {play.palpite === -1
                  ? 'Fazer uma previsão • opcional'
                  : 'Minha previsão • ' + c.previsao.opcoes[play.palpite]}
              </summary>
              <b>{c.previsao.nome}</b>
              {!fim ? (
                <div>
                  {c.previsao.opcoes.map((s, i) => (
                    <button
                      type="button"
                      key={s}
                      aria-pressed={play.palpite === i}
                      disabled={trava || conferido}
                      onClick={() => onPlay({ ...play, palpite: play.palpite === i ? -1 : i })}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : (
                <p>{resultadoPrevisto[c.cena]} Sua previsão não vale nota.</p>
              )}
            </details>
          )}
          <Painel q={q} exemplo={fase > 1} />
        </div>
        <div className="au-lado">
          {!fim ? (
            <>
              {fila ? (
                <div className="au-montar">
                  <div className="au-fila">
                    {visual.map((v, i) => (
                      <button
                        type="button"
                        data-slot={i}
                        data-erro={q.erro === i}
                        data-executar={q.passo === i + 1}
                        aria-pressed={ativo === i}
                        disabled={trava}
                        key={c.grupos[i]!.nome}
                        aria-label={
                          c.grupos[i]!.nome +
                          ' • ' +
                          (v === -1 ? 'vazio' : nome(c, visual, i)) +
                          (v === -1 || seta ? ' • selecionar' : ' • retirar')
                        }
                        onClick={() => {
                          if (!seta && p[i] !== -1) escolher(i, -1)
                          else apontar(pos === i ? -1 : i)
                        }}
                      >
                        <small>{i + 1}</small>
                        {v === -1 ? '…' : seta ? (v === 0 ? '→' : '↑') : nome(c, visual, i)}
                        {!seta && v !== -1 && <X />}
                      </button>
                    ))}
                  </div>
                  <div className="au-pecas">
                    {c.grupos[0]!.opcoes.map((t, i) => (
                      <button
                        key={t}
                        type="button"
                        data-peca={i}
                        disabled={trava || (!seta && visual.includes(i)) || ativo === -1}
                        onClick={() => escolher(ativo, i)}
                      >
                        {seta && (i === 0 ? '→ ' : '↑ ')}
                        {t}
                      </button>
                    ))}
                  </div>
                  {seta && pronto && <small>Para editar, escolha uma das quatro posições.</small>}
                </div>
              ) : (
                <div className="au-blocos">
                  {c.grupos.map((g, i) => (
                    <div
                      role="group"
                      key={g.nome}
                      aria-label={g.nome}
                      data-erro={q.erro === i}
                      data-executar={n === i + 1 && total === p.length}
                    >
                      <b>{g.nome}</b>
                      <div>
                        {g.opcoes.map((s, k) => (
                          <button
                            type="button"
                            key={s}
                            disabled={trava}
                            data-grupo={i}
                            data-op={k}
                            aria-pressed={visual[i] === k}
                            onClick={() => escolher(i, k)}
                          >
                            {visual[i] === k && <Check />}
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <span role="status" className="au-status">
                {texto}
              </span>
              {antes && editando && !demo && (
                <details className="au-comparar">
                  <summary>Comparar com o teste anterior</summary>
                  <p>{simular(c, antes, ciclos(c, antes))}</p>
                  {p.map((v, i) =>
                    v === antes[i] ? null : (
                      <div key={c.grupos[i]!.nome}>
                        <b>{c.grupos[i]!.nome}</b> {nome(c, antes, i)} <ArrowRight />
                        {nome(c, p, i)}
                      </div>
                    ),
                  )}
                </details>
              )}
              <div className="au-acoes">
                <button
                  type="button"
                  disabled={trava || !hist.length}
                  onClick={() => {
                    const ant = hist.at(-1)
                    if (!ant) return
                    historico((h) => h.slice(0, -1))
                    apontar(-1)
                    onPlay({ ...play, passos: ant })
                  }}
                >
                  <Undo2 />
                  Desfazer
                </button>
                <button
                  type="button"
                  className="au-testar"
                  disabled={!pronto || trava}
                  onClick={() => {
                    abrir(false)
                    apontar(-1)
                    marcar(1)
                  }}
                >
                  <Play />
                  {n
                    ? 'Executando…'
                    : c.cena === 'pagina'
                      ? 'Criar página'
                      : c.cena === 'publicar'
                        ? 'Simular publicação'
                        : 'Testar'}
                </button>
              </div>
            </>
          ) : (
            <div className="au-resumo">
              {p.map((_, i) => (
                <span key={c.grupos[i]!.nome}>
                  <Check />
                  {nome(c, p, i)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
