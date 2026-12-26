'use client'

import { AvisoDeFalha, Botao, Recado } from '@sistemazero/member-shell/components/kids'
import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { usePlatformSupports } from './platform-supports'

/** Aos 25 anos: o perfil continua, e a experiência adulta é um convite que se dispensa. */
export function AgeContinuationNotice({ adultHref }: { adultHref: string | null }) {
  const { preferences, readOnly, save } = usePlatformSupports()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  if (preferences?.age25NoticeDismissed) return null
  async function dismiss() {
    setPending(true)
    try {
      await save({ age25NoticeDismissed: true })
    } catch {
      setError('Não conseguimos guardar sua escolha. Você pode continuar usando a plataforma.')
    } finally {
      setPending(false)
    }
  }
  return (
    <aside aria-label="Continuidade do seu perfil" className="mb-(--fx-vao)">
      <Recado
        titulo="Seu perfil continua aqui"
        pose="happy"
        ouvir={null}
        acoes={
          <>
            <Botao
              papel="seguir"
              icone={Check}
              disabled={readOnly}
              ocupado={pending && 'Guardando'}
              onClick={() => void dismiss()}
            >
              Continuar por aqui
            </Botao>
            {adultHref ? (
              <Botao como="a" papel="outro" icone={ArrowRight} href={adultHref}>
                Conhecer a experiência adulta
              </Botao>
            ) : null}
          </>
        }
      >
        A partir dos 25 anos, você pode conhecer a experiência adulta do Sistema Zero. Seu acesso e
        seus trabalhos neste perfil continuam disponíveis. Você decide quando conhecer outro
        percurso.
      </Recado>
      {error ? <AvisoDeFalha>{error}</AvisoDeFalha> : null}
    </aside>
  )
}
