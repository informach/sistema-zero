'use client'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useRef, useState } from 'react'
import { PRIMARY_ACTION } from '@/app/(app)/minha-familia/_components/parent-actions'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { usePilotoDaFamilia } from './piloto-da-familia'

export function RetirarDoMural({
  perfil,
  playId,
  titulo,
  aoRetirar,
}: {
  perfil: string
  playId: string
  titulo: string
  aoRetirar?: () => void
}) {
  const piloto = usePilotoDaFamilia()
  const [aberto, abrir] = useState(false)
  const [retirado, confirmar] = useState(false)
  const [erro, avisar] = useState('')
  const [salvando, salvar] = useState(false)
  const enviando = useRef(false)
  if (!piloto) return null
  if (retirado) return <p role="status">Fora do Mural. O original continua no Estúdio.</p>
  function fechar() {
    if (!enviando.current) abrir(false)
  }
  async function retirar() {
    if (enviando.current) return
    enviando.current = true
    salvar(true)
    avisar('')
    try {
      const r = await sessionFetch(
        `/api/familia/children/${encodeURIComponent(perfil)}/mural-pedidos/${encodeURIComponent(playId)}/decisao`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ decisao: 'retirar' }),
        },
      )
      if (r.status === 403) {
        avisar('Confira se você pode decidir por esta criança e se o jogo ainda está no Mural.')
        return
      }
      if (!r.ok) throw Error()
      const resposta = await r.json()
      if (resposta?.retirado !== true || resposta.playId !== playId) throw Error()
      abrir(false)
      confirmar(true)
      aoRetirar?.()
    } catch {
      avisar('Não conseguimos confirmar a retirada. Confira sua conexão e tente novamente.')
    } finally {
      enviando.current = false
      salvar(false)
    }
  }
  return (
    <>
      <button type="button" onClick={() => abrir(true)} className="sz-btn-outline">
        Retirar do Mural<span className="sr-only"> {titulo}</span>
      </button>
      {aberto ? (
        <MesaDialogo open title="Retirar do Mural?" onClose={fechar}>
          <p className="break-words">
            “{titulo}” vai sair do Mural. O link público deixará de abrir o jogo. O original fica no
            Estúdio.
          </p>
          {erro ? <p role="alert">{erro}</p> : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className="sz-btn-outline" disabled={salvando} onClick={fechar}>
              Cancelar
            </button>
            <button
              type="button"
              className={PRIMARY_ACTION}
              disabled={salvando}
              onClick={() => void retirar()}
            >
              {salvando ? 'Retirando…' : 'Confirmar retirada'}
            </button>
          </div>
        </MesaDialogo>
      ) : null}
    </>
  )
}
