'use client'

/**
 * CONHEÇA A AULA (11/12/2026): o cartão do bloco na aula. O Zappy convida, os passos aparecem em
 * palavras e "Começar" abre a experiência guiada (`ConhecaTour`) sobre os controles reais da
 * parte. Quem já fez este tema em alguma aula vê o cartão como feito, com "Ver de novo".
 *
 * Nunca trava a parte. Feito, o progresso do bloco guarda o próprio tema (`answers.conheca`).
 * O jeito vem da faixa de quem joga (`creatorBand` do player); sem faixa, as dicas.
 */
import { CONHECA_ROTEIROS, type ConhecaBlock, estiloConheca } from '@sistemazero/core/learning'
import { Check, Play, RotateCcw } from 'lucide-react'
import { useCallback, useState } from 'react'
import type { LessonBlockView } from '../../lib/types'
import { useLearningExecution } from '../learning-execution-context'
import { useLessonPlayer } from '../lesson-player-context'
import { ZappyStill } from '../lesson-ui/mascot'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ConhecaTour } from './conheca-tour'

export function ConhecaBlockView({
  block,
  content,
}: {
  block: LessonBlockView
  content: ConhecaBlock
}) {
  const player = useLessonPlayer()
  const execution = useLearningExecution()
  const estilo = estiloConheca(player?.creatorBand ?? null)
  const roteiro = CONHECA_ROTEIROS[content.tema]
  const salvo = execution?.progress.some(
    (p) => p.blockId === block.id && p.answers.conheca === content.tema,
  )
  const [feitoAgora, setFeitoAgora] = useState(false)
  const [aberto, setAberto] = useState(false)
  const feito = feitoAgora || salvo || block.conhecaJaFeito === true

  const concluir = useCallback(() => {
    setFeitoAgora(true)
    if (!execution || !block.blockRevision || salvo) return
    execution
      .saveProgress(block.id, {
        revision: block.blockRevision,
        answers: { conheca: content.tema },
        hintsUsed: 0,
        positionSeconds: null,
      })
      .then((progress) => execution.onProgress?.(progress))
      // Gravar é só para não repetir em outra aula: falhar não tira nada da criança.
      .catch(() => {})
  }, [execution, block.id, block.blockRevision, content.tema, salvo])
  const fechar = useCallback(() => setAberto(false), [])

  return (
    <section className="sz-conheca-bloco" data-feito={feito ? '' : undefined}>
      <div className="sz-conheca-bloco-topo">
        <ZappyStill
          expression={feito ? 'celebrating' : 'happy'}
          className="sz-conheca-bloco-zappy"
        />
        <div className="sz-conheca-bloco-texto">
          <p className="sz-conheca-bloco-titulo">{roteiro.titulo}</p>
          <p className="sz-conheca-bloco-convite">
            {feito ? `Você já conhece. ${roteiro.adesivo}!` : roteiro.convite}
          </p>
        </div>
        {estilo !== 'dicas' && (
          <ZappyOuvirButton textos={[roteiro.convite]} rotulo="Ouvir o Zappy" />
        )}
      </div>
      <ol className="sz-conheca-bloco-passos">
        {roteiro.resumo.map((item, i) => (
          <li key={item}>
            <span aria-hidden="true">{feito ? <Check className="size-4" /> : i + 1}</span>
            {item}
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="sz-conheca-bloco-comecar"
        data-de-novo={feito ? '' : undefined}
        onClick={() => setAberto(true)}
      >
        {feito ? (
          <>
            <RotateCcw aria-hidden="true" className="size-5" /> Ver de novo
          </>
        ) : (
          <>
            <Play aria-hidden="true" className="size-5" /> Começar
          </>
        )}
      </button>
      {aberto && (
        <ConhecaTour tema={content.tema} estilo={estilo} onConcluir={concluir} onFechar={fechar} />
      )}
    </section>
  )
}
