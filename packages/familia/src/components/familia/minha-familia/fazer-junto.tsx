'use client'

import { LiveCatalog } from '@sistemazero/member-shell/components/live/live-catalog'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { familyHref } from '@/app/(app)/minha-familia/parent-routes'
import { WorkshopGroups } from '@/components/familia/parents/workshop-groups'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { CabecalhoDaFamilia } from './cabecalho'
import { type PairChild, PairsClient } from './duplas'
import { IdeiaEmFamilia } from './primeiros-passos'
import { SugestoesDeBiblioteca } from './sugestoes'

/**
 * Fazer junto (Mesa da família, lote 3, 16/12/2026; prancha FazerJunto): as oficinas ao vivo, as
 * duplas e as sugestões de biblioteca numa tela só, com o aviso de que nada aqui é tarefa. As
 * oficinas são o catálogo dos responsáveis de sempre (os encontros, a gravação por lugar e as
 * cópias de casa) e os lugares da turma exclusiva; sem botão de compra (a venda segue fechada).
 */
export function FazerJunto({
  kids,
  viewerId,
  compraPelaConta,
}: {
  /** As crianças da família; `null` = o diretório não respondeu. */
  kids: readonly PairChild[] | null
  viewerId: string
  /** Só a sessão regular da conta adulta própria vê os lugares da turma exclusiva. */
  compraPelaConta: boolean
}) {
  return (
    <div className="sz-page flex flex-col gap-7 pt-6 pb-16 md:pt-8">
      <CabecalhoDaFamilia
        atual="Fazer junto"
        titulo="Fazer junto"
        lead="Experimentem uma ideia em casa ou escolham uma atividade do Kids. Vocês podem começar com uma folha de papel e alguns minutos juntos."
      />
      <IdeiaEmFamilia />
      <nav aria-label="Partes de Fazer junto" className="flex flex-wrap gap-2">
        {kids && kids.length < 2 ? null : (
          <a href="#duplas" className="sz-filtro">
            Duplas
          </a>
        )}
        <a href="#sugestoes" className="sz-filtro">
          Sugestões de biblioteca
        </a>
        <a href="#oficinas" className="sz-filtro">
          Oficinas ao vivo
        </a>
      </nav>
      <div className="grid items-start gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(27rem,100%),1fr))]">
        {kids && kids.length < 2 ? null : (
          <Parte id="duplas" titulo="Duplas" parte="sz-parte-criar">
            <p className="text-[0.9rem] text-muted-foreground">
              Escolha duas crianças e uma atividade de biblioteca. Cada uma entra pelo próprio
              perfil e faz a sua parte.
            </p>
            {kids ? (
              <PairsClient kids={[...kids]} viewerId={viewerId} />
            ) : (
              <p role="alert">Não deu para carregar as crianças da família agora. Tente de novo.</p>
            )}
          </Parte>
        )}
        <Parte id="sugestoes" titulo="Sugestões de biblioteca" parte="sz-parte-comunidade">
          {kids ? (
            kids.length ? (
              <>
                <p className="text-[0.9rem] text-muted-foreground">
                  Escolha uma atividade nas bibliotecas de Aprender e envie uma sugestão. Ela
                  aparece no Kids, em Atividades, para a criança fazer quando quiser.
                </p>
                <SugestoesDeBiblioteca kids={kids} viewerId={viewerId} />
              </>
            ) : (
              <p className="text-[0.9rem] text-muted-foreground">
                Para enviar sugestões pelo Kids, você precisa acompanhar uma criança com perfil
                ativo e ter permissão para organizar atividades. Enquanto isso, vocês podem
                experimentar a caça ao tesouro.
              </p>
            )
          ) : (
            <p role="alert">Não deu para carregar as crianças da família agora. Tente de novo.</p>
          )}
          <Link
            href={FAMILIA_ROUTES.bibliotecas}
            prefetch={false}
            className="inline-flex min-h-11 items-center self-start font-bold text-(--link) hover:underline"
          >
            Ver todas as bibliotecas
          </Link>
        </Parte>
      </div>
      <Parte id="oficinas" titulo="Oficinas ao vivo" parte="sz-parte-aprender">
        <LiveCatalog mode="parent" skin="adult" prepareHref={familyHref()} />
        {compraPelaConta ? <WorkshopGroups viewerId={viewerId} /> : null}
        <p className="text-[0.85rem] text-muted-foreground">
          Novas turmas aparecem aqui quando abrirem. As suas oficinas ficam em{' '}
          <Link
            href={FAMILIA_ROUTES.oficinas}
            prefetch={false}
            className="font-bold text-(--link) underline-offset-4 hover:underline"
          >
            Oficinas de Aprender
          </Link>
          .
        </p>
      </Parte>
    </div>
  )
}

function Parte({
  id,
  titulo,
  parte,
  children,
}: {
  id: string
  titulo: string
  parte: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={cn('sz-card flex min-w-0 scroll-mt-6 flex-col gap-4 p-5', parte)}
    >
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="h-6 w-1.5 rounded-full bg-(--parte)" />
        <h2 id={`${id}-titulo`} className="sz-h2">
          {titulo}
        </h2>
      </div>
      {children}
    </section>
  )
}
