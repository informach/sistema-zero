'use client'

import type { GuardianConversation } from '@sistemazero/core/support-routing'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Eye } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { BackLink } from '@/components/community/page'
import { ChildAvatar, ChildTone } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  type CriancaDosRecados,
  fraseDoPedido,
  notaDeQuemEscreve,
  podeCancelar,
  quemAtende,
  type RecadoItem,
  ROTULO_DO_ASSUNTO,
} from '@/lib/recados'
import { AVISO_DO_CANCELAMENTO, cancelarEntregue } from './acoes'
import { CancelarPedido, useCaixa } from './caixa'

const QUANDO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function quando(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : QUANDO.format(date)
}

/**
 * A conversa de uma criança com a equipe (Mesa da família, lote 6): só para ler ("Você acompanha,
 * só a equipe e <nome> escrevem"), com "falado" na mensagem que veio da voz. O pedido que ainda
 * espera e que a equipe não respondeu pode ser cancelado (`withdrawable`); se mudou enquanto a
 * pessoa olhava (409), a conversa é lida de novo e a tela avisa.
 */
export function ConversaDaCrianca({
  crianca,
  inicial,
}: {
  crianca: CriancaDosRecados
  inicial: GuardianConversation
}) {
  const router = useRouter()
  const caixa = useCaixa()
  const [conversa, setConversa] = useState(inicial)
  const [lendo, setLendo] = useState<'antigas' | 'cancelar' | 'reler' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [falhou, setFalhou] = useState<'antigas' | 'reler' | null>(null)
  const base = `/api/familia/children/${encodeURIComponent(crianca.id)}/recados/${encodeURIComponent(conversa.conversation.id)}`
  const item: RecadoItem = { kind: 'crianca', childId: crianca.id, conversa: conversa.conversation }
  const titulo =
    conversa.conversation.title?.trim() || ROTULO_DO_ASSUNTO[conversa.conversation.contextType]
  const onde = [conversa.conversation.courseTitle, conversa.conversation.lessonLabel]
    .filter(Boolean)
    .join(' · ')

  async function antigas() {
    if (!conversa.nextCursor) return
    setLendo('antigas')
    setFalhou(null)
    try {
      const older = await apiGet<GuardianConversation>(
        `${base}?before=${encodeURIComponent(conversa.nextCursor)}`,
      )
      setConversa((atual) => ({
        ...older,
        conversation: atual.conversation,
        messages: [
          ...new Map([...older.messages, ...atual.messages].map((row) => [row.id, row])).values(),
        ],
      }))
    } catch {
      setFalhou('antigas')
    } finally {
      setLendo(null)
    }
  }

  async function reler() {
    setFalhou(null)
    setLendo('reler')
    try {
      setConversa(await apiGet<GuardianConversation>(base))
    } catch {
      setFalhou('reler')
    } finally {
      setLendo(null)
    }
  }

  async function cancelar() {
    setLendo('cancelar')
    setAviso(null)
    const resultado = await cancelarEntregue(crianca.id, conversa.conversation)
    setLendo(null)
    if (resultado.state === 'ok') {
      setConversa((atual) => ({ ...atual, conversation: resultado.value }))
      setAviso(AVISO_DO_CANCELAMENTO.ok)
      router.refresh()
      return
    }
    setAviso(AVISO_DO_CANCELAMENTO[resultado.state])
    if (resultado.state === 'mudou') {
      await reler()
      router.refresh()
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <BackLink
        href={caixa?.lista ?? FAMILIA_ROUTES.recados}
        label="Recados"
        className="lg:hidden"
      />
      <ChildTone
        as="section"
        band={crianca.band}
        aria-labelledby="conversa-da-crianca"
        className="sz-card flex flex-col overflow-hidden p-0"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-border border-b bg-(--parte-suave) px-5 py-4.5 md:px-6">
          <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
            <ChildAvatar name={crianca.name} band={crianca.band} size="sm" className="mt-1" />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 id="conversa-da-crianca" className="sz-h2 break-words">
                {titulo}
              </h2>
              <span className="sz-tinta-parte-escura font-extrabold text-[0.85rem]">
                {ROTULO_DO_ASSUNTO[conversa.conversation.contextType]} · {crianca.name}
              </span>
              {onde ? <span className="text-[0.9rem] text-muted-foreground">{onde}</span> : null}
            </div>
          </div>
          {conversa.conversation.workflowStatus === 'waiting_teacher' ? (
            <span className="sz-tag sz-tag-atencao">Aguardando {quemAtende(item)}</span>
          ) : conversa.conversation.workflowStatus === 'resolved' ? (
            <span className="sz-tag sz-tag-ok">Resolvido</span>
          ) : (
            <span className="sz-tag sz-tag-azul">Respondido</span>
          )}
        </header>
        <div className="flex flex-col gap-3.5 bg-(--chao) px-5 py-5 md:px-6">
          <div className="sz-flat flex items-start gap-2.5 bg-card p-3">
            <Eye aria-hidden className="mt-0.5 size-4.5 flex-none text-muted-foreground" />
            <p className="m-0 text-[0.9rem]">{notaDeQuemEscreve(item, crianca.name)}</p>
          </div>
          {conversa.nextCursor ? (
            <button
              type="button"
              className="sz-btn-quiet min-h-11 self-center"
              disabled={lendo !== null}
              onClick={() => void antigas()}
            >
              {lendo === 'antigas' ? 'Lendo…' : 'Carregar mensagens anteriores'}
            </button>
          ) : null}
          {falhou ? (
            <NaoDeuParaLer
              onRetry={() => void (falhou === 'antigas' ? antigas() : reler())}
              retrying={lendo !== null}
            />
          ) : null}
          {conversa.messages.length === 0 ? (
            <p className="m-0 text-muted-foreground">Ainda não há mensagens nesta conversa.</p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
              {conversa.messages.map((message) => {
                const daCrianca = message.authorRole === 'student'
                return (
                  <li
                    key={message.id}
                    className={cn(
                      'flex max-w-[90%] md:max-w-[82%] [overflow-wrap:anywhere] flex-col gap-1.5 break-words rounded-2xl px-4 py-3.5',
                      daCrianca
                        ? 'self-end border border-transparent bg-(--parte-suave)'
                        : 'self-start border border-border bg-card',
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-2 font-extrabold text-[0.85rem] text-muted-foreground">
                      {daCrianca
                        ? crianca.name
                        : (message.authorName ??
                          (quemAtende(item) === 'a escola' ? 'Escola' : 'Equipe Sistema Zero'))}
                      {quando(message.createdAt) ? ` · ${quando(message.createdAt)}` : ''}
                      {message.spoken ? <span className="sz-tag">falado</span> : null}
                    </span>
                    {daCrianca ? (
                      <p className="m-0 whitespace-pre-wrap">{message.body}</p>
                    ) : (
                      <div className="rich-text-content">{renderMarkdown(message.body)}</div>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </div>
        <footer className="flex flex-col gap-2.5 border-border border-t px-5 py-4.5 md:px-6">
          {podeCancelar(item) ? (
            <>
              <p className="m-0 text-[0.9rem]">{fraseDoPedido(item, crianca.name)}</p>
              <CancelarPedido nome={crianca.name} ocupado={lendo !== null} onConfirmar={cancelar} />
            </>
          ) : null}
          <div className="sz-flat sz-parte-familia flex flex-col gap-2 bg-(--parte-suave) p-4">
            <h3 className="sz-h3">Para conversar com {crianca.name}</h3>
            <p>
              {conversa.conversation.workflowStatus === 'waiting_teacher'
                ? '“Quer me mostrar o que você já tentou?” Deixe a criança explicar antes de sugerir o próximo passo.'
                : conversa.conversation.contextType === 'studio_submission'
                  ? '“O que você gostaria de mudar na próxima versão?” Peça para ver uma parte da criação que deu trabalho.'
                  : '“Que ideia você quer testar agora?” Convide a criança a mostrar o que descobriu do jeito dela.'}
            </p>
            <Link
              href={childHref(crianca.id)}
              prefetch={false}
              className="sz-link min-h-11 inline-flex items-center self-start"
            >
              Ver perfil de {crianca.name}
            </Link>
          </div>
          {aviso ? (
            <p role="status" className="m-0 font-bold text-[0.9rem]">
              {aviso}
            </p>
          ) : null}
        </footer>
      </ChildTone>
    </div>
  )
}
