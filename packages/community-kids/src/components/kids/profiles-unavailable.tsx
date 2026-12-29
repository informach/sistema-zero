'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { DoorOpen } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { endRenovationVisits } from '@/lib/platform-renovation-visit'
import { PortaDoKids, RecadoDaPorta } from './entrada/porta'

/** Encerra a sessão da conta e volta à entrada. */
function SairDaConta() {
  const [saindo, setSaindo] = useState(false)
  async function sair() {
    setSaindo(true)
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error(`logout failed with ${response.status}`)
      endRenovationVisits()
      window.location.replace('/login')
    } catch {
      toast.error('Não foi possível sair agora. Verifique a conexão e tente novamente.')
      setSaindo(false)
    }
  }
  return (
    <Botao papel="outro" icone={DoorOpen} ocupado={saindo && 'Saindo…'} onClick={() => void sair()}>
      Sair
    </Botao>
  )
}

/**
 * A lista de perfis não pôde ser carregada. É diferente de uma conta sem perfis: orientar a criação
 * aqui poderia gerar duplicatas quando o serviço se recuperasse.
 */
export function ProfilesUnavailable() {
  const router = useRouter()
  return (
    <PortaDoKids>
      <RecadoDaPorta
        titulo="Não foi possível carregar os perfis"
        ouvir={null}
        acoes={
          <>
            <Botao papel="denovo" onClick={() => router.refresh()}>
              Tentar de novo
            </Botao>
            <SairDaConta />
          </>
        }
      >
        <p className="kz-texto">
          Pode ser uma instabilidade momentânea. Tente de novo para ver os perfis da família.
        </p>
      </RecadoDaPorta>
    </PortaDoKids>
  )
}
