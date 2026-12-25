import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Blocks,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Medal,
  Rocket,
  Sparkles,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { cn } from '@/lib/cn'
import type { ConquistaDoExplorador } from '@/lib/conquistas-explorador'
import { FaiscaBotao, ZappyFala } from '../../faisca/faisca-parts'
import { ExploradorRecado, ExploradorSecao, Ladrilho } from '../pagina'
import { FiguraDoRecado, Pilula } from './pecas'

const FIGURA_DA_FAIXA: Partial<Record<AgeBand, typeof Compass>> = {
  faisca: Sparkles,
  explorador: Compass,
  construtor: Blocks,
}

export interface FaixaDoCaminho {
  band: AgeBand
  nome: string
  estado: 'past' | 'current' | 'next'
}

/** Quantas de "Para descobrir" abrem a página: a lista inteira passa de trinta. */
const PRIMEIRAS = 12

/**
 * Minhas conquistas (prancha Conquistas): o que a criança ganhou e, em tracejado, como ganhar o que
 * falta, com um número que ela consegue contar. Sem nenhuma ganha, a página abre com o recado e
 * continua mostrando o que dá para descobrir.
 */
export function Conquistas({
  ganhas,
  faltam,
  total,
  faltaPouco,
  faixas,
}: {
  ganhas: readonly ConquistaDoExplorador[]
  faltam: readonly ConquistaDoExplorador[]
  total: number
  faltaPouco: string | null
  faixas: readonly FaixaDoCaminho[]
}) {
  return (
    <>
      <AltoDaPagina
        titulo="Minhas conquistas"
        fala={['Minhas conquistas', 'Veja o que você já ganhou e o que ainda dá para descobrir.']}
        voltar={voltarPara('/perfil')}
      >
        <Pilula icone={Medal} className="min-h-13 bg-[#fff3c4] text-[#5b3a00] text-xl">
          {ganhas.length} de {total}
        </Pilula>
      </AltoDaPagina>
      {faltaPouco ? <ZappyFala texto={faltaPouco} tamanho="size-24" className="max-w-3xl" /> : null}
      {ganhas.length ? (
        <ExploradorSecao id="ja-ganhou" titulo="Você já ganhou">
          <Grade>
            {ganhas.map((item) => (
              <Conquista key={item.slug} item={item} ganha />
            ))}
          </Grade>
        </ExploradorSecao>
      ) : (
        <ExploradorRecado
          id="sem-conquistas"
          icone={<FiguraDoRecado icone={Medal} cor="ajuda" />}
          titulo="Sua primeira conquista está perto."
          texto="Termine uma aula e ela aparece aqui."
        >
          <FaiscaBotao
            href="/trilhas"
            amarelo
            className="fx-botao--ex"
            icone={<Rocket className="size-6" strokeWidth={2.6} aria-hidden />}
          >
            Ir para as aulas
          </FaiscaBotao>
        </ExploradorRecado>
      )}
      {faltam.length ? (
        <ExploradorSecao id="para-descobrir" titulo="Para descobrir">
          <Grade>
            {faltam.slice(0, PRIMEIRAS).map((item) => (
              <Conquista key={item.slug} item={item} ganha={false} />
            ))}
          </Grade>
          {faltam.length > PRIMEIRAS ? (
            <details className="group">
              <summary className="fx-botao fx-botao--branco w-fit cursor-pointer list-none group-open:hidden">
                <ChevronDown className="size-6" strokeWidth={2.6} aria-hidden />
                Ver todas
              </summary>
              <Grade>
                {faltam.slice(PRIMEIRAS).map((item) => (
                  <Conquista key={item.slug} item={item} ganha={false} />
                ))}
              </Grade>
            </details>
          ) : null}
        </ExploradorSecao>
      ) : null}
      {faixas.length ? (
        <section
          aria-labelledby="minhas-faixas"
          className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[1.875rem] bg-[#e5e0f7] px-5 py-5 text-(--sz-ink) shadow-[0_6px_0_#b9a7f2] md:px-7"
        >
          <h2 id="minhas-faixas" className="sz-display m-0 min-w-0 flex-1 basis-52 text-3xl">
            Minhas faixas
          </h2>
          <ol className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-3 p-0">
            {faixas.map((faixa, indice) => (
              <li
                key={faixa.band}
                aria-current={faixa.estado === 'current' ? 'step' : undefined}
                className="flex items-center gap-3 font-black text-xl"
              >
                {indice ? <ChevronRight className="size-6.5" strokeWidth={3} aria-hidden /> : null}
                <Ladrilho
                  icone={faixa.estado === 'past' ? Check : (FIGURA_DA_FAIXA[faixa.band] ?? Compass)}
                  cor={
                    faixa.estado === 'past'
                      ? 'aprender'
                      : faixa.estado === 'current'
                        ? 'ajuda'
                        : '#6b7890'
                  }
                  className="size-13.5"
                />
                {faixa.nome}
                <span className="sr-only">
                  {faixa.estado === 'past'
                    ? ', você já passou por aqui'
                    : faixa.estado === 'current'
                      ? ', você está aqui'
                      : ', a próxima'}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </>
  )
}

function Grade({ children }: { children: ReactNode }) {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-3 md:gap-5.5 xl:grid-cols-4">
      {children}
    </ul>
  )
}

function Conquista({ item, ganha }: { item: ConquistaDoExplorador; ganha: boolean }) {
  const Icone = item.icone
  return (
    <li
      className={cn(
        'fx-carta flex flex-col items-center gap-3 px-3 pt-5.5 pb-5 text-center',
        !ganha && 'bg-(--sz-surface-2)',
      )}
    >
      {ganha ? (
        <Ladrilho icone={Icone} cor={item.cor} className="size-21.5 rounded-[1.75rem]" />
      ) : (
        <span
          aria-hidden
          className="grid size-21.5 place-items-center rounded-[1.75rem] border-4 border-[#a3b2ca] border-dashed text-[#6b7890]"
        >
          <Icone className="size-11" strokeWidth={2.2} />
        </span>
      )}
      <span className="sz-display text-[1.375rem] leading-tight">{item.titulo}</span>
      <span className="font-extrabold text-(--sz-ink-muted) text-[1.0625rem] leading-snug">
        {ganha ? null : <span className="sr-only">Para ganhar: </span>}
        {item.frase}
      </span>
    </li>
  )
}
