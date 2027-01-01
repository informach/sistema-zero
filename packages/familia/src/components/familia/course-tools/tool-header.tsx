import { ToolArt } from '@sistemazero/ui/course-tools'
import { ArrowLeft, ChevronRight, Target } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cursoHref } from '@/lib/familia-routes'
import './tool-header.css'

/**
 * O caminho de volta para o curso, fora do cartão. No celular vira uma linha só, com a seta: sem ela
 * a pessoa não tem como voltar para as aulas.
 */
export function ToolPath({ slug, course, name }: { slug: string; course: string; name: string }) {
  return (
    <nav className="tool-path" aria-label="Caminho">
      <div>
        <Link href={cursoHref(slug)}>
          <ArrowLeft aria-hidden />
          <span>{course}</span>
        </Link>
        <span className="tool-path-here" aria-current="page">
          <ChevronRight aria-hidden />
          {name}
        </span>
      </div>
    </nav>
  )
}

/**
 * O cabeçalho de toda ferramenta de curso. É baixo de propósito: em 360 × 640 a primeira pergunta
 * (ou a frase do dia) precisa aparecer sem rolar. Quem decide o arranjo é o espaço do cartão.
 */
export function ToolHeader({
  art,
  name,
  intro,
  purpose,
  child,
  actions,
}: {
  art: string
  name: string
  /** Aparece só quando sobra espaço; não pode trazer nada que a pessoa precise saber. */
  intro?: string
  purpose: string
  child?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="tool-top">
      <header>
        <ToolArt art={art} />
        <div className="tool-name">
          <h1>{name}</h1>
          {intro && <p>{intro}</p>}
        </div>
        <div className="tool-child">{child}</div>
        <div className="tool-purpose">
          <Target aria-hidden />
          <p>
            <strong>Pra quê: </strong>
            {purpose}
          </p>
        </div>
        <div className="tool-actions">{actions}</div>
      </header>
    </div>
  )
}
