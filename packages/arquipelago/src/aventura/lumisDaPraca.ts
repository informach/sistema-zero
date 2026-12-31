import * as T from 'three'
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MODELO_DO_LUMI } from '../mundo/modelos-dos-lumis'
import { liberarCena } from './recursosDaCena'

// Os quatro intérpretes são os mesmos modelos articulados da história original.
// Cada ator compartilha a geometria, mas mantém o seu próprio relógio e pose.
export async function carregarLumis(signal: AbortSignal, fontes?: T.Object3D[]) {
  const loader = new GLTFLoader()
  const modelos = new Map<string, GLTF & { altura: number; base: number }>()
  await Promise.all(
    (['estrelinha', 'buzio', 'pitanga', 'ipe'] as const).map(async (nome) => {
      const resposta = await fetch(MODELO_DO_LUMI[nome], { signal })
      if (!resposta.ok) throw Error('Lumi indisponível · ' + nome)
      const glb = await loader.parseAsync(await resposta.arrayBuffer(), '')
      if (signal.aborted) {
        liberarCena(glb.scene, {}, 'contexto-perdido')
        signal.throwIfAborted()
      }
      fontes?.push(glb.scene)
      const limites = new T.Box3().setFromObject(glb.scene)
      modelos.set(nome, { ...glb, altura: limites.max.y - limites.min.y, base: limites.min.y })
    }),
  )
  return (grupo: T.Object3D, nome: string, h: number) => {
    const modelo = modelos.get(nome)
    if (!modelo) throw Error('Lumi desconhecido: ' + nome)
    const raiz = new T.Group(),
      ator = modelo.scene.clone()
    grupo.add(raiz)
    raiz.name = nome
    raiz.add(ator)
    ator.scale.setScalar(h / modelo.altura)
    ator.position.y = -modelo.base * ator.scale.y
    const mixer = new T.AnimationMixer(ator)
    let ultimo: string | undefined
    return (x: number, y: number, z: number, angulo: number, gesto: string, tempo: number) => {
      raiz.position.set(x, y, z)
      raiz.rotation.y = angulo
      if (ultimo !== gesto) {
        mixer.stopAllAction()
        const clipe = T.AnimationClip.findByName(modelo.animations, gesto)
        if (clipe) mixer.clipAction(clipe).play()
        ultimo = gesto
      }
      mixer.setTime(tempo)
    }
  }
}
