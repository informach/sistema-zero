'use client'

import { FRASES_DO_MURAL } from '@sistemazero/core/mural/frases'
import { Botao, CartaoDeCriacao, Foto, Selo } from '@sistemazero/member-shell/components/kids'
import { showcaseUpdatedLabel } from '@sistemazero/member-shell/lib/showcase-updated'
import { BadgeCheck, Gamepad2, Heart, type LucideIcon, MessageCircle, Play } from 'lucide-react'
import type { HubThreadView } from '@/lib/types'
import { semMarcas } from '../convivio/mensagem'
import { OuvirTexto, Rosto } from '../convivio/quem-fez'
import { totalDeReacoes } from '../convivio/reacoes'
import type { Reagir } from '../convivio/tipos'
import { useFaixa, useJovem } from '../moldura/faixa'
import { authorText } from '../space-author'
import { enderecoDeJogar } from './enderecos'

/** O jogo feito pela equipe leva este selo no lugar do nome de uma criança. */
export function SeloDaCasa() {
  return (
    <Selo tipo="lembrete" icone={BadgeCheck}>
      Equipe Sistema Zero
    </Selo>
  )
}

const [GOSTEI] = FRASES_DO_MURAL.explorador

/** O primeiro comentário no cartão: de quem é, sem "por" nem data. */
function donoDoComentario({
  isOwn,
  authorDisplayName,
}: NonNullable<HubThreadView['primeiroComentario']>) {
  const nome = authorDisplayName?.trim()
  return isOwn ? 'Seu comentário:' : nome ? `Comentário de ${nome}:` : 'Comentário:'
}

/**
 * Um jogo na lista do Mural. O cartão abre o jogo, e o Jogar joga direto. A Faísca só toca nele; o
 * Explorador tem o "Gostei" com o número; do Construtor em diante entram a frase do jogo e quantas
 * pessoas comentaram, reagiram e jogaram. Copiar o link, o cartão e a própria versão ficam no jogo
 * aberto.
 */
export function CartaoDoMural({
  thread,
  viewerId,
  onAbrir,
  onReagir,
}: {
  thread: HubThreadView
  viewerId: string
  onAbrir: () => void
  onReagir: Reagir
}) {
  const faixa = useFaixa()
  const faisca = faixa === 'faisca'
  const explorador = faixa === 'explorador'
  const escreve = !faisca && !explorador
  const quem = authorText(thread, viewerId)
  const atualizado = escreve ? showcaseUpdatedLabel(thread) : null
  return (
    <CartaoDeCriacao
      nome={thread.title}
      tipo={atualizado ? 'Atualizado' : undefined}
      foto={<Foto src={thread.coverImageUrl} icone={Gamepad2} />}
      abrir={(foto, classe, rotulo) =>
        // O jogo de outro público só se joga: não há conversa para abrir.
        escreve && thread.gameOnly ? (
          <span className={classe}>{foto}</span>
        ) : (
          <button type="button" className={classe} aria-label={rotulo} onClick={onAbrir}>
            {foto}
          </button>
        )
      }
      quem={thread.isTeamGame ? null : <Rosto item={thread} viewerId={viewerId} />}
      quando={
        thread.isTeamGame ? (
          <SeloDaCasa />
        ) : !faisca && thread.authorId !== viewerId ? (
          `de ${quem}`
        ) : (
          quem
        )
      }
      lado={
        escreve ? undefined : (
          <OuvirTexto texto={thread.title} rotulo={`Ouvir o nome do jogo ${thread.title}`} />
        )
      }
      acoes={
        faisca ? undefined : (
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
            {explorador ? (
              thread.gameOnly ? null : (
                <Gostei thread={thread} onReagir={onReagir} />
              )
            ) : (
              <Numeros thread={thread} />
            )}
          </>
        )
      }
    >
      {escreve && thread.body.trim() ? (
        <p className="m-0 line-clamp-3 px-1 [overflow-wrap:anywhere]">{semMarcas(thread.body)}</p>
      ) : null}
      {(faixa === 'construtor' || faixa === 'inventor') && thread.primeiroComentario ? (
        <p className="kz-apoio order-last m-0 line-clamp-3 rounded-(--fx-raio) bg-(--sz-ground) px-3 py-2">
          <b className="text-(--sz-ink)">{donoDoComentario(thread.primeiroComentario)}</b>{' '}
          {thread.primeiroComentario.texto}
        </p>
      ) : null}
    </CartaoDeCriacao>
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

/**
 * Quantas pessoas comentaram, reagiram (até o Inventor) e jogaram. Um jogo recém-chegado não anuncia
 * zero: só aparece o que já aconteceu.
 */
function Numeros({ thread }: { thread: HubThreadView }) {
  const jovem = useJovem()
  const numeros: readonly [string, LucideIcon, number][] = [
    ['Comentários', MessageCircle, thread.gameOnly ? 0 : thread.commentCount],
    ['Reações', Heart, jovem || thread.gameOnly ? 0 : totalDeReacoes(thread.reactions)],
    ['Jogadas', Gamepad2, thread.playsCount ?? 0],
  ]
  return (
    <span className="kz-apoio ms-auto flex items-center gap-3">
      {numeros.map(([nome, Icone, total]) =>
        total > 0 ? (
          <span key={nome} className="flex items-center gap-1">
            <Icone className="size-5" aria-hidden />
            <span className="sr-only">{nome}:</span> {total}
          </span>
        ) : null,
      )}
    </span>
  )
}
