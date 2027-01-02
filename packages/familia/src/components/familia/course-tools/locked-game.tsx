import { gameTool, type Tool, type ToolGate } from '@sistemazero/core/course-tools'
import { continueText, LockedArt } from '@sistemazero/ui/course-tools'
import { ArrowRight } from 'lucide-react'
import { cursoHref } from '@/lib/familia-routes'
export function LockedGame({
  gate,
  title,
  slug,
  tool = gameTool,
}: {
  gate: ToolGate
  title: string
  slug: string
  tool?: Tool
}) {
  const left = gate.remaining
  return (
    <section className="sz-page flex min-h-[60vh] items-center justify-center py-8">
      <div className="sz-card w-full max-w-xl space-y-3 p-5 md:p-8">
        <LockedArt art={tool.art} />
        <p className="text-sm font-bold text-muted-foreground">{title}</p>
        <h1 className="sz-display text-2xl">“{tool.title}” ainda não abriu</h1>
        <p>
          {tool.id === 'dizer' ? 'Ela' : tool.id === 'plano' ? 'O plano' : 'Ele'} abre quando você
          concluir a aula {gate.number}.
          {left !== undefined &&
            ' ' +
              (gate.started
                ? 'Você já concluiu ' +
                  ((gate.number ?? 0) - left) +
                  ', então ' +
                  (left === 1 ? 'falta 1.' : 'faltam ' + left + '.')
                : left === 1
                  ? 'Falta 1 aula.'
                  : 'Faltam ' + left + ' aulas.')}
        </p>
        <a
          href={cursoHref(slug, gate.nextId)}
          className="sz-btn-gradient w-full sm:w-fit"
          aria-label={continueText(gate) + ' • ' + gate.lessonTitle}
        >
          {continueText(gate)} <ArrowRight size={18} />
        </a>
      </div>
    </section>
  )
}
