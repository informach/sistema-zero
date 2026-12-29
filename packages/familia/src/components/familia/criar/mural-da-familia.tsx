import { Gamepad2 } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ChildTone } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { AvisoAutoriaMural, FAMILY_MURAL_HREF } from '@/components/familia/criar/family-showcase'
import { cn } from '@/lib/cn'
import { type CriarDados, type JogoDaFamilia, seloDoJogo } from '@/lib/criar'

/** O cartão de um jogo: a capa (ou o ladrilho tingido), o título e o selo Adulto/Criança. */
function CartaoDoJogo({ jogo }: { jogo: JogoDaFamilia }) {
  const crianca = jogo.autor === 'crianca'
  const corpo = (
    <>
      <span
        aria-hidden
        className="grid aspect-[4/3] place-items-center overflow-hidden bg-(--parte-suave) text-(--parte)"
      >
        {jogo.capa ? (
          <img src={jogo.capa} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Gamepad2 className="size-10" />
        )}
      </span>
      <span className="flex flex-col gap-1.5 p-3">
        <b className="[overflow-wrap:anywhere]">{jogo.titulo}</b>
        <span
          className={cn(
            'sz-tag self-start whitespace-normal',
            crianca ? 'sz-tag-parte' : 'sz-tag-marinho',
          )}
        >
          {crianca ? (
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--parte)" />
          ) : null}
          {seloDoJogo(jogo)}
        </span>
        {crianca && jogo.href ? (
          <span className="sr-only">Abre o jogo no Kids em outra aba.</span>
        ) : null}
      </span>
    </>
  )
  const classe =
    'relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground no-underline transition-shadow hover:shadow-md'
  let cartao: ReactNode
  if (!jogo.href) cartao = <div className={classe}>{corpo}</div>
  else if (crianca)
    cartao = (
      <a href={jogo.href} target="_blank" rel="noopener" className={classe}>
        {corpo}
      </a>
    )
  else
    cartao = (
      <Link href={jogo.href} prefetch={false} className={classe}>
        {corpo}
      </Link>
    )
  return crianca ? (
    <ChildTone band={jogo.faixa} className="h-full">
      {cartao}
    </ChildTone>
  ) : (
    <div className="sz-parte-conta h-full [--parte-suave:var(--chao-2)]">{cartao}</div>
  )
}

/**
 * O Mural da família em Criar (prancha Criar): os 4 jogos mais novos que os adultos e as crianças
 * da casa publicaram, com o selo Adulto/Criança (a criança na cor da faixa) e "Abrir o Mural".
 */
export function MuralDaFamilia({
  jogos,
  comCriancas = true,
}: {
  comCriancas?: boolean
  jogos: NonNullable<CriarDados['mural']>
}) {
  return (
    <section aria-labelledby="mural-da-familia" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div className="flex flex-col gap-0.5">
          <h2 id="mural-da-familia" className="sz-h2">
            Mural da família
          </h2>
          <span className="text-[0.9rem] text-muted-foreground">
            {comCriancas
              ? 'Joguem uma criação da família. Pergunte a quem criou qual foi a parte mais difícil de fazer.'
              : 'Aqui ficam os jogos publicados pela família.'}
          </span>
        </div>
        <Link
          href={FAMILY_MURAL_HREF}
          prefetch={false}
          className="sz-link -my-3 inline-block py-3 text-[0.95rem]"
        >
          Abrir o Mural
        </Link>
      </div>
      {jogos.state === 'classificacao' ? (
        <AvisoAutoriaMural />
      ) : jogos.state !== 'ok' ? (
        <div className="sz-card p-5">
          <NaoDeuParaLer>Os jogos continuam publicados no Mural.</NaoDeuParaLer>
        </div>
      ) : jogos.value.length === 0 ? (
        <p className="sz-card m-0 p-5 text-muted-foreground">
          Quando alguém da família publicar um jogo no Mural, ele aparece aqui.
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 max-sm:gap-3 lg:grid-cols-4">
          {jogos.value.map((jogo) => (
            <li key={jogo.id} className="min-w-0">
              <CartaoDoJogo jogo={jogo} />
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 text-[0.85rem] text-muted-foreground">
        {comCriancas ? 'Os jogos das crianças abrem no Kids em outra aba. ' : null}Seus rascunhos
        continuam privados.
      </p>
    </section>
  )
}
