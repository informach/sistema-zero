'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { useFaixaDosEstados } from '../faixa/estados-da-faixa-kids'
import { KidsBand } from '../kids-band'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { ChameUmAdulto } from './chame-um-adulto'
import { ESPERA_DEMORANDO_MS, FALA_DEMORANDO, TentarDeNovo } from './faisca-estados'
import { ZappyFala } from './faisca-parts'

/**
 * Os esqueletos da Faísca (canvas "Estados da Faísca, parte 2", 16/12/2026): enquanto a página
 * chega, ela já vê o nome dela, o Zappy e as formas grandes da página pronta, nas mesmas medidas
 * (nada pula quando ela chega). Depois de 8 s, o Zappy pensando diz "Está demorando um pouco." com
 * "Tentar de novo" e "Chamar um adulto", como a espera dos editores.
 *
 * ⚠️ Só a Faísca troca. A faixa vem de `useFaixaDosEstados()`: no servidor e na primeira pintura
 * não há faixa, e aparece o esqueleto de sempre (`padrao`).
 */

export type PaginaDoEsqueleto =
  | 'inicio'
  | 'criar'
  | 'aprender'
  | 'curso'
  | 'aula'
  | 'meu-espaco'
  | 'mural'
  | 'outra'

const TITULO: Readonly<Record<PaginaDoEsqueleto, string | null>> = {
  inicio: 'Início',
  criar: 'Criar',
  aprender: 'Aprender',
  curso: null,
  aula: null,
  'meu-espaco': 'Meu espaço',
  mural: 'Mural dos Criadores',
  outra: null,
}

const ESCOLHAS: readonly CreativeToolId[] = ['pinta', 'molda', 'estudio-completo', 'pensa']

/** A página de agora pelo endereço (o `loading.tsx` de fora serve a várias rotas). */
export function paginaDoEndereco(caminho: string): PaginaDoEsqueleto {
  if (caminho === '/' || caminho === '') return 'inicio'
  if (caminho === '/criar' || caminho.startsWith('/criar/')) return 'criar'
  if (caminho === '/trilhas' || caminho.startsWith('/trilhas/')) return 'aprender'
  if (/^\/cursos\/[^/]+\/aulas\//.test(caminho)) return 'aula'
  if (/^\/cursos\/[^/]+\/?$/.test(caminho)) return 'curso'
  if (caminho === '/perfil' || caminho.startsWith('/perfil/')) return 'meu-espaco'
  if (caminho.startsWith('/mural-dos-criadores')) return 'mural'
  return 'outra'
}

function Osso({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('block animate-pulse rounded-2xl bg-[#e3e9f3]', className)} />
  )
}

/** A carta branca das peças grandes, com o osso dentro. */
function Carta({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn('kids-carta flex flex-col gap-3 p-5', className)}>{children}</div>
}

function Cabecalho({ titulo }: { titulo: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {titulo ? (
        <p className="sz-display m-0 text-5xl md:text-6xl">{titulo}</p>
      ) : (
        <Osso className="h-14 w-72 max-w-full" />
      )}
      <Osso className="h-14 w-36 rounded-full" />
    </div>
  )
}

/** O Zappy de verdade, no lugar em que vai falar; o balão ainda é forma. */
function ZappyEsperando() {
  return (
    <div className="flex items-center gap-4">
      <KidsMascot expression="speaking" className="size-24 shrink-0 md:size-28" />
      <Osso className="h-16 flex-1 rounded-3xl" />
    </div>
  )
}

function Ladrilhos({ quantos = 4 }: { quantos?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {Array.from({ length: quantos }, (_, i) => `l${i}`).map((chave) => (
        <Carta key={chave} className="p-3">
          <Osso className="aspect-[4/3] w-full rounded-xl" />
          <Osso className="h-6 w-3/4" />
        </Carta>
      ))}
    </div>
  )
}

function Formas({ pagina }: { pagina: PaginaDoEsqueleto }) {
  const caminho = usePathname()
  if (pagina === 'inicio')
    return (
      <>
        <Carta className="grid gap-5 md:grid-cols-[46fr_54fr] md:p-7">
          <div className="flex flex-col gap-4">
            <ZappyEsperando />
            <Osso className="h-12 w-4/5" />
            <Osso className="h-20 w-full rounded-3xl" />
          </div>
          <Osso className="aspect-[16/10] w-full rounded-3xl" />
        </Carta>
        <div className="grid gap-4 md:grid-cols-3">
          {['p1', 'p2', 'p3'].map((chave) => (
            <Carta key={chave} className="min-h-40">
              <Osso className="size-20 rounded-3xl" />
              <Osso className="h-9 w-2/3" />
            </Carta>
          ))}
        </div>
        <Ladrilhos />
      </>
    )
  if (pagina === 'criar')
    return (
      <>
        <ZappyEsperando />
        <div className="grid grid-cols-2 gap-4 md:gap-6">
          {ESCOLHAS.map((ferramenta) => (
            <Carta key={ferramenta} className="min-h-48 items-start md:min-h-56">
              <span aria-hidden className="opacity-45 grayscale">
                <ToolArt tool={ferramenta} className="size-20 md:size-24" />
              </span>
              <Osso className="h-10 w-1/2" />
            </Carta>
          ))}
        </div>
      </>
    )
  if (pagina === 'aprender')
    return (
      <Carta className="md:p-7">
        <ZappyEsperando />
        <Osso className="h-12 w-3/5" />
        <div aria-hidden className="flex flex-wrap items-center gap-3 py-2">
          {['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'].map((chave) => (
            <span key={chave} className="size-12 animate-pulse rounded-full bg-[#e3e9f3]" />
          ))}
        </div>
        <Osso className="h-20 w-full max-w-md rounded-3xl" />
      </Carta>
    )
  if (pagina === 'curso' || pagina === 'aula') {
    // O botão de voltar é de verdade: o curso volta ao Aprender; a aula, ao curso dela.
    const curso = caminho.match(/^\/cursos\/[^/]+/)?.[0]
    const voltar = pagina === 'aula' && curso ? curso : '/trilhas'
    return (
      <>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={voltar}
            aria-label={pagina === 'aula' ? 'Voltar ao curso' : 'Voltar ao Aprender'}
            className="fx-botao fx-botao--branco"
          >
            <ArrowLeft className="size-7" strokeWidth={2.75} aria-hidden />
            Voltar
          </Link>
          <Osso className="h-12 w-72 max-w-full" />
        </div>
        <ZappyEsperando />
        <Osso className="h-[min(60vh,32rem)] w-full rounded-[1.75rem]" />
      </>
    )
  }
  if (pagina === 'meu-espaco' || pagina === 'mural')
    return (
      <>
        <ZappyEsperando />
        <Ladrilhos quantos={pagina === 'mural' ? 8 : 4} />
      </>
    )
  return (
    <>
      <ZappyEsperando />
      <Carta className="min-h-56">
        <Osso className="h-10 w-1/2" />
        <Osso className="h-24 w-full rounded-3xl" />
      </Carta>
    </>
  )
}

export function FaiscaEsqueleto({ pagina }: { pagina: PaginaDoEsqueleto }) {
  const [demorando, setDemorando] = useState(false)
  useEffect(() => {
    const relogio = window.setTimeout(() => setDemorando(true), ESPERA_DEMORANDO_MS)
    return () => window.clearTimeout(relogio)
  }, [])
  return (
    <div
      aria-busy="true"
      className="contents"
      data-faisca-esqueleto={pagina}
      data-faisca-estado={demorando ? 'demorando' : 'esperando'}
    >
      <span role="status" className="sr-only">
        Carregando…
      </span>
      <KidsBand tone="creme" larga innerClassName="flex flex-col gap-6 text-(--sz-ink)">
        <Cabecalho titulo={TITULO[pagina]} />
        {demorando ? (
          <div role="alert" className="kids-carta flex flex-col items-center gap-5 p-6">
            <ZappyFala texto={FALA_DEMORANDO} pose="thinking" tamanho="size-24" />
            <div className="flex flex-wrap justify-center gap-4">
              <TentarDeNovo onClick={() => window.location.reload()} />
              <ChameUmAdulto branco />
            </div>
          </div>
        ) : null}
        <Formas pagina={pagina} />
      </KidsBand>
    </div>
  )
}

/**
 * O esqueleto da rota: na Faísca, o desenho da página; nas outras faixas (e na primeira pintura,
 * sem faixa), o `padrao` de sempre. Sem `pagina`, descobre pelo endereço.
 */
export function EsqueletoDaFaixa({
  pagina,
  padrao,
}: {
  pagina?: PaginaDoEsqueleto
  padrao: ReactNode
}) {
  const visual = useFaixaDosEstados()
  const caminho = usePathname()
  if (visual !== 'faisca') return padrao
  return <FaiscaEsqueleto pagina={pagina ?? paginaDoEndereco(caminho)} />
}
