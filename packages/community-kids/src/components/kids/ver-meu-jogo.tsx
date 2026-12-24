'use client'

import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ImageIcon, Play } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { corDa } from './faisca/faisca-parts'

const LessonGameDialog = dynamic(
  () =>
    import('@sistemazero/member-shell/components/lesson-game-dialog').then(
      (module) => module.LessonGameDialog,
    ),
  { ssr: false },
)

/** O convite do Zappy na festa. Convite só: a criança segue sem mostrar a ninguém. */
export const FALA_VER_MEU_JOGO = 'Olha o que você fez! Quer mostrar para alguém?'

/**
 * "Ver meu jogo" na festa do fim da aula (24/12/2026): abre o jogo que a criança fez em tela cheia,
 * pronto para jogar e para mostrar a quem ela quiser. Substitui o "Mostre para um adulto", que
 * mandava mostrar sem dizer como.
 */
export function VerMeuJogo({ jogo, className }: { jogo: LessonGame; className: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)}>
        <Play className="size-7" fill="currentColor" aria-hidden />
        Ver meu jogo
      </button>
      {aberto ? <LessonGameDialog game={jogo} onClose={() => setAberto(false)} /> : null}
    </>
  )
}

/** O convite com a voz e o botão, no rodapé fixo da festa (Explorador, Construtor e Inventor). */
export function ConviteVerMeuJogo({
  jogo,
  botaoClassName,
}: {
  jogo: LessonGame
  botaoClassName?: string
}) {
  return (
    <div className="mr-auto flex items-center gap-4">
      <div className="hidden items-center gap-3 lg:flex">
        <p className="font-black text-[#5c4400] text-lg">{FALA_VER_MEU_JOGO}</p>
        <ZappyOuvirButton
          textos={[FALA_VER_MEU_JOGO]}
          rotulo="Ouvir o convite"
          compacto
          className="fx-ouvir"
        />
      </div>
      <VerMeuJogo
        jogo={jogo}
        className={cn('fx-botao fx-botao--g fx-botao--amarelo', botaoClassName)}
      />
    </div>
  )
}

/** O curso acabou e falta o jogo no Mural: o aviso com o caminho (a publicação mora no curso). */
export function FaltaMostrarNoMural({
  cursoHref,
  onFechar,
  botaoClassName,
}: {
  cursoHref: string
  onFechar: () => void
  botaoClassName?: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 rounded-[1.25rem] bg-(--sz-yellow-surface) px-5 py-4">
      <p className="font-black text-[#5c4400] text-lg">Falta mostrar seu jogo no Mural.</p>
      <Link
        href={`${cursoHref}#publicar`}
        prefetch={false}
        className={cn('fx-botao', botaoClassName)}
        style={corDa('rosa')}
        onClick={onFechar}
      >
        <ImageIcon className="size-6" aria-hidden />
        Mostrar no Mural
      </Link>
    </div>
  )
}
