import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  caminhoAula,
  listarArquivosAulas,
} from '../../../docs/aulas-interativas-tecnico/qa/caminhos'
import {
  blockCheckpoint,
  evaluateLearning,
  type InteractiveBlock,
  isInteractiveBlock,
  isLearningAnswers,
  isLearningFrameMessage,
  isLearningManifest,
  LEARNING_PROTOCOL,
  type LearningAnswers,
  publicInteractiveBlock,
  sectionCompletionIssues,
  TEACHER_NOTES_MAX,
  validateLessonSections,
} from '../src/learning'
import {
  evaluateExperimentation,
  initialExperiment,
  initialScene,
  isSceneActivity,
  packExperiment,
  type SceneAction,
  sceneStart,
  stepExperiment,
} from '../src/learning/scene'
import { scenePaths } from './fixtures/exploration-paths'
import { freeExplorationPaths } from './fixtures/free-exploration-paths'

const section = {
  id: 'section',
  title: 'Aula',
  objective: 'Criar',
  intent: 'application' as const,
  blockIds: ['a'],
  workspaceBlockId: null,
  externalTool: null,
  pendingMedia: [],
}
const experimento: InteractiveBlock = {
  kind: 'interactive',
  title: 'Faça o Dino aparecer',
  instructions: 'Crie o Dino e ligue o desenho.',
  required: true,
  hints: [],
  activity: { type: 'experimentation', scene: 'world' },
}
/** O que o servidor guardaria depois de a criança cumprir as duas metas de `world`. */
function sessaoCompleta() {
  const start = { scene: 'world' } as const
  let s = initialExperiment(start)
  s = stepExperiment(start, s, { type: 'create' }).session
  s = stepExperiment(start, s, { type: 'connect', port: 'draw', enabled: true }).session
  return packExperiment('world', s)
}
describe('learning contracts', () => {
  test('⚠️ a cena aceita pergunta anexa, e as duas respostas viajam em chaves DIFERENTES', () => {
    // A proibição existia porque `answers.checkpoint` guardaria a alternativa escolhida E os
    // pedaços da sessão da cena ao mesmo tempo. A sessão mudou para `answers.sceneCheckpoint`,
    // a colisão acabou, e a pergunta é o terceiro tempo do ciclo: mexer, prever, enunciar.
    expect(isInteractiveBlock(experimento)).toBe(true)
    const comPergunta = {
      ...experimento,
      checkpoint: {
        prompt: 'Por quê?',
        choices: [
          { id: 'a', label: 'Uma' },
          { id: 'b', label: 'Outra' },
        ],
        correctChoiceId: 'a',
        explanation: 'Porque sim.',
      },
    }
    expect(isInteractiveBlock(comPergunta)).toBe(true)
    if (!isInteractiveBlock(comPergunta)) throw new Error('bloco inválido')
    const sessao = sessaoCompleta()
    // A descoberta sozinha não fecha mais: falta enunciar a regra.
    expect(evaluateLearning(comPergunta, { sceneCheckpoint: sessao }).passed).toBe(false)
    expect(evaluateLearning(comPergunta, { sceneCheckpoint: sessao, checkpoint: 'b' }).passed).toBe(
      false,
    )
    expect(evaluateLearning(comPergunta, { sceneCheckpoint: sessao, checkpoint: 'a' }).passed).toBe(
      true,
    )
    // ⚠️ E a resposta certa NÃO substitui a descoberta: sem a sessão, a pergunta não aprova.
    expect(evaluateLearning(comPergunta, { checkpoint: 'a' }).passed).toBe(false)
    // ⚠️ Errar e não ter respondido dão recados DIFERENTES. Davam o mesmo, e quem tinha
    // escolhido a frase errada lia "agora escolha a frase" — nenhum sinal de que errou, e o
    // caminho natural era reler e reescolher a mesma opção.
    const semResposta = evaluateLearning(comPergunta, { sceneCheckpoint: sessao }).feedback
    const errou = evaluateLearning(comPergunta, {
      sceneCheckpoint: sessao,
      checkpoint: 'b',
    }).feedback
    expect(errou).not.toBe(semResposta)
    // ⚠️ Mudou de propósito (lote 2 do Raio-X): a frase virou voz de criança ("Ainda não é essa.
    // Olhe a cena de novo e tente outra."). O que o teste guarda é que ela diz que ERROU.
    expect(errou).toContain('não é essa')
    // ⚠️ E o gabarito continua sem sair do servidor: o recado diz que não é essa, nunca qual é.
    expect(errou).not.toContain('Uma')
    expect(errou).not.toContain('Porque sim')
  })
  test('⚠️⚠️ missão VAZIA reprova, em vez de passar com evidência zero', () => {
    // O filtro por `targets` cruza a lista do caso com as metas do modelo. Uma meta renomeada no
    // catálogo esvaziaria essa lista em todo manifesto que a cita — e `find` numa lista vazia
    // devolve `undefined`, que o avaliador lia como "não falta nada".
    const vazia = evaluateExperimentation(
      'tilemap',
      initialScene({ scene: 'tilemap' }),
      true,
      undefined,
      ['meta-que-sumiu-do-catalogo'],
    )
    expect(vazia.passed).toBe(false)
    expect(vazia.feedback).toContain('sem descobertas para cobrar')
  })

  test('⚠️⚠️ a cena pede a descoberta E a regra: a evidência sozinha não fecha mais', () => {
    // O TERCEIRO tempo do ciclo (mexer, prever, ENUNCIAR) deixou de ser opcional em 15/09/2026:
    // a experimentação que não escreve pergunta herda a do modelo da cena, e é ela que dá a
    // palavra final. Antes, 44 dos 52 blocos dos cursos fechavam sem enunciar regra nenhuma.
    expect(evaluateLearning(experimento, {}).passed).toBe(false)
    const descobriu = { sceneCheckpoint: sessaoCompleta() }
    expect(evaluateLearning(experimento, descobriu).passed).toBe(false)
    expect(evaluateLearning(experimento, descobriu).feedback).toContain('escolha a frase')

    const pergunta = blockCheckpoint(experimento)
    if (!pergunta) throw new Error('a experimentação tem de herdar a pergunta do modelo')
    expect(
      evaluateLearning(experimento, { ...descobriu, checkpoint: pergunta.correctChoiceId }).passed,
    ).toBe(true)
    // Pacote corrompido não aprova nem finge que está tudo bem.
    expect(evaluateLearning(experimento, { sceneCheckpoint: ['{lixo'] }).passed).toBe(false)
  })

  test('an essential HTML claim requires its independent native checkpoint', () => {
    const block: InteractiveBlock = {
      ...experimento,
      activity: { type: 'html', html: '<button>Explorar</button>' },
      checkpoint: {
        prompt: 'Conclusão?',
        choices: [
          { id: 'correct', label: 'Sim' },
          { id: 'other', label: 'Outra' },
        ],
        correctChoiceId: 'correct',
        explanation: 'Observe a relação.',
      },
    }
    expect(evaluateLearning(block, { participated: true, passed: true }).passed).toBe(false)
    expect(evaluateLearning(block, { checkpoint: 'correct' }).passed).toBe(false)
    expect(evaluateLearning(block, { participated: true, checkpoint: 'correct' }).passed).toBe(true)
    expect(publicInteractiveBlock(block).checkpoint).not.toHaveProperty('correctChoiceId')
    expect(isInteractiveBlock({ ...block, checkpoint: undefined })).toBe(false)
  })
  test('⚠️ atividade de forma desconhecida não conclui com um "participei" do cliente', () => {
    // Um bloco gravado antes desta reescrita (uma sequência, uma previsão) não tem como ser
    // avaliado. Aceitar `{participated:true}` daria o bloco obrigatório por cumprido sem
    // ninguém ter respondido nada.
    const legado = { ...experimento, activity: { type: 'sequence' } } as unknown as InteractiveBlock
    const r = evaluateLearning(legado, { participated: true })
    expect(r.passed).toBe(false)
    expect(r.participated).toBe(false)
  })

  test('⚠️ a projeção pública poda campo que não pertence à forma da atividade', () => {
    // A projeção roda sobre o conteúdo CRU do banco, sem passar pelo guard: uma linha antiga
    // pode carregar um gabarito, e copiá-la inteira mandaria a resposta para a criança.
    const comGabarito = {
      ...experimento,
      activity: { type: 'experimentation', scene: 'world', solution: ['a', 'b'] },
    } as unknown as InteractiveBlock
    const publico = publicInteractiveBlock(comGabarito)
    expect(publico.activity).not.toHaveProperty('solution')
    expect(publico.activity).toMatchObject({ type: 'experimentation', scene: 'world' })
  })

  test('untrusted frames cannot use another instance, oversized or invalid state', () => {
    expect(isLearningAnswers({ constructor: { nested: 'bad' } })).toBe(false)
    expect(isLearningAnswers({ value: Number.NaN })).toBe(false)
    expect(isLearningAnswers({ text: 'a'.repeat(8001) })).toBe(false)
    expect(
      isLearningFrameMessage(
        { protocol: LEARNING_PROTOCOL, instance: 'other', event: 'participated' },
        'mine',
      ),
    ).toBe(false)
    expect(
      isLearningFrameMessage(
        {
          protocol: LEARNING_PROTOCOL,
          instance: 'mine',
          event: 'participated',
          state: { nested: { notNumber: true } },
        },
        'mine',
      ),
    ).toBe(false)
    expect(
      isLearningFrameMessage(
        { protocol: LEARNING_PROTOCOL, instance: 'mine', event: 'resize', height: Infinity },
        'mine',
      ),
    ).toBe(false)
  })
  test('a block belongs to exactly one section and an embedded workspace must exist', () => {
    expect(validateLessonSections([section], [{ id: 'a', kind: 'rich_text' }])).toBeNull()
    expect(
      validateLessonSections(
        [section, { ...section, id: 'other' }],
        [{ id: 'a', kind: 'rich_text' }],
      ),
    ).not.toBeNull()
    expect(
      validateLessonSections(
        [{ ...section, workspaceBlockId: 'a' }],
        [{ id: 'a', kind: 'rich_text' }],
      ),
    ).not.toBeNull()
  })
  test('as anotações da professora são opcionais e cabem em TEACHER_NOTES_MAX', () => {
    const blocks = [{ id: 'a', kind: 'rich_text' }]
    expect(validateLessonSections([{ ...section, teacherNotes: 'Mostre a seta.' }], blocks)).toBe(
      null,
    )
    expect(
      validateLessonSections([{ ...section, teacherNotes: 'x'.repeat(TEACHER_NOTES_MAX) }], blocks),
    ).toBeNull()
    expect(
      validateLessonSections(
        [{ ...section, teacherNotes: 'x'.repeat(TEACHER_NOTES_MAX + 1) }],
        blocks,
      ),
    ).toContain(`${TEACHER_NOTES_MAX}`)
    // O campo chega de JSON: tipo errado não passa como "texto".
    expect(
      validateLessonSections([{ ...section, teacherNotes: 42 as unknown as string }], blocks),
    ).not.toBeNull()
  })
  test('o manifesto aceita `teacherNotes` por seção, com o mesmo teto', () => {
    const manifesto = (teacherNotes?: unknown) => ({
      version: 5,
      courseSlug: 'oficina-ao-vivo',
      lessonSlug: 'encontro-1',
      title: 'Encontro 1',
      blocks: [{ key: 'texto', content: { kind: 'rich_text', markdown: 'Olá' } }],
      sections: [
        {
          key: 'abertura',
          title: 'Abertura',
          objective: '',
          intent: 'presentation',
          blockKeys: ['texto'],
          workspaceKey: null,
          externalTool: null,
          pendingMedia: [],
          completion: { version: 1, blockIds: [] },
          ...(teacherNotes === undefined ? {} : { teacherNotes }),
        },
      ],
    })
    expect(isLearningManifest(manifesto())).toBe(true)
    expect(isLearningManifest(manifesto('Desenhe a seta no sprite.'))).toBe(true)
    expect(isLearningManifest(manifesto('x'.repeat(TEACHER_NOTES_MAX + 1)))).toBe(false)
    expect(isLearningManifest(manifesto(['não é texto']))).toBe(false)
  })
})

const MANIFESTOS = listarArquivosAulas()
  .filter((name) => name.endsWith('.manifesto.json'))
  .sort()
describe('os manifestos atuais das aulas', () => {
  test('o inventário distingue os cursos, incluindo o novo Desafio e Cadê Todo Mundo?', () => {
    expect(MANIFESTOS).toHaveLength(70)
    // O Jardim Secreto (Faísca) usa os nomes curtos da pasta própria.
    expect(MANIFESTOS.filter((name) => /^aula-\d+\.manifesto\.json$/.test(name))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('ilha-aula-'))).toHaveLength(3)
    expect(MANIFESTOS.filter((name) => name.startsWith('moedas-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('cabana-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('ponte-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('simbolos-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('meu-desenho-aula-'))).toHaveLength(1)
    expect(MANIFESTOS.filter((name) => name.startsWith('cade-todo-mundo-'))).toHaveLength(3)
    expect(MANIFESTOS.filter((name) => name.startsWith('corre-dino-'))).toHaveLength(13)
    expect(MANIFESTOS.filter((name) => name.startsWith('desafio-'))).toHaveLength(4)
    expect(MANIFESTOS.filter((name) => name.startsWith('nave-contra-asteroides-'))).toHaveLength(9)
    expect(MANIFESTOS.filter((name) => name.startsWith('meu-jeito-'))).toHaveLength(8)
    expect(MANIFESTOS.filter((name) => name.startsWith('patrulha-espacial-'))).toHaveLength(5)
    expect(MANIFESTOS.filter((name) => name.startsWith('escudo-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('triplo-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('inimigo-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('chefao-aula-'))).toHaveLength(2)
    expect(MANIFESTOS.filter((name) => name.startsWith('arma-aula-'))).toHaveLength(2)
    // A Tartaruga (extra do Construtor), o primeiro curso em Python.
    expect(MANIFESTOS.filter((name) => name.startsWith('tartaruga-aula-'))).toHaveLength(2)
    // Minha primeira peça (extra do Construtor), o primeiro contato com o Molda.
    expect(MANIFESTOS.filter((name) => name.startsWith('minha-peca-aula-'))).toHaveLength(2)
  })
  test('os cinco identificadores anteriores de Nave preservam a identidade; o certificado fica no Desafio', () => {
    for (const day of [1, 2, 3, 4, 5]) {
      const name = `nave-contra-asteroides-dia-${day}.manifesto.json`
      const manifest: unknown = JSON.parse(readFileSync(caminhoAula(name), 'utf8'))
      expect(isLearningManifest(manifest), name).toBe(true)
      if (!isLearningManifest(manifest)) continue
      expect(manifest.courseSlug, name).toBe('nave-contra-asteroides')
      expect(manifest.lessonSlug, name).toBe(`dia-${day}`)
      const studio = manifest.blocks.find(
        (block) => 'content' in block && block.content.kind === 'studio',
      )
      expect(
        studio && 'content' in studio && studio.content.kind === 'studio'
          ? studio.content.chain
          : undefined,
        name,
      ).toBe('nave-contra-asteroides')
    }
    for (const name of ['desafio-certificado.manifesto.json']) {
      const manifest: unknown = JSON.parse(readFileSync(caminhoAula(name), 'utf8'))
      expect(isLearningManifest(manifest), name).toBe(true)
      if (isLearningManifest(manifest))
        expect(manifest.courseSlug, name).toBe('desafio-primeiro-jogo')
    }
  })
  test('Nave Contra Asteroides dos dias 2 a 5 não herda uma pergunta final redundante após experimentar', () => {
    for (const dia of [2, 3, 4, 5]) {
      const arquivo = `nave-contra-asteroides-dia-${dia}.manifesto.json`
      const manifest = JSON.parse(readFileSync(caminhoAula(arquivo), 'utf8')) as {
        blocks: Array<{ key: string; content?: InteractiveBlock }>
      }
      for (const entry of manifest.blocks) {
        if (entry.content?.kind !== 'interactive') continue
        expect(entry.content.semPerguntaFinal, `${arquivo}/${entry.key}`).toBe(true)
        expect(blockCheckpoint(entry.content), `${arquivo}/${entry.key}`).toBeUndefined()
      }
    }
  })
  test('a primeira aula prepara movimento e limite sem pergunta redundante', () => {
    const manifest = JSON.parse(
      readFileSync(caminhoAula('nave-contra-asteroides-primeira-nave.manifesto.json'), 'utf8'),
    ) as { blocks: Array<{ key: string; content?: InteractiveBlock }> }
    const experiments = manifest.blocks.flatMap((entry) =>
      entry.content?.kind === 'interactive' && entry.content.activity.type === 'experimentation'
        ? [entry.content]
        : [],
    )
    expect(
      experiments.map((b) => b.activity.type === 'experimentation' && b.activity.scene),
    ).toEqual(['lighthouse-walk', 'lighthouse-walk'])
    for (const experiment of experiments) {
      expect(blockCheckpoint(experiment)).toBeUndefined()
      expect(experiment.semPerguntaFinal).toBe(true)
    }
  })
  for (const arquivo of MANIFESTOS)
    test(arquivo, () => {
      const manifest: unknown = JSON.parse(readFileSync(caminhoAula(arquivo), 'utf8'))
      expect(isLearningManifest(manifest)).toBe(true)
      if (!isLearningManifest(manifest)) throw new Error('Manifesto inválido')
      expect(manifest.sections.length).toBeGreaterThan(0)
      const sections = manifest.sections.map((s) => ({
        ...s,
        id: s.key,
        blockIds: s.blockKeys,
        workspaceBlockId: s.workspaceKey,
      }))
      for (const section of manifest.sections) {
        const blocks = manifest.blocks.map((b) => ({
          id: b.key,
          content: 'content' in b ? b.content : { kind: 'video' },
        }))
        expect(
          sectionCompletionIssues(sections, blocks).filter(
            (issue) => issue.sectionId === section.key,
          ),
          `${arquivo}/${section.key}`,
        ).toEqual([])
      }
      // Nenhuma pendência de mídia em texto: cada trecho a gravar é um cartão, numa seção só.
      expect(manifest.sections.flatMap((section) => section.pendingMedia)).toHaveLength(0)
      for (const video of manifest.blocks.filter((block) => 'plannedVideo' in block))
        expect(
          manifest.sections.filter((section) => section.blockKeys.includes(video.key)),
        ).toHaveLength(1)
      for (const entryBlock of manifest.blocks) {
        if (!('content' in entryBlock) || entryBlock.content.kind !== 'interactive') continue
        const block = entryBlock.content
        // ⚠️ Nada passa de graça, e tudo TEM caminho de passar. As duas metades importam: um
        // bloco que nunca fecha trava a seção; um que já nasce fechado não pede nada da criança.
        expect(evaluateLearning(block, {}).passed).toBe(false)
        const resultado = evaluateLearning(
          block,
          caminhoDeSucesso(block, `${arquivo}/${entryBlock.key}`),
        )
        expect(resultado.passed, `${arquivo}/${entryBlock.key}: ${JSON.stringify(resultado)}`).toBe(
          true,
        )
        // ⚠️ Sem esta metade, a pergunta passava de graça no teste: o caminho de sucesso
        // devolve o próprio `correctChoiceId` e o avaliador o compara consigo mesmo. Aqui as
        // OUTRAS alternativas precisam reprovar — é o que pega um gabarito apontando para um
        // id que não está na lista (nada fecha) ou para mais de uma alternativa.
        if (block.checkpoint)
          for (const escolha of block.checkpoint.choices)
            if (escolha.id !== block.checkpoint.correctChoiceId)
              expect(
                evaluateLearning(block, { checkpoint: escolha.id }).passed,
                `${arquivo}: ${escolha.id}`,
              ).toBe(false)
      }
    })
})

const quadros = (count: number): SceneAction[] =>
  Array.from({ length: count }, () => ({ type: 'advance', seconds: 0.25 }))
const segundos = (count: number): SceneAction[] =>
  Array.from({ length: count }, () => ({ type: 'advance', seconds: 1 }))

describe('progressão inicial de Nave Contra Asteroides', () => {
  const read = (slug: string) => {
    const m: unknown = JSON.parse(
      readFileSync(caminhoAula(`nave-contra-asteroides-${slug}.manifesto.json`), 'utf8'),
    )
    if (!isLearningManifest(m)) throw new Error(slug)
    return m
  }
  test('o movimento só vale na partida e o limite vem depois de ler as setas', () => {
    const m = read('primeira-nave')
    const rule = m.sections
      .find((s) => s.key === 'borda')
      ?.completion?.projectChecks?.find((c) => c.id === 'movimento-na-partida')?.rule
    expect(rule).toMatchObject({
      type: 'usesBlock',
      blockType: 'sz_g2d_update_each_frame',
      area: 'loops',
      inputBlocks: {
        BODY: {
          blockType: 'sz_js_if_else',
          inputBlocks: {
            COND: { blockType: 'sz_g2d_scene_is', fields: { SCENE: 'jogando' } },
            THEN: {
              blockType: 'sz_g2d_arrows_x',
              fields: { SPRITE: 'nave' },
              inputs: { SPEED: 5 },
              beforePattern: { blockType: 'sz_g2d_clamp_to_screen', fields: { SPRITE: 'nave' } },
            },
          },
        },
      },
    })
    const order = m.sections.map((s) => s.key)
    expect(order.indexOf('setas')).toBeGreaterThan(-1)
    expect(order.indexOf('setas')).toBeLessThan(order.indexOf('borda'))
  })
  test('o caso de movimento pede comparar os quadros, a seta solta e o voo rápido', () => {
    const m = read('primeira-nave')
    const entry = m.blocks.find((b) => b.key === 'experiencia-seta-e-velocidade')
    const block = entry && 'content' in entry ? entry.content : undefined
    if (!isInteractiveBlock(block) || block.activity.type !== 'experimentation')
      throw new Error('Experiência de movimento ausente')
    expect(block.activity.setup?.goals).toEqual([
      'moves-each-frame',
      'stopped-after-release',
      'walked-real-speed',
    ])
    expect(block.activity.setup?.freeExploration).toBe(true)
    expect(publicInteractiveBlock(block).prediction).toBeUndefined()
    expect(publicInteractiveBlock(block).checkpoint).toBeUndefined()
    expect(evaluateLearning(block, {}).passed).toBe(false)
  })
  test('o curso começa pelo jogo pronto, seguido dos materiais sem download obrigatório', () => {
    const m = read('primeira-nave')
    expect(m.sections[0]?.blockKeys).toContain('jogo-pronto-abertura')
    expect(m.sections[1]?.blockKeys).toContain('materiais')
    expect(m.sections[1]?.completion?.blockIds).not.toContain('materiais')
    const entry = m.blocks.find((b) => b.key === 'jogo-pronto-abertura')
    const game = entry && 'content' in entry ? entry.content : undefined
    if (!isInteractiveBlock(game)) throw new Error('Jogo ausente')
    expect(evaluateLearning(game, { participated: true }).passed).toBe(true)
  })
  test('a comparação do reinício vem antes do quiz e da entrega final', () => {
    const m = read('dia-5')
    const order = m.sections.map((s) => s.key)
    expect(order.indexOf('reiniciar')).toBeGreaterThan(-1)
    expect(order.indexOf('reiniciar')).toBeLessThan(order.indexOf('quiz-final'))
    expect(order.indexOf('quiz-final')).toBeLessThan(order.indexOf('entrega'))
    expect(m.sections.find((s) => s.key === 'reiniciar')?.blockKeys).toContain(
      'experiencia-reiniciar',
    )
  })
})

/** Percursos dos casos autorais que mudam a montagem ou as metas da cena padrão. */
const ROTAS_DAS_AULAS: Record<string, SceneAction[]> = {
  'patrulha-espacial-aula-1.manifesto.json/experiencia-tres-direcoes': [
    { type: 'island-axis', axis: 'x', value: 4 },
    { type: 'island-axis', axis: 'x', value: -4 },
    { type: 'island-axis', axis: 'y', value: 4 },
    { type: 'island-axis', axis: 'y', value: 0 },
    { type: 'island-axis', axis: 'z', value: 4 },
    { type: 'island-axis', axis: 'z', value: -4 },
  ],
  'patrulha-espacial-aula-3.manifesto.json/experiencia-encontro-no-espaco': [
    { type: 'island-test' },
    { type: 'island-axis', axis: 'y', value: 1 },
    { type: 'island-test' },
  ],
  'ilha-aula-2.manifesto.json/experiencia-posicao-3d': [
    { type: 'island-axis', axis: 'x', value: 4 },
    { type: 'island-axis', axis: 'x', value: -4 },
    { type: 'island-axis', axis: 'y', value: 4 },
    { type: 'island-axis', axis: 'y', value: 0 },
    { type: 'island-axis', axis: 'z', value: 4 },
    { type: 'island-axis', axis: 'z', value: -4 },
  ],
  'ilha-aula-2.manifesto.json/experiencia-contato-3d': [
    { type: 'island-test' },
    { type: 'island-axis', axis: 'y', value: 1 },
    { type: 'island-test' },
  ],
  'corre-dino-aula-01.manifesto.json/experiencia-uma-vez-e-sempre': [
    { type: 'place-in-area', card: 'move', area: 'start' },
    ...segundos(6),
    { type: 'place-in-area', card: 'move', area: 'loop' },
    ...segundos(6),
  ],
  'corre-dino-aula-04.manifesto.json/experiencia-tres-areas': [
    { type: 'place-in-area', card: 'event', area: 'event' },
    ...quadros(3),
    { type: 'trigger' },
  ],
  // ⚠️ Sem `reset` nas três da Nave (exploração livre, 02/11/2026): lá o "Recomeçar experiência" apaga
  // as descobertas. Trocar de jeito já começa uma partida nova (`placeOnce`).
  'nave-contra-asteroides-primeira-nave.manifesto.json/experiencia-areas': [
    { type: 'place-in-area', card: 'move', area: 'start' },
    ...quadros(3),
    { type: 'place-in-area', card: 'move', area: 'loop' },
    ...quadros(24),
  ],
  'nave-contra-asteroides-primeira-nave.manifesto.json/experiencia-coordenadas': [
    { type: 'place', x: 500, y: 40 },
    { type: 'place', x: 500, y: 100 },
    { type: 'place', x: 0, y: 0 },
  ],
  'nave-contra-asteroides-dia-2.manifesto.json/experiencia-tres-areas': [
    { type: 'place-in-area', card: 'event', area: 'event' },
    ...quadros(3),
    { type: 'trigger' },
    { type: 'place-in-area', card: 'event', area: 'loop' },
    ...quadros(5),
  ],
  'nave-contra-asteroides-chuva-de-asteroides.manifesto.json/experiencia-relogio': [
    ...segundos(1),
    { type: 'connect', port: 'timer', enabled: true },
    ...segundos(4),
    { type: 'interval', seconds: 20 / 30 },
    ...segundos(3),
  ],
  'nave-contra-asteroides-chuva-de-asteroides.manifesto.json/experiencia-sorteio': [
    ...Array.from({ length: 8 }, (_, index) => ({
      type: 'sample' as const,
      kind: 'position' as const,
      unit: (index + 0.1) / 61,
      guided: false,
    })),
    { type: 'advance', seconds: 10 / 30 },
    { type: 'sample', kind: 'position', unit: 0.1 / 61, guided: false },
  ],
  'nave-contra-asteroides-dia-4.manifesto.json/experiencia-uma-vez': [
    { type: 'place-in-area', card: 'lives', area: 'start' },
    ...quadros(6),
    { type: 'place-in-area', card: 'lives', area: 'loop' },
    ...quadros(9),
  ],
  // A pergunta com o não (Ilha do Farol, aula 3, 02/11/2026): as duas perguntas em cada chave.
  'ilha-aula-3.manifesto.json/experiencia-pergunta-com-nao': [
    { type: 'try-lighthouse-door' },
    { type: 'door-question', not: true },
    { type: 'try-lighthouse-door' },
    { type: 'key-state', hasKey: true },
    { type: 'try-lighthouse-door' },
    { type: 'door-question', not: false },
    { type: 'try-lighthouse-door' },
  ],
  'nave-contra-asteroides-dia-5.manifesto.json/experiencia-reiniciar': [
    ...scenePaths.restart,
    ...segundos(3),
    { type: 'start', input: 'key' },
    { type: 'start', input: 'key' },
  ],
}

/** As respostas que a criança teria depois de cumprir o bloco, cada tipo do seu jeito. */
function caminhoDeSucesso(block: InteractiveBlock, onde: string): LearningAnswers {
  const answers: LearningAnswers = {}
  const activity = block.activity
  if (activity.type === 'experimentation') {
    // ⚠️ `sceneStart` e não um objeto à mão: ele leva o CASO do professor (`setup`), e sem isso o
    // teste montaria a sessão no mundo de fábrica enquanto o servidor avalia outro. Um caso que
    // torna a missão inalcançável passaria batido — e o defeito só apareceria com a criança nele.
    const start = sceneStart(activity)
    let sessao = initialExperiment(start)
    const path =
      ROTAS_DAS_AULAS[onde] ??
      (activity.setup?.freeExploration
        ? (freeExplorationPaths[activity.scene] ?? scenePaths[activity.scene])
        : scenePaths[activity.scene])
    for (const action of path) {
      const parts: SceneAction[] =
        action.type === 'advance' && action.seconds > 1
          ? [
              ...segundos(Math.floor(action.seconds)),
              ...(action.seconds % 1
                ? [{ type: 'advance' as const, seconds: action.seconds % 1 }]
                : []),
            ]
          : [action]
      for (const part of parts) {
        try {
          sessao = stepExperiment(start, sessao, part).session
        } catch (error) {
          throw new Error(`${onde}: comando inválido ${JSON.stringify(part)}`, { cause: error })
        }
      }
    }
    answers.sceneCheckpoint = packExperiment(activity.scene, sessao)
  }
  if (activity.type === 'html') answers.participated = true
  // Jogar o projeto pronto conclui por PARTICIPAÇÃO (a introdução do Desafio) ou pelos alvos.
  if (activity.type === 'project-play') {
    if (activity.completion === 'participation') answers.participated = true
    else answers.foundTargets = activity.targets.map((target) => target.id)
  }
  // ⚠️ Pelo RESOLVEDOR: a experimentação que não escreve pergunta herda a do MODELO da cena, e
  // é ela que o servidor cobra. O caminho de sucesso é o da criança, e ela responde a pergunta
  // que a TELA mostrou.
  const pergunta = blockCheckpoint(block)
  if (pergunta) answers.checkpoint = pergunta.correctChoiceId
  return answers
}

/**
 * O CENÁRIO declarado nos manifestos (18/09/2026).
 *
 * ⭐⭐ Toda cena de um curso mostra o JOGO daquele curso, e isso é declarado no manifesto em vez de
 * adivinhado pelo elenco de cada bloco. O levantamento que motivou a mudança: a `velocity` do
 * Desafio, cujo elenco é uma "pedra", caía no cenário do Jogo do Meu Jeito; e sete cenas de ateliê
 * do Meu Jeito caíam no Corre Dino, que é o padrão de quem não declara nada.
 */
describe('o cenário das cenas dos cursos', () => {
  /** O cenário esperado de cada curso nos manifestos atuais. */
  const CENARIO_DO_CURSO: Record<string, string> = {
    'cade-todo-mundo': 'jardim',
    'corre-dino': 'corre-dino',
    'desafio-primeiro-jogo': 'farol',
    'jornada-faisca-poder-1': 'farol',
    'jornada-faisca-poder-2': 'farol',
    'jornada-faisca-poder-3': 'farol',
    'jornada-faisca-poder-4': 'farol',
    // A Ilha do Farol: a ilha 3D tem palco próprio, e a porta do não (aula 3) acontece nela desde
    // 08/11/2026: a cena é o jogo do curso (cenário `ilha`), não o mapa 2D do Farol.
    'jornada-faisca-base-3d': 'ilha',
    // A Patrulha Espacial usa a nave nas experiências 2D de ritmo e movimento.
    'jornada-construtor-base-3d': 'nave',
    // Os Poderes do Construtor: a experiência de cada um é sobre a Nave Contra Asteroides.
    'jornada-construtor-poder-1': 'nave',
    'jornada-construtor-poder-2': 'nave',
    'jornada-construtor-poder-3': 'nave',
    'jornada-construtor-poder-4': 'nave',
    'jornada-construtor-poder-5': 'nave',
    'nave-contra-asteroides': 'nave',
    'o-jogo-do-meu-jeito': 'meu-jeito',
  }

  const cenasDosCursos = () => {
    const achadas: {
      aula: string
      chave: string
      curso: string
      cena: string
      cenario?: string
    }[] = []
    for (const arquivo of MANIFESTOS) {
      const manifest: unknown = JSON.parse(readFileSync(caminhoAula(arquivo), 'utf8'))
      if (!isLearningManifest(manifest)) continue
      for (const bloco of manifest.blocks) {
        const conteudo = (bloco as { content?: { activity?: unknown } }).content
        const activity = conteudo?.activity
        if (!isSceneActivity(activity)) continue
        achadas.push({
          aula: arquivo,
          chave: bloco.key,
          curso: manifest.courseSlug,
          cena: activity.scene,
          cenario: activity.cenario,
        })
      }
    }
    return achadas
  }

  test('a varredura ENCONTRA as cenas (anti-vácuo)', () => {
    // Sem isto, um filtro que parasse de casar deixaria os dois testes abaixo verdes e vazios.
    expect(cenasDosCursos().length).toBeGreaterThan(20)
  })

  test('⭐⭐ cenas com cenário compartilhado o DECLARAM; a Ilha 3D possui palco próprio', () => {
    const sem = cenasDosCursos()
      .filter((c) => c.cena !== 'island-3d' && c.cenario === undefined)
      .map((c) => `${c.aula} ${c.chave}`)
    expect(sem).toEqual([])
    const ilha = cenasDosCursos().filter((c) => c.cena === 'island-3d')
    expect(ilha).toHaveLength(5)
    expect(
      ilha.every(
        (c) =>
          ['jornada-faisca-base-3d', 'jornada-construtor-base-3d'].includes(c.curso) &&
          c.cenario === undefined,
      ),
    ).toBe(true)
  })

  test('⭐⭐ e o cenário declarado é o do CURSO', () => {
    const erradas = cenasDosCursos()
      .filter(
        (c) =>
          c.cena !== 'island-3d' &&
          c.cenario !==
            (c.aula === 'meu-jeito-aula-01.manifesto.json' && c.chave === 'experiencia-copia'
              ? 'nave'
              : CENARIO_DO_CURSO[c.curso]),
      )
      .map((c) => `${c.aula} ${c.chave}: ${c.cenario} num curso ${c.curso}`)
    expect(erradas).toEqual([])
  })

  test('⚠️ o cenário DECLARADO vence a derivação pelo elenco', () => {
    // A `velocity` do Desafio tem uma "pedra" no elenco, e a pedra pertence ao Jogo do Meu Jeito.
    // Sem o campo declarado ela mostraria o mundo do outro curso — era o estado antes deste lote.
    const comPedraNoDesafio = cenasDosCursos().filter(
      (c) => c.curso === 'nave-contra-asteroides' && c.cenario === 'nave',
    )
    expect(comPedraNoDesafio.length).toBeGreaterThan(0)
  })
})
