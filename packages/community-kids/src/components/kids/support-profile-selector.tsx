'use client'

import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { Lembrete, Linha, Lista } from '@sistemazero/member-shell/components/kids'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { studyRequest } from '@/lib/study-access-client'
import { CartaoDaPorta } from './entrada/porta'

/** Seleção exclusiva do suporte; não cria códigos nem autorizações no navegador. */
export function SupportProfileSelector({
  profiles,
  familyChildren = [],
  actorName,
  familyName,
  mode,
}: {
  profiles: { id: string; name: string }[]
  /**
   * Crianças da conta no modelo novo (suporte na área da criança): entram só para olhar, por até
   * 30 minutos, quando a família ligou a autorização.
   */
  familyChildren?: { id: string; name: string; supportAllowed: boolean }[]
  actorName: string
  familyName: string
  mode: 'readonly' | 'write'
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function view(profileId: string) {
    setBusy(true)
    setError('')
    try {
      await studyRequest(`/api/support/children/${profileId}/view`, {})
      window.location.assign('/')
    } catch {
      setError('Não foi possível abrir a área dessa criança. Tente novamente.')
      setBusy(false)
    }
  }
  async function select(profileId: string) {
    setBusy(true)
    setError('')
    try {
      await studyRequest(`/api/profiles/${profileId}/select`, {})
      window.location.assign('/')
    } catch {
      setError('Não foi possível abrir esse perfil. Tente novamente.')
      setBusy(false)
    }
  }
  return (
    <CartaoDaPorta titulo="suporte-titulo">
      <ImpersonationBanner studentName={familyName} actorName={actorName} mode={mode} />
      <h1 id="suporte-titulo" className="kz-secao">
        O que você quer conferir?
      </h1>
      <p className="kz-texto">
        Você está em uma sessão de suporte. Escolher um perfil não autoriza este aparelho para a
        família.
      </p>
      {profiles.length === 0 && familyChildren.length === 0 ? (
        <p className="kz-texto">Esta família ainda não tem perfis de criança.</p>
      ) : null}
      {familyChildren.length > 0 ? (
        <>
          <h2 className="kz-nome">Área das crianças</h2>
          <p className="kz-apoio">
            Você só olha: nada muda para a criança. Cada entrada dura até 30 minutos e fica
            registrada.
          </p>
          <Lista>
            {familyChildren.map((child) => (
              <Linha
                key={child.id}
                como="button"
                disabled={busy || !child.supportAllowed}
                onClick={() => void view(child.id)}
                figura={<UserAvatar firstName={child.name} size="lg" />}
                nome={child.name}
                frase={
                  child.supportAllowed ? null : 'A família ainda não ligou a ajuda do suporte.'
                }
              />
            ))}
          </Lista>
        </>
      ) : null}
      {profiles.length > 0 ? (
        <>
          <h2 className="kz-nome">Perfis das crianças</h2>
          <Lista>
            {profiles.map((profile) => (
              <Linha
                key={profile.id}
                como="button"
                disabled={busy}
                onClick={() => void select(profile.id)}
                figura={<UserAvatar firstName={profile.name} size="lg" />}
                nome={profile.name}
              />
            ))}
          </Lista>
        </>
      ) : null}
      {error ? (
        <Lembrete icone={TriangleAlert} urgente>
          {error}
        </Lembrete>
      ) : null}
    </CartaoDaPorta>
  )
}
