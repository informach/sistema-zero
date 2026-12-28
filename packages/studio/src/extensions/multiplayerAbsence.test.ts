import { describe, expect, test } from 'bun:test'
import type { Project } from '#core'
import { proProject } from '../../tests/multiplayer/proTarget'
import { createEmptyProject } from '../core/project'
import { multiplayerAbsenceMessage, proveMultiplayerAbsence } from './multiplayerAbsence'
import { multiplayerRemovalNeedsReview } from './multiplayerReferences'

const INDEX =
  '<!doctype html><html><head></head><body><canvas id="tela"></canvas><script src="script.js"></script></body></html>'

/** Um projeto clássico com código escrito à frente dos blocos (a recusa antiga do MP-02). */
function ahead(script: string, index = INDEX, extra: Partial<Project> = {}): Project {
  return {
    ...createEmptyProject('ausencia', 'Ausência'),
    bridgeCodeAhead: true,
    installedExtensions: [
      { id: 'game-2d', version: '1.0.0' },
      { id: 'multiplayer', version: '1.0.0' },
    ],
    files: { 'index.html': index, 'style.css': '', 'script.js': script },
    ...extra,
  } as Project
}

async function refused(project: Project): Promise<string> {
  const proof = await proveMultiplayerAbsence(project)
  expect(proof.ok).toBe(false)
  return multiplayerAbsenceMessage(proof) ?? ''
}

describe('a prova de ausência de uso do Multiplayer (MP-44, ponto aberto do MP-02)', () => {
  test('código manual sem o Multiplayer libera a retirada só da revisão que foi lida', async () => {
    const project = ahead(
      'let pontos = 0\nfunction passo() { pontos += 1 }\nsetInterval(passo, 100)',
    )
    // Antes da prova, o código manual pede revisão (a recusa do MP-02).
    expect(multiplayerRemovalNeedsReview(project)).toBe(true)
    expect(await proveMultiplayerAbsence(project)).toEqual({ ok: true })
    expect(multiplayerRemovalNeedsReview(project)).toBe(false)
    // Uma revisão nova (outro objeto) precisa de prova nova.
    const changed = { ...project, files: { ...project.files, 'script.js': 'mp.myPlayer()' } }
    expect(multiplayerRemovalNeedsReview(changed)).toBe(true)
  })

  test('a declaração da extensão escrita pelo gerador não é uso', async () => {
    const project = ahead('SZMultiplayer.attachRun(__szProjectRunContext);\nlet vida = 3')
    expect(await proveMultiplayerAbsence(project)).toEqual({ ok: true })
  })

  test('cada uso ou ambiguidade recusa com o lugar, e o código fica como está', async () => {
    const cases: Array<[string, string]> = [
      ['mp.myPlayer()', 'usa mp'],
      ['const rede = SZMultiplayer', 'usa SZMultiplayer'],
      ['function f(mp) { return mp }', 'um nome local chamado mp'],
      ["window['m' + 'p'].myPlayer()", 'window como valor'],
      ['const w = window\nw.mp', 'window como valor'],
      ['window.mp.myPlayer()', 'window.mp'],
      ["eval('mp')", 'eval'],
      ["new Function('return mp')()", 'Function'],
      ["setTimeout('mp.start()', 10)", 'texto de código'],
      ['with (window) { x = 1 }', 'with'],
      ['document.body.innerHTML = "<img src=x onerror=go()>"', 'código no texto'],
      ['document.body.innerHTML = rotulo', 'valor calculado'],
      ['const s = document.createElement("script")', 'script'],
      ['import(alvo)', 'caminho calculado'],
      ['function f() { return this.mp }', 'this.mp'],
      ['document.defaultView.mp', 'defaultView'],
    ]
    for (const [code, reason] of cases) {
      const project = ahead(code)
      const before = structuredClone(project.files)
      expect(await refused(project)).toContain(reason)
      expect(project.files).toEqual(before)
      expect(multiplayerRemovalNeedsReview(project)).toBe(true)
    }
  })

  test('o texto fixo no HTML e o this das classes não recusam', async () => {
    const project = ahead(
      'document.body.innerHTML = "Pontos: 0"\nclass Nave { constructor() { this.mp = 3 } }\nconst self = this\nconsole.log(self)',
    )
    expect(await proveMultiplayerAbsence(project)).toEqual({ ok: true })
  })

  test('a página também é lida: atributos de evento e scripts escritos nela', async () => {
    expect(
      await refused(
        ahead('', INDEX.replace('<canvas', '<button onclick="mp.ready()"></button><canvas')),
      ),
    ).toContain('usa mp')
    expect(
      await refused(
        ahead('', INDEX.replace('</body>', '<script>SZMultiplayer.x()</script></body>')),
      ),
    ).toContain('usa SZMultiplayer')
    expect(
      await refused(ahead('', INDEX.replace('<canvas', '<a href="javascript:go()">x</a><canvas'))),
    ).toContain('javascript:')
  })

  test('blocos do Multiplayer, nós mp: e código avançado da IR recusam', async () => {
    expect(
      await refused(
        ahead('', INDEX, {
          blocksState: { blocks: { blocks: [{ type: 'multiplayer_my_player' }] } },
        }),
      ),
    ).toContain('blocos do Multiplayer')
    expect(
      await refused(
        ahead('', INDEX, { ir: { type: 'program', body: [{ type: 'mp:start' }] } as never }),
      ),
    ).toContain('os blocos ainda geram o Multiplayer')
    expect(
      await refused(
        ahead('', INDEX, {
          ir: {
            type: 'program',
            body: [{ type: 'rawJS', code: 'mp.start()', advanced: true }],
          } as never,
        }),
      ),
    ).toContain('usa mp')
  })

  test('fonte que não lê recusa, sem adivinhar', async () => {
    expect(await refused(ahead('let = = ;'))).toContain('não pôde ser lido')
  })

  test('no Pro, as cópias da plataforma conferidas não contam; o código da criança conta', async () => {
    const pro = (await proProject('cooperative', 'game-2d')) as unknown as Project
    // O jogo da família usa o Multiplayer no script.js.
    expect(await refused(pro)).toContain('public/script.js')
    const clean: Project = {
      ...pro,
      tree: {
        ...pro.tree,
        'public/script.js': { kind: 'file' as const, content: 'let pontos = 0\n' },
      },
    }
    expect(multiplayerRemovalNeedsReview(clean)).toBe(true)
    expect(await proveMultiplayerAbsence(clean)).toEqual({ ok: true })
    expect(multiplayerRemovalNeedsReview(clean)).toBe(false)
    // A cópia do Multiplayer alterada é código do autor: ela define o global e recusa.
    const sdk = clean.tree?.['public/sz-ext/multiplayer.js']
    if (sdk?.kind !== 'file') throw new Error('Sem a cópia do Multiplayer.')
    const altered: Project = {
      ...clean,
      tree: {
        ...clean.tree,
        'public/sz-ext/multiplayer.js': { kind: 'file' as const, content: `${sdk.content}\n` },
      },
    }
    expect(await refused(altered)).toContain('public/sz-ext/multiplayer.js')
  })
})
