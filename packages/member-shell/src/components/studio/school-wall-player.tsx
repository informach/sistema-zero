'use client'

import type { EditableStudioProject } from '@sistemazero/studio'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { StudioProjectPlayer } from '@sistemazero/studio/player'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  type SchoolWallRuntimeInput,
  schoolWallRuntimeHost,
} from '../../lib/school-wall-runtime-host'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'

/**
 * C4 (Sistema Zero Escola, S03): o jogo do mural da escola. O BFF já leu os bytes da versão do
 * envio no servidor e conferiu a impressão; aqui o projeto passa de novo pela régua do host do
 * Estúdio antes de rodar. O que não passa vira `onError`. Carregue com `next/dynamic` e
 * `ssr: false`.
 *
 * D2: o mesmo player para o tablet (K5) e o Escola (P2), com o Clássico, o Python e o Pro. O
 * Clássico roda no iframe de sempre; o Python no ambiente que o BFF do mural pede ao Members para
 * esta página; o Pro no artefato isolado que o BFF compila da versão do envio (`runtime`). Sem
 * `runtime`, o Python e o Pro não rodam (nunca pelo player do JavaScript). O `send` do host precisa
 * ser estável (`useCallback`): o ambiente e o compilador são pedidos de novo quando ele muda.
 * Revisão do D2: `onError` recebe a falha do jogo, quando há uma; a tela mostra a frase do host
 * (`schoolWallRuntimeFailureText`: o prazo e a regra da extensão) ou a dela.
 */
export function SchoolWallPlayer(props: {
  project: unknown
  title: string
  className?: string
  onError(cause?: Error): void
  runtime?: SchoolWallRuntimeInput
}) {
  const { project: raw, onError, runtime } = props
  const [project, setProject] = useState<EditableStudioProject | null>(null)
  const failed = useRef(onError)
  failed.current = onError
  const withRuntime = Boolean(runtime)
  useEffect(() => {
    let alive = true
    setProject(null)
    // O documento que a régua recusa (forma torta, versão que precisa de conversão) não roda.
    prepareEditableStudioProject(raw)
      .then((prepared) => {
        if (!alive) return
        const needsRuntime = prepared?.programmingLanguage === 'python' || prepared?.kind === 'pro'
        if (prepared && (!needsRuntime || withRuntime)) setProject(prepared)
        else failed.current()
      })
      .catch(() => {
        if (alive) failed.current()
      })
    return () => {
      alive = false
    }
  }, [raw, withRuntime])
  const postId = runtime?.postId,
    userId = runtime?.userId,
    revision = runtime?.version.revision,
    contentFingerprint = runtime?.version.contentFingerprint,
    send = runtime?.send
  const host = useMemo(
    () =>
      postId && userId && revision !== undefined && contentFingerprint && send
        ? schoolWallRuntimeHost({ postId, userId, version: { revision, contentFingerprint }, send })
        : null,
    [postId, userId, revision, contentFingerprint, send],
  )
  if (!project) return <EsperaDaFaixa ferramenta="jogo" lugar="parte" />
  return (
    <StudioProjectPlayer
      project={project}
      title={props.title}
      className={props.className}
      onError={onError}
      pythonRuntimeEnvironment={host?.pythonRuntimeEnvironment}
      proBuild={host?.proBuild}
    />
  )
}
