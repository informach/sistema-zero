import Link from 'next/link'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { Vazio } from '@/components/familia/estados'
import { type Experimento, linhaDoExperimento } from '@/lib/criar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'

/**
 * "Meus experimentos" (prancha Criar): os 2 ou 3 experimentos mais novos que o adulto fez nas
 * bibliotecas, lidos pela rota de cada criança da família, com o nome da biblioteca quando deu e
 * "Bibliotecas" ao lado. Sem criança, a página nem monta o bloco.
 */
export function MeusExperimentos({
  experimentos,
  now,
}: {
  experimentos: Read<Experimento[]>
  now: Date
}) {
  return (
    <section
      aria-labelledby="experimentos"
      className="sz-card flex min-w-0 flex-col gap-2.5 p-5 max-md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 id="experimentos" className="sz-h3">
          Meus experimentos
        </h3>
        <Link
          href={FAMILIA_ROUTES.bibliotecas}
          prefetch={false}
          className="sz-link -my-3 inline-block py-3 text-[0.9rem]"
        >
          Bibliotecas
        </Link>
      </div>
      <p className="m-0 text-[0.85rem] text-muted-foreground">
        Experimente uma atividade antes de sugerir ao seu filho. Suas tentativas ficam separadas do
        progresso dele.
      </p>
      {experimentos.state !== 'ok' ? (
        <NaoDeuParaLer className="pt-1" />
      ) : experimentos.value.length === 0 ? (
        <Vazio
          nivel="p"
          className="border-border border-t pt-2.5"
          titulo="Nenhum experimento ainda."
          texto="Em Bibliotecas, abra uma atividade e escolha Experimentar como adulto."
          acao={{ rotulo: 'Abrir as bibliotecas', href: FAMILIA_ROUTES.bibliotecas }}
        />
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {experimentos.value.map((item) => (
            <li
              key={item.demoId}
              className="flex min-w-0 items-center justify-between gap-3 border-border border-t py-2"
            >
              <span className="flex min-w-0 flex-col">
                <b className="text-[0.95rem] [overflow-wrap:anywhere]">{item.titulo}</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {linhaDoExperimento(item, now)}
                </span>
              </span>
              <Link
                href={item.href}
                prefetch={false}
                aria-label={`Abrir o experimento ${item.titulo}`}
                className="sz-btn-quiet min-h-11 shrink-0 px-3 text-[0.9rem]"
              >
                Abrir
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
