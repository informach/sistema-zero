/** bun docs/aulas-interativas/explorador/bibliotecas/computacao/intermediario.ts */
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  evidence,
  games,
  missions,
  recados,
  words,
} from '../../../../../packages/community-kids/public/computacao-explorador/intermediario/roteiro.json'
import { diagnoseActivityDraft } from '../../../../../packages/core/src/activity-library/publication-readiness'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../../packages/core/src/activity-manifests'

const key = 'computacao-explorador-intermediario'
const sourceNamespace = 'informach.computacao'
const temas = [
  [
    'trem',
    'pc-repeticao',
    'Montar o par de carimbos e alterar a contagem sem reconstruir a sequência.',
  ],
  [
    'danca',
    'pc-repeticao',
    'Corrigir a ordem de dois movimentos e criar uma dança que se repete três vezes.',
  ],
  [
    'caixa',
    'pc-logica-decisoes',
    'Comparar uma frase e sua negação antes e depois de guardar a bola.',
  ],
  [
    'sons',
    'pc-codigos-maquinas',
    'Distinguir entrada e saída ao montar e reparar o caminho do som.',
  ],
  [
    'convite',
    'pc-codigos-maquinas',
    'Combinar desenho, texto e recado sonoro para convidar alguém para a mesma festa.',
  ],
  [
    'tablet',
    'pc-logica-decisoes',
    'Proteger a conta e os dados de outra pessoa no tablet compartilhado.',
  ],
] as const
const festas = { ride: 'Passeio de trem', dance: 'Dança do robô' }
type Festa = keyof typeof festas
function interaction(i: number, j: number, row: string[], event: Festa) {
  const [title, prompt, hint, explanation] = row
  const common = { version: 1, prompt: title + ' ' + prompt, hints: [hint] }
  function choice(goal: string, labels: Record<string, string>, question = common.prompt) {
    const choices = Object.entries(labels).map(([id, label]) => ({ id, label }))
    return {
      ...common,
      prompt: question,
      kind: 'choice',
      config: { choices },
      solution: {
        answerId: goal,
        explanation,
        feedbackByChoiceId: Object.fromEntries(
          choices.filter((o) => o.id !== goal).map((o) => [o.id, hint]),
        ),
      },
    }
  }
  const order = (labels: Record<string, string>, solution: object, question = common.prompt) => ({
    ...common,
    kind: 'ordering',
    prompt: question,
    config: { steps: Object.entries(labels).map(([id, label]) => ({ id, label })) },
    solution: { ...solution, explanation },
  })
  switch (i) {
    case 0:
      if (!j)
        return order(
          { moon: words.moon, star: words.star },
          { mode: 'exact', order: ['star', 'moon'] },
        )
      return choice(
        j === 1 ? 'voltas-3' : 'voltas-4',
        {
          'voltas-1': 'Uma vez',
          'voltas-2': 'Duas vezes',
          'voltas-3': 'Três vezes',
          'voltas-4': 'Quatro vezes',
          'voltas-5': 'Cinco vezes',
        },
        j === 1
          ? 'Há três vagões. Quantas vezes repetir o par de carimbos para preencher todos?'
          : 'Chegou mais um vagão. Quantas voltas do par são necessárias agora para os quatro vagões?',
      )
    case 1:
      if (j < 2)
        return order(
          { jump: words.jump, clap: words.clap },
          { mode: 'exact', order: ['clap', 'jump'] },
        )
      return order(
        {
          jump: words.jump,
          'voltas-3': 'Repetir os dois primeiros movimentos três vezes',
          clap: words.clap,
          wave: words.wave,
        },
        {
          mode: 'precedence',
          constraints: [
            ['clap', 'voltas-3'],
            ['jump', 'voltas-3'],
            ['wave', 'voltas-3'],
          ],
        },
        'Coloque dois movimentos diferentes no começo. Deixe o movimento que sobrou em terceiro e o comando de repetir no fim.',
      )
    case 2:
      if (!j)
        return choice(
          'yes',
          { yes: words.yes, no: words.no },
          'A bola está fora e não há mais nada na caixa. A frase “A caixa está vazia” é verdadeira ou falsa?',
        )
      if (j === 1)
        return choice(
          'neg-yes',
          {
            'neg-no': 'A caixa não está vazia · falso',
            yes: 'A caixa está vazia · verdadeiro',
            'neg-yes': 'A caixa não está vazia · verdadeiro',
            no: 'A caixa está vazia · falso',
          },
          'A bola está dentro da caixa. Qual frase nega “A caixa está vazia” e indica o valor correto?',
        )
      return choice(
        'no-yes',
        {
          'yes-no': 'Verdadeiro e falso',
          'no-yes': 'Falso e verdadeiro',
          'yes-yes': 'As duas verdadeiras',
          'no-no': 'As duas falsas',
        },
        'Depois de guardar a bola, avalie na ordem “A caixa está vazia” e “A caixa não está vazia”.',
      )
    case 3:
      if (!j) return choice('key', { mic: words.mic, key: words.key })
      if (j === 1)
        return choice('mic-out', {
          'key-out': 'Teclado musical e alto-falante',
          'mic-off': 'Microfone sem saída',
          'mic-out': 'Microfone e alto-falante',
          'key-off': 'Teclado musical sem saída',
        })
      return choice(
        'power',
        { power: words.power, off: 'Manter o som desligado' },
        'O sinal da tecla chegou ao computador e o alto-falante está desligado. Como ouvir a nota?',
      )
    case 4:
      if (!j)
        return choice(
          event,
          { ride: 'Carimbo de trem', dance: 'Carimbo de robô' },
          'Qual carimbo anuncia a festa “' + festas[event] + '”?',
        )
      if (j === 1)
        return order(
          {
            sky: words.sky,
            [event]: 'Completar o convite de ' + festas[event],
            garden: words.garden,
            space: words.space,
          },
          {
            mode: 'precedence',
            constraints: [
              ['sky', event],
              ['garden', event],
              ['space', event],
            ],
          },
          'Coloque o enfeite preferido em primeiro lugar, depois os outros dois. Termine com o convite para a festa.',
        )
      return choice(event, recados, 'Qual recado convida para a festa “' + festas[event] + '”?')
    case 5:
      if (!j) return choice('exit', { hide: words.hide, exit: words.exit, pass: words.pass })
      if (j === 1) return choice('adult', { prize: words.prize, adult: words.adult })
      return order(
        { exit: words.exit, adult: words.adult },
        { mode: 'exact', order: ['adult', 'exit'] },
      )
    default:
      throw Error('Missão desconhecida')
  }
}
const manifest = ActivityManifestSchema.parse({
  schemaVersion: 1,
  kind: 'library',
  sourceNamespace,
  key,
  contentVersion: 1,
  library: {
    slug: key,
    title: 'Computação • Explorador • Intermediário',
    description:
      'Estação dos Comandos para crianças de 7 e 8 anos. Seis missões sobre repetição, negação, entrada e saída, criação de convites e segurança digital.',
    curriculumFramework: 'BNCC',
  },
  activities: games.map((game, i) => {
    const [slug, primaryArea, goal] = temas[i]!
    const steps = game.rounds.map((row) => row[0]!)
    const criteria = steps.map((_, j) => 'rodada-' + (j + 1))
    const ask = missions[i]![1]
    return {
      sourceNamespace,
      key: key + '-' + slug,
      contentVersion: 1,
      content: {
        title: game.title,
        description: goal,
        objectives: [{ key: 'jogar', observableResult: goal, criterionKeys: criteria }],
        criteria: steps.map((_, j) => ({
          key: criteria[j],
          statement: evidence[i]![j],
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: 'interactive-response-v1',
        })),
        skillsPracticed: ['planejar', 'testar'],
        curricularReferences: game.bncc.split(' · ').map((code) => ({
          framework: 'BNCC',
          code,
          sourceDocument:
            'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
          practice: 'playing',
        })),
        startingInstructions: game.rounds[0]![1],
        playtestProcedure: [],
        homeGuide: null,
        professionalGuide: null,
        homeGuidance: [game.adult, ask],
        professionalGuidance: [goal, game.adult, ask],
        record: {
          ageBand: 'explorador',
          levels: { from: 2, to: 3 },
          suggestedAges: { from: 7, to: 8 },
          primaryArea,
          secondaryAreas: [],
          learningArea: 'computacao',
          pedagogicalClassifications: [
            {
              ageBand: 'explorador',
              topic: 'Computação',
              difficulty: { from: 'intermediate', to: 'intermediate' },
              status: 'reviewed',
              rationale: game.adult,
              objective: goal,
              prerequisites: ['Apontar ou selecionar uma imagem com apoio, se necessário.'],
              supports: ['Figuras, instruções faladas e dicas para testar outra vez.'],
              rubricVersion: 1,
            },
          ],
        },
        variants: (i === 4 ? (['ride', 'dance'] as const) : (['ride'] as const)).map((event) => ({
          key: i === 4 ? event : 'jogar',
          title: i === 4 ? festas[event] : 'Explorar a estação',
          modality: 'interactive',
          interactionPolicy: { mode: 'mastery' },
          audience: 'home',
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Experimentar uma escolha, observar o efeito e revisar a solução.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: 6,
          prerequisites: [],
          supports: ['Figuras e voz do Zappy.'],
          alternatives: ['Apontar e pedir que um adulto toque.'],
          steps: game.rounds.map((row, j) => ({
            key: criteria[j],
            title: steps[j],
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction: interaction(i, j, row, event) },
            criterionKeys: [criteria[j]],
            assets: [],
          })),
        })),
      },
    }
  }),
})
if (manifest.kind !== 'library') throw Error()
for (const item of manifest.activities) {
  const { issues } = diagnoseActivityDraft(
    materializeActivityManifestContent(item.content, randomUUID),
    manifest.library,
  )
  if (issues.length) throw Error(JSON.stringify(issues))
}
function save(name: string, value: unknown) {
  writeFileSync(join(import.meta.dir, name + '.json'), JSON.stringify(value, null, 2) + '\n')
}
save('intermediario', manifest)
save('mapa-intermediario', {
  biblioteca: key,
  versao: 1,
  paradas: games.map((game, i) => ({
    numero: i + 1,
    atividade: manifest.activities[i]?.key,
    titulo: game.title,
    bncc: game.bncc.split(' · '),
    rodadas: game.rounds.map((row) => row[0]),
    evidencias: evidence[i],
  })),
})
