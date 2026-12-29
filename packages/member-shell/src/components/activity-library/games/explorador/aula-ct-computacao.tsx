'use client'

import { Check, Hand, Play, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { type Painel, PainelMata, type PropsMata } from './estacao-mata'

function duracao({ config, p }: Painel) {
  switch (config.cena) {
    case 'bits':
      return 6
    case 'viveiro':
      return (1 + p[0]!) * (1 + p[1]!)
    case 'limite':
      return p[0] === 2 ? 4 : 6
    case 'reparo':
    case 'rega':
      return p[2] === 0 ? 2 : 3
    case 'e':
    case 'ou':
    case 'cores':
    case 'filtro':
    case 'som':
    case 'grade':
    case 'telas':
    case 'rede':
      return p.length
    default:
      return 1
  }
}

const amostras: Record<string, string> = {
  grade: 'Toque numa casa para marcar. Toque outra vez para liberar.',
  ficha: 'Selecione a ficha. Depois mude apenas um campo.',
  lista: 'Use × para retirar e + para incluir. As setas movem um item por vez.',
  rede: 'Escolha uma ponte e veja a nova linha no mapa. Escolha a parada e teste o caminho.',
  viveiro:
    'O primeiro número monta as fileiras. O segundo controla o que acontece dentro de cada uma.',
  limite: 'Escolha uma regra, indique sua previsão e acompanhe as duas fileiras.',
  bits: 'Toque numa casa do meio para inverter o dígito. Ao testar, compare o desenho que chegou.',
  cores: 'Compare os pares de dígitos com a legenda. Toque em uma cor para cada casa.',
  e: 'Faça uma previsão em cada linha. Ao testar, acompanhe a porta de cada cenário.',
  ou: 'Compare dois casos sem vento. Mude apenas a luz e teste os alertas.',
  fontes: 'Escolha a inspeção e uma segunda fonte. Observe quais avisos ficaram marcados.',
  filtro: 'Inclua ou deixe de fora cada ficha. Compare o total com as fichas originais.',
  som: 'Toque em uma peça para ligar. Para trocar, retire a peça da posição ou use Desfazer.',
  reparo: 'Já há um programa montado. Teste antes de trocar uma regra.',
  cartaz: 'Mude uma opção por vez. Depois de conferir, você pode baixar sua imagem.',
  telas: 'Escolha uma frase por tela. Ao testar, veja a apresentação e use o botão para voltar.',
}
// Mostra uma única edição temporária, inclusive ao reabrir a ajuda com um plano salvo.
function exemplo({ config, p }: Painel) {
  const outro = [...p]
  switch (config.cena) {
    case 'lista':
      return p.includes(1) ? p.filter((x) => x !== 1) : [...p, 1]
    case 'bits':
      outro[0] = 1 - p[0]!
      break
    case 'som':
    case 'grade': {
      const item = p.indexOf(1)
      if (item >= 0) outro[item] = -1
      else outro[Math.max(0, p.indexOf(-1))] = 1
      break
    }
    default:
      outro[0] = p[0] === 0 ? 1 : 0
  }
  return outro
}

export function AulaCtComputacao({ config, play, onPlay, onDecide, marks, disabled }: PropsMata) {
  const p = play.passos
  const fim = marks.has('concluida')
  const erro = Number([...marks].find((m) => m.startsWith('passo-'))?.slice(6) ?? -1)
  const [historico, registrar] = useState<readonly (readonly number[])[]>([])
  const [passo, animar] = useState(0)
  const [demo, ensinar] = useState(false)
  const [ajuda, abrir] = useState(false)
  const [ultimo, guardar] = useState<readonly number[] | null>(null)
  const trava = disabled || fim || !!passo || demo
  const especial = ['grade', 'lista', 'bits', 'som'].includes(config.cena)
  const pronto = p.length === config.grupos.length && !p.includes(-1)
  function trocar(next: readonly number[]) {
    if (trava || next.join() === p.join()) return
    registrar((h) => [...h.slice(-15), p])
    onPlay({ ...play, passos: next })
  }
  const q: Painel = { config, p, trocar, trava, erro: passo ? -1 : erro, n: 0, fim }
  const total = pronto ? duracao(q) : 0
  const executado = fim || erro >= 0 || (disabled && pronto)
  q.n = passo || (executado ? total : 0)
  if (demo) {
    // O exemplo da cena (config.exemplo) mostra o gesto sem passar por uma escolha aceita; o
    // manifesto antigo, sem ele, cai no exemplo montado a partir do plano da criança.
    q.p = config.exemplo ?? exemplo(q)
    q.erro = -1
    q.n = 0
  }
  const conferir = useRef(() => {})
  conferir.current = () => {
    guardar(p)
    ;(onDecide ?? onPlay)(play)
  }
  useEffect(() => {
    if (!passo) return
    const timer = setTimeout(
      () => {
        if (passo >= total) {
          animar(0)
          conferir.current()
        } else animar(passo + 1)
      },
      config.cena === 'telas' ? 1150 : total > 5 ? 260 : total === 1 ? 350 : 485,
    )
    return () => clearTimeout(timer)
  }, [passo, total, config.cena])
  useEffect(() => {
    if (!demo) return
    const timer = setTimeout(() => ensinar(false), 2100)
    return () => clearTimeout(timer)
  }, [demo])
  const editando = ultimo && ultimo.join() !== p.join()
  const dica =
    amostras[config.cena] ??
    'Escolha uma opção em cada grupo. Para trocar, toque em outra opção. Teste e reveja a parte indicada.'
  const nome =
    config.cena === 'bits'
      ? 'Transmitir'
      : config.cena === 'telas'
        ? 'Apresentar'
        : config.cena === 'cartaz'
          ? 'Conferir cartaz'
          : 'Testar'
  return (
    <div className="mt-estacao" data-cena={config.cena}>
      {/* O título é o do clipe do vídeo (a comparação que a Helena fez); na tela, o que conta é o
          quadro, que diz a situação do jogo. O título fica para o leitor de tela. */}
      <div className="mt-topo">
        <strong className="mt-titulo">{config.titulo}</strong>
        <p className="mt-quadro">{config.quadro}</p>
        {!fim && (
          <button
            type="button"
            aria-expanded={ajuda}
            disabled={trava}
            onClick={() => abrir(!ajuda)}
          >
            <Hand />
            {ajuda ? 'Fechar ajuda' : 'Como fazer'}
          </button>
        )}
      </div>
      {ajuda && !fim && (
        <div className="mt-ajuda">
          <span>{dica} O exemplo mostra o gesto, sem dizer qual escolha está certa.</span>
          <button type="button" disabled={trava} onClick={() => ensinar(true)}>
            {demo ? 'Seu plano volta em instantes' : 'Ver exemplo'}
          </button>
        </div>
      )}
      {/* Com largura (tablet deitado, computador), o painel fica de um lado e as escolhas, o retorno
          e o Testar do outro: a pergunta, o jogo e os controles cabem sem rolar. Estreito, as duas
          caixas somem do layout e a ordem é a de antes. */}
      <div className="mt-corpo">
        <div className="mt-visor">
          <PainelMata {...q} />
        </div>
        <div className="mt-lado">
          {!especial && !fim && (
            <div className="mt-grupos">
              {config.grupos.map((g, i) => (
                <div
                  role="group"
                  key={g.nome}
                  aria-label={g.nome}
                  data-falha={q.erro === i}
                  data-vez={passo === i + 1 && total === config.grupos.length}
                >
                  <b>{g.nome}</b>
                  <div>
                    {g.opcoes.map((op, j) => (
                      <button
                        type="button"
                        data-grupo={i}
                        data-op={j}
                        key={op}
                        aria-pressed={q.p[i] === j}
                        disabled={trava}
                        onClick={() => trocar(p.map((v, k) => (i === k ? j : v)))}
                      >
                        {q.p[i] === j && <Check />}
                        {op}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {fim && !especial && (
            <div className="mt-resumo">
              {config.grupos.map((g, i) => (
                <span key={g.nome}>
                  <Check />
                  {g.opcoes[p[i]!]}
                </span>
              ))}
            </div>
          )}
          {!fim && (
            <>
              <div role="status" className="mt-retorno">
                {demo
                  ? 'Exemplo em andamento. Seu plano volta em seguida.'
                  : passo
                    ? 'Testando… ' + passo + ' de ' + total
                    : erro >= 0
                      ? 'Reveja a parte marcada. ' +
                        (especial ? '' : (config.grupos[erro]?.nome ?? ''))
                      : editando
                        ? 'Você mudou o plano. Teste e compare.'
                        : pronto
                          ? 'Confira sua ideia antes de testar.'
                          : config.cena === 'lista'
                            ? 'Ajuste a lista para três itens.'
                            : config.cena === 'grade'
                              ? 'Marque ou retire um ponto no mapa.'
                              : config.cena === 'som'
                                ? 'Ligue uma peça por vez.'
                                : 'Escolha uma opção em cada grupo.'}
              </div>
              {editando && !passo && !demo && (
                <details className="mt-anterior">
                  <summary>Comparar com meu teste anterior</summary>
                  <small>Antes → Agora</small>
                  <div>
                    {ultimo.map((v, i) => (
                      <span className="mt-par" key={config.grupos[i]!.nome}>
                        <b>{config.grupos[i]!.nome}</b>
                        {config.grupos[i]!.opcoes[v]} →{' '}
                        {config.grupos[i]!.opcoes[p[i] ?? -1] ?? '…'}
                      </span>
                    ))}
                  </div>
                </details>
              )}
              <div className="mt-comandos">
                <button
                  type="button"
                  disabled={!historico.length || trava}
                  onClick={() => {
                    const a = historico.at(-1)
                    if (!a) return
                    registrar((h) => h.slice(0, -1))
                    onPlay({ ...play, passos: a })
                  }}
                >
                  <Undo2 />
                  Desfazer
                </button>
                <button
                  type="button"
                  className="mt-testar"
                  disabled={trava || !pronto}
                  onClick={() => {
                    abrir(false)
                    animar(1)
                  }}
                >
                  <Play />
                  {nome}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
