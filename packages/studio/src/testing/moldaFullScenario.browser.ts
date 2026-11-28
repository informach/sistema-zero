import { Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { prepararImportacaoDeCena3D } from '../core/scene3d/importar'
import { aplicarFontesPythonDoCenario } from '../core/scene3d/python'
import { RAYLIB_3D_EXTENSION } from '../runtime/python/raylib/contract'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { carregarCena3DDoProjeto } from '../three/scene3d'
import { alturaAutoral, criarCenarioCompletoDeEnsaio } from './moldaFullScenarioFixture'

export async function provarCenarioCompleto() {
  const criado = await criarCenarioCompletoDeEnsaio({
    navegador: true,
    comTextura: true,
    comRegioes: true,
  })
  const { plano, pacote, autoria } = criado
  const renderer = new WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(320, 240)
  document.body.append(renderer.domElement)
  const camera = new PerspectiveCamera(60, 320 / 240, 0.1, 500)
  camera.position.set(50, 70, 90)
  camera.lookAt(0, 0, 0)
  const cycles = []
  try {
    for (let index = 0; index < 3; index++) {
      const scene = await carregarCena3DDoProjeto(
        plano.assetId,
        plano.assets,
        new AbortController().signal,
        { carga: 'tudo' },
      )
      try {
        scene.atualizar(1 / 60)
        scene.quadro(camera, new Vector3())
        renderer.render(scene.cena, camera)
        let painted = 0
        scene.cena.traverse((node) => {
          if (!(node instanceof Mesh)) return
          const materials = Array.isArray(node.material) ? node.material : [node.material]
          for (const material of materials)
            if (material instanceof MeshStandardMaterial) {
              const image: unknown = material.map?.image
              if (image && typeof image === 'object' && 'width' in image && image.width === 16)
                painted++
            }
        })
        const values = {
          entities: [...scene.entidades.keys()].sort(),
          height: scene.alturas?.(-32, -32),
          region: scene.regiao({ x: -32, z: -32 }),
          water: scene.dados.aguas.map((x) => x.id),
          paths: scene.dados.caminhos.map((x) => x.id),
          marker: scene.dados.marcadores.find((x) => x.id === 'bau'),
          properties: scene.entidades.get('pedra-caixa')?.propriedades,
          painted,
          calls: renderer.info.render.calls,
          textures: renderer.info.memory.textures,
          colliders: scene.colisoes.arvores,
        }
        scene.descartar()
        scene.descartar()
        renderer.render(new Scene(), camera)
        renderer.renderLists.dispose()
        cycles.push({
          ...values,
          childrenAfter: scene.cena.children.length,
          collidersAfter: scene.colisoes.arvores,
          after: { ...renderer.info.memory },
        })
      } finally {
        scene.descartar()
      }
    }
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
  const python = []
  for (const kind of ['classic', 'pro'] as const) {
    const document = documentFixture('python', kind)
    if (document.programmingLanguage !== 'python') throw Error('Python fixture')
    const project = { ...document, assets: [] }
    project.installedExtensions = [{ ...RAYLIB_3D_EXTENSION, installedAt: project.createdAt }]
    const imported = await prepararImportacaoDeCena3D(project, pacote)
    const next = aplicarFontesPythonDoCenario(project, imported.assets, imported.fontesPython ?? [])
    const module = imported.assets
      .find((x) => x.id === imported.assetId)!
      .cena3dPython!.modulo.split('/')
      .pop()!
      .slice(0, -3)
    python.push({ kind, project: next, module })
  }
  return {
    cycles,
    expected: {
      height: alturaAutoral(32, 32),
      entities: pacote.cena.entidades.map((x) => x.id).sort(),
      texture: autoria.texturas?.[0]?.digest,
    },
    python,
    compiled: pacote.cena,
  }
}
