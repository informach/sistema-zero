'use client'

import type { CreativeTool } from '@sistemazero/core/creator-tools'
import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  Blocks,
  Box,
  ChevronDown,
  Layers,
  Lightbulb,
  type LucideIcon,
  Pencil,
  Sparkles,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import {
  type AcervoDoExplorador,
  type CriacaoDoAcervo,
  FERRAMENTAS_DO_ACERVO,
  itensDaPagina,
  PaginaDoAcervo,
  type RotaDoAcervo,
  somarAoAcervo,
} from '@/lib/acervo-explorador'
import { cn } from '@/lib/cn'
import type { FaiscaParte } from '../../faisca/faisca-parts'
import { FaiscaBotao } from '../../faisca/faisca-parts'
import { ToolArt } from '../../tool-art'
import { ExploradorRecado, Ladrilho, tom } from '../pagina'

const TIPO: Record<
  CreativeTool,
  { nome: string; plural: string; icone: LucideIcon; cor: FaiscaParte }
> = {
  'estudio-completo': { nome: 'Jogo', plural: 'Jogos', icone: Blocks, cor: 'estudio' },
  pinta: { nome: 'Desenho', plural: 'Desenhos', icone: Pencil, cor: 'pinta' },
  molda: { nome: 'Modelo', plural: 'Modelos', icone: Box, cor: 'molda' },
  pensa: { nome: 'Ideia', plural: 'Ideias', icone: Lightbulb, cor: 'espaco' },
}
const ORDEM: readonly CreativeTool[] = ['estudio-completo', 'pinta', 'molda', 'pensa']
const PASSO = 6
type Filtro = 'todas' | CreativeTool

const rotaDe = (ferramenta: CreativeTool) =>
  FERRAMENTAS_DO_ACERVO.find((item) => item.id === ferramenta)?.rota ?? null

/**
 * Minhas criações (pranchas Acervo e AcervoVazio): as quatro ferramentas juntas, com o filtro por
 * figura e o número de cada uma. "Ver mais" mostra o que já veio e, acabando, pede a próxima página
 * à conta. Trocar o nome, copiar ou tirar uma criação continua na galeria da ferramenta dela.
 */
export function Acervo({
  viewerId,
  inicial,
  criar,
}: {
  viewerId: string
  inicial: AcervoDoExplorador
  /** Para onde vai o "Criar a primeira". */
  criar: string
}) {
  const [itens, setItens] = useState(inicial.itens)
  const [cursores, setCursores] = useState(inicial.cursores)
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [visiveis, setVisiveis] = useState(PASSO)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState(
    inicial.falhou ? 'Uma parte não veio agora. Ela continua guardada.' : '',
  )

  const escolhidos = filtro === 'todas' ? itens : itens.filter((item) => item.ferramenta === filtro)
  const faltaPedir = (Object.keys(cursores) as RotaDoAcervo[]).filter(
    (rota) => filtro === 'todas' || rotaDe(filtro) === rota,
  )
  const escondidos = Math.max(0, escolhidos.length - visiveis)

  async function verMais() {
    if (ocupado) return
    setAviso('')
    if (escondidos > 0) {
      setVisiveis((n) => n + PASSO)
      return
    }
    setOcupado(true)
    const respostas = await Promise.all(
      faltaPedir.map(async (rota) => {
        try {
          const resposta = await sessionFetch(
            `/api/plataforma/acervo/${rota}?cursor=${encodeURIComponent(cursores[rota] ?? '')}`,
            { headers: { 'x-sz-viewer': viewerId } },
          )
          if (!resposta.ok) return { rota, pagina: null }
          const pagina = PaginaDoAcervo.safeParse(await resposta.json())
          return { rota, pagina: pagina.success ? pagina.data : null }
        } catch {
          return { rota, pagina: null }
        }
      }),
    )
    let lista: readonly CriacaoDoAcervo[] = itens
    const proximos = { ...cursores }
    for (const { rota, pagina } of respostas) {
      if (!pagina) continue
      const ferramenta = FERRAMENTAS_DO_ACERVO.find((item) => item.rota === rota)
      const abre = itens.some((item) => item.ferramenta === ferramenta?.id && item.href !== null)
      lista = somarAoAcervo(
        lista,
        itensDaPagina(rota, pagina, abre),
        pagina.restarted ? rota : undefined,
      )
      if (pagina.nextCursor) proximos[rota] = pagina.nextCursor
      else delete proximos[rota]
    }
    setItens([...lista])
    setCursores(proximos)
    setVisiveis((n) => n + PASSO)
    if (respostas.some((resposta) => !resposta.pagina))
      setAviso('Não veio tudo agora. Tente de novo.')
    setOcupado(false)
  }

  if (!itens.length && !faltaPedir.length)
    return inicial.falhou ? (
      <ExploradorRecado
        id="acervo-falhou"
        pose="thinking"
        titulo="Suas criações não vieram agora."
        texto="Elas continuam guardadas."
      >
        <BotaoDoExplorador cor="amarelo" onClick={() => window.location.reload()}>
          Tentar de novo
        </BotaoDoExplorador>
      </ExploradorRecado>
    ) : (
      <ExploradorRecado
        id="acervo-vazio"
        arte="/ilustra/criar.webp"
        titulo="Suas criações vão morar aqui."
        texto="Jogo, desenho, modelo ou ideia: tudo fica guardado."
      >
        <FaiscaBotao
          href={criar}
          amarelo
          className="fx-botao--ex"
          icone={<Sparkles className="size-6" strokeWidth={2.6} aria-hidden />}
        >
          Criar a primeira
        </FaiscaBotao>
      </ExploradorRecado>
    )

  const contar = (ferramenta: Filtro) => {
    const total =
      ferramenta === 'todas'
        ? itens.length
        : itens.filter((item) => item.ferramenta === ferramenta).length
    const rota = ferramenta === 'todas' ? null : rotaDe(ferramenta)
    const temMais =
      ferramenta === 'todas' ? Object.keys(cursores).length > 0 : rota ? rota in cursores : false
    return { numero: `${total}${temMais ? '+' : ''}`, fala: `${temMais ? 'mais de ' : ''}${total}` }
  }

  return (
    <>
      <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-3">
        {(['todas', ...ORDEM] as const).map((id) => {
          const { numero, fala } = contar(id)
          const nome = id === 'todas' ? 'Todas' : TIPO[id].plural
          return (
            <button
              key={id}
              type="button"
              aria-pressed={filtro === id}
              aria-label={`${nome}, ${fala}`}
              onClick={() => {
                setFiltro(id)
                setVisiveis(PASSO)
              }}
              className="inline-flex min-h-15.5 items-center gap-3 rounded-[1.25rem] bg-white py-2 pr-4.5 pl-2.5 font-black text-(--sz-ink) text-[1.1875rem] shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] aria-pressed:shadow-[0_0_0_4px_var(--sz-action),0_5px_0_4px_var(--sz-action-step)]"
            >
              <Ladrilho
                icone={id === 'todas' ? Layers : TIPO[id].icone}
                cor={id === 'todas' ? '#0f1a33' : TIPO[id].cor}
                className="size-10.5 rounded-[0.875rem]"
              />
              {nome}
              <span className="text-(--sz-ink-muted)">{numero}</span>
            </button>
          )
        })}
      </div>
      {escolhidos.length ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:gap-6 xl:grid-cols-3">
          {escolhidos.slice(0, visiveis).map((item) => (
            <Criacao key={item.chave} item={item} />
          ))}
        </ul>
      ) : filtro !== 'todas' ? (
        <p className="fx-carta m-0 p-6 font-extrabold text-xl">
          Você ainda não tem {TIPO[filtro].plural.toLocaleLowerCase('pt-BR')} aqui.
        </p>
      ) : null}
      {aviso ? (
        <p role="status" className="m-0 font-extrabold text-lg">
          {aviso}
        </p>
      ) : null}
      {escondidos > 0 || faltaPedir.length ? (
        <div className="flex justify-center">
          <BotaoDoExplorador
            icone={ChevronDown}
            className="fx-botao--g"
            disabled={ocupado}
            onClick={() => void verMais()}
          >
            {escondidos > 0 && !faltaPedir.length ? `Ver mais ${escondidos}` : 'Ver mais'}
          </BotaoDoExplorador>
        </div>
      ) : null}
    </>
  )
}

function Criacao({ item }: { item: CriacaoDoAcervo }) {
  const { nome, icone: Icone, cor } = TIPO[item.ferramenta]
  const corpo = (
    <>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[1.125rem] bg-(--sz-ground-alt)">
        {item.capa ? (
          <img src={item.capa} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center">
            <ToolArt tool={item.ferramenta} className="size-2/5" />
          </span>
        )}
        <span
          className="absolute top-2.5 left-2.5 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-(--fx-cor) py-0.5 pr-3 pl-2.5 font-black text-[0.9375rem] text-white shadow-[0_0_0_2px_#fff]"
          style={tom(cor)}
        >
          <Icone className="size-4.5" strokeWidth={2.8} aria-hidden />
          {nome}
        </span>
      </span>
      <span className="sz-display block px-2 pt-3 pb-1.5 text-lg leading-tight [overflow-wrap:anywhere] md:text-[1.375rem]">
        {item.titulo}
      </span>
    </>
  )
  const classe = cn('fx-carta block h-full min-w-0 p-2.5', !item.href && 'opacity-75')
  return (
    <li className="min-w-0">
      {item.href ? (
        <Link href={item.href} prefetch={false} className={classe}>
          {corpo}
        </Link>
      ) : (
        <span className={classe}>{corpo}</span>
      )}
    </li>
  )
}
