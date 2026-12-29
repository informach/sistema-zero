import { Sparkles } from 'lucide-react'
import Link from 'next/link'
import { estudioProjetoHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HomeCreation } from '@/lib/home-data'
import { salvoEm } from '@/lib/inicio'

/**
 * "Seu jogo em andamento" no Início sem criança (prancha InicioSemCrianca): a criação do Estúdio
 * salva por último, quando foi salva, "Abrir no Estúdio" (abre aquele projeto) e "Todas as
 * criações". ⚠️ A prancha mostra "Seu próximo passo" do jogo: o Estúdio não guarda esse dado, então
 * a caixa só entra quando ele existir (não inventar).
 */
export function JogoEmAndamento({ criacao, now }: { criacao: HomeCreation; now: Date }) {
  const salvo = salvoEm(criacao.itemUpdatedAt, now)
  return (
    <section
      aria-labelledby="jogo-em-andamento"
      className="sz-card sz-parte-criar flex flex-col gap-3.5 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="jogo-em-andamento" className="sz-h2 max-md:text-[1.11rem]">
          Seu jogo em andamento
        </h2>
        <span className="sz-tag sz-tag-parte">Criar</span>
      </div>
      <div className="flex items-start gap-3.5">
        <span className="sz-ico sz-ico-forte size-[2.9rem] rounded-[14px]">
          <Sparkles aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="sz-h3 [overflow-wrap:anywhere]">{criacao.name}</h3>
          <span className="text-[0.85rem] text-muted-foreground">
            Estúdio{salvo ? ` · ${salvo}` : ''}
          </span>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-2.5">
        <Link href={estudioProjetoHref(criacao.itemId)} prefetch={false} className="sz-btn-outline">
          Abrir no Estúdio
        </Link>
        <Link href={FAMILIA_ROUTES.criar} prefetch={false} className="sz-btn-quiet">
          Todas as criações
        </Link>
      </div>
    </section>
  )
}

export function ComecarProjeto() {
  return (
    <section
      aria-labelledby="primeira-ideia"
      className="sz-cartao-parte sz-parte-criar flex flex-col items-start gap-3 p-5"
    >
      <span className="sz-ico sz-ico-forte">
        <Sparkles aria-hidden />
      </span>
      <h2 id="primeira-ideia" className="sz-h2">
        Que tal desenhar uma rotina?
      </h2>
      <p className="text-[0.9rem]">
        No Pinta, desenhe três momentos do dia. Experimente trocar a ordem das cenas e inventar uma
        história com elas.
      </p>
      <Link
        href={`${FAMILIA_ROUTES.criar}?ideia=rotina`}
        prefetch={false}
        className="sz-btn mt-auto max-sm:w-full"
      >
        Explorar ferramentas
      </Link>
    </section>
  )
}
