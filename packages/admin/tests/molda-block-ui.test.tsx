import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { defaultLessonSection, type LessonDraftDocument } from '@sistemazero/core/learning'
import type { LessonDetailView } from '@sistemazero/member-shell/lib/types'
import type { LessonBlockContent, LessonContentView, MoldaBlock } from '../src/lib/types'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { MoldaActivityCard, moldaActivityLines } = await import(
  '../src/components/editor/molda-activity-card'
)
const { LessonRehearsal } = await import('../src/components/editor/lesson-rehearsal')
const { LessonStructureEditor } = await import('../src/components/editor/lesson-structure-editor')
const { MoldaArtSlotFields, StudioArtSlotsFields } = await import(
  '../src/components/editor/art-slot-fields'
)

/** O bloco de Molda nas telas do editor: cartão da prévia, ensaio e campos de vaga (29/11/2026). */

const block: MoldaBlock = {
  kind: 'molda',
  start: { kind: 'template', templateId: 'nave' },
  modelName: 'minha-nave',
  purpose: 'submission',
  allowTools: 'intermediate',
  maxTriangles: 1500,
  artSlot: { name: 'nave-da-crianca' },
}

async function montar(node: React.ReactElement) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  return {
    container,
    root,
    async desmontar() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

function botao(container: HTMLElement, nome: string): HTMLButtonElement {
  const found = [...container.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === nome,
  )
  if (!found) throw new Error(`Botão ausente: ${nome}`)
  return found
}

test('o cartão descreve a atividade sem abrir a oficina 3D', async () => {
  expect(moldaActivityLines(block)).toEqual([
    'Começa: Modelo pronto: nave',
    'Ferramentas: Básicas e intermediárias',
    'Limite: 1.500 triângulos',
    'A criança envia o modelo à equipe para concluir',
    'Vaga de arte: nave-da-crianca (entra nos materiais de um jogo do curso)',
  ])
  expect(
    moldaActivityLines({
      kind: 'molda',
      start: { kind: 'empty' },
      modelName: 'x',
      purpose: 'experiment',
    }),
  ).toEqual([
    'Começa: Vazio (a criança começa do zero)',
    'Ferramentas: As que a criança já tem na oficina',
    'Limite: o do próprio Molda',
    'Exploração livre, sem envio',
  ])
  const tela = await montar(<MoldaActivityCard block={block} />)
  try {
    expect(tela.container.textContent).toContain('Modelo 3D no Molda: minha-nave')
    expect(tela.container.querySelector('canvas') === null).toBe(true)
  } finally {
    await tela.desmontar()
  }
})

const documentValue: LessonDraftDocument<LessonBlockContent> = {
  title: 'Ensaio',
  slug: 'ensaio',
  estimatedMinutes: null,
  attachments: [],
  plannedVideos: [],
  blocks: [{ id: 'modelo', content: block }],
  sections: [
    {
      ...defaultLessonSection('a', 'Modelar', ['modelo']),
      workspaceBlockId: 'modelo',
      completion: { version: 1, blockIds: ['modelo'] },
    },
    { ...defaultLessonSection('b', 'Depois', []), completion: { version: 1, blockIds: [] } },
  ],
}

test('no ensaio, o envio do modelo é a confirmação simulada da ação externa', async () => {
  const lesson: LessonDetailView = {
    id: 'lesson',
    slug: 'ensaio',
    title: 'Ensaio',
    courseSlug: '',
    moduleId: '',
    completed: false,
    estimatedMinutes: null,
    positionSeconds: null,
    sections: documentValue.sections,
    attachments: [],
    blocks: [{ id: 'modelo', content: block, kind: 'molda', sortOrder: 0 }],
  }
  const tela = await montar(
    <LessonRehearsal
      lesson={lesson}
      document={documentValue}
      kids
      renderBlocks={(blocks) =>
        blocks.map((b) => <MoldaActivityCard key={b.id} block={b.content as MoldaBlock} />)
      }
    />,
  )
  try {
    expect(tela.container.textContent).toContain('Modelo 3D no Molda: minha-nave')
    expect(botao(tela.container, 'Próxima parte').disabled).toBe(true)
    await act(async () => botao(tela.container, 'Simular confirmação da ação externa').click())
    expect(botao(tela.container, 'Próxima parte').disabled).toBe(false)
  } finally {
    await tela.desmontar()
  }
})

test('a prévia do rascunho mostra o cartão do Molda no lugar do bloco', async () => {
  const lesson: LessonContentView = {
    id: 'lesson',
    moduleId: 'm',
    courseId: 'c',
    slug: 'ensaio',
    title: 'Ensaio',
    sortOrder: 0,
    estimatedMinutes: null,
    isPublished: false,
    blocks: [
      {
        id: 'modelo',
        lessonId: 'lesson',
        kind: 'molda',
        sortOrder: 0,
        content: block,
        blockRevision: 'r1',
      },
    ],
    attachments: [],
  }
  const tela = await montar(
    <LessonStructureEditor
      lesson={lesson}
      document={documentValue}
      audience="kids"
      preview
      onPreviewChange={() => {}}
      canWrite
      authorId="autor"
      issues={[]}
      area="sections"
      onChange={() => {}}
      onAddBlock={() => {}}
      onEditBlock={() => {}}
      onRemoveBlock={() => {}}
      onCreateStructure={() => {}}
    />,
  )
  try {
    expect(tela.container.textContent).toContain('Modelo 3D no Molda: minha-nave')
    expect(tela.container.textContent).toContain('Limite: 1.500 triângulos')
  } finally {
    await tela.desmontar()
  }
})

test('Molda: ligar a vaga sugere o nome do modelo e avisa colisão com o jogo que a importa', async () => {
  let nome = ''
  let clash: 'image' | 'model3d' | null = null
  const render = () =>
    React.createElement(MoldaArtSlotFields, {
      name: nome,
      modelName: 'Minha Nave',
      clash,
      onChange: (next: string) => {
        nome = next
      },
    })
  const tela = await montar(render())
  try {
    const caixa = tela.container.querySelector('input[type="checkbox"]') as HTMLInputElement
    await act(async () => caixa.click())
    expect(nome).toBe('minha-nave')
    await act(async () => tela.root.render(render()))
    expect(tela.container.textContent?.includes('Dê outro nome à vaga')).toBe(false)
    clash = 'model3d'
    await act(async () => tela.root.render(render()))
    expect(tela.container.textContent).toContain('já tem um modelo 3D chamado "minha-nave"')
    // Uma IMAGEM de mesmo nome no jogo também colide (o asset entra com o nome da vaga).
    clash = 'image'
    await act(async () => tela.root.render(render()))
    expect(tela.container.textContent).toContain('já tem uma imagem chamada "minha-nave"')
  } finally {
    await tela.desmontar()
  }
})

test('Estúdio: a vaga de um modelo 3D só entra nos materiais', async () => {
  let valor = [{ name: 'minha-nave', mode: 'replace' as 'add' | 'replace' }]
  const render = () =>
    React.createElement(StudioArtSlotsFields, {
      value: valor,
      candidates: [
        { name: 'minha-nave', assetKind: 'model3d' as const },
        { name: 'minha-chave', replaces: 'chave', assetKind: 'image' as const },
      ],
      onChange: (next: typeof valor) => {
        valor = next
      },
    })
  const tela = await montar(render())
  try {
    const texto = tela.container.textContent ?? ''
    expect(texto).toContain('modelo 3D do Molda')
    expect(texto).toContain('substitui chave')
    expect(texto).toContain('recebe um modelo 3D')
    // Nenhum seletor de modo para a vaga do modelo (a de desenho está desmarcada).
    expect(tela.container.querySelectorAll('select').length).toBe(0)
    await act(async () => botao(tela.container, 'Usar "Nos materiais"').click())
    expect(valor).toEqual([{ name: 'minha-nave', mode: 'add' }])
    await act(async () => tela.root.render(render()))
    expect(tela.container.textContent).toContain('Nos materiais do jogo')
  } finally {
    await tela.desmontar()
  }
})

test('Estúdio: a mesma vaga vinda de dois blocos vira uma linha só, e a de outra aula avisa quem confere', async () => {
  const erros: unknown[] = []
  const originalError = console.error
  console.error = (...args: unknown[]) => {
    erros.push(args)
  }
  const tela = await montar(
    React.createElement(StudioArtSlotsFields, {
      value: [{ name: 'vaga-longe', mode: 'add' as const }],
      candidates: [
        { name: 'meu-heroi', replaces: 'heroi', assetKind: 'image' as const },
        { name: 'meu-heroi', assetKind: 'model3d' as const },
      ],
      onChange: () => {},
    }),
  )
  try {
    const nomes = [...tela.container.querySelectorAll('li .font-mono')].map((el) => el.textContent)
    expect(nomes).toEqual(['meu-heroi', 'vaga-longe'])
    const texto = tela.container.textContent ?? ''
    expect(texto).toContain('substitui heroi')
    expect(texto).toContain('de outra aula')
    expect(texto).toContain('é conferido no "Conferir" do curso')
    expect(erros.some((e) => String(e).includes('same key'))).toBe(false)
  } finally {
    console.error = originalError
    await tela.desmontar()
  }
})
