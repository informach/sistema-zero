'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { Blocks } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import type { AcervoItem } from '@/lib/home-data-read'
import { FAISCA_COR } from '../faisca/faisca-parts'
import { FAISCA_FERRAMENTA } from '../home/faisca-home'

const FILTROS: { id: CreativeToolId | 'tudo'; nome: string }[] = [
  { id: 'tudo', nome: 'Tudo' },
  { id: 'estudio-completo', nome: 'Estúdio' },
  { id: 'pinta', nome: 'Pinta' },
  { id: 'molda', nome: 'Molda' },
  { id: 'pensa', nome: 'Pensa' },
]

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const

/** "hoje", "ontem", o dia da semana até 6 dias, depois a data. */
export function quandoFoi(iso: string, agora = new Date()): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return ''
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dias = Math.round((dia(agora) - dia(data)) / 86_400_000)
  if (dias <= 0) return 'hoje'
  if (dias === 1) return 'ontem'
  if (dias < 7) return DIAS[data.getDay()] ?? ''
  return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
}

/** O formato de cada criação no acervo do Inventor (o guia: reconhecer diferenças entre formatos). */
const FORMATO_DA_FERRAMENTA: Record<CreativeToolId, string> = {
  'estudio-completo': 'Projeto do Estúdio',
  pinta: 'Desenho do Pinta',
  molda: 'Modelo do Molda',
  pensa: 'Quadro do Pensa',
}

/**
 * O tamanho guardado da criação, do jeito que se lê (o Inventor compara formatos e tamanhos):
 * "800 B", "120 KB", "1,4 MB". O Pensa não manda tamanho, e aí nada aparece.
 */
export function tamanhoLegivel(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`
  return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`
}

/** "ontem às 19h40": o dia como no Construtor e a hora, para achar a versão certa (Inventor). */
export function quandoComHora(iso: string, agora = new Date()): string {
  const dia = quandoFoi(iso, agora)
  const data = new Date(iso)
  if (!dia || Number.isNaN(data.getTime())) return dia
  const hora = `${data.getHours()}h${String(data.getMinutes()).padStart(2, '0')}`
  return `${dia} às ${hora}`
}

const FORMATO: Record<NonNullable<AcervoItem['imagem']>['formato'], string> = {
  png: 'PNG',
  gif: 'GIF',
  folha: 'folha de sprites',
  svg: 'SVG',
}

const SELO =
  'rounded-full px-3 py-1 font-black text-xs uppercase tracking-[0.06em] whitespace-nowrap'

/**
 * O Meu acervo do Construtor (proposta visual de 11/12/2026, prancha P8): tudo o que a criança criou
 * numa lista só, com a ferramenta, o nome, quando mudou e o Abrir; os filtros por ferramenta no alto.
 * Os selos são os que a conta sabe: "Editável" (toda criação), "Publicado" (o jogo do Estúdio está
 * no ar no Mural; o "Ver" abre o post) e "Imagem" (a criança baixou a imagem do desenho do Pinta; o
 * arquivo ficou no aparelho dela, então o selo diz o formato e quando, sem "Ver").
 *
 * O Inventor (prancha P9 da proposta dele) vê também o formato de cada criação ("Projeto do
 * Estúdio · editável") e quando ela mudou com a hora.
 */
export function ConstrutorAcervo({
  criacoes,
  completo,
  inventor = false,
}: {
  criacoes: readonly AcervoItem[]
  completo: boolean
  inventor?: boolean
}) {
  const [filtro, setFiltro] = useState<CreativeToolId | 'tudo'>('tudo')
  const ferramentas = new Set(criacoes.flatMap((criacao) => (criacao.tool ? [criacao.tool] : [])))
  const filtros = FILTROS.filter((f) => f.id === 'tudo' || ferramentas.has(f.id))
  const lista = filtro === 'tudo' ? criacoes : criacoes.filter((c) => c.tool === filtro)
  return (
    <section aria-labelledby="meu-acervo" className="fx-carta flex flex-col gap-4 p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="meu-acervo" className="sz-display flex-1 text-3xl">
          Meu acervo
        </h2>
        {filtros.length > 2 ? (
          <div
            role="group"
            aria-label="Mostrar"
            className="flex flex-wrap gap-1.5 rounded-2xl bg-(--sz-ground-alt) p-1.5"
          >
            {filtros.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className={cn(
                  'min-h-10 rounded-xl px-3.5 font-extrabold',
                  filtro === f.id
                    ? 'bg-white text-(--sz-ink) shadow-[0_2px_0_var(--sz-line)]'
                    : 'text-(--sz-ink-muted)',
                )}
              >
                {f.nome}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {lista.length ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {lista.map((criacao) => {
            const ferramenta = criacao.tool ? FAISCA_FERRAMENTA[criacao.tool] : null
            const Icone = ferramenta?.Icone ?? Blocks
            const cor = FAISCA_COR[ferramenta?.parte ?? 'criar'].cor
            const quando = inventor
              ? quandoComHora(criacao.updatedAt)
              : quandoFoi(criacao.updatedAt)
            return (
              <li
                key={`${criacao.href}|${criacao.title}`}
                className="flex items-center gap-3 border-(--sz-line) border-t-2 py-2.5 first:border-t-0"
              >
                {criacao.coverImageUrl ? (
                  <img
                    src={criacao.coverImageUrl}
                    alt=""
                    className="size-11 shrink-0 rounded-xl bg-white object-contain shadow-[0_0_0_2px_var(--sz-line)]"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-white"
                    style={{ background: cor }}
                  >
                    <Icone className="size-5" />
                  </span>
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <b className="truncate font-black">{criacao.title}</b>
                  <span className="font-bold text-(--sz-ink-muted) text-sm">
                    {inventor && criacao.tool
                      ? `${FORMATO_DA_FERRAMENTA[criacao.tool]} · editável${criacao.bytes ? ` · ${tamanhoLegivel(criacao.bytes)}` : ''}`
                      : (ferramenta?.nome ?? 'Criação')}
                    {quando ? ` · ${quando}` : ''}
                  </span>
                </span>
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  <span className={cn(SELO, 'hidden bg-[#e2ebff] text-[#1343b8] sm:inline')}>
                    Editável
                  </span>
                  {criacao.publicado ? (
                    <>
                      <span className={cn(SELO, 'bg-[#dcfce7] text-[#166534]')}>Publicado</span>
                      <Link
                        href={criacao.publicado.href}
                        prefetch={false}
                        className="font-black text-(--sz-ink) text-sm underline underline-offset-2"
                        aria-label={`Ver ${criacao.title} no Mural`}
                      >
                        Ver
                      </Link>
                    </>
                  ) : null}
                  {criacao.imagem ? (
                    <span
                      className={cn(SELO, 'bg-[#f3e8ff] text-[#6b21a8]')}
                      title={`Imagem ${FORMATO[criacao.imagem.formato]} baixada ${quandoFoi(criacao.imagem.exportadoEm)}`}
                    >
                      Imagem
                      <span className="sr-only">
                        {` ${FORMATO[criacao.imagem.formato]} baixada ${quandoFoi(criacao.imagem.exportadoEm)}`}
                      </span>
                    </span>
                  ) : null}
                </span>
                <Link
                  href={criacao.href}
                  prefetch={false}
                  className={`fx-botao ${inventor ? 'fx-botao--in' : 'fx-botao--co'} fx-botao--branco min-h-11 shrink-0 px-4 text-base`}
                  aria-label={`Abrir ${criacao.title}`}
                >
                  Abrir
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="font-bold text-(--sz-ink-muted)">
          {criacoes.length
            ? 'Nada desta ferramenta por enquanto.'
            : 'Suas criações aparecem aqui assim que você guardar a primeira.'}
        </p>
      )}
      {completo ? null : (
        <p role="status" className="font-bold text-(--sz-ink-muted) text-sm">
          Algumas criações não carregaram agora. Elas continuam guardadas.
        </p>
      )}
      <p className="font-bold text-(--sz-ink-muted) text-sm">
        Editável: dá para continuar criando. Publicado: está no Mural. Imagem: você baixou a imagem
        deste desenho.
      </p>
    </section>
  )
}
