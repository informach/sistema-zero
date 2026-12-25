'use client'

import { RESPOSTAS_DO_RECADO } from '@sistemazero/core/mural/frases'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import { refreshTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import {
  Blocks,
  BookOpen,
  ChevronRight,
  Coins,
  Eye,
  House,
  LifeBuoy,
  type LucideIcon,
  Mail,
  MessageCircle,
  Pencil,
  Play,
  Pointer,
  RefreshCw,
  RotateCw,
  Send,
  Shield,
  Smile,
  Type,
  User,
  Video,
  WifiOff,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { AvatarWithAura } from '@/components/kids/avatar-with-aura'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsMascot } from '@/components/kids/mascot'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { TeacherThreadContext, TeacherThreadSummaryView, TeacherThreadView } from '@/lib/types'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { semMarcas } from './convivio-clube'
import {
  CaixaComFala,
  CapaDoJogo,
  type CorDaPeca,
  ErroDaPeca,
  EstadoDaLista,
  JanelaConvivio,
  OpcoesComFigura,
  OuvirTexto,
  RostoDaEquipe,
} from './convivio-pecas'
import type { FiguraDoRecado } from './convivio-tipos'
import { ExploradorSecao, Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * Os Recados do Explorador (7 e 8 anos, proposta de 24/12/2026): o que a equipe respondeu, o pedido
 * de ajuda e o "Algo me incomodou", cada um na sua página. As mesmas leituras e rotas das outras
 * faixas; aqui a criança escolhe com figura, responde com uma frase pronta, fala ou escreve.
 */

const RECADOS = '/recados'
const PEDIR_AJUDA = '/recados/pedir-ajuda'
const ME_INCOMODOU = '/recados/me-incomodou'
const VOLTAR = voltarPara(RECADOS)

const SOBRE: Record<TeacherThreadContext, { rotulo: string; icone: LucideIcon; cor: CorDaPeca }> = {
  lesson_section: { rotulo: 'Sua dúvida', icone: BookOpen, cor: 'aprender' },
  studio_submission: { rotulo: 'Seu jogo', icone: Blocks, cor: 'estudio' },
  mural_publication: { rotulo: 'Seu jogo', icone: Blocks, cor: 'estudio' },
  general: { rotulo: 'Recado', icone: Mail, cor: 'criar' },
  pinta_recovery: { rotulo: 'Seu desenho', icone: Pencil, cor: 'pinta' },
  workshop_occurrence: { rotulo: 'Oficina', icone: Video, cor: 'espaco' },
}
const SEM_TITULO = 'Conversa com a equipe'

function Atalho({
  href,
  titulo,
  texto,
  icone,
  amarelo = false,
}: {
  href: string
  titulo: string
  texto?: string
  icone: LucideIcon
  amarelo?: boolean
}) {
  const Icone = icone
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        'flex items-center gap-5 p-5 text-(--sz-ink) focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4',
        amarelo ? 'rounded-[1.75rem] bg-(--sz-yellow) shadow-[0_6px_0_#b98100]' : 'fx-carta',
      )}
    >
      {amarelo ? (
        <span
          aria-hidden
          className="grid size-14 shrink-0 place-items-center rounded-[1.25rem] bg-white shadow-[0_3px_0_#d6deea] md:size-16"
        >
          <Icone className="size-8" strokeWidth={2.2} />
        </span>
      ) : (
        <Ladrilho icone={icone} cor="rosa" className="size-14 rounded-[1.25rem] md:size-16" />
      )}
      <span className="min-w-0 flex-1">
        <span className="sz-display block text-2xl leading-tight md:text-[1.75rem]">{titulo}</span>
        {texto ? (
          <span className="block font-extrabold text-(--sz-ink-muted) text-lg">{texto}</span>
        ) : null}
      </span>
      <ChevronRight className="size-7 shrink-0" strokeWidth={3} aria-hidden />
    </Link>
  )
}

// ── A lista ─────────────────────────────────────────────────────────────────

interface PedidoDeAjuda {
  id: string
  title: string
  state: 'route_pending' | 'delivering' | 'delivered' | 'canceled'
  body: string | null
  version: number
}
type RespostaDoPedido =
  | { state: 'delivered'; requestId: string; conversationId: string }
  | { state: 'route_pending'; requestId: string; version: number }
  | { state: 'canceled'; requestId: string }

export function ExploradorRecados({
  recados,
  proxima,
  figuras,
  numerosDoAlto,
}: {
  /** `null` = os recados não vieram agora (o resto da página funciona). */
  recados: readonly TeacherThreadSummaryView[] | null
  proxima: string | null
  figuras: Readonly<Record<string, FiguraDoRecado>>
  /** Dias, moedas e XP, no alto da página. */
  numerosDoAlto?: ReactNode
}) {
  const router = useRouter()
  const [lista, setLista] = useState(recados)
  const [cursor, setCursor] = useState(proxima)
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  useEffect(() => {
    setLista(recados)
    setCursor(proxima)
  }, [recados, proxima])

  async function verMais() {
    if (cursor === null || buscando) return
    setBuscando(true)
    setErro(null)
    try {
      const pagina = await apiGet<{
        threads: TeacherThreadSummaryView[]
        nextCursor: string | null
      }>(`/api/members/teacher-threads?before=${encodeURIComponent(cursor)}`)
      setLista((atual) => [
        ...(atual ?? []),
        ...pagina.threads.filter((novo) => !atual?.some((item) => item.id === novo.id)),
      ])
      setCursor(pagina.nextCursor)
    } catch {
      setErro('Os outros recados não vieram agora. Tente de novo.')
    } finally {
      setBuscando(false)
    }
  }

  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <AltoDaPagina
        titulo="Recados"
        fala={['Recados.', 'Aqui a equipe fala com você.', 'Você também pode pedir ajuda.']}
        numeros={numerosDoAlto}
      />
      <div className="grid gap-5 md:grid-cols-2">
        <Atalho href={PEDIR_AJUDA} titulo="Preciso de ajuda" icone={LifeBuoy} amarelo />
        <Atalho href={ME_INCOMODOU} titulo="Algo me incomodou" icone={Shield} />
      </div>
      <PedidosEsperando />
      {lista === null ? (
        <EstadoDaLista
          pose="thinking"
          titulo="Os recados não vieram agora."
          texto="O resto da página funciona."
        >
          <button
            type="button"
            onClick={() => router.refresh()}
            className="fx-botao fx-botao--ex"
            style={tom('rosa')}
          >
            <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
            Tentar de novo
          </button>
        </EstadoDaLista>
      ) : lista.length === 0 ? (
        <EstadoDaLista
          pose="sleeping"
          grande
          titulo="Tudo tranquilo por aqui."
          texto="Quando a equipe responder, aparece aqui."
        />
      ) : (
        <ExploradorSecao id="recados-da-equipe" titulo="Da equipe para você">
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {lista.map((recado) => (
              <CartaoDoRecado
                key={recado.id}
                recado={recado}
                capa={figuras[recado.id]?.capa ?? null}
              />
            ))}
          </ul>
          {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
          {cursor !== null ? (
            <button
              type="button"
              onClick={() => void verMais()}
              disabled={buscando}
              className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
            >
              {buscando ? 'Buscando' : 'Ver mais recados'}
            </button>
          ) : null}
        </ExploradorSecao>
      )}
    </KidsBand>
  )
}

function CartaoDoRecado({
  recado,
  capa,
}: {
  recado: TeacherThreadSummaryView
  capa: string | null
}) {
  const sobre = SOBRE[recado.contextType]
  return (
    <li>
      <Link
        href={`${RECADOS}/${recado.id}`}
        prefetch={false}
        className={cn(
          'fx-carta flex items-center gap-4 p-3.5 text-(--sz-ink) focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4 md:pr-5',
          recado.unread && 'shadow-[0_0_0_4px_var(--sz-yellow),0_5px_0_4px_#b98100]',
        )}
      >
        <span className="grid w-20 shrink-0 place-items-center md:w-[8.25rem]">
          {capa ? (
            <CapaDoJogo capa={capa} className="aspect-[11/8] w-full rounded-[1.125rem]" />
          ) : (
            <Ladrilho
              icone={sobre.icone}
              cor={sobre.cor}
              className="size-16 rounded-[1.25rem] md:size-[4.75rem]"
            />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2.5 font-extrabold text-(--sz-ink-muted) text-lg">
            {sobre.rotulo}
            {recado.unread ? (
              <span className="rounded-full bg-(--sz-yellow) px-3.5 py-0.5 font-black text-(--sz-ink) text-base">
                Novo
              </span>
            ) : null}
          </span>
          <span className="sz-display line-clamp-2 text-2xl leading-tight [overflow-wrap:anywhere]">
            {recado.title ?? SEM_TITULO}
          </span>
          {recado.lastMessagePreview ? (
            <span className="line-clamp-2 font-extrabold text-lg leading-snug [overflow-wrap:anywhere]">
              {recado.lastMessageRole === 'student' ? 'Você: ' : ''}
              {semMarcas(recado.lastMessagePreview)}
            </span>
          ) : null}
        </span>
        <Ladrilho
          icone={Pointer}
          cor={sobre.cor}
          className="size-13 rounded-[1.125rem] max-sm:hidden"
        />
      </Link>
    </li>
  )
}

const NAO_FOI = 'Não foi ainda. Ficou guardado aqui.'

/** Os pedidos que o servidor guardou e ainda não entregou ("Esperando para enviar"). */
function PedidosEsperando() {
  const router = useRouter()
  const [pedidos, setPedidos] = useState<readonly PedidoDeAjuda[]>([])
  const [mudando, setMudando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null)
  const ler = useCallback(async () => {
    try {
      const pagina = await apiGet<{ requests: PedidoDeAjuda[] }>('/api/members/help-requests')
      setPedidos(
        pagina.requests.filter(
          (item) => item.state === 'route_pending' || item.state === 'delivering',
        ),
      )
    } catch {
      // Sem a lista dos guardados, os recados continuam; a próxima visita lê de novo.
    }
  }, [])
  useEffect(() => {
    void ler()
  }, [ler])

  async function mudar(pedido: PedidoDeAjuda, acao: 'retry' | 'cancel') {
    if (mudando) return
    setMudando(pedido.id)
    setAviso(null)
    try {
      const resposta = await apiSend<RespostaDoPedido>(
        `/api/members/help-requests/${pedido.id}/${acao}`,
        'POST',
        { expectedVersion: pedido.version },
      )
      if (resposta.state === 'delivered') {
        setAviso({ erro: false, texto: 'Seu pedido foi! A equipe responde nos seus Recados.' })
        router.refresh()
      } else if (acao === 'cancel') setAviso({ erro: false, texto: 'Pronto, não vai ser enviado.' })
      else setAviso({ erro: false, texto: NAO_FOI })
    } catch {
      setAviso({ erro: true, texto: 'Não deu agora. Tente de novo.' })
    } finally {
      setMudando(null)
      await ler()
    }
  }

  if (pedidos.length === 0 && !aviso) return null
  return (
    <ExploradorSecao id="recados-esperando" titulo="Esperando para enviar">
      {aviso?.erro ? <ErroDaPeca>{aviso.texto}</ErroDaPeca> : null}
      {aviso && !aviso.erro ? (
        <p role="status" className="fx-carta-plana m-0 p-4 font-extrabold text-lg">
          {aviso.texto}
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {pedidos.map((pedido) => {
          const texto = pedido.body?.trim() || pedido.title
          return (
            <li key={pedido.id} className="fx-carta flex flex-wrap items-center gap-4 p-5">
              <Ladrilho
                icone={WifiOff}
                cor="ajuda"
                className="size-14 rounded-[1.25rem] md:size-[4.25rem]"
              />
              <div className="min-w-0 flex-[1_1_14rem]">
                <p className="sz-display m-0 line-clamp-2 text-2xl leading-tight [overflow-wrap:anywhere]">
                  {texto}
                </p>
                <p className="m-0 font-extrabold text-lg">
                  {pedido.state === 'delivering' ? 'Enviando' : NAO_FOI}
                </p>
              </div>
              <OuvirTexto texto={texto} rotulo="Ouvir o pedido" />
              {pedido.state === 'route_pending' ? (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void mudar(pedido, 'cancel')}
                    disabled={mudando !== null}
                    className="fx-botao fx-botao--ex fx-botao--branco disabled:opacity-60"
                  >
                    <X className="size-6" strokeWidth={3} aria-hidden />
                    Não enviar
                  </button>
                  <button
                    type="button"
                    onClick={() => void mudar(pedido, 'retry')}
                    disabled={mudando !== null}
                    className="fx-botao fx-botao--ex disabled:opacity-60"
                    style={tom('estudio')}
                  >
                    <Send className="size-6" strokeWidth={2.4} aria-hidden />
                    {mudando === pedido.id ? 'Enviando' : 'Enviar de novo'}
                  </button>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </ExploradorSecao>
  )
}

// ── Um recado aberto ────────────────────────────────────────────────────────

export function ExploradorRecadoAberto({
  threadId,
  viewerId,
  voz,
  figura,
  foto,
}: {
  threadId: string
  viewerId: string | null
  voz: boolean
  figura: FiguraDoRecado | null
  /** O avatar da criança. */
  foto: string | null
}) {
  const [conversa, setConversa] = useState<TeacherThreadView | null>(null)
  const [estado, setEstado] = useState<'lendo' | 'pronto' | 'falhou' | 'sumiu'>('lendo')
  const [antigas, setAntigas] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const ler = useCallback(async () => {
    setEstado('lendo')
    try {
      setConversa(await apiGet<TeacherThreadView>(`/api/members/teacher-threads/${threadId}`))
      setEstado('pronto')
      // A leitura fica marcada em segundo plano: se falhar, o selo "Novo" só demora a sair.
      apiSend(`/api/members/teacher-threads/${threadId}/read`, 'POST')
        .then(refreshTeacherUnread)
        .catch(() => {})
    } catch (causa) {
      setEstado((causa as ApiError)?.status === 404 ? 'sumiu' : 'falhou')
    }
  }, [threadId])
  useEffect(() => {
    void ler()
  }, [ler])

  async function verAntigas() {
    if (!conversa?.nextCursor || antigas) return
    setAntigas(true)
    setErro(null)
    try {
      const antes = await apiGet<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}?before=${encodeURIComponent(conversa.nextCursor)}`,
      )
      setConversa((atual) =>
        atual ? { ...antes, messages: [...antes.messages, ...atual.messages] } : antes,
      )
    } catch {
      setErro('As mensagens antigas não vieram agora. Tente de novo.')
    } finally {
      setAntigas(false)
    }
  }

  const aula = [...(conversa?.messages ?? [])]
    .reverse()
    .find((item) => item.helpContext)?.helpContext
  const sobre = conversa ? SOBRE[conversa.contextType] : null
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <AltoDaPagina
        titulo={conversa ? (conversa.title ?? SEM_TITULO) : 'Recado'}
        fala={['Um recado da equipe.', 'Toque no Ouvir de cada mensagem para escutar.']}
        voltar={VOLTAR}
      >
        {figura?.jogar ? (
          <a
            href={figura.jogar}
            target="_blank"
            rel="noopener noreferrer"
            className="fx-botao fx-botao--ex"
            style={tom('estudio')}
          >
            <Play className="size-6" strokeWidth={2.6} aria-hidden />
            Abrir o jogo
          </a>
        ) : aula ? (
          <a
            href={`/cursos/${encodeURIComponent(aula.courseSlug)}/aulas/${encodeURIComponent(aula.lessonId)}#section=${encodeURIComponent(aula.sectionId)}`}
            className="fx-botao fx-botao--ex"
            style={tom('aprender')}
          >
            <BookOpen className="size-6" strokeWidth={2.4} aria-hidden />
            Abrir a aula
          </a>
        ) : null}
      </AltoDaPagina>
      {estado === 'lendo' ? (
        <EsqueletoDeLinhas frase="Abrindo o recado" quantas={2} />
      ) : estado === 'sumiu' ? (
        <EstadoDaLista
          pose="thinking"
          titulo="Este recado não está mais aqui."
          texto="Os outros continuam nos seus Recados."
        >
          <Link
            href={RECADOS}
            prefetch={false}
            className="fx-botao fx-botao--ex"
            style={tom('estudio')}
          >
            <Mail className="size-6" strokeWidth={2.4} aria-hidden />
            Ver os Recados
          </Link>
        </EstadoDaLista>
      ) : estado === 'falhou' || !conversa ? (
        <EstadoDaLista pose="thinking" titulo="O recado não abriu agora.">
          <button
            type="button"
            onClick={() => void ler()}
            className="fx-botao fx-botao--ex"
            style={tom('rosa')}
          >
            <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
            Tentar de novo
          </button>
        </EstadoDaLista>
      ) : (
        <div
          className={cn(
            'grid items-start gap-7',
            figura?.capa && 'lg:grid-cols-[minmax(0,23.75rem)_minmax(0,1fr)]',
          )}
        >
          {figura?.capa ? (
            <CapaDoJogo
              capa={figura.capa}
              className="aspect-[4/3] w-full max-w-[23.75rem] rounded-[1.75rem]"
            />
          ) : null}
          <div className="flex min-w-0 flex-col gap-6">
            {sobre && !figura?.capa ? (
              <p className="m-0 flex items-center gap-3 font-extrabold text-(--sz-ink-muted) text-lg">
                <Ladrilho icone={sobre.icone} cor={sobre.cor} className="size-12 rounded-2xl" />
                {sobre.rotulo}
              </p>
            ) : null}
            {conversa.nextCursor ? (
              <button
                type="button"
                onClick={() => void verAntigas()}
                disabled={antigas}
                className="fx-botao fx-botao--ex fx-botao--branco self-center disabled:opacity-60"
              >
                {antigas ? 'Buscando' : 'Ver mensagens antigas'}
              </button>
            ) : null}
            {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
            <ul className="m-0 flex list-none flex-col gap-5 p-0">
              {conversa.messages.map((mensagem) =>
                mensagem.authorRole === 'student' ? (
                  <li key={mensagem.id} className="flex items-start justify-end gap-3.5">
                    <p className="m-0 min-w-0 max-w-[34rem] whitespace-pre-wrap rounded-3xl bg-[#1d5bf0] px-5 py-3.5 font-extrabold text-white text-xl leading-snug [overflow-wrap:anywhere]">
                      <span className="sr-only">Você: </span>
                      {mensagem.body}
                    </p>
                    <AvatarWithAura photoUrl={foto} name={null} size="lg" />
                  </li>
                ) : (
                  <li key={mensagem.id} className="flex items-start gap-4">
                    <RostoDaEquipe className="size-14 md:size-20" />
                    <div className="fx-balao flex min-w-0 flex-1 items-center gap-4 px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <p className="m-0 font-extrabold text-(--sz-ink-muted)">A equipe</p>
                        <div className="lesson-prose cv-fala">{renderMarkdown(mensagem.body)}</div>
                      </div>
                      <OuvirTexto texto={semMarcas(mensagem.body)} rotulo="Ouvir o recado" />
                    </div>
                  </li>
                ),
              )}
            </ul>
            <Responder
              threadId={threadId}
              viewerId={viewerId}
              voz={voz}
              onRespondeu={setConversa}
            />
          </div>
        </div>
      )}
    </KidsBand>
  )
}

function Responder({
  threadId,
  viewerId,
  voz,
  onRespondeu,
}: {
  threadId: string
  viewerId: string | null
  voz: boolean
  onRespondeu: (conversa: TeacherThreadView) => void
}) {
  const [texto, setTexto] = useState('')
  const [falado, setFalado] = useState(false)
  const [falando, setFalando] = useState(false)
  const [escrevendo, setEscrevendo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const pendente = useRef(new PendingLearningOperation())
  const caixa = useRef<HTMLTextAreaElement>(null)
  const aberta = escrevendo || texto.trim() !== ''

  async function enviar(corpo: string, spoken: boolean) {
    const body = corpo.trim()
    if (!body || enviando || falando) return
    setEnviando(true)
    setErro(null)
    const operacao = pendente.current.capture(`conversation:${threadId}`, { body, spoken })
    try {
      const nova = await apiSend<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}/messages`,
        'POST',
        { id: operacao.operationId, body, spoken },
      )
      pendente.current.confirmed(operacao.operationId)
      onRespondeu(nova)
      refreshTeacherUnread()
      if (corpo === texto) {
        setTexto('')
        setFalado(false)
        setEscrevendo(false)
      }
    } catch {
      setErro('Não foi agora. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section aria-labelledby="recado-responder" className="fx-carta flex flex-col gap-3.5 p-5">
      <h2 id="recado-responder" className="sz-display m-0 text-2xl">
        Responder
      </h2>
      <div role="group" aria-label="Respostas prontas" className="flex flex-wrap gap-3">
        {RESPOSTAS_DO_RECADO.map((resposta) => (
          <button
            key={resposta}
            type="button"
            onClick={() => void enviar(resposta, false)}
            disabled={enviando || falando}
            className="fx-botao fx-botao--ex fx-botao--branco disabled:opacity-60"
          >
            {resposta}
          </button>
        ))}
      </div>
      {aberta ? (
        <>
          <label htmlFor="recado-resposta" className="sr-only">
            Sua resposta
          </label>
          <textarea
            ref={caixa}
            id="recado-resposta"
            value={texto}
            onChange={(event) => {
              setTexto(event.target.value)
              if (!event.target.value.trim()) setFalado(false)
            }}
            placeholder="Escreva aqui"
            maxLength={1000}
            rows={3}
            className="cv-caixa"
          />
        </>
      ) : null}
      {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
      <div className="flex flex-wrap items-start gap-3">
        {voz ? (
          <VoiceInputButton
            teamMessage
            className="cv-falar cv-falar--rosa"
            viewerId={viewerId}
            value={texto}
            maxLength={1000}
            onChange={setTexto}
            onSpoken={() => setFalado(true)}
            onBusyChange={setFalando}
            textareaId="recado-resposta"
            disabled={enviando}
          />
        ) : null}
        {aberta ? (
          <button
            type="button"
            onClick={() => void enviar(texto, falado)}
            disabled={!texto.trim() || enviando || falando}
            className="fx-botao fx-botao--ex disabled:opacity-50"
            style={tom('estudio')}
          >
            <Send className="size-6" strokeWidth={2.4} aria-hidden />
            {enviando ? 'Enviando' : 'Enviar'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setEscrevendo(true)
              requestAnimationFrame(() => caixa.current?.focus())
            }}
            className="fx-botao fx-botao--ex fx-botao--branco"
          >
            <Type className="size-6" strokeWidth={2.4} aria-hidden />
            Escrever
          </button>
        )}
      </div>
    </section>
  )
}

// ── Preciso de ajuda ────────────────────────────────────────────────────────

const ASSUNTOS = [
  { valor: 'jogo', rotulo: 'Meu jogo', icone: Blocks, cor: 'estudio' },
  { valor: 'desenho', rotulo: 'Meu desenho', icone: Pencil, cor: 'criar' },
  { valor: 'aula', rotulo: 'Minha aula', icone: BookOpen, cor: 'aprender' },
  { valor: 'moedas', rotulo: 'Moedas e prêmios', icone: Coins, cor: 'ajuda' },
  { valor: 'abrir', rotulo: 'Algo não abre', icone: RefreshCw, cor: 'espaco' },
  { valor: 'outra', rotulo: 'É outra coisa', icone: MessageCircle, cor: 'molda' },
] as const
type Assunto = (typeof ASSUNTOS)[number]['valor']

/** O que a equipe lê: o que a criança contou e o assunto tocado. Só o assunto já é um pedido. */
export function textoDoPedido(assunto: Assunto | null, conto: string): string {
  const rotulo = ASSUNTOS.find((item) => item.valor === assunto)?.rotulo
  const texto = conto.trim()
  if (!rotulo) return texto
  return texto ? `${texto}\n\nAssunto: ${rotulo}` : `Preciso de ajuda. Assunto: ${rotulo}`
}

/** A mesma operação em cada nova tentativa do mesmo texto: o servidor não duplica o envio. */
function useOperacao() {
  const atual = useRef<{ chave: string; texto: string } | null>(null)
  return {
    chave(texto: string) {
      if (atual.current?.texto !== texto) atual.current = { chave: crypto.randomUUID(), texto }
      return atual.current.chave
    },
    pronta() {
      atual.current = null
    },
  }
}

const EQUIPE_RESPONDE = 'A equipe responde nos seus Recados.'
const TENTE_DE_NOVO = 'Não foi agora. O que você contou continua aqui. Tente de novo.'

export function ExploradorPedirAjuda({ viewerId, voz }: { viewerId: string; voz: boolean }) {
  const [assunto, setAssunto] = useState<Assunto | null>(null)
  const [conto, setConto] = useState('')
  const [falado, setFalado] = useState(false)
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [foi, setFoi] = useState<{ conversa: string | null } | null>(null)
  const operacao = useOperacao()
  const texto = textoDoPedido(assunto, conto)
  const PERGUNTA = 'O que você quer contar?'

  async function enviar() {
    if (!texto || enviando || falando) return
    setEnviando(true)
    setErro(null)
    try {
      const resposta = await apiSend<RespostaDoPedido>('/api/members/help-requests', 'POST', {
        operationId: operacao.chave(texto),
        purpose: 'general_help',
        origin: { kind: 'general' },
        body: texto,
        ...(falado && conto.trim() ? { spoken: true } : {}),
      })
      operacao.pronta()
      setAssunto(null)
      setConto('')
      setFalado(false)
      setFoi({ conversa: resposta.state === 'delivered' ? resposta.conversationId : null })
    } catch {
      setErro(TENTE_DE_NOVO)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <AltoDaPagina
        titulo={PERGUNTA}
        fala={[PERGUNTA, ...ASSUNTOS.map((item) => item.rotulo), EQUIPE_RESPONDE]}
        voltar={VOLTAR}
      />
      <form
        className="fx-carta flex flex-col gap-5 p-5 md:p-7"
        onSubmit={(event) => {
          event.preventDefault()
          void enviar()
        }}
      >
        <OpcoesComFigura
          legenda={PERGUNTA}
          opcoes={ASSUNTOS}
          valor={assunto}
          onEscolher={setAssunto}
          disabled={enviando}
          className="sm:grid-cols-2 lg:grid-cols-3"
        />
        <CaixaComFala
          id="ajuda-conto"
          rotulo="Conte o que aconteceu"
          dica="Conte o que aconteceu"
          valor={conto}
          onMudar={setConto}
          onFalou={() => setFalado(true)}
          onOcupado={setFalando}
          viewerId={viewerId}
          voz={voz}
          paraEquipe
          linhas={5}
          maximo={4000}
          disabled={enviando}
        />
        {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="m-0 font-extrabold text-(--sz-ink-muted) text-lg">{EQUIPE_RESPONDE}</p>
          <button
            type="submit"
            disabled={!texto || enviando || falando}
            className="fx-botao fx-botao--ex px-8 disabled:opacity-50"
            style={tom('estudio')}
          >
            <Send className="size-6" strokeWidth={2.4} aria-hidden />
            {enviando ? 'Enviando' : 'Enviar'}
          </button>
        </div>
      </form>
      <Atalho
        href={ME_INCOMODOU}
        titulo="Algo me incomodou"
        texto="Outro lugar, que só a equipe de proteção lê"
        icone={Shield}
      />
      {foi ? (
        <JanelaDoEnvio
          titulo={foi.conversa ? 'Seu pedido foi!' : 'Seu pedido ficou guardado.'}
          texto={
            foi.conversa
              ? EQUIPE_RESPONDE
              : 'Ele ainda não foi enviado. Um adulto da sua família consegue ver.'
          }
          festa={foi.conversa !== null}
          onFechar={() => setFoi(null)}
        >
          <Link
            href={foi.conversa ? `${RECADOS}/${foi.conversa}` : RECADOS}
            prefetch={false}
            className="fx-botao fx-botao--ex flex-1"
            style={tom('estudio')}
          >
            <Mail className="size-6" strokeWidth={2.4} aria-hidden />
            Ver nos Recados
          </Link>
          <VoltarParaOInicio />
        </JanelaDoEnvio>
      ) : null}
    </KidsBand>
  )
}

function VoltarParaOInicio({ principal = false }: { principal?: boolean }) {
  return (
    <Link
      href="/"
      prefetch={false}
      className={cn('fx-botao fx-botao--ex flex-1', !principal && 'fx-botao--branco')}
      style={principal ? tom('estudio') : undefined}
    >
      <House className="size-6" strokeWidth={2.4} aria-hidden />
      Voltar para o Início
    </Link>
  )
}

function JanelaDoEnvio({
  titulo,
  texto,
  festa,
  onFechar,
  children,
}: {
  titulo: string
  texto: string
  festa: boolean
  onFechar: () => void
  children: ReactNode
}) {
  return (
    <JanelaConvivio
      titulo={titulo}
      texto={texto}
      ouvir={[titulo, texto]}
      onFechar={onFechar}
      largura="max-w-[46.25rem]"
      figura={
        <KidsMascot
          expression={festa ? 'celebrating' : 'speaking'}
          className="size-20 shrink-0 md:size-[7.75rem]"
        />
      }
    >
      <div className="flex flex-wrap gap-3">{children}</div>
    </JanelaConvivio>
  )
}

// ── Algo me incomodou ───────────────────────────────────────────────────────

const QUEM = [
  { valor: 'adult', rotulo: 'Uma pessoa adulta', icone: User, cor: 'estudio' },
  { valor: 'child', rotulo: 'Outra criança', icone: Smile, cor: 'espaco' },
  { valor: 'content', rotulo: 'Algo que vi aqui', icone: Eye, cor: 'criar' },
  { valor: 'other', rotulo: 'Outra coisa', icone: MessageCircle, cor: 'aprender' },
] as const
type Quem = (typeof QUEM)[number]['valor']

const FEZ_BEM = 'Você fez bem em vir aqui. Só a equipe de proteção lê.'
const QUEM_PERGUNTA = 'Quem ou o que incomodou?'

/** Vai direto ao canal protegido: nada do que a criança contou fica listado neste aparelho. */
export function ExploradorMeIncomodou({ viewerId }: { viewerId: string }) {
  const [quem, setQuem] = useState<Quem | null>(null)
  const [conto, setConto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [foi, setFoi] = useState(false)
  const operacao = useOperacao()

  async function enviar() {
    if (!quem || enviando) return
    setEnviando(true)
    setErro(null)
    const texto = conto.trim() || (QUEM.find((item) => item.valor === quem)?.rotulo ?? '')
    try {
      await apiSend('/api/ajuda/relato', 'POST', {
        idempotencyKey: operacao.chave(`${quem}:${texto}`),
        body: texto,
        about: quem,
      })
      operacao.pronta()
      setQuem(null)
      setConto('')
      setFoi(true)
    } catch {
      setErro(`${TENTE_DE_NOVO} Se for urgente, chame um adulto.`)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <AltoDaPagina
        titulo="Algo me incomodou"
        fala={['Algo me incomodou.', FEZ_BEM, QUEM_PERGUNTA, ...QUEM.map((item) => item.rotulo)]}
        voltar={VOLTAR}
      />
      <div className="flex items-center gap-5 rounded-[1.75rem] bg-[#fbe6ef] p-5 md:px-7">
        <RostoDaEquipe className="size-16 md:size-[5.75rem]" />
        <p className="sz-display m-0 min-w-0 flex-1 text-xl leading-snug md:text-[1.625rem]">
          {FEZ_BEM}
        </p>
        <OuvirRedondo textos={[FEZ_BEM]} />
      </div>
      <form
        className="fx-carta flex flex-col gap-5 p-5 md:p-7"
        onSubmit={(event) => {
          event.preventDefault()
          void enviar()
        }}
      >
        <OpcoesComFigura
          legenda={QUEM_PERGUNTA}
          legendaVisivel
          opcoes={QUEM}
          valor={quem}
          onEscolher={setQuem}
          disabled={enviando}
        />
        <CaixaComFala
          id="incomodo-conto"
          rotulo="Conte do seu jeito, se quiser"
          dica="Conte do seu jeito, se quiser"
          valor={conto}
          onMudar={setConto}
          viewerId={viewerId}
          voz={false}
          linhas={4}
          maximo={4000}
          disabled={enviando}
        />
        {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <ChamarAdulto rotulo="Chamar um adulto agora" />
          <button
            type="submit"
            disabled={!quem || enviando}
            className="fx-botao fx-botao--ex disabled:opacity-50"
            style={tom('rosa')}
          >
            <Send className="size-6" strokeWidth={2.4} aria-hidden />
            {enviando ? 'Enviando' : 'Contar para a equipe'}
          </button>
        </div>
      </form>
      {foi ? (
        <JanelaDoEnvio
          titulo="Obrigado por contar."
          texto="Um adulto da equipe vai cuidar disso. Conte também para alguém da sua família."
          festa={false}
          onFechar={() => setFoi(false)}
        >
          <VoltarParaOInicio principal />
          <ChamarAdulto className="flex-1" />
        </JanelaDoEnvio>
      ) : null}
    </KidsBand>
  )
}
