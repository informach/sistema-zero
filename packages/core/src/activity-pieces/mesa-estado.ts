// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import {
  celulasNaPose,
  espelharPlano,
  girar3,
  girarPlano,
  giroX,
  giroY,
  giroZ,
  partesNaPose,
  pecasSeSobrepoem,
  verticesNaPose,
} from './geometria'
import {
  type Desafio,
  type DesafioLivrePlano,
  ehMalha,
  type Montagem,
  type PecaMalha,
  type PecaPlana,
  type Ponto,
  type PoseMalha,
  type PosePlana,
  type PoseSolida,
} from './tipos'

/**
 * Estado da mesa como função pura: a cena 3D e o teclado só disparam ações.
 * Assim o mesmo comportamento vale no toque, no mouse, no teclado e nos testes.
 */
export type EstadoMesa = { montagem: Montagem; selecionada: string | null; movimentos: number }

export type Acao =
  | { tipo: 'selecionar'; id: string | null }
  | { tipo: 'mover'; dx: number; dy: number; dz?: number }
  | { tipo: 'girar'; sentido: 1 | -1 }
  | { tipo: 'girarEixo'; eixo: 'x' | 'y' }
  | { tipo: 'virar' }
  | { tipo: 'arrastar'; id: string; x: number; y: number }
  | { tipo: 'soltar'; id: string; teclado?: boolean }
  | { tipo: 'definir'; montagem: Montagem }

/** Passos do teclado e do encaixe. */
export const PASSO_LIVRE = 0.1
export const PASSO_SOLIDO = 0.5
/**
 * O ímã do plano livre: a peça solta a até meio passo do lugar desliza até ele. As peças têm lados
 * de 1 a 4, então o ímã ajeita a peça sem escolher o lugar pela criança.
 */
export const IMA = 0.4
/** No teclado cada passo é de 0,1: um ímã maior desfaria o passo que a criança acabou de dar. */
const IMA_DO_TECLADO = 0.08

export function estadoInicial(montagem: Montagem): EstadoMesa {
  return { montagem, selecionada: null, movimentos: 0 }
}

const arredondar = (v: number, passo: number) => Math.round(v / passo) * passo
// Seis casas, como as montagens de referência: com três, dois lados que se tocam (um terço, por
// exemplo) ficavam um em cima do outro por um fio, e a figura pronta não contava como pronta.
const limpar = (v: number) => Math.round(v * 1e6) / 1e6

export function mesa(desafio: Desafio, estado: EstadoMesa, acao: Acao): EstadoMesa {
  if (acao.tipo === 'selecionar') return { ...estado, selecionada: acao.id }
  if (acao.tipo === 'definir') return { ...estado, montagem: acao.montagem }
  const id = acao.tipo === 'arrastar' || acao.tipo === 'soltar' ? acao.id : estado.selecionada
  if (!id) return estado
  const montagem = aplicar(desafio, estado.montagem, id, acao)
  if (montagem === estado.montagem) return estado
  const conta = acao.tipo === 'arrastar' ? 0 : 1
  return { ...estado, montagem, selecionada: id, movimentos: estado.movimentos + conta }
}

function aplicar(desafio: Desafio, montagem: Montagem, id: string, acao: Acao): Montagem {
  if (ehMalha(desafio) && montagem.tipo === 'malha') {
    const peca = desafio.pecas.find((p) => p.id === id)
    const pose = montagem.poses[id]
    if (!peca || !pose) return montagem
    const nova = acaoMalha(peca, pose, acao, desafio.tipo === 'malha-plano')
    return nova === pose ? montagem : { tipo: 'malha', poses: { ...montagem.poses, [id]: nova } }
  }
  if (desafio.tipo === 'livre-plano' && montagem.tipo === 'livre-plano') {
    if (acao.tipo === 'soltar') {
      const poses = assentar(desafio, montagem.poses, id, acao.teclado ? IMA_DO_TECLADO : IMA)
      return poses ? { tipo: 'livre-plano', poses: { ...montagem.poses, ...poses } } : montagem
    }
    const nova = acaoPlana(desafio, montagem.poses, id, acao)
    return nova ? { tipo: 'livre-plano', poses: { ...montagem.poses, [id]: nova } } : montagem
  }
  if (desafio.tipo === 'livre-espaco' && montagem.tipo === 'livre-espaco') {
    const peca = desafio.pecas.find((p) => p.id === id)
    const pose = montagem.poses[id]
    if (!peca || !pose) return montagem
    const mesaZ = Math.min(...desafio.alvo.map((v) => v[2]))
    const nova = acaoSolida(pose, acao)
    if (!nova) return montagem
    // Nada atravessa a mesa: se o giro afundou a peça, ela sobe até apoiar.
    const zMin = Math.min(...verticesNaPose(peca, nova).map((v) => v[2]))
    const ajustada =
      zMin < mesaZ - 1e-9
        ? { ...nova, z: limpar(nova.z + Math.ceil((mesaZ - zMin) / PASSO_SOLIDO) * PASSO_SOLIDO) }
        : nova
    return { tipo: 'livre-espaco', poses: { ...montagem.poses, [id]: ajustada } }
  }
  return montagem
}

/* ---------- malha ---------- */

function acaoMalha(peca: PecaMalha, pose: PoseMalha, acao: Acao, plano: boolean): PoseMalha {
  const reorientar = (o: number) => {
    // Gira "no lugar": a casa da peça mais perto do centro fica onde está.
    // Pivô fixo e inteiro: quatro giros voltam exatamente ao começo.
    const k = pivo(peca)
    const antes = celulasNaPose(peca, pose, plano)[k] as readonly [number, number, number]
    const girada = { ...pose, o }
    const depois = celulasNaPose(peca, girada, plano)[k] as readonly [number, number, number]
    const ajustada = {
      ...girada,
      x: pose.x + antes[0] - depois[0],
      y: pose.y + antes[1] - depois[1],
      z: pose.z + antes[2] - depois[2],
    }
    return apoiar(peca, ajustada, plano)
  }
  switch (acao.tipo) {
    case 'mover':
      return apoiar(
        peca,
        { ...pose, x: pose.x + acao.dx, y: pose.y + acao.dy, z: pose.z + (acao.dz ?? 0) },
        plano,
      )
    case 'girar':
      if (plano) {
        let o = pose.o
        for (let i = 0; i < (acao.sentido === 1 ? 1 : 3); i += 1) o = girarPlano(o)
        return reorientar(o)
      }
      return reorientar(sentidoZ(pose.o, acao.sentido))
    case 'girarEixo':
      if (plano) return pose
      return reorientar(girar3(pose.o, acao.eixo === 'x' ? giroX : giroY))
    case 'virar':
      return plano ? reorientar(espelharPlano(pose.o)) : pose
    case 'arrastar': {
      const x = Math.round(acao.x)
      const y = Math.round(acao.y)
      return x === pose.x && y === pose.y ? pose : { ...pose, x, y }
    }
    default:
      return pose
  }
}
function pivo(peca: PecaMalha) {
  const n = peca.celulas.length
  const centro = [0, 1, 2].map((i) => peca.celulas.reduce((s, c) => s + (c[i] as number), 0) / n)
  let melhor = 0
  let menor = Number.POSITIVE_INFINITY
  peca.celulas.forEach((c, i) => {
    const d = Math.hypot(
      c[0] - (centro[0] as number),
      c[1] - (centro[1] as number),
      c[2] - (centro[2] as number),
    )
    if (d < menor - 1e-9) {
      menor = d
      melhor = i
    }
  })
  return melhor
}
function sentidoZ(o: number, sentido: 1 | -1) {
  return sentido === 1 ? girar3(o, giroZ) : girar3(girar3(girar3(o, giroZ), giroZ), giroZ)
}
/** No espaço, a peça sempre apoia na mesa (z ≥ 0); no plano, z é sempre 0. */
function apoiar(peca: PecaMalha, pose: PoseMalha, plano: boolean): PoseMalha {
  if (plano) return { ...pose, z: 0 }
  const zMin = Math.min(...celulasNaPose(peca, pose, false).map((c) => c[2]))
  const z = zMin < 0 ? pose.z - zMin : pose.z
  return { ...pose, z: Math.min(z, 6) }
}

/* ---------- plano livre ---------- */

function acaoPlana(
  desafio: DesafioLivrePlano,
  poses: Record<string, PosePlana>,
  id: string,
  acao: Acao,
): PosePlana | null {
  const peca = desafio.pecas.find((p) => p.id === id)
  const pose = poses[id]
  if (!peca || !pose) return null
  switch (acao.tipo) {
    // Na mão, a peça passa por cima das outras: a ordem de montar não pode travar a criança.
    case 'mover':
      return { ...pose, x: limpar(pose.x + acao.dx), y: limpar(pose.y + acao.dy) }
    case 'arrastar': {
      const nova = { ...pose, x: limpar(acao.x), y: limpar(acao.y) }
      return nova.x === pose.x && nova.y === pose.y ? null : nova
    }
    // Girar e virar valem sempre, mesmo com outra peça encostada.
    case 'girar':
      return { ...pose, angulo: (((pose.angulo + acao.sentido * desafio.giro) % 360) + 360) % 360 }
    case 'virar':
      if (!desafio.espelho) return null
      return { ...pose, espelho: !pose.espelho, angulo: (360 - pose.angulo) % 360 }
    default:
      return null
  }
}

type Poses = Record<string, PosePlana>
type Solta = Readonly<{ id: string; peca: PecaPlana; pose: PosePlana; partes: Ponto[][] }>

const encostam = (a: readonly Ponto[], b: readonly Ponto[]) =>
  a.some((v) => b.some((w) => Math.hypot(w[0] - v[0], w[1] - v[1]) < 0.02))

/** Os grupos de peças que se tocam pelos cantos e se já estão presos num canto da figura. */
function grupos(desafio: DesafioLivrePlano, poses: Poses, exceto: string) {
  const resto: Solta[] = desafio.pecas.flatMap((peca) => {
    const pose = poses[peca.id]
    return peca.id === exceto || !pose
      ? []
      : [{ id: peca.id, peca, pose, partes: partesNaPose(peca, pose) }]
  })
  const cantos = desafio.alvo.flat()
  const achados: { pecas: Solta[]; firme: boolean }[] = []
  while (resto.length) {
    const pecas = resto.splice(0, 1)
    for (let i = 0; i < pecas.length; i++) {
      const pontos = pecas[i]?.partes.flat() ?? []
      for (let k = resto.length - 1; k >= 0; k--)
        if (encostam(pontos, resto[k]?.partes.flat() ?? [])) pecas.push(...resto.splice(k, 1))
    }
    achados.push({ pecas, firme: pecas.some((p) => encostam(p.partes.flat(), cantos)) })
  }
  return achados
}

/** Os deslizes ao alcance que põem um canto de `meus` num canto de `alheios`. */
function encostos(meus: readonly Ponto[], alheios: readonly Ponto[], alcance: number) {
  const achados: { dx: number; dy: number; d: number; juntos: number }[] = []
  for (const v of meus)
    for (const w of alheios) {
      const dx = w[0] - v[0]
      const dy = w[1] - v[1]
      const d = Math.hypot(dx, dy)
      if (d >= alcance || achados.some((e) => Math.hypot(e.dx - dx, e.dy - dy) < 1e-3)) continue
      const juntos = meus.filter((p) => encostam([[p[0] + dx, p[1] + dy]], alheios)).length
      achados.push({ dx, dy, d, juntos })
    }
  return achados.sort((a, b) => b.juntos - a.juntos || a.d - b.d)
}

const levar = (pose: PosePlana, dx: number, dy: number): PosePlana => ({
  ...pose,
  x: limpar(pose.x + dx),
  y: limpar(pose.y + dy),
})

/**
 * Ao soltar, a peça desliza até o encaixe mais perto: um canto dela encosta num canto da figura ou de
 * outra peça. Entre os encaixes ao alcance em que ela não fica em cima de ninguém, vale primeiro o que
 * a prende na figura (ou numa peça já presa) e, depois, o que junta mais cantos. As peças que ainda
 * estavam soltas ali perto deslizam junto: sem isso, a primeira peça posta no meio, um tiquinho fora
 * do lugar, deixava a figura inteira torta. Sem encaixe por perto, a peça fica onde foi solta.
 */
function assentar(
  desafio: DesafioLivrePlano,
  poses: Poses,
  id: string,
  alcance: number,
): Poses | null {
  const peca = desafio.pecas.find((p) => p.id === id)
  const pose = poses[id]
  if (!peca || !pose) return null
  const todos = grupos(desafio, poses, id)
  const presas = todos.filter((g) => g.firme).flatMap((g) => g.pecas)
  const soltos = todos.filter((g) => !g.firme)
  const meus = partesNaPose(peca, pose).flat()
  const firmes = [...desafio.alvo.flat(), ...presas.flatMap((p) => p.partes.flat())]
  const bate = (partes: Ponto[][], outras: readonly Solta[]) =>
    outras.some((outra) => pecasSeSobrepoem(partes, outra.partes))
  const presos = encostos(meus, firmes, alcance)

  for (const { dx, dy } of presos) {
    const nova = arrumada(desafio, peca, levar(pose, dx, dy), alcance)
    const partes = partesNaPose(peca, nova)
    if (bate(partes, presas)) continue
    // Os grupos soltos que estão perto desta peça vêm encostar nela.
    const mudam: Poses = { [id]: nova }
    let postas: Solta[] = [...presas, { id, peca, pose: nova, partes }]
    let cabem = true
    for (const grupo of soltos) {
      const pontos = grupo.pecas.flatMap((p) => p.partes.flat())
      const apoio = postas.flatMap((p) => p.partes.flat())
      const ficaram = (x: number, y: number) =>
        grupo.pecas.map((p) => {
          const levada = levar(p.pose, x, y)
          return { ...p, pose: levada, partes: partesNaPose(p.peca, levada) }
        })
      const perto = encostos(pontos, apoio, alcance)
        .map((e) => ficaram(e.dx, e.dy))
        .find((pecas) => !pecas.some((p) => bate(p.partes, postas)))
      const fica = perto ?? (grupo.pecas.some((p) => bate(p.partes, postas)) ? null : grupo.pecas)
      if (!fica) {
        cabem = false
        break
      }
      for (const p of fica) mudam[p.id] = p.pose
      postas = [...postas, ...fica]
    }
    if (cabem) return mudancas(poses, mudam)
  }

  const outras = [...presas, ...soltos.flatMap((g) => g.pecas)]
  const livre = (nova: PosePlana) => !bate(partesNaPose(peca, nova), outras)
  const vizinhas = outras.flatMap((p) => p.partes.flat())
  for (const { dx, dy } of encostos(meus, vizinhas, alcance)) {
    const nova = arrumada(desafio, peca, levar(pose, dx, dy), alcance)
    if (livre(nova)) return mudancas(poses, { [id]: nova })
  }
  const aqui = arrumada(desafio, peca, pose, alcance)
  if (livre(aqui)) return mudancas(poses, { [id]: aqui })
  // Ficou um pouquinho em cima de outra: vai para o lugar livre mais perto, se houver.
  for (let raio = 0.04; raio < alcance; raio += 0.04)
    for (let volta = 0; volta < 24; volta++) {
      const a = (volta * Math.PI) / 12
      const nova = arrumada(
        desafio,
        peca,
        levar(pose, Math.cos(a) * raio, Math.sin(a) * raio),
        alcance,
      )
      if (livre(nova)) return mudancas(poses, { [id]: nova })
    }
  return null
}

function mudancas(antes: Poses, depois: Poses): Poses | null {
  const novas = Object.entries(depois).filter(
    ([id, pose]) => antes[id]?.x !== pose.x || antes[id]?.y !== pose.y,
  )
  return novas.length ? Object.fromEntries(novas) : null
}

const arrumada = (desafio: DesafioLivrePlano, peca: PecaPlana, pose: PosePlana, alcance: number) =>
  desafio.modo === 'caber' ? paraDentro(desafio, peca, pose, alcance) : pose

/** Numa caixa, a peça que passou um pouquinho da borda volta para dentro. */
function paraDentro(
  desafio: DesafioLivrePlano,
  peca: PecaPlana,
  pose: PosePlana,
  alcance: number,
): PosePlana {
  const borda = desafio.alvo.flat()
  const pontos = partesNaPose(peca, pose).flat()
  const lado = (eixo: 0 | 1) => {
    const sai = Math.min(...borda.map((p) => p[eixo])) - Math.min(...pontos.map((p) => p[eixo]))
    const entra = Math.max(...pontos.map((p) => p[eixo])) - Math.max(...borda.map((p) => p[eixo]))
    const empurra =
      (sai > 1e-6 && sai < alcance ? sai : 0) - (entra > 1e-6 && entra < alcance ? entra : 0)
    return empurra + Math.sign(empurra) * 0.002
  }
  const dx = lado(0)
  const dy = lado(1)
  return dx || dy ? { ...pose, x: limpar(pose.x + dx), y: limpar(pose.y + dy) } : pose
}

/* ---------- sólidos ---------- */

function acaoSolida(pose: PoseSolida, acao: Acao): PoseSolida | null {
  switch (acao.tipo) {
    case 'mover':
      return {
        ...pose,
        x: limpar(pose.x + acao.dx * PASSO_SOLIDO),
        y: limpar(pose.y + acao.dy * PASSO_SOLIDO),
        z: limpar(pose.z + (acao.dz ?? 0) * PASSO_SOLIDO),
      }
    case 'arrastar': {
      const x = limpar(arredondar(acao.x, PASSO_SOLIDO))
      const y = limpar(arredondar(acao.y, PASSO_SOLIDO))
      return x === pose.x && y === pose.y ? null : { ...pose, x, y }
    }
    case 'girar':
      return { ...pose, o: sentidoZ(pose.o, acao.sentido) }
    case 'girarEixo':
      return { ...pose, o: girar3(pose.o, acao.eixo === 'x' ? giroX : giroY) }
    default:
      return null
  }
}
