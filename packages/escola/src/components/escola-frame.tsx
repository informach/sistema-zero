'use client'

import { SystemLogo } from '@sistemazero/ui/system-logo'
import { usePathname } from 'next/navigation'
import type { CSSProperties, ReactNode } from 'react'
import { isEscolaLessonPath, lessonSectionOf, sectionBack } from '@/lib/escola-course'

/**
 * A moldura da área logada, pelo endereço (A4). Nas telas da escola, o menu lateral e a área clara
 * (A1). Na AULA (`/jornada/cursos/<slug>/aulas/<id>` e o mesmo na Formação), a aula ocupa a largura
 * inteira com o tema das aulas do Kids e do Família (`sz-lesson-ui`, o mesmo gerador do Família:
 * `globals.generated.css`), e o menu dá lugar a uma barra escura com o caminho de volta para a área.
 *
 * As peças do Escola (o menu, a barra) ficam dentro de `sz-community-chrome`: na aula, só ali as
 * regras e os papéis do Escola continuam valendo (o gerador fecha o resto atrás de
 * `body:not(:has(.sz-lesson-ui))`). Por isso o leiaute da aula usa só utilitárias, que não passam
 * pelo gerador.
 */
export function EscolaFrame({
  sidebar,
  personName,
  children,
}: {
  sidebar: ReactNode
  personName: string
  children: ReactNode
}) {
  const pathname = usePathname() ?? '/'
  const lesson = isEscolaLessonPath(pathname)
  const skip = (
    <a href="#conteudo" className="escola-skip">
      Pular para o conteúdo
    </a>
  )
  if (!lesson)
    return (
      <div className="escola-app">
        <div className="sz-community-chrome contents">
          {skip}
          {sidebar}
        </div>
        <main id="conteudo" className="escola-main">
          {children}
        </main>
      </div>
    )
  const back = sectionBack(lessonSectionOf(pathname) ?? 'jornada')
  const name = personName.trim()
  return (
    // `kids-shell-row`: o tema das aulas declara ali a largura da lista de aulas (a gaveta da direita
    // e a alça leem `--lesson-outline-width`), como na moldura do Família.
    <div
      data-lesson="true"
      className="sz-lesson-ui kids-shell-row flex min-h-dvh flex-col bg-background"
    >
      <div className="sz-community-chrome contents">
        {skip}
        <header className="escola-lessonbar">
          <SystemLogo system="escola" surface="escuro" className="escola-lessonbar-logo" />
          <a className="escola-lessonbar-back" href={back.href}>
            <span aria-hidden="true">←</span>
            {back.label}
          </a>
          {name ? <span className="escola-lessonbar-me">{name}</span> : null}
        </header>
      </div>
      <main
        id="conteudo"
        // Sem abas embaixo e sem barra presa no topo: o rodapé da aula encosta na base e a
        // transmissão (curso ao vivo) gruda perto do topo.
        style={
          { '--sz-lesson-tabs-height': '0px', '--sz-lesson-stage-top': '0.75rem' } as CSSProperties
        }
        className="kids-aula w-full min-w-0 flex-1 px-4 pt-6 pb-40 md:px-8 md:pt-8 md:pb-32"
      >
        {children}
      </main>
    </div>
  )
}
