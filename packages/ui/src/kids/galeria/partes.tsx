'use client'

import type { ReactNode } from 'react'
import { useExploradorHost } from '../../components/ui/creator-gallery-band-host'
import { type JeitoDoZappy, ZappyDaCasa } from '../contexto'
import { Janela, type PropsDaJanela } from '../janela'
import { type EstadoDoGuardado, Guardado } from '../selo'

/** O Ouvir da plataforma. Sem ela (a Família, a Escola), não há o que tocar. */
export function Dizer({
  frases,
  rotulo,
  daCrianca = false,
}: {
  frases: readonly (string | null | undefined | false)[]
  rotulo?: string
  /** Um nome que a criança escreveu: só a voz do aparelho. */
  daCrianca?: boolean
}): ReactNode {
  const { ouvir } = useExploradorHost()
  const textos = frases.filter((frase): frase is string => Boolean(frase))
  return ouvir && textos.length
    ? ouvir({ textos, rotulo, textoLivre: daCrianca, compacto: true })
    : null
}

/** O Zappy conta o que aconteceu e o que dá para fazer: não criou, o arquivo não serve, chegou. */
export function JanelaDoZappy({
  titulo,
  frase,
  jeito = 'thinking',
  ...resto
}: Omit<PropsDaJanela, 'titulo' | 'frase' | 'figura' | 'figuraEhZappy' | 'ouvir'> & {
  titulo: string
  frase: string
  jeito?: JeitoDoZappy
}) {
  return (
    <Janela
      {...resto}
      titulo={titulo}
      frase={frase}
      figura={<ZappyDaCasa jeito={jeito} />}
      ouvir={<Dizer frases={[titulo, frase]} />}
    />
  )
}

/** O que a plataforma manda para o alto de uma ferramenta. */
export interface AltoDaPlataforma {
  back?: { label: string; href: string; onNavigate: () => void } | null
  status?: { tone: 'muted' | 'ok' | 'warn' | 'danger'; label: string; text: string } | null
  account?: { label: string } | null
}

const ESTADO: Record<'muted' | 'ok' | 'warn' | 'danger', EstadoDoGuardado> = {
  ok: 'guardado',
  muted: 'guardando',
  warn: 'aqui',
  danger: 'falhou',
}

export function GuardadoDaPlataforma({ alto }: { alto: AltoDaPlataforma | null }) {
  if (!alto?.status && !alto?.account) return null
  return (
    <span title={alto.status?.text}>
      <Guardado estado={alto.status ? ESTADO[alto.status.tone] : 'guardado'} naBarra />
    </span>
  )
}
