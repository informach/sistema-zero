'use client'

import { SCHOOL_WALL_TEXTS } from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Spinner } from '@sistemazero/ui/spinner'
import { useState } from 'react'
import type { LessonDraftCoordinator } from '../../lib/lesson-draft-cloud'
import type { SchoolWallPlayerAdapter } from '../lesson-player-context'

/**
 * C4 (tablet da escola): "Mandar para o mural da escola" no bloco do Estúdio com vitrine. Antes de
 * mandar, o rascunho do bloco sobe e é confirmado na nuvem do crachá (`withSavedDrafts`): o que vai
 * para a professora é sempre a última versão guardada. O servidor confere de novo a revisão e a
 * impressão; nada aparece no mural antes de a professora aprovar. Revisão do C4: depois de mandar,
 * o botão fica como "Mandar de novo" (o jogo que mudou volta pela aula, como o mural diz); a mesma
 * versão mandada de novo não cria outro envio. D2: o Clássico, o Python e o Pro vão com a mesma régua.
 */
export function SchoolWallSend(props: {
  lessonId: string
  blockId: string
  wall: SchoolWallPlayerAdapter
  drafts: LessonDraftCoordinator | null
  /**
   * D2: o jogo não vai ao mural (hoje, o bloco com a extensão em construção, o Multiplayer
   * escondido): a frase no lugar do botão. O BFF recusa de novo, pelos bytes.
   */
  refusal?: string
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'refused'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  if (props.refusal) return <p className="px-3 text-sm text-muted-foreground">{props.refusal}</p>
  async function send() {
    setState('sending')
    setMessage(null)
    try {
      const run = () => props.wall.submit({ lessonId: props.lessonId, blockId: props.blockId })
      const result = props.drafts
        ? await props.drafts.withSavedDrafts(props.lessonId, run, { confirm: [props.blockId] })
        : await run()
      setState(result.ok ? 'sent' : 'refused')
      setMessage(result.message)
    } catch {
      // O rascunho não chegou à nuvem: o jogo continua neste tablet, e nada foi mandado.
      setState('refused')
      setMessage(SCHOOL_WALL_TEXTS.sendSaveFirst)
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 px-3" data-testid="school-wall-send">
      <Button type="button" variant="outline" onClick={send} disabled={state === 'sending'}>
        {state === 'sending' ? <Spinner /> : null}
        {state === 'sending'
          ? SCHOOL_WALL_TEXTS.sending
          : state === 'sent'
            ? SCHOOL_WALL_TEXTS.sendAgain
            : SCHOOL_WALL_TEXTS.send}
      </Button>
      {message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}
    </div>
  )
}
