import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Bolinhas,
  Botao,
  Destaque,
  desde,
  Progresso,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { BookOpen, Route } from 'lucide-react'
import Link from '@/components/kids/learning-link'
import { areaDaTrilha } from '@/lib/aprender'
import { type AulaDoCurso, contaDeAulas } from '@/lib/curso'
import type { ParteDaAula } from '@/lib/partes-da-aula'
import type { StudyCourseDetailView } from '@/lib/types'
import { arteDoCurso, capaDoCurso } from './capa'
import { palavraDaVolta } from './volta'

/** Onde a pessoa está no curso, com o único botão amarelo da página. */
export function DestaqueDoCurso({
  faixa,
  course,
  voltar,
  lugar,
  areaSlug,
  agora,
  partes,
  comecou,
}: {
  faixa: AgeBand
  course: StudyCourseDetailView
  voltar: { readonly href: string; readonly label: string }
  lugar: string | null
  areaSlug: string | null
  agora: AulaDoCurso | null
  partes: readonly ParteDaAula[]
  comecou: boolean
}) {
  const crianca = !desde(faixa, 'construtor')
  const { completedLessons: feitas, totalLessons: total } = course.progress
  const sobre =
    faixa === 'faisca' && agora
      ? null
      : !agora
        ? 'Você terminou este curso!'
        : crianca
          ? comecou
            ? 'Você parou bem aqui!'
            : 'Vamos começar?'
          : null
  const titulo = course.subtitle ?? agora?.titulo ?? course.title
  const partesFeitas = partes.filter((parte) => parte.estado === 'feito').length
  return (
    <Destaque
      lugar="curso"
      id="curso-agora"
      cor="verde"
      pose={sobre ? (agora ? 'happy' : 'celebrating') : undefined}
      sobre={sobre}
      ouvir={crianca && sobre ? [sobre, titulo] : null}
      placas={
        <Selo {...(lugar ? areaDaTrilha(areaSlug) : { icone: BookOpen, cor: 'azul' })}>
          {lugar ?? 'Curso'}
        </Selo>
      }
      titulo={titulo}
      arte={capaDoCurso(arteDoCurso(faixa, areaSlug, course.coverImageUrl))}
      acoes={
        agora ? (
          <Botao
            papel="seguir"
            grande
            como={Link}
            href={`/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(agora.id)}`}
            prefetch={false}
          >
            {comecou ? 'Continuar' : 'Começar'}
          </Botao>
        ) : (
          <Botao
            papel="seguir"
            grande
            icone={Route}
            como={Link}
            href={voltar.href}
            prefetch={false}
          >
            {palavraDaVolta(faixa, voltar)}
          </Botao>
        )
      }
    >
      {faixa === 'faisca' || (!comecou && agora) ? null : agora && faixa === 'explorador' ? (
        <>
          <p>
            <b>
              Aula {agora.numero} de {total}:
            </b>{' '}
            {agora.titulo}
          </p>
          {partes.length ? (
            <Bolinhas
              feitas={partesFeitas}
              total={partes.length}
              rotulo={`${partesFeitas} de ${partes.length} partes da aula feitas`}
            />
          ) : null}
        </>
      ) : faixa === 'explorador' ? (
        <Bolinhas feitas={feitas} total={total} rotulo={`${contaDeAulas(feitas, total)} feitas`} />
      ) : comecou || !agora ? (
        <>
          {agora ? (
            <p>
              <b>Agora:</b> {agora.titulo}
            </p>
          ) : null}
          <Progresso
            feito={feitas}
            total={total}
            rotulo="Aulas do curso"
            conta={contaDeAulas(feitas, total)}
            cor={desde(faixa, 'arquiteto') ? undefined : 'amarelo'}
          />
        </>
      ) : null}
    </Destaque>
  )
}
