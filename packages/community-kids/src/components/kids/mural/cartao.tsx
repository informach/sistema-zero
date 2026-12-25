'use client'

import { FRASES_DO_MURAL } from '@sistemazero/core/mural/frases'
import { Botao, CartaoDeCriacao, Foto, Selo } from '@sistemazero/member-shell/components/kids'
import { BadgeCheck, Gamepad2, Heart, Play } from 'lucide-react'
import type { HubThreadView } from '@/lib/types'
import { OuvirTexto, Rosto } from '../convivio/quem-fez'
import type { KidsSpaceContentProps } from '../kids-space-content'
import { authorText } from '../space-author'
import { enderecoDeJogar } from './enderecos'

export type Reagir = KidsSpaceContentProps['discussion']['onReact']

/** O jogo feito pela equipe leva este selo no lugar do nome de uma criança. */
export function SeloDaCasa() {
  return (
    <Selo tipo="lembrete" icone={BadgeCheck}>
      Equipe Sistema Zero
    </Selo>
  )
}

const [GOSTEI] = FRASES_DO_MURAL.explorador

/**
 * Um jogo na lista do Mural. O cartão abre o jogo; no Explorador (`completo`) ele já traz o Jogar e
 * o "Gostei" com o número. A Faísca só toca nele.
 */
export function CartaoDoMural({
  thread,
  viewerId,
  completo,
  onAbrir,
  onReagir,
}: {
  thread: HubThreadView
  viewerId: string
  completo: boolean
  onAbrir: () => void
  onReagir: Reagir
}) {
  const quem = authorText(thread, viewerId)
  return (
    <CartaoDeCriacao
      nome={thread.title}
      foto={<Foto src={thread.coverImageUrl} icone={Gamepad2} />}
      abrir={(foto, classe, rotulo) => (
        <button type="button" className={classe} aria-label={rotulo} onClick={onAbrir}>
          {foto}
        </button>
      )}
      quem={thread.isTeamGame ? null : <Rosto item={thread} viewerId={viewerId} />}
      quando={
        thread.isTeamGame ? (
          <SeloDaCasa />
        ) : completo && thread.authorId !== viewerId ? (
          `de ${quem}`
        ) : (
          quem
        )
      }
      lado={<OuvirTexto texto={thread.title} rotulo={`Ouvir o nome do jogo ${thread.title}`} />}
      acoes={
        completo ? (
          <>
            {thread.playId ? (
              <Botao
                como="a"
                papel="outro"
                icone={Play}
                href={enderecoDeJogar(thread.playId)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Jogar ${thread.title}`}
              >
                Jogar
              </Botao>
            ) : null}
            {thread.gameOnly ? null : <Gostei thread={thread} onReagir={onReagir} />}
          </>
        ) : undefined
      }
    />
  )
}

/** O coração com quantas pessoas gostaram. Sem poder reagir, só conta. */
function Gostei({ thread, onReagir }: { thread: HubThreadView; onReagir: Reagir }) {
  const reacao = thread.reactions.find(({ emoji }) => emoji === GOSTEI.emoji)
  const minha = reacao?.reactedByMe === true
  const total = reacao?.count ?? 0
  if (!onReagir)
    return (
      <Selo icone={Heart}>
        <span className="sr-only">Gostei:</span> {total}
      </Selo>
    )
  return (
    <Botao
      papel="outro"
      icone={Heart}
      aria-pressed={minha}
      aria-label={`Gostei: ${total}`}
      onClick={() => onReagir('threads', thread.id, GOSTEI.emoji, minha)}
    >
      {total}
    </Botao>
  )
}
