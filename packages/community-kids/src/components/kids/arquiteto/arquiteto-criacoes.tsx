'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { Blocks, Box, Lightbulb, Palette } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import type { HomeCreation } from '@/lib/home-model'

export const ARQ_FERRAMENTA: Record<
  CreativeToolId,
  { nome: string; Icone: typeof Blocks; cor: string }
> = {
  'estudio-completo': { nome: 'Estúdio', Icone: Blocks, cor: '#1b5cf3' },
  pinta: { nome: 'Pinta', Icone: Palette, cor: '#6d3bf5' },
  molda: { nome: 'Molda', Icone: Box, cor: '#0e7c86' },
  pensa: { nome: 'Pensa', Icone: Lightbulb, cor: '#b55a00' },
}

const ORDEM: CreativeToolId[] = ['estudio-completo', 'pinta', 'molda', 'pensa']

function quando(iso: string, agora = Date.now()): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ''
  const dia = (valor: Date) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(valor)
  const hoje = dia(new Date(agora))
  if (dia(data) === hoje) return 'hoje'
  if (dia(data) === dia(new Date(agora - 86_400_000))) return 'ontem'
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'numeric',
  }).format(data)
}

/**
 * "Minhas criações" no Criar do Arquiteto (prancha P9): a grade com a capa, o nome e quando mudou,
 * com o filtro por ferramenta (Todas, Estúdio, Pinta, Molda, Pensa). As etiquetas extras de cada
 * criação (como "3 dúvidas abertas") chegam por `etiquetas`, pelo endereço da criação.
 */
export function ArquitetoCriacoes({
  criacoes,
  incompleta,
  etiquetas = {},
}: {
  criacoes: readonly HomeCreation[]
  incompleta: boolean
  etiquetas?: Readonly<Record<string, string>>
}) {
  const [filtro, setFiltro] = useState<CreativeToolId | 'todas'>('todas')
  const presentes = ORDEM.filter((id) => criacoes.some((item) => item.tool === id))
  const vistas = filtro === 'todas' ? criacoes : criacoes.filter((item) => item.tool === filtro)
  return (
    <section aria-labelledby="aq-minhas-criacoes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="aq-minhas-criacoes" className="sz-display text-[1.5rem]">
          Minhas criações
        </h2>
        {presentes.length > 1 ? (
          <div
            role="group"
            aria-label="Mostrar criações de"
            className="ml-auto flex flex-wrap rounded-xl bg-(--chao-alt) p-1"
          >
            {(['todas', ...presentes] as const).map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={filtro === valor}
                onClick={() => setFiltro(valor)}
                className={cn(
                  'min-h-10 rounded-[0.625rem] px-3.5 font-extrabold text-[0.9375rem]',
                  filtro === valor
                    ? 'bg-(--card) text-(--sz-ink) shadow-[0_2px_0_var(--pen-degrau-cartao)]'
                    : 'text-(--sz-ink-muted)',
                )}
              >
                {valor === 'todas' ? 'Todas' : ARQ_FERRAMENTA[valor].nome}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {incompleta ? (
        <p role="status" className="font-bold text-(--sz-ink-muted)">
          Algumas criações não carregaram agora. Abra Criar de novo para ver todas.
        </p>
      ) : null}
      {vistas.length ? (
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-3 xl:grid-cols-4">
          {vistas.map((criacao) => {
            const ferramenta = ARQ_FERRAMENTA[criacao.tool ?? 'estudio-completo']
            const { Icone, cor } = ferramenta
            const etiqueta = etiquetas[criacao.href]
            return (
              <li key={`${criacao.href}|${criacao.title}`}>
                <Link href={criacao.href} prefetch={false} className="flex flex-col gap-2">
                  <span className="aq-carta relative block aspect-[27/19] overflow-hidden">
                    {criacao.coverImageUrl ? (
                      <img
                        src={criacao.coverImageUrl}
                        alt=""
                        className="size-full bg-white object-contain"
                      />
                    ) : (
                      <span className="grid size-full place-items-center bg-(--chao-alt)">
                        <Icone className="size-12" style={{ color: cor }} aria-hidden />
                      </span>
                    )}
                    <span
                      aria-hidden
                      className="absolute top-2.5 left-2.5 grid size-8 place-items-center rounded-[0.625rem] text-white"
                      style={{ background: cor }}
                    >
                      <Icone className="size-4" />
                    </span>
                  </span>
                  <span className="truncate px-1 font-extrabold">{criacao.title}</span>
                  <span className="flex flex-wrap items-center gap-2 px-1 font-bold text-(--sz-ink-muted) text-sm">
                    {quando(criacao.updatedAt)}
                    <span className="aq-etq">{etiqueta ?? ferramenta.nome}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="aq-carta p-5 font-bold">
          {filtro === 'todas'
            ? 'Ainda não há criações guardadas na conta. Escolha uma ferramenta acima para começar.'
            : `Nada do ${ARQ_FERRAMENTA[filtro].nome} por aqui ainda.`}
        </p>
      )}
    </section>
  )
}
