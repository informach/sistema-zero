import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { type InteractiveBlock, isInteractiveBlock } from '@sistemazero/core/learning'
import { SCENE_MODELS, SCENE_QUESTIONS } from '@sistemazero/core/learning/scene'
import { montarProjetoCadeTodoMundoCompleto } from '../../../docs/aulas-interativas-tecnico/qa/cade-todo-mundo-projeto'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { EMPTY_LEARNING, LearningBuilder } = await import(
  '../src/components/editor/learning-builder'
)
const { carregarMissoes } = await import('../src/lib/missoes-do-computador')

/**
 * ⚠️ Estes testes montam o COMPONENTE, e não as regras puras.
 *
 * As regras têm teste próprio e estavam certas; o que não tinha rede era o editor CHAMAR cada
 * uma no gesto certo. Foi ali que os defeitos moraram: a pergunta que atravessava a troca de
 * tipo e o impulso que atravessava a troca de cena.
 */
async function montar(inicial: InteractiveBlock, opcoes: { kids?: boolean } = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let value = inicial
  const render = () =>
    root.render(
      <LearningBuilder
        value={value}
        kids={opcoes.kids}
        onChange={(next) => {
          value = next
          render()
        }}
      />,
    )
  await act(async () => render())
  const clicar = async (nome: string) => {
    const alvo = [...container.querySelectorAll('input[type="radio"]')].find((r) =>
      r.closest('label')?.textContent?.startsWith(nome),
    ) as HTMLInputElement | undefined
    if (!alvo)
      throw new Error(
        `Sem "${nome}". Disponíveis: ${[...container.querySelectorAll('input[type="radio"]')]
          .map((r) => r.closest('label')?.textContent?.slice(0, 30))
          .join(' | ')}`,
      )
    await act(async () => alvo.click())
  }
  /** As caixas de marcar (a pergunta anexa, a previsão, "sem a pergunta do fim"). */
  const marcar = async (trecho: string) => {
    const alvo = [...container.querySelectorAll('input[type="checkbox"]')].find((c) =>
      c.closest('label')?.textContent?.includes(trecho),
    ) as HTMLInputElement | undefined
    if (!alvo)
      throw new Error(
        `Sem a caixa "${trecho}". Disponíveis: ${[
          ...container.querySelectorAll('input[type="checkbox"]'),
        ]
          .map((c) => c.closest('label')?.textContent?.slice(0, 50))
          .join(' | ')}`,
      )
    await act(async () => alvo.click())
  }
  return {
    container,
    clicar,
    marcar,
    temCaixa: (trecho: string) =>
      [...container.querySelectorAll('input[type="checkbox"]')].some((c) =>
        c.closest('label')?.textContent?.includes(trecho),
      ),
    get texto() {
      return container.textContent ?? ''
    },
    get value() {
      return value
    },
    get alerta() {
      return container.querySelector('[role="alert"]')?.textContent ?? ''
    },
    async fechar() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

test('pergunta em branco não fica presa ao trocar do HTML para a cena', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    activity: { type: 'html', html: '<p>Oi</p>' },
    checkpoint: {
      prompt: '',
      choices: [
        { id: 'first', label: 'Primeira possibilidade' },
        { id: 'second', label: 'Segunda possibilidade' },
      ],
      correctChoiceId: 'first',
      explanation: '',
    },
  })
  try {
    expect(b.value.checkpoint).toBeDefined()
    await b.clicar('Experimentação')
    // A pergunta em BRANCO continua não ficando presa: ela invalidaria o bloco sem dizer onde.
    expect(b.value.checkpoint).toBeUndefined()
    expect(isInteractiveBlock(b.value)).toBe(true)
  } finally {
    await b.fechar()
  }
})

test('jogo pronto importado não perde o projeto ao abrir o editor', async () => {
  const project = montarProjetoCadeTodoMundoCompleto()
  const b = await montar({
    ...EMPTY_LEARNING,
    required: true,
    activity: {
      type: 'project-play',
      project,
      stage: { width: 640, height: 360 },
      targets: [{ id: 'arbusto', label: 'no arbusto', x: 60, y: 166, width: 154, height: 116 }],
    },
  })
  try {
    expect(b.texto).toContain('Arquivo do projeto')
    expect(b.texto).toContain('Conclusão do jogo')
    expect(b.temCaixa('Incluir pergunta de verificação')).toBe(false)
    await b.clicar('Experimentação')
    expect(b.value.activity.type).toBe('experimentation')
    await b.clicar('Jogo pronto para jogar')
    expect(b.value.activity.type).toBe('project-play')
    if (b.value.activity.type === 'project-play') expect(b.value.activity.project).toEqual(project)
  } finally {
    await b.fechar()
  }
})

test('cria jogo por participação e guarda a pergunta ao passear entre os tipos', async () => {
  const checkpoint = {
    prompt: 'Por quê?',
    choices: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
    correctChoiceId: 'a',
    explanation: 'Porque sim.',
  }
  const b = await montar({ ...EMPTY_LEARNING, checkpoint })
  try {
    await b.clicar('Jogo pronto para jogar')
    expect(b.value.activity).toMatchObject({
      type: 'project-play',
      completion: 'participation',
      targets: [],
    })
    expect(b.value.title).toBe('Conheça o jogo')
    expect(b.value.checkpoint).toBeUndefined()
    await b.clicar('Experimentação')
    expect(b.value.checkpoint).toEqual(checkpoint)
    expect(b.value.title).toBe(EMPTY_LEARNING.title)
  } finally {
    await b.fechar()
  }
})

test('⭐ a pergunta ESCRITA sobrevive à troca para uma cena', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    activity: { type: 'html', html: '<p>Oi</p>' },
    checkpoint: {
      prompt: 'Por que o y desceu?',
      choices: [
        { id: 'a', label: 'Porque cresce para baixo' },
        { id: 'b', label: 'Porque cresce para cima' },
      ],
      correctChoiceId: 'a',
      explanation: 'Na tela, a contagem começa no alto.',
    },
  })
  try {
    await b.clicar('Experimentação')
    expect(b.value.checkpoint?.prompt).toBe('Por que o y desceu?')
    expect(isInteractiveBlock(b.value)).toBe(true)
  } finally {
    await b.fechar()
  }
})

test('⚠️ o impulso inicial não atravessa a troca de cena', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    activity: { type: 'experimentation', scene: 'impulse', initialImpulse: 14 },
  })
  try {
    expect(isInteractiveBlock(b.value)).toBe(true)
    await b.clicar('Criar e mostrar são duas coisas diferentes')
    expect(isInteractiveBlock(b.value)).toBe(true)
    expect(b.alerta).toContain('impulso inicial')
  } finally {
    await b.fechar()
  }
})

test('⚠️ trocar de cena não sobrescreve o texto que o professor escreveu', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    title: 'O Dino sumiu!',
    instructions: 'Descubra por que ele não aparece.',
  })
  try {
    await b.clicar('Quem fica na frente?')
    expect(b.value.title).toBe('O Dino sumiu!')
    expect(b.value.instructions).toBe('Descubra por que ele não aparece.')
  } finally {
    await b.fechar()
  }
})

test('trocar de cena leva o texto do modelo junto para quem não escreveu o próprio', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    expect(b.value.title).toBe(SCENE_MODELS.world.title)
    await b.clicar('Quem fica na frente?')
    expect(b.value.title).toBe(SCENE_MODELS.layers.title)
    expect(b.value.instructions).toBe(SCENE_MODELS.layers.instruction)
  } finally {
    await b.fechar()
  }
})

test('⚠️ o bloco NOVO já nasce com o texto do modelo', () => {
  // Nascia em branco, e as regras de troca só disparam numa TROCA: clicar no cartão já marcado
  // não emite evento. Quem aceitava o padrão escrevia tudo à mão e ainda levava o erro de
  // campo obrigatório; quem clicava em qualquer outra cena ganhava o texto de graça.
  expect(EMPTY_LEARNING.title).toBe(SCENE_MODELS.world.title)
  expect(EMPTY_LEARNING.instructions).toBe(SCENE_MODELS.world.instruction)
  expect(EMPTY_LEARNING.hints).toEqual([...SCENE_MODELS.world.hints])
  expect(isInteractiveBlock(EMPTY_LEARNING)).toBe(true)
})

test('o palpite só nasce quando a autora o inclui e começa com o modelo da cena', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    expect(b.value.prediction).toBeUndefined()
    await b.marcar('Incluir um palpite antes da experiência')
    expect(b.value.prediction?.context).toEqual(SCENE_QUESTIONS.world.prediction.context)
    expect(b.texto).toContain('O que vamos usar')
    expect(b.texto).toContain('Como apresentar antes do palpite')
  } finally {
    await b.fechar()
  }
})

test('a cena escolhida sobrevive a uma passagem por HTML', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    await b.clicar('Para onde vai o cacto que sai da tela?')
    await b.clicar('Experiência em HTML')
    await b.clicar('Experimentação')
    if (b.value.activity.type !== 'experimentation') throw new Error('tipo errado')
    expect(b.value.activity.scene).toBe('cleanup')
  } finally {
    await b.fechar()
  }
})

test('⚠️ sair da experimentação avisa que o impulso ajustado não vai junto', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    activity: { type: 'experimentation', scene: 'impulse', initialImpulse: 14 },
  })
  try {
    await b.clicar('Experiência em HTML')
    expect(b.alerta).toContain('impulso inicial')
    await b.clicar('Experimentação')
    if (b.value.activity.type !== 'experimentation') throw new Error('tipo errado')
    expect(b.value.activity.initialImpulse).toBe(14)
  } finally {
    await b.fechar()
  }
})

test('⚠️ o impulso ajustado atravessa uma cena sem salto e volta na cena irmã', async () => {
  const b = await montar({
    ...EMPTY_LEARNING,
    activity: { type: 'experimentation', scene: 'gravity', initialImpulse: 15 },
  })
  try {
    await b.clicar('Quem fica na frente?')
    await b.clicar('Escolha a altura do salto')
    if (b.value.activity.type !== 'experimentation') throw new Error('tipo errado')
    expect(b.value.activity.initialImpulse).toBe(15)
  } finally {
    await b.fechar()
  }
})

test('⚠️⚠️ "Experimentar a prévia" CORRIGE de verdade: errar recebe recado, acertar a explicação', async () => {
  /**
   * Lote 2 do Raio-X (16/09/2026). A prévia do editor montava o bloco sem ensaio em volta, e sem
   * ensaio não havia quem corrigisse: QUALQUER resposta da pergunta concluía sem recado. O professor
   * que testava ali concluía que toda opção passava e nunca lia a explicação que ele mesmo escreveu.
   */
  const { SCENE_QUESTIONS } = await import('@sistemazero/core/learning/scene')
  const b = await montar({
    kind: 'interactive',
    title: SCENE_MODELS.world.title,
    instructions: SCENE_MODELS.world.instruction,
    hints: [],
    required: false,
    activity: { type: 'experimentation', scene: 'world' },
  })
  const esperar = () => act(async () => await new Promise((r) => setTimeout(r, 60)))
  const botao = (raiz: ParentNode, nome: string) =>
    [...raiz.querySelectorAll('button')].find((x) => x.textContent?.trim() === nome)
  // ⚠️ Mudou de propósito (consertos do review do lote 2): as opções do palpite e da pergunta são
  // BOTÕES, não rádios (a seta do teclado escolhia e mandava uma tentativa por seta).
  const radio = (raiz: ParentNode, rotulo: string) =>
    [...raiz.querySelectorAll('button')].find((r) => r.textContent?.trim() === rotulo) as
      | HTMLButtonElement
      | undefined
  try {
    await act(async () => botao(document, 'Experimentar a prévia')?.click())
    const previa = document.querySelector('.sz-lesson-scene') as HTMLElement
    expect(previa.textContent).toContain('Prévia: nada é guardado.')
    const modelo = SCENE_QUESTIONS.world
    await act(async () => radio(previa, modelo.prediction.choices[0]?.label as string)?.click())
    await act(async () => botao(previa, 'Criar o Dino')?.click())
    await act(async () => botao(previa, 'Mostrar o Dino na tela')?.click())
    await esperar()
    expect(previa.textContent).toContain('Agora explique')
    const errada = modelo.explain.choices.find((c) => c.id !== modelo.explain.correctChoiceId)
    const certa = modelo.explain.choices.find((c) => c.id === modelo.explain.correctChoiceId)
    await act(async () => radio(previa, errada?.label as string)?.click())
    await esperar()
    expect(previa.textContent).toContain('Ainda não é essa')
    expect(previa.textContent).not.toContain(modelo.explain.explanation)
    await act(async () => radio(previa, certa?.label as string)?.click())
    await esperar()
    expect(previa.textContent).toContain('Certo!')
    expect(previa.textContent).toContain(modelo.explain.explanation)
  } finally {
    await b.fechar()
  }
})

test('numa aula kids ou adulta a prévia fala a linguagem comum ("Voltar à aula")', async () => {
  // A prévia do bloco montava sem o `LessonCopy` e mostrava a aula infantil com as palavras do
  // adulto, como a prévia e o ensaio da aula inteira faziam antes de 06/10/2026. Desde a
  // linguagem comum (21/10/2026) as duas comunidades dizem "aula", e "fase" não volta.
  const bloco: InteractiveBlock = {
    kind: 'interactive',
    title: SCENE_MODELS.world.title,
    instructions: SCENE_MODELS.world.instruction,
    hints: [],
    required: false,
    activity: { type: 'experimentation', scene: 'world' },
  }
  const botao = (nome: string) =>
    [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === nome)
  for (const [kids, voltar] of [
    [true, 'Voltar à aula'],
    [false, 'Voltar à aula'],
  ] as const) {
    const b = await montar(bloco, { kids })
    try {
      await act(async () => botao('Experimentar a prévia')?.click())
      await act(async () => botao('Ampliar experiência')?.click())
      expect(botao(voltar)).toBeTruthy()
      expect(botao('Voltar à fase')).toBeUndefined()
    } finally {
      await b.fechar()
    }
  }
})

const SEM_PERGUNTA = 'sem a pergunta do fim'

test('trocar para jogo e voltar preserva a escolha de não fazer a pergunta final', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    await b.marcar(SEM_PERGUNTA)
    expect(b.value.semPerguntaFinal).toBe(true)
    await b.clicar('Jogo pronto para jogar')
    expect(b.value.semPerguntaFinal).toBeUndefined()
    await b.clicar('Experimentação')
    expect(b.value.semPerguntaFinal).toBe(true)
    expect(isInteractiveBlock(b.value)).toBe(true)
    await b.marcar(SEM_PERGUNTA)
    await b.clicar('Jogo pronto para jogar')
    await b.clicar('Experimentação')
    expect(b.value.semPerguntaFinal).toBeUndefined()
  } finally {
    await b.fechar()
  }
})

test('⭐⭐ a caixa "sem a pergunta do fim" tira a pergunta de fábrica da experimentação', async () => {
  // Decisão da dona (17/09/2026): a Aula 1 do Corre Dino tem quatro cenas seguidas, cada uma com
  // previsão E pergunta. Até aqui não havia como uma aula dizer "aqui a criança só mexe".
  const b = await montar(EMPTY_LEARNING)
  try {
    const modelo = SCENE_QUESTIONS.world.explain
    expect(b.texto).toContain(modelo.prompt)
    await b.marcar(SEM_PERGUNTA)
    expect(b.value.semPerguntaFinal).toBe(true)
    expect(isInteractiveBlock(b.value)).toBe(true)
    // A pergunta herdada some da tela junto: prometê-la ali seria mentira.
    expect(b.texto).not.toContain(modelo.prompt)
    expect(b.texto).toContain('sem pergunta')
    await b.marcar(SEM_PERGUNTA)
    expect(b.value.semPerguntaFinal).toBeUndefined()
    expect(b.texto).toContain(modelo.prompt)
  } finally {
    await b.fechar()
  }
})

test('⚠️ escrever a minha pergunta DESMARCA a caixa (as duas juntas são recusadas)', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    await b.marcar(SEM_PERGUNTA)
    expect(b.value.semPerguntaFinal).toBe(true)
    await b.marcar('Escrever a minha pergunta')
    expect(b.value.semPerguntaFinal).toBeUndefined()
    expect(b.value.checkpoint?.prompt).toBe(SCENE_QUESTIONS.world.explain.prompt)
    expect(isInteractiveBlock(b.value)).toBe(true)
  } finally {
    await b.fechar()
  }
})

test('a caixa de dispensar pergunta só existe na cena que a oferece', async () => {
  const b = await montar(EMPTY_LEARNING)
  try {
    expect(b.temCaixa(SEM_PERGUNTA)).toBe(true)
    await b.clicar('Experiência em HTML')
    expect(b.temCaixa(SEM_PERGUNTA)).toBe(false)
  } finally {
    await b.fechar()
  }
})

test('a missão que já está na aula é testada e conferida sem mudar o manifesto aberto', async () => {
  const [missao] = await carregarMissoes('construtor')
  const { config, prompt, hints, solution } = missao!.interaction
  const inicial = {
    ...EMPTY_LEARNING,
    activity: {
      type: 'faisca-game',
      momentos: [
        {
          key: 'bancada',
          title: 'Minha bancada',
          rever: 'Confira novamente.',
          interaction: { config, prompt, hints, solution },
        },
      ],
    },
  } as unknown as InteractiveBlock
  const b = await montar(inicial, { kids: true })
  const tocar = (nome: string) =>
    act(async () => {
      const el = [...b.container.querySelectorAll('button')].find(
        (e) => e.textContent?.trim() === nome,
      )
      if (!el) throw Error(nome)
      el.click()
      // Aguarde o mesmo pedaço que a prévia carrega sob demanda.
      await import('../src/components/editor/testar-missao')
      await import('@sistemazero/member-shell/components/simulador')
    })
  try {
    await tocar('Testar missão')
    expect(b.texto).toContain('O que já foi feito')
    expect(b.texto).toContain(missao!.conferencia!.regras[0]!.texto)
    await tocar('Conferir regras')
    expect(b.texto).toContain('Pronta para usar')
    expect(b.texto).toContain('O caminho do exemplo')
    expect(b.value).toEqual(inicial)
  } finally {
    await b.fechar()
  }
})
test('uma missão incompleta informa o erro sem derrubar o restante do editor', async () => {
  // Simula o documento ainda em edição, antes de validar o manifesto para publicar.
  const atividade = JSON.parse(
    JSON.stringify({
      type: 'faisca-game',
      momentos: [
        {
          key: 'bancada',
          title: 'Minha bancada',
          rever: 'Confira novamente.',
          interaction: {
            config: { mechanic: 'simulador' },
            prompt: 'Abra a pasta.',
            solution: null,
          },
        },
      ],
    }),
  )
  const b = await montar({ ...EMPTY_LEARNING, activity: atividade }, { kids: true })
  try {
    expect(b.texto).toContain('Minha bancada')
    expect(b.texto).toContain('Revise os dados e a solução desta missão.')
    expect(b.texto).not.toContain('Testar missão')
  } finally {
    await b.fechar()
  }
})
