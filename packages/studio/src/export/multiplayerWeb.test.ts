import { describe, expect, test } from 'bun:test'
import { resolveHostedPlayRule } from '@sistemazero/core/multiplayer/hosted-play'
import type { RightsInterval } from '@sistemazero/core/multiplayer/hosting-policy'
import { unzipSync } from 'fflate'
import type { EditableStudioProject } from '../core/editableProject'
import { MULTIPLAYER_EXPORT_TEXT } from '../official-extensions/multiplayer/exportCopy'
import { multiplayerRuntimeSource } from '../official-extensions/multiplayer/runtime'
import { multiplayerProjectFixture } from '../state/fixtures/multiplayerProjects'
import {
  type ExternalPage,
  findAll,
  openExternalPage,
  type PopupPolicy,
  textOf,
} from './__tests__/fixtures/exportedPage'
import { exportProject, PYTHON_MULTIPLAYER_EXPORT_REFUSAL } from './exportProject'
import { identityMinifiers } from './minify'
import {
  MULTIPLAYER_EXPORT_MANIFEST_PATH,
  MULTIPLAYER_EXPORT_README_PATH,
} from './multiplayerExportFiles'
import { buildMultiplayerExport } from './multiplayerWeb'
import { buildSourceFiles } from './sourceExport'

const PLAY_ID = '0b9a2f4e-1c3d-4e5f-8a7b-6c5d4e3f2a1b'
const KIDS = 'https://kids.sistemazero.com.br'
const NOW = '2027-06-01T00:00:00.000Z'
const decoder = new TextDecoder()

function rights(expired: boolean): RightsInterval[] {
  return [
    {
      startsAt: '2025-01-01T00:00:00.000Z',
      // Vencido há mais de doze meses: o jogo está guardado (MP-26).
      endsAt: expired ? '2026-01-01T00:00:00.000Z' : null,
      sourceId: 'assinatura-1',
      sourceVersion: 1,
      benefits: { singlePlayer: true, multiplayer: true },
    },
  ]
}

/**
 * A cópia exportada de um jogo publicado, aberta noutra origem. A "plataforma" do outro lado da
 * janela decide pela regra de hospedagem real (MP-26), na hora em que a janela abre.
 */
async function webExportFixture(options: {
  authorHostingExpired: boolean
  kind?: 'classic' | 'pro'
  origin?: string
  popups?: PopupPolicy
}) {
  const fixture = await multiplayerProjectFixture('javascript', options.kind ?? 'classic')
  const document = fixture.document as unknown as {
    readonly kind: string
    readonly proMeta?: Record<string, unknown>
  }
  const project = (document.kind === 'pro'
    ? { ...document, proMeta: { ...document.proMeta, publication: { playId: PLAY_ID } } }
    : document) as unknown as EditableStudioProject
  const before = JSON.stringify(project)
  // O clássico JavaScript não guarda o link: o id vem do host (o `status` do Compartilhar). O Pro
  // guarda o link no `proMeta` e a cópia usa esse quando o host não disse.
  const result = await exportProject(project as never, {
    minifiers: identityMinifiers,
    platformOrigin: KIDS,
    ...(project.kind === 'pro' ? {} : { publicationPlayId: PLAY_ID }),
  })
  const files = unzipSync(new Uint8Array(await result.blob.arrayBuffer()))
  const text = (path: string) => {
    const bytes = files[path]
    if (!bytes) throw new Error(`A cópia não tem ${path}.`)
    return decoder.decode(bytes)
  }
  const prefix = 'public/'
  const copyPath =
    project.kind === 'pro' ? 'public/sz-ext/multiplayer.js' : 'public/sz-ext/multiplayer.js'
  /** O que a plataforma faria com a janela aberta pela cópia. */
  const platformDecisions: string[] = []
  let page: ExternalPage | null = null
  return {
    project,
    files,
    text,
    warnings: result.warnings,
    async openOnExternalOrigin() {
      page = openExternalPage(options.origin ?? 'https://exemplo.github.io', {
        popups: options.popups ?? 'allow',
      })
      expect(page.run(text(copyPath))).toBeNull()
      // O código do aluno roda como está: a primeira chamada `mp.*` encerra com o aviso.
      const stopped = page.run(fixture.source) as Error | null
      expect(stopped?.name).toBe('MultiplayerUnavailable')
      const notice = findAll(page.body, (node) => node.attributes.has('data-sz-multiplayer-copia'))
      expect(notice).toHaveLength(1)
      const open = findAll(
        notice[0]!,
        (node) => node.tagName === 'button' && node.textContent === MULTIPLAYER_EXPORT_TEXT.open,
      )
      open[0]?.click()
      for (const opened of page.opened)
        platformDecisions.push(
          opened.url === `${KIDS}/jogar/${PLAY_ID}`
            ? resolveHostedPlayRule({ now: NOW, intervals: rights(options.authorHostingExpired) })
                .state
            : `endereço inesperado ${opened.url}`,
        )
      return page
    },
    page: () => page,
    platformDecisions,
    async multiplayerConnectionCount() {
      return page ? page.network.length : 0
    },
    async sourceFilesPreserved() {
      if (JSON.stringify(project) !== before) return false
      if (project.kind === 'pro') {
        return Object.entries(project.tree ?? {}).every(([path, node]) => {
          if (node.kind !== 'file') return true
          if (path === 'public/sz-ext/multiplayer.js')
            return node.content === multiplayerRuntimeSource
          return path in files && decoder.decode(files[path]) === node.content
        })
      }
      return text(`${prefix}script.js`) === fixture.source
    },
  }
}

describe('MP-50: cópia web com Multiplayer', () => {
  test('export guardado não fornece execução online sem autorização atual', async () => {
    const f = await webExportFixture({ authorHostingExpired: true })
    await f.openOnExternalOrigin()
    expect(await f.multiplayerConnectionCount()).toBe(0)
    expect(await f.sourceFilesPreserved()).toBe(true)
    // A cópia só abriu o player oficial; quem disse "guardado" foi a plataforma, na hora.
    expect(f.platformDecisions).toEqual(['dormant'])
    expect(f.page()?.windowListeners).not.toContain('message')
    expect(f.page()?.opened[0]?.popup?.opener).toBeNull()
  })

  test('a cópia não leva direito: autor em dia ou vencido dão os mesmos bytes', async () => {
    const expired = await webExportFixture({ authorHostingExpired: true })
    const covered = await webExportFixture({ authorHostingExpired: false })
    expect(Object.keys(covered.files).sort()).toEqual(Object.keys(expired.files).sort())
    for (const [path, bytes] of Object.entries(expired.files))
      expect(decoder.decode(covered.files[path])).toBe(decoder.decode(bytes))
    await covered.openOnExternalOrigin()
    expect(covered.platformDecisions).toEqual(['covered'])
    expect(await covered.multiplayerConnectionCount()).toBe(0)
  })

  test('arquivo local e pop-up bloqueado: endereço à mão, sem rede', async () => {
    const f = await webExportFixture({
      authorHostingExpired: false,
      origin: 'null',
      popups: 'block',
    })
    const page = await f.openOnExternalOrigin()
    expect(await f.multiplayerConnectionCount()).toBe(0)
    expect(page.opened).toHaveLength(1)
    const link = findAll(page.body, (node) => node.tagName === 'a')
    expect(link).toHaveLength(1)
    expect(link[0]!.href).toBe(`${KIDS}/jogar/${PLAY_ID}`)
    expect(link[0]!.rel).toBe('noopener noreferrer')
    const blocked = findAll(
      page.body,
      (node) => node.textContent === MULTIPLAYER_EXPORT_TEXT.blocked,
    )
    expect(blocked[0]?.hidden).toBe(false)
  })

  test('manifesto e leia-me sem bilhete, sala, convite nem endereço da borda', async () => {
    const f = await webExportFixture({ authorHostingExpired: false })
    const manifest = JSON.parse(f.text(`public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`))
    expect(manifest.multiplayer.rulesHash).toBe(
      (f.project as unknown as { multiplayer: { rulesHash: string } }).multiplayer.rulesHash,
    )
    expect(manifest.multiplayer.engine.engineId).toBe('game-2d')
    expect(manifest.online).toEqual({ where: 'platform', player: `${KIDS}/jogar/${PLAY_ID}` })
    const added = [
      f.text(`public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`),
      f.text(`public/${MULTIPLAYER_EXPORT_README_PATH}`),
      f.text('public/sz-ext/multiplayer.js'),
    ].join('\n')
    for (const forbidden of [
      /ticket/i,
      /bilhete/i,
      /token/i,
      /segredo/i,
      /secret/i,
      /roomId/i,
      /convite/i,
      /wss?:\/\//i,
      /api-gateway/i,
      /\/api\//i,
      /fetch|WebSocket|XMLHttpRequest|EventSource|sendBeacon|postMessage/,
    ])
      expect(added).not.toMatch(forbidden)
    // A palavra do aluno continua no código dele: a fonte não é editada.
    expect(f.text('public/script.js')).toContain('inviteToken')
    // O PWA conhece os arquivos novos.
    expect(f.text('public/sw.js')).toContain('sz-multiplayer/manifesto.json')
  })

  test('Pro: troca só a cópia intacta da plataforma, e o projeto não muda', async () => {
    const f = await webExportFixture({ authorHostingExpired: true, kind: 'pro' })
    await f.openOnExternalOrigin()
    expect(await f.multiplayerConnectionCount()).toBe(0)
    expect(await f.sourceFilesPreserved()).toBe(true)
    expect(f.platformDecisions).toEqual(['dormant'])
    expect(f.text(`public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`)).toContain('"rulesHash"')
  })

  test('Pro com a cópia do Multiplayer alterada: levada como está, com aviso', async () => {
    const fixture = await multiplayerProjectFixture('javascript', 'pro')
    const tree = {
      ...(
        fixture.document as unknown as { tree: Record<string, { kind: 'file'; content: string }> }
      ).tree,
    }
    tree['public/sz-ext/multiplayer.js'] = { kind: 'file', content: '/* minha cópia */' }
    const result = await exportProject({ ...fixture.document, tree } as never, {
      platformOrigin: KIDS,
    })
    const files = unzipSync(new Uint8Array(await result.blob.arrayBuffer()))
    expect(decoder.decode(files['public/sz-ext/multiplayer.js'])).toBe('/* minha cópia */')
    expect(result.warnings.join(' ')).toContain('foi alterada no projeto e foi levada como está')
  })

  test('Estúdio fora das origens oficiais ou jogo sem publicação: sem player gravado', async () => {
    const fixture = await multiplayerProjectFixture('javascript', 'classic')
    for (const [playId, origin] of [
      [PLAY_ID, 'http://localhost:3008'],
      [PLAY_ID, 'https://exemplo.github.io'],
      [undefined, KIDS],
    ] as const) {
      const exported = await buildMultiplayerExport({
        project: fixture.document as unknown as EditableStudioProject,
        publicationBinding: { playId, origin },
      })
      expect(exported.target).toBeNull()
      const page = openExternalPage('https://exemplo.github.io')
      page.run(exported.runtime)
      expect(textOf(page.body)).toContain(MULTIPLAYER_EXPORT_TEXT.unpublished)
      expect(findAll(page.body, (node) => node.tagName === 'button')).toHaveLength(1)
      expect(page.network).toHaveLength(0)
    }
  })

  test('"Baixar o código" leva a mesma cópia, e o projeto sem Multiplayer não muda', async () => {
    const fixture = await multiplayerProjectFixture('javascript', 'classic')
    const source = await buildSourceFiles(fixture.document as never, {
      platformOrigin: KIDS,
      publicationPlayId: PLAY_ID,
    })
    expect(String(source.files['sz-ext/multiplayer.js'])).toContain(`${KIDS}/jogar/${PLAY_ID}`)
    expect(source.files[MULTIPLAYER_EXPORT_MANIFEST_PATH]).toBeDefined()
    const withoutRecord = await buildSourceFiles(fixture.plain as never, { platformOrigin: KIDS })
    const withoutCompanion = await buildSourceFiles(
      {
        ...fixture.plain,
        installedExtensions: fixture.plain.installedExtensions.filter(
          (item) => item.id !== 'multiplayer',
        ),
      } as never,
      { platformOrigin: KIDS },
    )
    expect(withoutRecord.files[MULTIPLAYER_EXPORT_MANIFEST_PATH]).toBeDefined()
    expect(Object.keys(withoutCompanion.files).some((path) => path.includes('multiplayer'))).toBe(
      false,
    )
  })

  test('a cópia web Python com Multiplayer é recusada com a frase, sem pacote', async () => {
    const fixture = await multiplayerProjectFixture('python', 'classic')
    await expect(exportProject(fixture.document as never, {})).rejects.toThrow(
      PYTHON_MULTIPLAYER_EXPORT_REFUSAL,
    )
  })

  test('o aviso chega depois do carregamento quando o script roda no <head>', async () => {
    const exported = await buildMultiplayerExport({
      project: (await multiplayerProjectFixture('javascript', 'classic'))
        .document as unknown as EditableStudioProject,
      publicationBinding: { playId: PLAY_ID, origin: KIDS },
    })
    const page = openExternalPage('https://exemplo.github.io', { deferBody: true })
    expect(page.run(exported.runtime)).toBeNull()
    expect(
      findAll(page.body, (node) => node.attributes.has('data-sz-multiplayer-copia')),
    ).toHaveLength(1)
    const mp = page.window.mp as Record<string, unknown>
    expect(() => {
      ;(page.window as { mp: unknown }).mp = {}
    }).toThrow()
    expect(page.window.mp).toBe(mp)
  })
})
