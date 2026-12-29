import { Cartao, Linha, Lista, Selo } from '@sistemazero/member-shell/components/kids'
import { Award, Coins, Download, Zap } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { AulaDoCurso, premiosDoCurso } from '@/lib/curso'

const CARTAO = 'flex flex-col gap-[calc(var(--fx-vao)*0.4)]'

/** Do Arquiteto em diante: o resultado do curso, nas palavras de quem o escreveu. */
export function VoceVaiEntregar({ children }: { children: ReactNode }) {
  return (
    <Cartao como="section" aria-labelledby="curso-entrega" className={CARTAO}>
      <h2 id="curso-entrega" className="kz-nome">
        Você vai entregar
      </h2>
      <p className="m-0">{children}</p>
    </Cartao>
  )
}

/** Do Arquiteto em diante: as aulas já abertas que têm material. */
export function Materiais({ aulas, slug }: { aulas: readonly AulaDoCurso[]; slug: string }) {
  return (
    <Cartao como="section" aria-labelledby="curso-materiais" className={CARTAO}>
      <h2 id="curso-materiais" className="kz-nome">
        Materiais
      </h2>
      <Lista juntas className="kz-materiais-do-curso">
        {aulas.map((aula) => (
          <Linha
            key={aula.id}
            como={Link}
            href={`/cursos/${encodeURIComponent(slug)}/aulas/${encodeURIComponent(aula.id)}`}
            prefetch={false}
            icone={Download}
            cor="cinza"
            nome={aula.titulo}
          />
        ))}
      </Lista>
    </Cartao>
  )
}

/** Até o Inventor: o XP e as moedas do curso inteiro, e o certificado quando ele tem. */
export function Premios({
  premios,
  terminou,
}: {
  premios: ReturnType<typeof premiosDoCurso>
  terminou: boolean
}) {
  return (
    <Cartao
      como="section"
      aria-labelledby="curso-premios"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.6)] py-[calc(var(--fx-vao)*0.6)]"
    >
      <h2 id="curso-premios" className="kz-nome min-w-0 flex-[1_1_11rem]">
        {terminou ? 'O que você ganhou' : 'No fim você ganha'}
      </h2>
      <div className="flex flex-wrap gap-[calc(var(--fx-vao)*0.4)]">
        <Selo tipo="lembrete" icone={Zap}>
          {premios.xp} XP
        </Selo>
        {premios.moedas > 0 ? (
          <Selo tipo="premio" icone={Coins}>
            {premios.moedas} moedas
          </Selo>
        ) : null}
        {premios.certificado ? (
          <Selo tipo="feito" icone={Award}>
            Certificado
          </Selo>
        ) : null}
      </div>
    </Cartao>
  )
}
