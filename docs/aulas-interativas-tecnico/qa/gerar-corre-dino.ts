/** Uma fonte editorial gera proposta, roteiro e manifesto. Não importa nem publica aulas. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type {
  InteractiveBlock,
  LearningManifest,
  SectionIntent,
} from '../../../packages/core/src/learning'
import type { SectionProjectCheck } from '../../../packages/core/src/learning/section-progression'
import { SERVER_BLOCK_CATALOG } from '../../../packages/studio/src/blockly/blockCatalog'
import {
  orientacaoAvatares,
  type ParticipacaoAvatar,
  palavrasDoVideo,
  planoAvatar,
  roteiroComAvatar,
} from './avatares-video'
import { etapasDino, ORDEM_DINO, projetoDino } from './corre-dino-etapas'
import { gravarArquivo } from './gravar-arquivo'

export interface SecaoDino {
  avatar?: ParticipacaoAvatar | ParticipacaoAvatar[]
  key: string
  title: string
  bridge: string
  screen?: string
  speech?: string[]
  /**
   * Os passos que o Passo a passo do projeto imprime, no imperativo. Existe só no jogo pronto, cujo
   * vídeo é um exemplo na primeira pessoa. As experiências imprimem só a instrução (o que investigar,
   * sem sequência), e as montagens, a fala sem os chamados do vídeo.
   */
  caderno?: string[]
  videoKey?: string
  checks?: SectionProjectCheck[]
  final?: boolean
  kind: string
  activity?: InteractiveBlock
  activityKey?: string
  play?: boolean
  materials?: boolean
  publish?: boolean
  questions?: Extract<
    NonNullable<LearningManifest['blocks'][number]['content']>,
    { kind: 'quiz' }
  >['questions']
}
export interface AulaDino {
  slug: string
  title: string
  entry: string
  outcome: string
  reason: string
  /** O que a revisão de 02/11/2026 mudou nesta aula (exploração livre e didática das falas). */
  revisao?: string
  concepts: string[][]
  sections: SecaoDino[]
  legacyKeys: string[]
  previousRetireKeys: string[]
}
const DIR = resolve(import.meta.dir, '../../aulas-interativas/inventor/corre-dino')
export const aulasDino = JSON.parse(
  readFileSync(resolve(import.meta.dir, 'corre-dino.conteudo.json'), 'utf8'),
) as AulaDino[]
const CURSO = 'corre-dino'
// Fórmulas fixas do vocabulário do curso (Diretrizes, seção 6): verificação, envio e saída.
const checkExit =
  'Funcionou? Clique em Verificar projeto. Se faltar alguma coisa, corrija os blocos e clique novamente.'
const send =
  'Quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar.'
// Na aula, o Compartilhar não mostra o campo Título e traz o resumo do manifesto (showcase).
// Um parágrafo por momento (revisão de 02/11/2026, como na Nave): o convite opcional e o
// Compartilhar, o resumo, a capa, a publicação com a comemoração, e o link e a saída. Antes era um
// parágrafo só, longo demais, e sem a ajuda de um adulto (Diretrizes, seção 5).
const publish = [
  'Agora, se quiser, você pode mostrar o seu jogo no Mural, ou deixar para outra hora. Se precisar, peça ajuda a um adulto. Para publicar, clique em Compartilhar depois do envio.',
  'O resumo do projeto já vem preenchido. Deixe como está.',
  'Depois, clique em Gerar capa e confira a imagem.',
  'Com a capa pronta, clique em Publicar e espere a confirmação. Seu jogo está no Mural! Agora você, sua família e seus amigos podem jogar o jogo que você criou.',
  'Clique em Copiar link de jogar e mande o link para a sua família e os seus amigos, porque quem receber pode jogar direto, até no celular. Depois de copiar o link, clique em Fechar. Por último, clique em Concluir aula.',
]

export function ehExperiencia(section: SecaoDino): boolean {
  return section.activity?.activity.type === 'experimentation'
}

/**
 * A nota "Na tela" do vídeo, escrita na fonte com a receita da ESPEC-ROTEIRO §9.8. Desde a
 * exploração livre (02/11/2026), as experiências também a escrevem por inteiro. No molde do convite
 * (Cadê, 02/11/2026), o vídeo da experiência só amplia a cena parada e mostra o Zappy: não aponta os
 * controles nem faz os testes pela criança.
 */
export function telaSecao(section: SecaoDino): string {
  return section.screen ?? ''
}

/**
 * Onde a fala aparece: no vídeo (`video`) ou no Passo a passo do projeto (`mapa`), que é lido e não
 * assistido. Mesmo modelo da Nave (revisão independente de 06/10/2026).
 */
export type MeioDaFala = 'video' | 'mapa'

export function falasSecao(section: SecaoDino, meio: MeioDaFala = 'video'): string[] {
  const speech = [...(section.speech ?? [])]
  if (section.checks?.length) {
    if (section.final && section.publish) speech.push(`${checkExit} ${send}`, ...publish)
    else
      speech.push(
        `${checkExit} ${section.final ? `${send} Quando aparecer Projeto enviado!, clique em Concluir aula.` : 'Quando aparecer Objetivo cumprido!, clique em Próxima parte.'}`,
      )
  }
  return meio === 'video' ? speech : speech.map(semChamados)
}
/**
 * No PDF não há vídeo para apontar: "Olha aqui", "Olha só", "Repare" e "Tá vendo?" puxam o olhar
 * para um gesto da gravação (Diretrizes, seção 6). No Passo a passo eles saem e a frase seguinte
 * começa com maiúscula; "Repare nos/nas…" vira "Confira os/as…", que é o que a criança faz no papel.
 */
export function semChamados(paragrafo: string): string {
  return paragrafo
    .replace(/\bRepare n([oa]s?) /g, 'Confira $1 ')
    .replace(/, (?:olha aqui|olha só|repare): /g, ', ')
    .replace(
      /(?:(?:Tá vendo|Percebeu)\? |(?:Olha aqui|Olha só|Repare): |Repare que )(\p{L})/gu,
      (_, letra: string) => letra.toUpperCase(),
    )
}
/** As cenas divididas com a Nave que ganharam uma tela própria do Dino (frente A, 02/11/2026). */
const TELAS_DO_DINO = new Set([
  'spawn',
  'velocity',
  'cleanup',
  'game-state',
  'restart',
  'variable',
  'random',
])
/** As cenas com falas próprias do Dino em `guia-livre/dino/`. */
const FALAS_PROPRIAS_DO_DINO = new Set(['once-vs-always', 'spawn', 'velocity', 'restart', 'random'])
/** As cenas cujas falas do Dino espelham as da Nave, trocando só as palavras. */
const ESPELHOS_DO_DINO = new Set([
  'coordinates',
  'world',
  'draw-loop',
  'layers',
  'cleanup',
  'game-state',
  'variable',
])
/**
 * Exploração livre (02/11/2026): a tela e as falas do Zappy de cada experiência. As cenas que o Corre
 * Dino divide com a Nave escolhem a variante do Dino pelo `cenario` do bloco; as outras (frentes B e
 * C) são telas próprias do curso.
 */
export function telaDaExperiencia(activity: InteractiveBlock): { tela: string; falas: string } {
  if (activity.activity.type !== 'experimentation') throw new Error('Experiência sem cena')
  const scene = activity.activity.scene
  const falas = FALAS_PROPRIAS_DO_DINO.has(scene)
    ? `dino/${scene}.ts`
    : ESPELHOS_DO_DINO.has(scene)
      ? 'dino/espelhos.ts'
      : `${scene}.ts`
  return {
    tela: `packages/member-shell/src/components/scene-livre/${TELAS_DO_DINO.has(scene) ? 'dino/' : ''}${scene}.tsx`,
    falas: `packages/core/src/learning/scene/guia-livre/${falas}`,
  }
}
function types(value: unknown): string[] {
  const found = new Set<string>()
  const walk = (v: unknown) => {
    if (typeof v === 'string' && v.startsWith('sz_')) found.add(v)
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(value)
  return [...found].sort()
}
export function gerarManifestoDino(lesson: AulaDino, index: number): LearningManifest {
  const checkpoints = etapasDino()
  const allowed = types([checkpoints[index + 1], lesson.sections.map((s) => s.checks)])
  const blocks: LearningManifest['blocks'] = []
  const sections: LearningManifest['sections'] = []
  for (const s of lesson.sections) {
    const blockKeys: string[] = []
    const required: string[] = []
    const add = (
      key: string,
      content: NonNullable<LearningManifest['blocks'][number]['content']>,
      needed = false,
    ) => {
      blocks.push({ key, content })
      blockKeys.push(key)
      if (needed) required.push(key)
    }
    if (s.videoKey) {
      blocks.push({
        key: s.videoKey,
        plannedVideo: `Título: ${s.title}\n\nProduzir no Estúdio atual. Se houver vídeo já gravado, usar as âncoras para inserir o avatar e conferir a retomada antes de pedir gravação complementar. ${telaSecao(s)}\n\n${planoAvatar(s, falasSecao(s), index)}\n\nFala completa em ${CURSO}-${lesson.slug}.roteiro.md. Preservar a mídia existente até a troca revisada; este campo não publica nem substitui a gravação. Duração: estimar pela fala e pelos gestos do roteiro, sem acelerar encaixes.`,
      })
      blockKeys.push(s.videoKey)
      required.push(s.videoKey)
    }
    add(`fala-${s.key}`, { kind: 'dialogue', pose: 'speaking', text: s.bridge })
    if (s.questions) add('quiz', { kind: 'quiz', passingScore: 100, questions: s.questions }, true)
    if (s.activity) add(s.activityKey ?? `experiencia-${s.key}`, s.activity, true)
    if (s.play)
      add(
        'jogo-pronto',
        {
          kind: 'interactive',
          required: true,
          title: 'Experimente o jogo pronto',
          instructions:
            'Clique na área do jogo para começar. Toque e solte a barra de espaço ou a seta para cima, ou toque na parte de cima da tela, para pular. Tente passar pelos cactos. Depois de perder, uma entrada volta à abertura e outra começa. Você pode continuar mesmo sem bater recorde.',
          hints: [],
          activity: {
            type: 'project-play',
            completion: 'participation',
            project: projetoDino(13),
            stage: { width: 480, height: 270 },
            targets: [],
          },
        },
        true,
      )
    if (s.materials)
      add('caderno', {
        kind: 'materials',
        title: 'Passo a passo do projeto: Corre, Dino!',
        bookPreview: true,
        items: [],
      })
    if (s.final) {
      blockKeys.push('projeto')
      required.push('projeto')
    }
    const intent =
      s.kind === 'practice' ? 'application' : s.kind === 'reflection' ? 'explanation' : s.kind
    sections.push({
      key: s.key,
      title: s.title,
      intent: intent as SectionIntent,
      objective: s.bridge,
      blockKeys,
      workspaceKey: s.checks?.length ? 'projeto' : null,
      externalTool: null,
      pendingMedia: [],
      completion: {
        version: 1,
        blockIds: required,
        ...(s.checks?.length ? { projectChecks: s.checks } : {}),
      },
    })
  }
  const exampleHash = createHash('sha256')
    .update(`corre-dino:lesson-solution:${index + 1}`)
    .digest('hex')
  const exampleId = `${exampleHash.slice(0, 8)}-${exampleHash.slice(8, 12)}-5${exampleHash.slice(13, 16)}-a${exampleHash.slice(17, 20)}-${exampleHash.slice(20, 32)}`
  blocks.push({
    key: 'projeto',
    content: {
      kind: 'studio',
      purpose: 'submission',
      chain: CURSO,
      level: 'iniciante-2d',
      allowedModes: ['blocks'],
      allowLevelReveal: false,
      allowBlocks: allowed,
      showcase: {
        enabled: index === 12,
        title: 'Corre, Dino!',
        summary:
          'Pule os cactos, some pontos e tente ir mais longe numa corrida que fica mais rápida.',
      },
      initialProject: projetoDino(index),
      // Private lexical/causal reference, not a verdict or a project delivered to the learner.
      projectExamples: {
        version: 1,
        examples: { [exampleId]: projetoDino(index + 1) },
        sections: Object.fromEntries(
          lesson.sections
            .filter((section) => section.checks?.length)
            .map((section) => [section.key, { solutionExampleId: exampleId }]),
        ),
      },
    },
  })
  const present = new Set(blocks.map((b) => b.key))
  return {
    version: 5,
    courseSlug: CURSO,
    lessonSlug: lesson.slug,
    title: lesson.title,
    retireBlockKeys: [...new Set([...lesson.previousRetireKeys, ...lesson.legacyKeys])].filter(
      (key) => !present.has(key),
    ),
    blocks,
    sections,
  }
}
function roteiro(lesson: AulaDino, index: number) {
  const lines = [`# Roteiro de produção · ${lesson.title}`, '', orientacaoAvatares(index), '']
  lesson.sections.forEach((s, i) => {
    lines.push(`## Seção ${i + 1}. ${s.title}`, '')
    if (s.videoKey) {
      const speech = falasSecao(s)
      const words = palavrasDoVideo(s, speech)
      const voice = Math.ceil(words / 130)
      lines.push(
        `### Clipe \`${s.videoKey}\` · ${s.title}`,
        '',
        `**Estimativa de gravação:** aproximadamente ${voice} minuto(s) de fala, mais o tempo dos gestos e testes. Recalibrar no ensaio; não acelerar a montagem para caber.`,
        '',
        roteiroComAvatar(
          s,
          speech,
          `${telaSecao(s)} ${s.checks?.length ? `Ao terminar, clicar em Verificar projeto, mostrar Objetivo cumprido! e seguir o encaminhamento narrado${s.final ? ' (Enviar meu projeto, Enviar, Projeto enviado! e Concluir aula)' : ' (Próxima parte)'}.` : ''}${s.publish ? ' Na publicação opcional, mostrar Compartilhar com o resumo já preenchido, Gerar capa, Publicar e a comemoração Seu jogo está no Mural!, com o botão Copiar link de jogar.' : ''}`.trimEnd(),
          index,
        ),
        '',
      )
    }
    if (s.activity?.activity.type === 'experimentation') {
      const { tela, falas } = telaDaExperiencia(s.activity)
      lines.push(
        `**Falas dentro da experiência:** \`${falas}\`, na tela \`${tela}\`. A orientação do Zappy sugere comparações pelo estado observado; os controles ficam livres e as descobertas contam em qualquer ordem.`,
        '',
      )
    }
    lines.push(`**Recado na página (não gravar):** ${s.bridge}`, '')
    if (s.questions)
      lines.push(
        'Sem vídeo ou ferramenta nesta parte. O quiz vem imediatamente depois do Zappy. Leia a explicação após enviar; tentativas ilimitadas, sem espera.',
        '',
      )
  })
  return lines.join('\n')
}
function proposta(lesson: AulaDino, index: number, manifest: LearningManifest) {
  const lines = [
    `# Corre, Dino! · Aula ${index + 1} · ${lesson.title}`,
    '',
    'Fonte editorial: `qa/corre-dino.conteudo.json`. Este arquivo, o roteiro e o manifesto são gerados juntos. Para a sequência completa e a implantação, consulte [o mapa do curso](modulos.md).',
    '',
    '## Resumo',
    '',
    `- Estado de entrada: ${lesson.entry}`,
    `- Resultado da aula: ${lesson.outcome}`,
    `- Seções: ${lesson.sections.length}. Vídeos: ${lesson.sections.filter((s) => s.videoKey).length}.`,
    '',
    orientacaoAvatares(index),
    '',
    '## Diagnóstico e decisão',
    '',
    lesson.reason,
    '',
    ...(lesson.revisao ? [`**Revisão de 02/11/2026.** ${lesson.revisao}`, ''] : []),
    '## Triagem dos conceitos',
    '',
    '| Conceito | Como e quando trabalhar | Razão |',
    '| --- | --- | --- |',
    ...lesson.concepts.map((c) => `| ${c.join(' | ')} |`),
    '',
    '## Proposta final',
    '',
  ]
  lesson.sections.forEach((s, i) => {
    lines.push(
      `### Seção ${i + 1}. ${s.title}`,
      '',
      `**Tarefa:** ${s.bridge}`,
      '',
      `**Blocos na página:** ${manifest.sections[i]!.blockKeys.join(' → ')}.`,
      '',
      `**Recado na página (não gravar):** ${s.bridge}`,
      '',
    )
    if (s.avatar)
      lines.push(`**Participação no vídeo:** ${planoAvatar(s, falasSecao(s), index)}`, '')
    if (s.activity)
      lines.push(
        ...(s.activity.activity.type === 'experimentation'
          ? [
              `**Experiência em exploração livre:** \`${s.activity.activity.scene}\` (\`setup.freeExploration\`), tela \`${telaDaExperiencia(s.activity).tela}\` e falas do Zappy em \`${telaDaExperiencia(s.activity).falas}\`. A experiência trabalha só a ideia, sem blocos, áreas do Estúdio nem código; os blocos ficam para a montagem.`,
              '',
              `**Instrução:** ${s.activity.instructions}`,
              '',
              `**O que investigar (metas, em qualquer ordem):** ${(s.activity.activity.setup?.goals ?? []).map((g) => (s.activity!.activity.type === 'experimentation' ? (s.activity!.activity.setup?.goalCopy?.[g]?.pedido ?? g) : g)).join(' ')}`,
              '',
              `**Pistas, do aberto ao direto:** ${s.activity.hints.map((h, n) => `${n + 1}) ${h}`).join(' ')} Sem palpite e sem pergunta final.`,
              '',
            ]
          : [`**Atividade:** \`${s.activity.activity.type}\`. ${s.activity.instructions}`, '']),
      )
    if (s.play)
      lines.push(
        'Versão completa do mesmo jogo, derivada do marco original 13. Conclusão por participação; vencer não é exigência para conhecer o jogo.',
        '',
      )
    if (s.materials)
      lines.push(
        'Anexar somente `docs/aulas-interativas/inventor/corre-dino/passo-a-passo-do-projeto.pdf` ao bloco caderno. Ler, baixar e imprimir são opcionais; não entram na conclusão.',
        '',
      )
    if (s.checks?.length)
      lines.push(
        '**Conclui quando:** vídeo assistido e critérios conferidos em Verificar projeto' +
          (s.final ? ', com o envio em Enviar meu projeto confirmado em Enviar.' : '.'),
        '',
        ...s.checks.map((c) => `- ${c.label}`),
        '',
      )
    if (s.questions)
      lines.push(
        '**Revisão formativa:** Zappy → quiz. Todas corretas, com explicação e novas tentativas sem limite nem espera. Perguntas do manifesto; nenhum conteúdo novo nesta parte.',
        '',
      )
    if (s.publish)
      lines.push(
        'Publicação opcional após o envio: Compartilhar → resumo já preenchido → Gerar capa → conferir → Publicar → Seu jogo está no Mural! → Copiar link de jogar → Fechar → Concluir aula. Não bloquear a conclusão por publicação.',
        '',
      )
  })
  const studio = manifest.blocks.find((b) => b.key === 'projeto')!.content
  const allowed = studio?.kind === 'studio' ? (studio.allowBlocks ?? []) : []
  lines.push(
    '## Blocos disponíveis',
    '',
    '| Bloco | Caminho na paleta |',
    '| --- | --- |',
    ...allowed.map((type) => {
      const b = SERVER_BLOCK_CATALOG.find((x) => x.type === type)
      if (!b) throw new Error(`Bloco ausente: ${type}`)
      return `| ${b.label.replaceAll('|', '/')} | ${b.palettePath.join(' → ')} |`
    }),
    '',
    '## Continuidade e produção',
    '',
    `Aula ${index + 1} na cadeia \`${CURSO}\`. Entrada: etapa ${index}; saída: etapa ${index + 1} de \`qa/corre-dino-etapas.ts\`. Os 13 marcos originais e o código do jogo permanecem preservados.`,
    '',
    'A ordem vídeo → Zappy → atividade é editorial. Configurar videoBeforeActivity no curso e conferir com perfil de aluno; não presumir que a ordem por si só ativa o bloqueio. Gravar os vídeos revisados, anexar o PDF quando aplicável e ensaiar com crianças antes de declarar o percurso validado.',
    '',
  )
  return lines.join('\n')
}

if (import.meta.main) {
  if (aulasDino.map((a) => a.slug).join() !== ORDEM_DINO.join())
    throw new Error('Ordem editorial e projetos divergentes')
  const manifestos: string[] = []
  for (const [i, lesson] of aulasDino.entries()) {
    const m = gerarManifestoDino(lesson, i)
    const path = resolve(DIR, `${CURSO}-${lesson.slug}`)
    gravarArquivo(`${path}.manifesto.json`, `${JSON.stringify(m, null, 2)}\n`)
    manifestos.push(`${path}.manifesto.json`)
    gravarArquivo(`${path}.roteiro.md`, roteiro(lesson, i))
    gravarArquivo(`${path}.md`, proposta(lesson, i, m))
  }
  // Mesmo formato que a CI confere (biome ci), como nos geradores do Cadê e do Farol.
  const formatado = Bun.spawnSync({
    cmd: [process.execPath, 'x', 'biome', 'format', '--write', ...manifestos],
    cwd: resolve(import.meta.dir, '../../..'),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  if (formatado.exitCode !== 0)
    throw new Error(`Biome não formatou os manifestos: ${formatado.stderr.toString()}`)
  console.log(`${aulasDino.length} trios de Corre, Dino! gerados.`)
}
