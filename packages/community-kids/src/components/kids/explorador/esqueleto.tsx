'use client'

import { ESPERA_DEMORANDO_MS } from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import { RefreshCw } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { type PaginaDoEsqueleto, paginaDoEndereco } from '@/lib/pagina-do-esqueleto'
import { ChameUmAdulto } from '../faisca/chame-um-adulto'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { EsperaDaPlataforma } from '../faixa/esperas'
import { KidsBand } from '../kids-band'
import { ExploradorRecado, VoltarPara } from './pagina'

/**
 * As páginas do Explorador chegando (proposta de 24/12/2026): o título de verdade e as formas da
 * própria página; depois de 8 segundos, "Está demorando um pouco.".
 */

/** A página inteira do recado, na faixa creme das páginas. */
export function PaginaDoRecado({ children }: { children: ReactNode }) {
  return (
    <KidsBand tone="creme" innerClassName="flex min-h-[70dvh] flex-col justify-center gap-6">
      {children}
    </KidsBand>
  )
}

export const TentarDeNovoDoExplorador = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="fx-botao fx-botao--ex fx-botao--g"
    style={corDa('inicio')}
  >
    <RefreshCw className="size-7" strokeWidth={2.75} aria-hidden />
    Tentar de novo
  </button>
)

const TITULOS: Readonly<Record<PaginaDoEsqueleto, string | null>> = {
  inicio: 'Início',
  criar: 'Criar',
  aprender: 'Aprender',
  curso: null,
  aula: null,
  'meu-espaco': 'Meu espaço',
  mural: 'Mural',
  outra: null,
}
const COR_DA_PAGINA: Readonly<Record<PaginaDoEsqueleto, FaiscaParte>> = {
  inicio: 'inicio',
  criar: 'criar',
  aprender: 'aprender',
  curso: 'inicio',
  aula: 'inicio',
  'meu-espaco': 'espaco',
  mural: 'rosa',
  outra: 'inicio',
}

function Osso({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('block animate-pulse rounded-2xl bg-[#d5deeb]', className)} />
  )
}

/** O herói esperando: a cor da página bem clara, com o lugar do botão amarelo. */
function HeroiChegando({ parte }: { parte: FaiscaParte }) {
  const osso = 'bg-[color-mix(in_oklab,var(--fx-cor)_34%,white)]'
  return (
    <div
      aria-hidden
      style={corDa(parte)}
      className="grid overflow-hidden rounded-[2.25rem] bg-[color-mix(in_oklab,var(--fx-cor)_22%,white)] md:min-h-[24rem] md:grid-cols-2"
    >
      <div className="flex flex-col justify-center gap-5 p-6 md:p-10">
        <Osso className={cn('h-8 w-48 max-w-full rounded-full', osso)} />
        <Osso className={cn('h-13 w-4/5', osso)} />
        <Osso className={cn('h-16 w-full', osso)} />
        <Osso className="h-17 w-56 max-w-full rounded-[1.375rem] bg-[#ffe09a]" />
      </div>
      <span className="min-h-40 bg-[color-mix(in_oklab,var(--fx-cor)_12%,white)] max-md:order-first" />
    </div>
  )
}

function CartoesChegando({ quantos, alto = false }: { quantos: number; alto?: boolean }) {
  return (
    <div aria-hidden className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: quantos }, (_, i) => `c${i}`).map((chave) => (
        <div key={chave} className="fx-carta flex flex-col gap-4 p-5">
          {alto ? (
            <Osso className="aspect-[4/3] w-full" />
          ) : (
            <Osso className="h-10 w-3/5 rounded-xl" />
          )}
          <Osso className={alto ? 'h-6 w-3/4' : 'h-10 w-full rounded-full'} />
          {alto ? null : <Osso className="h-5 w-2/3" />}
        </div>
      ))}
    </div>
  )
}

function FormasDaPagina({ pagina }: { pagina: PaginaDoEsqueleto }) {
  const parte = COR_DA_PAGINA[pagina]
  if (pagina === 'mural') return <CartoesChegando quantos={6} alto />
  // A aula não tem uma forma só (vídeo, desafio, projeto): a cena desenhada, como a da retomada.
  if (pagina === 'aula')
    return <EsperaDaPlataforma faixa="explorador" momento="atividade" frase="Abrindo a sua aula" />
  if (pagina === 'outra')
    return (
      <div aria-hidden className="flex flex-col gap-4">
        {['l1', 'l2', 'l3', 'l4'].map((chave) => (
          <div key={chave} className="fx-carta flex items-center gap-5 p-5">
            <Osso className="size-14 shrink-0" />
            <span className="flex flex-1 flex-col gap-3">
              <Osso className="h-6 w-2/5" />
              <Osso className="h-5 w-4/5" />
            </span>
          </div>
        ))}
      </div>
    )
  return (
    <>
      <HeroiChegando parte={parte} />
      <CartoesChegando quantos={3} alto={pagina === 'criar'} />
    </>
  )
}

/** A página do Explorador chegando: o título de verdade e as formas dela; depois, a demora. */
export function ExploradorEsqueleto({
  pagina: pedida,
}: {
  pagina?: PaginaDoEsqueleto | undefined
}) {
  const caminho = usePathname() ?? '/'
  const pagina = pedida ?? paginaDoEndereco(caminho)
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    const relogio = window.setTimeout(() => setDemorando(true), ESPERA_DEMORANDO_MS)
    return () => window.clearTimeout(relogio)
  }, [])
  if (demorando)
    return (
      <PaginaDoRecado>
        <div role="alert" data-explorador-esqueleto="demorando">
          <ExploradorRecado
            id="esta-demorando"
            nivel={1}
            pose="thinking"
            titulo="Está demorando um pouco."
            texto="Pode ser a internet. Nada se perdeu."
          >
            <TentarDeNovoDoExplorador onClick={() => window.location.reload()} />
            <ChameUmAdulto branco grande={false} className="fx-botao--ex fx-botao--g" />
          </ExploradorRecado>
        </div>
      </PaginaDoRecado>
    )
  const titulo = TITULOS[pagina]
  const curso = caminho.match(/^\/cursos\/[^/]+/)?.[0]
  return (
    <div aria-busy="true" className="contents" data-explorador-esqueleto={pagina}>
      <span role="status" className="sr-only">
        Carregando…
      </span>
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8 text-(--sz-ink)">
        <div className="flex flex-wrap items-center gap-4">
          {pagina === 'curso' || pagina === 'aula' ? (
            // O caminho de volta é de verdade: o curso volta ao Aprender; a aula, ao curso dela.
            <VoltarPara
              href={pagina === 'aula' && curso ? curso : '/trilhas'}
              rotulo={pagina === 'aula' ? 'Voltar ao curso' : 'Voltar para Aprender'}
            />
          ) : titulo ? (
            <p className="sz-display m-0 text-4xl md:text-5xl">{titulo}</p>
          ) : (
            <Osso className="h-12 w-64 max-w-full" />
          )}
        </div>
        <FormasDaPagina pagina={pagina} />
      </KidsBand>
    </div>
  )
}
