/**
 * O trabalho da faixa (Arquiteto e Visionário) na entrega do Molda, só para ler (plano "Pinta e
 * Molda do Visionário", seção 6). A tela do Pinta roda à parte
 * (`tests/pinta-submission-faixa-work.test.ts`): ela troca o editor e a leitura por dublês.
 */
import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { MoldaSubmissionCard } = await import('../src/components/professor/molda-submission-card')
const { FaixaWorkPanel } = await import('../src/components/professor/faixa-work-panel')

const trabalho = {
  arquiteto: {
    referencias: [{ id: 'r1', nome: 'Pose sugerida', tipo: 'zappy', como: '' }],
  },
  visionario: {
    proposta: {
      objetivo: 'A torre da praça',
      publico: 'quem passa pela praça',
      criterios: [{ id: 'p1', nome: 'Cabe no lote', origem: 'parte' }],
      primeira: [],
      fora: [],
    },
    licencas: { r1: 'naosei' },
    mudei: { r1: 'Mudei o telhado' },
  },
}

const cena = () =>
  JSON.parse(
    JSON.stringify(
      sceneToJson(createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'torre' })),
    ),
  ) as object

async function montar(node: React.ReactElement) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  return {
    container,
    async desmontar() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

const painel = (container: HTMLElement) =>
  container.querySelector('[aria-label="Trabalho da faixa"]')

test('Molda: com o trabalho do Visionário, o painel mostra a Proposta e os créditos', async () => {
  const tela = await montar(<MoldaSubmissionCard project={{ ...cena(), ...trabalho }} />)
  const card = painel(tela.container)
  expect(card !== null).toBe(true)
  const texto = card?.textContent ?? ''
  expect(texto).toContain('Trabalho da faixa Visionário')
  expect(texto).toContain('Objetivo: A torre da praça')
  expect(texto).toContain('Critério: Cabe no lote (da parte)')
  expect(texto).toContain(
    'Pose sugerida · Sugestão de IA · Licença: Não sei · O que mudou: Mudei o telhado',
  )
  await tela.desmontar()
})

test('Molda: sem trabalho da faixa, só o resumo do modelo', async () => {
  const tela = await montar(<MoldaSubmissionCard project={cena()} />)
  expect(tela.container.textContent).toContain('Modelo 3D no Molda')
  expect(painel(tela.container) === null).toBe(true)
  await tela.desmontar()
})

test('o painel não aparece com documento torto e lê o texto como texto', async () => {
  const vazio = await montar(<FaixaWorkPanel document={null} />)
  expect(vazio.container.innerHTML).toBe('')
  await vazio.desmontar()
  const html = await montar(
    <FaixaWorkPanel
      document={{
        visionario: {
          proposta: {
            objetivo: '<b>forte</b>',
            publico: '',
            criterios: [],
            primeira: [],
            fora: [],
          },
        },
      }}
    />,
  )
  expect(html.container.querySelector('b') === null).toBe(true)
  expect(html.container.textContent).toContain('Objetivo: <b>forte</b>')
  await html.desmontar()
})
