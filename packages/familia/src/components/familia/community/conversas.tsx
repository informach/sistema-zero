'use client'

import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { ModerationNotices } from '@sistemazero/member-shell/components/hub/moderation-notices'
import { MessageCircle, Plus } from 'lucide-react'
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
  abrirConversaHref,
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
import { assuntoDoCanal, type ConviteComunidade, lerConvite } from '@/lib/convite-comunidade'
import type { Read } from '@/lib/home-data'
import type { HubChannelView, HubThreadPage, HubThreadView } from '@/lib/types'
import { ChannelIcon, channelSubtitle } from './channel-look'
import { CartaoDaAjuda, CartaoDosCombinados } from './combinados'
import { ComunidadeFechada, VoltarAoConvite } from './convite'
import { ReadOnlyNote } from './read-only-note'
import { useCommunityAgreement } from './use-community-agreement'

const LEAD =
  'Como lidar com uma frustração, combinar o tempo de tela ou criar algo juntos? Leia o que outras pessoas já tentaram e, se quiser, conte como foi com você.'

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
  origem,
}: {
  dados: ConversasLeitura
  origem?: string | null
  viewerId: string
  /** `?nova=1`: o formulário da conversa nova no lugar da lista. */
  nova?: boolean
}) {
  const ok = dados.estado === 'ok' ? dados : null
  const convite = lerConvite(origem)
  const contexto =
    convite && convite.canal === ok?.canal?.slug && ok.canal.postingPolicy === 'members'
      ? convite
      : null
  const de = contexto ? origem : null
  const agreements = useCommunityAgreement(
    Boolean(ok?.podeInteragir),
    `${CREATOR_CLUB_SLUGS.adult}:${viewerId}`,
  )
  const canalDaConversaNova = ok
    ? ok.canal?.postingPolicy === 'members'
      ? ok.canal
      : (ok.canais.find((c) => c.postingPolicy === 'members') ?? null)
    : null
  const escrevendo = nova && ok?.podeInteragir && canalDaConversaNova
  const publicarHref =
    ok?.podeInteragir && canalDaConversaNova
      ? conversasHref({
          canal: canalDaConversaNova.slug,
          filtro: ok.filtro,
          nova: true,
          origem: de,
        })
      : null
  return (
    <>
      <CabecalhoComunidade
        atual="conversas"
        icon={MessageCircle}
        kicker="Conversas entre adultos · por apelido"
        lead={
          escrevendo
            ? 'Compartilhe uma experiência ou faça uma pergunta. Só o seu apelido aparece com a mensagem.'
            : dados.estado === 'fechado'
              ? 'Veja como pais, responsáveis e cuidadores podem trocar experiências por aqui.'
              : LEAD
        }
        actions={
          <>
            <ModerationNotices />
            {!escrevendo && publicarHref ? (
              <Link href={publicarHref} prefetch={false} scroll={false} className={BOTAO_DA_PARTE}>
                <Plus aria-hidden />
                Nova conversa
              </Link>
            ) : null}
          </>
        }
      />
      <PageBody className="gap-6 pt-7">
        {dados.estado === 'fechado' ? (
          <ComunidadeFechada convite={convite} />
        ) : dados.estado === 'falhou' ? (
          <section className="sz-card p-6" aria-label="Conversas">
            <NaoDeuParaLer>
              Não foi possível abrir as conversas. Tente de novo em alguns instantes.
            </NaoDeuParaLer>
            {convite ? <VoltarAoConvite convite={convite} /> : null}
          </section>
        ) : (
          <>
            {convite && !contexto && !escrevendo ? (
              <div className="sz-card flex flex-wrap items-center justify-between gap-x-4 px-5 py-3">
                <p className="m-0">O canal desse convite não está aberto aqui.</p>
                <VoltarAoConvite convite={convite} />
              </div>
            ) : null}
            {dados.podeInteragir ? null : <ReadOnlyNote origem="community" />}
            <div
              className={cn(
                'grid items-start gap-5',
                escrevendo
                  ? 'mx-auto w-full max-w-[63rem] lg:grid-cols-[minmax(0,1fr)_20rem]'
                  : 'lg:grid-cols-[14.5rem_minmax(0,1fr)] min-[85rem]:grid-cols-[14.5rem_minmax(0,1fr)_16.5rem]',
              )}
            >
              {!escrevendo ? (
                <Canais canais={dados.canais} aberto={dados.canal} filtro={dados.filtro} />
              ) : null}
              {escrevendo ? (
                <ConversaNova
                  canais={dados.canais.filter((c) => c.postingPolicy === 'members')}
                  inicial={escrevendo}
                  origem={de}
                  convite={contexto}
                  voltar={conversasHref({
                    canal: dados.canal?.slug,
                    filtro: dados.filtro,
                    origem: de,
                  })}
                  podeParticipar={agreements.canParticipate}
                  onRecusaDoCombinado={() => void agreements.refresh()}
                />
              ) : (
                <ListaDoCanal
                  key={`${dados.canal?.id ?? ''}:${dados.filtro}:${dados.conversas?.state}`}
                  convite={contexto}
                  origem={de}
                  publicarHref={dados.canal?.postingPolicy === 'members' ? publicarHref : null}
                  canal={dados.canal}
                  filtro={dados.filtro}
                  pagina={dados.conversas}
                  viewerId={viewerId}
                />
              )}
              <aside
                aria-label="Combinados e ajuda"
                className={cn(
                  'flex flex-col gap-4',
                  !escrevendo && 'lg:col-span-2 min-[85rem]:col-span-1',
                )}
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

/** Os canais: no computador, a coluna; no celular, os canais ficam visíveis em duas colunas. */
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
      className="sz-card min-w-0 flex flex-col gap-1 p-3 max-lg:border-0 max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none"
    >
      <span className="sz-kicker px-3 py-1.5 max-lg:hidden">Canais</span>
      <ul className="m-0 grid grid-cols-2 list-none gap-2 p-0 md:grid-cols-4 lg:flex lg:flex-col lg:gap-1">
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
                  'flex min-h-11 h-full items-center gap-1.5 lg:gap-2.5 rounded-xl px-2 lg:px-2.5 py-2 font-extrabold text-[0.85rem] no-underline transition-colors max-lg:border-[1.5px]',
                  atual
                    ? 'border-(--parte-comunidade) bg-(--parte-comunidade) text-(--pen-cartao)'
                    : 'border-(--linha-forte) text-foreground hover:bg-muted max-lg:bg-card',
                )}
              >
                <ChannelIcon channel={canal} className="max-sm:hidden" />
                <span className="flex min-w-0 flex-col lg:flex-1">
                  <span className="[overflow-wrap:anywhere]">{canal.name}</span>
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
  convite,
  origem,
  publicarHref,
}: {
  canal: HubChannelView | null
  filtro: ConversaFiltro
  pagina: Read<HubThreadPage> | null
  convite: ConviteComunidade | null
  origem?: string | null
  publicarHref: string | null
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
  const assunto = canal && canal.postingPolicy === 'members' ? assuntoDoCanal(canal.slug) : null
  const canalId = pagina?.state === 'ok' && filtro === 'recentes' ? canal?.id : null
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
        {assunto && (convite || (inicial && !conversas.length && filtro === 'recentes')) ? (
          <div className="rounded-2xl bg-(--parte-comunidade-suave) p-4 flex flex-col gap-1 items-start">
            <span className="sz-kicker text-(--parte-comunidade)">
              {convite?.titulo ?? 'Uma ideia para começar'}
            </span>
            <p className="font-extrabold">{convite?.pergunta ?? assunto.pergunta}</p>
            <div className="flex flex-wrap items-center gap-x-4">
              {publicarHref ? (
                <Link
                  href={publicarHref}
                  prefetch={false}
                  className="sz-link inline-flex items-center min-h-11 text-[0.9rem]"
                >
                  Escrever sobre isso
                </Link>
              ) : null}
              {convite ? <VoltarAoConvite convite={convite} /> : null}
            </div>
          </div>
        ) : null}
        {canal ? (
          <nav aria-label="Filtrar as conversas" className="flex flex-wrap gap-2">
            {CONVERSA_FILTROS.map((f) => (
              <Link
                key={f}
                href={conversasHref({ canal: canal.slug, filtro: f, origem })}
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
          <NaoDeuParaLer>Tente abrir este canal novamente ou escolha outro assunto.</NaoDeuParaLer>
        </div>
      ) : conversas.length === 0 ? (
        <Vazio
          nivel="p"
          icone={MessageCircle}
          className="border-border border-t py-5"
          titulo={VAZIO[filtro]}
          texto={
            filtro === 'recentes'
              ? publicarHref
                ? 'Você pode abrir a primeira conversa ou conhecer outro canal.'
                : 'Quando houver uma publicação, ela aparecerá aqui.'
              : 'As outras conversas do canal continuam em Recentes.'
          }
        />
      ) : (
        <>
          <ol className="m-0 list-none p-0">
            {conversas.map((conversa) => (
              <LinhaDaConversa
                key={conversa.id}
                href={abrirConversaHref(conversa.id, filtro, origem)}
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
  href,
  conversa,
  viewerId,
  agora,
}: {
  href: string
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
        href={href}
        prefetch={false}
        className="block rounded-lg px-1 py-3.5 text-foreground no-underline hover:bg-(--chao) [overflow-wrap:anywhere]"
      >
        <span className="flex min-w-0 flex-col gap-1.5">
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
            <span aria-hidden>·</span>
            <span
              className={
                conversa.commentCount === 0 ? 'font-extrabold text-(--parte-comunidade)' : undefined
              }
            >
              {conversa.commentCount ? respostasTexto(conversa.commentCount) : 'Sem resposta'}
            </span>
            <span aria-hidden>·</span>
            <span>
              <span className="sr-only">Última atividade: </span>
              {quando}
            </span>
          </span>
        </span>
      </Link>
    </li>
  )
}

/** A conversa nova: o canal, o título e a mensagem, sem anexos. Publicada, abre a página dela. */
function ConversaNova({
  origem,
  canais,
  inicial,
  voltar,
  convite,
  podeParticipar,
  onRecusaDoCombinado,
}: {
  canais: readonly HubChannelView[]
  origem?: string | null
  inicial: HubChannelView
  voltar: string
  convite: ConviteComunidade | null
  podeParticipar: boolean
  onRecusaDoCombinado: () => void
}) {
  const router = useRouter()
  const [canalId, setCanalId] = useState(inicial.id)
  const canal = canais.find((c) => c.id === canalId)
  const assunto = canal ? assuntoDoCanal(canal.slug) : null
  const pergunta = convite && canal?.slug === convite.canal ? convite.pergunta : assunto?.pergunta
  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const ids = { canal: useId(), titulo: useId(), texto: useId(), regra: useId() }

  useEffect(() => {
    if (window.matchMedia('(min-width: 64rem)').matches)
      document.getElementById(ids.titulo)?.focus()
  }, [ids.titulo])

  async function publicar() {
    if (!canal || !podeParticipar || enviando) return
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
      router.push(
        abrirConversaHref(
          criada.id,
          'recentes',
          convite && convite.canal === canal?.slug ? origem : null,
        ),
      )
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
          Você já pode escrever.{' '}
          <a href="#combinados" className="sz-link inline-flex min-h-11 items-center">
            Ler os combinados para publicar
          </a>
        </p>
      ) : null}
      <label htmlFor={ids.canal} className="flex flex-col gap-1.5 font-bold">
        Canal
        <select
          id={ids.canal}
          value={canalId}
          onChange={(event) => setCanalId(event.target.value)}
          disabled={enviando}
          className="min-h-11 min-w-0 w-full rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3 font-semibold"
        >
          {canais.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {pergunta && !titulo.trim() ? (
        <div className="flex flex-col items-start gap-1 rounded-xl p-4 bg-(--parte-comunidade-suave)">
          <b className="text-(--parte-comunidade) text-[0.9rem]">Uma ideia de pergunta</b>
          <p>{pergunta}</p>
          <button
            type="button"
            className="sz-btn-outline mt-1 min-h-11"
            onClick={() => {
              setTitulo(pergunta)
              document.getElementById(ids.texto)?.focus()
            }}
          >
            Usar como título
          </button>
        </div>
      ) : null}
      <label htmlFor={ids.titulo} className="flex flex-col gap-1.5 font-bold">
        Título
        <input
          id={ids.titulo}
          value={titulo}
          maxLength={300}
          disabled={enviando}
          placeholder="O que você gostaria de perguntar?"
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
          disabled={enviando}
          maxLength={50000}
          placeholder={assunto?.dica ?? 'O que você tentou? O que gostaria de saber?'}
          onChange={(event) => setTexto(event.target.value)}
          className="min-h-[8rem] resize-y rounded-xl border-[1.5px] border-(--linha-forte) bg-card px-3.5 py-3 font-semibold"
        />
      </div>
      {canal?.requiresApproval ? (
        <p role="note">A equipe vai revisar sua conversa antes que ela apareça no canal.</p>
      ) : null}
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
          disabled={!canal || !podeParticipar || enviando}
          className={BOTAO_DA_PARTE}
        >
          {enviando ? 'Publicando…' : 'Publicar conversa'}
        </button>
      </div>
    </section>
  )
}
