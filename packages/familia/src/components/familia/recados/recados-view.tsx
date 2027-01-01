'use client'

import { ArrowRight, Eye, Mail } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { PageBand, PageBody } from '@/components/community/page'
import { ChildAvatar, ChildTone, useChildTone } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import { PedidosKids } from '@/components/familia/home/acesso-kids'
import { Viewer } from '@/components/familia/home/conta-com-kids'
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
  quemAtende,
  quemDoRecado,
  type RecadoItem,
  type RecadosCursor,
  type RecadosLeitura,
  ROTULO_DO_ASSUNTO,
  recadosVisiveis,
  rotuloDeNovos,
  tituloDoRecado,
} from '@/lib/recados'
import type { TeacherThreadView } from '@/lib/types'
import { AVISO_DO_CANCELAMENTO, cancelarEntregue, cancelarGuardado, lerMaisRecados } from './acoes'
import { CaixaContext, CancelarPedido, comFiltros, OndeEscrever, type Rascunho } from './caixa'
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
  const comKids = Boolean(useContext(Viewer) && viewerId)
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const selecionado = selecionadoDe(pathname)
  const agora = useMemo(() => new Date(leitura.lidoEm), [leitura.lidoEm])
  const criancas = leitura.criancas

  const [lidos, setLidos] = useState<ReadonlySet<string>>(new Set())
  const [estado, setEstado] = useState<Estado>(() => estadoDe(leitura))
  // `router.refresh()` (depois de cancelar numa conversa): a leitura nova vale de novo inteira.
  if (estado.base !== leitura.lidoEm) {
    setEstado(estadoDe(leitura))
    setLidos(new Set())
  }
  const { itens, cursor, falhas } = estado

  const [rascunhos] = useState(() => new Map<string, Rascunho>())
  const endereco = params?.toString() ?? ''
  const [escolha, setEscolha] = useState<{ origem: string; filtro: FiltroDosRecados } | null>(null)
  if (escolha && escolha.origem !== endereco) setEscolha(null)
  const filtro = filtroDoEndereco(
    new URLSearchParams(escolha?.origem === endereco ? comFiltros('', escolha.filtro) : endereco),
    criancas,
  )
  const volta = comFiltros(FAMILIA_ROUTES.recados, filtro)
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      setDesktop(true)
      return
    }
    const media = window.matchMedia('(min-width: 80rem)')
    function atualizar() {
      setDesktop(media.matches)
    }
    atualizar()
    media.addEventListener?.('change', atualizar)
    return () => media.removeEventListener?.('change', atualizar)
  }, [])
  const [lendo, setLendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // Só a confirmação da rota de leitura altera o contador.
  const proximo = itens.find(
    (item) => item.kind === 'adulto' && item.thread.unread && !lidos.has(item.thread.id),
  )
  const naoLidosLidos = itens.filter(
    (item) => item.kind === 'adulto' && item.thread.unread && lidos.has(item.thread.id),
  ).length
  const novos = leitura.novos === null ? null : Math.max(0, leitura.novos - naoLidosLidos)

  const visiveis = recadosVisiveis(itens, cursor, filtro, criancas)
  // Em `/recados`, no computador, a conversa mais recente do adulto (a primeira dele na lista,
  // pelo filtro de agora) já aparece à direita, como na prancha. Aparecer não marca como lida.
  const previa =
    desktop && pathname === FAMILIA_ROUTES.recados
      ? visiveis.itens.find(
          (item): item is Extract<RecadoItem, { kind: 'adulto' }> => item.kind === 'adulto',
        )
      : undefined
  const chaveDaPrevia = previa ? chaveDoRecado(previa) : null
  const marcarLida = useCallback((id: string) => {
    setLidos((atual) => (atual.has(id) ? atual : new Set([...atual, id])))
  }, [])
  const enviada = useCallback((thread: TeacherThreadView) => {
    const ultima = thread.messages.at(-1)
    if (!ultima) return
    setEstado((atual) => {
      const item = atual.itens.find((i) => i.kind === 'adulto' && i.thread.id === thread.id)
      if (item?.kind !== 'adulto') return atual
      const atualizado: RecadoItem = {
        ...item,
        thread: {
          ...item.thread,
          workflowStatus: thread.workflowStatus,
          lastMessageAt: ultima.createdAt,
          lastMessagePreview: ultima.body,
          lastMessageRole: ultima.authorRole,
          lastMessageSequence: thread.lastMessageSequence,
        },
      }
      return { ...atual, itens: juntarRecados(atual.itens, [atualizado]) }
    })
  }, [])
  const cartoes = selecionado
    ? []
    : cartoesDasCriancas(
        visiveis.itens.filter((i) => i.kind === 'crianca'),
        criancas,
        filtro,
      )
  const contexto = useMemo(
    () => ({ lista: volta, lida: marcarLida, enviada, rascunhos }),
    [volta, marcarLida, enviada, rascunhos],
  )

  function mudarFiltro(proximo: FiltroDosRecados) {
    const href = comFiltros(FAMILIA_ROUTES.recados, proximo)
    if (selecionado) {
      router.push(href)
      return
    }
    setEscolha({ origem: endereco, filtro: proximo })
    const url = new URL(window.location.href)
    url.search = comFiltros('', proximo)
    window.history.replaceState(null, '', url)
  }

  /** Lê o pedido e junta; `avancar` = é página nova (o cursor anda); senão, só relê. */
  async function ler(
    qual: string,
    pedido: PedidoDeRecados,
    { avancar }: { avancar: boolean },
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
      if (atual.base !== leitura.lidoEm) return atual
      const guardadosRelidos = lidosPedidos.filter((id) => !resposta.falhas.pedidos.includes(id))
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
    return (
      !resposta.falhas.adulto && !resposta.falhas.criancas.length && !resposta.falhas.pedidos.length
    )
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
    if (resultado.state === 'ok')
      setEstado((atual) => ({
        ...atual,
        itens: atual.itens.filter((i) => chaveDoRecado(i) !== chaveDoRecado(item)),
      }))
    const atualizado = await ler(
      item.childId,
      {
        pedidos: [item.childId],
        ...(resultado.state === 'mudou' ? { criancas: { [item.childId]: 0 } } : {}),
      },
      { avancar: false },
    )
    if (!atualizado) {
      setAviso(
        resultado.state === 'ok'
          ? 'Pedido cancelado. Não foi possível atualizar os outros pedidos agora.'
          : 'O pedido mudou. Recarregue a página para conferir a resposta antes de tentar novamente.',
      )
      return
    }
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
  const vazia = !itens.length && !algumaFalha && !visiveis.temMais && !filtrado && !selecionado
  return (
    <CaixaContext.Provider value={contexto}>
      {selecionado ? <h1 className="sr-only xl:hidden">Recados</h1> : null}
      <div className={selecionado ? 'max-xl:hidden' : undefined}>
        <PageBand
          tone="conta"
          icon={Mail}
          kicker={comKids ? 'Pedidos e conversas' : 'Conversas com a equipe'}
          title="Recados"
          lead={
            comKids
              ? 'Veja os pedidos de ajuda do Kids e acompanhe suas conversas com a equipe.'
              : criancas.length
                ? 'Responda aos seus recados e acompanhe as conversas das crianças com a equipe.'
                : 'Encontre as respostas às suas dúvidas e retome a aula de onde parou.'
          }
          actions={
            novosRotulo ? (
              proximo?.kind === 'adulto' && selecionado !== chaveDoRecado(proximo) ? (
                <Link
                  className="sz-btn min-h-11"
                  prefetch={false}
                  href={recadoHref(proximo.thread.id)}
                >
                  <span>{novosRotulo}</span> para você <ArrowRight aria-hidden />
                </Link>
              ) : (
                <span className="sz-tag sz-tag-estrela">
                  <span>{novosRotulo}</span>&nbsp;para você
                </span>
              )
            ) : null
          }
        />
      </div>
      <PageBody className="gap-5 pt-5">
        {comKids && !selecionado ? <PedidosKids inbox /> : null}
        {vazia ? (
          <div className="sz-card flex flex-wrap items-center gap-4 p-6">
            <div className="flex-1 basis-64 flex flex-col items-start gap-2">
              <h2 className="sz-h2">
                {comKids ? 'Você ainda não tem conversas com a equipe.' : 'Ainda não há recados.'}
              </h2>
              <p>
                Na próxima aula, experimente perguntar algo bem específico, como “Entendi o exemplo,
                mas como posso adaptar essa ideia à minha rotina?”
              </p>
              {criancas.length ? (
                <p>
                  As conversas das crianças com a equipe também aparecem aqui quando você tem
                  permissão para acompanhar.
                </p>
              ) : null}
              <Link
                href={FAMILIA_ROUTES.aprender}
                prefetch={false}
                className="sz-btn min-h-11 mt-2"
              >
                Escolher uma aula
              </Link>
            </div>
            <img
              src="/entrada/2afe5a1e78386536.svg"
              alt=""
              className="max-h-44 w-full object-contain md:w-[30%] max-md:hidden"
            />
          </div>
        ) : (
          <>
            <div className={cn('flex flex-col gap-3', selecionado && 'max-xl:hidden')}>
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
              <div className="xl:hidden flex items-center gap-3">
                <label className="font-bold" htmlFor="assunto-recados">
                  Assunto
                </label>
                <select
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3"
                  id="assunto-recados"
                  value={filtro.assunto ?? ''}
                  onChange={(event) =>
                    mudarFiltro({
                      ...filtro,
                      assunto: ASSUNTOS.find((v) => v === event.target.value) ?? null,
                    })
                  }
                >
                  <option value="">Todos os assuntos</option>
                  {ASSUNTOS.map((a) => (
                    <option key={a} value={a}>
                      {ROTULO_DO_ASSUNTO[a]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="max-xl:hidden">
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
            </div>

            {aviso ? (
              <p role="status" className="sz-flat m-0 px-4 py-3 font-bold">
                {aviso}
              </p>
            ) : null}

            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(19rem,23.75rem)_minmax(0,1fr)]">
              <section
                aria-label="Conversas"
                className={cn('sz-card overflow-hidden p-0', selecionado && 'max-xl:hidden')}
              >
                {falhas.diretorio ? (
                  <div className="border-border border-b px-4 py-3.5">
                    <NaoDeuParaLer onRetry={() => router.refresh()}>
                      Não foi possível consultar os perfis das crianças. Os recados delas podem
                      estar faltando.
                    </NaoDeuParaLer>
                  </div>
                ) : null}
                {adultoFalhou ? (
                  <div className="border-border border-b px-4 py-3.5">
                    <NaoDeuParaLer
                      onRetry={() => void tentarDeNovo('voce')}
                      retrying={lendo === 'voce'}
                    >
                      Não foi possível carregar suas conversas com a equipe.
                    </NaoDeuParaLer>
                  </div>
                ) : null}
                {criancasQueFalharam.map((id) => (
                  <div key={id} className="border-border border-b px-4 py-3.5">
                    <NaoDeuParaLer onRetry={() => void tentarDeNovo(id)} retrying={lendo === id}>
                      {falhas.criancas.includes(id)
                        ? `Não foi possível carregar as conversas de ${nomeDe(id)}.`
                        : `Não foi possível carregar os pedidos de ${nomeDe(id)}.`}
                    </NaoDeuParaLer>
                  </div>
                ))}
                {visiveis.itens.length ? (
                  <ul className="m-0 list-none p-0">
                    {visiveis.itens.map((item) =>
                      item.kind === 'guardado' ? (
                        <li key={chaveDoRecado(item)} className="border-b border-border p-2">
                          <CartaoDaCrianca
                            crianca={criancas.find((c) => c.id === item.childId)!}
                            item={item}
                            agora={agora}
                            cancelando={lendo !== null}
                            onCancelar={() => cancelar(item)}
                            filtro={filtro}
                          />
                        </li>
                      ) : (
                        <LinhaDoRecado
                          filtro={filtro}
                          key={chaveDoRecado(item)}
                          item={item}
                          criancas={criancas}
                          voce={voce}
                          agora={agora}
                          atual={selecionado === chaveDoRecado(item)}
                          emPrevia={chaveDaPrevia === chaveDoRecado(item)}
                          naoLido={
                            item.kind === 'adulto' &&
                            item.thread.unread &&
                            !lidos.has(item.thread.id)
                          }
                        />
                      ),
                    )}
                  </ul>
                ) : visiveis.temMais || algumaFalha ? null : (
                  <Vazio
                    nivel="p"
                    icone={Mail}
                    className="px-5 py-6"
                    titulo="Nenhum recado com este filtro."
                    texto="Tente outro assunto ou volte à lista completa."
                    acao={{
                      rotulo: 'Ver todos os recados',
                      onClick: () => mudarFiltro({ de: null, assunto: null }),
                    }}
                  />
                )}
                {visiveis.temMais ? (
                  <div className="px-4 py-3.5">
                    {!visiveis.itens.length ? (
                      <p className="mb-3 text-[0.9rem]">
                        Nenhuma conversa corresponde ao filtro nesta parte da lista. Você pode
                        buscar nos recados anteriores.
                      </p>
                    ) : null}
                    <button
                      type="button"
                      className="sz-btn-outline min-h-11 w-full"
                      disabled={lendo !== null}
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
                  <div className="max-xl:hidden">
                    <RecadoThreadClient
                      key={previa.thread.id}
                      threadId={previa.thread.id}
                      viewerId={viewerId}
                      previa
                    />
                  </div>
                ) : selecionado || (visiveis.itens.length && !cartoes.length && !algumaFalha) ? (
                  children
                ) : null}
                {cartoes.length ? (
                  <div className="hidden xl:grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-5">
                    {cartoes.map(({ crianca, item }) => (
                      <CartaoDaCrianca
                        key={crianca.id}
                        crianca={crianca}
                        item={item}
                        agora={agora}
                        filtro={filtro}
                        cancelando={lendo !== null}
                        onCancelar={() => cancelar(item)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </>
        )}
        {!selecionado &&
          (vazia ? (
            <OndeEscrever comCriancas={!!criancas.length} />
          ) : (
            <details className="sz-card px-5 py-2">
              <summary className="min-h-11 cursor-pointer py-3 font-bold text-(--link)">
                Dúvida na aula, suporte ou conversa com outros adultos?
              </summary>
              <div className="py-3">
                <OndeEscrever comCriancas={!!criancas.length} />
              </div>
            </details>
          ))}
      </PageBody>
    </CaixaContext.Provider>
  )
}

function LinhaDeFiltro({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-wrap items-center gap-2">
      <span
        aria-hidden
        className="max-xl:sr-only w-[4.5rem] flex-none font-extrabold text-[0.85rem] text-muted-foreground"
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
      className="sz-filtro min-h-11 max-w-full whitespace-normal! [overflow-wrap:anywhere] max-xl:px-3! text-[0.85rem]"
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
  filtro,
  item,
  criancas,
  voce,
  agora,
  atual,
  emPrevia = false,
  naoLido,
}: {
  filtro: FiltroDosRecados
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
  const destino = hrefDoRecado(item)
  const href = destino ? comFiltros(destino, filtro) : null
  const conteudo = (
    <>
      <BolinhaDoRecado item={item} criancas={criancas} voce={voce} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-extrabold text-[0.85rem] text-muted-foreground">
          {ROTULO_DO_ASSUNTO[assuntoDoRecado(item)]} · {quem}
        </span>
        <span className="[overflow-wrap:anywhere] font-extrabold">{tituloDoRecado(item)}</span>
        {previa ? (
          <span className="line-clamp-2 break-words text-[0.85rem] text-muted-foreground">
            {previa}
          </span>
        ) : null}
        {aula ? <span className="text-[0.85rem] text-muted-foreground">{aula}</span> : null}
        {aguardaEquipe(item) ? (
          <span className="pt-1">
            <span className="sz-tag sz-tag-atencao whitespace-normal!">
              Aguardando {quemAtende(item)}
            </span>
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
        {naoLido ? <span className="sz-tag sz-tag-estrela">Não lido</span> : null}
      </span>
    </>
  )
  const classe = cn(
    'grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-3 max-sm:gap-2 border-border border-b px-4 py-3.5 max-sm:px-3 [overflow-wrap:anywhere] text-foreground no-underline',
    atual
      ? 'bg-(--parte-conta-suave)'
      : cn(href && 'hover:bg-(--chao)', emPrevia && 'xl:bg-(--parte-conta-suave)'),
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
  filtro,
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
  filtro: FiltroDosRecados
  onCancelar: () => Promise<void>
}) {
  const tituloId = `cartao-${chaveDoRecado(item).replace(/[^a-z0-9-]/gi, '-')}`
  const esperando = item.kind === 'guardado' || podeCancelar(item)
  const destino = hrefDoRecado(item)
  const href = destino ? comFiltros(destino, filtro) : null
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
                {item.kind === 'guardado'
                  ? etiquetaDoGuardado(item.pedido)
                  : `Aguardando ${quemAtende(item)}`}
              </span>
              <span className="text-[0.85rem] text-muted-foreground">
                {pedidoDoDia(
                  item.kind === 'guardado' ? item.pedido.createdAt : (conversa?.createdAt ?? ''),
                  agora,
                )}
              </span>
            </div>
            <p className="m-0 text-[0.9rem]">{fraseDoPedido(item, crianca.name)}</p>
            {item.kind === 'guardado' ? (
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{item.pedido.body}</p>
            ) : null}
            <CancelarPedido
              key={chaveDoRecado(item)}
              nome={crianca.name}
              ocupado={cancelando}
              onConfirmar={onCancelar}
            />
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
                <b>
                  {conversa?.lastMessageRole === 'student'
                    ? `${crianca.name}:`
                    : quemAtende(item) === 'a escola'
                      ? 'Escola:'
                      : 'Equipe:'}
                </b>{' '}
                “{previa}”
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
        <Link
          href={childHref(crianca.id)}
          prefetch={false}
          className="sz-link inline-flex items-center self-start min-h-11 text-[0.9rem]"
        >
          Ver perfil de {crianca.name}
        </Link>
      </div>
    </ChildTone>
  )
}
