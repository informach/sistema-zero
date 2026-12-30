'use client'

import { type AdultForumReaction, CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { type CSSProperties, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PageBody } from '@/components/community/page'
import { BOTAO_DA_PARTE } from '@/components/familia/comunidade-tabs'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  alternarReacao,
  autoria,
  type ConversaLeitura,
  consultaDasRespostas,
  conversasHref,
  estadoDaReacao,
  filtroDaConversa,
  inicial,
  juntarPagina,
  type OrdemDasRespostas,
  quandoFoi,
  REACOES_DA_RESPOSTA,
  REACOES_DO_POST,
  respostasParaMostrar,
  respostasQueFaltam,
  respostasTexto,
  rotuloDaReacao,
  tomDoAdulto,
} from '@/lib/comunidade'
import { lerConvite } from '@/lib/convite-comunidade'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HubCommentView, HubPage, HubReaction, HubThreadView } from '@/lib/types'
import { FaixaDosCombinados } from './combinados'
import { VoltarAoConvite } from './convite'
import { MaisAcoes } from './mais-acoes'
import { ReadOnlyNote } from './read-only-note'
import { useCommunityAgreement } from './use-community-agreement'

type Pronta = Extract<ConversaLeitura, { estado: 'ok' }>

const MAX_RESPOSTA = 50_000

/** A bolinha de um adulto: a inicial do apelido numa cor neutra (nunca a cor de uma criança). */
export function BolinhaDoAdulto({ nome, voce }: { nome: string; voce: boolean }) {
  const tom: Record<string, string> = voce
    ? { '--faixa': 'var(--estrela)', color: 'var(--parte-conta)' }
    : { '--faixa': `var(${tomDoAdulto(nome)})` }
  const estilo = tom as CSSProperties
  return (
    <span aria-hidden className="sz-av" style={estilo}>
      {inicial(nome)}
    </span>
  )
}

function Reacao({
  chave,
  reactions,
  onToggle,
  podeAdicionar,
}: {
  chave: AdultForumReaction
  reactions: readonly HubReaction[]
  /** `null` = visitante: só a contagem, sem botão. */
  onToggle: ((chave: AdultForumReaction, minha: boolean) => void) | null
  podeAdicionar: boolean
}) {
  const { total, minha } = estadoDaReacao(reactions, chave)
  const texto = `${rotuloDaReacao(chave)}${total > 0 ? ` · ${total}` : ''}`
  if (!onToggle)
    return total > 0 ? (
      <span className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-(--linha-forte) px-3.5 font-extrabold text-[0.85rem]">
        {texto}
      </span>
    ) : null
  return (
    <button
      type="button"
      aria-pressed={minha}
      disabled={!minha && !podeAdicionar}
      onClick={() => onToggle(chave, minha)}
      className={cn(
        'inline-flex min-h-11 items-center rounded-full border-[1.5px] px-3.5 font-extrabold text-[0.85rem] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        minha
          ? 'border-(--parte-comunidade) bg-(--parte-comunidade-suave) text-(--parte-comunidade)'
          : 'border-(--linha-forte) bg-card text-foreground hover:border-(--pen-tinta-suave)',
      )}
    >
      {texto}
    </button>
  )
}

/**
 * Uma conversa da Comunidade na página própria (Mesa da família, lote 5, prancha Conversa): a
 * migalha, a faixa dos combinados para quem ainda não aceitou, o post com as três reações curadas
 * e o Denunciar, as respostas (Mais antigas | Mais recentes, "Ver mais", Responder, editar e apagar
 * a própria) e "Sua resposta", sem anexos e com "Falar em vez de escrever". Chega lida do servidor;
 * o que escreve fica aqui.
 */
export function ConversaView({ dados, viewerId }: { dados: Pronta; viewerId: string }) {
  const { podeInteragir, canal } = dados
  const params = useSearchParams()
  const origem = params.get('de')
  const convite = lerConvite(origem)
  const contexto = convite && convite.canal === canal?.slug ? convite : null
  const filtro = filtroDaConversa(params.get('filtro'))
  const agreements = useCommunityAgreement(podeInteragir, `${CREATOR_CLUB_SLUGS.adult}:${viewerId}`)
  const podeParticipar = podeInteragir && agreements.canParticipate
  const [conversa, setConversa] = useState<HubThreadView>(dados.conversa)
  const inicialDasRespostas = dados.respostas.state === 'ok' ? dados.respostas.value : null
  const [respostas, setRespostas] = useState<HubCommentView[]>(inicialDasRespostas?.items ?? [])
  const [novas, setNovas] = useState<HubCommentView[]>([])
  const [cursor, setCursor] = useState(inicialDasRespostas?.nextCursor ?? null)
  const [temMais, setTemMais] = useState(inicialDasRespostas?.hasMore ?? false)
  const [falhou, setFalhou] = useState(dados.respostas.state !== 'ok')
  const [lendo, setLendo] = useState(false)
  const [ordem, setOrdem] = useState<OrdemDasRespostas>('antigas')
  const [total, setTotal] = useState(dados.conversa.commentCount)
  const [agora] = useState(() => new Date())
  const [texto, setTexto] = useState('')
  const [vozOcupada, setVozOcupada] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [respondendoA, setRespondendoA] = useState<{ id: string; nome: string } | null>(null)
  const [apagar, setApagar] = useState<HubCommentView | null>(null)
  const [apagando, setApagando] = useState(false)
  const campo = useId()
  const regra = useId()
  const formulario = useRef<HTMLElement>(null)
  const denuncias = useRef(new Map<string, { operationId: string; reason: string }>())

  const autor = autoria(conversa, viewerId)
  const recusaDoCombinado = (e: ApiError) => {
    if (e.code === 'COMMUNITY_AGREEMENT_REQUIRED' || e.code === 'COMMUNITY_AGREEMENT_CONFLICT')
      void agreements.refresh()
  }

  async function lerRespostas(proxima: OrdemDasRespostas, depois: string | null) {
    setLendo(true)
    try {
      const page = await apiGet<HubPage<HubCommentView>>(
        `/api/hub/threads/${encodeURIComponent(conversa.id)}/comments?${consultaDasRespostas(proxima, depois)}`,
      )
      setRespostas((atuais) =>
        depois
          ? juntarPagina(
              atuais,
              page.items.filter((item) => !novas.some((n) => n.id === item.id)),
            )
          : page.items,
      )
      if (!depois) setNovas([])
      setCursor(page.nextCursor)
      setTemMais(page.hasMore)
      setFalhou(false)
    } catch (err) {
      if (depois)
        toast.error((err as ApiError).message ?? 'Não deu para trazer mais respostas agora.')
      else setFalhou(true)
    } finally {
      setLendo(false)
    }
  }

  function trocarOrdem(proxima: OrdemDasRespostas) {
    if (proxima === ordem || lendo) return
    setOrdem(proxima)
    void lerRespostas(proxima, null)
  }

  async function reagir(alvo: 'threads' | 'comments', id: string, emoji: string, minha: boolean) {
    if (!minha && !podeParticipar) return
    const aplicar = (eraMinha: boolean) => {
      if (alvo === 'threads')
        setConversa((c) => ({ ...c, reactions: alternarReacao(c.reactions, emoji, eraMinha) }))
      else {
        const muda = (c: HubCommentView) =>
          c.id === id ? { ...c, reactions: alternarReacao(c.reactions, emoji, eraMinha) } : c
        setRespostas((lista) => lista.map(muda))
        setNovas((lista) => lista.map(muda))
      }
    }
    aplicar(minha)
    try {
      if (minha)
        await apiSend(
          `/api/hub/${alvo}/${encodeURIComponent(id)}/reactions/${encodeURIComponent(emoji)}`,
          'DELETE',
        )
      else await apiSend(`/api/hub/${alvo}/${encodeURIComponent(id)}/reactions`, 'POST', { emoji })
    } catch (err) {
      recusaDoCombinado(err as ApiError)
      aplicar(!minha)
      toast.error((err as ApiError).message ?? 'Não deu para reagir agora.')
    }
  }

  async function denunciar(alvo: 'threads' | 'comments', id: string) {
    const chave = `${alvo}:${id}`
    let pedido = denuncias.current.get(chave)
    if (!pedido) {
      const reason = window
        .prompt('Seu relato vai para o canal protegido de segurança. O que aconteceu?')
        ?.trim()
      if (!reason) return
      pedido = { operationId: crypto.randomUUID(), reason }
      denuncias.current.set(chave, pedido)
    } else if (!window.confirm('Tentar de novo o envio do mesmo relato protegido?')) return
    try {
      await apiSend(`/api/hub/${alvo}/${encodeURIComponent(id)}/report`, 'POST', pedido)
      denuncias.current.delete(chave)
      toast.success('Denúncia enviada. A equipe olha cada uma.')
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não deu para denunciar agora.')
    }
  }

  async function publicar() {
    const corpo = texto.trim()
    if (!podeParticipar || !corpo || enviando || vozOcupada) return
    setEnviando(true)
    setErro(null)
    try {
      const criada = await apiSend<HubCommentView>(
        `/api/hub/threads/${encodeURIComponent(conversa.id)}/comments`,
        'POST',
        { body: corpo, replyToId: respondendoA?.id ?? null, attachmentIds: [] },
      )
      setTexto('')
      setRespondendoA(null)
      setNovas((lista) => (lista.some((c) => c.id === criada.id) ? lista : [...lista, criada]))
      if (criada.pending) toast.success('Resposta enviada para a equipe aprovar.')
      else setTotal((t) => t + 1)
    } catch (err) {
      const e = err as ApiError
      recusaDoCombinado(e)
      setErro(
        e.code === 'USER_MUTED'
          ? 'Você está silenciado na Comunidade por enquanto.'
          : e.code === 'USER_BANNED'
            ? 'Você não pode mais publicar na Comunidade.'
            : (e.message ?? 'Não deu para publicar agora. Tente de novo.'),
      )
    } finally {
      setEnviando(false)
    }
  }

  function trocar(atualizada: HubCommentView) {
    const muda = (c: HubCommentView) => (c.id === atualizada.id ? { ...c, ...atualizada } : c)
    setRespostas((lista) => lista.map(muda))
    setNovas((lista) => lista.map(muda))
  }

  async function confirmarApagar() {
    if (!apagar || apagando) return
    setApagando(true)
    try {
      const apagada = await apiSend<HubCommentView>(
        `/api/hub/comments/${encodeURIComponent(apagar.id)}`,
        'DELETE',
      )
      trocar({ ...apagar, ...apagada, deleted: true, body: '', reactions: [] })
      if (!apagar.pending) setTotal((t) => Math.max(0, t - 1))
      setApagar(null)
      toast.success('Resposta apagada.')
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não deu para apagar agora. Tente de novo.')
    } finally {
      setApagando(false)
    }
  }

  function responderA(comentario: HubCommentView) {
    setRespondendoA({ id: comentario.id, nome: autoria(comentario, viewerId).nome })
    formulario.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    document.getElementById(campo)?.focus({ preventScroll: true })
  }

  const lista = respostasParaMostrar(
    ordem === 'antigas' ? [...respostas, ...novas] : [...[...novas].reverse(), ...respostas],
  )
  const carregadas = respostas.filter((r) => !r.deleted && !r.pending).length
  const faltam = respostasQueFaltam(
    total,
    carregadas + novas.filter((r) => !r.deleted && !r.pending).length,
  )
  const porId = new Map([...respostas, ...novas].map((r) => [r.id, r]))
  const reagirNoPost = podeInteragir
    ? (chave: AdultForumReaction, minha: boolean) =>
        void reagir('threads', conversa.id, chave, minha)
    : null

  return (
    <PageBody className="gap-5 pt-7 *:w-full *:max-w-[57rem]">
      <nav aria-label="Você está em" className="flex flex-wrap items-center gap-2 font-bold">
        <Link
          href={FAMILIA_ROUTES.comunidade}
          prefetch={false}
          className="-my-3 inline-block py-3 text-(--parte-comunidade) text-[0.9375rem]"
        >
          Comunidade
        </Link>
        {canal ? (
          <>
            <span aria-hidden className="text-muted-foreground">
              ›
            </span>
            <Link
              href={conversasHref({ canal: canal.slug, filtro, origem: contexto ? origem : null })}
              prefetch={false}
              aria-current="page"
              className="-my-3 inline-block py-3 text-[0.9375rem] text-muted-foreground no-underline"
            >
              {canal.name}
              {filtro === 'minhas'
                ? ' · Minhas'
                : filtro === 'sem-resposta'
                  ? ' · Sem resposta'
                  : ''}
            </Link>
          </>
        ) : null}
      </nav>
      {contexto ? <VoltarAoConvite convite={contexto} /> : null}

      {podeInteragir && !['accepted', 'loading'].includes(agreements.phase) ? (
        <FaixaDosCombinados
          aceite={{
            phase: agreements.phase,
            accept: () => void agreements.accept(),
            refresh: () => void agreements.refresh(),
          }}
        />
      ) : null}
      {podeInteragir ? null : <ReadOnlyNote origem="community" />}

      <article
        aria-labelledby="conversa-titulo"
        className="sz-card flex flex-col gap-4 p-6 md:px-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <BolinhaDoAdulto nome={autor.nome} voce={autor.voce} />
            <span className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-center gap-2">
                <strong>{autor.nome}</strong>
                {autor.voce ? <span className="sz-tag sz-tag-marinho">você</span> : null}
                {conversa.pending ? (
                  <span className="sz-tag sz-tag-atencao">Aguardando aprovação</span>
                ) : null}
              </span>
              <span className="text-[0.9375rem] text-muted-foreground">
                {canal ? `${canal.name} · ` : ''}
                {quandoFoi(conversa.createdAt, agora)}
              </span>
            </span>
          </div>
          {autor.voce ? null : (
            <MaisAcoes
              rotulo="Mais ações: denunciar"
              acoes={[
                { rotulo: 'Denunciar', onClick: () => void denunciar('threads', conversa.id) },
              ]}
            />
          )}
        </div>
        <h1 id="conversa-titulo" className="sz-h1-sm m-0 break-words">
          {conversa.title}
        </h1>
        <div className="lesson-prose max-w-[46rem] [overflow-wrap:anywhere]">
          {renderUgcMarkdown(conversa.body)}
        </div>
        <div className="flex flex-wrap gap-2">
          {REACOES_DO_POST.map((chave) => (
            <Reacao
              key={chave}
              chave={chave}
              reactions={conversa.reactions}
              onToggle={reagirNoPost}
              podeAdicionar={podeParticipar}
            />
          ))}
          {podeInteragir && !conversa.isLocked ? (
            <button
              type="button"
              className="sz-link inline-flex items-center min-h-11 px-2 text-[0.9rem]"
              onClick={() => {
                document.getElementById(campo)?.focus()
              }}
            >
              Ir para minha resposta
            </button>
          ) : null}
        </div>
      </article>

      <section aria-labelledby="respostas-titulo" className="sz-card px-6 pt-2 pb-5 md:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 pb-2">
          <h2 id="respostas-titulo" className="sz-h2 m-0">
            {respostasTexto(total)}
          </h2>
          <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">Ordem das respostas</legend>
            {(['antigas', 'recentes'] as const).map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={ordem === o}
                disabled={lendo}
                onClick={() => trocarOrdem(o)}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                {o === 'antigas' ? 'Mais antigas' : 'Mais recentes'}
              </button>
            ))}
          </fieldset>
        </div>
        {falhou ? (
          <div className="border-border border-t py-5">
            <NaoDeuParaLer onRetry={() => void lerRespostas(ordem, null)} retrying={lendo}>
              As respostas voltam quando a leitura der certo.
            </NaoDeuParaLer>
          </div>
        ) : lista.length === 0 ? (
          <p className="m-0 border-border border-t py-5 text-muted-foreground">
            Ninguém respondeu ainda. A primeira resposta pode ser a sua.
          </p>
        ) : (
          <ol aria-busy={lendo || undefined} className="m-0 list-none p-0">
            {lista.map((resposta) => (
              <Resposta
                key={resposta.id}
                resposta={resposta}
                viewerId={viewerId}
                agora={agora}
                respondida={resposta.replyToId ? (porId.get(resposta.replyToId) ?? null) : null}
                podeInteragir={podeInteragir}
                podeParticipar={podeParticipar && !conversa.isLocked}
                onReagir={(chave, minha) => void reagir('comments', resposta.id, chave, minha)}
                onResponder={() => responderA(resposta)}
                onDenunciar={() => void denunciar('comments', resposta.id)}
                onApagar={() => setApagar(resposta)}
                onEditada={trocar}
              />
            ))}
          </ol>
        )}
        {temMais && !falhou ? (
          <div className="flex justify-center pt-1.5">
            <button
              type="button"
              disabled={lendo}
              aria-busy={lendo || undefined}
              onClick={() => void lerRespostas(ordem, cursor)}
              className="sz-btn-quiet text-(--parte-comunidade)"
            >
              {lendo
                ? 'Carregando…'
                : faltam
                  ? `Ver mais ${respostasTexto(faltam)}`
                  : 'Ver mais respostas'}
            </button>
          </div>
        ) : null}
      </section>

      {!podeInteragir ? null : conversa.isLocked ? (
        <p className="sz-card m-0 p-5 text-muted-foreground">
          Esta conversa foi fechada para novas respostas.
        </p>
      ) : (
        <section
          ref={formulario}
          aria-labelledby="sua-resposta"
          className="sz-card flex flex-col gap-3 p-6"
        >
          <h2 id="sua-resposta" className="sz-h3 m-0">
            Sua resposta
          </h2>
          {respondendoA ? (
            <p className="m-0 flex flex-wrap items-center gap-x-3 text-[0.9375rem]">
              <span>
                Respondendo a <strong>{respondendoA.nome}</strong>
              </span>
              <button
                type="button"
                onClick={() => setRespondendoA(null)}
                className="sz-btn-quiet min-h-11"
              >
                Responder à conversa
              </button>
            </p>
          ) : null}
          <label htmlFor={campo} id={regra} className="text-[0.9375rem] text-muted-foreground">
            Escreva sem identificar crianças ou terceiros. Fotos e anexos não são aceitos aqui.
          </label>
          <textarea
            id={campo}
            value={texto}
            maxLength={MAX_RESPOSTA}
            placeholder="O que você já tentou? O que aprendeu com isso?"
            disabled={enviando}
            onChange={(event) => setTexto(event.target.value)}
            className="min-h-[7rem] resize-y rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 py-3 font-semibold"
          />
          {!podeParticipar ? (
            <p role="note" className="m-0 text-[0.9375rem] text-muted-foreground">
              Antes de publicar,{' '}
              <a href="#combinados" className="sz-link inline-flex min-h-11 items-center">
                confira os combinados
              </a>
              .
            </p>
          ) : null}
          {erro ? (
            <p role="alert" className="m-0 text-(--erro)">
              {erro}
            </p>
          ) : null}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <VoiceInputButton
              viewerId={viewerId}
              context={conversa.title}
              value={texto}
              maxLength={MAX_RESPOSTA}
              onChange={setTexto}
              // O fórum não marca a resposta como falada: ela vale como escrita.
              onSpoken={() => {}}
              onBusyChange={setVozOcupada}
              textareaId={campo}
              disabled={enviando || !podeParticipar}
            />
            <button
              type="button"
              onClick={() => void publicar()}
              disabled={!podeParticipar || !texto.trim() || enviando || vozOcupada}
              className={cn(BOTAO_DA_PARTE, 'ml-auto')}
            >
              {enviando ? 'Publicando…' : 'Publicar resposta'}
            </button>
          </div>
        </section>
      )}

      <MesaDialogo
        open={apagar !== null}
        onClose={() => (apagando ? undefined : setApagar(null))}
        title="Apagar a sua resposta?"
        footer={
          <>
            <button
              type="button"
              className="sz-btn-outline"
              disabled={apagando}
              onClick={() => setApagar(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="sz-btn-danger"
              disabled={apagando}
              onClick={() => void confirmarApagar()}
            >
              {apagando ? 'Apagando…' : 'Apagar a resposta'}
            </button>
          </>
        }
      >
        <p className="m-0">
          Ela sai da conversa. Se alguém já respondeu a ela, aparece "Resposta apagada" no lugar.
        </p>
      </MesaDialogo>
    </PageBody>
  )
}

function Resposta({
  resposta,
  viewerId,
  agora,
  respondida,
  podeInteragir,
  podeParticipar,
  onReagir,
  onResponder,
  onDenunciar,
  onApagar,
  onEditada,
}: {
  resposta: HubCommentView
  viewerId: string
  agora: Date
  respondida: HubCommentView | null
  podeInteragir: boolean
  podeParticipar: boolean
  onReagir: (chave: AdultForumReaction, minha: boolean) => void
  onResponder: () => void
  onDenunciar: () => void
  onApagar: () => void
  onEditada: (c: HubCommentView) => void
}) {
  const autor = autoria(resposta, viewerId)
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(resposta.body)
  const [salvando, setSalvando] = useState(false)
  const campo = useId()

  if (resposta.deleted)
    return (
      <li className="border-border border-t py-4 text-muted-foreground italic">Resposta apagada</li>
    )

  async function salvar() {
    const corpo = texto.trim()
    if (!corpo || salvando) return
    setSalvando(true)
    try {
      const editada = await apiSend<HubCommentView>(
        `/api/hub/comments/${encodeURIComponent(resposta.id)}`,
        'PATCH',
        { body: corpo, version: resposta.version },
      )
      onEditada(editada)
      setEditando(false)
    } catch (err) {
      const e = err as ApiError
      toast.error(
        e.code === 'VERSION_CONFLICT'
          ? 'A resposta mudou em outra aba. Abra a conversa de novo para editar.'
          : (e.message ?? 'Não deu para salvar agora. Tente de novo.'),
      )
    } finally {
      setSalvando(false)
    }
  }

  const acoes = autor.voce
    ? [
        {
          rotulo: 'Editar',
          onClick: () => {
            setTexto(resposta.body)
            setEditando(true)
          },
        },
        { rotulo: 'Apagar', onClick: onApagar, perigo: true },
      ]
    : [{ rotulo: 'Denunciar', onClick: onDenunciar }]

  return (
    <li className="grid grid-cols-[2.45rem_minmax(0,1fr)] gap-3.5 border-border border-t py-4">
      <BolinhaDoAdulto nome={autor.nome} voce={autor.voce} />
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <strong>{autor.nome}</strong>
              {autor.voce ? <span className="sz-tag sz-tag-marinho">você</span> : null}
              <span className="text-[0.9375rem] text-muted-foreground">
                {quandoFoi(resposta.createdAt, agora)}
              </span>
              {resposta.editedAt ? (
                <span className="text-[0.9375rem] text-muted-foreground">· editada</span>
              ) : null}
              {resposta.pending ? (
                <span className="sz-tag sz-tag-atencao">Aguardando aprovação</span>
              ) : null}
            </span>
            {resposta.replyToId ? (
              <span className="text-[0.9375rem] text-muted-foreground">
                {respondida?.deleted
                  ? 'Em resposta a uma resposta apagada'
                  : respondida
                    ? `Em resposta a ${autoria(respondida, viewerId).nome}`
                    : 'Em resposta a outra resposta'}
              </span>
            ) : null}
          </div>
          {podeInteragir || !autor.voce ? (
            // O alvo de 44 px sem empurrar o texto da resposta para baixo.
            <div className="-my-2.5 flex-none">
              <MaisAcoes
                rotulo={autor.voce ? 'Mais ações: editar ou apagar' : 'Mais ações: denunciar'}
                acoes={acoes}
              />
            </div>
          ) : null}
        </div>
        {editando ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={campo} className="sr-only">
              Editar a sua resposta
            </label>
            <textarea
              id={campo}
              value={texto}
              maxLength={MAX_RESPOSTA}
              onChange={(event) => setTexto(event.target.value)}
              className="min-h-[6rem] resize-y rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 py-3 font-semibold"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="sz-btn-quiet"
                disabled={salvando}
                onClick={() => setEditando(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="sz-btn"
                disabled={salvando || !texto.trim()}
                onClick={() => void salvar()}
              >
                {salvando ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
          </div>
        ) : (
          <div className="lesson-prose">{renderUgcMarkdown(resposta.body)}</div>
        )}
        <div className="flex flex-wrap gap-2">
          {REACOES_DA_RESPOSTA.map((chave) => (
            <Reacao
              key={chave}
              chave={chave}
              reactions={resposta.reactions}
              onToggle={podeInteragir ? onReagir : null}
              podeAdicionar={podeParticipar}
            />
          ))}
          {podeParticipar && !resposta.pending ? (
            <button
              type="button"
              onClick={onResponder}
              className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-(--linha-forte) bg-card px-3.5 font-extrabold text-[0.85rem] hover:border-(--pen-tinta-suave)"
            >
              Responder
              <span className="sr-only"> a {autor.nome}</span>
            </button>
          ) : null}
        </div>
      </div>
    </li>
  )
}
