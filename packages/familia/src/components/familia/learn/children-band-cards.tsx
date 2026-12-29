'use client'

import Link from 'next/link'
import { useBandNames } from '@/components/familia/band-names-provider'
import { ChildAvatar } from '@/components/familia/child-tone'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import type { CriancaDaTrilha } from '@/lib/aprender-cursos'
import { bibliotecasDaCriancaHref, cursoHref } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'

/**
 * "Para fazer juntos no Kids" (Mesa da família, lote 4, prancha Aprender): cada criança na cor da faixa
 * dela, "Faixa Explorador" e "Abrir o guia da faixa" (o curso para responsáveis que a autoria marcou
 * como guia daquela faixa). Sem faixa conhecida, só o nome; sem guia publicado, sem o botão. A
 * leitura que falhou diz que falhou.
 */
export function TrilhaDasCriancas({ criancas }: { criancas: Read<CriancaDaTrilha[]> }) {
  const names = useBandNames()
  return (
    <section
      aria-labelledby="trilha-das-criancas"
      className="sz-card flex min-w-0 flex-col gap-2.5 p-5"
    >
      <h3 id="trilha-das-criancas" className="sz-h3">
        Para fazer juntos no Kids
      </h3>
      <p className="text-muted-foreground">
        Escolha uma atividade e pergunte “Como você pensou nisso?”. Deixe a criança mostrar o
        caminho que encontrou.
      </p>
      {criancas.state !== 'ok' ? (
        <NaoDeuParaLer>Tente de novo para consultar os perfis da família.</NaoDeuParaLer>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {criancas.value.map((crianca) => (
            <li key={crianca.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ChildAvatar name={crianca.name} band={crianca.band} size="sm" />
              <span className="min-w-0 flex-[1_1_10rem] [overflow-wrap:anywhere]">
                <b className="font-extrabold">{crianca.name}</b>
                {crianca.band ? ` · Faixa ${names.label(crianca.band)}` : ''}
              </span>
              {crianca.guia ? (
                <Link
                  href={cursoHref(crianca.guia.slug)}
                  prefetch={false}
                  aria-label={`Abrir o guia da faixa de ${crianca.name}`}
                  className="sz-btn-quiet min-h-11 text-[0.85rem]"
                >
                  Abrir o guia da faixa
                </Link>
              ) : null}
              <Link
                href={bibliotecasDaCriancaHref(crianca.id)}
                prefetch={false}
                className="sz-btn-outline min-h-11 text-[0.85rem]"
              >
                Ver atividades<span className="sr-only"> para {crianca.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
