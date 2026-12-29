/**
 * "Para quem cria" (a Proposta da parte, Visionário, 18/12/2026) nos blocos do Pinta e do Molda:
 * ida e volta do formulário, vazio = sem a chave `brief`, e a recusa antes de salvar.
 */
import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type LessonBrief,
  lessonBriefIssue,
  moldaLessonBlockIssue,
} from '@sistemazero/core/learning'
import {
  type BlockForm,
  briefFormFromContent,
  buildContent,
  EMPTY_BLOCK,
  moldaFormFromContent,
  validateBlock,
} from '../src/lib/lesson-block-form'
import type { MoldaBlock, PintaBlock } from '../src/lib/types'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { LessonBriefFields } = await import('../src/components/editor/lesson-brief-fields')

const brief = {
  briefPublico: '  a turma do 6º ano,   no tablet ',
  briefCriterios: 'Dá para ler de longe\n\n  Usa no máximo três cores  \n',
  briefPedirTeste: true,
}
const esperado = {
  publico: 'a turma do 6º ano, no tablet',
  criterios: ['Dá para ler de longe', 'Usa no máximo três cores'],
  pedirTeste: true,
} satisfies LessonBrief

const pinta = (patch: Partial<BlockForm> = {}): BlockForm => ({
  ...EMPTY_BLOCK,
  kind: 'pinta',
  ...patch,
})
const molda = (patch: Partial<BlockForm> = {}): BlockForm => ({
  ...EMPTY_BLOCK,
  kind: 'molda',
  ...patch,
})

test('Pinta: o brief vai ao bloco e volta ao formulário', () => {
  const content = buildContent(pinta(brief)) as PintaBlock
  expect(content.brief).toEqual(esperado)
  expect(lessonBriefIssue(content.brief)).toBeNull()
  expect(briefFormFromContent(content.brief)).toEqual({
    briefPublico: esperado.publico,
    briefCriterios: esperado.criterios.join('\n'),
    briefPedirTeste: true,
  })
  // Na exploração também vale; na galeria, não (ela não abre o editor).
  expect(
    (buildContent(pinta({ ...brief, toolPurpose: 'experiment' })) as PintaBlock).brief,
  ).toEqual(esperado)
  expect('brief' in buildContent(pinta({ ...brief, galleryEnabled: true }))).toBe(false)
})

test('Molda: ida e volta pelo moldaFormFromContent', () => {
  const form = molda({
    briefPublico: esperado.publico,
    briefCriterios: esperado.criterios.join('\n'),
    briefPedirTeste: true,
  })
  const content = buildContent(form) as MoldaBlock
  expect(content.brief).toEqual(esperado)
  expect(moldaLessonBlockIssue(content)).toBeNull()
  const back: BlockForm = { ...EMPTY_BLOCK, kind: 'molda', ...moldaFormFromContent(content) }
  expect(back).toEqual(form)
  expect(buildContent(back)).toEqual(content)
})

test('sem nada preenchido, o bloco sai sem a chave', () => {
  expect('brief' in buildContent(pinta())).toBe(false)
  expect('brief' in buildContent(molda())).toBe(false)
  expect('brief' in buildContent(molda({ briefPublico: '   ', briefCriterios: '\n \n' }))).toBe(
    false,
  )
  expect(briefFormFromContent(undefined)).toEqual({
    briefPublico: '',
    briefCriterios: '',
    briefPedirTeste: false,
  })
  // Só a caixa marcada já é uma Proposta.
  expect((buildContent(molda({ briefPedirTeste: true })) as MoldaBlock).brief).toEqual({
    pedirTeste: true,
  })
})

test('recusa antes de salvar o que o members recusaria ou cortaria', () => {
  for (const bloco of [pinta, molda]) {
    expect(validateBlock(bloco(brief))).toBeNull()
    expect(validateBlock(bloco({ briefCriterios: 'a\nb\nc\nd\ne\nf\ng' }))).toContain(
      'até 6 critérios',
    )
    expect(validateBlock(bloco({ briefCriterios: 'x'.repeat(121) }))).toContain('120 caracteres')
    expect(validateBlock(bloco({ briefPublico: 'x'.repeat(121) }))).toContain('O público')
    expect(validateBlock(bloco({ briefCriterios: 'Ler de longe\nler de longe' }))).toContain(
      'repetir',
    )
  }
  // A galeria do Pinta não leva o campo: nada a recusar.
  expect(
    validateBlock(pinta({ galleryEnabled: true, briefCriterios: 'a\nb\nc\nd\ne\nf\ng' })),
  ).toBe(null)
})

test('os campos "Para quem cria" mudam o formulário', async () => {
  let estado: Pick<BlockForm, 'briefPublico' | 'briefCriterios' | 'briefPedirTeste'> = {
    briefPublico: '',
    briefCriterios: '',
    briefPedirTeste: false,
  }
  const render = () =>
    React.createElement(LessonBriefFields, {
      value: estado,
      onChange: (patch) => {
        estado = { ...estado, ...patch }
      },
    })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(render()))
  expect(container.querySelector('section[aria-label="Para quem cria"]') !== null).toBe(true)
  const input = container.querySelector('input:not([type="checkbox"])') as HTMLInputElement
  const area = container.querySelector('textarea') as HTMLTextAreaElement
  const caixa = container.querySelector('input[type="checkbox"]') as HTMLInputElement
  expect(area.getAttribute('rows')).toBe('6')
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      input,
      'a turma',
    )
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      area,
      'Um\nDois',
    )
    area.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => caixa.click())
  expect(estado).toEqual({
    briefPublico: 'a turma',
    briefCriterios: 'Um\nDois',
    briefPedirTeste: true,
  })
  await act(async () => root.unmount())
  container.remove()
})
