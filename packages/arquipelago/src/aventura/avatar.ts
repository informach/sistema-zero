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
  type AnimationClip,
  AnimationMixer,
  Box3,
  Group,
  LoopOnce,
  type Object3D,
  SkinnedMesh,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { faseErguendoDaAgua, janelaDaPoseNaAgua } from '../personagem/transicao-na-agua'
import clipes from './apresentacao/clipes.json'
import { maosDaCanoa } from './apresentacao/remada'
import { medirSola } from './apresentacao/sola'
import { ALTURA_AVATAR } from './motor'
import { recursosDoAvatar } from './recursos/vida-avatar'

/** Montagem fora do Canvas React. Usa o mesmo catálogo, esqueleto, textura e peças do perfil.
 * A ilha continua disponível com o avatar inicial enquanto as peças estão em trânsito. */
export async function vestirAvatar(avatar: AvatarDoJogo, signal: AbortSignal) {
  const catalogo = AVATAR_CATALOG
  const slots = withBaseBottom(catalogo, avatarDoPack(avatar.slots))
  const loader = new GLTFLoader()
  const ler = (f: string) => loader.loadAsync(avatarFileUrl(f))
  signal.throwIfAborted()
  const vida = recursosDoAvatar(signal)
  try {
    const [base, animacoes, texturas, modelos] = await Promise.all([
      ler(catalogo.base.skeleton.file),
      ler(catalogo.base.skeleton.game.file),
      Promise.all(
        Object.entries(catalogo.base.textures).map(async ([id, file]) => {
          const t = await new TextureLoader().loadAsync(avatarFileUrl(file))
          t.flipY = false
          t.colorSpace = SRGBColorSpace
          vida.registrarExclusivo(t)
          return [id, t] as const
        }),
      ),
      Promise.all(
        Object.entries(slots).map(async ([encaixe, id]) => {
          const parte = catalogo.parts[id]
          if (!parte) throw Error('Peça de avatar ausente')
          const { scene } = await ler(parte.file)
          // Aqui cada GLB pertence a esta sessão. O montador do pack
          // só descarta materiais e esqueletos, pois também atende caches.
          scene.traverse((o) => {
            if (o instanceof SkinnedMesh) vida.registrarExclusivo(o.geometry)
          })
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
      vida.registrar(() => ossos.soltar())
      const modelo = prepararPecaDoPack(
        scene,
        ossos.ossos,
        mapas,
        undefined,
        camadaDoEncaixe(encaixe),
      )
      vida.registrar(() => modelo.soltar())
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
    return animarCorpo(corpo, rig, animacoes, vida)
  } catch (e) {
    vida.soltar()
    throw e
  }
}

// O pacote de contingência usa as mesmas articulações e apoios do perfil.
// A textura e as peças individuais ficam fora deste arquivo de emergência.
export async function vestirReserva(dados: string, signal: AbortSignal) {
  const bytes = Uint8Array.from(atob(dados), (c) => c.charCodeAt(0))
  const bruto = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  signal.throwIfAborted()
  const glb = await new GLTFLoader().parseAsync(bruto, '')
  const corpo = new Group()
  corpo.add(glb.scene)
  const ossos = new Map<string, Object3D>()
  const recursos = new Set<{ dispose(): void }>()
  glb.scene.traverse((o) => {
    ossos.set(o.name, o)
    if (o instanceof SkinnedMesh) {
      o.frustumCulled = false
      o.castShadow = true
      recursos.add(o.skeleton)
      recursos.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) recursos.add(m)
    }
  })
  const vida = recursosDoAvatar(signal)
  vida.registrar(() => {
    for (const r of recursos) r.dispose()
    recursos.clear()
  })
  try {
    signal.throwIfAborted()
    const animado = animarCorpo(corpo, { cena: glb.scene, ossos }, glb, vida)
    animado.grupo.userData.reserva = true
    return animado
  } catch (e) {
    vida.soltar()
    throw e
  }
}
function animarCorpo(
  corpo: Group,
  rig: { cena: Object3D; ossos: ReadonlyMap<string, Object3D> },
  animacoes: { animations: AnimationClip[] },
  vida: ReturnType<typeof recursosDoAvatar>,
) {
  const mixer = new AnimationMixer(rig.cena)
  const acoes = new Map<string, AnimationAction>()
  for (const clip of animacoes.animations) {
    if (clipes.includes(clip.name))
      acoes.set(clip.name, mixer.clipAction(semDeslocamento(clip, clip.name)))
  }
  const repouso = acoes.get('parado_relaxado')
  if (!repouso) throw Error('Pose inicial ausente')
  const saidaDaAgua = acoes.get('sair_da_agua')
  if (saidaDaAgua) {
    saidaDaAgua.setLoop(LoopOnce, 1)
    saidaDaAgua.clampWhenFinished = true
  }
  let atual = repouso.play()
  const pesos = new Map([[atual, 1]])
  mixer.update(0)
  const caixa = measureCharacter(corpo, new Box3())
  const altura = caixa.max.y - caixa.min.y
  if (!(altura > 0)) throw Error('Avatar indisponível')
  const grupo = new Group()
  grupo.add(corpo)
  const maos = maosDaCanoa(rig.ossos, grupo)
  // Guarda somente vértices próximos à sola na pose de referência. Medir a caixa
  // inteira em todos os quadros incluiria mochila, cabelo e acessórios.
  const amostra = new Vector3()
  const solas: Array<() => number> = []
  corpo.traverse((o) => {
    if (!(o instanceof SkinnedMesh)) return
    const indices: number[] = []
    const pos = o.geometry.getAttribute('position')
    for (let j = 0; j < pos.count; j++) {
      const y = o.getVertexPosition(j, amostra).applyMatrix4(o.matrixWorld).y
      if (y <= caixa.min.y + altura * 0.085) indices.push(j)
    }
    if (indices.length) solas.push(medirSola(o, indices))
  })
  const quadril = rig.ossos.get('Hips'),
    pescoco = rig.ossos.get('Neck')
  const esquerdo = rig.ossos.get('LeftFoot'),
    direito = rig.ossos.get('RightFoot')
  const origem = new Vector3(),
    eixo = new Vector3()
  corpo.position.y = -caixa.min.y
  grupo.scale.setScalar(ALTURA_AVATAR / altura)
  vida.registrar(() => mixer.stopAllAction())
  return {
    soltar: vida.soltar,
    grupo,
    maos,
    subirDegraus(passos: number, sentido: 1 | -1, aproximacao: number) {
      // Um ciclo completo do clipe alterna os dois pés. A pausa para
      // recuperar energia também segura os pés no mesmo degrau.
      if (atual.getClip().name === 'subir_escada') {
        atual.time = ((passos * 0.5) % 1) * atual.getClip().duration
        mixer.update(0)
      }
      if (quadril && pescoco) {
        grupo.updateMatrixWorld(true)
        eixo
          .setFromMatrixPosition(pescoco.matrixWorld)
          .sub(origem.setFromMatrixPosition(quadril.matrixWorld))
        const angulo = Math.atan2(sentido * eixo.z, eixo.y)
        // Corrigir no eixo local do corpo. A torre e o escorregador ficam de frente para lados opostos.
        grupo.rotateX(Math.min(0.65, Math.max(-0.65, 0.145 - angulo)))
      }
      grupo.position.y -= this.alturaDaSola()
      if (esquerdo && direito) {
        const a = origem.setFromMatrixPosition(esquerdo.matrixWorld)
        const b = eixo.setFromMatrixPosition(direito.matrixWorld)
        const apoio = Math.max(0, Math.min(1, 0.5 + (a.y - b.y) * 4))
        grupo.position.z += grupo.position.z - (a.z + (b.z - a.z) * apoio) + sentido * aproximacao
      }
    },
    sentarNaSuperficie() {
      if (!quadril) return
      // O assento é horizontal. Medir no esqueleto já escalado, sem usar
      // a caixa da mochila ou os pés que ficam abaixo do assento.
      quadril.getWorldPosition(origem)
      const osso = origem.y - grupo.position.y
      grupo.position.y -= Math.min(0.55, Math.max(0, osso - 0.07))
    },
    alturaDaSola() {
      grupo.updateMatrixWorld(true)
      let minimo = Infinity
      for (const medir of solas) minimo = Math.min(minimo, medir())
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
      maos.restaurar()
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
        if (!pesos.has(atual) || atual === saidaDaAgua) {
          if (!pesos.has(atual)) pesos.set(atual, 0)
          atual.reset().play()
          if (atual === saidaDaAgua) {
            const duracao = atual.getClip().duration
            atual.time = duracao * faseErguendoDaAgua
            atual.setEffectiveTimeScale((duracao - atual.time) / janelaDaPoseNaAgua)
          }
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
}
