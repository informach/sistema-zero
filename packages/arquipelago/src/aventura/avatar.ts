import type { AvatarDoJogo } from '@sistemazero/arquipelago-contracts'
import { measureCharacter } from '@sistemazero/avatar-quarto/avatar/measure'
import {
  AVATAR_CATALOG,
  avatarDoPack,
  avatarFileUrl,
  withBaseBottom,
} from '@sistemazero/avatar-quarto/avatar/pack-catalog'
import { semDeslocamento } from '@sistemazero/avatar-quarto/avatar/pack-clips'
import {
  copiarEsqueletoDoPack,
  ossosComOsDoObjeto,
  prepararPecaDoPack,
} from '@sistemazero/avatar-quarto/avatar/pack-instance'
import { camadaDoEncaixe } from '@sistemazero/avatar-quarto/avatar/pack-rig'
import {
  type AnimationAction,
  AnimationMixer,
  Box3,
  Group,
  SkinnedMesh,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Montagem fora do Canvas React. Usa o mesmo catálogo, esqueleto, textura e peças do perfil.
 * A ilha continua disponível com o avatar inicial enquanto as peças estão em trânsito. */
export async function vestirAvatar(avatar: AvatarDoJogo, signal: AbortSignal) {
  const catalogo = AVATAR_CATALOG
  const slots = withBaseBottom(catalogo, avatarDoPack(avatar.slots))
  const loader = new GLTFLoader()
  const ler = (f: string) => loader.loadAsync(avatarFileUrl(f))
  const liberar: Array<() => void> = []
  function soltar() {
    for (const limpar of liberar.splice(0)) limpar()
  }
  try {
    const [base, animacoes, texturas, modelos] = await Promise.all([
      ler(catalogo.base.skeleton.file),
      ler(catalogo.base.skeleton.game.file),
      Promise.all(
        Object.entries(catalogo.base.textures).map(async ([id, file]) => {
          const t = await new TextureLoader().loadAsync(avatarFileUrl(file))
          t.flipY = false
          t.colorSpace = SRGBColorSpace
          liberar.push(() => t.dispose())
          return [id, t] as const
        }),
      ),
      Promise.all(
        Object.entries(slots).map(async ([encaixe, id]) => {
          const parte = catalogo.parts[id]
          if (!parte) throw Error('Peça de avatar ausente')
          const { scene } = await ler(parte.file)
          return { encaixe, scene }
        }),
      ),
    ])
    signal.throwIfAborted()
    const rig = copiarEsqueletoDoPack(base.scene)
    const corpo = new Group()
    corpo.add(rig.cena)
    const mapas = new Map(texturas)
    for (const { encaixe, scene } of modelos) {
      const ossos = ossosComOsDoObjeto(scene, rig.ossos, (n) => n.startsWith('Roda_'))
      const modelo = prepararPecaDoPack(
        scene,
        ossos.ossos,
        mapas,
        undefined,
        camadaDoEncaixe(encaixe),
      )
      liberar.push(
        () => modelo.soltar(),
        () => ossos.soltar(),
      )
      if (modelo.faltando.length) throw Error('Peça incompatível com o esqueleto')
      for (const parte of modelo.pecas) {
        const mesh = new SkinnedMesh(parte.geometry, parte.material)
        mesh.bind(parte.skeleton, mesh.bindMatrix)
        mesh.morphTargetDictionary = parte.morphTargetDictionary
        mesh.morphTargetInfluences = parte.morphTargetInfluences
        mesh.frustumCulled = false
        mesh.castShadow = true
        corpo.add(mesh)
      }
    }
    const mixer = new AnimationMixer(rig.cena)
    const acoes = new Map<string, AnimationAction>()
    for (const clip of animacoes.animations) {
      if (
        [
          'parado_relaxado',
          'andar_frente',
          'correr_frente',
          'pulo_no_ar',
          'pulo_inicio',
          'pulo_fim',
          'cair',
          'sentado',
          'deitado',
          'dancar',
          'comemorar',
          'nadar',
          'boiar',
          'entrar_na_agua',
          'sair_da_agua',
          'andar_na_agua',
          'sentado_no_barco',
          'subir_escada',
          'escorregar',
        ].includes(clip.name)
      )
        acoes.set(clip.name, mixer.clipAction(semDeslocamento(clip, clip.name)))
    }
    const repouso = acoes.get('parado_relaxado')
    if (!repouso) throw Error('Pose inicial ausente')
    let atual = repouso.play()
    const pesos = new Map([[atual, 1]])
    mixer.update(0)
    const caixa = measureCharacter(corpo, new Box3())
    const altura = caixa.max.y - caixa.min.y
    if (!(altura > 0)) throw Error('Avatar indisponível')
    const grupo = new Group()
    grupo.add(corpo)
    // Guarda somente vértices próximos à sola na pose de referência. Medir a caixa
    // inteira em todos os quadros incluiria mochila, cabelo e acessórios.
    const amostra = new Vector3()
    const solas: Array<[SkinnedMesh, number[]]> = []
    corpo.traverse((o) => {
      if (!(o instanceof SkinnedMesh)) return
      const indices: number[] = []
      const pos = o.geometry.getAttribute('position')
      for (let j = 0; j < pos.count; j++) {
        const y = o.getVertexPosition(j, amostra).applyMatrix4(o.matrixWorld).y
        if (y <= caixa.min.y + altura * 0.085) indices.push(j)
      }
      if (indices.length) solas.push([o, indices])
    })
    corpo.position.y = -caixa.min.y
    grupo.scale.setScalar(1.62 / altura)
    liberar.push(() => mixer.stopAllAction())
    signal.addEventListener('abort', soltar, { once: true })
    return {
      grupo,
      alturaDaSola() {
        grupo.updateMatrixWorld(true)
        let minimo = Infinity
        for (const [malha, indices] of solas)
          for (const j of indices) {
            minimo = Math.min(
              minimo,
              malha.getVertexPosition(j, amostra).applyMatrix4(malha.matrixWorld).y,
            )
          }
        return Number.isFinite(minimo) ? minimo - grupo.position.y : 0
      },
      flutuacao() {
        const peso = (nome: string) => {
          const acao = acoes.get(nome)
          return acao?.isRunning() ? acao.getEffectiveWeight() : 0
        }
        return Math.min(0.94, 0.94 * peso('boiar') + 0.82 * peso('nadar'))
      },
      animar(movendo: boolean, correndo: boolean, noAr: boolean, dt: number, pose?: string) {
        const proxima =
          acoes.get(
            pose ??
              (noAr
                ? 'pulo_no_ar'
                : movendo
                  ? correndo
                    ? 'correr_frente'
                    : 'andar_frente'
                  : 'parado_relaxado'),
          ) ?? repouso
        if (proxima !== atual) {
          atual = proxima
          if (!pesos.has(atual)) {
            pesos.set(atual, 0)
            atual.reset().setEffectiveWeight(0).play()
          }
        }
        const peso = 1 - Math.exp(-27 * dt)
        let resto = 1
        for (const [acao, valor] of pesos) {
          if (acao === atual) continue
          const v = valor * (1 - peso)
          if (v < 0.004) {
            acao.stop()
            pesos.delete(acao)
          } else {
            acao.setEffectiveWeight(v)
            pesos.set(acao, v)
            resto -= v
          }
        }
        atual.setEffectiveWeight(resto)
        pesos.set(atual, resto)
        mixer.update(dt)
      },
    }
  } catch (e) {
    soltar()
    throw e
  }
}
