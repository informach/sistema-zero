import { Box3, BufferGeometry, DoubleSide, Line3, type Matrix4, Ray, Vector3 } from 'three'
import { ExtendedTriangle, MeshBVH } from 'three-mesh-bvh'
import { IndiceDeCaixas } from '../indice-de-caixas'
import {
  type CampoDeColisao,
  conferirCampo,
  limitesDoCampo,
  paraCadaTrianguloNaCaixa,
  rastrearNoCampo,
} from './campo'

export interface FonteDeColisao {
  objeto?: string
  geometria: BufferGeometry
  matriz: Matrix4
}
/** Referências transitórias em coordenadas globais: o predicado só lê e não as retém. */
export interface TrianguloDaConsulta {
  readonly objeto?: string
  readonly a: Readonly<Pick<Vector3, 'x' | 'y' | 'z'>>
  readonly b: Readonly<Pick<Vector3, 'x' | 'y' | 'z'>>
  readonly c: Readonly<Pick<Vector3, 'x' | 'y' | 'z'>>
}
interface Entrada {
  objeto?: string
  arvore: MeshBVH
  matriz: Matrix4
  inversa: Matrix4
  caixa: Box3
}

/** Árvores por geometria, caixas por instância; os triângulos finais são medidos no mundo. */
interface ContatoDoApoio {
  ponto: { y: number }
  normal: { x: number; y: number; z: number }
}

/**
 * O chão sob um corpo, a régua única do apoio (os motores 3D do Estúdio a repetiam; lote 6 da
 * conclusão, 22/11/2026): nove raios de `topo` a `fundo` (o centro e oito em volta, a 3/4 do raio;
 * sem raio positivo, só o do centro), e vale o contato mais alto (o primeiro, no empate) cuja
 * normal sobe mais que `normalMinima` (ou pelo menos isso, com `incluiMinima`); `null` sem apoio.
 */
export function apoioPorRaios(
  rastrear: (de: Vector3, ate: Vector3) => ContatoDoApoio | null | undefined,
  x: number,
  z: number,
  raio: number,
  topo: number,
  fundo: number,
  normalMinima: number,
  incluiMinima = false,
): { y: number; normal: { x: number; y: number; z: number } } | null {
  const de = new Vector3(),
    ate = new Vector3()
  let melhor: { y: number; normal: { x: number; y: number; z: number } } | null = null
  for (let i = 0; i < (raio > 0 ? 9 : 1); i++) {
    const angulo = ((i - 1) * Math.PI) / 4,
      px = x + (i ? Math.cos(angulo) * raio * 0.75 : 0),
      pz = z + (i ? Math.sin(angulo) * raio * 0.75 : 0),
      contato = rastrear(de.set(px, topo, pz), ate.set(px, fundo, pz))
    if (
      contato &&
      (incluiMinima ? contato.normal.y >= normalMinima : contato.normal.y > normalMinima) &&
      (melhor === null || contato.ponto.y > melhor.y)
    )
      melhor = {
        y: contato.ponto.y,
        normal: { x: contato.normal.x, y: contato.normal.y, z: contato.normal.z },
      }
  }
  return melhor
}

/**
 * As árvores (BVH) de cada geometria, que um mundo monta uma vez. Um cache passado de fora é do
 * chamador: vários mundos dividem as árvores (a carga por regiões refaz o mundo a cada troca de
 * região sem refazer árvore nenhuma) e o mundo não as descarta. Sem cache, o mundo é o dono, como
 * sempre foi.
 */
export type CacheDeArvores = Map<BufferGeometry, { copia: BufferGeometry; arvore: MeshBVH }>

/** Descarta as árvores de geometrias que saíram (o arquivo delas foi descarregado). */
export function liberarArvores(cache: CacheDeArvores, geometrias: Iterable<BufferGeometry>) {
  for (const g of geometrias) {
    cache.get(g)?.copia.dispose()
    cache.delete(g)
  }
}

export class MundoDoTeste {
  readonly limiteInferior: number | null
  /**
   * O relevo como campo de alturas (plano "Mundos de 2 km", lote 2): as mesmas consultas, sem
   * malha nem árvore do chão. Nos triângulos de uma caixa, ele é a instância `entradas.length`.
   */
  private readonly campo: CampoDeColisao | null
  private readonly geometrias: CacheDeArvores
  private readonly donoDasArvores: boolean
  /** As geometrias que este mundo usa (num cache dividido, o cache tem as dos outros também). */
  private readonly usadas = new Set<BufferGeometry>()
  private readonly indice = new IndiceDeCaixas()
  private readonly entradas: Entrada[] = []
  private readonly segmento = new Line3()
  private readonly caixa = new Box3()
  private readonly caixaLocal = new Box3()
  private readonly triangulo = new ExtendedTriangle()
  private readonly naFace = new Vector3()
  private readonly naCapsula = new Vector3()
  private readonly normal = new Vector3()
  private readonly normalMaisProfunda = new Vector3()
  private readonly raio = new Ray()
  private readonly ponto = new Vector3()
  private descartado = false
  get arvores() {
    return this.usadas.size
  }

  constructor(fontes: readonly FonteDeColisao[], cache?: CacheDeArvores, campo?: CampoDeColisao) {
    this.geometrias = cache ?? new Map()
    this.donoDasArvores = !cache
    this.campo = campo ?? null
    try {
      if (campo) conferirCampo(campo)
      for (const f of fontes) {
        if (
          !f.geometria.getAttribute('position')?.count ||
          f.geometria.drawRange.count === 0 ||
          Math.abs(f.matriz.determinant()) < 1e-14
        )
          continue
        let entrada = this.geometrias.get(f.geometria)
        if (!entrada) {
          const copia = new BufferGeometry().setAttribute(
            'position',
            f.geometria.getAttribute('position').clone(),
          )
          if (f.geometria.index) copia.setIndex(f.geometria.index.clone())
          copia.setDrawRange(f.geometria.drawRange.start, f.geometria.drawRange.count)
          // Sem grupos de material: a colisão cobre exatamente o drawRange uma única vez.
          try {
            entrada = { copia, arvore: new MeshBVH(copia, { indirect: true, maxLeafTris: 10 }) }
          } catch (e) {
            copia.dispose()
            throw e
          }
          this.geometrias.set(f.geometria, entrada)
        }
        this.usadas.add(f.geometria)
        if (!entrada.copia.boundingBox) entrada.copia.computeBoundingBox()
        this.entradas.push({
          objeto: f.objeto,
          arvore: entrada.arvore,
          matriz: f.matriz.clone(),
          inversa: f.matriz.clone().invert(),
          caixa: entrada.copia.boundingBox!.clone().applyMatrix4(f.matriz),
        })
      }
      this.indice.definir(this.entradas.map((e) => e.caixa))
      const volume = this.indice.limites(new Box3())
      if (campo) volume.union(limitesDoCampo(campo))
      this.limiteInferior = volume.isEmpty() ? null : volume.min.y
    } catch (e) {
      this.descartar()
      throw e
    }
  }

  /** Reajusta somente a folha movida e seus ancestrais. */
  reposicionar(objeto: string, matriz: Matrix4) {
    const i = this.entradas.findIndex((e) => e.objeto === objeto)
    const e = this.entradas[i]
    if (!e) throw Error('Colisor ausente')
    e.matriz.copy(matriz)
    e.inversa.copy(matriz).invert()
    e.caixa.copy(e.arvore.geometry.boundingBox!).applyMatrix4(matriz)
    this.indice.atualizar(i, e.caixa)
  }
  resolver(pes: Vector3, altura: number, raio: number) {
    if (this.descartado) throw new Error('A colisão do ensaio já foi encerrada')
    const posicao = pes.clone(),
      normais: Vector3[] = []
    let candidatos = 0
    const margem = 1e-5
    for (let rodada = 0; rodada < 6; rodada++) {
      this.segmento.start.copy(posicao).y += raio
      this.segmento.end.copy(posicao).y += altura - raio
      this.caixa
        .setFromPoints([this.segmento.start, this.segmento.end])
        .expandByScalar(raio + margem)
      let maior = 0
      /** O triângulo em `this.triangulo` (já no mundo) contra a cápsula desta rodada. */
      const considerar = () => {
        this.triangulo.needsUpdate = true
        const distancia = this.triangulo.closestPointToSegment(
          this.segmento,
          this.naFace,
          this.naCapsula,
        )
        if (distancia >= raio + margem) return
        if (distancia > 1e-8)
          this.normal.subVectors(this.naCapsula, this.naFace).multiplyScalar(1 / distancia)
        else {
          this.triangulo.getNormal(this.normal)
          this.segmento.getCenter(this.naCapsula)
          if (this.normal.dot(this.naCapsula.sub(this.triangulo.a)) < 0) this.normal.negate()
        }
        if (this.normal.lengthSq() < 0.9) return
        const correcao = raio + margem - distancia
        // Measure every constraint at the SAME pose. An internal diagonal can
        // otherwise push sideways before its coplanar face resolves the ceiling.
        if (correcao > maior) {
          maior = correcao
          this.normalMaisProfunda.copy(this.normal)
        }
      }
      for (const i of this.indice.sobrepor(this.caixa)) {
        candidatos++
        const e = this.entradas[i]!
        // AABB transformada é conservadora também sob shear e escala não uniforme.
        this.caixaLocal.copy(this.caixa).applyMatrix4(e.inversa)
        e.arvore.shapecast({
          intersectsBounds: (caixa) => caixa.intersectsBox(this.caixaLocal),
          intersectsTriangle: (t) => {
            this.triangulo.copy(t)
            this.triangulo.a.applyMatrix4(e.matriz)
            this.triangulo.b.applyMatrix4(e.matriz)
            this.triangulo.c.applyMatrix4(e.matriz)
            considerar()
            return false
          },
        })
      }
      if (this.campo) {
        const { min, max } = this.caixa
        paraCadaTrianguloNaCaixa(this.campo, min.x, min.z, max.x, max.z, (_, a, b, c) => {
          // A célula toca a caixa em x e z; em y, só se algum canto pode alcançá-la.
          if (Math.max(a.y, b.y, c.y) < min.y || Math.min(a.y, b.y, c.y) > max.y) return undefined
          this.triangulo.a.copy(a)
          this.triangulo.b.copy(b)
          this.triangulo.c.copy(c)
          considerar()
          return undefined
        })
      }
      if (maior > 0) {
        posicao.addScaledVector(this.normalMaisProfunda, maior)
        if (normais.length < 32 && !normais.some((n) => n.dot(this.normalMaisProfunda) > 0.999))
          normais.push(this.normalMaisProfunda.clone())
      }
      if (maior < margem * 2) break
    }
    return { posicao, normais, candidatos }
  }

  /** Triângulos reais em mundo, limitados por região e orçamento, reutilizando as árvores. */
  triangulosNaCaixa(
    caixa: Box3,
    maximo = 20_000,
    incluir?: (instancia: number, triangulo: number, contexto: TrianguloDaConsulta) => boolean,
  ): Float64Array {
    if (this.descartado) throw new Error('A consulta de superfícies já foi encerrada')
    if (!Number.isSafeInteger(maximo) || maximo < 1 || maximo > 100_000)
      throw new Error('O orçamento da consulta de triângulos é inválido')
    if (caixa.isEmpty()) return new Float64Array()
    if (![...caixa.min, ...caixa.max].every(Number.isFinite))
      throw new Error('A região de consulta de triângulos é inválida')
    const posicoes: number[] = []
    let visitas = 0
    for (const i of this.indice.sobrepor(caixa)) {
      const entrada = this.entradas[i]!,
        local = caixa.clone().applyMatrix4(entrada.inversa)
      const contexto: TrianguloDaConsulta = {
        objeto: entrada.objeto,
        a: this.triangulo.a,
        b: this.triangulo.b,
        c: this.triangulo.c,
      }
      entrada.arvore.shapecast({
        intersectsBounds: (b) => b.intersectsBox(local),
        intersectsTriangle: (t, triangulo) => {
          if (++visitas > maximo)
            throw new Error('A região contém triângulos demais para preparar os apoios')
          this.triangulo.copy(t)
          this.triangulo.a.applyMatrix4(entrada.matriz)
          this.triangulo.b.applyMatrix4(entrada.matriz)
          this.triangulo.c.applyMatrix4(entrada.matriz)
          this.caixa.setFromPoints([this.triangulo.a, this.triangulo.b, this.triangulo.c])
          if (!this.caixa.intersectsBox(caixa)) return false
          // Identidade estável da instância/BVH: setores vizinhos podem compartilhar
          // triângulos sem duplicá-los ou comparar coordenadas arredondadas.
          if (incluir && !incluir(i, triangulo, contexto)) return false
          for (const p of [this.triangulo.a, this.triangulo.b, this.triangulo.c])
            posicoes.push(p.x, p.y, p.z)
          return false
        },
      })
    }
    if (this.campo) {
      const instancia = this.entradas.length,
        contexto: TrianguloDaConsulta = {
          a: this.triangulo.a,
          b: this.triangulo.b,
          c: this.triangulo.c,
        }
      paraCadaTrianguloNaCaixa(
        this.campo,
        caixa.min.x,
        caixa.min.z,
        caixa.max.x,
        caixa.max.z,
        (triangulo, a, b, c) => {
          if (++visitas > maximo)
            throw new Error('A região contém triângulos demais para preparar os apoios')
          this.caixa.setFromPoints([a, b, c])
          if (!this.caixa.intersectsBox(caixa)) return undefined
          this.triangulo.a.copy(a)
          this.triangulo.b.copy(b)
          this.triangulo.c.copy(c)
          if (incluir && !incluir(instancia, triangulo, contexto)) return undefined
          posicoes.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
          return undefined
        },
      )
    }
    return Float64Array.from(posicoes)
  }

  /** Primeiro contato no segmento, usado para chegada ao solo e oclusão da câmera. */
  rastrear(
    de: Vector3,
    ate: Vector3,
    ignorar?: string,
    alvo?: string,
  ): { ponto: Vector3; normal: Vector3; distancia: number } | null {
    if (this.descartado) return null
    const tamanho = de.distanceTo(ate)
    if (tamanho < 1e-9) return null
    this.raio.set(de, ate.clone().sub(de).normalize())
    let resposta: { ponto: Vector3; normal: Vector3; distancia: number } | null = null
    // Só o que o trecho alcança: além de `tamanho` nenhuma face seria aceita mesmo.
    for (const i of this.indice.consultar(this.raio, 0, tamanho)) {
      const e = this.entradas[i]!
      if ((ignorar && e.objeto === ignorar) || (alvo && e.objeto === alvo)) continue
      const local = this.raio.clone().applyMatrix4(e.inversa)
      const hit = e.arvore.raycastFirst(local, DoubleSide)
      if (!hit?.face) continue
      this.ponto.copy(hit.point).applyMatrix4(e.matriz)
      const distancia = de.distanceTo(this.ponto)
      if (distancia > tamanho || (resposta && distancia >= resposta.distancia)) continue
      const a = new Vector3()
        .fromBufferAttribute(e.arvore.geometry.getAttribute('position'), hit.face.a)
        .applyMatrix4(e.matriz)
      const b = new Vector3()
        .fromBufferAttribute(e.arvore.geometry.getAttribute('position'), hit.face.b)
        .applyMatrix4(e.matriz)
      const c = new Vector3()
        .fromBufferAttribute(e.arvore.geometry.getAttribute('position'), hit.face.c)
        .applyMatrix4(e.matriz)
      const normal = b.sub(a).cross(c.sub(a)).normalize()
      if (normal.dot(this.raio.direction) > 0) normal.negate()
      resposta = { ponto: this.ponto.clone(), normal, distancia }
    }
    if (this.campo) {
      const noCampo = rastrearNoCampo(this.campo, de, ate)
      if (noCampo && (!resposta || noCampo.distancia < resposta.distancia)) resposta = noCampo
    }
    return resposta
  }

  /** O chão sob um corpo (`apoioPorRaios` com os raios deste mundo). */
  apoio(
    x: number,
    z: number,
    raio: number,
    topo: number,
    fundo: number,
    normalMinima: number,
    incluiMinima = false,
  ) {
    return apoioPorRaios(
      (de, ate) => this.rastrear(de, ate),
      x,
      z,
      raio,
      topo,
      fundo,
      normalMinima,
      incluiMinima,
    )
  }

  descartar() {
    if (this.descartado) return
    this.descartado = true
    if (this.donoDasArvores) {
      for (const g of this.geometrias.values()) g.copia.dispose()
      this.geometrias.clear()
    }
    this.usadas.clear()
    this.entradas.length = 0
    this.indice.definir([])
  }
}
