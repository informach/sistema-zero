import { describe, expect, it } from 'bun:test'
import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import { createEmptyProject } from '../core/project'
import { retainProjectTools } from '../core/projectDocument'
import { OFFICIAL_CATALOG } from '../official-extensions'
import { documentFixture } from './fixtures/projectDocuments'
import {
  prepareProjectForHost,
  sanitizeCoverAssetName,
  sanitizeImportedExtensions,
  sanitizeStoredBlocksState,
  sanitizeStoredProject,
  validateEditableStudioCreationSnapshot,
  validateStudioCreationSnapshot,
} from './projectValidation'

describe('fronteira compartilhada de projetos', () => {
  it('preserva código manual, arquivos extras, áudio e referências da biblioteca', async () => {
    const source = {
      ...createEmptyProject('conteudo', 'Conteúdo'),
      formatVersion: 1,
      mode: 'bridge' as const,
      files: {
        'index.html': '<p>Oi</p>',
        'style.css': 'p { color: red }',
        'script.js': '// meu código\nSZGame2D.playJump();',
      },
      extraFiles: [
        {
          name: 'aux.js',
          language: 'javascript' as const,
          content: '// extra\nexport const a = 7;',
        },
      ],
      assets: [
        {
          id: 'som',
          kind: 'audio' as const,
          name: 'som',
          dataUrl: 'data:audio/wav;base64,AAAA',
          source: 'library' as const,
          libId: 'meu-som',
          libOrigin: 'pinta' as const,
          libRevision: 3,
        },
      ],
    }
    const project = await prepareProjectForHost(source)
    expect(project?.assets).toEqual(source.assets)
    expect(project?.extraFiles).toEqual(source.extraFiles)
    expect(project?.files['script.js']).toBe('// meu código\nSZGame2D.playFx("jump");')
    expect(project?.formatVersion).toBe(2)
    expect((await prepareProjectForHost(project))?.files).toEqual(project?.files)
    expect(source.formatVersion).toBe(1)
  })

  it('valida o formato do programa dentro do manifesto e a identidade da criação', () => {
    const project = createEmptyProject('manifesto', 'Recursos')
    const manifest = {
      format: 'sz-studio-parts',
      version: 1,
      program: project,
      assets: ['a'.repeat(64)],
    }
    expect(validateStudioCreationSnapshot(manifest, project.id).formatVersion).toBe(2)
    expect(() =>
      validateStudioCreationSnapshot(
        { ...manifest, program: { ...project, formatVersion: 1 } },
        project.id,
      ),
    ).toThrow('convertido')
    expect(() => validateStudioCreationSnapshot(manifest, 'outro')).toThrow('pertence')
    expect(() =>
      validateStudioCreationSnapshot({ ...manifest, assets: ['inválido'] }, project.id),
    ).toThrow('manifesto')
  })

  it('valida o programa Python v3 da nuvem sem converter a fonte em JavaScript', async () => {
    const project = { ...documentFixture('python', 'classic'), assets: [] }
    const manifest = { format: 'sz-studio-parts', version: 1, program: project, assets: [] }
    const checked = await validateEditableStudioCreationSnapshot(manifest, project.id)
    expect(checked.programmingLanguage).toBe('python')
    expect(checked.kind).toBe('classic')
    if (checked.programmingLanguage !== 'python' || checked.kind !== 'classic')
      throw new Error('Leitor trocou a linguagem')
    if (project.programmingLanguage !== 'python' || project.kind !== 'classic')
      throw new Error('Fixture Python Classic mudou')
    expect(checked.files).toEqual(project.files)
    await expect(validateEditableStudioCreationSnapshot(manifest, 'outro')).rejects.toThrow(
      'pertence',
    )
  })

  it('confere JavaScript v3 pela mesma fronteira e recusa Python v3 inválido', async () => {
    const javascript = { ...documentFixture('javascript', 'classic'), assets: [] }
    const checked = await validateEditableStudioCreationSnapshot(javascript, javascript.id)
    expect(checked.programmingLanguage).toBe('javascript')
    const python = { ...documentFixture('python', 'classic'), assets: [] }
    await expect(
      validateEditableStudioCreationSnapshot({ ...python, files: { 'main.py': 42 } }, python.id),
    ).rejects.toThrow('inválido')
  })

  it('retém as ferramentas usadas depois de apagar sua última instância', () => {
    const state = {
      blocks: {
        blocks: [
          { type: 'sz_js_const_create', inputs: { VALUE: { shadow: { type: 'sz_val_number' } } } },
        ],
      },
    }
    const used = retainProjectTools([], state)
    expect(retainProjectTools(used, null)).toEqual(['sz_js_const_create', 'sz_val_number'])
    expect(retainProjectTools(used, { blocks: { blocks: [] } })).toEqual(used)
  })
})

describe('coverAssetName (a capa escolhida) é saneada por FORMA, não pela existência do asset', () => {
  it('sanitizeCoverAssetName aceita um nome de asset válido e recusa o resto', () => {
    expect(sanitizeCoverAssetName('tela-inicial')).toBe('tela-inicial')
    expect(sanitizeCoverAssetName('Tela Inicial!')).toBeUndefined()
    expect(sanitizeCoverAssetName('')).toBeUndefined()
    expect(sanitizeCoverAssetName(42)).toBeUndefined()
  })

  it('sanitizeStoredProject preserva a escolha (e OMITE a chave quando não há)', () => {
    const project = createEmptyProject('01J00000000000000000000CAP', 'Nave')
    const com = sanitizeStoredProject({ ...project, coverAssetName: 'tela-inicial' }, project.id)
    expect(com?.coverAssetName).toBe('tela-inicial')
    const invalido = sanitizeStoredProject({ ...project, coverAssetName: 'Tela!' }, project.id)
    expect(invalido && 'coverAssetName' in invalido).toBe(false)
    const sem = sanitizeStoredProject(project, project.id)
    expect(sem && 'coverAssetName' in sem).toBe(false)
  })

  it('o programa do manifesto da nuvem (assets: []) PRESERVA a escolha: é por isso que a régua é por forma', () => {
    const project = createEmptyProject('manifesto-capa', 'Recursos')
    const manifest = {
      format: 'sz-studio-parts',
      version: 1,
      program: { ...project, assets: [], coverAssetName: 'tela-inicial' },
      assets: ['a'.repeat(64)],
    }
    expect(validateStudioCreationSnapshot(manifest, project.id).coverAssetName).toBe('tela-inicial')
  })
})

describe('studentTests ("Meus testes") viajam no projeto clássico em JavaScript', () => {
  const teste = {
    id: 'moeda-ponto',
    name: 'Encostar na moeda dá ponto',
    rule: {
      type: 'behavior' as const,
      steps: [{ action: 'press' as const, key: 'Enter' as const }],
      expect: { target: { kind: 'value' as const, path: 'pontos' }, compare: 'increased' as const },
    },
  }

  it('sanitizeStoredProject guarda os testes na forma e OMITE a chave sem nenhum', () => {
    // Teste fora da forma (de uma versão mais nova, ou mexido à mão) sai sem impedir a abertura do
    // projeto: os testes não são o conteúdo do jogo.
    const project = createEmptyProject('01J0000000000000000000TEST', 'Moedas')
    const com = sanitizeStoredProject({ ...project, studentTests: [teste] }, project.id)
    expect(com?.studentTests).toEqual([teste])
    const ruins = sanitizeStoredProject(
      { ...project, studentTests: [{ ...teste, name: '' }, { nada: 1 }] },
      project.id,
    )
    expect(ruins && 'studentTests' in ruins).toBe(false)
    const sem = sanitizeStoredProject(project, project.id)
    expect(sem && 'studentTests' in sem).toBe(false)
  })

  it('o programa do manifesto da nuvem e o documento do projeto PRESERVAM os testes', async () => {
    const project = createEmptyProject('manifesto-testes', 'Moedas')
    const manifest = {
      format: 'sz-studio-parts',
      version: 1,
      program: { ...project, assets: [], studentTests: [teste] },
      assets: ['a'.repeat(64)],
    }
    expect(validateStudioCreationSnapshot(manifest, project.id).studentTests).toEqual([teste])
    // O documento v3 de teste, sem materiais (o assunto aqui são os testes).
    const documento = {
      ...documentFixture('javascript', 'classic'),
      assets: [],
      studentTests: [teste],
    }
    const lido = await validateEditableStudioCreationSnapshot(documento, documento.id)
    expect('studentTests' in lido ? lido.studentTests : undefined).toEqual([teste])
  })
})

describe('a explicação de uma recusa numa cadeia longa', () => {
  it('aponta o bloco desconhecido no fim de 20 mil blocos, sem estourar a pilha', () => {
    type Node = { type: string; id: string; next?: { block: Node } }
    const root: Node = { type: 'sz_som_stop', id: 'b0' }
    let tail = root
    for (let index = 1; index < 20_000; index++) {
      const block: Node = { type: 'sz_som_stop', id: `b${index}` }
      tail.next = { block }
      tail = block
    }
    tail.type = 'tipo_que_nao_existe'
    const state = { blocks: { languageVersion: 0, blocks: [root] }, szBehaviorAreasVersion: 7 }
    let message = ''
    try {
      sanitizeStoredBlocksState(state, [])
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain('tipo "tipo_que_nao_existe" fora da allowlist')
    expect(message).toContain('(sz_som_stop).next[0]')
  })
})

describe('extensões oficiais ao abrir um projeto', () => {
  it('toda extensão oficial abre (uma permissão nova não pode trancar os projetos dela)', () => {
    // As companheiras (o Multiplayer) só existem junto de uma principal: a composição é outra regra.
    const alone = OFFICIAL_CATALOG.filter((e) => inspectExtensionRoles([e.manifest.id]).ok)
    expect(alone.map((e) => e.manifest.id)).toContain('cena-viva')
    for (const extension of alone) {
      const { id, version } = extension.manifest
      expect(sanitizeImportedExtensions([{ id, version }]).map((e) => e.id)).toEqual([id])
    }
  })
})
