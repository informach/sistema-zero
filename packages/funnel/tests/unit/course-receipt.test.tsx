import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import CourseReceipt from '../../src/islands/CourseReceipt'
import { courseEntry } from '../../src/lib/course-entry'

for (const slug of [
  'transformando-o-vilao-em-aliado',
  'como-ajudar-seu-filho-autista-nas-frustracoes',
]) {
  test('só a matrícula liberada dá acesso ao primeiro passo de ' + slug, () => {
    const course = courseEntry(slug, 'Curso', 'https://familia.test')
    if (!course) throw new Error('Curso sem entrada')
    const render = (
      approved: boolean,
      granted: boolean,
      expired = false,
      payment: string | null = 'pedido',
    ) =>
      renderToStaticMarkup(
        <CourseReceipt
          course={course}
          email="pessoa@example.org"
          approved={approved}
          granted={granted}
          expired={expired}
          until="30/12/2027"
          total="R$ 67,00"
          payment={payment}
          terms="/termos"
        />,
      )
    const approved = render(true, true)
    expect(approved).toContain(course.question)
    expect(approved).toContain('action="https://familia.test/entrada-curso"')
    expect(approved).toContain('/cursos/' + slug + '/comecar')
    expect(approved).toContain('R$ 67,00')
    expect(approved).toContain('30/12/2027')
    expect(approved).not.toMatch(/href="[^"]*pessoa/)
    expect(render(false, false)).toContain('Estamos aguardando a confirmação')
    expect(render(true, false)).toContain('Estamos liberando seu curso')
    expect(render(true, true, true)).toContain('O prazo deste curso terminou')
    expect(render(false, false, false, null)).toContain('Já comprou este curso?')
    for (const html of [
      render(false, false),
      render(false, true),
      render(true, false),
      render(true, true, true),
    ]) {
      expect(html).not.toContain('Receber código')
      expect(html).not.toContain('já está disponível!')
    }
  })
}
