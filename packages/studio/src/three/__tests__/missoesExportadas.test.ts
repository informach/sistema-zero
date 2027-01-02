import { expect, spyOn, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  definirAtividade,
  definirMissao,
  padraoAtividade,
} from '@sistemazero/molda-cenarios-core/v2'
import { buildProAssetBundle } from '../../core/proAssets'
import { asset3DManifest, assetManifest } from '../../core/projectAssets'
import { criarTransporteDeCenas3D } from '../../core/scene3d/transporte'
import { RAYLIB_3D_EXTENSION } from '../../runtime/python/raylib/contract'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { documentFixture } from '../../state/fixtures/projectDocuments'
import { criarTransporteDeEnsaio } from '../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../scene3d'
import type { criarSDKPro } from '../scene3dProBootstrap'
import { SCENE3D_PRO_RUNTIME } from '../scene3dProRuntime.generated'
import { SCENE3D_RUNTIME } from '../scene3dRuntime.generated'

test('programa local, módulo clássico e Pro retomam as mesmas missões sem rede externa', async () => {
  const marcadores = ['luz', 'fim'].map((id, x) =>
    definirAtividade(
      {
        id,
        nome: id,
        posicao: { x, y: 0, z: 0 },
        grupo: null,
        bloqueado: false,
        oculto: false,
        noChao: true,
        giro: 0,
        objeto: null,
      },
      padraoAtividade,
    ),
  )
  marcadores[0] = definirMissao(marcadores[0]!, {
    nome: 'Coral',
    premio: 'Sol',
    etapas: marcadores.map((p) => ({ texto: p.nome, alvos: [p.id], todos: false })),
    obrigatoria: false,
    variantes: [{ modo: 'Livre', etapas: [{ texto: 'Ligue a luz' }] }],
  })
  const { assets, assetId } = await criarTransporteDeEnsaio({ marcadores })
  const dir = await mkdtemp(join(import.meta.dir, 'Ensaio de missão '))
  const bundle = await buildProAssetBundle(assets)
  const arquivos = assets.map((a) => {
    const e = bundle.manifest.assets.find((b) => b.id === a.id)!
    return {
      id: a.id,
      name: a.name,
      kind: a.kind,
      source: a.source,
      originalFileName: a.originalFileName,
      dado3d: a.dado3d,
      url: e.url,
      mime: e.mime,
      bytes: e.bytes,
      sha256: e.sha256,
    }
  })
  const base = 'http://localhost:5414/'
  const fetcher = spyOn(globalThis, 'fetch').mockImplementation((async (url: RequestInfo | URL) => {
    const e = bundle.manifest.assets.find((a) => new URL(a.url, base).href === String(url))
    if (!e) throw Error('Rede não autorizada no ensaio')
    return new Response(new Uint8Array(bundle.files.get(e.path)!))
  }) as typeof fetch)
  const chaves = [
    'SZScene3D',
    '__SZGAME_CENAS_3D',
    '__SZGAME_ASSETS',
    '__SZGAME_ASSETS_3D',
  ] as const
  const anteriores = chaves.map((k) => Object.getOwnPropertyDescriptor(window, k))
  try {
    window.__SZGAME_CENAS_3D = criarTransporteDeCenas3D(assets)
    window.__SZGAME_ASSETS = assetManifest(assets)
    window.__SZGAME_ASSETS_3D = asset3DManifest(assets)
    await writeFile(join(dir, 'classico.mjs'), SCENE3D_RUNTIME)
    await writeFile(join(dir, 'pro.mjs'), SCENE3D_PRO_RUNTIME)
    await import(join(dir, 'classico.mjs'))
    const pro = (
      (await import(join(dir, 'pro.mjs'))) as { criarSDKPro: typeof criarSDKPro }
    ).criarSDKPro(arquivos, base)
    const sinal = new AbortController().signal
    const local = await carregarCena3DDoProjeto(assetId, assets, sinal)
    const t = local.criarMissoes!({ modo: 'Livre' })
    expect(t.estado()[0]?.texto).toBe('Ligue a luz')
    t.registrar('luz', 'usar')
    for (const sdk of [window.SZScene3D!, pro]) {
      const cena = await sdk.carregar(assetId, sinal)
      const r = cena.criarMissoes!({ modo: 'Livre', progresso: t.salvar() })
      expect(r.estado()).toEqual(t.estado())
      expect(r.registrar('fim', 'usar')).toEqual([{ id: 'luz', premio: 'Sol' }])
      expect(r.registrar('fim', 'usar')).toEqual([])
      cena.descartar()
    }
    local.descartar()
    pro.encerrar()
  } finally {
    fetcher.mockRestore()
    window.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }))
    chaves.forEach((k, i) => {
      if (anteriores[i]) Object.defineProperty(window, k, anteriores[i]!)
      else Reflect.deleteProperty(window, k)
    })
    await rm(dir, { recursive: true, force: true })
  }
})

test('Python com Raylib 3D recusa importar missões sem interpretador', async () => {
  const raw = documentFixture('python', 'classic')
  raw.assets = []
  delete raw.coverAssetName
  raw.installedExtensions = [{ ...RAYLIB_3D_EXTENSION, installedAt: 1 }]
  const projeto = await prepareEditableStudioProject(raw)
  if (!projeto) throw Error('Projeto inválido')
  const alvo = definirAtividade(
    {
      id: 'luz',
      nome: 'Luz',
      posicao: { x: 0, y: 0, z: 0 },
      grupo: null,
      bloqueado: false,
      oculto: false,
      noChao: true,
      giro: 0,
      objeto: null,
    },
    padraoAtividade,
  )
  const m = definirMissao(alvo, {
    nome: 'Coral',
    premio: 'Sol',
    etapas: [{ texto: 'Luz', alvos: ['luz'], todos: false }],
    obrigatoria: false,
    variantes: [],
  })
  await expect(criarTransporteDeEnsaio({ projeto, marcadores: [m] })).rejects.toThrow(
    'O leitor Python',
  )
})
