/**
 * O gerador de "O Jogo do Meu Jeito" (`o-jogo-do-meu-jeito`, reescrito em 29/11/2026): oito aulas
 * dentro da plataforma, com blocos de Pinta para desenhar (Aulas 2 a 5), um bloco de Estúdio para o
 * jogo (Aulas 1, 6, 7 e 8), as vagas de arte que levam os desenhos ao jogo, objetivos automáticos,
 * montagem guiada (marcas do robô no Estúdio, prosa no Pinta) e quizzes de previsão com cena.
 *
 * Dedicado, porque o `gerarPoder` (`poder-gerador.ts`) não tem Pinta; a mistura dele com o
 * `gerar-meu-desenho.ts`. As fontes: `meu-jeito-conteudo-1-4.ts`, `-5-8.ts`, `-experiencias.ts`,
 * `-quiz.ts`, `-criterios.ts`, `-projeto.ts`, `-arte.ts` e `-editorial.ts`.
 *
 * Uso:
 *   bun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts
 *     grava a pasta do curso (`docs/aulas-interativas/construtor/o-jogo-do-meu-jeito`). Recusa se a
 *     plataforma ainda não tem as cenas `jeito-*` (o manifesto seria recusado na importação).
 *   bun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts --saida <pasta> --cenas-pendentes
 *     grava numa pasta à parte e valida tudo, trocando só os ids das cenas que a plataforma ainda
 *     não tem por cenas conhecidas na hora de chamar o `isLearningManifest` (a régua inteira do
 *     manifesto vale; só o catálogo das cenas é que espera). Fora da árvore dos cursos, sem
 *     organizar os projetos (o organizador grava só dentro dela).
 *
 * Cada manifesto: `isLearningManifest`, a importação abaixo de 2 MiB, `retireBlockKeys` = as chaves
 * antigas congeladas (`meu-jeito-legado.json`: blocos ∪ retiradas) menos as novas (até 200), e os
 * blocos que o caderno destaca dentro da paleta da aula.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { isLearningManifest, type LearningManifest } from '../../../packages/core/src/learning'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import { isManifestQuiz } from '../../../packages/core/src/learning/manifest-quiz'
import { SCENE_IDS, type SceneId } from '../../../packages/core/src/learning/scene'
import { sceneGoalIds } from '../../../packages/core/src/learning/scene/catalog'
import { discoverySpeechSteps } from '../../../packages/core/src/learning/scene/discovery-guidance'
import type { StudioProjectExamples } from '../../../packages/core/src/learning/studio-project-examples'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import { avatarDaAula } from './avatares-video'
import { PASTA_CURSOS } from './caminhos'
import { falaDaParte, itensDosMateriais, videoPlanejado } from './faisca-comum'
import { formatarJson } from './formatar-json'
import { derivadosDeVoz } from './gerar-falas-elevenlabs'
import { gravarArquivo } from './gravar-arquivo'
import { ANIMACAO_NAVE, ANIMACAO_PEDRA, VAGA_NAVE, VAGA_PEDRA } from './meu-jeito-arte'
import { jeitoAulas1a4 } from './meu-jeito-conteudo-1-4'
import { jeitoAulas5a8 } from './meu-jeito-conteudo-5-8'
import {
  JEITO_BLOCOS_ALEM_DA_NAVE,
  JEITO_ENVIOS,
  JEITO_SECOES,
  type JeitoAula as JeitoAulaEstudio,
  jeitoChecks,
} from './meu-jeito-criterios'
import type { JeitoAula, JeitoNumero, JeitoTrecho } from './meu-jeito-editorial'
import {
  blocoDaExperiencia,
  goalCopyDaExperiencia,
  JEITO_CENAS_DE_EXPERIENCIA,
  JEITO_EXPERIENCIAS,
} from './meu-jeito-experiencias'
import {
  desenhoInicialDaNave,
  desenhoInicialDaPedra,
  JEITO_AULAS_ESTUDIO,
  JEITO_ETAPAS,
  type JeitoEtapa,
  MEU_JEITO_CADEIA_ESTUDIO,
  MEU_JEITO_CURSO,
  MEU_JEITO_NOME,
  type ProjetoJeito,
  projetoInicialJeito,
  projetoJeito,
} from './meu-jeito-projeto'
import { JEITO_CENAS_DE_PREVISAO, JEITO_QUIZZES } from './meu-jeito-quiz'
import { organizarManifestos } from './organizar-projetos'
import {
  extrairPartesElevenLabs,
  renderizarClipe,
  sincronizarRecadosNaPagina,
} from './roteiro-elevenlabs'

export const PASTA_MEU_JEITO = resolve(PASTA_CURSOS, 'construtor/o-jogo-do-meu-jeito')
export const ARQUIVO_DA_AULA = (slug: string) => `meu-jeito-${slug}`

/**
 * A chave do vídeo de uma parte: `video-v2-<parte>`. As chaves `video-<parte>` são do curso antigo
 * (e da primeira versão desta reescrita): a importação herda o `videoId` de um bloco de vídeo com a
 * mesma chave (`learning-import.service.ts`), e um vídeo antigo do Vimeo apareceria no lugar do
 * vídeo novo. Com a chave nova, as antigas saem pelo `retireBlockKeys` (`meu-jeito-legado.json`).
 */
export const PREFIXO_DO_VIDEO = 'video-v2-'
export const chaveDoVideo = (parte: string) => `${PREFIXO_DO_VIDEO}${parte}`
/** A fala de uma parte com o clipe na chave nova do vídeo (o `falaDaParte` usa `video-<key>`). */
export const falaDoJeito = (t: JeitoTrecho, aula: number) =>
  falaDaParte({ ...t, key: chaveDoVideo(t.key).slice('video-'.length) }, aula)

/** As oito aulas, na ordem. */
export function jeitoAulas(): JeitoAula[] {
  return [...jeitoAulas1a4(), ...jeitoAulas5a8()]
}

/**
 * As ferramentas de cada bloco de Pinta (ids reais de `packages/pinta`, `toolCuration.ts`). A nave
 * leva o `select` (Selecionar e mover): a entrega da Aula 2 sobe a nave que encostou nas quatro
 * linhas de baixo.
 */
export const FERRAMENTAS_DA_NAVE = [
  'pencil',
  'eraser',
  'fill',
  'line',
  'rect',
  'picker',
  'mirror',
  'select',
]
export const FERRAMENTAS_DA_PEDRA = [
  'select',
  'reshape',
  'pen',
  'ellipse',
  'rect',
  'polygon',
  'picker',
  'fit',
]
/** As cadeias dos blocos de Pinta: a Aula 3 abre com o envio da 2, e a 5 com o da 4. */
export const CADEIA_DA_NAVE = 'meu-jeito-nave'
export const CADEIA_DA_PEDRA = 'meu-jeito-pedra'

const TIPOS = (v: unknown, achados = new Set<string>()): Set<string> => {
  if (!v || typeof v !== 'object') return achados
  if ('type' in v && typeof v.type === 'string' && v.type.startsWith('sz_')) achados.add(v.type)
  for (const c of Object.values(v)) TIPOS(c, achados)
  return achados
}

/**
 * A paleta das partes de Estúdio: os blocos da Nave final da trilha (`nave-2d-completo`) mais os
 * que o curso acrescenta (`JEITO_BLOCOS_ALEM_DA_NAVE`). Toda etapa do curso cabe nela.
 */
export function paletaDoJeito(): string[] {
  const nave = JSON.parse(
    readFileSync(
      resolve(PASTA_CURSOS, 'construtor/prototipos-base/2d/nave-2d-completo.szproject.json'),
      'utf8',
    ),
  ) as { blocksState: unknown }
  const paleta = new Set([...TIPOS(nave.blocksState), ...JEITO_BLOCOS_ALEM_DA_NAVE])
  for (const etapa of JEITO_ETAPAS)
    for (const tipo of TIPOS(projetoJeito(etapa).blocksState))
      if (!paleta.has(tipo)) throw Error(`A etapa ${etapa} usa ${tipo}, fora da paleta do curso`)
  return [...paleta].sort()
}

/** As chaves antigas (congeladas) de uma aula. */
function chavesAntigas(slug: string): string[] {
  const legado = JSON.parse(
    readFileSync(resolve(import.meta.dirname, 'meu-jeito-legado.json'), 'utf8'),
  ) as { aulas: Record<string, { blocos: string[]; retiradas: string[] }> }
  const aula = legado.aulas[slug]
  if (!aula) throw Error(`Aula sem chaves congeladas: ${slug}`)
  return [...new Set([...aula.blocos, ...aula.retiradas])]
}

/** O id de um exemplo do Estúdio: fixo por aula e etapa (um exemplo guardado é imutável). */
const idDoExemplo = (aula: JeitoNumero, etapa: JeitoEtapa) =>
  `3e17e1a0-0000-4000-80${String(aula).padStart(2, '0')}-${String(JEITO_ETAPAS.indexOf(etapa) + 1).padStart(12, '0')}`

const ehEstudio = (t: JeitoTrecho) => t.kind === 'build' || t.kind === 'delivery'
const ehPinta = (t: JeitoTrecho) => t.kind === 'desenho' || t.kind === 'entrega-desenho'

/** O bloco de Pinta de uma aula (2 a 5). */
function blocoDoDesenho(n: JeitoNumero) {
  const nave = n === 2 || n === 3
  return {
    kind: 'pinta',
    purpose: 'submission',
    initialAsset: nave ? desenhoInicialDaNave() : desenhoInicialDaPedra(),
    allowTools: nave ? FERRAMENTAS_DA_NAVE : FERRAMENTAS_DA_PEDRA,
    chain: nave ? CADEIA_DA_NAVE : CADEIA_DA_PEDRA,
    ...(n === 3 ? { artSlot: { name: VAGA_NAVE, replaces: 'nave-falcao-azul' } } : {}),
    ...(n === 5 ? { artSlot: { name: VAGA_PEDRA, replaces: 'asteroide-rocha-lunar' } } : {}),
  }
}

/** O bloco de Estúdio de uma aula (1, 6, 7 e 8), com os exemplos de cada parte. */
function blocoDoProjeto(aula: JeitoAula, paleta: string[]) {
  const n = aula.numero as JeitoAulaEstudio
  const { inicio } = JEITO_AULAS_ESTUDIO[n]
  const inicial = projetoInicialJeito(n)
  const projeto = (p: ProjetoJeito, nome: string) => {
    if (!isStudioAuthoringProject(p)) throw Error(`Projeto inválido: ${aula.slug}/${nome}`)
    return p
  }
  const examples: StudioProjectExamples['examples'] = {
    [idDoExemplo(aula.numero, inicio)]: projeto(inicial, inicio),
  }
  const sections: StudioProjectExamples['sections'] = {}
  let anterior: JeitoEtapa = inicio
  for (const t of aula.trechos.filter(ehEstudio)) {
    if (!t.etapa) throw Error(`${aula.slug}/${t.key}: montagem sem etapa`)
    examples[idDoExemplo(aula.numero, t.etapa)] = projeto(projetoJeito(t.etapa), t.etapa)
    sections[t.key] = {
      entryExampleId: idDoExemplo(aula.numero, anterior),
      solutionExampleId: idDoExemplo(aula.numero, t.etapa),
    }
    anterior = t.etapa
  }
  const vagas =
    n === 6
      ? [{ name: VAGA_NAVE, mode: 'add' }]
      : n === 7 || n === 8
        ? [
            { name: VAGA_NAVE, mode: 'add' },
            { name: VAGA_PEDRA, mode: 'add' },
          ]
        : []
  return {
    kind: 'studio',
    purpose: 'submission',
    chain: MEU_JEITO_CADEIA_ESTUDIO,
    level: 'iniciante-2d',
    allowedModes: ['blocks'],
    allowLevelReveal: false,
    allowBlocks: paleta,
    initialProject: inicial,
    ...(vagas.length ? { artSlots: vagas } : {}),
    projectExamples: { version: 1, examples, sections },
  }
}

/** As intenções de cada parte (depois da entrega, só fechamentos). */
function intencao(t: JeitoTrecho, entregue: boolean): string {
  if (entregue && !['quiz', 'fecho'].includes(t.kind))
    throw Error(`${t.key}: depois da entrega só vêm fechamentos`)
  switch (t.kind) {
    case 'intro':
      return 'explanation'
    case 'material':
      return 'material'
    case 'experience':
      return 'exploration'
    case 'build':
    case 'desenho':
      return 'application'
    case 'delivery':
    case 'entrega-desenho':
      return 'delivery'
    default:
      if (!entregue) throw Error(`${t.key}: o quiz e o fecho vêm depois da entrega`)
      return 'closing'
  }
}

/** O manifesto de uma aula (sem gravar nada). */
export function manifestoDoJeito(aula: JeitoAula, paleta = paletaDoJeito()) {
  const n = aula.numero
  const arquivo = ARQUIVO_DA_AULA(aula.slug)
  const roteiro = `${arquivo}.roteiro.md`
  const ferramenta = aula.ferramenta === 'estudio' ? 'projeto' : 'desenho'
  if (aula.ferramenta === 'estudio') {
    const secoes = aula.trechos.filter(ehEstudio).map((t) => [t.key, t.etapa])
    const esperado = Object.entries(JEITO_SECOES[n as JeitoAulaEstudio])
    if (JSON.stringify(secoes) !== JSON.stringify(esperado))
      throw Error(`${aula.slug}: as montagens não batem com JEITO_SECOES`)
    const envio = aula.trechos.find((t) => t.kind === 'delivery')?.key
    if (envio !== JEITO_ENVIOS[n as JeitoAulaEstudio])
      throw Error(`${aula.slug}: o envio não é ${JEITO_ENVIOS[n as JeitoAulaEstudio]}`)
  } else if (aula.trechos.some(ehEstudio)) throw Error(`${aula.slug}: aula de Pinta com Estúdio`)
  if (
    aula.trechos.filter((t) => t.kind === 'delivery' || t.kind === 'entrega-desenho').length !== 1
  )
    throw Error(`${aula.slug}: uma entrega por aula`)

  const sections: LearningManifest['sections'] = []
  const blocks: LearningManifest['blocks'] = []
  let entregue = false
  for (const t of aula.trechos) {
    // Os tipos que o caderno destaca precisam existir na paleta da aula.
    for (const type of t.blockTypes ?? [])
      if (!paleta.includes(type)) throw Error(`${aula.slug}/${t.key}: bloco ${type} fora da paleta`)
    const keys: string[] = []
    const required: string[] = []
    if (t.kind !== 'quiz') {
      const video = chaveDoVideo(t.key)
      keys.push(video)
      required.push(video)
      blocks.push({
        key: video,
        plannedVideo: videoPlanejado(t.title, roteiro, falaDoJeito(t, n - 1)),
      })
    }
    keys.push(`ponte-${t.key}`)
    blocks.push({
      key: `ponte-${t.key}`,
      content: { kind: 'dialogue', pose: 'speaking', text: t.ponte },
    })
    if (t.kind === 'intro') {
      keys.push('jogo-pronto')
      required.push('jogo-pronto')
      blocks.push({
        key: 'jogo-pronto',
        content: {
          kind: 'interactive',
          title: 'Jogue a versão pronta',
          required: true,
          instructions:
            'Clique no jogo e aperte Enter. As setas movem a nave e o Espaço dispara. Repare na nave e nas pedras desenhadas. Você pode seguir sem terminar.',
          hints: [],
          activity: {
            type: 'project-play',
            project: projetoJeito('final'),
            stage: { width: 800, height: 480 },
            completion: 'participation',
            targets: [],
          },
        },
      })
    }
    if (t.kind === 'material') keys.push('materiais')
    if (t.kind === 'experience') {
      keys.push('experiencia')
      required.push('experiencia')
      blocks.push({ key: 'experiencia', content: blocoDaExperiencia(n) as never })
    }
    if (t.kind === 'quiz') {
      keys.push('quiz')
      required.push('quiz')
      blocks.push({ key: 'quiz', content: structuredClone(JEITO_QUIZZES[n]) as never })
    }
    const naFerramenta = ehEstudio(t) || ehPinta(t)
    if (naFerramenta && (ehEstudio(t) ? 'projeto' : 'desenho') !== ferramenta)
      throw Error(`${aula.slug}/${t.key}: ferramenta errada para a aula`)
    const entrega = t.kind === 'delivery' || t.kind === 'entrega-desenho'
    if (entrega) {
      keys.push(ferramenta)
      required.push(ferramenta)
    }
    sections.push({
      key: t.key,
      title: t.title,
      intent: intencao(t, entregue) as never,
      objective: t.objetivo ?? `${t.title}.`,
      blockKeys: keys,
      workspaceKey: naFerramenta ? ferramenta : null,
      externalTool: null,
      pendingMedia: [],
      completion: {
        version: 1,
        blockIds: required,
        ...(ehEstudio(t)
          ? {
              projectChecks: jeitoChecks(
                n as JeitoAulaEstudio,
                t.key as Parameters<typeof jeitoChecks>[1],
              ),
            }
          : {}),
        ...(entrega ? { submissionUpToDate: true as const } : {}),
      },
    })
    if (entrega) entregue = true
  }
  blocks.push(
    aula.ferramenta === 'estudio'
      ? { key: 'projeto', content: blocoDoProjeto(aula, paleta) as never }
      : { key: 'desenho', content: blocoDoDesenho(n) as never },
  )
  if (aula.trechos.some((t) => t.kind === 'material'))
    blocks.push({
      key: 'materiais',
      content: {
        kind: 'materials',
        title: `Passo a passo do projeto: ${MEU_JEITO_NOME}`,
        bookPreview: true,
        // O livro do Passo a passo (o PDF anexado) e os links de ajuda, sem texto para ler
        // (materiais-sem-texto.ts): o Estúdio e as três ajudas do Pinta que o curso usa.
        items: [
          ...itensDosMateriais(),
          ...[
            ['pinta-ferramentas', 'Como usar as primeiras ferramentas do Pinta'],
            ['pinta-animar-um-personagem', 'Como animar um personagem no Pinta'],
            ['pinta-desenhar-no-vetor', 'Como desenhar no Vetor do Pinta'],
          ].map(([slug, label]) => ({ id: slug, kind: 'link', label, url: `/como-fazer/${slug}` })),
        ],
      },
    })
  const novas = new Set(blocks.map((b) => b.key))
  const retirar = chavesAntigas(aula.slug).filter((k) => !novas.has(k))
  if (retirar.length > 200) throw Error(`${aula.slug}: mais de 200 chaves a retirar`)
  return {
    version: 5 as const,
    retireBlockKeys: retirar,
    courseSlug: MEU_JEITO_CURSO,
    lessonSlug: aula.slug,
    title: aula.title,
    blocks,
    sections,
  }
}

// ---------------------------------------------------------------------------------------------
// As cenas novas: registradas na plataforma ou ainda pendentes
// ---------------------------------------------------------------------------------------------

/** Uma previsão com essa cena passa no `isManifestQuiz` do core? */
const previsaoConhecida = (cena: string) =>
  isManifestQuiz({
    kind: 'quiz',
    passingScore: 100,
    questions: [
      {
        id: 'a',
        predictionScene: cena,
        prompt: 'x',
        choices: [
          { id: 'a', label: 'a' },
          { id: 'b', label: 'b' },
        ],
        correctChoiceIds: ['a'],
      },
    ],
  })

/** As cenas e as metas que a plataforma ainda não tem (vazio = tudo registrado). */
export function cenasPendentes(): string[] {
  const faltam: string[] = []
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const e = JEITO_EXPERIENCIAS[n]
    if (!(SCENE_IDS as readonly string[]).includes(e.cena)) {
      faltam.push(e.cena)
      continue
    }
    const metas = sceneGoalIds(e.cena as SceneId)
    for (const m of e.metas) if (!metas.includes(m)) faltam.push(`${e.cena}#${m}`)
  }
  for (const cena of JEITO_CENAS_DE_PREVISAO) if (!previsaoConhecida(cena)) faltam.push(cena)
  return faltam
}

/** A cena conhecida que empresta o catálogo na validação provisória (exploração livre, 5 metas). */
const CENA_SUBSTITUTA: SceneId = 'frames'
const PREVISAO_SUBSTITUTA = 'arma-trancada'

/**
 * O manifesto com as cenas `jeito-*` pendentes trocadas por cenas conhecidas, só para chamar o
 * validador do core: cada meta vira a meta da mesma posição na cena substituta (o `goalCopy`
 * acompanha), e cada previsão pendente vira uma previsão conhecida. O resto fica igual.
 */
export function comCenasConhecidas<M extends { blocks: LearningManifest['blocks'] }>(m: M): M {
  const copia = structuredClone(m)
  const metasSubstitutas = sceneGoalIds(CENA_SUBSTITUTA)
  type Experiencia = {
    kind: 'interactive'
    activity: {
      type: string
      scene: string
      setup: { goals: string[]; goalCopy: Record<string, unknown> }
    }
  }
  type Quiz = { kind: 'quiz'; questions: { predictionScene?: string }[] }
  for (const b of copia.blocks) {
    if (!('content' in b)) continue
    const c = b.content as unknown as Experiencia | Quiz | { kind: string }
    if (c.kind === 'interactive' && (c as Experiencia).activity?.type === 'experimentation') {
      const a = (c as Experiencia).activity
      if ((SCENE_IDS as readonly string[]).includes(a.scene)) continue
      const metas = a.setup.goals
      if (metas.length > metasSubstitutas.length)
        throw Error(`${a.scene}: metas demais para a cena substituta`)
      const troca = new Map(metas.map((meta, i) => [meta, metasSubstitutas[i] as string]))
      a.scene = CENA_SUBSTITUTA
      a.setup.goals = metas.map((meta) => troca.get(meta) as string)
      a.setup.goalCopy = Object.fromEntries(
        Object.entries(a.setup.goalCopy).map(([meta, texto]) => [troca.get(meta), texto]),
      )
    }
    if (c.kind === 'quiz')
      for (const q of (c as Quiz).questions)
        if (q.predictionScene && !previsaoConhecida(q.predictionScene))
          q.predictionScene = PREVISAO_SUBSTITUTA
  }
  return copia
}

/**
 * A régua de cada manifesto. Com `cenasPendentes`, valida a cópia com as cenas conhecidas (e exige
 * que a plataforma ainda NÃO aceite o manifesto de verdade só por causa das cenas).
 */
export function validarManifestoDoJeito(
  m: ReturnType<typeof manifestoDoJeito>,
  opcoes: { cenasPendentes?: boolean } = {},
): void {
  const alvo = opcoes.cenasPendentes ? comCenasConhecidas(m) : m
  if (!isLearningManifest(alvo)) throw Error(`Manifesto inválido: ${m.lessonSlug}`)
  if (
    learningImportBodyBytes(
      alvo,
      'preserve',
      'a'.repeat(64),
      '00000000-0000-4000-8000-000000000000',
    ) > LEARNING_IMPORT_BODY_MAX_BYTES
  )
    throw Error(`${m.lessonSlug}: importação acima de 2 MiB`)
  if (new Set(m.retireBlockKeys).size !== m.retireBlockKeys.length)
    throw Error(`${m.lessonSlug}: chave retirada repetida`)
}

// ---------------------------------------------------------------------------------------------
// Roteiro, resumo, caderno e organização do curso
// ---------------------------------------------------------------------------------------------

/** O roteiro de produção de uma aula (com os recados da página sincronizados). */
export function roteiroDoJeito(aula: JeitoAula, manifesto: ReturnType<typeof manifestoDoJeito>) {
  const avatar = avatarDaAula(aula.numero - 1)
  const pinta = aula.ferramenta === 'pinta'
  let script = `# Roteiro de produção · ${aula.title}\n\nA professora grava toda a fala principal. Copie o arquivo .elevenlabs.txt para gerar a voz integral. Na montagem kids, ${avatar} substitui somente as frases das tabelas de substituição, com a voz do arquivo .${avatar === 'Dedé' ? 'dede' : 'debinha'}.elevenlabs.txt e sem voz sobreposta; o adulto usa o master integral. ${
    pinta
      ? 'O palco não desenha no Pinta: as partes do Pinta são gravadas à mão, com o Na tela em prosa (as deixas da fala e o que a mão faz); a abertura e a experiência seguem os verbos do palco.'
      : 'Montagem guiada completa no vídeo, um gesto por vez, com o destino à vista antes da peça.'
  } Gravação e publicação desta revisão ainda não confirmadas.\n\n**Antes de gravar:** use um perfil de ensaio sem envio nesta aula. ${
    aula.numero === 3 || aula.numero === 5
      ? 'Grave com o desenho da aula anterior já enviado (a cadeia do Pinta abre com ele). '
      : ''
  }${
    aula.numero >= 6
      ? 'Envie de verdade os desenhos das Aulas 3 e 5 antes de gravar: é o envio que põe minha-nave e minha-pedra nos materiais do jogo. '
      : ''
  }Não preencha Recado no envio. Mostre ${pinta ? 'Desenho enviado!' : 'Objetivo cumprido! e Projeto enviado!'} só quando esses estados aparecerem de verdade.\n\n`
  for (const [i, t] of aula.trechos.entries())
    script +=
      t.kind === 'quiz'
        ? `## Parte ${i + 1}. ${t.title}\n\nQuiz sem vídeo: escolha, cena da previsão, explicação e nova tentativa. Resposta corrigida pelo servidor.\n\n`
        : `## Parte ${i + 1}. ${t.title}\n\n${renderizarClipe(falaDoJeito(t, aula.numero - 1), t.screen)}\n${
            t.kind === 'experience'
              ? '**Falas dentro da experiência:** exportadas em `zappy-etapas.json`. A orientação sugere comparações pelo estado observado; os controles permanecem livres.\n\n'
              : ''
          }`
  return sincronizarRecadosNaPagina(script, manifesto)
}

/** O resumo de uma aula (`meu-jeito-aula-0N.md`). */
function resumoDaAula(aula: JeitoAula, m: ReturnType<typeof manifestoDoJeito>) {
  const roteiro = `${ARQUIVO_DA_AULA(aula.slug)}.roteiro.md`
  const ferramenta =
    aula.ferramenta === 'estudio'
      ? 'Estúdio (bloco `projeto`, cadeia `o-jogo-do-meu-jeito`)'
      : `Pinta (bloco \`desenho\`, cadeia \`${aula.numero <= 3 ? CADEIA_DA_NAVE : CADEIA_DA_PEDRA}\`)`
  return `# ${aula.title}\n\nExtra do Construtor · ${MEU_JEITO_NOME} · Aula ${aula.numero} de 8 · ${ferramenta}. Uma entrega, e o quiz depois dela. Ajuda livre no Passo a passo do projeto; sem certificado nem publicação obrigatória.\n\n${m.sections
    .map(
      (s, i) =>
        `## Parte ${i + 1}. ${s.title}\n\n${s.objective}\n\n- Intenção: ${s.intent}.\n- Blocos: ${s.blockKeys.join(', ')}.\n- Espaço de trabalho: ${s.workspaceKey ?? 'não'}.\n- Conclusão: ${s.completion?.blockIds.join(', ') || 'avanço livre'}${s.completion?.submissionUpToDate ? '; envio atualizado' : ''}.\n\n${s.completion?.projectChecks?.map((c: { label: string }) => `- ${c.label}`).join('\n') ?? ''}`,
    )
    .join(
      '\n\n',
    )}\n\nNa edição kids, ${avatarDaAula(aula.numero - 1)} diz as frases das tabelas de substituição do roteiro.\n\n[Fala integral](${roteiro}) · [Passo a passo](passo-a-passo.md).\n`
}

/** O Passo a passo do projeto em texto (a base do caderno). */
export function passoAPassoDoJeito(aulas: JeitoAula[]): string {
  const parte = (t: JeitoTrecho) =>
    `### ${t.title}\n\n**O que fazer:** ${t.objective ?? t.ponte}\n\n${(t.steps ?? []).map((s, i) => `${i + 1}. ${s}`).join('\n')}${t.ferramentas?.length ? `\n\n**Ferramentas do Pinta:** ${t.ferramentas.join(', ')}.` : ''}${t.tests?.length ? `\n\n**Teste:**\n\n${t.tests.map((x) => `- ${x}`).join('\n')}` : ''}`
  return `# Passo a passo do projeto: ${MEU_JEITO_NOME}\n\nExtra do Construtor. Em oito aulas, a Nave Contra Asteroides fica do seu jeito: você desenha a nave e a pedra no Pinta, dentro da aula, e leva os desenhos para o jogo no Estúdio. A aparência muda; as regras continuam as mesmas. Você pode consultar quantas vezes quiser.\n\n${aulas
    .map((a) => {
      const e = JEITO_EXPERIENCIAS[a.numero]
      const copia = goalCopyDaExperiencia(a.numero)
      return `## Aula ${a.numero}. ${a.title}\n\n### A experiência: ${e.titulo}\n\n**A ideia:** ${e.ideia}\n\n**O que investigar:**\n\n${e.metas.map((m) => `- ${copia[m]?.label}`).join('\n')}\n\n${a.trechos
        .filter((t) => ehEstudio(t) || ehPinta(t) || t.kind === 'fecho')
        .map(parte)
        .join('\n\n')}`
    })
    .join(
      '\n\n',
    )}\n\n## Entregas\n\nNas Aulas 2 a 5, a última parte de desenho envia o desenho: clique em Reduzir, em Enviar meu desenho e confirme em Enviar. Os envios das Aulas 3 e 5 levam a nave e a pedra para o jogo, com os nomes minha-nave e minha-pedra. Nas Aulas 1, 6, 7 e 8, a última montagem envia o projeto: clique em Verificar projeto, corrija o que faltar e, quando aparecer Objetivo cumprido!, clique em Enviar meu projeto e confirme em Enviar. Depois de cada envio vem o quiz da aula: escolha uma resposta, veja a cena e a explicação e, quando terminar, clique em Concluir aula. Na Aula 8, o quiz termina na Próxima parte: o compartilhar, opcional, vem antes do Concluir aula.\n`
}

/** Título, descrições, módulos e aulas, para o cadastro (`modulos.md`). */
export function modulosDoJeito(aulas: JeitoAula[]): string {
  const modulos = [
    {
      titulo: 'Seu jogo e sua nave',
      resumo:
        'Troque a aparência do jogo sem mexer nas regras, desenhe a sua nave em pixel art e faça o motor pulsar.',
      aulas: aulas.slice(0, 3),
    },
    {
      titulo: 'Suas pedras em movimento',
      resumo: 'Desenhe a pedra com formas e curvas, ponha as chamas atrás e anime as crateras.',
      aulas: aulas.slice(3, 5),
    },
    {
      titulo: 'Sua arte entra no jogo',
      resumo:
        'Leve a nave e as pedras desenhadas para o jogo, animadas e com as caixas de sempre, teste a partida inteira e, se quiser, compartilhe.',
      aulas: aulas.slice(5),
    },
  ]
  return `# ${MEU_JEITO_NOME}\n\n**Título do curso:** ${MEU_JEITO_NOME}\n\n**Descrição curta:** Desenhe a sua nave e as suas pedras no Pinta e coloque os desenhos, animados, no seu jogo.\n\n**Descrição longa:** Um extra do posto Construtor. O jogo é a Nave Contra Asteroides que você montou na trilha, levado de aula em aula. Você troca o cenário e o título, desenha a nave em pixel art e a pedra em vetor no Pinta, aqui mesmo na aula, anima os dois com quadros e leva os desenhos para o jogo no Estúdio, com as mesmas caixas de colisão: a aparência fica do seu jeito, e as regras continuam as mesmas. No fim, você testa a partida inteira e, se quiser, publica no Mural. Este curso não concede certificado.\n\n${modulos
    .map(
      (mod, i) =>
        `## Módulo ${i + 1} · ${mod.titulo}\n\n**Resumo:** ${mod.resumo}\n\n${mod.aulas
          .map(
            (a) =>
              `### Aula ${a.numero}. ${a.title}\n\nIdentificador: ${a.slug}. Ferramenta: ${a.ferramenta === 'estudio' ? 'Estúdio' : 'Pinta'}.\n\n${a.trechos.map((t, n) => `${n + 1}. ${t.title}.`).join('\n')}\n\n[Manifesto](${ARQUIVO_DA_AULA(a.slug)}.manifesto.json) · [Roteiro](${ARQUIVO_DA_AULA(a.slug)}.roteiro.md).`,
          )
          .join('\n\n')}`,
    )
    .join(
      '\n\n',
    )}\n\nUma entrega por aula e o quiz depois dela. As vagas de arte: \`${VAGA_NAVE}\` (preenchida pela Aula 3, no lugar de \`nave-falcao-azul\`) e \`${VAGA_PEDRA}\` (pela Aula 5, no lugar de \`asteroide-rocha-lunar\`); o Estúdio das Aulas 6 a 8 as importa em modo \`add\`. Extra opcional: não conta para subir de posto. Sem certificado nem publicação obrigatória.\n\nExtra do posto Construtor (\`${MEU_JEITO_CURSO}\`, adulto pelo mesmo slug em COMMON_COURSE_SLUGS). Preservar o ID do curso e das aulas \`aula-01\` a \`aula-08\`: a importação retira as chaves antigas (\`retireBlockKeys\`). Publicar em ordem, da Aula 1 à 8 (a vaga precisa do desenho publicado antes do jogo que a importa).\n`
}

function readmeDoJeito(aulas: JeitoAula[]): string {
  return `# ${MEU_JEITO_NOME}\n\nExtra do posto Construtor(a), em oito aulas, reescrito em 29/11/2026 no padrão dos Poderes: tudo dentro da aula, com blocos de Pinta para desenhar e um bloco de Estúdio para o jogo. O jogo é a Nave Contra Asteroides pronta da trilha, levada de aula em aula (cadeia \`${MEU_JEITO_CADEIA_ESTUDIO}\`). Autoria local; mídia, importação e publicação pendentes.\n\n| Material | Arquivo |\n| --- | --- |\n| Título, descrições, módulos e aulas | [Módulos](modulos.md) |\n| Passo a passo do projeto (texto do caderno) | [Passo a passo](passo-a-passo.md) |\n| Passo a passo do projeto (caderno visual, anexado na Aula 1) | [PDF](passo-a-passo-do-projeto.pdf) |\n| Paleta do Estúdio | [blocos.json](blocos.json) |\n| Falas do Zappy nas experiências | [zappy-etapas.json](zappy-etapas.json) |\n| Jogo inicial e jogo final, para importar no Estúdio | [Início](meu-jeito-inicio.szproject.json) · [Final](meu-jeito.szproject.json) |\n\n| Aula | Ferramenta | Conteúdo | Roteiro | Manifesto | Fala ElevenLabs |\n| --- | --- | --- | --- | --- | --- |\n${aulas
    .map((a) => {
      const f = ARQUIVO_DA_AULA(a.slug)
      return `| ${a.numero}. ${a.title} | ${a.ferramenta === 'estudio' ? 'Estúdio' : 'Pinta'} | [Abrir](${f}.md) | [Abrir](${f}.roteiro.md) | [JSON](${f}.manifesto.json) | [TXT](${f}.elevenlabs.txt) |`
    })
    .join(
      '\n',
    )}\n\n## O curso\n\n- **Aula 1:** cenário e título trocados (a aparência muda, as regras ficam).\n- **Aulas 2 e 3** (Pinta, pixel 32, cadeia \`${CADEIA_DA_NAVE}\`): a nave com o espelho, o balde e a luz; o fogo do motor em dois quadros, na animação \`${ANIMACAO_NAVE}\`. A Aula 3 preenche a vaga \`${VAGA_NAVE}\`.\n- **Aulas 4 e 5** (Pinta, vetor 64, cadeia \`${CADEIA_DA_PEDRA}\`): a pedra com a Caneta e as curvas; as chamas atrás (Camadas) e as crateras em dois quadros, na animação \`${ANIMACAO_PEDRA}\`. A Aula 5 preenche a vaga \`${VAGA_PEDRA}\`.\n- **Aula 6:** a imagem da nave, a folha de quadros de 32 por 32 e a animação; a caixa de 75% fica.\n- **Aula 7:** a folha da pedra de 64 por 64, a pedra com nome e imagem, a animação ao nascer e a caixa de 100%.\n- **Aula 8:** a descrição do jogo, a partida inteira (com as regressões completas) e o compartilhar opcional.\n\nCada aula tem a abertura com o jogo pronto, uma experiência com cena nova (exploração livre com o Zappy), as montagens, uma entrega e o quiz de previsão (três perguntas com cena e uma sem). Debinha nas aulas ímpares, Dedé nas pares.\n\n## Gravação\n\nO palco não desenha no Pinta: as partes do Pinta são gravadas à mão, com o Na tela em prosa. Escrever no campo vazio do nome (Aula 7, \`pedra\` depois de chamado) e jogar até um resultado (Aula 8) também vão em captura manual. Envie de verdade os desenhos das Aulas 3 e 5 antes de gravar as Aulas 6 a 8.\n\n## Regerar\n\n\`\`\`sh\nbun docs/aulas-interativas-tecnico/qa/gerar-meu-jeito.ts\nbun test docs/aulas-interativas-tecnico/qa/meu-jeito.test.ts docs/aulas-interativas-tecnico/qa/meu-jeito-projeto.test.ts\nSZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/qa/meu-jeito-objetivos-navegador.ts\n\`\`\`\n\n## Importar e publicar\n\n⚠️ **Antes de importar:** o members, o Kids e o Admin precisam estar com as oito cenas de experiência e as 24 cenas de previsão \`jeito-*\` no ar.\n\nImportar cada manifesto na sua aula (\`aula-01\` a \`aula-08\`), no modo preservar, e publicar em ordem, da 1 à 8: a conferência das vagas de arte lê as aulas publicadas, e publicar a Aula 6 antes da 3 é recusado. Quem estava no meio do curso antigo perde as entregas da galeria como requisito (avisar). Anexar o PDF do caderno na Parte 2 da Aula 1.\n`
}

// ---------------------------------------------------------------------------------------------
// A gravação
// ---------------------------------------------------------------------------------------------

export interface OpcoesDoJeito {
  /** A pasta de saída (padrão: a pasta do curso). */
  saida?: string
  /** Valida com as cenas conhecidas no lugar das `jeito-*` que a plataforma ainda não tem. */
  cenasPendentes?: boolean
  /** Não organiza os projetos (o organizador grava só dentro da árvore dos cursos). */
  semOrganizar?: boolean
}

/** Os arquivos do curso antigo que a geração nova substitui. */
const ARQUIVOS_ANTIGOS = ['projeto-final.szproject.json']

export async function gerarMeuJeito(opcoes: OpcoesDoJeito = {}) {
  const dir = resolve(opcoes.saida ?? PASTA_MEU_JEITO)
  const dentro = relative(PASTA_CURSOS, dir)
  const naArvore = !isAbsolute(dentro) && !dentro.startsWith('..')
  const pendentes = cenasPendentes()
  if (pendentes.length && !opcoes.cenasPendentes)
    throw Error(
      `A plataforma ainda não tem as cenas: ${pendentes.join(', ')}. Use --saida <pasta> --cenas-pendentes.`,
    )
  if (pendentes.length && dir === PASTA_MEU_JEITO)
    throw Error('Com cenas pendentes, a pasta do curso não é gravada: use --saida <pasta>.')
  const provisorio = pendentes.length > 0
  mkdirSync(dir, { recursive: true })
  const gravar = (nome: string, texto: string) => {
    const caminho = resolve(dir, nome)
    if (naArvore) return gravarArquivo(caminho, texto)
    mkdirSync(dirname(caminho), { recursive: true })
    writeFileSync(caminho, texto)
  }
  // No formato da CI (biome ci); o JSON acima do files.maxSize do Biome (2 MiB) sai do stringify.
  const write = (nome: string, v: string | object) => {
    if (typeof v === 'string') return gravar(nome, v)
    const puro = `${JSON.stringify(v, null, 2)}\n`
    gravar(nome, Buffer.byteLength(puro) > 2_097_152 ? puro : formatarJson(v))
  }

  const aulas = jeitoAulas()
  const paleta = paletaDoJeito()
  const experiencias: Record<string, { id: string; text: string }[]> = {}
  for (const aula of aulas) {
    const m = manifestoDoJeito(aula, paleta)
    validarManifestoDoJeito(m, { cenasPendentes: provisorio })
    const arquivo = ARQUIVO_DA_AULA(aula.slug)
    write(`${arquivo}.manifesto.json`, m)
    const script = roteiroDoJeito(aula, m)
    write(`${arquivo}.roteiro.md`, script)
    const vozes = derivadosDeVoz(extrairPartesElevenLabs(script))
    for (const [ext, texto] of vozes) write(`${arquivo}${ext}`, texto)
    // A personagem da aula muda com a ordem (Debinha nas ímpares, Dedé nas pares): a voz da
    // outra, de uma geração antiga, sai.
    for (const ext of ['.debinha.elevenlabs.txt', '.dede.elevenlabs.txt'])
      if (!vozes.has(ext) && existsSync(resolve(dir, `${arquivo}${ext}`)))
        rmSync(resolve(dir, `${arquivo}${ext}`))
    write(`${arquivo}.md`, resumoDaAula(aula, m))
    const exp = blocoDaExperiencia(aula.numero)
    const falas = provisorio
      ? []
      : discoverySpeechSteps(exp.activity.scene as SceneId, exp.activity.setup as never)
    if (!provisorio && !falas.length) throw Error(`${exp.activity.scene}: sem falas do Zappy`)
    experiencias[`${aula.slug}/experiencia`] = falas
  }
  write('passo-a-passo.md', passoAPassoDoJeito(aulas))
  write('modulos.md', modulosDoJeito(aulas))
  write('README.md', readmeDoJeito(aulas))
  // A paleta das partes de Estúdio, no formato dos Poderes (por dimensão).
  write('blocos.json', { '2d': paleta })
  // As falas do Zappy dentro de cada experiência, para a gravação e a auditoria.
  write('zappy-etapas.json', {
    version: 1,
    ...(provisorio ? { pendente: 'As cenas jeito-* ainda não estão na plataforma.' } : {}),
    experiences: experiencias,
  })
  write('meu-jeito-inicio.szproject.json', projetoInicialJeito(1))
  write('meu-jeito.szproject.json', projetoJeito('final'))
  for (const antigo of ARQUIVOS_ANTIGOS)
    if (existsSync(resolve(dir, antigo))) rmSync(resolve(dir, antigo))
  // Os projetos dos manifestos já organizados, como o "Organizar blocos" do Estúdio.
  if (naArvore && !opcoes.semOrganizar) organizarManifestos([dir])
  console.log(
    `${MEU_JEITO_NOME}: oito aulas, roteiros, vozes, Passo a passo, paleta e dois projetos em ${dir}${provisorio ? ` (validação provisória; cenas pendentes: ${pendentes.length})` : ''}.`,
  )
  return { dir, provisorio, pendentes }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const i = args.indexOf('--saida')
  await gerarMeuJeito({
    ...(i >= 0 && args[i + 1] ? { saida: args[i + 1] } : {}),
    cenasPendentes: args.includes('--cenas-pendentes'),
    semOrganizar: args.includes('--sem-organizar'),
  })
}

export { JEITO_CENAS_DE_EXPERIENCIA, JEITO_CENAS_DE_PREVISAO }
