import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import { brilho, casas, cenaComposta } from './cena-art'
import { corDa, FaiscaEstrelas } from './faisca-parts'

/**
 * O herói do curso na Faísca (proposta visual de 11/12/2026, prancha P4): a capa do curso (ou a
 * cena da praia com o gato e a estrela, quando o curso não tem capa), o nome grande com o Ouvir,
 * a frase do curso e as estrelas das aulas concluídas.
 */
export function FaiscaCursoHeroi({
  titulo,
  frase,
  capa,
  concluidas,
  total,
}: {
  titulo: string
  frase: string | null
  capa: string | null
  concluidas: number
  total: number
}) {
  const arte =
    capa ??
    cenaComposta({
      fundo: 'praia',
      extras: casas(640, 980, 470) + brilho(1080, 390),
      pecas: [
        { id: 'estrela', x: 1080, y: 390, escala: 1.3 },
        { id: 'gato', x: 640, y: 440, escala: 1.8 },
      ],
    })
  return (
    <section
      aria-labelledby="faisca-curso"
      className="fx-hero min-h-[22rem]"
      style={corDa('inicio')}
    >
      <div className="fx-hero-arte">
        <img src={arte} alt="" width={1180} height={600} />
      </div>
      <div className="relative flex max-w-3xl flex-col items-start gap-4 p-7 md:p-9">
        <span className="rounded-full bg-(--sz-action) px-4 py-1.5 font-black text-sm text-white uppercase tracking-[0.06em]">
          Curso
        </span>
        <div className="flex flex-wrap items-center gap-4 rounded-[1.5rem] bg-white/85 px-5 py-3 text-(--sz-ink)">
          <h1 id="faisca-curso" className="sz-display text-4xl md:text-5xl">
            {titulo}
          </h1>
          <ZappyOuvirButton textos={[titulo, frase ?? '']} className="fx-ouvir" />
        </div>
        {frase ? (
          <p className="rounded-full bg-white/85 px-5 py-2 font-black text-(--sz-ink) text-xl">
            {frase}
          </p>
        ) : null}
        <span className="rounded-full bg-white px-4 py-2">
          <FaiscaEstrelas acesas={estrelasDoCurso(concluidas, total)} />
        </span>
      </div>
    </section>
  )
}
