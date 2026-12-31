'use client'

import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { ArrowRight, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { FalhaParcial } from '@/components/familia/estados'
import {
  COM_CRIACOES,
  type CriarDados,
  FERRAMENTA,
  type FerramentaComCriacoes,
  type ItemCriado,
  mudouEm,
  type ProximaPagina,
  type ResumoDaFerramenta,
} from '@/lib/criar'
import { IconeCriacao } from './ferramentas'
import { Janela } from './janela'

type Lista = {
  itens: ItemCriado[]
  proximas: Partial<Record<FerramentaComCriacoes, ProximaPagina>>
}
type Props = Lista & { agora: string; viewerId?: string; falharam: FerramentaComCriacoes[] }
function Projeto({ item, agora }: { item: ItemCriado; agora: string }) {
  return (
    <Link
      prefetch={false}
      href={item.href}
      className="sz-card flex min-h-20 min-w-0 items-center gap-3 p-3 hover:border-(--link) sm:p-4"
    >
      <IconeCriacao tipo={item.ferramenta} />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <strong className="block font-black leading-tight">{item.nome}</strong>
        <span className="mt-1 block text-[0.85rem] text-muted-foreground">
          {FERRAMENTA[item.ferramenta].nome} · {mudouEm(item.mudouEm, new Date(agora))}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}
const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
function Galeria({ itens, proximas, agora, viewerId, falharam }: Props) {
  const [lista, atualizar] = useState<Lista>({ itens, proximas })
  const [busca, buscar] = useState('')
  const [tipo, filtrar] = useState('')
  const [lendo, carregando] = useState(false)
  const [erro, falhou] = useState(false)
  const capturar = useLearningRequestInstance(viewerId ?? '', () => {}, 'sz:familia:session-change')
  const visiveis = lista.itens.filter(
    (i) => (!tipo || i.ferramenta === tipo) && normal(i.nome).includes(normal(busca)),
  )
  const mais = COM_CRIACOES.filter((f) => lista.proximas[f.key] && (!tipo || f.key === tipo))
  const faltam = falharam.filter((k) => !tipo || tipo === k)
  async function continuar() {
    if (!viewerId || lendo) return
    const vigente = capturar()
    carregando(true)
    falhou(false)
    try {
      const novas = await Promise.all(
        mais.map(async ({ key }) => {
          const prox = lista.proximas[key]
          if (!prox) throw Error()
          const query = new URLSearchParams({ tipo: key, cursor: prox.cursor })
          if (prox.epoch) query.set('epoch', prox.epoch)
          const r = await fetch(`/api/familia/criar/projetos?${query}`, {
            headers: { 'x-sz-viewer': viewerId },
            cache: 'no-store',
          })
          if (!r.ok) throw Error()
          const pagina: ResumoDaFerramenta = await r.json()
          if (pagina.proxima?.cursor === prox.cursor) throw Error()
          return { key, pagina }
        }),
      )
      if (!vigente()) return
      const unicos = new Map(lista.itens.map((i) => [i.href, i]))
      const pendentes = { ...lista.proximas }
      for (const { key, pagina } of novas) {
        pendentes[key] = pagina.proxima
        for (const i of pagina.itens) unicos.set(i.href, i)
      }
      atualizar({
        itens: [...unicos.values()].sort((a, b) => b.mudouEm.localeCompare(a.mudouEm)),
        proximas: pendentes,
      })
    } catch {
      if (vigente()) falhou(true)
    } finally {
      if (vigente()) carregando(false)
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          className="min-h-11 min-w-0 rounded-xl border border-(--sz-familia-line-strong) bg-card px-3"
          type="search"
          aria-label="Buscar criações"
          placeholder="Buscar pelo nome"
          value={busca}
          onChange={(e) => buscar(e.target.value)}
        />
        <select
          aria-label="Filtrar por ferramenta"
          value={tipo}
          onChange={(e) => filtrar(e.target.value)}
          className="min-h-11 min-w-0 rounded-xl border border-(--sz-familia-line-strong) bg-card px-3"
        >
          <option value="">Todas as ferramentas</option>
          {COM_CRIACOES.map((f) => (
            <option key={f.key} value={f.key}>
              {f.nome}
            </option>
          ))}
        </select>
      </div>
      {faltam.length ? (
        <p>
          Faltam os projetos do {faltam.map((k) => FERRAMENTA[k].nome).join(', do ')}. Tente
          atualizar a página.
        </p>
      ) : null}
      <p role="status" className="text-[0.9rem] text-muted-foreground">
        {visiveis.length
          ? `${visiveis.length} ${visiveis.length === 1 ? 'criação' : 'criações'}`
          : mais.length || faltam.length
            ? 'Nenhum resultado entre os projetos carregados.'
            : 'Nenhuma criação encontrada.'}
      </p>
      {tipo || busca ? (
        <button
          type="button"
          className="sz-link min-h-11 self-start"
          onClick={() => {
            filtrar('')
            buscar('')
          }}
        >
          Limpar filtros
        </button>
      ) : null}
      {visiveis.map((item) => (
        <Projeto key={item.href} item={item} agora={agora} />
      ))}
      {mais.length && viewerId ? (
        <div>
          {erro ? (
            <p role="alert">Não conseguimos carregar os próximos projetos. Tente de novo.</p>
          ) : null}
          <button
            type="button"
            className="sz-btn-outline min-h-11"
            disabled={lendo}
            onClick={continuar}
          >
            {lendo
              ? 'Buscando...'
              : busca
                ? 'Buscar também nas criações anteriores'
                : 'Carregar criações anteriores'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
export function Recentes({
  dados,
  agora,
}: {
  dados: Pick<CriarDados, 'acesso' | 'resumos' | 'viewerId'>
  agora: string
}) {
  const [mudou, fechar] = useState(false)
  useLearningRequestInstance(dados.viewerId ?? '', () => fechar(true), 'sz:familia:session-change')
  const itens: ItemCriado[] = []
  const falharam: FerramentaComCriacoes[] = []
  const proximas: Lista['proximas'] = {}
  for (const { key } of COM_CRIACOES) {
    const r = dados.resumos[key]
    if (r.state !== 'ok') {
      falharam.push(key)
      continue
    }
    if (dados.acesso[key].kind !== 'aberta') continue
    itens.push(...r.value.itens)
    if (r.value.proxima) proximas[key] = r.value.proxima
  }
  itens.sort((a, b) => b.mudouEm.localeCompare(a.mudouEm))
  if (mudou)
    return <p role="alert">Sua sessão mudou. Abra a página de novo para ver seus projetos.</p>
  if (!itens.length && !falharam.length && !Object.keys(proximas).length) return null
  return (
    <section className="flex flex-col gap-3" aria-label="Minhas criações">
      {itens.length || Object.keys(proximas).length ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="sz-h2 max-sm:text-[1.1rem]!">Continue de onde parou</h2>
            <Janela
              titulo="Minhas criações"
              classe="sz-link inline-flex min-h-11 items-center gap-1 text-[0.87rem]"
              botao={
                <>
                  Ver todas <ArrowRight size={18} aria-hidden />
                </>
              }
            >
              <Galeria {...{ itens, proximas, agora, viewerId: dados.viewerId, falharam }} />
            </Janela>
          </div>
          <div className="grid gap-3 @[42rem]/criar:grid-cols-3">
            {itens.slice(0, 3).map((item) => (
              <Projeto key={item.href} item={item} agora={agora} />
            ))}
          </div>
        </>
      ) : null}
      {falharam.length ? (
        <FalhaParcial texto="Não conseguimos carregar parte das criações.">
          Falta o que você criou no {falharam.map((key) => FERRAMENTA[key].nome).join(', no ')}.
        </FalhaParcial>
      ) : null}
    </section>
  )
}
