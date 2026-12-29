import { afterEach, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InteractiveBlock } from '@sistemazero/core/learning'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { AGE_BANDS } = await import('@sistemazero/core/age-bands')
const { publicInteractiveBlock } = await import('@sistemazero/core/learning')
const { PecasDoKids } = await import('@sistemazero/ui/kids')
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InteractiveLessonBlock } = await import('../../src/components/learning-activity')
const { LessonPlayerProvider } = await import('../../src/components/lesson-player-context')

const DOCS = resolve(import.meta.dirname, '../../../../docs/aulas-interativas')
const abertos: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const fechar of abertos.splice(0)) await fechar()
})

async function atividadesDe(arquivo: string): Promise<InteractiveBlock[]> {
  const { blocks } = await Bun.file(resolve(DOCS, `${arquivo}.manifesto.json`)).json()
  return blocks
    .map((b: { content?: InteractiveBlock }) => b.content)
    .filter((c: InteractiveBlock | undefined) => c?.kind === 'interactive')
}

/** Uma parte da aula com as atividades nos cartões e o pé fixo embaixo, como no `LessonSections`. */
async function abrirParte(atividades: InteractiveBlock[]) {
  const el = document.createElement('div')
  document.body.append(el)
  const root = createRoot(el)
  await act(async () =>
    root.render(
      <PecasDoKids>
        <LessonPlayerProvider value={{ lessonId: 'aula', viewerId: 'amostra' } as never}>
          <div className="sz-lesson-sections">
            {atividades.map((content, i) => (
              <div key={JSON.stringify(content)} className="sz-lesson-block">
                <InteractiveLessonBlock
                  block={
                    {
                      id: `b${i}`,
                      kind: 'interactive',
                      blockRevision: 'r1',
                      sortOrder: i,
                      content: publicInteractiveBlock(content),
                    } as never
                  }
                  previewContent={content}
                />
              </div>
            ))}
            <div className="sz-lesson-nav-inner" />
          </div>
        </LessonPlayerProvider>
      </PecasDoKids>,
    ),
  )
  abertos.push(async () => {
    await act(async () => root.unmount())
    el.remove()
  })
  return {
    cartoes: [...el.querySelectorAll('.sz-lesson-block')],
    pe: el.querySelector('.sz-lesson-nav-inner'),
  }
}
const nomes = (cartao: Element | undefined) =>
  [...(cartao?.querySelectorAll('.kz-pe-da-missao button') ?? [])].map((b) => b.textContent?.trim())

for (const faixa of AGE_BANDS)
  test(`${faixa}: cada atividade tem os próprios botões, e o pé da aula não recebe nenhum`, async () => {
    const [digitar] = await atividadesDe(`${faixa}/digitacao/nativo/aula-1`)
    const [oficina] = await atividadesDe(`${faixa}/empreendedorismo/nativo/aula-1`)
    if (!digitar || !oficina) throw new Error('A aula não tem a atividade.')
    const { cartoes, pe } = await abrirParte([digitar, oficina])
    expect(cartoes).toHaveLength(2)
    expect(pe?.childElementCount).toBe(0)
    for (const cartao of cartoes) expect(nomes(cartao)).toContain('Dica')
  })

test('do Construtor em diante, a missão da aula também tem o Desfazer', async () => {
  const [mista] = await atividadesDe('construtor/simuladores/cursos/computacao/aula-8')
  if (!mista) throw new Error('A aula não tem a atividade.')
  const { cartoes } = await abrirParte([mista])
  expect(nomes(cartoes[0])).toEqual(['Dica', 'Recomeçar', 'Desfazer', 'Conferir'])
})

test('com o computador só num dos momentos, o cartão mostra um selo só', async () => {
  for (const aula of ['aula-10', 'aula-12']) {
    const [mista] = await atividadesDe(`construtor/simuladores/cursos/computacao/${aula}`)
    if (!mista) throw new Error('A aula não tem a atividade.')
    const { cartoes, pe } = await abrirParte([mista])
    const selos = [...(cartoes[0]?.querySelectorAll('.sz-lesson-chip') ?? [])]
    expect(selos.map((s) => s.textContent)).toEqual(['Faça você'])
    expect(pe?.childElementCount).toBe(0)
  }
})
