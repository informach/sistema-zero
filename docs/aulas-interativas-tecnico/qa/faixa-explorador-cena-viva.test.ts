import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  type ArtSlotCourseBlock,
  artSlotCourseIssues,
  isFinalProjectSection,
  isLearningManifest,
  type PintaArtSlot,
  playCenaViva,
  type StudioArtSlotImport,
} from '../../../packages/core/src/learning'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import {
  figurasDaCenaViva,
  PERGUNTAS_DESENHADAS,
} from '../../../packages/member-shell/src/lib/figuras-cena-viva'
import {
  evaluateStudioProjectStructure,
  projectCheckAuthoring,
} from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { lerTrilha } from '../../../scripts/cursos/lib/trilha-por-faixa'
import { PASTA_CURSOS } from './caminhos'
import {
  APP_DA_FAIXA,
  aulasDoCurso,
  blocosDoProjeto,
  CURSOS,
  type CursoExplorador,
  manifestoDoCurso,
  trilhaDaFaixa,
} from './faixa-explorador-cena-viva'
import { CLIPES } from './faixa-explorador-cena-viva-videos'
import {
  CURSOS as CURSOS_DA_FAISCA,
  etapasDoCurso,
  projetoCenaViva,
} from './faixa-faisca-cena-viva'
import { arquivosDaTrilha } from './gerar-faixa-explorador-cena-viva'

const paletaDaFaisca = new Set(
  CURSOS_DA_FAISCA.flatMap((curso) =>
    blocosDoProjeto(...etapasDoCurso(curso).map((etapa) => etapa.blocksState)),
  ),
)
const doCurso = (slug: string) => CURSOS.find((curso) => curso.slug === slug)!

describe.each(CURSOS.map((curso) => [curso.slug, curso] as const))('%s', (_slug, curso) => {
  const { etapas, jogo, paleta } = manifestoDoCurso(curso)
  const aulas = aulasDoCurso(curso)
  const manifestos = aulas.map(({ numero }) => manifestoDoCurso(curso, numero).manifest)
  const obrigatorios = (i: number) => curso.passos[i]!.objetivos.filter((o) => !o.optional)

  test('a aula abre direto no vídeo, sem o bloco de apresentação', () => {
    for (const aula of manifestos) {
      const videos = new Set(
        aula.blocks.filter((b) => 'plannedVideo' in b && b.plannedVideo).map((b) => b.key),
      )
      expect(videos.has(aula.sections[0]!.blockKeys[0]!)).toBe(true)
      for (const bloco of aula.blocks) {
        if ('content' in bloco) expect(bloco.content).not.toMatchObject({ kind: 'conheca' })
      }
      for (const { blockKeys } of aula.sections) {
        if (blockKeys.some((key) => videos.has(key))) expect(videos.has(blockKeys[0]!)).toBe(true)
      }
    }
  })

  test('o manifesto de cada aula é válido e cabe na importação', () => {
    for (const daAula of manifestos) {
      expect(isLearningManifest(daAula)).toBe(true)
      expect(
        learningImportBodyBytes(
          daAula,
          'preserve',
          'a'.repeat(64),
          '00000000-0000-4000-8000-000000000000',
        ),
      ).toBeLessThanOrEqual(LEARNING_IMPORT_BODY_MAX_BYTES)
      const ids = daAula.sections.flatMap((s) =>
        ((s.completion as { projectChecks?: { id: string }[] }).projectChecks ?? []).map(
          (c) => c.id,
        ),
      )
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  test('as aulas cobrem todas as partes; a primeira aula dos dois primeiros cursos é curta', () => {
    expect(aulas.flatMap(({ de, ate }) => curso.passos.slice(de, ate))).toEqual([...curso.passos])
    expect(aulas.every(({ de, ate }) => ate > de && ate - de <= 4)).toBe(true)
  })

  test('a mesa começa vazia, e os projetos são da Cena Viva no palco do curso', () => {
    expect(blocosDoProjeto(etapas[0]!.blocksState)).toEqual([])
    for (const projeto of [...etapas, jogo]) {
      expect(isStudioAuthoringProject(projeto)).toBe(true)
      expect(projeto.files['script.js']).toContain(`palco: "${curso.palco}"`)
      expect(projeto.files['script.js']).toContain('SZCenaViva.runProject(')
      // Nada caiu fora dos blocos: o projeto inteiro existe como bloco.
      expect(JSON.stringify(projeto.blocksState)).not.toContain('sz_raw')
    }
  })

  test('cada parte pede uma coisa nova, e o gabarito dela cumpre', () => {
    for (const [i, passo] of curso.passos.entries()) {
      const aula = manifestos[aulas.findIndex(({ de, ate }) => i >= de && i < ate)]!
      const autoria = projectCheckAuthoring(aula.blocks.find((b) => b.key === 'projeto')?.content)
      const conferidas = passo.objetivos.map((objetivo) => ({
        id: objetivo.id,
        problemas: autoria.issues(objetivo.rule),
        antes: evaluateStudioProjectStructure(objetivo.rule, etapas[i]!),
        depois: evaluateStudioProjectStructure(objetivo.rule, etapas[i + 1]!),
      }))
      expect(conferidas.map(({ id, problemas, depois }) => ({ id, problemas, depois }))).toEqual(
        passo.objetivos.map(({ id }) => ({ id, problemas: [], depois: true })),
      )
      const seguram = conferidas.filter((_, n) => !passo.objetivos[n]!.optional)
      expect({ parte: passo.titulo, antes: seguram.at(-1)?.antes }).toEqual({
        parte: passo.titulo,
        antes: passo.livre === true,
      })
      if (passo.livre) expect(seguram.every(({ antes }) => antes)).toBe(true)
      expect(obrigatorios(i).length).toBeGreaterThan(0)
    }
  })

  test('há um desafio extra na última parte, e ele nunca segura a aula', () => {
    const extras = curso.passos.flatMap((passo, i) =>
      passo.objetivos.filter((o) => o.optional).map((o) => ({ i, o })),
    )
    expect(extras.map(({ i }) => i)).toEqual([curso.passos.length - 1])
    for (const { i, o } of extras)
      expect(evaluateStudioProjectStructure(o.rule, etapas[i]!)).toBe(false)
  })

  test('do terceiro curso em diante, há bloco que a Faísca não usa', () => {
    const semOExtra = blocosDoProjeto(...etapas.slice(0, -1).map((e) => e.blocksState))
    const novos = semOExtra.filter((tipo) => !paletaDaFaisca.has(tipo))
    // O 7 traz a altura (setas de subir e descer) e o 8, o próprio desenho.
    if (curso.item === 7) expect(curso.passos[2]!.depois).toContain('eu.andar("subir"')
    else if (curso.item === 8) expect(etapas[0]!.assets.map((a) => a.name)).toEqual(['meu-heroi'])
    else if (curso.item > 2) expect(novos.length).toBeGreaterThan(0)
    for (const tipo of blocosDoProjeto(jogo.blocksState)) expect(paleta).toContain(tipo)
  })
})

describe('a trilha Criação de Jogos · Explorador', () => {
  test('serve a quem não fez a Faísca: todo bloco de lá aparece aqui', () => {
    const daqui = new Set(CURSOS.flatMap((curso) => manifestoDoCurso(curso).paleta))
    expect([...paletaDaFaisca].filter((tipo) => !daqui.has(tipo))).toEqual([])
  })

  test('o arquivo da trilha é válido, na ordem', () => {
    const trilha = lerTrilha(trilhaDaFaixa())
    expect(trilha).toMatchObject({ publico: 'kids', faixa: 'explorador', area: 'criacao-de-jogos' })
    expect(trilha.cursos.map((c) => c.slug)).toEqual(CURSOS.map((c) => c.slug))
    expect(CURSOS.map((c) => c.item)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  test('cada vídeo tem o título da parte dele', () => {
    for (const curso of CURSOS) {
      const partes = aulasDoCurso(curso).flatMap(({ numero }) =>
        manifestoDoCurso(curso, numero).manifest.sections.filter((s) =>
          s.blockKeys.some((k) => k.startsWith('video-')),
        ),
      )
      expect(CLIPES.filter((c) => c.slug === curso.slug).map((c) => c.titulo)).toEqual(
        partes.map((s) => s.title),
      )
    }
  })

  test('a fala e a instrução da criança identificam o botão Começo do palco atual', () => {
    for (const [nome, texto] of Object.entries(arquivosDaTrilha())) {
      if (!nome.endsWith('.manifesto.json') && !nome.endsWith('.elevenlabs.txt')) continue
      expect(texto.includes('Começo, o botão azul'), nome).toBe(false)
    }
    // Refaz os oito cursos inteiros, como o teste seguinte.
  }, 60_000)

  test('os arquivos da pasta são os do gerador', () => {
    for (const [nome, texto] of Object.entries(arquivosDaTrilha()))
      expect({
        nome,
        igual: readFileSync(resolve(PASTA_CURSOS, APP_DA_FAIXA, nome), 'utf8') === texto,
      }).toEqual({ nome, igual: true })
    // Refaz os oito cursos inteiros: passa dos 5 s do Bun numa máquina ocupada.
  }, 60_000)

  test('toda entrega ocupa uma seção aceita na publicação, inclusive a do desenho', () => {
    for (const curso of CURSOS) {
      for (const { numero } of aulasDoCurso(curso)) {
        const { sections } = manifestoDoCurso(curso, numero).manifest
        const sequencia = sections.map(({ key, intent }) => ({ id: key, intent }))
        for (const parte of sections.filter((s) => s.intent === 'delivery'))
          expect(isFinalProjectSection(sequencia, parte.key)).toBe(true)
      }
    }
  })

  test('o desenho da criança entra no jogo do último curso', () => {
    const curso = doCurso('meu-jogo-de-explorador')
    const aulas = aulasDoCurso(curso).map(({ numero }) => manifestoDoCurso(curso, numero).manifest)
    for (const aula of aulas) {
      const estudio = aula.blocks.find((b) => b.key === 'projeto')!.content as {
        artSlots: unknown
      }
      expect(estudio.artSlots).toEqual([{ name: 'heroi-da-crianca', mode: 'replace' }])
    }
    const chaves = aulas[0]!.sections.map((s) => s.key)
    expect(chaves.indexOf('desenhar')).toBe(1)
    expect(
      artSlotCourseIssues(
        aulas.flatMap((aula, i) =>
          aula.blocks.flatMap((bloco, j): ArtSlotCourseBlock[] => {
            const base = {
              blockId: `${i}-${bloco.key}`,
              lessonId: `aula-${i + 1}`,
              lessonTitle: aula.title,
              order: [i, j],
              published: true,
            }
            const content = bloco.content as {
              kind?: string
              artSlot?: PintaArtSlot
              artSlots?: StudioArtSlotImport[]
            }
            if (content?.artSlot) return [{ ...base, kind: 'pinta', slot: content.artSlot }]
            if (content?.artSlots)
              return [
                { ...base, kind: 'studio', slots: content.artSlots, imageNames: ['meu-heroi'] },
              ]
            return []
          }),
        ),
      ),
    ).toEqual([])
  })
})

describe('o quiz ilustrado diz o que o jogo faz', () => {
  const figuras = new Map(figurasDaCenaViva())
  const quizzes = CURSOS.flatMap((c) =>
    c.passos.flatMap((p) => (p.quiz ? [[c.slug, c, p.quiz] as const] : [])),
  )
  const elenco = (...atores: [string, number, number][]) =>
    atores.map(([q, c, l]) => `{ quem: "pronta:${q}", coluna: ${c}, linha: ${l} }`).join(', ')
  const roteiro = (quando: string, quem: string, com: string, fazer: string) =>
    `{ quando: "${quando}", quem: "pronta:${quem}", com: [${com}], fazer: function (eu) { ${fazer} } }`
  /** O programa desenhado em cada pergunta, escrito de verdade e rodado no motor. */
  const partida = (atores: string, roteiros: string[]) =>
    playCenaViva(
      projetoCenaViva(
        'prova',
        'Prova',
        `SZCenaViva.cena({ palco: "2d", inicio: "pronta:praia", elenco: [${atores}], roteiros: [${roteiros.join(', ')}] });\n`,
      ),
    )!
  const RESULTADOS: Record<string, () => string> = {
    robo: () => {
      const { actors } = partida(elenco(['robo', 0, 2], ['cachorro', 2, 2], ['foguete', 4, 2]), [
        roteiro('comecar', 'robo', '', 'eu.andar("cima", 1); eu.andar("direita", 2);'),
      ]).start()
      const { column, row } = actors[0]!
      return `${column},${row}` === '2,1' ? 'em-cima-do-cachorro' : `${column},${row}`
    },
    toque: () => {
      const jogo = partida(elenco(['cachorro', 1, 2], ['passaro', 4, 2]), [
        roteiro('tocar', 'cachorro', '', 'eu.som("bicho");'),
        roteiro('tocar', 'passaro', '', 'eu.pular();'),
      ])
      jogo.start()
      const feitos = jogo.tap('pronta:cachorro').deeds.map((d) => d.does)
      return feitos.join() === 'sound' ? 'so-o-cachorro' : feitos.join()
    },
    peixe: () => {
      const { actors } = partida(elenco(['peixe', 1, 2]), [
        roteiro('comecar', 'peixe', '', 'eu.repetir(3, function () { eu.andar("direita", 1); });'),
      ]).start()
      return `${actors[0]!.column - 1}-casas`
    },
    placar: () => {
      const jogo = partida(elenco(['gato', 1, 2], ['estrela', 3, 1]), [
        roteiro('comecar', 'gato', '', 'eu.iniciarEstrelas(1);'),
        roteiro('tocar', 'estrela', '', 'eu.acrescentarEstrelas(1);'),
      ])
      jogo.start()
      return `${jogo.tap('pronta:estrela').stars}-estrelas`
    },
    foguete: () => {
      const jogo = partida(elenco(['lampada', 1, 2], ['foguete', 4, 3]), [
        roteiro('comecar', 'lampada', '', 'eu.luz("apagar");'),
        roteiro(
          'tocar',
          'foguete',
          '',
          'eu.se("luz-acesa", function () { eu.andar("cima", 3); });',
        ),
      ])
      jogo.start()
      return jogo.tap('pronta:foguete').deeds.some((d) => d.does === 'walk') ? 'sobe' : 'espera'
    },
    sinal: () => {
      const jogo = partida(elenco(['sapo', 1, 2], ['robo', 5, 2]), [
        roteiro('tocar', 'sapo', '', 'eu.enviarSinal("coracao");'),
        roteiro('sinal', 'robo', '"coracao"', 'eu.irAte("pronta:sapo");'),
      ])
      jogo.start()
      const quem = new Set(
        jogo.tap('pronta:sapo').deeds.flatMap((d) => (d.does === 'walk' ? [d.who] : [])),
      )
      return [...quem].join() === 'pronta:robo' ? 'robo-anda' : [...quem].join()
    },
  }

  test('os seis desenhos têm uma pergunta cada, e só eles', () => {
    expect(quizzes.map(([, , q]) => q.desenho)).toEqual(PERGUNTAS_DESENHADAS.map((p) => p.id))
    expect(Object.keys(RESULTADOS)).toEqual(PERGUNTAS_DESENHADAS.map((p) => p.id))
  })

  test.each(quizzes)('%s', (_slug, curso: CursoExplorador, quiz) => {
    const desenhada = PERGUNTAS_DESENHADAS.find((p) => p.id === quiz.desenho)!
    expect(RESULTADOS[quiz.desenho]!()).toBe(desenhada.certa)
    const secao = aulasDoCurso(curso)
      .map(({ numero }) => manifestoDoCurso(curso, numero).manifest)
      .flatMap((m) => m.blocks)
      .find((b) => b.key === 'previsao')!.content as {
      questions: { prompt: string; choices: { label: string }[] }[]
    }
    const [pergunta] = secao.questions
    for (const texto of [pergunta!.prompt, ...pergunta!.choices.map((c) => c.label)]) {
      const url = /\/api\/lesson-visuals\/([a-z0-9-]+\.svg)\)$/.exec(texto)?.[1]
      expect(figuras.has(url!)).toBe(true)
    }
    // A figura em movimento da certa, e só dela, para não entregar nada antes da resposta.
    expect(figuras.has(`previsao-cena-viva-${quiz.desenho}-${desenhada.certa}-roda-v1.svg`)).toBe(
      true,
    )
  })
})

/** O jogo da primeira parte é o que a criança vai montar: mesmo lugar, mesmo caminho, mesmos números. */
describe('o jogo pronto faz o que a aula ensina', () => {
  // Em "Meu jogo", o robô faz o papel do desenho que a criança ainda não fez.
  const papel = (codigo: string) => codigo.replaceAll('pronta:robo', 'meu-heroi')
  const partes = (codigo: string) => {
    const roteiros = codigo.indexOf('roteiros: [')
    return {
      palco: codigo.slice(codigo.indexOf('SZCenaViva.cena'), roteiros),
      programas: codigo
        .slice(roteiros)
        .split(/(?=\{ quando:|\{\s+quando:)/)
        .slice(1)
        .map((p) => p.slice(0, p.lastIndexOf('}')).replace(/\s+/g, ' ').trim()),
    }
  }
  test.each(CURSOS.map((c) => [c.slug, c] as const))('%s', (slug, curso) => {
    const jogo = partes(slug === 'meu-jogo-de-explorador' ? papel(curso.jogo) : curso.jogo)
    const ensinados = curso.passos.slice(0, -1).map((p) => partes(p.depois))
    expect(jogo.programas.length).toBeGreaterThan(0)
    for (const { palco } of ensinados) expect(jogo.palco).toBe(palco)
    const daAula = ensinados.at(-1)!.programas
    for (const programa of jogo.programas) expect(daAula).toContain(programa)
    // Só o placar do começo fica de fora: ele é a regra que a criança escolhe na aula 2.
    expect(daAula.length - jogo.programas.length).toBe(slug === 'guarda-estrelas' ? 1 : 0)
  })

  test('nenhuma fala nem orientação ensina a operar o Estúdio, e o jogo pronto chama a bandeira pela cor', () => {
    const textos = [
      ...CLIPES.map((c) => c.fala),
      ...CURSOS.flatMap((c) => c.passos.map((p) => p.ponte)),
    ]
    expect(textos.filter((t) => /expandir|reduzir|arraste a mesa/i.test(t))).toEqual([])
    // O jogo pronto tem só a bandeira, sem a palavra Rodar.
    for (const c of CURSOS) {
      const abertura = CLIPES.find((v) => v.slug === c.slug && v.parte === 1)!.fala
      for (const t of [abertura, c.ponteAbertura, c.jogoPronto.instrucoes]) {
        expect(t).toContain('Toque na bandeira verde')
        expect(t).not.toContain('Rodar')
      }
    }
  })
})

/** Projetos com cara de certos e o jogo errado, e jeitos diferentes de acertar. */
describe('a conferência olha o que acontece no jogo', () => {
  const falta = (slug: string, passo: number, source: string) =>
    doCurso(slug).passos[passo - 1]!.objetivos.find(
      ({ rule, optional }) =>
        !optional && !evaluateStudioProjectStructure(rule, projetoCenaViva('prova', slug, source)),
    )?.id ?? null
  const gabarito = (slug: string, passo: number) => doCurso(slug).passos[passo - 1]!.depois
  const trocar = (source: string, de: string | RegExp, por: string) => {
    if (typeof de === 'string' ? !source.includes(de) : !de.test(source))
      throw new Error(`não achei no projeto: ${de}`)
    return source.replace(de, por)
  }

  test('robô: uma casa não chega, e dois Andar de duas casas valem', () => {
    const slug = 'o-robo-explorador'
    const QUATRO = 'eu.andar("direita", 4);'
    expect(falta(slug, 2, trocar(gabarito(slug, 2), QUATRO, 'eu.andar("direita", 1);'))).toBe(
      'em-cima-do-foguete',
    )
    const dois = 'eu.andar("direita", 2);\n        eu.andar("direita", 2);'
    expect(falta(slug, 3, trocar(gabarito(slug, 3), QUATRO, dois))).toBeNull()
  })

  test('esconde-esconde exige o personagem certo e uma mudança real de casa no desafio', () => {
    const slug = 'cade-o-passaro'
    for (const parte of [3, 4]) {
      const outro = trocar(
        gabarito(slug, parte),
        /quando: "comecar",\s+quem: "pronta:passaro"/,
        'quando: "comecar", quem: "pronta:cachorro"',
      )
      // Se o cachorro sumir, ele também não recebe o toque. Verifique o objetivo da ave em si.
      const objetivo = doCurso(slug).passos[parte - 1]!.objetivos.find(
        (o) => o.id === (parte === 3 ? 'passaro-some' : 'passaro-volta'),
      )!
      expect(
        evaluateStudioProjectStructure(objetivo.rule, projetoCenaViva('prova', slug, outro)),
      ).toBe(false)
    }
    const completo = gabarito(slug, 5)
    const extra = doCurso(slug).passos[4]!.objetivos.find((o) => o.optional)!
    const vale = (programa: string) =>
      evaluateStudioProjectStructure(extra.rule, projetoCenaViva('prova', slug, programa))
    const andar = 'eu.andar("esquerda", 1);'
    const aparecer = 'eu.mostrar("aparecer");'
    const tarde = trocar(trocar(completo, andar, ''), aparecer, aparecer + andar)
    expect(falta(slug, 5, tarde)).toBeNull()
    expect(vale(tarde)).toBe(false)
    expect(vale(trocar(completo, andar, `${andar}eu.andar("direita", 1);`))).toBe(false)
    expect(vale(trocar(completo, andar, 'eu.andar("direita", 1);'))).toBe(true)
  })

  test('esconde-esconde: sumir sem esperar não vale', () => {
    const slug = 'cade-o-passaro'
    expect(falta(slug, 4, trocar(gabarito(slug, 4), 'eu.esperar(1);', ''))).toBe('passaro-volta')
    expect(falta(slug, 4, trocar(gabarito(slug, 4), 'eu.esperar(1);', 'eu.esperar(3);'))).toBeNull()
  })

  test('peixe: a volta do lado de fora não vale; a música dentro também não', () => {
    const slug = 'o-peixe-vai-e-volta'
    const fora = trocar(
      gabarito(slug, 2),
      /\s+eu\.andar\("esquerda", 1\);(\s+\}\);)/,
      '$1\n        eu.andar("esquerda", 1);',
    )
    expect(falta(slug, 2, fora)).toBe('vai-e-volta')
    const musicaDentro = trocar(
      gabarito(slug, 4),
      /(\s+\}\);)\s+eu\.nota\("do"\);\s+eu\.nota\("sol"\);/,
      '\neu.nota("do");\neu.nota("sol");$1',
    )
    expect(falta(slug, 4, musicaDentro)).toBe('musica-do-fim')
    const umDentro = trocar(
      gabarito(slug, 4),
      /(\s+\}\);)\s+eu\.nota\("do"\);/,
      '\neu.nota("do");$1',
    )
    expect(falta(slug, 4, umDentro)).toBe('musica-do-fim')
  })

  test('o placar só perde no pássaro e termina depois do som no grupo de três do gato', () => {
    const slug = 'guarda-estrelas'
    const erro = (n: number, de: RegExp, por: string) =>
      falta(slug, n, trocar(gabarito(slug, n), de, por))
    expect(
      erro(2, /quando: "tocar",\s+quem: "pronta:passaro"/, 'quando: "tocar", quem: "pronta:gato"'),
    ).toBe('passaro-diminui')
    expect(
      erro(
        3,
        /quando: "comecar",\s+quem: "pronta:gato"/,
        'quando: "comecar", quem: "pronta:estrela"',
      ),
    ).toBe('placar-comeca-com')
    expect(
      erro(
        5,
        /quando: "juntar",\s+quem: "pronta:gato"/,
        'quando: "juntar", quem: "pronta:passaro"',
      ),
    ).toBe('meta-de-tres')
    expect(erro(5, /eu\.fim\(\);/, '')).toBe('tres-e-acabou')
    expect(erro(5, /eu\.retirarEstrelas\(1\);/, '')).toBe('passaro-diminui')
    expect(erro(1, /eu\.acrescentarEstrelas\(1\);/, 'eu.acrescentarEstrelas(2);')).toBe(
      'estrela-aumenta',
    )
    expect(erro(2, /eu\.retirarEstrelas\(1\);/, 'eu.retirarEstrelas(2);')).toBe('passaro-diminui')
    expect(erro(3, /eu\.iniciarEstrelas\(1\);/, 'eu.iniciarEstrelas(2);')).toBe('placar-comeca-com')
    const final = gabarito(slug, 6)
    const extra = doCurso(slug).passos[5]!.objetivos.find((o) => o.optional)!
    const errado = trocar(
      final,
      /quando: "tocar",\s+quem: "pronta:gato"/,
      'quando: "tocar", quem: "pronta:estrela"',
    )
    expect(evaluateStudioProjectStructure(extra.rule, projetoCenaViva('prova', slug, errado))).toBe(
      false,
    )
  })

  test('foguete: o Andar fora do Se não vale, e a ordem dos programas é livre', () => {
    const slug = 'decola-foguete'
    const pronto = gabarito(slug, 5)
    const semSe = trocar(
      gabarito(slug, 4),
      /eu\.se\("luz-acesa", function \(\) \{\s+(eu\.andar\("cima", 3\);)\s+\}\);/,
      '$1',
    )
    expect(falta(slug, 4, semSe)).toBe('foguete-so-com-luz')
    // O programa do pássaro primeiro na mesa: ele ainda vê o escuro que a lâmpada faz.
    const blocos = pronto.slice(pronto.indexOf('roteiros: [') + 11, pronto.lastIndexOf('],'))
    const lista = blocos.split(/(?<=\n {4}\},)\n/).filter((b) => b.trim())
    const invertido = pronto.replace(blocos, `\n${[...lista].reverse().join('\n')}\n  `)
    expect(falta(slug, 5, invertido)).toBeNull()
  })

  test('foguete: cada grupo age no personagem que a criança escolheu', () => {
    const slug = 'decola-foguete'
    const errado = (p: number, de: RegExp | string, por: string) =>
      falta(slug, p, trocar(gabarito(slug, p), de, por))
    const altura = 'eu.andar("cima", 3);'
    expect(
      errado(
        4,
        /quando: "tocar",\s+quem: "pronta:foguete"/,
        'quando: "tocar", quem: "pronta:passaro"',
      ),
    ).toBe('foguete-so-com-luz')
    expect(errado(4, altura, 'eu.andar("cima", 2);')).toBe('foguete-so-com-luz')
    expect(
      errado(
        5,
        /quando: "comecar",\s+quem: "pronta:passaro"/,
        'quando: "comecar", quem: "pronta:foguete"',
      ),
    ).toBe('repete-ate-a-luz')
    expect(errado(5, 'eu.cara("feliz");', '')).toBe('passaro-feliz-no-claro')
    expect(errado(6, altura, 'eu.andar("cima", 2);')).toBeNull()
    expect(errado(6, altura, 'eu.andar("direita", 2);')).toBe('altura-escolhida')
    expect(errado(6, 'eu.cara("feliz");', 'eu.cara("surpreso");')).toBeNull()
    const extra = doCurso(slug).passos[5]!.objetivos.find((o) => o.optional)!
    const solto = trocar(
      gabarito(slug, 6),
      /eu\.se\("luz-apagada", function \(\) \{\s+(eu\.som\("sino"\);)\s+\}\);/,
      '$1',
    )
    expect(falta(slug, 6, solto)).toBeNull()
    expect(evaluateStudioProjectStructure(extra.rule, projetoCenaViva('prova', slug, solto))).toBe(
      false,
    )
  })

  test('sapo: o coração vem do mesmo grupo em que o sapo chama', () => {
    const slug = 'o-resgate-do-sapo'
    const inicio = gabarito(slug, 1)
    expect(falta(slug, 1, trocar(inicio, 'eu.enviarSinal("coracao");', ''))).toBe(
      'sapo-envia-coracao',
    )
    expect(
      falta(
        slug,
        1,
        trocar(
          inicio,
          /eu\.som\("bicho"\);\s*eu\.enviarSinal\("coracao"\);/,
          'eu.enviarSinal("coracao"); eu.som("bicho");',
        ),
      ),
    ).toBe('sapo-envia-coracao')
    expect(falta(slug, 1, trocar(inicio, 'eu.som("bicho");', 'eu.som("sino");'))).toBeNull()
  })

  test('sapo: a mudança para a floresta vem depois do som do encontro', () => {
    const slug = 'o-resgate-do-sapo'
    const modelo = gabarito(slug, 5)
    expect(falta(slug, 5, modelo)).toBeNull()
    const invertido = trocar(
      modelo,
      /eu\.som\("palma"\);\s*eu\.mudarCena\("pronta:floresta"\);/,
      'eu.mudarCena("pronta:floresta"); eu.som("palma");',
    )
    expect(falta(slug, 5, invertido)).toBe('muda-para-a-floresta')
    expect(falta(slug, 5, trocar(modelo, 'eu.som("palma");', 'eu.som("sino");'))).toBeNull()
  })

  test('sapo: sinais diferentes não se encontram', () => {
    const slug = 'o-resgate-do-sapo'
    expect(falta(slug, 2, trocar(gabarito(slug, 2), 'com: ["coracao"]', 'com: ["sol"]'))).toBe(
      'robo-responde',
    )
    // Sem o sapo no Ir até, o robô responde e não sai do lugar.
    const parado = trocar(gabarito(slug, 3), 'eu.irAte("pronta:sapo");', '')
    expect(falta(slug, 3, parado)).toBe('robo-chega')
  })

  test('mesa 3D: o foguete sobe duas alturas sem mudar de casa e só pousa depois de atravessar', () => {
    const slug = 'o-foguete-na-mesa-3d'
    const subir = 'eu.andar("subir", 2);'
    const teste = (passo: number, codigo: string) => falta(slug, passo, codigo)
    expect(teste(1, trocar(gabarito(slug, 1), subir, 'eu.andar("subir", 1);'))).toBe('foguete-sobe')
    expect(teste(1, trocar(gabarito(slug, 1), subir, subir + ' eu.andar("direita", 1);'))).toBe(
      'duas-alturas',
    )
    expect(teste(2, trocar(gabarito(slug, 2), subir, subir + ' eu.andar("baixo", 1);'))).toBe(
      'passa-por-cima',
    )
    expect(teste(2, gabarito(slug, 3))).toBe('passa-por-cima')
    const pousar = 'eu.andar("descer", 2);'
    expect(teste(3, trocar(gabarito(slug, 3), pousar, pousar + ' eu.andar("baixo", 1);'))).toBe(
      'pousa-na-estrela',
    )
    expect(teste(4, trocar(gabarito(slug, 4), 'eu.som("palma");', ''))).toBe('ganha-e-termina')
  })

  test('mesa 3D: descer menos do que subiu não pousa', () => {
    const slug = 'o-foguete-na-mesa-3d'
    expect(
      falta(slug, 3, trocar(gabarito(slug, 3), 'eu.andar("descer", 2);', 'eu.andar("descer", 1);')),
    ).toBe('pousa-na-estrela')
  })

  test('meu jogo: uma casa por toque, duas para a fuga e festa com o personagem certo', () => {
    const slug = 'meu-jogo-de-explorador'
    const teste = (p: number, de: string, por: string) =>
      falta(slug, p, trocar(gabarito(slug, p), de, por))
    expect(teste(1, 'eu.andar("direita", 1);', 'eu.andar("direita", 2);')).toBe(
      'um-passo-por-toque',
    )
    expect(teste(2, 'eu.andar("direita", 2);', 'eu.andar("direita", 1);')).toBe('foge-duas-casas')
    expect(teste(3, 'eu.cara("feliz");', '')).toBe('fim-com-tres')
    expect(teste(3, 'eu.som("palma");', '')).toBe('fim-com-tres')
    expect(
      teste(
        3,
        'quando: "juntar",\n      quem: "meu-heroi"',
        'quando: "juntar",\n      quem: "pronta:estrela"',
      ),
    ).toBe('tres-estrelas')
    expect(teste(4, 'eu.cara("feliz");', 'eu.cara("triste");')).toBeNull()
  })

  test('meu jogo: três encontros enchem o placar e terminam o jogo', () => {
    const jogo = playCenaViva(
      projetoCenaViva('prova', 'Meu jogo', gabarito('meu-jogo-de-explorador', 3)),
    )!
    jogo.start()
    const placar = Array.from({ length: 5 }, () => jogo.tap('meu-heroi'))
    expect(placar.map((p) => p.stars)).toEqual([1, 1, 2, 2, 3])
    expect(placar.at(-1)!.ended).toBe(true)
  })
})
