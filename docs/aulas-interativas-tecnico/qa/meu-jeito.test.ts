/**
 * "O Jogo do Meu Jeito" (reescrito em 29/11/2026): a fonte editorial, os manifestos que o gerador
 * monta e, quando a pasta do curso já foi gerada no formato novo, os arquivos dela. Os projetos e os
 * objetivos têm o teste próprio (`meu-jeito-projeto.test.ts`).
 *
 * Enquanto a plataforma não tem as cenas `jeito-*`, os manifestos são validados com as cenas trocadas
 * por cenas conhecidas (`comCenasConhecidas`), e o teste confere que a única coisa que falta é o
 * catálogo das cenas. Molde: `arma.test.ts` e `meu-desenho.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  isLearningManifest,
  type LearningManifest,
  type LessonSection,
} from '../../../packages/core/src/learning'
import { artSlotCourseIssues } from '../../../packages/core/src/learning/art-slots'
import { remapStudioExampleSections } from '../../../packages/core/src/learning/authoring-manifest-projection'
import { isManifestQuiz } from '../../../packages/core/src/learning/manifest-quiz'
import { sceneGoalIds } from '../../../packages/core/src/learning/scene/catalog'
import { discoverySpeechSteps } from '../../../packages/core/src/learning/scene/discovery-guidance'
import { readManifestStudioProjectExamples } from '../../../packages/core/src/learning/studio-project-examples'
import { agir } from '../../../packages/palco-gravacao/src/lib/verbos'
import { pintaAssetFromWire } from '../../../packages/pinta/src/assets/wire'
import { COPY } from '../../../packages/pinta/src/core/copy'
import { sanitizePintaAsset } from '../../../packages/pinta/src/core/project'
import { PINTA_TOOL_PRESETS } from '../../../packages/pinta/src/core/toolCuration'
import { studioSectionCompletionIssues } from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { GAME_TWO_D_PALETTE } from '../../../packages/studio/src/official-extensions/game-2d/palette'
import {
  ARQUIVO_DO_CONTEUDO,
  conteudoDoCaderno,
  FERRAMENTAS,
} from '../recursos/meu-jeito/montar-caderno'
import { avatarDaAula } from './avatares-video'
import {
  ARQUIVO_DA_AULA,
  cenasPendentes,
  chaveDoVideo,
  comCenasConhecidas,
  jeitoAulas,
  manifestoDoJeito,
  PASTA_MEU_JEITO,
  paletaDoJeito,
  roteiroDoJeito,
  validarManifestoDoJeito,
} from './gerar-meu-jeito'
import { GESTO_NA_TELA } from './gestos-na-tela'
import { ANIMACAO_NAVE, ANIMACAO_PEDRA, VAGA_NAVE, VAGA_PEDRA } from './meu-jeito-arte'
import { FECHO_DA_EXPERIENCIA, type JeitoTrecho } from './meu-jeito-editorial'
import {
  blocoDaExperiencia,
  cenaRegistrada,
  JEITO_CENAS_DE_EXPERIENCIA,
  JEITO_EXPERIENCIAS,
} from './meu-jeito-experiencias'
import { JEITO_CENAS_DE_PREVISAO, JEITO_QUIZZES } from './meu-jeito-quiz'
import { concordanciasErradas, guiasPessoa, PALAVRAS_DA_ESCOLA } from './palavras-da-escola'
import { extrairPartesElevenLabs, semTags } from './roteiro-elevenlabs'

const aulas = jeitoAulas()
const paleta = paletaDoJeito()
const pendentes = cenasPendentes()
const manifestos = aulas.map((a) => manifestoDoJeito(a, paleta))
const validavel = (m: (typeof manifestos)[number]) => (pendentes.length ? comCenasConhecidas(m) : m)

/** Como o validador de roteiros (`validar-roteiros.py`) dobra o texto para achar uma citação. */
const dobrar = (t: string) =>
  ` ${t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\W_]+/g, ' ')
    .trim()} `
/** As citações do Na tela ("No "…"", "Do "…" até o "…""), como o EdiAula as acha. */
function citacoes(tela: string): string[] {
  const semGestos = tela.replace(/\[[^\]\n]*\]/g, ' ')
  const achadas: string[] = []
  for (const m of semGestos.matchAll(/(?:^|[.!?]\s+)(No|Do)\s+"([^"]+)"/g)) {
    achadas.push(m[2] as string)
    if (m[1] === 'Do') {
      const resto = semGestos.slice((m.index ?? 0) + m[0].length)
      const ate = /^[^.]*?até o\s+"([^"]+)"/.exec(resto)
      if (ate) achadas.push(ate[1] as string)
    }
  }
  return achadas
}

/** O manifesto como a aula publicada o enxerga (ids = chaves), para as réguas de publicação. */
function comoAula(m: LearningManifest) {
  const uuid = (n: number) => `00000000-0000-4000-8000-${String(n + 1).padStart(12, '0')}`
  const ids = new Map(m.sections.map((s, i) => [s.key, uuid(i)]))
  const sections = m.sections.map((s) => ({
    ...s,
    id: ids.get(s.key)!,
    blockIds: s.blockKeys,
    workspaceBlockId: s.workspaceKey,
  })) as unknown as LessonSection[]
  const blocks = m.blocks.map((b) => ({
    id: b.key,
    content: !('content' in b)
      ? { kind: 'video' }
      : 'projectExamples' in b.content
        ? {
            ...b.content,
            projectExamples: remapStudioExampleSections(
              (() => {
                const read = readManifestStudioProjectExamples(b.content.projectExamples)
                if (read.kind !== 'valid') throw Error('Exemplos inválidos')
                return read.value
              })(),
              (key) => ids.get(key),
            ),
          }
        : b.content,
  }))
  return { sections, blocks }
}

const bloco = (m: (typeof manifestos)[number], key: string) => {
  const b = m.blocks.find((x) => x.key === key)
  if (!b || !('content' in b)) throw Error(`Bloco ausente: ${key}`)
  return b.content as Record<string, any>
}

/** Todos os textos de um valor, menos os projetos e os ids (o que a criança lê ou a equipe grava). */
function textos(v: unknown, chave = ''): string[] {
  if (typeof v === 'string') return [v]
  if (!v || typeof v !== 'object') return []
  if (['initialProject', 'project', 'projectExamples', 'initialAsset', 'rule'].includes(chave))
    return []
  return Object.entries(v).flatMap(([k, x]) => textos(x, k))
}

describe('O Jogo do Meu Jeito: estrutura das oito aulas', () => {
  test('oito aulas, aula-01 a aula-08, com o Estúdio nas 1, 6, 7 e 8 e o Pinta nas outras', () => {
    expect(aulas.map((a) => a.slug as string)).toEqual(
      Array.from({ length: 8 }, (_, i) => `aula-0${i + 1}`),
    )
    expect(aulas.map((a) => a.ferramenta as string)).toEqual([
      'estudio',
      'pinta',
      'pinta',
      'pinta',
      'pinta',
      'estudio',
      'estudio',
      'estudio',
    ])
  })

  test('as partes de cada aula, na ordem', () => {
    expect(manifestos.map((m) => m.sections.map((s) => s.key))).toEqual([
      ['abertura', 'material', 'experiencia', 'cenario', 'titulo', 'revisao'],
      ['abertura', 'experiencia', 'contorno', 'cores', 'luz', 'envio', 'revisao'],
      ['abertura', 'experiencia', 'primeiro-fogo', 'segundo-quadro', 'ritmo', 'revisao'],
      ['abertura', 'experiencia', 'forma', 'curvas', 'crateras', 'revisao'],
      ['abertura', 'experiencia', 'chama', 'segundo-quadro', 'ritmo', 'revisao'],
      ['abertura', 'experiencia', 'trocar-nave', 'folha-nave', 'animar-nave', 'revisao'],
      [
        'abertura',
        'experiencia',
        'folha-pedra',
        'trocar-pedra',
        'animar-pedra',
        'caixa-pedra',
        'revisao',
      ],
      ['abertura', 'experiencia', 'descricao', 'teste-completo', 'revisao', 'compartilhar'],
    ])
  })

  test.each(
    manifestos.map((m) => [m.lessonSlug, m] as const),
  )('%s: o manifesto passa no validador do core e a importação cabe em 2 MiB', (_, m) => {
    expect(() => validarManifestoDoJeito(m, { cenasPendentes: pendentes.length > 0 })).not.toThrow()
    expect(m.courseSlug).toBe('o-jogo-do-meu-jeito')
  })

  test('o que falta na plataforma são só as cenas novas; a aula com tudo registrado já vale de verdade', () => {
    const nossas = new Set([...JEITO_CENAS_DE_EXPERIENCIA, ...JEITO_CENAS_DE_PREVISAO])
    for (const p of pendentes) expect(nossas.has(p.split('#')[0]!), p).toBe(true)
    for (const [i, m] of manifestos.entries()) {
      const exp = JEITO_EXPERIENCIAS[(i + 1) as 1]
      const daAula = [
        exp.cena,
        ...JEITO_QUIZZES[(i + 1) as 1].questions.flatMap((q) => q.predictionScene ?? []),
      ]
      const falta = pendentes.some((p) => daAula.includes(p.split('#')[0]!))
      expect(isLearningManifest(m), m.lessonSlug).toBe(!falta)
    }
  })

  test.each(
    manifestos.map((m) => [m.lessonSlug, m] as const),
  )('%s: uma entrega com envio em dia, e depois dela só fechamentos', (_, m) => {
    const s = m.sections
    const entrega = s.findIndex((x) => x.intent === 'delivery')
    expect(s.filter((x) => x.intent === 'delivery')).toHaveLength(1)
    expect(s.slice(entrega + 1).every((x) => x.intent === 'closing')).toBe(true)
    expect(s.filter((x) => x.completion?.submissionUpToDate).map((x) => x.key)).toEqual([
      s[entrega]!.key,
    ])
    expect(s.at(-1)?.intent).toBe('closing')
  })

  test.each(
    manifestos.map((m) => [m.lessonSlug, m] as const),
  )('%s: as conclusões passam nas réguas de publicação do core e do Estúdio', (_, m) => {
    const { sections, blocks } = comoAula(validavel(m) as LearningManifest)
    expect(studioSectionCompletionIssues(sections, blocks)).toEqual([])
  })

  test.each(
    manifestos.map((m) => [m.lessonSlug, m] as const),
  )('%s: retireBlockKeys = as chaves antigas congeladas que não voltam', (slug, m) => {
    const legado = JSON.parse(
      readFileSync(resolve(import.meta.dirname, 'meu-jeito-legado.json'), 'utf8'),
    ).aulas[slug] as { blocos: string[]; retiradas: string[] }
    const novas = new Set(m.blocks.map((b) => b.key))
    expect(m.retireBlockKeys).toEqual(
      [...new Set([...legado.blocos, ...legado.retiradas])].filter((k) => !novas.has(k)),
    )
    expect(m.retireBlockKeys.length).toBeLessThanOrEqual(200)
    expect(m.retireBlockKeys.some((k) => novas.has(k))).toBe(false)
  })

  test.each(
    manifestos.map((m) => [m.lessonSlug, m] as const),
  )('%s: os vídeos usam a chave nova, e nenhuma chave de vídeo antiga volta (o videoId seria herdado)', (slug, m) => {
    const legado = JSON.parse(
      readFileSync(resolve(import.meta.dirname, 'meu-jeito-legado.json'), 'utf8'),
    ).aulas[slug] as { blocos: string[]; retiradas: string[] }
    const antigas = new Set([...legado.blocos, ...legado.retiradas])
    const videos = m.blocks.filter((b) => 'plannedVideo' in b).map((b) => b.key)
    expect(videos.length).toBeGreaterThan(0)
    for (const k of videos) {
      expect(k.startsWith('video-v2-'), k).toBe(true)
      expect(antigas.has(k), k).toBe(false)
    }
    // As chaves de vídeo da primeira versão da reescrita (video-<parte>) saem pela importação.
    for (const s of m.sections)
      if (s.blockKeys.includes(`video-v2-${s.key}`))
        expect(m.retireBlockKeys, `${slug}/${s.key}`).toContain(`video-${s.key}`)
  })
})

describe('O Jogo do Meu Jeito: Estúdio, Pinta e vagas de arte', () => {
  test('os blocos de Estúdio: cadeia, nível, paleta, projeto inicial sem a arte e exemplos válidos', () => {
    for (const [i, m] of manifestos.entries()) {
      if (aulas[i]!.ferramenta !== 'estudio') continue
      const studio = bloco(m, 'projeto')
      expect(studio).toMatchObject({
        kind: 'studio',
        purpose: 'submission',
        chain: 'o-jogo-do-meu-jeito',
        level: 'iniciante-2d',
        allowedModes: ['blocks'],
        allowLevelReveal: false,
      })
      expect(studio.allowBlocks).toEqual(paleta)
      for (const t of ['sz_g2d_load_spritesheet', 'sz_g2d_animate_sprite', 'sz_g2d_random_between'])
        expect(studio.allowBlocks).toContain(t)
      expect(readManifestStudioProjectExamples(studio.projectExamples).kind).toBe('valid')
      const nomes = (studio.initialProject.assets as { name: string; source?: string }[]).map(
        (a) => a.name,
      )
      expect(nomes).not.toContain(VAGA_NAVE)
      expect(nomes).not.toContain(VAGA_PEDRA)
      expect(
        (studio.initialProject.assets as { source?: string }[]).some(
          (a) => a.source === 'lesson-art',
        ),
      ).toBe(false)
    }
    expect(bloco(manifestos[0]!, 'projeto').artSlots).toBeUndefined()
    expect(bloco(manifestos[5]!, 'projeto').artSlots).toEqual([{ name: VAGA_NAVE, mode: 'add' }])
    for (const i of [6, 7])
      expect(bloco(manifestos[i]!, 'projeto').artSlots).toEqual([
        { name: VAGA_NAVE, mode: 'add' },
        { name: VAGA_PEDRA, mode: 'add' },
      ])
  })

  test('os blocos de Pinta: nave em pixel 32 e pedra em vetor 64, cadeias, ferramentas reais e as vagas', () => {
    const esperado = {
      2: {
        kind: 'pixel-sprite',
        lado: 32,
        cadeia: 'meu-jeito-nave',
        anim: ANIMACAO_NAVE,
        vaga: undefined,
      },
      3: {
        kind: 'pixel-sprite',
        lado: 32,
        cadeia: 'meu-jeito-nave',
        anim: ANIMACAO_NAVE,
        vaga: { name: VAGA_NAVE, replaces: 'nave-falcao-azul' },
      },
      4: {
        kind: 'vector-sprite',
        lado: 64,
        cadeia: 'meu-jeito-pedra',
        anim: ANIMACAO_PEDRA,
        vaga: undefined,
      },
      5: {
        kind: 'vector-sprite',
        lado: 64,
        cadeia: 'meu-jeito-pedra',
        anim: ANIMACAO_PEDRA,
        vaga: { name: VAGA_PEDRA, replaces: 'asteroide-rocha-lunar' },
      },
    } as const
    const conhecidas = new Set<string>(PINTA_TOOL_PRESETS.livre)
    for (const n of [2, 3, 4, 5] as const) {
      const pinta = bloco(manifestos[n - 1]!, 'desenho')
      const e = esperado[n]
      expect(pinta.purpose).toBe('submission')
      expect(pinta.chain).toBe(e.cadeia)
      expect(pinta.artSlot).toEqual(e.vaga)
      for (const t of pinta.allowTools as string[]) expect(conhecidas.has(t), t).toBe(true)
      const asset = sanitizePintaAsset(pintaAssetFromWire(pinta.initialAsset))
      expect(asset?.kind).toBe(e.kind)
      if (asset?.kind !== 'pixel-sprite' && asset?.kind !== 'vector-sprite') continue
      expect([asset.frameWidth, asset.frameHeight]).toEqual([e.lado, e.lado])
      expect(asset.animations.map((a) => [a.name, a.frames.length])).toEqual([[e.anim, 2]])
    }
    expect(bloco(manifestos[1]!, 'desenho').allowTools).toContain('mirror')
    // "Confira e envie a nave" sobe a nave com o Selecionar e mover (o `select` da caixa do pixel).
    for (const m of [manifestos[1]!, manifestos[2]!])
      expect(bloco(m, 'desenho').allowTools).toContain('select')
  })

  test('a vaga de cada desenho chega ao jogo sem nenhum problema de curso', () => {
    const blocos = manifestos.flatMap((m, aula) =>
      m.blocks.flatMap((b, i): Record<string, unknown>[] => {
        if (!('content' in b)) return []
        const c = b.content as Record<string, any>
        const order = [0, aula, m.sections.findIndex((s) => s.blockKeys.includes(b.key)), i]
        const base = { lessonId: m.lessonSlug, lessonTitle: m.title, blockId: b.key, order }
        if (c.kind === 'pinta' && c.artSlot)
          return [{ ...base, kind: 'pinta' as const, slot: c.artSlot }]
        if (c.kind === 'studio' && c.artSlots)
          return [
            {
              ...base,
              kind: 'studio' as const,
              slots: c.artSlots,
              imageNames: (c.initialProject.assets as { kind: string; name: string }[])
                .filter((a) => a.kind === 'image')
                .map((a) => a.name),
            },
          ]
        return []
      }),
    )
    expect(blocos.map((b) => `${b.lessonId}/${b.kind}`)).toEqual([
      'aula-03/pinta',
      'aula-05/pinta',
      'aula-06/studio',
      'aula-07/studio',
      'aula-08/studio',
    ])
    expect(artSlotCourseIssues(blocos as never)).toEqual([])
  })

  test('as partes de Estúdio citam categorias que existem na paleta do Jogo 2D', () => {
    const caminhos = new Set(
      GAME_TWO_D_PALETTE.flatMap((c) => c.sections.map((s) => `Jogo 2D > ${c.name} > ${s.name}`)),
    )
    for (const a of aulas)
      for (const t of a.trechos)
        for (const [, caminho] of t.screen.matchAll(/\[abrir categoria (Jogo 2D > [^\]]+)\]/g))
          expect(caminhos.has(caminho!), `${a.slug}/${t.key}: ${caminho}`).toBe(true)
  })

  test('o Passo a passo visual é o que a aula monta hoje, com um card para cada ferramenta', () => {
    // Mudou a aula: `bun recursos/meu-jeito/montar-caderno.ts` e regere o PDF (README da pasta).
    expect(JSON.parse(readFileSync(ARQUIVO_DO_CONTEUDO, 'utf8'))).toEqual(
      JSON.parse(JSON.stringify(conteudoDoCaderno())),
    )
    for (const a of aulas)
      for (const t of a.trechos)
        for (const f of t.ferramentas ?? []) expect(FERRAMENTAS[f], `${a.slug}: ${f}`).toBeDefined()
    for (const f of Object.values(FERRAMENTAS))
      if (f.image)
        expect(existsSync(resolve(import.meta.dir, '../recursos/meu-jeito/telas', f.image))).toBe(
          true,
        )
  })

  test('as ferramentas do Pinta que o caderno cita são rótulos reais do Pinta', () => {
    const rotulos = new Set<string>()
    const juntar = (v: unknown) => {
      if (typeof v === 'string') rotulos.add(v.replace(/\s*\(.*\)$/, ''))
      else if (v && typeof v === 'object') Object.values(v).forEach(juntar)
    }
    juntar(COPY)
    for (const a of aulas)
      for (const t of a.trechos)
        for (const f of t.ferramentas ?? [])
          expect(rotulos.has(f), `${a.slug}/${t.key}: ${f}`).toBe(true)
  })
})

describe('O Jogo do Meu Jeito: experiências e quizzes', () => {
  test('oito experiências com as cenas jeito-*, exploração livre, metas com texto e sem a pergunta do fim', () => {
    expect(JEITO_CENAS_DE_EXPERIENCIA).toEqual([
      'jeito-aparencia-regra',
      'jeito-pixel-grade',
      'jeito-quadros',
      'jeito-vetor-formas',
      'jeito-camadas',
      'jeito-folha-quadros',
      'jeito-pedras-animadas',
      'jeito-versao-publicada',
    ])
    for (const [i, m] of manifestos.entries()) {
      const exp = bloco(m, 'experiencia')
      const e = JEITO_EXPERIENCIAS[(i + 1) as 1]
      expect(exp).toMatchObject({ kind: 'interactive', required: true, semPerguntaFinal: true })
      expect(exp.activity).toMatchObject({
        type: 'experimentation',
        scene: e.cena,
        cenario: 'nave',
      })
      expect(exp.activity.setup.freeExploration).toBe(true)
      expect(Object.keys(exp.activity.setup.goalCopy)).toEqual(exp.activity.setup.goals)
      for (const c of Object.values(exp.activity.setup.goalCopy) as {
        label: string
        pedido: string
      }[]) {
        expect(c.label.length).toBeLessThanOrEqual(120)
        expect(c.pedido.length).toBeLessThanOrEqual(240)
      }
      expect(exp.hints).toHaveLength(3)
    }
  })

  test('as cenas que a plataforma já tem: as metas na ordem do catálogo e as falas do Zappy', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const e = JEITO_EXPERIENCIAS[n]
      if (!cenaRegistrada(e.cena)) continue
      const catalogo = sceneGoalIds(e.cena)
      expect(
        e.metas
          .map((m) => catalogo.indexOf(m))
          .every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1]!)),
        e.cena,
      ).toBe(true)
      const setup = blocoDaExperiencia(n).activity.setup
      expect(discoverySpeechSteps(e.cena, setup as never).length, e.cena).toBeGreaterThan(0)
    }
  })

  test('o vídeo da experiência: a ideia, a pergunta, o pedido de previsão novo e o convite, sem tour', () => {
    const TOUR =
      /Olha aqui|\bnesta (?:experiência|atividade)\b|\b(?:este|esta|estes|estas|esse|essa) (?:botão|botões|campo|campos|lista|régua|controle|controles|marca|tabela|deslizante|caixa)\b|\baqui (?:você (?:vê|escolhe|muda)|fica)\b|Repare em (?:duas|três|quatro) coisas/i
    const SEQUENCIA =
      /\bprimeiro\b|\bdepois (?:clique|teste|faça|compare|mude|pegue|toque|tente|encoste|ligue|desligue)\b|Nas duas vezes|\bteste mais\b|\bPor (?:último|fim)\b|\bFaça [^.]* e depois\b/i
    for (const a of aulas) {
      const t = a.trechos.find((x) => x.kind === 'experience')!
      const fala = semTags(t.text)
      expect(fala.endsWith(FECHO_DA_EXPERIENCIA), a.slug).toBe(true)
      expect(fala.slice(0, -FECHO_DA_EXPERIENCIA.length)).toMatch(
        /(?:^|[.!?] )Agora você vai investigar [^.!?]+\. $/,
      )
      expect(fala).toContain('pense na sua resposta e diga em voz alta')
      expect(fala).not.toContain('Isso você vai testar na experiência')
      expect(fala).not.toMatch(TOUR)
      expect(fala).not.toMatch(SEQUENCIA)
      expect(fala).not.toMatch(/\bclique em (?!Próxima parte)/i)
      expect(t.screen).not.toMatch(GESTO_NA_TELA)
      const exp = JEITO_EXPERIENCIAS[a.numero]
      expect(
        exp.instrucao.endsWith(
          'O Zappy te mostra o que testar, e você pode repetir quando quiser.',
        ),
      ).toBe(true)
      expect((exp.instrucao.match(/[.!?](?:\s|$)/g) ?? []).length).toBeLessThanOrEqual(2)
      expect(exp.instrucao).not.toMatch(/\bDepois\b|\bPor (?:último|fim)\b|\bclique\b/i)
      expect(t.ponte).toMatch(
        /^Sua vez! Investigue [^.!?]+\. O Zappy te mostra o que testar, e você pode repetir quando quiser\. Quando terminar, clique em Próxima parte\.$/,
      )
    }
  })

  test('os quizzes: três previsões com cena e uma sem, nota 100, explicação em todas e a certa mudando de lugar', () => {
    expect(JEITO_CENAS_DE_PREVISAO).toHaveLength(24)
    expect(new Set(JEITO_CENAS_DE_PREVISAO).size).toBe(24)
    expect(JEITO_CENAS_DE_PREVISAO.every((c) => c.startsWith('jeito-'))).toBe(true)
    const certas: string[] = []
    for (const [i, m] of manifestos.entries()) {
      const quiz = bloco(validavel(m), 'quiz')
      expect(isManifestQuiz(quiz)).toBe(true)
      const original = JEITO_QUIZZES[(i + 1) as 1]
      expect(original.passingScore).toBe(100)
      expect(original.questions).toHaveLength(4)
      expect(original.questions.filter((q) => q.predictionScene)).toHaveLength(3)
      expect(original.questions.at(-1)?.predictionScene).toBeUndefined()
      for (const q of original.questions) {
        expect(q.explanation.trim().length).toBeGreaterThan(20)
        certas.push(q.correctChoiceIds[0])
      }
      const quizSection = m.sections.find((s) => s.key === 'revisao')!
      expect(quizSection.blockKeys).toEqual(['ponte-revisao', 'quiz'])
    }
    for (const letra of ['a', 'b', 'c'])
      expect(certas.filter((c) => c === letra).length).toBeGreaterThan(5)
  })
})

describe('O Jogo do Meu Jeito: falas, gravação e o padrão dos cursos', () => {
  const trechos = aulas.flatMap((a) => a.trechos.map((t) => [a.slug, t] as const))

  test.each(
    trechos.filter(([, t]) => t.text).map(([s, t]) => [`${s}/${t.key}`, t] as const),
  )('%s: o Na tela só cita frases que estão na fala', (_, t: JeitoTrecho) => {
    const fala = dobrar(semTags(t.text))
    for (const c of citacoes(t.screen)) expect(fala.includes(dobrar(c)), c).toBe(true)
  })

  test('os gestos do Estúdio são do palco ou da página; o Pinta é em prosa, sem gestos', () => {
    const pagina = [
      /^(?:clicar|apontar|passar o mouse|clique duplo|clique direito) ["“][^"”]+["”]$/i,
      /^tecla (?:[A-Za-z][A-Za-z0-9+_-]*|[0-9])$/i,
      /^segurar tecla [A-Za-z][A-Za-z0-9+_-]* por \d+(?:[.,]\d+)? s$/i,
      /^na edição: .+$/i,
    ]
    const desconhecidos: string[] = []
    for (const [slug, t] of trechos) {
      if (t.kind === 'desenho' || t.kind === 'entrega-desenho') {
        expect(t.screen, `${slug}/${t.key}`).not.toMatch(/\[[^\]]+\]/)
        expect(t.screen.startsWith('Gravação à mão')).toBe(true)
        continue
      }
      for (const m of t.screen.matchAll(/\[([^\]\n]+)\]/g)) {
        const gesto = m[1]!
        if (pagina.some((r) => r.test(gesto))) continue
        try {
          agir(gesto, [{ stage: { width: 800, height: 480 }, targets: [] }])
        } catch (error) {
          const msg = String((error as Error).message)
          if (
            msg === 'Este gesto precisa da página do palco aberta.' ||
            msg.startsWith('A pré-visualização do Estúdio não está na tela.')
          )
            continue
          desconhecidos.push(`${slug}/${t.key}: [${gesto}] ${msg}`)
        }
      }
    }
    expect(desconhecidos).toEqual([])
  })

  test.each(
    aulas.map((a, i) => [a.slug, i] as const),
  )('%s: a Debinha (ímpares) ou o Dedé (pares) nas frases marcadas e na tabela do roteiro', (_, i) => {
    const aula = aulas[i]!
    const marcadas = aula.trechos.flatMap((t) =>
      (t.kids ?? []).map((f) => [chaveDoVideo(t.key), f]),
    )
    expect(marcadas.length).toBeGreaterThan(1)
    const trocas = extrairPartesElevenLabs(roteiroDoJeito(aula, manifestos[i]!)).flatMap(
      (p) => p.intervencoes,
    )
    expect(trocas.map((t) => [t.clipe, t.falaPersonagem])).toEqual(marcadas)
    expect(new Set(trocas.map((t) => t.personagem))).toEqual(
      new Set([i % 2 === 0 ? 'Debinha' : 'Dedé']),
    )
    expect(avatarDaAula(i)).toBe(i % 2 === 0 ? 'Debinha' : 'Dedé')
  })

  test('as montagens do Estúdio abrem o Estúdio, verificam e enviam em dois cliques', () => {
    for (const a of aulas) {
      const montagens = a.trechos.filter((t) => t.kind === 'build' || t.kind === 'delivery')
      for (const t of montagens) {
        expect(t.screen, `${a.slug}/${t.key}`).toContain('[expandir estúdio]')
        expect(t.text).toMatch(
          /(Funcionou\?|Agora) clique em Verificar projeto\. Se faltar alguma coisa, corrija os blocos e clique novamente\./i,
        )
        expect(t.text).toContain('Quando aparecer Objetivo cumprido!, clique em')
      }
      const envio = montagens.at(-1)
      if (!envio) continue
      expect(envio.kind).toBe('delivery')
      expect(envio.screen).toContain('[clicar "Enviar meu projeto"]')
      expect(envio.screen).toContain('[clicar "Enviar"]')
      expect(envio.screen).toMatch(/\[(encaixar|escolher|soltar|abrir campo|mover|trocar) /)
    }
  })

  test('as partes do Pinta saem pelo Reduzir; a entrega envia o desenho', () => {
    for (const a of aulas) {
      const partes = a.trechos.filter((t) => t.kind === 'desenho' || t.kind === 'entrega-desenho')
      if (a.ferramenta === 'estudio') {
        expect(partes).toEqual([])
        continue
      }
      expect(partes.at(-1)?.kind).toBe('entrega-desenho')
      for (const t of partes) {
        expect(t.text).toContain('Clique em Expandir')
        expect(t.text).toContain('clique em Reduzir')
      }
      expect(partes.at(-1)!.text).toContain(
        'Depois clique em Enviar meu desenho, aqui em cima do Pinta, e confirme em Enviar.',
      )
      expect(partes.at(-1)!.text).toContain(
        'Quando aparecer Desenho enviado!, clique em Próxima parte.',
      )
    }
  })

  test('nenhuma fala nem recado espera o "Salvo", e os recados cabem na página', () => {
    for (const [slug, t] of trechos) {
      expect(`${slug}/${t.key}: ${t.text}`).not.toMatch(/\bSalvo\b/)
      expect(`${slug}/${t.key}: ${t.ponte}`).not.toMatch(/\bSalvo\b/)
      expect(t.ponte.length, `${slug}/${t.key}`).toBeLessThanOrEqual(400)
    }
  })

  test('o texto público usa os rótulos de hoje, com a concordância certa', () => {
    const problemas = manifestos.flatMap((m) =>
      textos(m).flatMap((t) => [
        ...(PALAVRAS_DA_ESCOLA.test(t) ? [`${m.lessonSlug}: ${t}`] : []),
        ...concordanciasErradas(t).map((x) => `${m.lessonSlug}: ${x}`),
        ...guiasPessoa(t).map((x) => `${m.lessonSlug}: ${x}`),
      ]),
    )
    expect(problemas).toEqual([])
  })

  test('o quiz termina no Concluir aula, menos na Aula 8, em que o compartilhar vem depois', () => {
    for (const [i, a] of aulas.entries()) {
      const quiz = a.trechos.find((t) => t.kind === 'quiz')!
      const ultima = a.trechos.at(-1) === quiz
      expect(quiz.ponte.endsWith(`clique em ${ultima ? 'Concluir aula' : 'Próxima parte'}.`)).toBe(
        true,
      )
      expect(i === 7).toBe(!ultima)
    }
  })

  test('as pedras não giram, a curva é o Ponto suave, e publicar de novo é enviar e compartilhar', () => {
    // Sem as chaves retiradas (ids do curso antigo, como video-girando).
    const tudo = manifestos.flatMap((m) => textos({ ...m, retireBlockKeys: [] })).join('\n')
    expect(tudo).not.toMatch(/\bgir(?:ando|ar|am|a|o)\b/i)
    expect(tudo).not.toContain('Transformar em curva')
    expect(tudo).toContain('Ponto suave')
    expect(tudo).not.toMatch(/\b(?:publique|publicar) de novo\b/i)
  })

  test('a Aula 8 fecha com o compartilhar opcional, sem enfraquecer a entrega', () => {
    const m = manifestos[7]!
    const fecho = m.sections.at(-1)!
    expect(fecho.key).toBe('compartilhar')
    expect(fecho.objective).toContain('escolha')
    expect(fecho.completion?.blockIds).toEqual(['video-v2-compartilhar'])
    expect(
      m.blocks.some(
        (b) =>
          'content' in b &&
          (b.content as { text?: string }).text?.includes('continuar a jornada sem publicar'),
      ),
    ).toBe(true)
  })
})

/** A pasta do curso, depois de gerada no formato novo (antes disso, o acervo antigo fica lá). */
const gerada = existsSync(resolve(PASTA_MEU_JEITO, 'meu-jeito-inicio.szproject.json'))
describe.skipIf(!gerada)('O Jogo do Meu Jeito: a pasta do curso', () => {
  test.each(
    aulas.map((a) => [a.slug] as const),
  )('%s: o manifesto gravado é o que o gerador monta, válido na plataforma', (slug) => {
    const m = JSON.parse(
      readFileSync(resolve(PASTA_MEU_JEITO, `${ARQUIVO_DA_AULA(slug)}.manifesto.json`), 'utf8'),
    )
    expect(isLearningManifest(m)).toBe(true)
    expect(m.sections.map((s: { key: string }) => s.key)).toEqual(
      manifestos.find((x) => x.lessonSlug === slug)!.sections.map((s) => s.key),
    )
  })

  test('as falas do Zappy das oito experiências, a paleta e os projetos', () => {
    const zappy = JSON.parse(readFileSync(resolve(PASTA_MEU_JEITO, 'zappy-etapas.json'), 'utf8'))
    expect(Object.keys(zappy.experiences)).toEqual(aulas.map((a) => `${a.slug}/experiencia`))
    for (const falas of Object.values(zappy.experiences) as unknown[][])
      expect(falas.length).toBeGreaterThan(0)
    expect(JSON.parse(readFileSync(resolve(PASTA_MEU_JEITO, 'blocos.json'), 'utf8'))).toEqual({
      '2d': paleta,
    })
    expect(existsSync(resolve(PASTA_MEU_JEITO, 'meu-jeito.szproject.json'))).toBe(true)
    expect(existsSync(resolve(PASTA_MEU_JEITO, 'projeto-final.szproject.json'))).toBe(false)
  })
})
