import { AvisoDeFalha, Botao, Lista } from '@sistemazero/ui/kids'
import { ArteDaMissao, PensaMissionPanel } from '@sistemazero/ui/pensa-mission-panel'
import { Check, Palette, Plus } from 'lucide-react'
import { useState } from 'react'
import type { PintaTaskSession } from '../core/types'

export function TaskBriefPanel({
  session,
  outputMissing,
  onRecreate,
  onRelink,
  onReturn,
  currentCreationId,
}: {
  session: PintaTaskSession
  outputMissing: boolean
  onRecreate?: () => void
  onRelink?: () => void
  onReturn?: () => void | Promise<void>
  currentCreationId: string | null
}) {
  const [binding, setBinding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <PensaMissionPanel
      key={`${session.mission.id}:${session.mission.contentRevision}`}
      session={{ ...session, onReturnToPlan: onReturn ?? session.onReturnToPlan }}
      recovery={
        outputMissing || error ? (
          <>
            {outputMissing ? (
              <div role="status" className="kz-missao__pe">
                <p className="kz-texto">
                  Este desenho não está neste aparelho. Você pode escolher outro desenho guardado ou
                  criar um novo.
                </p>
                <div className="kz-acoes">
                  <Botao papel="outro" icone={Palette} onClick={onRelink}>
                    Escolher desenho
                  </Botao>
                  <Botao papel="outro" icone={Plus} onClick={onRecreate}>
                    Criar outro desenho
                  </Botao>
                </div>
              </div>
            ) : null}
            {error ? <AvisoDeFalha>{error}</AvisoDeFalha> : null}
          </>
        ) : null
      }
    >
      {session.assetSlots.length ? (
        <Lista juntas>
          {session.assetSlots.map((slot) => {
            const deliveredId =
              session.progress.deliveries.find((delivery) => delivery.assetSlotId === slot.id)
                ?.creation.creationId ?? null
            const locked =
              binding || Boolean(session.blockedReason) || session.progress.status === 'completed'
            return (
              <ArteDaMissao
                key={slot.id}
                icone={Palette}
                nome={slot.name}
                frase={deliveredId ? 'Desenho escolhido' : slot.description}
                escolhida={Boolean(deliveredId)}
              >
                {deliveredId && deliveredId === currentCreationId ? null : (
                  <Botao
                    papel="outro"
                    icone={Check}
                    disabled={locked || !currentCreationId}
                    onClick={() => {
                      if (!currentCreationId || binding) return
                      setBinding(true)
                      setError(null)
                      void session
                        .onBindCreation({ assetSlotId: slot.id, creationId: currentCreationId })
                        .catch(() =>
                          setError('Não consegui ligar este desenho à missão. Tente de novo.'),
                        )
                        .finally(() => setBinding(false))
                    }}
                  >
                    {deliveredId ? 'Trocar pelo desenho aberto' : 'Escolher o desenho aberto'}
                    <span className="kz-so-leitor"> como {slot.name}</span>
                  </Botao>
                )}
                {!currentCreationId && !locked ? (
                  <p className="kz-apoio">Abra um desenho para escolher aqui.</p>
                ) : null}
              </ArteDaMissao>
            )
          })}
        </Lista>
      ) : null}
    </PensaMissionPanel>
  )
}
