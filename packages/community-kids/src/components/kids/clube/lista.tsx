'use client'

import { FRASES_DO_MURAL } from '@sistemazero/core/mural/frases'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  Botao,
  Cartao,
  Ladrilho,
  Linha,
  Lista,
  quandoFoi,
  Recado,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { BadgeCheck, ChevronRight, Heart, MessageCircle, Pin, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import type { HubChannelView, HubThreadView } from '@/lib/types'
import { FimDaLista } from '../convivio/fim-da-lista'
import { SeloDaEquipe, semMarcas } from '../convivio/mensagem'
import { OuvirTexto, Rosto } from '../convivio/quem-fez'
import type { EstadoDoEspaco, Reagir } from '../convivio/tipos'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { authorText } from '../space-author'
import { quantasRespostas, soDaEquipe } from './canais'

/** As conversas do assunto aberto: a lista, a espera, a falha e o vazio. */
export function Conversas({
  estado,
  canal,
  onComecar,
  onOutroAssunto,
}: {
  estado: EstadoDoEspaco
  canal: HubChannelView
  /** `null` = aqui ela não começa uma conversa. */
  onComecar: (() => void) | null
  /** Volta para a escolha do assunto, no Explorador. */
  onOutroAssunto: () => void
}) {
  const { context, discussion, feed } = estado
  const crianca = useCrianca()
  if (feed.state === 'unavailable')
    return (
      <NaoAbriu
        titulo="As conversas não vieram agora"
        frase="O que você escreveu continua guardado."
        tentarDeNovo={feed.onRetry}
      />
    )
  if (feed.state === 'loading') return <EsqueletoDeLinhas frase="Buscando as conversas" />
  if (feed.threads.length === 0)
    return <SemConversas canal={canal} onComecar={onComecar} onOutroAssunto={onOutroAssunto} />
  return (
    <>
      <Lista>
        {feed.threads.map((item) =>
          crianca ? (
            <LinhaDaCrianca
              key={item.id}
              thread={item}
              viewerId={context.viewerId}
              onAbrir={() => feed.onOpenThread(item)}
              onReagir={discussion.onReact}
            />
          ) : (
            <Linha
              key={item.id}
              como="button"
              figura={<Quem item={item} viewerId={context.viewerId} />}
              nome={item.title}
              frase={`${authorText(item, context.viewerId)}, ${quandoFoi(item.lastActivityAt)}`}
              lado={
                <>
                  {item.isPinned ? (
                    <Selo tipo="neutro" icone={Pin}>
                      Fixado
                    </Selo>
                  ) : null}
                  {item.pending ? <SeloDaEquipe /> : null}
                  <Respostas total={item.commentCount} />
                </>
              }
              onClick={() => feed.onOpenThread(item)}
            />
          ),
        )}
      </Lista>
      <FimDaLista
        ha={feed.threadsHasMore}
        buscando={feed.loadingMoreThreads}
        onMais={feed.onLoadMoreThreads}
      />
    </>
  )
}

/** O rosto de quem começou; a conversa da equipe leva o selo dela. */
function Quem({ item, viewerId }: { item: HubThreadView; viewerId: string }) {
  return item.isTeamGame || (!item.authorDisplayName && item.isPinned) ? (
    <Ladrilho icone={BadgeCheck} cor="azul" />
  ) : (
    <Rosto item={item} viewerId={viewerId} />
  )
}

function Respostas({ total }: { total: number }) {
  if (total === 0) return null
  return (
    <span className="kz-apoio flex flex-none items-center gap-1.5">
      <MessageCircle className="size-5" aria-hidden />
      <span className="sr-only sm:not-sr-only">{quantasRespostas(total)}</span>
      <span aria-hidden className="sm:hidden">
        {total}
      </span>
    </span>
  )
}

const [GOSTEI] = FRASES_DO_MURAL.explorador

/** O cartão inteiro abre; o Ouvir e o "Gostei" ficam por cima dele. */
function LinhaDaCrianca({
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
  const reacao = thread.reactions.find(({ emoji }) => emoji === GOSTEI.emoji)
  const minha = reacao?.reactedByMe === true
  return (
    <Cartao como="li" className="relative flex flex-wrap items-center gap-[calc(var(--fx-vao)*.6)]">
      <Rosto item={thread} viewerId={viewerId} />
      <div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start gap-1">
        <h3 className="kz-nome m-0">
          <button
            type="button"
            onClick={onAbrir}
            className="text-start outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-(--fx-raio-carta) focus-visible:after:outline-4 focus-visible:after:outline-(--sz-ink) focus-visible:after:outline-offset-4"
          >
            {thread.title}
          </button>
        </h3>
        {thread.pending ? (
          <SeloDaEquipe />
        ) : (
          <span className="kz-apoio">
            {authorText(thread, viewerId)}, {quantasRespostas(thread.commentCount).toLowerCase()}
          </span>
        )}
      </div>
      <span className="relative z-10 flex items-center gap-3">
        <OuvirTexto texto={semMarcas(thread.title)} rotulo="Ouvir a conversa" />
        {onReagir && !thread.pending ? (
          <Botao
            papel="outro"
            icone={Heart}
            aria-pressed={minha}
            aria-label={`Gostei: ${reacao?.count ?? 0}`}
            onClick={() => onReagir('threads', thread.id, GOSTEI.emoji, minha)}
          >
            {reacao?.count ?? 0}
          </Botao>
        ) : null}
      </span>
      <ChevronRight className="size-(--fx-icone) flex-none" strokeWidth={3} aria-hidden />
    </Cartao>
  )
}

function SemConversas({
  canal,
  onComecar,
  onOutroAssunto,
}: {
  canal: HubChannelView
  onComecar: (() => void) | null
  onOutroAssunto: () => void
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const jovem = useJovem()
  if (soDaEquipe(canal))
    return (
      <Vazio
        arte="recado"
        titulo="A equipe ainda não escreveu aqui"
        frase="Quando tiver novidade, ela aparece neste assunto."
      />
    )
  const frase = crianca
    ? 'Que tal contar uma ideia de jogo?'
    : jovem
      ? 'Comece a primeira!'
      : 'Puxe o papo, que a turma quer conhecer você!'
  return (
    <Vazio
      arte="brincar"
      titulo={crianca ? 'Ninguém começou ainda' : 'Nenhuma conversa ainda'}
      frase={frase}
    >
      {onComecar ? (
        <Botao papel="seguir" icone={Plus} grande onClick={onComecar}>
          {crianca ? 'Começar uma conversa' : 'Começar conversa'}
        </Botao>
      ) : null}
      {faixa === 'explorador' ? (
        <Botao papel="outro" onClick={onOutroAssunto}>
          Ver outro assunto
        </Botao>
      ) : null}
    </Vazio>
  )
}

function Vazio({
  arte,
  titulo,
  frase,
  children,
}: {
  arte: 'recado' | 'brincar'
  titulo: string
  frase: string
  children?: ReactNode
}) {
  return (
    <Recado
      daPagina
      titulo={titulo}
      figura={<Familia arte={arte} faixa={useFaixa()} />}
      ouvir={[`${titulo}.`, frase]}
      acoes={children}
    >
      {frase}
    </Recado>
  )
}
