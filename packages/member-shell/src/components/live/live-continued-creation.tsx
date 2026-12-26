'use client'
import type { LiveWorkspaceView } from '@sistemazero/core/live'
import { TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { liveRequest, resolveLiveDeviceId } from '../../lib/live/client'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import { Lembrete, Recado } from '../kids'
import { DeNovo } from './de-novo'
import { LiveContinuedWorkspace } from './live-workspace'

/** O projeto da oficina depois do encontro, no Kids: o Estúdio continua no mesmo projeto. */
export function LiveContinuedCreation({ workspaceId }: { workspaceId: string }) {
  const [workspace, setWorkspace] = useState<LiveWorkspaceView | null>(null)
  const [deviceId, setDeviceId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    void resolveLiveDeviceId().then(setDeviceId)
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry deliberately reloads the saved workspace.
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<LiveWorkspaceView>(
      `/api/live/workspaces/${workspaceId}`,
      undefined,
      'GET',
      controller.signal,
    )
      .then((next) => {
        setWorkspace(next)
        setError(null)
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message)
      })
    return () => controller.abort()
  }, [workspaceId, retry])
  const deNovo = <DeNovo onClick={() => setRetry((value) => value + 1)} />
  if (error && !workspace)
    return (
      <Recado
        falha
        titulo="Seu projeto não abriu agora"
        ouvir={['Seu projeto não abriu agora.', 'Ele continua guardado.']}
        acoes={deNovo}
      >
        {error}
      </Recado>
    )
  return (
    <>
      {error ? (
        <Lembrete icone={TriangleAlert} urgente acoes={deNovo}>
          {error}
        </Lembrete>
      ) : null}
      {workspace && deviceId ? (
        <LiveContinuedWorkspace workspace={workspace} deviceId={deviceId} onError={setError} />
      ) : (
        <EsperaDaFaixa ferramenta="estudio" lugar="parte" frase="Abrindo a sua criação" />
      )}
    </>
  )
}
