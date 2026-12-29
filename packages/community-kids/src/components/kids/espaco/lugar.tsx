import { ChevronDown, ChevronUp, Ellipsis, Zap } from 'lucide-react'
import Link from 'next/link'
import { AvatarWithAura } from '../avatar-with-aura'

/** Uma pessoa na liga ou no ranking do mês. */
export interface Colocada {
  position: number
  isMe: boolean
  firstName?: string | null
  photoUrl?: string | null
  /** Só vem quando a família dela deixou o perfil público. */
  profileId?: string
}

/** O apelido, com "(você)" na própria pessoa. Leva ao perfil só de quem é público. */
export function NomeNoPlacar({ pessoa }: { pessoa: Colocada }) {
  const nome = pessoa.firstName ?? (pessoa.isMe ? 'Você' : 'Colega')
  const texto = pessoa.isMe && pessoa.firstName ? `${nome} (você)` : nome
  return pessoa.profileId ? (
    <Link href={`/crianca/${pessoa.profileId}`} prefetch={false}>
      {texto}
    </Link>
  ) : (
    <span>{texto}</span>
  )
}

/** O personagem com a cor da liga em volta. Sem foto, a primeira letra do apelido. */
export function PersonagemNoPlacar({
  pessoa,
  liga,
  grande = false,
}: {
  pessoa: Colocada
  liga?: string | null
  grande?: boolean
}) {
  return (
    <AvatarWithAura
      photoUrl={pessoa.photoUrl ?? null}
      name={pessoa.firstName ?? null}
      division={liga ?? null}
      size={grande ? 'xl' : 'md'}
      label={pessoa.isMe ? 'Seu personagem' : `Personagem de ${pessoa.firstName ?? 'um colega'}`}
    />
  )
}

/** Uma linha do placar: o lugar, o personagem, o nome e o XP. */
export function Lugar({
  pessoa,
  xp,
  liga,
  seta,
}: {
  pessoa: Colocada
  xp: number
  liga?: string | null
  /** Do Construtor em diante, na liga: para onde a pessoa vai no domingo. */
  seta?: 'sobe' | 'desce' | 'fica'
}) {
  return (
    <li className="kz-lugar" data-eu={pessoa.isMe || undefined}>
      {seta ? (
        <span className="kz-lugar__seta" data-seta={seta}>
          {seta === 'sobe' ? (
            <ChevronUp strokeWidth={3.4} aria-label="Sobe" />
          ) : seta === 'desce' ? (
            <ChevronDown strokeWidth={3.4} aria-label="Desce" />
          ) : null}
        </span>
      ) : null}
      <b className="kz-nome">{pessoa.position}º</b>
      <PersonagemNoPlacar pessoa={pessoa} liga={liga} />
      <span className="kz-lugar__nome">
        <NomeNoPlacar pessoa={pessoa} />
      </span>
      <span className="kz-lugar__xp">
        <Zap strokeWidth={2.6} aria-hidden />
        {xp.toLocaleString('pt-BR')} XP
      </span>
    </li>
  )
}

/** Há gente entre as duas linhas. Só a figura: a linha seguinte já diz o lugar. */
export function Pulo() {
  return (
    <li aria-hidden className="kz-lugar-pulo">
      <Ellipsis strokeWidth={2.6} />
    </li>
  )
}
