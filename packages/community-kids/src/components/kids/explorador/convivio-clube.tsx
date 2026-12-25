'use client'

import { FRASES_DO_CLUBE } from '@sistemazero/core/mural/frases'
import { AttachmentList } from '@sistemazero/member-shell/components/attachment-list'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import {
  BookOpen,
  Check,
  CircleHelp,
  Clock,
  Ellipsis,
  Gamepad2,
  HandHeart,
  Heart,
  LifeBuoy,
  Lightbulb,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  Mic,
  Play,
  RotateCw,
  Send,
  Shield,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { ClubeActivityBell } from '@/components/kids/clube-activity-bell'
import { combinadosDoClubeKey } from '@/components/kids/clube-combinados'
import type { KidsSpaceContentProps } from '@/components/kids/kids-space-content'
import { KidsMascot } from '@/components/kids/mascot'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { type AuthorItem, authorText } from '@/components/kids/space-author'
import { cn } from '@/lib/cn'
import type {
  HubAttachmentView,
  HubChannelView,
  HubJogoCitado,
  HubMyThreadView,
  HubThreadView,
} from '@/lib/types'
import { AvisosDaEquipe } from './convivio-avisos'
import { JanelaIncomodou } from './convivio-incomodo'
import {
  CaixaComFala,
  CapaDoJogo,
  type CorDaPeca,
  ErroDaPeca,
  EstadoDaLista,
  JanelaConvivio,
  OpcoesComFigura,
  OuvirTexto,
  QuemFez,
  SeloDeEstado,
} from './convivio-pecas'
import { Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * O Clube do Explorador (7 e 8 anos, proposta de 24/12/2026): os assuntos com figura, a conversa em
 * balões com o Ouvir em cada um, e três jeitos de responder sem digitar (uma frase pronta, falar e
 * mostrar um jogo). A conversa continua a de sempre: a equipe lê e aprova.
 */

/** Uma mensagem nova: o texto e, se houver, o jogo do Mural que vai junto. */
export interface MensagemNova {
  texto: string
  playId: string | null
}
export interface ConversaNova extends MensagemNova {
  canal: HubChannelView
  titulo: string
}
/** `null` = foi; senão, a frase do que aconteceu. */
export type Envio<T> = (entrada: T) => Promise<string | null>

const FIGURAS: Readonly<Record<string, { icone: LucideIcon; cor: CorDaPeca }>> = {
  geral: { icone: MessageCircle, cor: 'estudio' },
  'recados-da-equipe': { icone: Megaphone, cor: 'rosa' },
}
const FIGURAS_SOLTAS: readonly { icone: LucideIcon; cor: CorDaPeca }[] = [
  { icone: Gamepad2, cor: 'estudio' },
  { icone: Lightbulb, cor: 'ajuda' },
  { icone: CircleHelp, cor: 'criar' },
]
/** A figura do assunto: a dos canais conhecidos ou, nos que a equipe criou, uma pela posição. */
export function figuraDoCanal(slug: string, posicao: number) {
  return (
    FIGURAS[slug] ??
    (FIGURAS_SOLTAS[posicao % FIGURAS_SOLTAS.length] as (typeof FIGURAS_SOLTAS)[number])
  )
}

export function novidadeDoCanal(
  canal: Pick<HubChannelView, 'hasUnread' | 'unreadCount'>,
): string | null {
  if (!canal.hasUnread) return null
  if (!canal.unreadCount) return 'Tem novidade'
  return canal.unreadCount === 1 ? '1 nova' : `${canal.unreadCount} novas`
}

/** O texto de uma pessoa sem os sinais de formatação, para o Ouvir. */
export const semMarcas = (texto: string) =>
  texto
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_#>`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const EQUIPE_LE = 'A equipe lê todas as conversas. Fale com carinho!'

export function ExploradorClube({
  conteudo,
  voz,
  onResponder,
  onComecar,
}: {
  conteudo: KidsSpaceContentProps
  voz: boolean
  onResponder: Envio<MensagemNova>
  onComecar: Envio<ConversaNova>
}) {
  const { context, navigation, discussion, composer, report } = conteudo
  const { channels, channel } = navigation
  const { viewerId } = context
  const [nova, setNova] = useState<'jogo' | 'falar' | 'frase' | 'escrever' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const canais = useRef<HTMLElement>(null)
  const abertos = channels.filter((item) => item.postingPolicy !== 'staff_only')
  const podeComecar = composer.canComposeInChannel && abertos.length > 0

  const incomodo = report.reportOpen ? (
    <JanelaIncomodou
      lugar="conversa"
      foi={report.reportFoi === true}
      ocupado={report.reportBusy}
      travado={report.reportReasonLocked === true}
      erro={report.reportErro ?? null}
      viewerId={viewerId}
      voz={voz}
      onEnviar={(motivo) => report.onSubmitReason?.(motivo)}
      onFechar={report.onCloseReport}
    />
  ) : null

  if (discussion.thread)
    return (
      <>
        <ConversaDoClube
          key={discussion.thread.id}
          conteudo={conteudo}
          thread={discussion.thread}
          voz={voz}
          onResponder={onResponder}
        />
        {incomodo}
      </>
    )

  return (
    <>
      <AltoDaPagina
        titulo="Clube dos Criadores"
        fala={['Clube dos Criadores.', EQUIPE_LE, 'Escolha um assunto para ver as conversas.']}
        voltar={voltarPara('/mural-dos-criadores')}
      >
        <ClubeActivityBell
          viewerId={viewerId}
          channelIds={context.spaceChannelIds}
          onOpenThread={context.onOpenThreadById}
        />
      </AltoDaPagina>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex min-w-0 max-w-[47.5rem] flex-[1_1_22rem] items-center gap-3">
          <KidsMascot expression="speaking" className="size-20 shrink-0 md:size-24" />
          <p className="fx-balao m-0 min-w-0 px-5 py-3 font-extrabold text-lg md:text-xl">
            {EQUIPE_LE}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <AvisosDaEquipe />
          <Combinados viewerId={viewerId} />
        </div>
      </div>
      <section
        ref={canais}
        tabIndex={-1}
        aria-labelledby="clube-conversas"
        className="flex scroll-mt-6 flex-col gap-4 outline-none"
      >
        <div className="flex items-center gap-4">
          <h2 id="clube-conversas" className="sz-display text-3xl">
            Conversas
          </h2>
          <OuvirRedondo textos={['Conversas.', 'Toque em um assunto.']} />
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {channels.map((item, i) => {
            const figura = figuraDoCanal(item.slug, i)
            const novidade = novidadeDoCanal(item)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={channel?.id === item.id}
                  onClick={() => navigation.onSelectChannel(item)}
                  className="cv-opcao cv-canal h-full w-full p-4 text-left md:p-5"
                >
                  <Ladrilho
                    icone={figura.icone}
                    cor={figura.cor}
                    className="size-14 rounded-[1.125rem] md:size-[3.875rem]"
                  />
                  <span className="sz-display text-2xl leading-tight">{item.name}</span>
                  {novidade ? (
                    <span className="rounded-full bg-[#fff3c4] px-3 py-1 font-extrabold text-[#5b3a00] text-base">
                      {novidade}
                    </span>
                  ) : (
                    <span className="font-extrabold text-(--sz-ink-muted) text-lg">
                      {item.postingPolicy === 'staff_only' ? 'Só a equipe escreve' : 'Nada novo'}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      {aviso ? (
        <p role="status" className="fx-carta-plana m-0 p-4 font-extrabold text-lg">
          {aviso}
        </p>
      ) : null}
      {channel ? (
        <CanalAberto
          key={channel.id}
          canal={channel}
          posicao={channels.indexOf(channel)}
          conteudo={conteudo}
          voz={voz}
          podeComecar={podeComecar}
          onNova={(jeito) => {
            setAviso(null)
            setNova(jeito)
          }}
          onOutroAssunto={() => {
            canais.current?.scrollIntoView({ block: 'start' })
            canais.current?.focus({ preventScroll: true })
          }}
        />
      ) : null}
      {nova && channel ? (
        <JanelaDaConversaNova
          jeito={nova}
          canais={abertos}
          canalInicial={abertos.find((item) => item.id === channel.id) ?? abertos[0] ?? channel}
          jogos={composer.myGames}
          onLerJogos={composer.onLoadMyGames}
          viewerId={viewerId}
          voz={voz}
          onFechar={() => setNova(null)}
          onComecar={async (entrada) => {
            const erro = await onComecar(entrada)
            if (erro === null) {
              setNova(null)
              setAviso('Sua conversa foi! A equipe olha antes de ela aparecer para todo mundo.')
            }
            return erro
          }}
        />
      ) : null}
      {incomodo}
    </>
  )
}

function CanalAberto({
  canal,
  posicao,
  conteudo,
  voz,
  podeComecar,
  onNova,
  onOutroAssunto,
}: {
  canal: HubChannelView
  posicao: number
  conteudo: KidsSpaceContentProps
  voz: boolean
  podeComecar: boolean
  onNova: (jeito: 'jogo' | 'falar' | 'frase' | 'escrever') => void
  onOutroAssunto: () => void
}) {
  const { context, discussion, feed } = conteudo
  const figura = figuraDoCanal(canal.slug, posicao)
  const soEquipe = canal.postingPolicy === 'staff_only'
  if (feed.state === 'unavailable')
    return (
      <EstadoDaLista pose="thinking" titulo="As conversas não vieram agora.">
        <button
          type="button"
          onClick={feed.onRetry}
          className="fx-botao fx-botao--ex"
          style={tom('rosa')}
        >
          <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
          Tentar de novo
        </button>
      </EstadoDaLista>
    )
  if (feed.state !== 'loading' && feed.threads.length === 0)
    return soEquipe ? (
      <EstadoDaLista
        pose="speaking"
        titulo="A equipe ainda não escreveu aqui."
        texto="Quando tiver novidade, ela aparece neste assunto."
      />
    ) : (
      <EstadoDaLista
        pose="speaking"
        grande
        titulo="Ninguém começou ainda."
        texto="Que tal contar uma ideia de jogo?"
      >
        {podeComecar ? (
          <button
            type="button"
            onClick={() => onNova('escrever')}
            className="fx-botao fx-botao--ex text-(--sz-ink)"
            style={tom('ajuda')}
          >
            <MessageCircle className="size-6" strokeWidth={2.4} aria-hidden />
            Começar uma conversa
          </button>
        ) : null}
        <button
          type="button"
          onClick={onOutroAssunto}
          className="fx-botao fx-botao--ex fx-botao--branco"
        >
          <Undo2 className="size-6" strokeWidth={2.6} aria-hidden />
          Ver outro assunto
        </button>
      </EstadoDaLista>
    )
  return (
    <section aria-labelledby="clube-canal" className="fx-carta flex flex-col gap-4 p-4 md:p-6">
      <div className="flex items-center gap-3.5">
        <Ladrilho icone={figura.icone} cor={figura.cor} className="size-12 rounded-2xl" />
        <h2 id="clube-canal" className="sz-display m-0 min-w-0 flex-1 text-[1.75rem] leading-tight">
          {canal.name}
        </h2>
      </div>
      {feed.state === 'loading' ? (
        <EsqueletoDeLinhas frase="Buscando as conversas" />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {feed.threads.map((item) => (
            <LinhaDaConversa
              key={item.id}
              thread={item}
              viewerId={context.viewerId}
              onAbrir={() => feed.onOpenThread(item)}
              onReagir={discussion.onReact}
            />
          ))}
        </ul>
      )}
      {feed.threadsHasMore ? (
        <button
          type="button"
          onClick={feed.onLoadMoreThreads}
          disabled={feed.loadingMoreThreads}
          className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
        >
          {feed.loadingMoreThreads ? 'Buscando' : 'Ver mais conversas'}
        </button>
      ) : null}
      {soEquipe ? (
        <p className="m-0 rounded-[1.125rem] bg-[#eff3f9] px-5 py-3.5 font-extrabold text-lg">
          Aqui só a equipe escreve.
        </p>
      ) : podeComecar ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNova('jogo')}
            className="fx-botao fx-botao--ex"
            style={tom('estudio')}
          >
            <Gamepad2 className="size-6" strokeWidth={2.4} aria-hidden />
            Mostrar um jogo
          </button>
          {voz ? (
            <button
              type="button"
              onClick={() => onNova('falar')}
              className="fx-botao fx-botao--ex fx-botao--branco"
            >
              <Mic className="size-6" strokeWidth={2.4} aria-hidden />
              Falar
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onNova('frase')}
            className="fx-botao fx-botao--ex fx-botao--branco"
          >
            <MessageCircle className="size-6" strokeWidth={2.4} aria-hidden />
            Usar uma frase pronta
          </button>
        </div>
      ) : null}
    </section>
  )
}

const GOSTEI = '❤️'

function LinhaDaConversa({
  thread,
  viewerId,
  onAbrir,
  onReagir,
}: {
  thread: HubThreadView
  viewerId: string
  onAbrir: () => void
  onReagir: KidsSpaceContentProps['discussion']['onReact']
}) {
  const reacao = thread.reactions.find((item) => item.emoji === GOSTEI)
  const meu = reacao?.reactedByMe === true
  return (
    <li className="relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[1.375rem] bg-[#eff3f9] p-3.5">
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col items-start gap-1">
        <span className="relative z-10 max-w-full">
          <QuemFez item={thread} viewerId={viewerId} tamanho="md" />
        </span>
        <h3 className="m-0 font-extrabold text-xl leading-snug">
          <button
            type="button"
            onClick={onAbrir}
            className="text-left outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-[1.375rem] focus-visible:after:outline-4 focus-visible:after:outline-(--sz-ink) focus-visible:after:outline-offset-4"
          >
            {thread.title}
          </button>
        </h3>
        {thread.pending ? (
          <SeloDaEspera />
        ) : (
          <span className="font-bold text-(--sz-ink-muted)">{respostas(thread.commentCount)}</span>
        )}
      </div>
      {thread.jogo ? (
        <CapaDoJogo capa={thread.jogo.capa} className="aspect-[3/2] w-32 rounded-[1.125rem]" />
      ) : null}
      <span className="relative z-10 flex items-center gap-3">
        <OuvirTexto texto={semMarcas(thread.title)} rotulo="Ouvir a conversa" />
        {onReagir && !thread.pending ? (
          <button
            type="button"
            aria-pressed={meu}
            aria-label={`Gostei: ${reacao?.count ?? 0}`}
            onClick={() => onReagir('threads', thread.id, GOSTEI, meu)}
            className="grid size-12 place-items-center rounded-2xl bg-white text-[#c8246f] shadow-[0_0_0_2px_var(--sz-line),0_3px_0_2px_var(--sz-card-step)] focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
          >
            <Heart className={cn('size-6', meu && 'fill-current')} strokeWidth={2.6} aria-hidden />
          </button>
        ) : null}
      </span>
    </li>
  )
}

const respostas = (total: number) =>
  total === 0 ? 'Ninguém respondeu ainda' : total === 1 ? '1 resposta' : `${total} respostas`

function SeloDaEspera() {
  return (
    <SeloDeEstado
      selo={{ rotulo: 'A equipe está olhando', icone: Clock, fundo: '#e2ebff', tinta: '#1343b8' }}
    />
  )
}

/** Um balão da conversa, com o Ouvir e o menu de avisar a equipe. O meu fica à direita, azul. */
export function MensagemDaConversa({
  mensagem,
  texto,
  viewerId,
  onIncomodou,
}: {
  mensagem: AuthorItem & {
    pending: boolean
    jogo?: HubJogoCitado
    attachments: HubAttachmentView[]
  }
  texto: string
  viewerId: string
  onIncomodou: () => void
}) {
  const minha = mensagem.authorId === viewerId
  const corpo = useMemo(() => renderUgcMarkdown(texto), [texto])
  return (
    <li
      className={cn(
        'flex max-w-[48rem] items-start gap-3',
        minha ? 'flex-row-reverse self-end' : 'self-start',
      )}
    >
      <AvatarWithAura
        photoUrl={mensagem.authorAvatarUrl ?? null}
        name={mensagem.authorDisplayName ?? null}
        size="md"
      />
      <div
        className={cn(
          'flex min-w-0 flex-col gap-2.5 rounded-3xl px-4 py-3.5 md:px-5',
          minha
            ? 'bg-[#dde7fb] shadow-[0_0_0_2px_#b1c7f3]'
            : 'bg-white shadow-[0_0_0_2px_var(--sz-line)]',
        )}
      >
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1 text-lg">
            {minha ? (
              <b className="font-black">Você</b>
            ) : (
              <QuemFez item={mensagem} viewerId={viewerId} semRosto />
            )}
          </span>
          <OuvirTexto texto={semMarcas(texto)} rotulo="Ouvir a mensagem" />
          {minha ? null : (
            <OpcoesDaMensagem quem={authorText(mensagem, viewerId)} onIncomodou={onIncomodou} />
          )}
        </div>
        <div className="lesson-prose cv-fala">{corpo}</div>
        {mensagem.jogo ? <JogoCitado jogo={mensagem.jogo} /> : null}
        <AttachmentList attachments={mensagem.attachments} />
        {mensagem.pending ? <SeloDaEspera /> : null}
      </div>
    </li>
  )
}

function JogoCitado({ jogo }: { jogo: HubJogoCitado }) {
  return (
    <a
      href={`/jogar/${encodeURIComponent(jogo.playId)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="relative block w-full max-w-80 overflow-hidden rounded-2xl focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
    >
      <CapaDoJogo capa={jogo.capa} className="aspect-[3/2] w-full" />
      <span className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-xl bg-white px-3 py-2 font-black">
        <Play className="size-5 shrink-0" strokeWidth={2.8} aria-hidden />
        <span className="min-w-0 truncate">Jogar {jogo.titulo}</span>
      </span>
    </a>
  )
}

function OpcoesDaMensagem({ quem, onIncomodou }: { quem: string; onIncomodou: () => void }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!aberto) return
    const fora = (event: PointerEvent) => {
      if (!caixa.current?.contains(event.target as Node)) setAberto(false)
    }
    const tecla = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])
  return (
    <span ref={caixa} className="relative">
      <button
        ref={botao}
        type="button"
        aria-label={`Opções da mensagem de ${quem}`}
        aria-expanded={aberto}
        onClick={() => setAberto((atual) => !atual)}
        className="grid size-12 place-items-center rounded-2xl text-(--sz-ink) hover:bg-[#eff3f9]"
      >
        <Ellipsis className="size-6" strokeWidth={3} aria-hidden />
      </button>
      {aberto ? (
        <button
          type="button"
          onClick={() => {
            setAberto(false)
            onIncomodou()
          }}
          className="absolute top-full right-0 z-20 mt-1 flex min-h-14 w-max items-center gap-3 rounded-2xl bg-white px-4 font-black text-lg shadow-[0_0_0_2px_var(--sz-line),0_6px_0_2px_var(--sz-card-step)]"
        >
          <Shield className="size-5 text-[#c8246f]" strokeWidth={2.6} aria-hidden />
          Avisar a equipe
        </button>
      ) : null}
    </span>
  )
}

function ConversaDoClube({
  conteudo,
  thread,
  voz,
  onResponder,
}: {
  conteudo: KidsSpaceContentProps
  thread: HubThreadView
  voz: boolean
  onResponder: Envio<MensagemNova>
}) {
  const { context, discussion, composer } = conteudo
  const { viewerId } = context
  const [texto, setTexto] = useState('')
  const [playId, setPlayId] = useState<string | null>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const jogo = composer.myGames?.find((item) => item.playId === playId) ?? null
  const nao = !context.space.canInteract
    ? 'Aqui você pode ler as conversas.'
    : thread.isLocked
      ? 'Esta conversa já terminou.'
      : !discussion.canReply
        ? 'Aqui só a equipe escreve.'
        : null
  async function enviar(frase: string, comJogo: string | null) {
    const corpo = frase.trim()
    if (!corpo || enviando) return
    setEnviando(true)
    setErro(null)
    const falha = await onResponder({ texto: corpo, playId: comJogo })
    setEnviando(false)
    if (falha !== null) {
      setErro(falha)
      return
    }
    // A frase pronta não apaga o que a criança estava escrevendo.
    if (frase === texto) {
      setTexto('')
      setPlayId(null)
    }
  }
  const corpoIgualAoTitulo = semMarcas(thread.body) === semMarcas(thread.title)
  return (
    <>
      <AltoDaPagina
        titulo={thread.title}
        fala={['Uma conversa do Clube.', 'Toque no Ouvir de cada mensagem para escutar.']}
        voltar={{ label: 'Voltar para o Clube', onClick: discussion.onBackFromThread }}
        levaOFoco
      />
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {thread.body.trim() || thread.jogo ? (
          <MensagemDaConversa
            mensagem={thread}
            texto={corpoIgualAoTitulo ? thread.title : thread.body}
            viewerId={viewerId}
            onIncomodou={() => discussion.onReport('threads', thread.id)}
          />
        ) : null}
        {discussion.comments.map((comentario) => (
          <MensagemDaConversa
            key={comentario.id}
            mensagem={comentario}
            texto={comentario.body}
            viewerId={viewerId}
            onIncomodou={() => discussion.onReport('comments', comentario.id)}
          />
        ))}
      </ul>
      {discussion.commentsHasMore ? (
        <button
          type="button"
          onClick={discussion.onLoadMoreComments}
          disabled={discussion.loadingMoreComments}
          className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
        >
          {discussion.loadingMoreComments ? 'Buscando' : 'Ver mais mensagens'}
        </button>
      ) : null}
      {nao ? (
        <p className="fx-carta-plana m-0 p-5 text-center font-extrabold text-lg">{nao}</p>
      ) : (
        <form
          aria-label="Responder na conversa"
          className="fx-carta flex flex-col gap-3.5 p-4 md:p-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (!falando) void enviar(texto, playId)
          }}
        >
          <div role="group" aria-label="Frases prontas" className="flex flex-wrap gap-3">
            {FRASES_DO_CLUBE.map((frase) => (
              <button
                key={frase}
                type="button"
                disabled={enviando}
                onClick={() => void enviar(frase, null)}
                className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg disabled:opacity-60"
              >
                {frase}
              </button>
            ))}
          </div>
          <CaixaComFala
            id="clube-resposta"
            rotulo="Sua mensagem"
            dica="Escreva aqui"
            valor={texto}
            onMudar={setTexto}
            onOcupado={setFalando}
            viewerId={viewerId}
            voz={voz}
            linhas={2}
            maximo={2000}
          />
          {jogo ? (
            <JogoEscolhido jogo={jogo} onTirar={() => setPlayId(null)} />
          ) : escolhendo ? (
            <EscolherJogo
              jogos={composer.myGames}
              onEscolher={(id) => {
                setPlayId(id)
                setEscolhendo(false)
              }}
            />
          ) : null}
          {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-expanded={escolhendo}
              onClick={() => {
                composer.onLoadMyGames()
                setEscolhendo((atual) => !atual)
              }}
              className="fx-botao fx-botao--ex fx-botao--branco"
            >
              <Gamepad2 className="size-6" strokeWidth={2.4} aria-hidden />
              Mostrar um jogo
            </button>
            <button
              type="submit"
              disabled={!texto.trim() || enviando || falando}
              className="fx-botao fx-botao--ex disabled:opacity-50 sm:ml-auto"
              style={tom('rosa')}
            >
              <Send className="size-6" strokeWidth={2.4} aria-hidden />
              {enviando ? 'Enviando' : 'Enviar'}
            </button>
          </div>
        </form>
      )}
    </>
  )
}

function JogoEscolhido({ jogo, onTirar }: { jogo: HubMyThreadView; onTirar: () => void }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[1.125rem] bg-[#eff3f9] p-2.5">
      <CapaDoJogo capa={jogo.coverImageUrl ?? null} className="aspect-[3/2] w-24" />
      <span className="min-w-0 flex-1 font-black text-lg [overflow-wrap:anywhere]">
        {jogo.title}
      </span>
      <button
        type="button"
        onClick={onTirar}
        aria-label={`Tirar ${jogo.title}`}
        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white"
      >
        <X className="size-6" strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}

function EscolherJogo({
  jogos,
  onEscolher,
}: {
  jogos: HubMyThreadView[] | null
  onEscolher: (playId: string) => void
}) {
  if (jogos === null) return <EsqueletoDeLinhas frase="Buscando os seus jogos" quantas={1} />
  if (jogos.length === 0)
    return (
      <p
        role="status"
        className="m-0 rounded-[1.125rem] bg-[#eff3f9] px-5 py-3.5 font-extrabold text-lg"
      >
        Você ainda não tem um jogo no Mural.
      </p>
    )
  return (
    <div role="group" aria-label="Escolha um jogo seu" className="grid gap-3 sm:grid-cols-3">
      {jogos.map((jogo) => (
        <button
          key={jogo.id}
          type="button"
          onClick={() => jogo.playId && onEscolher(jogo.playId)}
          className="cv-opcao flex-col items-stretch p-2.5 text-left"
        >
          <CapaDoJogo capa={jogo.coverImageUrl ?? null} className="aspect-[3/2] w-full" />
          <span className="line-clamp-2 font-black text-lg leading-tight">{jogo.title}</span>
        </button>
      ))}
    </div>
  )
}

/** Os começos de conversa: as mesmas frases que o Clube já sugere nas outras faixas. */
const FRASES_DE_COMECO = [
  'Olha o jogo que eu criei!',
  'Preciso de uma ajuda com o meu projeto',
  'Qual é o seu jogo favorito?',
  'Tive uma ideia e quero mostrar!',
] as const

const SOBRE = 'Sobre o que você quer falar?'

function JanelaDaConversaNova({
  jeito,
  canais,
  canalInicial,
  jogos,
  onLerJogos,
  viewerId,
  voz,
  onFechar,
  onComecar,
}: {
  jeito: 'jogo' | 'falar' | 'frase' | 'escrever'
  canais: readonly HubChannelView[]
  canalInicial: HubChannelView
  jogos: HubMyThreadView[] | null
  onLerJogos: () => void
  viewerId: string
  voz: boolean
  onFechar: () => void
  onComecar: Envio<ConversaNova>
}) {
  const [canalId, setCanalId] = useState(canalInicial.id)
  const [titulo, setTitulo] = useState(jeito === 'jogo' ? FRASES_DE_COMECO[0] : '')
  const [resto, setResto] = useState('')
  const [playId, setPlayId] = useState<string | null>(null)
  const [escolhendo, setEscolhendo] = useState(jeito === 'jogo')
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const jogo = jogos?.find((item) => item.playId === playId) ?? null
  // biome-ignore lint/correctness/useExhaustiveDependencies: lê os jogos uma vez, ao abrir por aqui.
  useEffect(() => {
    if (jeito === 'jogo') onLerJogos()
  }, [])
  async function comecar() {
    const canal = canais.find((item) => item.id === canalId)
    if (!canal || !titulo.trim() || enviando || falando) return
    setEnviando(true)
    setErro(null)
    const falha = await onComecar({
      canal,
      titulo: titulo.trim(),
      // O resto é opcional: sem ele, a conversa é o próprio título.
      texto: resto.trim() || titulo.trim(),
      playId,
    })
    if (falha !== null) {
      setErro(falha)
      setEnviando(false)
    }
  }
  return (
    <JanelaConvivio
      titulo={SOBRE}
      ouvir={[SOBRE, 'Escolha o assunto. Depois, escreva o título ou toque em uma frase pronta.']}
      icone={MessageCircle}
      cor="rosa"
      onFechar={() => {
        if (!enviando) onFechar()
      }}
      largura="max-w-[51.25rem]"
    >
      {canais.length > 1 ? (
        <div className="cv-rosa">
          <OpcoesComFigura
            legenda="O assunto"
            opcoes={canais.map((canal, i) => ({
              valor: canal.id,
              rotulo: canal.name,
              ...figuraDoCanal(canal.slug, i),
            }))}
            valor={canalId}
            onEscolher={setCanalId}
            className="sm:grid-cols-3"
          />
        </div>
      ) : null}
      {jeito === 'frase' ? (
        <div role="group" aria-label="Frases prontas" className="flex flex-wrap gap-2.5">
          {FRASES_DE_COMECO.map((frase) => (
            <button
              key={frase}
              type="button"
              aria-pressed={titulo === frase}
              onClick={() => setTitulo(frase)}
              className="cv-opcao min-h-12 px-4 font-black text-lg"
            >
              {frase}
            </button>
          ))}
        </div>
      ) : null}
      <CaixaComFala
        id="clube-titulo"
        rotulo="O título"
        rotuloVisivel
        valor={titulo}
        onMudar={(valor) => setTitulo(valor.replace(/\n+/g, ' '))}
        onOcupado={setFalando}
        viewerId={viewerId}
        voz={voz}
        linhas={1}
        maximo={120}
      />
      <CaixaComFala
        id="clube-resto"
        rotulo="Conte o resto aqui, se quiser"
        rotuloVisivel
        valor={resto}
        onMudar={setResto}
        onOcupado={setFalando}
        viewerId={viewerId}
        voz={voz}
        maximo={2000}
      />
      {jogo ? (
        <JogoEscolhido jogo={jogo} onTirar={() => setPlayId(null)} />
      ) : escolhendo ? (
        <EscolherJogo jogos={jogos} onEscolher={setPlayId} />
      ) : (
        <button
          type="button"
          onClick={() => {
            onLerJogos()
            setEscolhendo(true)
          }}
          className="fx-botao fx-botao--ex fx-botao--branco self-start"
        >
          <Gamepad2 className="size-6" strokeWidth={2.4} aria-hidden />
          Mostrar um jogo junto
        </button>
      )}
      {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
      <button
        type="button"
        onClick={() => void comecar()}
        disabled={!titulo.trim() || enviando || falando}
        className="fx-botao fx-botao--ex w-full disabled:opacity-50"
        style={tom('rosa')}
      >
        <Send className="size-6" strokeWidth={2.4} aria-hidden />
        {enviando ? 'Enviando' : 'Começar a conversa'}
      </button>
    </JanelaConvivio>
  )
}

const COMBINADOS_DO_EXPLORADOR = [
  { icone: Heart, cor: 'rosa', texto: 'Fale com carinho' },
  { icone: Shield, cor: 'estudio', texto: 'Não conte seu nome completo, escola ou endereço' },
  { icone: HandHeart, cor: 'aprender', texto: 'Não combine encontros. Fale só por aqui' },
  { icone: LifeBuoy, cor: 'ajuda', texto: 'Algo incomodou? Avise a equipe' },
] as const

/** Os combinados abrem sozinhos na primeira visita (a mesma marca das outras faixas). */
function Combinados({ viewerId }: { viewerId: string }) {
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    try {
      if (viewerId && !localStorage.getItem(combinadosDoClubeKey(viewerId))) setAberto(true)
    } catch {
      // Sem armazenamento, a janela só não abre sozinha.
    }
  }, [viewerId])
  function fechar() {
    setAberto(false)
    try {
      localStorage.setItem(combinadosDoClubeKey(viewerId), '1')
    } catch {
      // Sem armazenamento, abre de novo na próxima visita.
    }
  }
  const titulo = 'Nossos combinados'
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
      >
        <BookOpen className="size-5" strokeWidth={2.4} aria-hidden />
        Combinados
      </button>
      {aberto ? (
        <JanelaConvivio
          titulo={titulo}
          ouvir={[titulo, ...COMBINADOS_DO_EXPLORADOR.map((item) => item.texto)]}
          onFechar={fechar}
          figura={<KidsMascot expression="speaking" className="size-20 md:size-[7.75rem]" />}
        >
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
            {COMBINADOS_DO_EXPLORADOR.map((item) => (
              <li
                key={item.texto}
                className="flex items-center gap-4 rounded-[1.375rem] bg-[#eff3f9] px-4 py-3.5"
              >
                <Ladrilho
                  icone={item.icone}
                  cor={item.cor}
                  className="size-12 rounded-[1.125rem] md:size-14"
                />
                <span className="sz-display min-w-0 flex-1 text-xl leading-tight md:text-2xl">
                  {item.texto}
                </span>
                <OuvirRedondo textos={[item.texto]} rotulo={`Ouvir: ${item.texto}`} />
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={fechar}
            className="fx-botao fx-botao--ex w-full"
            style={tom('rosa')}
          >
            <Check className="size-6" strokeWidth={3} aria-hidden />
            Vamos lá!
          </button>
        </JanelaConvivio>
      ) : null}
    </>
  )
}
