'use client'

import {
  type ExploradorHost,
  ExploradorHostProvider,
} from '@sistemazero/ui/creator-gallery-band-host'
import { type ReactNode, useMemo } from 'react'
import { inventorVoiceInput } from './inventor-host'
import { renderZappyPlatformListen } from './zappy-platform-listen'

/**
 * O que o Kids dá às quatro galerias do Explorador (24/12/2026): o "Ouvir" com a voz do Zappy nas
 * frases da plataforma, o "Falar" do nome (só com a fala ligada pela família) e os caminhos que
 * são da plataforma. As galerias chegam sob demanda; aqui entra só o contexto, que é leve.
 *
 * ⚠️ Nome de criação é texto da criança: a galeria marca `textoLivre` e ele fica na voz do aparelho.
 */
export function ExploradorHostDaFerramenta({
  viewerId,
  enabled,
  voice,
  context,
  pinta = false,
  mural = false,
  children,
}: {
  viewerId: string | null
  /** Só no Kids; na comunidade adulta o contexto fica vazio. */
  enabled: boolean
  voice: boolean
  /** O assunto da fala, para a transcrição ("Estúdio: o nome do meu jogo"). */
  context: string
  /** A criança abre o Pinta (a saída de quando o 3D não abre). */
  pinta?: boolean
  /** O jogo pode ir ao Mural. */
  mural?: boolean
  children: ReactNode
}) {
  const host = useMemo<ExploradorHost>(
    () =>
      enabled
        ? {
            ouvir: renderZappyPlatformListen,
            falar: inventorVoiceInput(viewerId, voice, context) ?? null,
            recados: { href: '/recados' },
            cursos: { href: '/trilhas' },
            pinta: pinta ? { href: '/pinta' } : null,
            mural: mural ? { href: '/mural-dos-criadores' } : null,
          }
        : {},
    [enabled, viewerId, voice, context, pinta, mural],
  )
  return <ExploradorHostProvider value={host}>{children}</ExploradorHostProvider>
}
