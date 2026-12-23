import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isLearningManifest, playCenaViva } from '../../../packages/core/src/learning'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import {
  evaluateStudioProjectStructure,
  projectCheckAuthoring,
} from '../../../packages/studio/src/blockly/projectCheckAuthoring'
import { lerTrilha } from '../../../scripts/cursos/lib/trilha-por-faixa'
import { PASTA_CURSOS } from './caminhos'
import {
  APP_DA_FAIXA,
  ARQUIVO_DA_TRILHA,
  aulasDoCurso,
  CURSOS,
  manifestoDoCurso,
  projetoCenaViva,
  trilhaDaFaixa,
} from './faixa-faisca-cena-viva'
import { arquivosDeProducao } from './faixa-faisca-cena-viva-producao'
import { arquivoDaTrilha, arquivosDoCurso } from './gerar-faixa-faisca-cena-viva'

/**
 * Os 7 cursos da Cena Viva na trilha Criação de Jogos · Faísca: cada aula importa no admin, os
 * objetivos passam na conferência de autoria (a que roda antes de publicar) e cada parte começa no
 * gabarito da anterior, sem estar cumprida, e termina cumprida.
 */
describe.each(CURSOS.map((curso) => [curso.slug, curso] as const))('%s', (_slug, curso) => {
  const { manifest, etapas, jogo, paleta } = manifestoDoCurso(curso)
  const aulas = aulasDoCurso(curso)
  const manifestos = aulas.map(({ numero }) => manifestoDoCurso(curso, numero).manifest)

  test('o manifesto de cada aula é válido e cabe na importação', () => {
    for (const daAula of manifestos) {
      expect(isLearningManifest(daAula)).toBe(true)
      const bytes = learningImportBodyBytes(
        daAula,
        'preserve',
        'a'.repeat(64),
        '00000000-0000-4000-8000-000000000000',
      )
      expect(bytes).toBeLessThanOrEqual(LEARNING_IMPORT_BODY_MAX_BYTES)
    }
  })

  test('as aulas cobrem todas as partes, em ordem e sem repetir', () => {
    expect(aulas.flatMap(({ de, ate }) => curso.passos.slice(de, ate))).toEqual([...curso.passos])
    expect(aulas.every(({ de, ate }) => ate > de)).toBe(true)
  })

  test('os projetos são da Cena Viva, no palco da aula', () => {
    for (const projeto of [...etapas, jogo]) {
      expect(isStudioAuthoringProject(projeto)).toBe(true)
      expect(projeto.installedExtensions.map((e) => e.id)).toEqual(['cena-viva'])
      expect(projeto.files['script.js']).toContain(`palco: "${curso.palco}"`)
      // O ciclo de vida da extensão: sem ele, o Rodar do palco não roda o projeto de novo.
      expect(projeto.files['script.js']).toContain('SZCenaViva.runProject(')
    }
    for (const { rule } of curso.passos.flatMap((passo) => passo.objetivos))
      if (rule.type === 'usesBlock') expect(paleta, rule.blockType).toContain(rule.blockType)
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
      // O que a parte ensina (o último objetivo) ainda falta na entrada. A última parte é de
      // escolha livre: confere que o que já funcionava continua funcionando.
      expect(conferidas.at(-1)?.antes).toBe(passo.livre === true)
      if (passo.livre) expect(conferidas.every(({ antes }) => antes)).toBe(true)
    }
  })

  test('o "Conheça a aula" fica numa parte que tem o que ele mostra', () => {
    const porChave = new Map(manifest.blocks.map((bloco) => [bloco.key, bloco]))
    const temas = manifest.sections.flatMap((secao) =>
      secao.blockKeys
        .filter((chave) => chave.startsWith('conheca-'))
        .map((chave) => [secao, chave] as const),
    )
    expect(temas).toHaveLength(Object.keys(curso.conheca ?? {}).length)
    for (const [secao, chave] of temas) {
      expect(porChave.get(chave)?.content).toEqual({ kind: 'conheca', tema: chave.slice(8) })
      if (chave === 'conheca-jogo') expect(secao.blockKeys).toContain('jogo-pronto')
      if (chave === 'conheca-estudio' || chave === 'conheca-botoes')
        expect(secao.workspaceKey).toBe('projeto')
      expect(secao.completion.blockIds).not.toContain(chave)
    }
  })

  test('os arquivos da pasta são os do gerador', () => {
    const pasta = resolve(PASTA_CURSOS, APP_DA_FAIXA, curso.slug)
    for (const [nome, texto] of Object.entries(arquivosDoCurso(curso)))
      expect({ nome, igual: readFileSync(resolve(pasta, nome), 'utf8') === texto }).toEqual({
        nome,
        igual: true,
      })
  })
})

/**
 * A revisão de 23/12/2026: projetos com os blocos certos e o jogo errado passavam na conferência
 * nos sete cursos. Cada um tem de ser recusado com a pista do erro dele, e os jeitos diferentes de
 * acertar têm de passar.
 */
describe('a conferência olha o que acontece no jogo', () => {
  const doCurso = (slug: string) => CURSOS.find((curso) => curso.slug === slug)!
  /** O primeiro objetivo que falta (é a pista que a criança lê), ou `null` quando está cumprido. */
  const falta = (slug: string, parte: number, source: string) =>
    doCurso(slug).passos[parte - 2]!.objetivos.find(
      ({ rule }) => !evaluateStudioProjectStructure(rule, projetoCenaViva('prova', slug, source)),
    )?.id ?? null
  const gabarito = (slug: string, parte: number) => doCurso(slug).passos[parte - 2]!.depois
  const trocar = (source: string, de: string | RegExp, por: string) => {
    if (typeof de === 'string' ? !source.includes(de) : !de.test(source))
      throw new Error(`não achei no projeto: ${de}`)
    return source.replace(de, por)
  }
  const comRepetir = (slug: string, parte: number, vezes: number) =>
    trocar(gabarito(slug, parte), /eu\.repetir\(\d+,/, `eu.repetir(${vezes},`)
  const comJuntar = (source: string, estrelas: number) =>
    trocar(source, 'com: ["3"]', `com: ["${estrelas}"]`)
  const ANDAR = 'eu.andar("direita", 1);'
  const ANDA_E_PULA = /eu\.andar\("direita", 1\);(\s+)eu\.pular\(\);/

  test('Oi, Gato!: pular antes de andar não vale', () => {
    const trocado = trocar(gabarito('oi-gato', 3), ANDA_E_PULA, `eu.pular();$1${ANDAR}`)
    expect(falta('oi-gato', 3, trocado)).toBe('andar-e-depois-pular')
    expect(falta('oi-gato', 4, trocado)).toBe('andar-e-depois-pular')
    expect(falta('oi-gato', 3, gabarito('oi-gato', 2))).toBe('pular')
  })

  test('Oi, Gato!: cada número de casas leva o gato a um lugar diferente', () => {
    const chegadas = [1, 2, 3, 4, 5].map((casas) => {
      const source = trocar(gabarito('oi-gato', 3), ANDAR, `eu.andar("direita", ${casas});`)
      expect(falta('oi-gato', 4, source)).toBeNull()
      const partida = playCenaViva(projetoCenaViva('prova', 'Oi, Gato!', source))!.start()
      expect(partida.deeds.at(-1)?.does).toBe('jump')
      return partida.actors[0]?.column
    })
    expect(chegadas).toEqual([1, 2, 3, 4, 5])
  })

  test('Toca que eu pulo: o som sozinho não vale; a ordem dos dois é livre', () => {
    const pronto = gabarito('toca-que-eu-pulo', 3)
    expect(falta('toca-que-eu-pulo', 3, trocar(pronto, 'eu.pular();', ''))).toBe(
      'ainda-pula-ao-tocar',
    )
    const invertido = trocar(
      pronto,
      /eu\.pular\(\);(\s+)eu\.som\("palma"\);/,
      'eu.som("sino");$1eu.pular();',
    )
    expect(falta('toca-que-eu-pulo', 3, invertido)).toBeNull()
  })

  test('O caminho da estrela admite soluções diferentes e só exige reação na segunda aula', () => {
    const slug = 'o-caminho-da-estrela'
    const curso = doCurso(slug)
    const primeira = manifestoDoCurso(curso).manifest
    const segunda = manifestoDoCurso(curso, 2).manifest
    expect(isLearningManifest(segunda)).toBe(true)
    expect(
      learningImportBodyBytes(
        segunda,
        'preserve',
        'a'.repeat(64),
        '00000000-0000-4000-8000-000000000000',
      ),
    ).toBeLessThanOrEqual(LEARNING_IMPORT_BODY_MAX_BYTES)
    expect(primeira.sections).toHaveLength(3)
    expect(segunda.sections).toHaveLength(2)
    expect(primeira.sections.at(-1)!.intent).toBe('application')
    expect(segunda.sections.at(-1)!.intent).toBe('delivery')
    const projeto = (aula: typeof primeira) => aula.blocks.find((b) => b.key === 'projeto')!.content
    expect(projeto(primeira)).toMatchObject({ purpose: 'experiment', chain: `${slug}-2d` })
    expect(projeto(segunda)).toMatchObject({
      purpose: 'submission',
      chain: `${slug}-2d`,
      initialProject: manifestoDoCurso(curso).etapas[2],
    })
    const direita = 'eu.andar("direita", 2);'
    const cima = 'eu.andar("cima", 1);'
    const passos = (...linhas: string[]) => trocar(gabarito(slug, 2), direita, linhas.join('\n'))
    expect(falta(slug, 2, passos(ANDAR))).toBe('embaixo-da-estrela')
    expect(falta(slug, 3, passos(ANDAR, cima))).toBe('chegou-na-estrela')
    for (const caminho of [
      [ANDAR, cima, ANDAR],
      [cima, direita],
      [direita, cima],
      ['eu.andar("direita", 3);', 'eu.andar("esquerda", 1);', cima],
    ]) {
      for (const parte of [2, 3] as const) expect(falta(slug, parte, passos(...caminho))).toBeNull()
    }
    expect(falta(slug, 4, gabarito(slug, 3))).toBe('som-na-chegada')
    expect(falta(slug, 5, gabarito(slug, 4))).toBe('carinha-na-chegada')
    expect(falta(slug, 4, trocar(gabarito(slug, 3), cima, `${cima}eu.som("palma");`))).toBe(
      'som-na-chegada',
    )
    expect(falta(slug, 5, trocar(gabarito(slug, 4), cima, `${cima}eu.cara("feliz");`))).toBe(
      'carinha-na-chegada',
    )
  })

  test('De novo, de novo!: o número vale no Repetir que tem o pulo', () => {
    const pronto = gabarito('de-novo-de-novo', 3)
    expect(falta('de-novo-de-novo', 3, trocar(pronto, 'eu.pular();', 'eu.nota("sol");'))).toBe(
      'pulo-continua-dentro',
    )
    const doisRepetir = trocar(
      gabarito('de-novo-de-novo', 2),
      'eu.repetir(2,',
      'eu.repetir(4, function () { eu.nota("sol"); }); eu.repetir(2,',
    )
    expect(falta('de-novo-de-novo', 3, doisRepetir)).toBe('mais-vezes')
    for (const vezes of ['3', '4', '"sempre"'])
      expect(
        falta('de-novo-de-novo', 3, trocar(pronto, 'eu.repetir(4,', `eu.repetir(${vezes},`)),
      ).toBeNull()
  })

  test('Acende e apaga: a mesa clara não vale, e quem recebe o toque é a lâmpada', () => {
    const slug = 'acende-e-apaga'
    // O Acender entra com a lâmpada acesa: sem trocar o desenho, o jogo começa claro.
    expect(falta(slug, 2, trocar(gabarito(slug, 2), 'eu.luz("apagar")', 'eu.luz("acender")'))).toBe(
      'comeca-no-escuro',
    )
    for (const parte of [3, 4, 5]) {
      const noGato = trocar(
        gabarito(slug, parte),
        /quando: "tocar",(\s+)quem: "pronta:lampada"/,
        'quando: "tocar",$1quem: "pronta:gato"',
      )
      expect(falta(slug, parte, noGato)).toBe('acender-ao-tocar')
    }
    expect(falta(slug, 4, gabarito(slug, 3))).toBe('pular-no-claro')
    expect(falta(slug, 5, gabarito(slug, 4))).toBe('carinha-no-claro')
    for (const cara of ['triste', 'bravo', 'surpreso'])
      expect(falta(slug, 5, trocar(gabarito(slug, 5), 'feliz', cara))).toBeNull()
  })

  test('Pega três estrelas!: o Pular é de dentro do Repetir', () => {
    const slug = 'pega-tres-estrelas'
    // Um Andar de duas casas chega ao mesmo lugar, sem repetir nada.
    const semRepetir = trocar(
      gabarito(slug, 2),
      /eu\.repetir\(2, function \(\) \{\s+eu\.andar\("direita", 1\);\s+\}\);/,
      'eu.andar("direita", 2);',
    )
    expect(falta(slug, 2, semRepetir)).not.toBeNull()
    expect(falta(slug, 3, comRepetir(slug, 3, 2))).toBe('andar-e-pular-tres-vezes')
    // Tocado na gaveta, o Pular encaixa embaixo do Repetir: o gato anda três vezes e pula uma só.
    const fora = trocar(gabarito(slug, 3), /(\s+)eu\.pular\(\);(\s+\}\);)/, '$2$1eu.pular();')
    expect(falta(slug, 3, fora)).toBe('andar-e-pular-tres-vezes')
  })

  test('Pega três estrelas!: a estrela, o som e a festa vêm do encontro', () => {
    const slug = 'pega-tres-estrelas'
    for (const [parte, objetivo] of [
      [5, 'ganhar-ao-encostar'],
      [6, 'som-ao-encostar'],
      [7, 'festa-com-tres'],
    ] as const)
      expect(falta(slug, parte, gabarito(slug, parte - 1))).toBe(objetivo)
    for (const parte of [6, 7, 8]) {
      const pronto = gabarito(slug, parte)
      expect(falta(slug, parte, trocar(pronto, ANDA_E_PULA, 'eu.pular();'))).toBe(
        'ganhar-ao-encostar',
      )
      const somAntes = trocar(
        pronto,
        /eu\.estrela\(\);(\s+)eu\.som\("palma"\);/,
        'eu.som("sino");$1eu.estrela();',
      )
      expect(falta(slug, parte, somAntes)).toBeNull()
    }
    for (const parte of [7, 8]) {
      const pronto = gabarito(slug, parte)
      expect(falta(slug, parte, trocar(pronto, 'eu.fim();', ''))).toBe('festa-com-tres')
      // O Juntar entra com o número um: a festa vem na primeira estrela.
      expect(falta(slug, parte, comJuntar(pronto, 1))).not.toBeNull()
    }
  })

  test('Meu jogo na mesa 3D: o gato tem de chegar à estrela', () => {
    const slug = 'meu-jogo-na-mesa-3d'
    const DUAS = 'eu.andar("direita", 2);'
    for (const [parte, objetivo] of [
      [2, 'chegar-na-mesa'],
      [3, 'chegar-na-mesa'],
      [4, 'ganhar-na-mesa'],
      [5, 'ganhar-na-mesa'],
    ] as const) {
      const pronto = gabarito(slug, parte)
      for (const curto of [ANDAR, 'eu.andar("baixo", 2);'])
        expect(falta(slug, parte, trocar(pronto, DUAS, curto))).toBe(objetivo)
      expect(falta(slug, parte, trocar(pronto, DUAS, `${ANDAR}\n    ${ANDAR}`))).toBeNull()
    }
    expect(falta(slug, 3, gabarito(slug, 2))).toBe('ganhar-na-mesa')
    expect(falta(slug, 4, gabarito(slug, 3))).toBe('pular-na-mesa')
  })
})

/**
 * A trilha da faixa (`trilha.json`): os 7 cursos na ordem dos itens da proposta, com as marcações
 * que o script `scripts/cursos/trilha-por-faixa.ts` grava (faixa, área, BNCC do catálogo e
 * competências do core). O manifesto da aula não leva marcações: o importador do Admin só aceita
 * a aula (`isLearningManifest`), e as marcações e a trilha são dados de cada ambiente.
 */
describe('a trilha Criação de Jogos · Faísca', () => {
  test('o arquivo é válido para o script e lista os 7 cursos na ordem da proposta', () => {
    const trilha = lerTrilha(trilhaDaFaixa())
    expect(trilha).toMatchObject({ publico: 'kids', faixa: 'faisca', area: 'criacao-de-jogos' })
    expect(trilha.cursos.map((curso) => curso.slug)).toEqual([
      'oi-gato',
      'toca-que-eu-pulo',
      'o-caminho-da-estrela',
      'de-novo-de-novo',
      'acende-e-apaga',
      'pega-tres-estrelas',
      'meu-jogo-na-mesa-3d',
    ])
    // Cada código da referência da proposta que é um código de habilidade está nas marcações.
    for (const curso of CURSOS)
      for (const codigo of curso.referencia.match(/\b(?:EI|EF)\d{2}[A-Z]{2}\d{2}\b/g) ?? [])
        expect({ curso: curso.slug, codigo, marcado: curso.bncc.includes(codigo) }).toEqual({
          curso: curso.slug,
          codigo,
          marcado: true,
        })
  })

  test('o arquivo da pasta é o do gerador', () => {
    const caminho = resolve(PASTA_CURSOS, APP_DA_FAIXA, ARQUIVO_DA_TRILHA)
    expect(readFileSync(caminho, 'utf8') === arquivoDaTrilha()).toBe(true)
  })
})

test('os roteiros, as cenas e os storyboards da pasta são os do gerador', () => {
  for (const [nome, texto] of Object.entries(arquivosDeProducao()))
    expect({
      nome,
      igual: readFileSync(resolve(PASTA_CURSOS, APP_DA_FAIXA, nome), 'utf8') === texto,
    }).toEqual({ nome, igual: true })
})
