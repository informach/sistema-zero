import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, Cartao, Desenho, desde, Recado } from '@sistemazero/member-shell/components/kids'
import { CalendarDays, Route } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { modulosDoCurso, premiosDoCurso } from '@/lib/curso'
import type { ParteDaAula } from '@/lib/partes-da-aula'
import { prazoDeAcesso } from '@/lib/prazo-de-acesso'
import type { StudyCourseDetailView } from '@/lib/types'
import { ComoAprender } from '../aprender/como-aprender'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { Materiais, Premios, VoceVaiEntregar } from './ao-lado'
import { AsAulas } from './aulas'
import { DestaqueDoCurso } from './destaque'
import { palavraDaVolta } from './volta'

/** O lugar do curso na trilha de onde a pessoa veio. */
export interface LugarNaTrilha {
  readonly nome: string
  readonly areaSlug: string | null
  readonly curso: number
  readonly total: number
}

export interface DadosDoCurso {
  readonly faixa: AgeBand
  readonly course: StudyCourseDetailView
  readonly voltar: { readonly href: string; readonly label: string }
  readonly naTrilha: LugarNaTrilha | null
  /** As partes da aula de agora, até o Explorador. Vazias quando não vieram. */
  readonly partes: readonly ParteDaAula[]
  /** Só no Inventor: as trilhas de antes, para relembrar. */
  readonly relembrar: readonly { readonly id: string; readonly title: string }[]
  readonly viewerId: string
  readonly vista?: 'path' | 'list'
  readonly readOnly: boolean
  /** "Falta mostrar o seu jogo" ou a espera do Mural, no lugar do destaque. */
  readonly noMural?: ReactNode
}

/**
 * A página de um curso, a mesma para todas as matérias e nas sete faixas: o nome, o destaque com o
 * Continuar, até quando ele abre, as aulas e o que se ganha ou se entrega. Do Arquiteto em diante o
 * que acompanha o curso fica ao lado das aulas.
 */
export function Curso(dados: DadosDoCurso) {
  const { faixa, course, voltar, naTrilha, partes, relembrar, noMural } = dados
  const modulos = modulosDoCurso(course)
  const jovem = desde(faixa, 'arquiteto')
  const comPosicao = faixa === 'explorador' || faixa === 'arquiteto'
  const lugar = naTrilha
    ? comPosicao
      ? `${naTrilha.nome} · curso ${naTrilha.curso} de ${naTrilha.total}`
      : naTrilha.nome
    : null
  const alto = (
    <AltoDaPagina
      titulo={course.title}
      tituloDeCurso={
        faixa === 'faisca' && course.title.length > 24
          ? course.title.length > 32
            ? 'longo'
            : 'medio'
          : undefined
      }
      frase={lugar}
      fala={[`${course.title}.`, course.subtitle ?? '']}
      voltar={voltar}
    />
  )
  if (!modulos.length)
    return (
      <>
        {alto}
        <SemAulas faixa={faixa} voltar={voltar} />
      </>
    )

  const aulas = modulos.flatMap((modulo) => modulo.aulas)
  const agora = aulas.find((aula) => aula.estado === 'agora') ?? null
  const comecou =
    course.progress.completedLessons > 0 || partes.some((parte) => parte.estado === 'feito')
  const prazo = prazoDeAcesso(course.accessPeriod?.endsAt ?? course.access.expiresAt)
  const lista = (
    <AsAulas
      faixa={faixa}
      raiz={`/cursos/${encodeURIComponent(course.slug)}/aulas`}
      modulos={modulos}
      partes={partes}
      capa={course.coverImageUrl}
      area={naTrilha?.areaSlug ?? null}
      comecou={comecou}
      viewerId={dados.viewerId}
      vista={dados.vista}
      readOnly={dados.readOnly}
    />
  )
  const entrega = course.deliverable
  const materiais = (course.materialLessonIds ?? []).flatMap((id) => {
    const aula = aulas.find((uma) => uma.id === id)
    return aula && aula.estado !== 'trancada' ? [aula] : []
  })
  return (
    <>
      {alto}
      {noMural ?? (
        <DestaqueDoCurso
          faixa={faixa}
          course={course}
          voltar={voltar}
          lugar={faixa === 'arquiteto' ? (naTrilha?.nome ?? null) : lugar}
          areaSlug={naTrilha?.areaSlug ?? null}
          agora={agora}
          partes={partes}
          comecou={comecou}
        />
      )}
      {prazo ? (
        <p className="m-0 flex items-center gap-2.5">
          <Desenho icone={CalendarDays} />
          <span>
            {prazo.data} {prazo.falta ? <b>{prazo.falta}</b> : null}
          </span>
        </p>
      ) : null}
      {jovem && agora ? <ComoAprender faixa={faixa} aberto={!comecou} /> : null}
      {faixa === 'inventor' && relembrar.length ? <AntesDeComecar trilhas={relembrar} /> : null}
      {jovem && (entrega || materiais.length) ? (
        <div className="grid items-start gap-[calc(var(--fx-vao)*1.1)] xl:grid-cols-[minmax(0,1fr)_19.75rem]">
          {lista}
          <aside aria-label="Sobre o curso" className="flex flex-col gap-[calc(var(--fx-vao)*0.8)]">
            {entrega ? <VoceVaiEntregar>{entrega}</VoceVaiEntregar> : null}
            {materiais.length ? <Materiais aulas={materiais} slug={course.slug} /> : null}
          </aside>
        </div>
      ) : (
        lista
      )}
      {jovem || (faixa === 'faisca' && agora) ? null : (
        <Premios premios={premiosDoCurso(course)} terminou={!agora} />
      )}
    </>
  )
}

function SemAulas({ faixa, voltar }: Pick<DadosDoCurso, 'faixa' | 'voltar'>) {
  const faisca = faixa === 'faisca'
  const titulo = faisca ? 'As aulas estão chegando' : 'As aulas estão sendo preparadas'
  const frase = faisca
    ? 'Enquanto isso, tem mais na sua trilha.'
    : 'Volte daqui a pouco para ver as novidades.'
  return (
    <Recado
      titulo={titulo}
      pose="sleeping"
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao papel="seguir" grande icone={Route} como={Link} href={voltar.href} prefetch={false}>
          {palavraDaVolta(faixa, voltar)}
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

function AntesDeComecar({ trilhas }: { trilhas: DadosDoCurso['relembrar'] }) {
  return (
    <Cartao
      como="section"
      aria-labelledby="curso-antes"
      className="flex flex-col gap-[calc(var(--fx-vao)*0.5)]"
    >
      <h2 id="curso-antes" className="kz-secao">
        Antes de começar
      </h2>
      <p className="kz-apoio m-0">
        Este curso usa o que você já viu. Se quiser relembrar, estas trilhas continuam abertas.
      </p>
      <div className="flex flex-wrap gap-[calc(var(--fx-vao)*0.5)]">
        {trilhas.slice(0, 3).map(({ id, title }) => (
          <Botao
            key={id}
            papel="outro"
            icone={Route}
            como={Link}
            href={`/trilhas/${id}`}
            prefetch={false}
          >
            {title}
          </Botao>
        ))}
      </div>
    </Cartao>
  )
}
