import { type Oficina, type Plano, valor } from './autoria'
import type {
  Adicionar,
  Cubo,
  Estado,
  Objeto,
  Pagina,
  Ponto,
  Shape,
  Solido,
  Terreno,
} from './contratos'
import type { CenaPreparada, Lumi, Programa } from './estreia'
import type { MundoDasIlhas } from './fisica/mundo'
import type { Habitat } from './habitats'
import type { Cena } from './palcos/pecas'

type Edicao = Oficina & { programa?: never; passo: number; reduzir?: boolean }
type Ativo = Edicao | { id: -1; programa: Programa }
interface Montagem {
  navegante: ReturnType<typeof import('./fisica/navegacao').navegacao>
  scene: Objeto
  land: Terreno
  shape: Shape
  cube: Cubo
  solid: Solido
  world: MundoDasIlhas
  g: Estado
  parque: Cena['parque']
  livro: Cena['livro']
  lumi: Lumi
}

import * as T from 'three'
import { desenho } from './autoria'
import { marcas, trilhasSecretas } from './bilhetes'
import { comporCaminhos, ecos } from './caminhosIris'
import { montarEstreia } from './estreia'
import { locais } from './expedicoes'
import { criarPiso } from './fisica/pisos'
import { palco } from './palcos'
import { criarRotina } from './vida'

const { PI, sin, cos } = Math
const tinta = [0x175bfa, 0xffbf24, 0xf35685]
const trilha = [4, 21]
export function prepararPracas(
  i: number,
  flats: { i: number; x: number; z: number; r: number; h: number }[],
  land: Terreno,
) {
  for (const id of [3, 4, 5, 9, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21]) {
    const l = locais[id]!
    if (l.ilha !== i) continue
    flats.push({
      i,
      x: l.x,
      z: l.z + i * 700,
      r: trilha.includes(id) ? 21 : [11, 13, 14, 15, 16, 17, 20].includes(id) ? 7 : 12,
      h: land(l.x, l.z),
    })
  }
}
export function matizesDaIlha(i: number, q: CanvasRenderingContext2D) {
  const areas: [number, number, number, string][] = i
    ? [
        [-186, -48, 79, '#177c58'],
        [-29, -129, 88, '#3e923c'],
        [129, -136, 79, '#ff96ba'],
        [157, 47, 92, '#267654'],
        [-90, 145, 62, '#bfd755'],
        [-52, 38, 58, '#328461'],
      ]
    : [
        [-165, -52, 77, '#ffce88'],
        [-111, 63, 95, '#f5d239'],
        [74, 26, 55, '#8adc9a'],
        [149, 46, 77, '#ffc85c'],
        [112, -105, 63, '#689d51'],
        [-39, 179, 61, '#2ea27a'],
      ]
  for (const [x, z, r, c] of areas) {
    const tinta = q.createRadialGradient(x, z, 0, x, z, r)
    tinta.addColorStop(0, c + 'c0')
    tinta.addColorStop(1, c + '00')
    q.fillStyle = tinta
    q.fillRect(x - r, z - r, r * 2, r * 2)
  }
  for (const id of [3, 4, 5, 6, 7, 9, 13, 14, 15, 16, 17, 18, 19, 20, 21]) {
    const l = locais[id]!
    if (l.ilha !== i) continue
    const z = l.z + 700 * i
    q.beginPath()
    q.ellipse(l.x, z, trilha.includes(id) ? 13 : 9, trilha.includes(id) ? 18 : 7, 0, 0, PI * 2)
    q.fillStyle = id === 16 ? '#f7c5cb' : i ? '#dbebb6' : '#ffe7a4'
    q.fill()
    q.lineWidth = 1.25
    q.strokeStyle = i ? '#72b879' : '#fff1b5'
    q.stroke()
  }
}
export function decorarPracas(
  i: number,
  safe: number[][],
  put: Adicionar,
  solid: Solido,
  land: Terreno,
) {
  for (const [x, z, , modelo] of marcas.slice(i * 3, i * 3 + 3)) {
    safe.push([x, z + i * 700, 4])
    put(modelo, x, z + i * 700, 1.33, 0.58)
  }
  comporCaminhos(i, put)
  for (const [id, l] of locais.entries()) {
    if (l.ilha !== i) continue
    const { x, z } = l,
      v = z + i * 700
    const add = (nome: string, a: number, b: number, h: number, ang = 0, col = 0) =>
      put(nome, x + a, v + b, h, ang, col)
    if ([3, 4, 5, 9, 18, 19, 21].includes(id)) {
      const raio = trilha.includes(id) ? 19 : 10
      safe.push([x, v, raio + 3])
      for (const lado of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const dx = lado * (raio + 1 + cos(j * 1.72) * 2),
            dz = ((j - 3) * raio) / 3.2
          add('bush', dx, dz, 1 + (j % 3) * 0.28, j)
          add(i ? 'mush' : 'sunflower', dx - lado * 1.7, dz + 1, 1.2 + (j % 2) * 0.6, j)
          if (j % 2 === 0)
            add(i ? 'pine2' : 'sakura', dx + lado * 2, dz, 8 + (j % 3) * 1.7, j, 0.12)
        }
      }
      add('setas', -5, 5, 2.6, 0.4, 0.18)
    }
    if (id === 3) {
      add('feirinha', -4, -3.7, 3.5, 0.45, 0.8)
      add('pipa', 4, -3, 3.9, -0.25, 0.18)
    }
    if (id === 5) {
      for (const lado of [-1, 1]) {
        add('oak', lado * 6, -2, 13, 0, 0.12)
        add('elevador', lado * 4, -1.6, 8, 0, 0.8)
      }
      add('bichoPedra', 7, 4, 3, -0.6, 0.6)
    }
    if (id === 18 || id === 19 || id === 9) {
      add('arcoSelva', 0, -4, 6)
      for (const lado of [-1, 1]) {
        solid(x + lado * 3.82, z - 4, 1.8, 2.1, 0, false, land(x, z - 4), 4.35)
        add(id === 9 ? 'lamp2' : 'bichoPedra', lado * 6.8, -2, 3, -0.47 * lado, 0.7)
      }
      if (id === 19) {
        add('bench', -5, 2.8, 1.5, 0.9, 0.72)
        add('visor', -5, 3, 0.65)
      }
    }
    if (id === 6) {
      safe.push([x, v, 10])
      add('estufa', 0, -4.2, 3.6, PI / 2)
      for (const k of [-1, 1])
        solid(x, z - 4.2 + 3 * k, 19.9, 0.19, 0, false, land(x, z - 4.2), 2.8)
      add('comporta', -5, 3, 1.3, 0.2, 0.84)
    }
    if (id >= 12 && id <= 17) {
      safe.push([x, v, 9])
      // Abertura central para o visor e para a passagem a pé.
      for (const lado of [-1, 1]) {
        if (id !== 12)
          add(
            id === 16 ? 'sakura' : id === 13 ? 'oak' : 'pine2',
            lado * 7,
            -4.7,
            id === 13 ? 13 : 8.4,
            lado * 0.42,
            0.13,
          )
        for (let j = 0; j < 4; j++) {
          add(
            id === 12 ? 'grass' : id === 16 ? 'pink' : id === 14 ? 'mush' : 'bush',
            lado * (5.7 + Math.sin(j)),
            j * 1.36 - 3,
            0.75 + j * 0.14,
            j * 0.8,
          )
          if (id !== 12)
            add(
              id === 15 ? 'daisy' : 'leaf',
              lado * (5 + 0.4 * Math.cos(j)),
              j * 1.4 - 2,
              0.52,
              0.5 * j,
            )
        }
      }
      if (id === 17)
        for (const lado of [-1, 1])
          for (let j = 0; j < 3; j++) add('bush', lado * (j + 1.9), -5, 1.23, j)
    }
    if (id === 8 || id === 7) {
      safe.push([x, v, 5])
      add('feirinha', 0, -1, 3.7, 0, 0.78)
    }
  }
}

// As construções têm coordenadas do mundo, inclusive quando o visitante se aproxima a pé.
export function montarPracas({
  navegante,
  scene,
  land,
  shape,
  cube,
  solid,
  world,
  g,
  parque,
  livro,
  lumi,
}: Montagem) {
  const pisos: { id: number; aplicar: ReturnType<typeof criarPiso> }[] = [],
    vistas: {
      grupo: T.Group
      eraAtivo?: boolean
      ver(t: number, a: Edicao | null, reduzir: boolean): void
    }[] = [],
    painel = new T.Group()
  scene.add(painel)
  const disco = new T.CircleGeometry(1, 36)
  const materiais = new Map<number, T.MeshBasicMaterial>()
  const material = (cor: number) => {
    if (!materiais.has(cor))
      materiais.set(cor, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }))
    return materiais.get(cor)!
  }
  function bola(p: Objeto, x: number, y: number, z: number, r: number, c: number) {
    const m = new T.Mesh(disco, material(c))
    m.position.set(x, y, z)
    m.scale.setScalar(r)
    p.add(m)
    return m
  }
  function emblema(p: Objeto, x: number, y: number, z: number, k: number, r = 1) {
    const o = new T.Group()
    p.add(o)
    o.position.set(x, y, z)
    o.scale.setScalar(r)
    bola(o, 0, 0, 0, 1, 0xffffff)
    bola(o, 0, 0, 0.02, 0.89, tinta[k]!)
    if (k === 0) {
      const forma = new T.Shape()
      for (let j = 0; j <= 10; j++) {
        const a = (j * PI) / 5,
          d = j % 2 ? 0.32 : 0.72
        if (!j) forma.moveTo(0, d)
        else forma.lineTo(sin(a) * d, cos(a) * d)
      }
      const m = new T.Mesh(new T.ShapeGeometry(forma), material(0xffffff))
      m.position.z = 0.04
      o.add(m)
    } else if (k === 1) {
      for (const lado of [-1, 1]) {
        const m = cube(o, 0.26, lado * 0.2, 0.05, 0.59, 0.17, 0.08, 0xffffff)
        m.rotation.z = -lado * 0.8
      }
      cube(o, -0.05, 0, 0.05, 1.05, 0.17, 0.09, 0xffffff)
    } else {
      bola(o, 0, 0, 0.04, 0.61, 0xffffff)
      bola(o, 0.22, 0.15, 0.06, 0.47, tinta[k]!)
    }
    return o
  }
  function luz(p: Objeto, x: number, y: number, z: number, r = 0.34) {
    const o = new T.Mesh(new T.SphereGeometry(r, 12, 8), material(0xffdc65))
    o.position.set(x, y, z)
    p.add(o)
    return o
  }
  // gravarPagina substitui a lista inteira, inclusive ao desfazer um salvamento.
  const porId = new Array<Pagina | undefined>(locais.length)
  let paginas: Pagina[] | undefined
  function indexar() {
    if (paginas === g.mapa?.paginas) return
    paginas = g.mapa?.paginas
    porId.fill(undefined)
    if (paginas) for (const p of paginas) porId[p.id] = p
  }
  indexar()
  for (const [id, l] of locais.entries()) {
    const { x, z } = l,
      y = id === 0 || id === 2 ? 0.04 : land(x, z)
    const grupo = new T.Group()
    grupo.position.set(x, y, z)
    painel.add(grupo)
    const obj = (nome: string, a: number, h: number, b: number, t: number, ang = 0) =>
      shape(nome, a, h, b, t, ang, grupo)
    const bloco = (a: number, h: number, b: number, w: number, alt: number, d: number, c: number) =>
      cube(grupo, a, h, b, w, alt, d, c)

    const marca = emblema(grupo, -3.3, 2, -2, id % 3, 0.42)
    let andar: (d: Plano, t: number, a: Edicao | null) => void
    if (id === 3) {
      const pomar = [-1, 1].map((v) => obj('orchard', v * 4, 0, -7, 5.6))
      const pipa = new T.Group()
      grupo.add(pipa)
      function painelDePapel(pai: Objeto, pontos: number[], cor: number) {
        const geometria = new T.BufferGeometry()
        geometria.setAttribute('position', new T.Float32BufferAttribute(pontos, 3))
        const m = new T.Mesh(geometria, material(cor))
        pai.add(m)
        return m
      }
      for (const lado of [-1, 1]) {
        bloco(lado * 9, 2, -5, 0.11, 4, 0.11, 0x914525)
        bloco(lado * 3, 2, -5, 0.11, 4, 0.11, 0x914525)
        bloco(lado * 6, 3.9, -5, 6, 0.05, 0.05, 0xffe5ba)
        for (let n = 0; n < 7; n++) {
          const x = lado * 6 + (n - 3) * 0.84
          painelDePapel(
            grupo,
            [x - 0.36, 3.9, -5, x + 0.36, 3.9, -5, x, 3.15, -4.97],
            tinta[n % 3]!,
          )
        }
      }
      const asas: T.Mesh[] = []
      for (const lado of [-1, 1]) {
        for (const y of [1.42, -2.1]) {
          const m = painelDePapel(pipa, [0, 0, 0.27, lado * 1.55, 0, 0, 0, y, 0], 0xfff4ca)
          if (lado * y > 0) asas.push(m)
        }
      }
      const fitas = Array.from({ length: 7 }, (_, j) => {
        const no = new T.Group()
        no.position.y = -2.08 - j * 0.53
        pipa.add(no)
        cube(no, 0, -0.26, 0, 0.055, 0.58, 0.055, 0x773c2f)
        for (const lado of [-1, 1])
          painelDePapel(
            no,
            [0, -0.42, 0.02, lado * 0.36, -0.21, 0, lado * 0.34, -0.63, 0],
            tinta[j % 3]!,
          )
        return no
      })
      andar = (d, t, e) => {
        const a = valor(d, 'cauda'),
          b = valor(d, 'vento'),
          c = valor(d, 'pano')
        const voo = e?.rodar ? Math.min(1, e.reduzir ? 1 : t / 6) : 0
        for (const arvore of pomar) arvore.visible = !!e
        const altura = valor(d, 'linha') * 2 + a

        pipa.position.set(
          (b - 1) * (2.7 + 3 * voo) + sin(t) * 0.95,
          3.5 + altura + 0.4 * cos(t),
          -voo * (altura < 4 ? 2 : 7),
        )
        pipa.rotation.z = (b - 1) * 0.32
        for (const asa of asas) asa.material = material(tinta[c]!)
        fitas.forEach((o, j) => {
          o.visible = j < 3 + a * 2
          o.position.x = sin(t * 3 - j * 0.4) * j * 0.051
        })
      }
    }
    // O ID do palco é o mesmo usado por desenho() e pelo filtro de oficina ativa.
    // O callback especializado só recebe o plano restaurado desse ID.
    else
      andar = palco({
        id,
        grupo,
        bloco,
        obj,
        luz,
        bola,
        emblema,
        material,
        x,
        z,
        y,
        land,
        livro,
        porId,
        parque,
        solid,
      }) as typeof andar
    if (trilha.includes(id) || id === 5 || id === 13) {
      const aplicar = criarPiso({ id, x, y, z, land, solid, world })
      aplicar(porId[id], null, false)
      pisos.push({ id, aplicar })
    }
    const rotina = criarRotina(id, grupo, obj)
    const proteger = navegante?.habitat(grupo)
    let pg: Pagina | undefined, versao: Plano | undefined
    function ver(t: number, a: Edicao | null, reduzir: boolean) {
      const atual = porId[id]
      if (!versao || pg !== atual) {
        pg = atual
        versao = desenho(id, 'construtor', pg?.atual, pg?.desenhos?.atual)
      }
      marca.visible = !a && !pg?.atual && ![9, 10, 22].includes(id)
      if (a) a.reduzir = reduzir
      rotina?.restaurar()
      andar(a?.d ?? versao, t, a)
      if (rotina && 'visitasCampo' in (a?.d ?? versao))
        rotina((a?.d ?? versao) as Habitat, t, a, !!pg?.atual, reduzir)
      proteger?.()
    }
    if (trilha.includes(id) || id === 5 || id === 13) ver(0, null, false)
    vistas.push({ grupo, ver })
  }
  const apresentar = montarEstreia({ scene, land, cube, luz, emblema, lumi, solid, shape })
  const encontros = trilhasSecretas({ g, painel, land, shape, emblema })
  const efeitos = ecos({ scene, land, porId, emblema, shape, cube, luz })
  const recordacoes: (Ponto & { id: number; opcoes: T.Group[] })[] = []
  // A mesma lembrança acompanha o jogador em lugares que já conhece.
  for (const [j, x, z, h] of [
    [0, 27, 201, 3],
    [0, -86, -737, 4],
    [0, -143, -833, 4],
    [3, -137, 75, 5],
    [9, 110, -78, 6],
    [10, 25, 31, 4],
    [14, -4, -824, 4],
    [11, -15, 54, 3],
    [11, -15, -636, 3],
    [19, -88, -750, 16],
    [22, 61, 36, 5],
  ] as const) {
    const opcoes = [0, 1, 2].map((k) => emblema(painel, x, land(x, z) + h, z, k, 1.12))
    recordacoes.push({ id: j, x, z, opcoes })
  }
  return {
    prepararPisos(ativo: Ativo | null, reduzir: boolean) {
      indexar()
      for (const piso of pisos)
        piso.aplicar(porId[piso.id], ativo?.programa ? null : ativo, reduzir)
    },
    atualizar(
      u: Ponto,
      t: number,
      ativo: Ativo | null,
      longe: boolean,
      reduzir: boolean,
      lista: CenaPreparada[],
    ) {
      apresentar(u, lista, ativo?.programa, t, reduzir, !!ativo)
      indexar()
      efeitos(u, t, ativo)
      encontros(u, t, longe)
      for (const { id, x, z, opcoes } of recordacoes) {
        const k = porId[id]?.atual?.[1]
        const perto = k != null && (longe || (u.x - x) ** 2 + (u.z - z) ** 2 < 70 ** 2)
        for (let i = 0; i < opcoes.length; i++) opcoes[i]!.visible = perto && i === k
      }
      for (let j = 0; j < vistas.length; j++) {
        const v = vistas[j]!,
          l = locais[j]!
        const aqui = ativo?.id === j
        const castelo = (ativo?.id === 22 || ativo?.id === 9) && j === 10
        const mostrar =
          longe || aqui || castelo || (!ativo && (l.x - u.x) ** 2 + (l.z - u.z) ** 2 < 75 ** 2)
        // Não mover o veículo em que a criança embarcou fora do ensaio.
        if (j === 10 && !aqui) {
          v.grupo.visible = false
          continue
        }
        if (!mostrar && v.eraAtivo) v.ver(t, null, reduzir)
        v.eraAtivo = aqui
        v.grupo.visible = mostrar
        if (mostrar) v.ver(t, aqui && !ativo?.programa ? ativo : null, reduzir)
      }
    },
  }
}
