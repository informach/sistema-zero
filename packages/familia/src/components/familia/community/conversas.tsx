'use client'

import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { ModerationNotices } from '@sistemazero/member-shell/components/hub/moderation-notices'
import { Lock, MessageCircle, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { PageBody } from '@/components/community/page'
import { BOTAO_DA_PARTE, CabecalhoComunidade } from '@/components/familia/comunidade-tabs'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  autoria,
  CONVERSA_FILTROS,
  type ConversaFiltro,
  type ConversasLeitura,
  consultaDoFiltro,
  conversaNova,
  conversasHref,
  juntarPagina,
  novidadesDoCanal,
  novidadesFaladas,
  quandoFoi,
  respostasTexto,
} from '@/lib/comunidade'
import { conversaHref } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
import { packageLockHref } from '@/lib/package-lock'
import type { HubChannelView, HubThreadPage, HubThreadView } from '@/lib/types'
import { ChannelIcon, channelSubtitle } from './channel-look'
import { CartaoDaAjuda, CartaoDosCombinados } from './combinados'
import { ReadOnlyNote } from './read-only-note'
import { useCommunityAgreement } from './use-community-agreement'

const LEAD =
  'Troque experiências com famílias que vivem desafios parecidos com os seus. Participar e publicar são opcionais.'

const FILTRO_ROTULO: Record<ConversaFiltro, string> = {
  recentes: 'Recentes',
  'sem-resposta': 'Sem resposta',
  minhas: 'Minhas',
}

/**
 * As Conversas da Comunidade (Mesa da família, lote 5, prancha Comunidade): o cabeçalho com "Nova
 * conversa" e as abas, os canais com os não lidos, a lista do canal com os filtros (Recentes, Sem
 * resposta e Minhas), os combinados oficiais e a Ajuda. Chega lida do servidor
 * (`server/comunidade.ts`); no navegador ficam o "Carregar mais", a visita ao canal e a conversa
 * nova. Cada conversa abre na página própria (`/comunidade/conversas/<id>`).
 */
export function ComunidadeConversas({
  dados,
  viewerId,
  nova = false,
}: {
  dados: ConversasLeitura
  viewerId: string
  /** `?nova=1`: o formulário da conversa nova no lugar da lista. */
  nova?: boolean
}) {
  const ok = dados.estado === 'ok' ? dados : null
  const agreements = useCommunityAgreement(
    Boolean(ok?.podeInteragir),
    `${CREATOR_CLUB_SLUGS.adult}:${viewerId}`,
  )
  const canalDaConversaNova = ok
    ? ok.canal?.postingPolicy === 'members'
      ? ok.canal
      : (ok.canais.find((c) => c.postingPolicy === 'members') ?? null)
    : null
  return (
    <>
      <CabecalhoComunidade
        atual="conversas"
        icon={MessageCircle}
        kicker="Só adultos, por apelido"
        lead={LEAD}
        actions={
          <>
            <ModerationNotices />
            {ok?.podeInteragir && canalDaConversaNova ? (
              <Link
                href={conversasHref({ canal: canalDaConversaNova.slug, nova: true })}
                prefetch={false}
                scroll={false}
                className={BOTAO_DA_PARTE}
              >
                <Plus aria-hidden />
                Nova conversa
              </Link>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-6 pt-7">
        {dados.estado === 'fechado' ? (
          <ComunidadeFechada />
        ) : dados.estado === 'falhou' ? (
          <section className="sz-card p-6" aria-label="Conversas">
            <NaoDeuParaLer>
              Os canais e as conversas voltam a aparecer quando a leitura der certo.
            </NaoDeuParaLer>
          </section>
        ) : (
          <>
            {dados.podeInteragir ? null : <ReadOnlyNote origem="community" />}
            <div className="grid items-start gap-5 lg:grid-cols-[14.5rem_minmax(0,1fr)] min-[85rem]:grid-cols-[14.5rem_minmax(0,1fr)_16.5rem]">
              <Canais canais={dados.canais} aberto={dados.canal} filtro={dados.filtro} />
              {nova && dados.podeInteragir && canalDaConversaNova ? (
                <ConversaNova
                  canais={dados.canais.filter((c) => c.postingPolicy === 'members')}
                  inicial={canalDaConversaNova}
                  voltar={conversasHref({ canal: dados.canal?.slug, filtro: dados.filtro })}
                  podeParticipar={agreements.canParticipate}
                  onRecusaDoCombinado={() => void agreements.refresh()}
                />
              ) : (
                <ListaDoCanal
                  key={`${dados.canal?.id ?? ''}:${dados.filtro}`}
                  canal={dados.canal}
                  filtro={dados.filtro}
                  pagina={dados.conversas}
                  viewerId={viewerId}
                />
              )}
              <aside
                aria-label="Combinados e ajuda"
                className="flex flex-col gap-4 lg:col-span-2 min-[85rem]:col-span-1"
              >
                <CartaoDosCombinados
                  aceite={
                    dados.podeInteragir
                      ? {
                          phase: agreements.phase,
                          accept: () => void agreements.accept(),
                          refresh: () => void agreements.refresh(),
                        }
                      : null
                  }
                />
                <CartaoDaAjuda />
              </aside>
            </div>
          </>
        )}
      </PageBody>
    </>
  )
}

/** Fechada (`space.locked`): os canais nem são pedidos. A regra da proposta: só na assinatura. */
function ComunidadeFechada() {
  return (
    <>
      <section
        aria-labelledby="comunidade-fechada"
        className="sz-card flex flex-col items-start gap-3 p-6 md:p-8"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-2xl bg-(--parte-comunidade-suave) text-(--parte-comunidade)"
        >
          <Lock className="size-6" />
        </span>
        <h2 id="comunidade-fechada" className="sz-h3">
          A Comunidade ainda não está aberta para a sua conta
        </h2>
        <p className="m-0 max-w-[40rem] text-muted-foreground">
          A conversa entre as famílias faz parte da assinatura do Sistema Zero Família. A compra de
          um curso avulso não inclui a Comunidade.
        </p>
        <Link
          href={packageLockHref({ kind: 'community' })}
          prefetch={false}
          className="sz-btn mt-1"
        >
          Ver o pacote da família
        </Link>
      </section>
      <CartaoDaAjuda />
    </>
  )
}

/** Os canais: no computador, a coluna; no celular, a fileira que rola de lado. */
function Canais({
  canais,
  aberto,
  filtro,
}: {
  canais: readonly HubChannelView[]
  aberto: HubChannelView | null
  filtro: ConversaFiltro
}) {
  return (
    <nav
      aria-label="Canais"
      className="sz-card relative flex gap-1 overflow-x-auto p-3 max-lg:-mx-1 max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent max-lg:px-1 max-lg:py-1 max-lg:shadow-none lg:flex-col lg:overflow-visible"
    >
      <span className="sz-kicker px-3 py-1.5 max-lg:hidden">Canais</span>
      <ul className="m-0 flex list-none gap-1 p-0 lg:flex-col">
        {canais.map((canal) => {
          const atual = canal.id === aberto?.id
          const novidade = novidadesDoCanal(canal)
          const subtitulo = canal.postingPolicy === 'staff_only' ? channelSubtitle(canal) : null
          return (
            <li key={canal.id} className="flex-none">
              <Link
                href={conversasHref({ canal: canal.slug, filtro })}
                prefetch={false}
                scroll={false}
                aria-current={atual ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-xl px-2.5 py-2 font-extrabold text-[0.85rem] no-underline transition-colors max-lg:rounded-full max-lg:border-[1.5px] lg:whitespace-normal',
                  atual
                    ? 'border-(--parte-comunidade) bg-(--parte-comunidade) text-(--pen-cartao)'
                    : 'border-(--linha-forte) text-foreground hover:bg-muted max-lg:bg-card',
                )}
              >
                <ChannelIcon channel={canal} />
                <span className="flex min-w-0 flex-col lg:flex-1">
                  <span>{canal.name}</span>
                  {subtitulo ? (
                    <span
                      className={cn(
                        'font-bold text-[0.85rem] max-lg:hidden',
                        atual ? 'text-(--pen-cartao)' : 'text-muted-foreground',
                      )}
                    >
                      {subtitulo}
                    </span>
                  ) : null}
                </span>
                {novidade?.tipo === 'numero' ? (
                  <span className="ml-auto inline-flex min-w-[1.6rem] flex-none justify-center rounded-full bg-(--estrela) px-2 font-extrabold text-(--parte-conta) text-[0.85rem]">
                    <span aria-hidden>{novidade.texto}</span>
                    <span className="sr-only">, {novidadesFaladas(novidade.total)}</span>
                  </span>
                ) : novidade?.tipo === 'ponto' ? (
                  <span className="relative ml-auto size-2.5 flex-none rounded-full bg-(--estrela)">
                    <span className="sr-only">, com novidades</span>
                  </span>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
      {canais.length === 0 ? (
        <p className="m-0 px-3 py-2 text-muted-foreground">Sem canais ainda.</p>
      ) : null}
    </nav>
  )
}

const VAZIO: Record<ConversaFiltro, string> = {
  recentes: 'Nenhuma conversa neste canal ainda.',
  'sem-resposta': 'Toda conversa deste canal já tem resposta.',
  minhas: 'Você ainda não abriu uma conversa neste canal.',
}

/** A lista do canal: o título, os filtros, a tabela e "Carregar mais conversas". */
function ListaDoCanal({
  canal,
  filtro,
  pagina,
  viewerId,
}: {
  canal: HubChannelView | null
  filtro: ConversaFiltro
  pagina: Read<HubThreadPage> | null
  viewerId: string
}) {
  const inicial = pagina?.state === 'ok' ? pagina.value : null
  const [conversas, setConversas] = useState<HubThreadView[]>(inicial?.items ?? [])
  const [cursor, setCursor] = useState<string | null>(inicial?.nextCursor ?? null)
  const [temMais, setTemMais] = useState(inicial?.hasMore ?? false)
  const [carregando, setCarregando] = useState(false)
  const [agora] = useState(() => new Date())
  const tituloId = useId()

  // Abrir o canal é visitá-lo: o Hub zera os não lidos dele (`/seen`), em melhor esforço.
  const canalId = canal?.id
  useEffect(() => {
    if (!canalId) return
    apiSend(`/api/hub/channels/${encodeURIComponent(canalId)}/seen`, 'POST', {}).catch(() => {})
  }, [canalId])

  async function carregarMais() {
    if (!canal || !cursor || carregando) return
    setCarregando(true)
    try {
      const query = new URLSearchParams({ cursor, ...consultaDoFiltro(filtro) })
      const page = await apiGet<HubThreadPage>(
        `/api/hub/channels/${encodeURIComponent(canal.id)}/threads?${query}`,
      )
      setConversas((atuais) => juntarPagina(atuais, page.items))
      setCursor(page.nextCursor)
      setTemMais(page.hasMore)
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não deu para carregar mais conversas agora.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <section
      aria-labelledby={tituloId}
      className="sz-card flex min-w-0 flex-col px-5 pt-4 pb-5 md:px-6"
    >
      <div className="flex flex-col gap-3 pb-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={tituloId} className="sz-h2 m-0">
            {canal?.name ?? 'Conversas'}
          </h2>
          {canal && channelSubtitle(canal) ? (
            <p className="m-0 text-[0.9375rem] text-muted-foreground">{channelSubtitle(canal)}</p>
          ) : null}
        </div>
        {canal ? (
          <nav aria-label="Filtrar as conversas" className="flex flex-wrap gap-2">
            {CONVERSA_FILTROS.map((f) => (
              <Link
                key={f}
                href={conversasHref({ canal: canal.slug, filtro: f })}
                prefetch={false}
                scroll={false}
                aria-current={f === filtro ? 'page' : undefined}
                title={f === 'minhas' ? 'As conversas que você abriu' : undefined}
                className="sz-filtro min-h-11 text-[0.85rem]"
              >
                {FILTRO_ROTULO[f]}
                {f === 'minhas' ? <span className="sr-only">: as que eu abri</span> : null}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>

      {!canal ? (
        <Vazio
          nivel="p"
          icone={MessageCircle}
          className="border-border border-t py-5"
          titulo="Nenhum canal aberto ainda."
          texto="Quando a equipe abrir os canais, as conversas aparecem aqui."
        />
      ) : pagina?.state !== 'ok' ? (
        <div className="border-border border-t py-5">
          <NaoDeuParaLer>As conversas deste canal voltam quando a leitura der certo.</NaoDeuParaLer>
        </div>
      ) : conversas.length === 0 ? (
        <Vazio
          nivel="p"
          icone={MessageCircle}
          className="border-border border-t py-5"
          titulo={VAZIO[filtro]}
          texto={
            filtro === 'recentes'
              ? 'Quando alguém abrir uma conversa, ela aparece aqui.'
              : 'As outras conversas do canal continuam em Recentes.'
          }
        />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="grid grid-cols-[minmax(0,1fr)_6.1rem_8.3rem] gap-4 px-1 pb-2 font-extrabold text-[0.7rem] text-muted-foreground uppercase tracking-[0.06em] max-md:hidden"
          >
            <span>Conversa</span>
            <span>Respostas</span>
            <span>Última atividade</span>
          </div>
          <ol className="m-0 list-none p-0">
            {conversas.map((conversa) => (
              <LinhaDaConversa
                key={conversa.id}
                conversa={conversa}
                viewerId={viewerId}
                agora={agora}
              />
            ))}
          </ol>
          {temMais ? (
            <div className="flex justify-center border-border border-t pt-4">
              <button
                type="button"
                onClick={() => void carregarMais()}
                disabled={carregando}
                aria-busy={carregando || undefined}
                className="sz-btn-quiet"
              >
                {carregando ? 'Carregando…' : 'Carregar mais conversas'}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

function LinhaDaConversa({
  conversa,
  viewerId,
  agora,
}: {
  conversa: HubThreadView
  viewerId: string
  agora: Date
}) {
  const autor = autoria(conversa, viewerId)
  const quando = quandoFoi(conversa.lastActivityAt, agora)
  const nova = conversaNova(conversa.createdAt, agora)
  return (
    <li className="border-border border-t first:border-t-[1px]">
      <Link
        href={conversaHref(conversa.id)}
        prefetch={false}
        className="grid items-center gap-x-4 gap-y-1 px-1 py-3.5 text-foreground no-underline hover:bg-(--chao) md:grid-cols-[minmax(0,1fr)_6.1rem_8.3rem]"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <strong className="break-words font-extrabold">{conversa.title}</strong>
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.85rem] text-muted-foreground">
            <span>{autor.nome}</span>
            {autor.voce && autor.nome !== 'Você' ? <span>· você</span> : null}
            {nova ? (
              <>
                <span aria-hidden>·</span>
                <span className="sz-tag sz-tag-estrela">Novo</span>
              </>
            ) : null}
            {conversa.isPinned ? <span className="sz-tag">Fixada</span> : null}
            {conversa.pending ? (
              <span className="sz-tag sz-tag-atencao">Aguardando aprovação</span>
            ) : null}
            <span className="md:hidden">
              · {respostasTexto(conversa.commentCount)} · {quando}
            </span>
          </span>
        </span>
        <span className="font-bold max-md:hidden">
          {conversa.commentCount}
          <span className="sr-only"> {conversa.commentCount === 1 ? 'resposta' : 'respostas'}</span>
        </span>
        <span className="text-[0.85rem] text-muted-foreground max-md:hidden">
          <span className="sr-only">Última atividade: </span>
          {quando}
        </span>
      </Link>
    </li>
  )
}

/** A conversa nova: o canal, o título e a mensagem, sem anexos. Publicada, abre a página dela. */
function ConversaNova({
  canais,
  inicial,
  voltar,
  podeParticipar,
  onRecusaDoCombinado,
}: {
  canais: readonly HubChannelView[]
  inicial: HubChannelView
  voltar: string
  podeParticipar: boolean
  onRecusaDoCombinado: () => void
}) {
  const router = useRouter()
  const [canalId, setCanalId] = useState(inicial.id)
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const ids = { canal: useId(), titulo: useId(), texto: useId(), regra: useId() }

  useEffect(() => {
    document.getElementById(ids.titulo)?.focus()
  }, [ids.titulo])

  async function publicar() {
    if (!podeParticipar || enviando) return
    if (!titulo.trim() || !texto.trim()) {
      setErro('Escreva o título e a mensagem.')
      return
    }
    setEnviando(true)
    setErro(null)
    try {
      const criada = await apiSend<HubThreadView>(
        `/api/hub/channels/${encodeURIComponent(canalId)}/threads`,
        'POST',
        { title: titulo.trim(), body: texto.trim(), attachmentIds: [] },
      )
      if (criada.pending) toast.success('Enviada para a equipe aprovar antes de aparecer.')
      router.push(conversaHref(criada.id))
    } catch (err) {
      const e = err as ApiError
      if (e.code === 'COMMUNITY_AGREEMENT_REQUIRED' || e.code === 'COMMUNITY_AGREEMENT_CONFLICT')
        onRecusaDoCombinado()
      setErro(
        e.code === 'POSTING_NOT_ALLOWED'
          ? 'Neste canal só a equipe publica.'
          : e.code === 'USER_MUTED'
            ? 'Você está silenciado na Comunidade por enquanto.'
            : e.code === 'USER_BANNED'
              ? 'Você não pode mais publicar na Comunidade.'
              : (e.message ?? 'Não deu para publicar agora. Tente de novo.'),
      )
      setEnviando(false)
    }
  }

  return (
    <section
      aria-labelledby="conversa-nova"
      className="sz-card flex min-w-0 flex-col gap-4 p-5 md:p-6"
    >
      <h2 id="conversa-nova" className="sz-h3 m-0">
        Nova conversa
      </h2>
      {!podeParticipar ? (
        <p role="note" className="m-0 rounded-2xl bg-(--parte-comunidade-suave) p-4">
          Para publicar, aceite os combinados ao lado.{' '}
          <a href="#combinados" className="sz-link">
            Ler os combinados
          </a>
        </p>
      ) : null}
      <label htmlFor={ids.canal} className="flex flex-col gap-1.5 font-bold">
        Canal
        <select
          id={ids.canal}
          value={canalId}
          onChange={(event) => setCanalId(event.target.value)}
          className="min-h-11 rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold"
        >
          {canais.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={ids.titulo} className="flex flex-col gap-1.5 font-bold">
        Título
        <input
          id={ids.titulo}
          value={titulo}
          maxLength={300}
          onChange={(event) => setTitulo(event.target.value)}
          className="min-h-11 rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 font-semibold"
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.texto} className="font-bold">
          Mensagem
        </label>
        <span id={ids.regra} className="text-[0.9375rem] text-muted-foreground">
          Escreva sem identificar crianças ou terceiros. Fotos e anexos não são aceitos aqui.
        </span>
        <textarea
          id={ids.texto}
          value={texto}
          aria-describedby={ids.regra}
          onChange={(event) => setTexto(event.target.value)}
          className="min-h-[8rem] resize-y rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 py-3 font-semibold"
        />
      </div>
      {erro ? (
        <p role="alert" className="m-0 text-(--erro)">
          {erro}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-3">
        <Link href={voltar} prefetch={false} scroll={false} className="sz-btn-quiet">
          Cancelar
        </Link>
        <button
          type="button"
          onClick={() => void publicar()}
          disabled={!podeParticipar || enviando}
          className={BOTAO_DA_PARTE}
        >
          {enviando ? 'Publicando…' : 'Publicar conversa'}
        </button>
      </div>
    </section>
  )
}
