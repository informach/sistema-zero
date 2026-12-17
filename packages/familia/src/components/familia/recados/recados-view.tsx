'use client'

import { Eye, Mail } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { PageBand, PageBody } from '@/components/community/page'
import { ChildAvatar, ChildTone, useChildTone } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES, recadoDaCriancaHref, recadoHref } from '@/lib/familia-routes'
import { plainPreview } from '@/lib/plain-preview'
import {
  ASSUNTOS,
  type AssuntoDoRecado,
  aguardaEquipe,
  assuntoDoRecado,
  aulaDoRecado,
  avancarCursor,
  type CriancaDosRecados,
  cartoesDasCriancas,
  chaveDoRecado,
  diaDoRecado,
  etiquetaDoGuardado,
  type FalhasDosRecados,
  type FiltroDosRecados,
  filtroDoEndereco,
  fraseDoPedido,
  juntarRecados,
  notaDeQuemEscreve,
  type PedidoDeRecados,
  pedidoDeMais,
  pedidoDoDia,
  podeCancelar,
  previaDoRecado,
  quemDoRecado,
  type RecadoItem,
  type RecadosCursor,
  type RecadosLeitura,
  ROTULO_DO_ASSUNTO,
  recadosVisiveis,
  rotuloDeNovos,
  tituloDoRecado,
} from '@/lib/recados'
import { AVISO_DO_CANCELAMENTO, cancelarEntregue, cancelarGuardado, lerMaisRecados } from './acoes'
import { RecadoThreadClient } from './recado-thread-client'

/** A conversa aberta, pelo endereço: a do adulto (`/recados/<id>`) ou a de uma criança. */
function selecionadoDe(pathname: string | null): string | null {
  if (!pathname) return null
  const crianca = /^\/recados\/crianca\/([^/]+)\/([^/]+)$/.exec(pathname)
  if (crianca)
    return `crianca:${decodeURIComponent(crianca[1] ?? '')}:${decodeURIComponent(crianca[2] ?? '')}`
  const adulto = /^\/recados\/([^/]+)$/.exec(pathname)
  return adulto ? `adulto:${decodeURIComponent(adulto[1] ?? '')}` : null
}

function hrefDoRecado(item: RecadoItem): string | null {
  if (item.kind === 'adulto') return recadoHref(item.thread.id)
  if (item.kind === 'crianca') return recadoDaCriancaHref(item.childId, item.conversa.id)
  return null
}

type Estado = {
  base: string
  itens: RecadoItem[]
  cursor: RecadosCursor
  falhas: FalhasDosRecados
}
const estadoDe = (leitura: RecadosLeitura): Estado => ({
  base: leitura.lidoEm,
  itens: [...leitura.itens],
  cursor: leitura.cursor,
  falhas: leitura.falhas,
})

/**
 * Recados (Mesa da família, lote 6, prancha `Recados.dc.html`): a faixa, os filtros "De quem" e
 * "Assunto", a lista única (as conversas do adulto e as das crianças, por data) e, à direita, a
 * conversa aberta (`children`, a página) com os cartões das crianças embaixo. Fica no layout de
 * `/recados`: a lista não é lida de novo ao abrir uma conversa. Filtrar é aqui no navegador (as
 * rotas não têm filtro); "Carregar mais" pede só as fontes que o filtro alcança.
 */
export function RecadosView({
  leitura,
  voce,
  viewerId = null,
  children,
}: {
  leitura: RecadosLeitura
  /** As iniciais da pessoa (a bolinha amarela "você" da prancha). */
  voce: string
  /** A conta que abriu a página (o "Falar em vez de escrever" da conversa em prévia). */
  viewerId?: string | null
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const selecionado = selecionadoDe(pathname)
  const agora = useMemo(() => new Date(leitura.lidoEm), [leitura.lidoEm])
  const criancas = leitura.criancas

  const [estado, setEstado] = useState<Estado>(() => estadoDe(leitura))
  // `router.refresh()` (depois de cancelar numa conversa): a leitura nova vale de novo inteira.
  if (estado.base !== leitura.lidoEm) setEstado(estadoDe(leitura))
  const { itens, cursor, falhas } = estado

  const [filtro, setFiltro] = useState<FiltroDosRecados>(() =>
    filtroDoEndereco(params ?? new URLSearchParams(), criancas),
  )
  const [lendo, setLendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [lidos, setLidos] = useState<ReadonlySet<string>>(new Set())

  // Abrir uma conversa do adulto a marca como lida (a página dela grava): o número da faixa desce.
  useEffect(() => {
    if (!selecionado?.startsWith('adulto:')) return
    const id = selecionado.slice('adulto:'.length)
    setLidos((atual) => (atual.has(id) ? atual : new Set([...atual, id])))
  }, [selecionado])
  const naoLidosLidos = itens.filter(
    (item) => item.kind === 'adulto' && item.thread.unread && lidos.has(item.thread.id),
  ).length
  const novos = leitura.novos === null ? null : Math.max(0, leitura.novos - naoLidosLidos)

  const visiveis = recadosVisiveis(itens, cursor, filtro, criancas)
  // Em `/recados`, no computador, a conversa mais recente do adulto (a primeira dele na lista,
  // pelo filtro de agora) já aparece à direita, como na prancha. Aparecer não marca como lida.
  const previa =
    pathname === FAMILIA_ROUTES.recados
      ? visiveis.itens.find(
          (item): item is Extract<RecadoItem, { kind: 'adulto' }> => item.kind === 'adulto',
        )
      : undefined
  const chaveDaPrevia = previa ? chaveDoRecado(previa) : null
  const marcarLida = useCallback((id: string) => {
    setLidos((atual) => (atual.has(id) ? atual : new Set([...atual, id])))
  }, [])
  // O cartão da conversa que já está aberta à direita não se repete embaixo dela.
  const cartoes = cartoesDasCriancas(itens, criancas, filtro).filter(
    ({ item }) => chaveDoRecado(item) !== selecionado,
  )

  function mudarFiltro(proximo: FiltroDosRecados) {
    setFiltro(proximo)
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.delete('child')
    if (proximo.de) url.searchParams.set('de', proximo.de)
    else url.searchParams.delete('de')
    if (proximo.assunto) url.searchParams.set('assunto', proximo.assunto)
    else url.searchParams.delete('assunto')
    window.history.replaceState(window.history.state, '', url)
  }

  /** Lê o pedido e junta; `avancar` = é página nova (o cursor anda); senão, só relê. */
  async function ler(
    qual: string,
    pedido: PedidoDeRecados,
    { avancar, guardadosDe = [] }: { avancar: boolean; guardadosDe?: string[] },
  ): Promise<boolean> {
    setLendo(qual)
    const resposta = await lerMaisRecados(pedido)
    setLendo(null)
    if (!resposta) {
      setAviso('Não deu para ler agora. Tente de novo.')
      return false
    }
    setEstado((atual) => {
      const lidasCriancas = Object.keys(pedido.criancas ?? {})
      const lidosPedidos = pedido.pedidos ?? []
      const falhasCriancas = new Set(
        atual.falhas.criancas.filter((id) => !lidasCriancas.includes(id)),
      )
      for (const id of resposta.falhas.criancas) falhasCriancas.add(id)
      const falhasPedidos = new Set(atual.falhas.pedidos.filter((id) => !lidosPedidos.includes(id)))
      for (const id of resposta.falhas.pedidos) falhasPedidos.add(id)
      const guardadosRelidos = [
        ...guardadosDe,
        ...lidosPedidos.filter((id) => !resposta.falhas.pedidos.includes(id)),
      ]
      return {
        ...atual,
        itens: juntarRecados(atual.itens, resposta.itens, guardadosRelidos),
        cursor: avancar ? avancarCursor(atual.cursor, resposta.seguinte) : atual.cursor,
        falhas: {
          ...atual.falhas,
          adulto: pedido.adulto === undefined ? atual.falhas.adulto : resposta.falhas.adulto,
          criancas: [...falhasCriancas],
          pedidos: [...falhasPedidos],
        },
      }
    })
    return true
  }

  async function carregarMais() {
    const pedido = pedidoDeMais(cursor, visiveis.carregar)
    if (!pedido) return
    setAviso(null)
    await ler('mais', pedido, { avancar: true })
  }

  /** Relê a fonte que falhou (a primeira página dela). */
  async function tentarDeNovo(fonte: 'voce' | string) {
    setAviso(null)
    if (fonte === 'voce') {
      await ler('voce', { adulto: null }, { avancar: true })
      return
    }
    const pedido: PedidoDeRecados = {
      ...(falhas.criancas.includes(fonte) ? { criancas: { [fonte]: 0 } } : {}),
      ...(falhas.pedidos.includes(fonte) ? { pedidos: [fonte] } : {}),
    }
    await ler(fonte, pedido, { avancar: true })
  }

  async function cancelar(item: RecadoItem) {
    if (item.kind === 'adulto') return
    setAviso(null)
    setLendo(chaveDoRecado(item))
    const resultado =
      item.kind === 'guardado'
        ? await cancelarGuardado(item.childId, item.pedido)
        : await cancelarEntregue(item.childId, item.conversa)
    setLendo(null)
    if (resultado.state === 'falhou') {
      setAviso(AVISO_DO_CANCELAMENTO.falhou)
      return
    }
    if (resultado.state === 'ok' && item.kind === 'crianca') {
      const conversa = resultado.value as Extract<RecadoItem, { kind: 'crianca' }>['conversa']
      setEstado((atual) => ({
        ...atual,
        itens: juntarRecados(atual.itens, [{ kind: 'crianca', childId: item.childId, conversa }]),
      }))
      setAviso(AVISO_DO_CANCELAMENTO.ok)
      if (selecionado === chaveDoRecado(item)) router.refresh()
      return
    }
    // O guardado cancelado (ou qualquer pedido que mudou): relê aquela criança e os pedidos dela.
    await ler(
      item.childId,
      {
        pedidos: [item.childId],
        ...(resultado.state === 'mudou' ? { criancas: { [item.childId]: 0 } } : {}),
      },
      { avancar: false, guardadosDe: [item.childId] },
    )
    setAviso(resultado.state === 'ok' ? AVISO_DO_CANCELAMENTO.ok : AVISO_DO_CANCELAMENTO.mudou)
  }

  const nomeDe = (id: string) => criancas.find((crianca) => crianca.id === id)?.name ?? 'Criança'
  const criancasQueFalharam = [...new Set([...falhas.criancas, ...falhas.pedidos])].filter(
    (id) => filtro.de === null || filtro.de === id,
  )
  const adultoFalhou = falhas.adulto && (filtro.de === null || filtro.de === 'voce')
  // Com uma parte que não veio, a lista vazia não diz "nenhum recado": o aviso da parte já diz.
  const algumaFalha = adultoFalhou || criancasQueFalharam.length > 0 || falhas.diretorio
  const filtrado = filtro.de !== null || filtro.assunto !== null
  const novosRotulo = rotuloDeNovos(novos)

  return (
    <>
      <PageBand
        tone="conta"
        icon={Mail}
        kicker="Conversas com a equipe"
        title="Recados"
        lead={
          criancas.length
            ? 'As suas conversas e as das crianças com a equipe, num lugar só. Só a família e a equipe veem.'
            : 'As suas conversas com a equipe: as dúvidas das aulas, as respostas às suas entregas e os avisos. Só você e a equipe veem.'
        }
        actions={novosRotulo ? <span className="sz-tag sz-tag-estrela">{novosRotulo}</span> : null}
      />
      <PageBody className="gap-6 pt-6">
        <div className={cn('flex flex-col gap-3', selecionado && 'max-lg:hidden')}>
          {criancas.length ? (
            <LinhaDeFiltro rotulo="De quem">
              <Filtro
                ativo={filtro.de === null}
                onClick={() => mudarFiltro({ ...filtro, de: null })}
              >
                Todos
              </Filtro>
              <Filtro
                ativo={filtro.de === 'voce'}
                onClick={() => mudarFiltro({ ...filtro, de: 'voce' })}
              >
                <span aria-hidden className="size-2 flex-none rounded-full bg-(--estrela)" />
                Você
              </Filtro>
              {criancas.map((crianca) => (
                <Filtro
                  key={crianca.id}
                  ativo={filtro.de === crianca.id}
                  crianca={crianca}
                  onClick={() => mudarFiltro({ ...filtro, de: crianca.id })}
                >
                  {crianca.name}
                </Filtro>
              ))}
            </LinhaDeFiltro>
          ) : null}
          <LinhaDeFiltro rotulo="Assunto">
            <Filtro
              ativo={filtro.assunto === null}
              onClick={() => mudarFiltro({ ...filtro, assunto: null })}
            >
              Todos
            </Filtro>
            {ASSUNTOS.map((assunto) => (
              <Filtro
                key={assunto}
                ativo={filtro.assunto === assunto}
                onClick={() => mudarFiltro({ ...filtro, assunto })}
              >
                {ROTULO_DO_ASSUNTO[assunto]}
              </Filtro>
            ))}
          </LinhaDeFiltro>
        </div>

        {aviso ? (
          <p role="status" className="sz-flat m-0 px-4 py-3 font-bold">
            {aviso}
          </p>
        ) : null}

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(19rem,23.75rem)_minmax(0,1fr)]">
          <section
            aria-label="Conversas"
            className={cn('sz-card overflow-hidden p-0', selecionado && 'max-lg:hidden')}
          >
            {falhas.diretorio ? (
              <div className="border-border border-b px-4 py-3.5">
                <NaoDeuParaLer onRetry={() => router.refresh()}>
                  As crianças da família não vieram: os recados delas não aparecem agora.
                </NaoDeuParaLer>
              </div>
            ) : null}
            {adultoFalhou ? (
              <div className="border-border border-b px-4 py-3.5">
                <NaoDeuParaLer
                  onRetry={() => void tentarDeNovo('voce')}
                  retrying={lendo === 'voce'}
                >
                  As suas conversas com a equipe não vieram.
                </NaoDeuParaLer>
              </div>
            ) : null}
            {criancasQueFalharam.map((id) => (
              <div key={id} className="border-border border-b px-4 py-3.5">
                <NaoDeuParaLer onRetry={() => void tentarDeNovo(id)} retrying={lendo === id}>
                  {falhas.criancas.includes(id)
                    ? `As conversas de ${nomeDe(id)} não vieram.`
                    : `Os pedidos de ajuda de ${nomeDe(id)} não vieram.`}
                </NaoDeuParaLer>
              </div>
            ))}
            {visiveis.itens.length ? (
              <ul className="m-0 list-none p-0">
                {visiveis.itens.map((item) => (
                  <LinhaDoRecado
                    key={chaveDoRecado(item)}
                    item={item}
                    criancas={criancas}
                    voce={voce}
                    agora={agora}
                    atual={selecionado === chaveDoRecado(item)}
                    emPrevia={chaveDaPrevia === chaveDoRecado(item)}
                    naoLido={
                      item.kind === 'adulto' && item.thread.unread && !lidos.has(item.thread.id)
                    }
                  />
                ))}
              </ul>
            ) : visiveis.temMais || algumaFalha ? null : (
              <Vazio
                nivel="p"
                icone={Mail}
                className="px-5 py-6"
                titulo={filtrado ? 'Nenhum recado com este filtro.' : 'Ainda não há recados.'}
                texto={
                  filtrado
                    ? 'Os recados das outras pessoas e dos outros assuntos continuam aqui.'
                    : 'As respostas da equipe às dúvidas e às entregas da família aparecem aqui.'
                }
                acao={
                  filtrado
                    ? {
                        rotulo: 'Ver todos os recados',
                        onClick: () => mudarFiltro({ de: null, assunto: null }),
                      }
                    : {
                        rotulo: 'Mandar uma dúvida para a equipe',
                        href: `${FAMILIA_ROUTES.ajuda}#falar`,
                      }
                }
              />
            )}
            {visiveis.temMais ? (
              <div className="px-4 py-3.5">
                <button
                  type="button"
                  className="sz-btn-outline min-h-11 w-full"
                  disabled={lendo === 'mais'}
                  aria-busy={lendo === 'mais' || undefined}
                  onClick={() => void carregarMais()}
                >
                  {lendo === 'mais' ? 'Lendo…' : 'Carregar mais recados'}
                </button>
              </div>
            ) : null}
          </section>

          <div className="flex min-w-0 flex-col gap-5">
            {previa ? (
              <div className="max-lg:hidden">
                <RecadoThreadClient
                  key={previa.thread.id}
                  threadId={previa.thread.id}
                  viewerId={viewerId}
                  previa
                  onLida={marcarLida}
                />
              </div>
            ) : (
              children
            )}
            {cartoes.length ? (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-5">
                {cartoes.map(({ crianca, item }) => (
                  <CartaoDaCrianca
                    key={crianca.id}
                    crianca={crianca}
                    item={item}
                    agora={agora}
                    cancelando={lendo === chaveDoRecado(item) || lendo === crianca.id}
                    onCancelar={() => void cancelar(item)}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </PageBody>
    </>
  )
}

function LinhaDeFiltro({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap items-center gap-2">
      <span
        aria-hidden
        className="w-[4.5rem] flex-none font-extrabold text-[0.85rem] text-muted-foreground"
      >
        {rotulo}
      </span>
      {children}
    </div>
  )
}

function Filtro({
  ativo,
  crianca,
  onClick,
  children,
}: {
  ativo: boolean
  crianca?: CriancaDosRecados
  onClick: () => void
  children: ReactNode
}) {
  const tom = useChildTone(crianca?.band)
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      style={tom}
      className="sz-filtro min-h-11 text-[0.85rem]"
    >
      {crianca ? (
        <span
          aria-hidden
          className="size-2 flex-none rounded-full bg-(--faixa,var(--parte-conta))"
        />
      ) : null}
      {children}
    </button>
  )
}

/** A bolinha de quem é o recado: a amarela da pessoa ou a da criança, na cor da faixa. */
function BolinhaDoRecado({
  item,
  criancas,
  voce,
}: {
  item: RecadoItem
  criancas: readonly CriancaDosRecados[]
  voce: string
}) {
  if (item.kind === 'adulto')
    return (
      <span aria-hidden className="sz-av sz-av-sm bg-(--estrela) text-(--topo)">
        {voce}
      </span>
    )
  const crianca = criancas.find((candidata) => candidata.id === item.childId)
  return <ChildAvatar name={crianca?.name ?? '?'} band={crianca?.band} size="sm" />
}

function LinhaDoRecado({
  item,
  criancas,
  voce,
  agora,
  atual,
  emPrevia = false,
  naoLido,
}: {
  item: RecadoItem
  criancas: readonly CriancaDosRecados[]
  voce: string
  agora: Date
  atual: boolean
  /** A conversa em prévia à direita (só no computador: no celular `/recados` é só a lista). */
  emPrevia?: boolean
  naoLido: boolean
}) {
  const quem = quemDoRecado(item, criancas)
  const previa = previaDoRecado(item, quem)
  const aula = aulaDoRecado(item)
  const href = hrefDoRecado(item)
  const conteudo = (
    <>
      <BolinhaDoRecado item={item} criancas={criancas} voce={voce} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-extrabold text-[0.85rem] text-muted-foreground">
          {ROTULO_DO_ASSUNTO[assuntoDoRecado(item)]} · {quem}
        </span>
        <span className="break-words font-extrabold">{tituloDoRecado(item)}</span>
        {previa ? (
          <span className="line-clamp-2 break-words text-[0.85rem] text-muted-foreground">
            {previa}
          </span>
        ) : null}
        {aula ? <span className="text-[0.85rem] text-muted-foreground">{aula}</span> : null}
        {aguardaEquipe(item) ? (
          <span className="pt-1">
            <span className="sz-tag sz-tag-atencao">Aguardando a equipe</span>
          </span>
        ) : item.kind === 'guardado' ? (
          <span className="pt-1">
            <span className="sz-tag sz-tag-atencao">{etiquetaDoGuardado(item.pedido)}</span>
          </span>
        ) : null}
      </span>
      <span className="flex flex-col items-end gap-1.5">
        <span className="whitespace-nowrap text-[0.85rem] text-muted-foreground">
          {diaDoRecado(
            item.kind === 'guardado'
              ? item.pedido.updatedAt
              : item.kind === 'adulto'
                ? item.thread.lastMessageAt
                : item.conversa.lastMessageAt,
            agora,
          )}
        </span>
        {naoLido ? (
          <span className="relative size-2.5 rounded-full bg-(--estrela)">
            <span className="sr-only">Não lido</span>
          </span>
        ) : null}
      </span>
    </>
  )
  const classe = cn(
    'grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-3 border-border border-b px-4 py-3.5 text-foreground no-underline',
    atual
      ? 'bg-(--parte-conta-suave)'
      : cn(href && 'hover:bg-(--chao)', emPrevia && 'lg:bg-(--parte-conta-suave)'),
  )
  return (
    <li>
      {href ? (
        <Link
          href={href}
          prefetch={false}
          aria-current={atual ? 'page' : undefined}
          className={classe}
        >
          {conteudo}
        </Link>
      ) : (
        <div className={classe}>{conteudo}</div>
      )}
    </li>
  )
}

/**
 * O cartão de cada criança ao lado da conversa aberta: o pedido que ainda espera (com "Cancelar o
 * pedido" só quando dá: `withdrawable` ou guardado) ou a conversa mais recente, só para ler.
 */
function CartaoDaCrianca({
  crianca,
  item,
  agora,
  cancelando,
  onCancelar,
}: {
  crianca: CriancaDosRecados
  item: RecadoItem
  agora: Date
  cancelando: boolean
  onCancelar: () => void
}) {
  const tituloId = `cartao-${chaveDoRecado(item).replace(/[^a-z0-9-]/gi, '-')}`
  const esperando = item.kind === 'guardado' || podeCancelar(item)
  const href = hrefDoRecado(item)
  const conversa = item.kind === 'crianca' ? item.conversa : null
  const previa = conversa?.lastMessagePreview ? plainPreview(conversa.lastMessagePreview) : null
  return (
    <ChildTone
      as="section"
      band={crianca.band}
      aria-labelledby={tituloId}
      className="sz-card overflow-hidden p-0"
    >
      <div className="flex items-center gap-3 bg-(--parte-suave) px-4.5 py-3.5">
        <ChildAvatar name={crianca.name} band={crianca.band} size="sm" />
        <div className="flex min-w-0 flex-col">
          <h3 id={tituloId} className="m-0 break-words font-extrabold text-[1rem]">
            {tituloDoRecado(item)}
          </h3>
          <span className="sz-tinta-parte-escura font-extrabold text-[0.85rem]">
            {ROTULO_DO_ASSUNTO[assuntoDoRecado(item) as AssuntoDoRecado]} · {crianca.name}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 px-4.5 py-4">
        {esperando ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="sz-tag sz-tag-atencao">
                {item.kind === 'guardado' ? etiquetaDoGuardado(item.pedido) : 'Aguardando a equipe'}
              </span>
              <span className="text-[0.85rem] text-muted-foreground">
                {pedidoDoDia(
                  item.kind === 'guardado' ? item.pedido.createdAt : (conversa?.createdAt ?? ''),
                  agora,
                )}
              </span>
            </div>
            <p className="m-0 text-[0.9rem]">{fraseDoPedido(item, crianca.name)}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <button
                type="button"
                className="sz-btn-quiet min-h-11 px-0"
                disabled={cancelando}
                aria-busy={cancelando || undefined}
                onClick={onCancelar}
              >
                {cancelando ? 'Cancelando…' : 'Cancelar o pedido'}
              </button>
              <span className="text-[0.85rem] text-muted-foreground">Se já resolveu sem ajuda</span>
            </div>
            {href ? (
              <Link
                href={href}
                prefetch={false}
                className="-my-3 inline-block self-start py-3 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
              >
                Ler a conversa inteira
              </Link>
            ) : null}
          </>
        ) : (
          <>
            <div className="sz-flat flex items-start gap-2.5 p-3">
              <Eye aria-hidden className="mt-0.5 size-4.5 flex-none text-muted-foreground" />
              <p className="m-0 text-[0.9rem]">{notaDeQuemEscreve(item, crianca.name)}</p>
            </div>
            {previa ? (
              <p className="m-0 break-words text-[0.9rem]">
                <b>{conversa?.lastMessageRole === 'student' ? `${crianca.name}:` : 'Equipe:'}</b> “
                {previa}”
              </p>
            ) : null}
            {href ? (
              <Link
                href={href}
                prefetch={false}
                className="-my-3 inline-block self-start py-3 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
              >
                Ler a conversa inteira
              </Link>
            ) : null}
          </>
        )}
      </div>
    </ChildTone>
  )
}
