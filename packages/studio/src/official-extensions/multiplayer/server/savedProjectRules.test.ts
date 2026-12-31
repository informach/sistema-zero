import { describe, expect, test } from 'bun:test'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import {
  // MP-58: a sala online só abre o jogo que cabe no teto de saída; em 3D, a coleta com 4 faíscas
  // (`onlineFamilyRules`). Em 2D é a mesma coleta de sempre.
  onlineFamilyProject as familyProject,
  onlineFamilyProjectFormat2 as familyProjectFormat2,
  familyRules,
  onlineFamilyProject as onlineFamilyProjectWith,
  projectScriptFor,
} from '../../../../tests/multiplayer/fixtures'
import { generateHTML } from '../../../generators/html'
import {
  pythonDocument,
  pythonParser,
} from '../../../python/extensions/multiplayer/__tests__/harness'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { flatWorld3dMap } from '../__tests__/world3dMap'
import { pgzeroProjectSource } from '../adapters/__fixtures__/pgzero/rules'
import { pygameProjectSource } from '../adapters/__fixtures__/pygame/rules'
import { raylib2dProjectSource, raylib3dProjectSource } from '../adapters/__fixtures__/raylib/rules'
import { turtleProjectSource } from '../adapters/__fixtures__/turtle/rules'
import { compileForLab } from '../editorHost/labCompile'
import { LAB_WORLD_CAPTURE_MESSAGE } from '../world3dCapture'
import { compileSavedMultiplayerProject, SavedWorldMapUnavailable } from './savedProjectRules'
import {
  buildWorld3dCaptureDocument,
  World3dCapturePageRefused,
  world3dCaptureProjectHash,
} from './world3dCaptureDocument'

const signal = () => new AbortController().signal

describe('MP-58: a recusa na publicação pela saída da sala', () => {
  test('o jogo que mandaria às telas mais que o teto (com deltas) não abre sala', async () => {
    // A coleta da família com 40 bolas se mexendo ao mesmo tempo.
    const rules = familyRules('cooperative', 'game-2d') as {
      entities: { id: string; maxInstances: number }[]
    }
    const crowded = {
      ...rules,
      entities: rules.entities.map((entity) =>
        entity.id === 'ball' ? { ...entity, maxInstances: 40 } : entity,
      ),
    }
    const raw = familyProject('cooperative', 'game-2d')
    const result = await compileSavedMultiplayerProject(
      { ...raw, files: { ...raw.files, 'script.js': projectScriptFor(crowded) } },
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    if (result.ok || result.reason !== 'output') throw new Error('Esperava a recusa pela saída.')
    expect(result.projection.fits).toBe(false)
    expect(result.projection.bytesPerSecond).toBeGreaterThan(result.projection.limitBytesPerSecond)
    expect(result.projection.definitions[0]?.definitionId).toBe('ball')
    expect(result.detail).toContain('ball')
  })

  test('a coleta da família como ela é cabe e abre sala', async () => {
    const result = await compileSavedMultiplayerProject(
      familyProject('cooperative', 'game-2d'),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    expect(result.ok).toBe(true)
  })
})

describe('regras do projeto salvo, compiladas no servidor (sala online, Etapa 6.4)', () => {
  test('o Jogo 2D salvo compila com o mesmo resultado do laboratório e o manifesto do servidor', async () => {
    const raw = familyProject('cooperative', 'game-2d')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.kernelHash).toBe(COMMITTED_KERNEL_HASH)
    expect(result.manifest.engine).toMatchObject({ engineId: 'game-2d', language: 'javascript' })
    expect(result.manifest.minimumPlayers).toBe(2)
    expect(result.rules.entities.length).toBeGreaterThan(0)
    expect(result.declarationRules).toBeTruthy()
    expect(result.project.id).toBe(raw.id)
  })

  for (const engine of ['game-2d', 'game-2d-advanced', 'game-3d', 'game-3d-advanced'] as const)
    test(`o ${engine} do formato 2 (o que o Estúdio grava no JavaScript) abre a sala com o jogo guardado intacto`, async () => {
      const raw = familyProjectFormat2('cooperative', engine)
      const saved = JSON.stringify(raw)
      const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
      if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
      // As mesmas regras do mesmo código no formato 3, no servidor e no laboratório do editor.
      const current = await compileSavedMultiplayerProject(
        familyProject('cooperative', engine),
        COMMITTED_KERNEL_HASH,
        signal(),
      )
      if (!current.ok) throw new Error(`recusado: ${current.reason} ${current.detail ?? ''}`)
      expect(result.manifest.rulesHash).toBe(current.manifest.rulesHash)
      const lab = await compileForLab(
        await prepareEditableStudioProject(raw),
        COMMITTED_KERNEL_HASH,
        signal(),
      )
      expect(lab.rulesHash).toBe(result.manifest.rulesHash)
      // Nada convertido nem gravado: a entrada não muda e a sala leva o jogo como foi guardado.
      expect(JSON.stringify(raw)).toBe(saved)
      expect(result.project).toEqual(JSON.parse(saved))
    })

  test('o formato 2 com ambiente, Python ou formato futuro não vira regra e fica como veio', async () => {
    const base = familyProjectFormat2('cooperative', 'game-2d')
    const runtime = { profileId: 'javascript-web', releaseId: 'x', manifestSha256: 'a'.repeat(64) }
    for (const raw of [
      { ...base, programmingLanguage: 'python' },
      { ...base, runtime },
      { ...base, formatVersion: 4 },
    ]) {
      const before = JSON.stringify(raw)
      expect(
        await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal()),
      ).toMatchObject({ ok: false, reason: 'document' })
      expect(JSON.stringify(raw)).toBe(before)
    }
  })

  for (const engine of ['game-2d-advanced', 'game-3d', 'game-3d-advanced'] as const)
    test(`o ${engine} salvo compila no servidor com o mesmo resultado do laboratório`, async () => {
      const raw = familyProject('cooperative', engine)
      const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
      if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
      const lab = await compileForLab(
        await prepareEditableStudioProject(raw),
        COMMITTED_KERNEL_HASH,
        signal(),
      )
      expect(result.manifest.rulesHash).toBe(lab.rulesHash)
      expect(result.manifest.engine).toMatchObject({ engineId: engine, language: 'javascript' })
      expect(result.rules.entities.length).toBeGreaterThan(0)
    })

  test('sem o ambiente aprovado da foto, o Mundo 3D não abre sala online', async () => {
    // A foto das colisões roda o código da criança e não pode rodar no processo das partidas
    // (plano principal): sem a porta do studio-runtime, a recusa é explícita.
    expect(
      await compileSavedMultiplayerProject(
        familyProject('cooperative', 'world-3d'),
        COMMITTED_KERNEL_HASH,
        signal(),
      ),
    ).toMatchObject({ ok: false, reason: 'rules' })
  })

  test('com o mapa conferido pelo studio-runtime, o Mundo 3D abre com o mesmo resultado do laboratório', async () => {
    const raw = familyProject('cooperative', 'world-3d')
    const seen: unknown[] = []
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      captureWorld3dCollisionMap: async (project) => {
        seen.push(project)
        return flatWorld3dMap()
      },
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      flatWorld3dMap(),
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({ engineId: 'world-3d' })
    // O mapa publicado vai às telas com as regras (os dados do motor).
    expect<unknown>(result.world3dMap).toEqual(lab.world3dMap)
    // A porta recebe o projeto que o compilador conferiu: é dele o hash que o runtime assina.
    expect(seen).toHaveLength(1)
    expect(world3dCaptureProjectHash(seen[0])).toBe(
      world3dCaptureProjectHash(await prepareEditableStudioProject(raw)),
    )
  })

  test('falha fechada: mapa em preparo, runtime fora do ar ou mundo recusado não publicam regras', async () => {
    const raw = familyProject('cooperative', 'world-3d')
    const cases = [
      [
        new SavedWorldMapUnavailable('preparing', { retryAfterMs: 3_000 }),
        { state: 'preparing', retryAfterMs: 3_000 },
      ],
      [new SavedWorldMapUnavailable('unavailable'), { state: 'unavailable' }],
      [
        new SavedWorldMapUnavailable('world', { hint: 'world-pending' }),
        { state: 'world', hint: 'world-pending' },
      ],
    ] as const
    for (const [error, expected] of cases) {
      const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
        captureWorld3dCollisionMap: async () => {
          throw error
        },
      })
      expect(result).toMatchObject({ ok: false, reason: 'world-map', ...expected })
      expect('rules' in result).toBe(false)
    }
  })

  test('MP-38: a ponte sobre a água entra na sala como malha parada do kernel', async () => {
    // Antes (lote D) ela era recusada: a partida não tinha o tabuleiro e o personagem cairia na água.
    const bridged = {
      ...flatWorld3dMap(),
      waterLevel: 0.5,
      bridges: [{ x1: -5, z1: 0, x2: 5, z2: 0, w: 3 }],
    }
    const result = await compileSavedMultiplayerProject(
      familyProject('cooperative', 'world-3d'),
      COMMITTED_KERNEL_HASH,
      signal(),
      { captureWorld3dCollisionMap: async () => bridged },
    )
    if (!result.ok) throw new Error(JSON.stringify(result))
    const deck = result.rules.entities.filter((entity) => entity.id.startsWith('map-ponte-'))
    expect(deck).toHaveLength(1)
    const asset = result.rules.assets.find((item) => item.id === deck[0]!.colliders[0]!.assetId)
    expect(asset?.kind).toBe('packed-trimesh')
  })

  test('lote D: a água (rasa ou funda) entra na sala; a funda leva o resgate da regra individual', async () => {
    for (const [waterLevel, rescue] of [
      [0.5, false],
      [2, true],
    ] as const) {
      const result = await compileSavedMultiplayerProject(
        familyProject('cooperative', 'world-3d'),
        COMMITTED_KERNEL_HASH,
        signal(),
        { captureWorld3dCollisionMap: async () => ({ ...flatWorld3dMap(), waterLevel }) },
      )
      if (!result.ok) throw new Error(JSON.stringify(result))
      expect(result.rules.actions.some((action) => action.id === 'agua-resgate')).toBe(rescue)
    }
  })

  test('MP-38: o mundo grande demais é recusado com a frase própria, o lugar e a sugestão (sala e laboratório)', async () => {
    const raw = familyProject('cooperative', 'world-3d')
    const crowded = {
      ...flatWorld3dMap(),
      colliders: Array.from({ length: 600 }, (_, i) => ({ x: i / 100, z: 4, r: 0.3, ground: 0 })),
    }
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      captureWorld3dCollisionMap: async () => crowded,
    })
    expect(result).toMatchObject({ ok: false, reason: 'rules', hint: 'world-budget' })
    if (result.ok || result.reason !== 'rules') throw new Error('deveria recusar pelas regras')
    expect(result.detail).toMatch(/Tire .* perto de x -?\d+, z -?\d+/)

    const problem = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      crowded,
    ).then(
      () => null,
      (error: unknown) => error,
    )
    expect(problem).toMatchObject({ code: 'world-budget' })
    const sugestao = (problem as { params?: { sugestao?: string } }).params?.sugestao ?? ''
    expect(sugestao).toMatch(/Tire .* perto de x -?\d+, z -?\d+/)
  })

  test('o documento da foto do servidor é o da prévia, com o script confiável antes do código da criança', async () => {
    const source = familyProject('cooperative', 'world-3d')
    source.files['index.html'] = generateHTML({ title: 'Meu mundo', body: [] })
    expect(source.files['index.html']).toContain('<script src="script.js"></script>')
    const project = await prepareEditableStudioProject(source)
    const nonce = '0123456789abcdef0123456789abcdef'
    const built = await buildWorld3dCaptureDocument(project, nonce)
    if (built.document === undefined) throw new Error('O Clássico manda o documento da foto.')
    expect(built.document).not.toContain('<script src="script.js"></script>')
    expect(built.projectHash).toBe(world3dCaptureProjectHash(project))
    const trusted = built.document.indexOf(JSON.stringify(nonce))
    // O script.js da criança vai no fim, como na prévia (um script com endereço `data:`).
    const scripts = [
      ...built.document.matchAll(/<script[^>]*src="data:text\/javascript;base64,([^"]+)"/g),
    ]
    const last = scripts.at(-1)
    const child = Buffer.from(last?.[1] ?? '', 'base64').toString('utf8')
    expect(built.document).toContain(LAB_WORLD_CAPTURE_MESSAGE)
    expect(trusted).toBeGreaterThan(built.document.indexOf('exportCollisionMap'))
    expect(last?.index ?? -1).toBeGreaterThan(trusted)
    expect(child.startsWith('with (window.__szLabWorldScope) {')).toBe(true)
    expect(child).toContain('SZWorld3D.crater(0, 0, 200, 12)')
    await expect(buildWorld3dCaptureDocument(project, 'curto')).rejects.toThrow()
  })

  test('o documento da foto recusa o projeto com código na página', async () => {
    const raw = familyProject('cooperative', 'world-3d')
    raw.files['index.html'] = '<body><script>window.antes = true</script></body>'
    await expect(
      buildWorld3dCaptureDocument(
        await prepareEditableStudioProject(raw),
        '0123456789abcdef0123456789abcdef',
      ),
    ).rejects.toBeInstanceOf(World3dCapturePageRefused)
  })

  test('o Turtle salvo compila no servidor com o analisador confiável e o mesmo resultado do laboratório (MP-22)', async () => {
    const raw = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      pythonParser,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      undefined,
      pythonParser,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({ engineId: 'python-turtle', language: 'python' })
    expect(result.rules.entities.some((entity) => entity.owner === 'player')).toBe(true)
  })

  test('o Pygame Zero salvo compila no servidor com o analisador confiável e o mesmo resultado do laboratório', async () => {
    const raw = pythonDocument(pgzeroProjectSource('cooperative'), 'python-pgzero', 'bridge')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      pythonParser,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      undefined,
      pythonParser,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({
      engineId: 'python-pgzero',
      language: 'python',
      engineHash: 'a'.repeat(64),
    })
    expect(result.rules.entities.map((entity) => entity.id)).toEqual(['nave', 'estrela', 'perigo'])
  })

  test('o Pygame Zero sem o analisador no servidor ou sem distribuição aprovada não abre sala', async () => {
    const raw = pythonDocument(pgzeroProjectSource('cooperative'), 'python-pgzero', 'bridge')
    expect(
      await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({
      ok: false,
      reason: 'python',
    })
    // Uma distribuição fora do formato não passa nem pelo saneamento do documento.
    const withoutDistribution = { ...raw, runtime: { ...raw.runtime, manifestSha256: 'b' } }
    expect(
      await compileSavedMultiplayerProject(withoutDistribution, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'document' })
  })

  test('sem o analisador no servidor, com erro de sintaxe ou noutro motor Python, a sala não abre', async () => {
    const turtle = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    // O serviço sem o Python configurado recusa como antes (`ADAPTER_UNSUPPORTED`).
    expect(
      await compileSavedMultiplayerProject(turtle, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'python' })
    const broken = pythonDocument(
      `${turtleProjectSource('cooperative')}\ndef quebrado(:\n`,
      'python-turtle',
      'bridge',
    )
    expect(
      await compileSavedMultiplayerProject(broken, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'rules' })
    // Python sem extensão de tela não tem personagem: recusado antes de compilar.
    const withTurtle = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    const plain = {
      ...withTurtle,
      installedExtensions: withTurtle.installedExtensions.filter(
        (item) => item.id === 'multiplayer',
      ),
    }
    expect(
      await compileSavedMultiplayerProject(plain, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'python' })
  })

  test('o Raylib 2D e o 3D salvos compilam no servidor com o mesmo resultado do laboratório', async () => {
    for (const [engineId, source, dimension] of [
      ['python-raylib-2d', raylib2dProjectSource('cooperative'), '2d'],
      ['python-raylib-3d', raylib3dProjectSource('cooperative'), '3d'],
    ] as const) {
      const raw = pythonDocument(source, engineId, 'bridge')
      const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      })
      if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
      const lab = await compileForLab(
        await prepareEditableStudioProject(raw),
        COMMITTED_KERNEL_HASH,
        signal(),
        undefined,
        pythonParser,
      )
      expect(result.manifest.rulesHash).toBe(lab.rulesHash)
      expect(result.manifest.engine).toMatchObject({ engineId, language: 'python' })
      expect(result.rules.dimension).toBe(dimension)
      expect(
        await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal()),
      ).toMatchObject({ ok: false, reason: 'python' })
    }
    // Quatro compilações (servidor e laboratório, nas duas extensões).
  }, 60_000)

  test('o pygame-ce salvo compila no servidor com o analisador confiável e o mesmo resultado do laboratório', async () => {
    const raw = pythonDocument(pygameProjectSource('cooperative'), 'python-pygame', 'bridge')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      pythonParser,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      undefined,
      pythonParser,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({ engineId: 'python-pygame', language: 'python' })
    expect(result.rules.entities.map((entity) => entity.id)).toEqual(['nave', 'estrela', 'perigo'])
    // Sem o analisador do serviço, recusa como os outros motores Python.
    expect(
      await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'python' })
  })

  test('documento que não abre, Python, motor sem porta e regras quebradas são recusados com o motivo', async () => {
    expect(
      await compileSavedMultiplayerProject({ id: 'x' }, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'document' })
    const python = { ...familyProject('cooperative', 'game-2d'), programmingLanguage: 'python' }
    expect((await compileSavedMultiplayerProject(python, COMMITTED_KERNEL_HASH, signal())).ok).toBe(
      false,
    )
    const withoutMultiplayer = familyProject('cooperative', 'game-2d')
    withoutMultiplayer.installedExtensions = withoutMultiplayer.installedExtensions.filter(
      (extension) => extension.id !== 'multiplayer',
    )
    expect(
      await compileSavedMultiplayerProject(withoutMultiplayer, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'engine' })
    const broken = familyProject('cooperative', 'game-2d')
    broken.files['script.js'] =
      `const declare = mp.rules.action;\n${broken.files['script.js']}\ndeclare({});`
    expect(
      await compileSavedMultiplayerProject(broken, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'rules' })
  })

  test('MP-36: o Jogo 3D com o cenário do Molda abre a sala com o mesmo resultado do laboratório', async () => {
    const { criarTransporteDeEnsaio } = await import('../../../testing/scene3dTransportFixture')
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    const raw = familyProject('cooperative', 'game-3d')
    raw.assets = fonte.assets as never
    raw.files['script.js'] += `
const cena = SZGame3D.createScene('palco');
SZGame3D.loadScene(cena, ${JSON.stringify(fonte.assetId)});`
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    expect(result.rules.entities.some((e) => e.id.startsWith('cenario-molda-'))).toBe(true)
    expect(result.rules.assets.some((a) => a.kind === 'packed-trimesh')).toBe(true)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
  }, 60_000)

  test('MP-37: o Jogo 3D Avançado com o cenário do Molda abre a sala com o mesmo resultado do laboratório', async () => {
    const { criarTransporteDeEnsaio } = await import('../../../testing/scene3dTransportFixture')
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    const raw = familyProject('cooperative', 'game-3d-advanced')
    raw.assets = fonte.assets as never
    raw.files['script.js'] += `
SZGameKit3D.loadScene(${JSON.stringify(fonte.assetId)});`
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    expect(result.manifest.engine).toMatchObject({ engineId: 'game-3d-advanced' })
    expect(result.rules.entities.some((e) => e.id.startsWith('cenario-molda-'))).toBe(true)
    expect(result.rules.assets.some((a) => a.kind === 'packed-trimesh')).toBe(true)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
  }, 60_000)

  test('MP-38: o Mundo 3D com o cenário do Molda abre a sala com o mesmo resultado do laboratório', async () => {
    const { criarTransporteDeEnsaio } = await import('../../../testing/scene3dTransportFixture')
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    // MP-58: a água do cenário escreve cinco campos públicos em cada corpo a cada tick; com as quatro
    // pessoas e qualquer faísca, a sala mandaria mais que o teto (372 KiB/s com 4 faíscas, 257 com
    // 1): ela recusa (`ROOM_OUTPUT_EXCEEDED`, conferido no fim). A partida que abre a sala aqui é a
    // coleta sem faíscas (218 KiB/s), o bastante para o cenário do Molda com a água.
    const comFaiscas = familyProject('cooperative', 'world-3d')
    const raw = onlineFamilyProjectWith('cooperative', 'world-3d', 0)
    for (const project of [raw, comFaiscas]) {
      project.assets = fonte.assets as never
      project.files['script.js'] += `
SZWorld3D.loadScene(${JSON.stringify(fonte.assetId)});`
    }
    const { field: _field, ...flat } = flatWorld3dMap()
    const photo = {
      ...flat,
      worldSize: 64,
      bounds: { minX: -30.5, maxX: 30.5, minZ: -30.5, maxZ: 30.5 },
      terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 64, sizeZ: 64 },
      scene: 'molda' as const,
      scenes: [fonte.assetId],
      originGround: 0,
    }
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      captureWorld3dCollisionMap: async () => photo,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    expect(result.manifest.engine).toMatchObject({ engineId: 'world-3d' })
    expect(result.world3dMap?.scene?.id).toBe(fonte.assetId)
    expect(result.rules.assets.some((a) => a.kind === 'packed-trimesh')).toBe(true)
    expect(result.rules.entities.some((e) => e.id.startsWith('cenario-molda-'))).toBe(false)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      photo,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect<unknown>(result.world3dMap).toEqual(lab.world3dMap)
    const recusada = await compileSavedMultiplayerProject(
      comFaiscas,
      COMMITTED_KERNEL_HASH,
      signal(),
      {
        captureWorld3dCollisionMap: async () => photo,
      },
    )
    expect(recusada).toMatchObject({ ok: false, reason: 'output' })
  }, 60_000)

  test('a entrada de servidor carrega e compila num processo sem DOM', async () => {
    const run = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        '-e',
        'const m=await import("@sistemazero/studio/multiplayer-saved-project");console.log(JSON.stringify({compile:typeof m.compileSavedMultiplayerProject,dom:typeof globalThis.document}))',
      ],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    expect(await run.exited).toBe(0)
    expect(JSON.parse(await new Response(run.stdout).text())).toEqual({
      compile: 'function',
      dom: 'undefined',
    })
  })
})

describe('Pro JavaScript na sala online (MP-44)', () => {
  async function savedPro() {
    const classic = familyProject('cooperative', 'game-2d')
    const { convertClassicToProTree } = await import('../../../state/convertToPro')
    const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
    return {
      ...classic,
      kind: 'pro',
      mode: 'code',
      tree,
      proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      extraFiles: [],
    }
  }

  test('MP-50: o Pro íntegro abre a sala com as regras do Clássico e o descritor das cópias', async () => {
    const project = await savedPro()
    const result = await compileSavedMultiplayerProject(project, COMMITTED_KERNEL_HASH, signal())
    const classic = await compileSavedMultiplayerProject(
      familyProject('cooperative', 'game-2d'),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    if (!result.ok || !classic.ok) throw new Error(JSON.stringify(result))
    expect(result.manifest.rulesHash).toBe(classic.manifest.rulesHash)
    const copy = project.tree['public/sz-ext/game-2d.js']
    if (copy?.kind !== 'file') throw new Error('Sem a cópia do motor.')
    const { sha256Hex } = await import('@sistemazero/core/security/sha256')
    expect(result.manifest.engine.engineHash).toBe(
      sha256Hex(new TextEncoder().encode(copy.content)),
    )
  })

  test('MP-44: o Mundo 3D do Pro abre a sala com a foto da árvore do Pro e as regras do Clássico', async () => {
    const classic = familyProject('cooperative', 'world-3d')
    const { convertClassicToProTree } = await import('../../../state/convertToPro')
    const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
    const project = {
      ...classic,
      kind: 'pro',
      mode: 'code',
      tree,
      proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      extraFiles: [],
    }
    // A porta da foto recebe o projeto Pro; o documento que o serviço manda ao studio-runtime é a
    // árvore do Pro com o script da foto (a cópia do motor) e o `mp` local.
    const seen: unknown[] = []
    const result = await compileSavedMultiplayerProject(project, COMMITTED_KERNEL_HASH, signal(), {
      captureWorld3dCollisionMap: async (captured) => {
        seen.push(captured)
        return flatWorld3dMap()
      },
    })
    const fromClassic = await compileSavedMultiplayerProject(
      classic,
      COMMITTED_KERNEL_HASH,
      signal(),
      { captureWorld3dCollisionMap: async () => flatWorld3dMap() },
    )
    if (!result.ok || !fromClassic.ok) throw new Error(JSON.stringify(result))
    expect(result.manifest.engine).toMatchObject({ engineId: 'world-3d' })
    expect(result.manifest.rulesHash).toBe(fromClassic.manifest.rulesHash)
    expect(seen).toHaveLength(1)
    const built = await buildWorld3dCaptureDocument(seen[0], '0123456789abcdef0123456789abcdef')
    if (built.document === undefined)
      throw new Error('O Pro só com o three monta pela execução leve.')
    expect(built.document).toContain(JSON.stringify('0123456789abcdef0123456789abcdef'))
    expect(built.document).toContain("Object.defineProperty(window, 'mp'")
    expect(built.document).not.toContain('<script defer')
  }, 60_000)

  test('MP-44: o Mundo 3D do Pro com uma biblioteca além do three manda a árvore do Pro da foto ao Vite do runtime (antes: pro-host)', async () => {
    const classic = familyProject('cooperative', 'world-3d')
    const { convertClassicToProTree } = await import('../../../state/convertToPro')
    const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
    const manifest = tree['package.json']
    const engine = tree['src/converted/sz-ext/world-3d.js']
    if (manifest?.kind !== 'file' || engine?.kind !== 'file')
      throw new Error('A conversão não escreveu o package.json e a cópia do motor.')
    const dependencies = JSON.parse(manifest.content) as { dependencies?: Record<string, string> }
    dependencies.dependencies = {
      ...dependencies.dependencies,
      react: '19.2.0',
      'react-dom': '19.2.0',
    }
    const project = {
      ...classic,
      kind: 'pro',
      mode: 'code',
      tree: {
        ...tree,
        'package.json': { kind: 'file', content: JSON.stringify(dependencies, null, 2) },
      },
      proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      extraFiles: [],
    }
    const nonce = '0123456789abcdef0123456789abcdef'
    const built = await buildWorld3dCaptureDocument(project, nonce)
    expect(built.document).toBeUndefined()
    expect(built.projectHash).toBe(world3dCaptureProjectHash(project))
    if (built.proBuild === undefined) throw new Error('O Pro com React vai ao compilador.')
    const sent = JSON.parse(built.proBuild) as {
      templateId: string
      files: Record<string, string>
      binaries?: unknown
    }
    expect(sent.templateId).toBe('vanilla-vite')
    expect(sent.binaries).toBeUndefined()
    // A cópia do motor intacta, o script da foto (com o nonce) num módulo logo depois dela, o `mp`
    // local sem partida e as bibliotecas da criança.
    expect(sent.files['src/converted/sz-ext/world-3d.js']).toBe(engine.content)
    expect(sent.files['src/converted/sz-world-photo.js']).toContain(JSON.stringify(nonce))
    expect(sent.files['index.html']).toContain(
      '<script type="module" src="/src/converted/sz-world-photo.js"></script>',
    )
    expect(sent.files['src/converted/sz-ext/multiplayer.js']).toContain(
      "Object.defineProperty(window, 'mp'",
    )
    expect(sent.files['package.json']).toContain('"react": "19.2.0"')
  }, 60_000)

  test('a cópia alterada do motor aparece no detalhe e a árvore fica como estava', async () => {
    const project = await savedPro()
    const path = 'public/sz-ext/game-2d.js'
    const copy = project.tree[path]
    if (copy?.kind !== 'file') throw new Error('Sem a cópia do motor.')
    project.tree[path] = { kind: 'file', content: `${copy.content}\n// mexi` }
    const before = structuredClone(project.tree)
    const result = await compileSavedMultiplayerProject(project, COMMITTED_KERNEL_HASH, signal())
    expect(result).toMatchObject({ ok: false, reason: 'engine' })
    if (!result.ok) expect(result.detail).toContain('foi alterada')
    expect(project.tree).toEqual(before)
  })
})
